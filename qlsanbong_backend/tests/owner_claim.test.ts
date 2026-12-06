import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import bcrypt from 'bcryptjs';
import type { ConnectionPool, Transaction } from 'mssql';
import { sql, poolPromise } from '../src/config/db';

describe('Yêu cầu cấp tài khoản chủ sân riêng', () => {
    let pool: ConnectionPool | null = null;
    let transaction: Transaction | null = null;

    beforeAll(async () => {
        try {
            pool = await poolPromise;
        } catch {
            console.warn('SQL Server không khả dụng; bỏ qua kiểm thử tích hợp yêu cầu chủ sân.');
        }
    });

    afterEach(async () => {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch {
                // Stored procedure may already have rolled back the test transaction.
            }
            transaction = null;
        }
    });

    const createPendingClaim = async (trial: boolean) => {
        if (!pool) return null;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const suffix = `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
        const roles = await request().query(`
            SELECT
                MAX(CASE WHEN UPPER(TenVaiTro) = 'KHACH_HANG' THEN MaVaiTro END) AS customer_role,
                MAX(CASE WHEN UPPER(TenVaiTro) = 'CHU_SAN' THEN MaVaiTro END) AS owner_role
            FROM Vai_Tro;
            SELECT id, ma_goi
            FROM Goi_Dich_Vu
            WHERE ma_goi IN ('GOI_1_CO_BAN', 'GOI_2_TIEU_CHUAN');
        `);
        const customerRoleId = roles.recordsets[0][0].customer_role;
        const ownerRoleId = roles.recordsets[0][0].owner_role;
        const packages = roles.recordsets[1] as Array<{ id: number; ma_goi: string }>;
        const trialPackage = packages.find((item) => item.ma_goi === 'GOI_2_TIEU_CHUAN');
        const otherPackage = packages.find((item) => item.ma_goi !== 'GOI_2_TIEU_CHUAN');
        expect(customerRoleId).toBeTruthy();
        expect(ownerRoleId).toBeTruthy();
        expect(trialPackage).toBeTruthy();
        expect(otherPackage).toBeTruthy();

        const requesterEmail = `claim-${suffix}@example.invalid`;
        const requester = await request()
            .input('ho_ten', sql.NVarChar(100), `Test Claim ${suffix}`)
            .input('ten_dang_nhap', sql.NVarChar(100), `claim_${suffix}`)
            .input('email', sql.VarChar(255), requesterEmail)
            .input('mat_khau', sql.VarChar(255), await bcrypt.hash('CustomerTestPass_123', 10))
            .input('role', sql.Int, customerRoleId)
            .query(`
                INSERT INTO Nguoi_Dung (ho_ten, ten_dang_nhap, email, mat_khau, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @ten_dang_nhap, @email, @mat_khau, @role);
            `);
        const requesterId = requester.recordset[0].id as number;
        const facility = await request()
            .input('ten_co_so', sql.NVarChar(150), `Test Facility ${suffix}`)
            .input('dia_chi', sql.NVarChar(255), 'Integration test fixture')
            .query(`
                INSERT INTO Co_So (ten_co_so, dia_chi)
                OUTPUT INSERTED.id
                VALUES (@ten_co_so, @dia_chi);
            `);
        const facilityId = facility.recordset[0].id as number;
        const claim = await request()
            .input('ma_co_so', sql.Int, facilityId)
            .input('ma_nguoi_dung', sql.Int, requesterId)
            .input('ho_ten', sql.NVarChar(100), `Test Claim ${suffix}`)
            .input('so_dien_thoai', sql.VarChar(20), '0900000000')
            .input('email', sql.VarChar(255), requesterEmail)
            .input('ma_goi_dich_vu', sql.Int, otherPackage!.id)
            .input('la_dung_thu', sql.Bit, trial ? 1 : 0)
            .execute('sp_GuiYeuCauChuSan');

        return {
            requesterId,
            requesterEmail,
            facilityId,
            claimId: claim.recordset[0].id as number,
            trialPackageId: trialPackage!.id,
            otherPackageId: otherPackage!.id,
            customerRoleId,
            ownerRoleId
        };
    };

    const createBuyer = async () => {
        if (!pool) return null;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const suffix = `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
        const setup = await request().query(`
            SELECT TOP 1 MaVaiTro AS role_id FROM Vai_Tro WHERE UPPER(TenVaiTro) = 'KHACH_HANG';
            SELECT TOP 1 id FROM Goi_Dich_Vu WHERE ma_goi = 'GOI_1_CO_BAN' AND ISNULL(trang_thai, 1) = 1;
        `);
        const roleId = setup.recordsets[0][0]?.role_id;
        const packageId = setup.recordsets[1][0]?.id;
        expect(roleId).toBeTruthy();
        expect(packageId).toBeTruthy();

        const email = `package-buyer-${suffix}@example.invalid`;
        const buyer = await request()
            .input('ho_ten', sql.NVarChar(100), `Package Buyer ${suffix}`)
            .input('ten_dang_nhap', sql.NVarChar(100), `package_buyer_${suffix}`)
            .input('email', sql.VarChar(255), email)
            .input('mat_khau', sql.VarChar(255), await bcrypt.hash('BuyerTestPass_123', 10))
            .input('role_id', sql.Int, roleId)
            .query(`
                INSERT INTO Nguoi_Dung (ho_ten, ten_dang_nhap, email, mat_khau, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @ten_dang_nhap, @email, @mat_khau, @role_id);
            `);

        return {
            buyerId: buyer.recordset[0].id as number,
            email,
            packageId: packageId as number,
            name: `Package Buyer ${suffix}`,
            suffix
        };
    };

    it('tạo và xác nhận PayOS mà chưa gắn cơ sở hoặc tạo tài khoản Chủ sân', async () => {
        const fixture = await createBuyer();
        if (!fixture) return;

        const facility = await new sql.Request(transaction!)
            .input('ten_co_so', sql.NVarChar(150), `Package Facility ${fixture.suffix}`)
            .input('dia_chi', sql.NVarChar(255), 'Integration test address')
            .query(`
                INSERT INTO Co_So (ten_co_so, dia_chi)
                OUTPUT INSERTED.id
                VALUES (@ten_co_so, @dia_chi);
            `);
        const facilityId = facility.recordset[0].id as number;
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(1000 + Math.random() * 9000)}`);
        const createOrder = (code: number) => new sql.Request(transaction!)
            .input('order_code', sql.BigInt, code)
            .input('ma_nguoi_dung', sql.Int, fixture.buyerId)
            .input('ma_co_so', sql.Int, facilityId)
            .input('ma_goi_dich_vu', sql.Int, fixture.packageId)
            .input('ho_ten', sql.NVarChar(100), fixture.name)
            .input('so_dien_thoai', sql.VarChar(20), '0900000000')
            .input('ma_yeu_cau_chu_san', sql.Int, null)
            .input('so_thang', sql.Int, 1)
            .execute('sp_TaoDonDangKyGoiPayOS');
        const firstOrder = (await createOrder(orderCode)).recordset[0];
        const reusedOrder = (await createOrder(orderCode + 1)).recordset[0];

        expect(Number(firstOrder.order_code)).toBe(orderCode);
        expect(Number(reusedOrder.order_code)).toBe(orderCode);
        expect(firstOrder.ma_yeu_cau_chu_san).toBe(reusedOrder.ma_yeu_cau_chu_san);

        const pendingClaims = await new sql.Request(transaction!)
            .execute('sp_LayDanhSachYeuCauChuSan');
        expect(pendingClaims.recordset.some(
            (claim: any) => Number(claim.id) === Number(firstOrder.ma_yeu_cau_chu_san)
        )).toBe(false);

        await new sql.Request(transaction!)
            .input('order_code', sql.BigInt, orderCode)
            .input('ma_nguoi_dung', sql.Int, fixture.buyerId)
            .input('so_tien', sql.Decimal(12, 0), Number(firstOrder.so_tien))
            .execute('sp_XacNhanDonDangKyGoiPayOS');

        const paidClaims = await new sql.Request(transaction!)
            .execute('sp_LayDanhSachYeuCauChuSan');
        const paidClaim = paidClaims.recordset.find(
            (claim: any) => Number(claim.id) === Number(firstOrder.ma_yeu_cau_chu_san)
        );
        expect(paidClaim?.da_thanh_toan).toBe(true);

        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, firstOrder.ma_yeu_cau_chu_san)
            .input('facility_id', sql.Int, facilityId)
            .input('order_code', sql.BigInt, orderCode)
            .query(`
                SELECT yc.trang_thai, yc.ma_tai_khoan_chu_san, dt.ma_chu_san AS payment_owner_id,
                       dt.ma_nguoi_dung AS buyer_id, dt.trang_thai AS payment_status,
                       cs.ma_chu_san AS facility_owner_id, cs.da_lien_ket
                FROM Yeu_Cau_Chu_San yc
                JOIN Don_Thanh_Toan_Goi_Dich_Vu dt ON dt.ma_yeu_cau_chu_san = yc.id
                JOIN Co_So cs ON cs.id = @facility_id
                WHERE yc.id = @claim_id AND dt.order_code = @order_code;
            `);

        expect(state.recordset[0].trang_thai).toBe('CHO_DUYET');
        expect(state.recordset[0].ma_tai_khoan_chu_san).toBeNull();
        expect(state.recordset[0].payment_owner_id).toBeNull();
        expect(state.recordset[0].buyer_id).toBe(fixture.buyerId);
        expect(state.recordset[0].payment_status).toBe('DA_THANH_TOAN');
        expect(state.recordset[0].facility_owner_id).toBeNull();
        expect(state.recordset[0].da_lien_ket).toBe(false);
    });

    it('chỉ tạo cơ sở sau khi Admin duyệt yêu cầu cơ sở mới', async () => {
        const fixture = await createBuyer();
        if (!fixture) return;

        const claim = await new sql.Request(transaction!)
            .input('ma_nguoi_dung', sql.Int, fixture.buyerId)
            .input('ho_ten', sql.NVarChar(100), fixture.name)
            .input('so_dien_thoai', sql.VarChar(20), '0900000000')
            .input('ten_co_so', sql.NVarChar(150), `New Facility ${fixture.suffix}`)
            .input('dia_chi', sql.NVarChar(255), 'New facility test address')
            .input('tinh_thanh', sql.NVarChar(100), 'Đồng Nai')
            .input('ma_goi_dich_vu', sql.Int, fixture.packageId)
            .input('la_dung_thu', sql.Bit, 0)
            .execute('sp_GuiYeuCauCoSoMoi');
        const claimId = claim.recordset[0].id as number;
        let state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, claimId)
            .query('SELECT ma_co_so, trang_thai FROM Yeu_Cau_Chu_San WHERE id = @claim_id;');
        expect(state.recordset[0].ma_co_so).toBeNull();
        expect(state.recordset[0].trang_thai).toBe('CHO_DUYET_CO_SO');

        await new sql.Request(transaction!)
            .input('id', sql.Int, claimId)
            .input('trang_thai', sql.VarChar(30), 'DA_DUYET')
            .execute('sp_DuyetYeuCauCoSoMoi');
        state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, claimId)
            .query(`
                SELECT yc.ma_co_so, yc.trang_thai, cs.ma_chu_san, cs.da_lien_ket
                FROM Yeu_Cau_Chu_San yc
                JOIN Co_So cs ON cs.id = yc.ma_co_so
                WHERE yc.id = @claim_id;
            `);

        expect(state.recordset[0].ma_co_so).toBeTruthy();
        expect(state.recordset[0].trang_thai).toBe('CHO_MUA_GOI');
        expect(state.recordset[0].ma_chu_san).toBeNull();
        expect(state.recordset[0].da_lien_ket).toBe(false);
    });

    it('tạo login chủ sân mới và cấp Gói 2 dùng thử mà không đổi tài khoản khách', async () => {
        const fixture = await createPendingClaim(true);
        if (!fixture) return;

        const username = `owner_test_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`;
        const temporaryPassword = `OwnerTest_${Date.now()}!`;
        const passwordHash = await bcrypt.hash(temporaryPassword, 10);
        const result = await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .input('trang_thai', sql.VarChar(30), 'DA_DUYET')
            .input('ma_goi_dich_vu', sql.Int, fixture.otherPackageId)
            .input('so_thang', sql.Int, 0)
            .input('so_ngay_dung_thu', sql.Int, 30)
            .input('ten_dang_nhap', sql.NVarChar(100), username)
            .input('mat_khau', sql.VarChar(255), passwordHash)
            .execute('sp_DuyetYeuCauChuSan');
        const accountId = result.recordset[0].ma_tai_khoan_chu_san as number;
        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, fixture.claimId)
            .query(`
                SELECT
                    yc.trang_thai,
                    yc.ma_nguoi_dung AS requester_id,
                    yc.ma_tai_khoan_chu_san AS owner_id,
                    yc.email AS destination_email,
                    requester.MaVaiTro AS requester_role,
                    owner.MaVaiTro AS owner_role,
                    owner.email AS owner_email,
                    owner.ten_dang_nhap AS owner_username,
                    cs.ma_chu_san AS facility_owner_id,
                    cs.ma_goi_dich_vu AS facility_package_id,
                    cs.la_dung_thu AS is_trial,
                    DATEDIFF(SECOND, GETDATE(), cs.ngay_het_han_goi) AS trial_seconds_left
                FROM Yeu_Cau_Chu_San yc
                JOIN Nguoi_Dung requester ON requester.id = yc.ma_nguoi_dung
                JOIN Nguoi_Dung owner ON owner.id = yc.ma_tai_khoan_chu_san
                JOIN Co_So cs ON cs.id = yc.ma_co_so
                WHERE yc.id = @claim_id;
            `);
        const row = state.recordset[0];
        const login = await new sql.Request(transaction!)
            .input('email', sql.VarChar(255), username)
            .input('chi_quan_tri', sql.Bit, 1)
            .execute('sp_DangNhap');

        expect(row.trang_thai).toBe('DA_DUYET');
        expect(row.requester_id).toBe(fixture.requesterId);
        expect(row.owner_id).not.toBe(fixture.requesterId);
        expect(row.destination_email).toBe(fixture.requesterEmail);
        expect(row.requester_role).toBe(fixture.customerRoleId);
        expect(row.owner_role).toBe(fixture.ownerRoleId);
        expect(row.owner_email).toBeNull();
        expect(row.owner_username).toBe(username);
        expect(row.facility_owner_id).toBe(accountId);
        expect(row.facility_package_id).toBe(fixture.trialPackageId);
        expect(row.is_trial).toBe(true);
        expect(row.trial_seconds_left).toBeGreaterThan(2591900);
        expect(row.trial_seconds_left).toBeLessThan(2592100);
        expect(login.recordset[0].id).toBe(accountId);
        expect(await bcrypt.compare(temporaryPassword, login.recordset[0].mat_khau)).toBe(true);
    });

    it('cho phép Admin sửa tên đăng nhập và đặt lại mật khẩu chủ sân', async () => {
        const fixture = await createPendingClaim(false);
        if (!fixture) return;

        const username = `owner_edit_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`;
        const passwordHash = await bcrypt.hash('OwnerBeforeEdit_123', 10);
        const approval = await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .input('trang_thai', sql.VarChar(30), 'DA_DUYET')
            .input('ma_goi_dich_vu', sql.Int, fixture.otherPackageId)
            .input('so_thang', sql.Int, 1)
            .input('ten_dang_nhap', sql.NVarChar(100), username)
            .input('mat_khau', sql.VarChar(255), passwordHash)
            .execute('sp_DuyetYeuCauChuSan');
        const ownerId = approval.recordset[0].ma_tai_khoan_chu_san as number;
        const newUsername = `${username}_new`;
        const newPassword = 'OwnerAfterEdit_123';

        await new sql.Request(transaction!)
            .input('id', sql.Int, ownerId)
            .input('ten_dang_nhap', sql.NVarChar(100), newUsername)
            .input('mat_khau', sql.VarChar(255), await bcrypt.hash(newPassword, 10))
            .execute('sp_CapNhatTrangThaiChuSan');

        const login = await new sql.Request(transaction!)
            .input('email', sql.VarChar(255), newUsername)
            .input('chi_quan_tri', sql.Bit, 1)
            .execute('sp_DangNhap');

        expect(login.recordset[0].id).toBe(ownerId);
        expect(login.recordset[0].ten_dang_nhap).toBe(newUsername);
        expect(await bcrypt.compare(newPassword, login.recordset[0].mat_khau)).toBe(true);
    });

    it('từ chối yêu cầu mà không tạo tài khoản chủ sân', async () => {
        const fixture = await createPendingClaim(false);
        if (!fixture) return;

        const result = await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .input('trang_thai', sql.VarChar(30), 'TU_CHOI')
            .execute('sp_DuyetYeuCauChuSan');

        expect(result.recordset[0].trang_thai).toBe('TU_CHOI');
        expect(result.recordset[0].ma_tai_khoan_chu_san).toBeNull();

        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, fixture.claimId)
            .input('requester_id', sql.Int, fixture.requesterId)
            .query(`
                SELECT
                    yc.ma_tai_khoan_chu_san,
                    requester.MaVaiTro AS requester_role,
                    cs.ma_chu_san
                FROM Yeu_Cau_Chu_San yc
                JOIN Nguoi_Dung requester ON requester.id = @requester_id
                JOIN Co_So cs ON cs.id = yc.ma_co_so
                WHERE yc.id = @claim_id;
            `);

        expect(state.recordset[0].ma_tai_khoan_chu_san).toBeNull();
        expect(state.recordset[0].ma_chu_san).toBeNull();
        expect(state.recordset[0].requester_role).toBe(fixture.customerRoleId);
    });

    it('sửa yêu cầu chờ hoặc bị từ chối sẽ đưa lại vào danh sách chờ duyệt', async () => {
        const fixture = await createPendingClaim(false);
        if (!fixture) return;

        await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .input('ten_co_so', sql.NVarChar(150), 'Updated Test Facility')
            .input('dia_chi', sql.NVarChar(255), 'Updated test address')
            .input('ho_ten', sql.NVarChar(100), 'Updated Test Contact')
            .input('so_dien_thoai', sql.VarChar(20), '0911111111')
            .input('email', sql.VarChar(255), 'updated-claim@example.invalid')
            .input('ghi_chu_xac_minh', sql.NVarChar(500), 'Updated verification')
            .input('ma_goi_dich_vu', sql.Int, fixture.otherPackageId)
            .input('la_dung_thu', sql.Bit, 0)
            .execute('sp_CapNhatYeuCauChuSan_Admin');

        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, fixture.claimId)
            .query(`
                SELECT yc.trang_thai, yc.ho_ten, yc.email, cs.ten_co_so, cs.dia_chi
                FROM Yeu_Cau_Chu_San yc
                JOIN Co_So cs ON cs.id = yc.ma_co_so
                WHERE yc.id = @claim_id;
            `);

        expect(state.recordset[0].trang_thai).toBe('CHO_DUYET');
        expect(state.recordset[0].ho_ten).toBe('Updated Test Contact');
        expect(state.recordset[0].email).toBe('updated-claim@example.invalid');
        expect(state.recordset[0].ten_co_so).toBe('Updated Test Facility');
        expect(state.recordset[0].dia_chi).toBe('Updated test address');
    });

    it('xóa yêu cầu chưa duyệt nhưng giữ lại cơ sở tham khảo', async () => {
        const fixture = await createPendingClaim(false);
        if (!fixture) return;

        await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .execute('sp_XoaYeuCauChuSan_Admin');
        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, fixture.claimId)
            .input('facility_id', sql.Int, fixture.facilityId)
            .query(`
                SELECT
                    (SELECT COUNT(*) FROM Yeu_Cau_Chu_San WHERE id = @claim_id) AS claim_count,
                    (SELECT COUNT(*) FROM Co_So WHERE id = @facility_id) AS facility_count;
            `);

        expect(state.recordset[0].claim_count).toBe(0);
        expect(state.recordset[0].facility_count).toBe(1);
    });

    it('vô hiệu hóa chủ sân chặn đăng nhập nhưng giữ liên kết lịch sử với cơ sở', async () => {
        const fixture = await createPendingClaim(false);
        if (!fixture) return;

        const username = `owner_delete_${Date.now()}_${Math.random().toString(16).slice(2, 6)}`;
        const passwordHash = await bcrypt.hash('OwnerDeleteTest_123', 10);
        const approval = await new sql.Request(transaction!)
            .input('id', sql.Int, fixture.claimId)
            .input('trang_thai', sql.VarChar(30), 'DA_DUYET')
            .input('ma_goi_dich_vu', sql.Int, fixture.otherPackageId)
            .input('so_thang', sql.Int, 1)
            .input('ten_dang_nhap', sql.NVarChar(100), username)
            .input('mat_khau', sql.VarChar(255), passwordHash)
            .execute('sp_DuyetYeuCauChuSan');
        const ownerId = approval.recordset[0].ma_tai_khoan_chu_san as number;

        await new sql.Request(transaction!)
            .input('id', sql.Int, ownerId)
            .execute('sp_VoHieuHoaTaiKhoanChuSan_Admin');

        const state = await new sql.Request(transaction!)
            .input('claim_id', sql.Int, fixture.claimId)
            .input('owner_id', sql.Int, ownerId)
            .query(`
                SELECT
                    owner.tai_khoan_bi_vo_hieu_hoa,
                    yc.ma_tai_khoan_chu_san,
                    cs.ma_chu_san AS facility_owner_id,
                    cs.trang_thai AS facility_active,
                    cs.tu_dong_gia_han
                FROM Yeu_Cau_Chu_San yc
                JOIN Nguoi_Dung owner ON owner.id = @owner_id
                JOIN Co_So cs ON cs.id = yc.ma_co_so
                WHERE yc.id = @claim_id;
            `);
        const accountStatus = await new sql.Request(transaction!)
            .input('id', sql.Int, ownerId)
            .execute('sp_KiemTraTaiKhoanHoatDong');
        const ownerList = await new sql.Request(transaction!)
            .execute('sp_LayDanhSachChuSan');

        expect(state.recordset[0].tai_khoan_bi_vo_hieu_hoa).toBe(true);
        expect(state.recordset[0].ma_tai_khoan_chu_san).toBe(ownerId);
        expect(state.recordset[0].facility_owner_id).toBe(ownerId);
        expect(state.recordset[0].facility_active).toBe(false);
        expect(state.recordset[0].tu_dong_gia_han).toBe(false);
        expect(accountStatus.recordset[0].is_active).toBe(false);
        expect(ownerList.recordset.some((owner: any) => Number(owner.ma_chu_san) === ownerId)).toBe(false);
        await expect(
            new sql.Request(transaction!)
                .input('email', sql.VarChar(255), username)
                .input('chi_quan_tri', sql.Bit, 1)
                .execute('sp_DangNhap')
        ).rejects.toThrow();
    });
});
