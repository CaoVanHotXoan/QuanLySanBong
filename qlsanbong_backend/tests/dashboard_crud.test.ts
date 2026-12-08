import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql, poolPromise } from '../src/config/db';

describe('Kiểm tra toàn bộ chức năng CRUD của Dashboard trên SQL Server', () => {
    let pool: any;
    let testSanId: number | null = null;
    let testLoaiSanId: number | null = null;
    let testDichVuId: number | null = null;
    let testKhungGioId: number | null = null;
    let testCoSoId: number | null = null;
    let testAdminCoSoId: number | null = null;
    let testOwnerId: number | null = null;
    let testAdminId: number | null = null;

    beforeAll(async () => {
        try {
            pool = await poolPromise;
        } catch (err) {
            console.warn('⚠️ SQL Server không thể kết nối trong môi trường sandbox cô lập, bỏ qua integration test.');
        }
    });

    afterAll(async () => {
        // Dọn dẹp dữ liệu test nếu còn sót
        if (testSanId) {
            try {
                await pool.request().input('id', sql.Int, testSanId).execute('sp_XoaSanBong');
            } catch (e) {}
        }
        if (testLoaiSanId) {
            try {
                await pool.request().input('id', sql.Int, testLoaiSanId).execute('sp_XoaLoaiSan');
            } catch (e) {}
        }
        if (testDichVuId) {
            try {
                await pool.request().input('id', sql.Int, testDichVuId).execute('sp_XoaDichVu');
            } catch (e) {}
        }
        if (testKhungGioId) {
            try {
                await pool.request().input('id', sql.Int, testKhungGioId).execute('sp_XoaKhungGio');
            } catch (e) {}
        }
        if (testCoSoId) {
            try {
                await pool.request()
                    .input('id', sql.Int, testCoSoId)
                    .query('DELETE FROM dbo.Co_So WHERE id = @id');
            } catch (e) {}
        }
        if (testAdminCoSoId) {
            try {
                await pool.request()
                    .input('id', sql.Int, testAdminCoSoId)
                    .query('DELETE FROM dbo.Co_So WHERE id = @id');
            } catch (e) {}
        }
        if (testOwnerId) {
            try {
                await pool.request()
                    .input('id', sql.Int, testOwnerId)
                    .query('DELETE FROM dbo.Nguoi_Dung WHERE id = @id');
            } catch (e) {}
        }
        if (testAdminId) {
            try {
                await pool.request()
                    .input('id', sql.Int, testAdminId)
                    .query('DELETE FROM dbo.Nguoi_Dung WHERE id = @id');
            } catch (e) {}
        }
    });

    // 1. KIỂM TRA CRUD LOẠI SÂN
    it('1. Thêm, Sửa, Xóa Loại Sân (Loai_San) hoạt động bình thường', async () => {
        if (!pool) return;
        // 1.1 Thêm
        const addRes = await pool.request()
            .input('ten_loai', sql.NVarChar(50), 'Sân Test Vitest')
            .input('mo_ta', sql.NVarChar(255), 'Mô tả loại sân test')
            .execute('sp_ThemLoaiSan');
        
        expect(addRes.recordset).toBeDefined();
        expect(addRes.recordset.length).toBeGreaterThan(0);
        testLoaiSanId = addRes.recordset[0].id;
        expect(testLoaiSanId).toBeGreaterThan(0);

        // 1.2 Sửa
        const editRes = await pool.request()
            .input('id', sql.Int, testLoaiSanId)
            .input('ten_loai', sql.NVarChar(50), 'Sân Test Vitest Đã Sửa')
            .input('mo_ta', sql.NVarChar(255), 'Mô tả cập nhật')
            .execute('sp_SuaLoaiSan');
        expect(editRes.recordset[0].ten_loai).toBe('Sân Test Vitest Đã Sửa');

        // 1.3 Xóa
        const delRes = await pool.request()
            .input('id', sql.Int, testLoaiSanId)
            .execute('sp_XoaLoaiSan');
        expect(delRes).toBeDefined();
        testLoaiSanId = null;
    });

    // 2. KIỂM TRA CRUD SÂN BÓNG (MỤC SÂN BÓNG)
    it('2. Thêm, Sửa, Xóa Sân Bóng (San_Bong) hoạt động bình thường', async () => {
        if (!pool) return;
        // 2.1 Thêm sân
        const addRes = await pool.request()
            .input('ten_san', sql.NVarChar(50), 'Sân Test Cỏ Nhân Tạo')
            .input('ma_loai_san', sql.Int, 1)
            .input('hinh_anh', sql.VarChar(255), 'https://res.cloudinary.com/test.jpg')
            .input('don_gia_phut', sql.Decimal(10, 2), 5000.00)
            .input('trang_thai', sql.VarChar(20), 'SAN_SANG')
            .execute('sp_ThemSanBong');

        expect(addRes.recordset).toBeDefined();
        expect(addRes.recordset.length).toBeGreaterThan(0);
        testSanId = addRes.recordset[0].id;
        expect(testSanId).toBeGreaterThan(0);
        expect(addRes.recordset[0].ten_san).toBe('Sân Test Cỏ Nhân Tạo');

        // 2.2 Sửa sân
        const editRes = await pool.request()
            .input('id', sql.Int, testSanId)
            .input('ten_san', sql.NVarChar(50), 'Sân Test Đã Cập Nhật')
            .input('ma_loai_san', sql.Int, 1)
            .input('hinh_anh', sql.VarChar(255), 'https://res.cloudinary.com/updated.jpg')
            .input('don_gia_phut', sql.Decimal(10, 2), 6000.00)
            .input('trang_thai', sql.VarChar(20), 'BAO_TRI')
            .execute('sp_SuaSanBong');

        expect(editRes.recordset[0].ten_san).toBe('Sân Test Đã Cập Nhật');
        expect(editRes.recordset[0].trang_thai).toBe('BAO_TRI');

        // 2.3 Xóa sân
        const delRes = await pool.request()
            .input('id', sql.Int, testSanId)
            .execute('sp_XoaSanBong');
        expect(delRes).toBeDefined();
        testSanId = null;
    });

    // 3. KIỂM TRA CRUD DỊCH VỤ
    it('3. Thêm, Sửa, Xóa Dịch Vụ (Dich_Vu) hoạt động bình thường', async () => {
        if (!pool) return;
        // 3.1 Thêm
        const addRes = await pool.request()
            .input('ten_dich_vu', sql.NVarChar(100), 'Nước Chanh Muối Test')
            .input('don_gia', sql.Decimal(10, 2), 15000.00)
            .input('don_vi_tinh', sql.NVarChar(20), 'Chai')
            .input('ton_kho', sql.Int, 50)
            .execute('sp_ThemDichVuMoi');

        expect(addRes.recordset).toBeDefined();
        testDichVuId = addRes.recordset[0].id;
        expect(testDichVuId).toBeGreaterThan(0);

        // 3.2 Sửa
        const editRes = await pool.request()
            .input('id', sql.Int, testDichVuId)
            .input('ten_dich_vu', sql.NVarChar(100), 'Nước Chanh Muối Test Vip')
            .input('don_gia', sql.Decimal(10, 2), 20000.00)
            .input('don_vi_tinh', sql.NVarChar(20), 'Chai')
            .input('ton_kho', sql.Int, 60)
            .execute('sp_SuaDichVu');
        expect(editRes.recordset[0].ten_dich_vu).toBe('Nước Chanh Muối Test Vip');

        // 3.3 Xóa
        await pool.request()
            .input('id', sql.Int, testDichVuId)
            .execute('sp_XoaDichVu');
        testDichVuId = null;
    });

    // 4. KIỂM TRA CRUD KHUNG GIỜ
    it('4. Thêm, Sửa, Xóa Khung Giờ (Khung_Gio) hoạt động bình thường', async () => {
        if (!pool) return;
        // 4.1 Thêm
        const addRes = await pool.request()
            .input('gio_bat_dau', sql.VarChar(5), '04:00')
            .input('gio_ket_thuc', sql.VarChar(5), '05:00')
            .input('nhan_hien_thi', sql.NVarChar(50), '4h00 Sáng')
            .input('thu_tu', sql.Int, 99)
            .input('trang_thai', sql.Bit, 1)
            .execute('sp_ThemKhungGio');

        expect(addRes.recordset).toBeDefined();
        testKhungGioId = addRes.recordset[0].id;
        expect(testKhungGioId).toBeGreaterThan(0);

        // 4.2 Sửa
        const editRes = await pool.request()
            .input('id', sql.Int, testKhungGioId)
            .input('gio_bat_dau', sql.VarChar(5), '04:00')
            .input('gio_ket_thuc', sql.VarChar(5), '05:00')
            .input('nhan_hien_thi', sql.NVarChar(50), '4h00 Ca Sớm')
            .input('thu_tu', sql.Int, 100)
            .input('trang_thai', sql.Bit, 1)
            .execute('sp_SuaKhungGio');
        expect(editRes.recordset[0].nhan_hien_thi).toBe('4h00 Ca Sớm');

        // 4.3 Xóa
        await pool.request()
            .input('id', sql.Int, testKhungGioId)
            .execute('sp_XoaKhungGio');
        testKhungGioId = null;
    });

    it('5. CRUD cơ sở hỗ trợ môn, liên kết, trạng thái và danh sách Admin', async () => {
        if (!pool) return;

        const addRes = await pool.request()
            .input('ten_co_so', sql.NVarChar(150), 'Cơ sở test Admin')
            .input('dia_chi', sql.NVarChar(255), 'Địa chỉ kiểm thử')
            .input('tinh_thanh', sql.NVarChar(100), 'Đồng Nai')
            .input('loai_san_chinh', sql.NVarChar(100), 'Bóng Đá')
            .input('da_lien_ket', sql.Bit, 1)
            .execute('dbo.sp_ThemCoSo');

        testCoSoId = Number(addRes.recordset?.[0]?.id);
        expect(testCoSoId).toBeGreaterThan(0);

        const editRes = await pool.request()
            .input('id', sql.Int, testCoSoId)
            .input('ten_co_so', sql.NVarChar(150), 'Cơ sở test Admin đã sửa')
            .input('dia_chi', sql.NVarChar(255), 'Địa chỉ kiểm thử cập nhật')
            .input('tinh_thanh', sql.NVarChar(100), 'Đồng Nai')
            .input('loai_san_chinh', sql.NVarChar(100), 'Pickleball')
            .input('ma_chu_san', sql.Int, null)
            .input('da_lien_ket', sql.Bit, 0)
            .input('trang_thai', sql.Bit, 0)
            .execute('dbo.sp_SuaCoSo');
        expect(editRes.recordset?.[0]?.id).toBe(testCoSoId);

        const listRes = await pool.request().execute('dbo.sp_LayDanhSachCoSoAdmin');
        const testFacility = listRes.recordset?.find((facility: { id: number }) => Number(facility.id) === testCoSoId);
        expect(testFacility).toMatchObject({
            ten_co_so: 'Cơ sở test Admin đã sửa',
            loai_san_chinh: 'Pickleball',
            da_lien_ket: false,
            trang_thai: false
        });

        const ownerRoleRes = await pool.request().query(`
            SELECT TOP 1 MaVaiTro
            FROM dbo.Vai_Tro
            WHERE UPPER(TenVaiTro) = 'CHU_SAN'
        `);
        const ownerRoleId = Number(ownerRoleRes.recordset?.[0]?.MaVaiTro);
        expect(ownerRoleId).toBeGreaterThan(0);

        const ownerRes = await pool.request()
            .input('ho_ten', sql.NVarChar(100), 'Chủ sân test purge')
            .input('MaVaiTro', sql.Int, ownerRoleId)
            .query(`
                INSERT INTO dbo.Nguoi_Dung (ho_ten, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @MaVaiTro)
            `);
        testOwnerId = Number(ownerRes.recordset?.[0]?.id);
        expect(testOwnerId).toBeGreaterThan(0);

        await pool.request()
            .input('id', sql.Int, testCoSoId)
            .input('ma_chu_san', sql.Int, testOwnerId)
            .query(`
                UPDATE dbo.Co_So
                SET ma_chu_san = @ma_chu_san, da_lien_ket = 1, trang_thai = 1
                WHERE id = @id
            `);

        const purgeRes = await pool.request()
            .input('id', sql.Int, testCoSoId)
            .execute('dbo.sp_XoaVinhVienCoSoAdmin');
        expect(purgeRes.recordset?.[0]).toMatchObject({
            id: testCoSoId,
            action_result: 'DELETED'
        });

        const deletedFacilityRes = await pool.request()
            .input('id', sql.Int, testCoSoId)
            .query('SELECT id FROM dbo.Co_So WHERE id = @id');
        expect(deletedFacilityRes.recordset).toHaveLength(0);
        const facilityListAfterDelete = await pool.request().execute('dbo.sp_LayDanhSachCoSoAdmin');
        expect(facilityListAfterDelete.recordset?.some(
            (facility: { id: number }) => Number(facility.id) === testCoSoId
        )).toBe(false);
        testCoSoId = null;

        const deletedOwnerRes = await pool.request()
            .input('id', sql.Int, testOwnerId)
            .query('SELECT id FROM dbo.Nguoi_Dung WHERE id = @id');
        expect(deletedOwnerRes.recordset).toHaveLength(0);

        const adminRoleRes = await pool.request().query(`
            SELECT TOP 1 MaVaiTro
            FROM dbo.Vai_Tro
            WHERE UPPER(TenVaiTro) = 'ADMIN'
        `);
        const adminRoleId = Number(adminRoleRes.recordset?.[0]?.MaVaiTro);
        expect(adminRoleId).toBeGreaterThan(0);

        const adminRes = await pool.request()
            .input('ho_ten', sql.NVarChar(100), 'Admin test purge')
            .input('MaVaiTro', sql.Int, adminRoleId)
            .query(`
                INSERT INTO dbo.Nguoi_Dung (ho_ten, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @MaVaiTro)
            `);
        testAdminId = Number(adminRes.recordset?.[0]?.id);
        expect(testAdminId).toBeGreaterThan(0);

        const adminFacilityRes = await pool.request()
            .input('ten_co_so', sql.NVarChar(150), 'Cơ sở test Admin cần giữ tài khoản')
            .input('dia_chi', sql.NVarChar(255), 'Địa chỉ kiểm thử')
            .input('tinh_thanh', sql.NVarChar(100), 'Đồng Nai')
            .execute('dbo.sp_ThemCoSo');
        testAdminCoSoId = Number(adminFacilityRes.recordset?.[0]?.id);
        expect(testAdminCoSoId).toBeGreaterThan(0);

        await pool.request()
            .input('id', sql.Int, testAdminCoSoId)
            .input('ma_chu_san', sql.Int, testAdminId)
            .query(`
                UPDATE dbo.Co_So
                SET ma_chu_san = @ma_chu_san, da_lien_ket = 1, trang_thai = 1
                WHERE id = @id
            `);

        const adminPurgeRes = await pool.request()
            .input('id', sql.Int, testAdminCoSoId)
            .execute('dbo.sp_XoaVinhVienCoSoAdmin');
        expect(adminPurgeRes.recordset?.[0]).toMatchObject({
            id: testAdminCoSoId,
            action_result: 'DELETED'
        });
        const deletedAdminFacilityRes = await pool.request()
            .input('id', sql.Int, testAdminCoSoId)
            .query('SELECT id FROM dbo.Co_So WHERE id = @id');
        expect(deletedAdminFacilityRes.recordset).toHaveLength(0);
        testAdminCoSoId = null;

        const preservedAdminRes = await pool.request()
            .input('id', sql.Int, testAdminId)
            .query('SELECT id FROM dbo.Nguoi_Dung WHERE id = @id');
        expect(preservedAdminRes.recordset).toHaveLength(1);

        testOwnerId = null;
        await pool.request()
            .input('id', sql.Int, testAdminId)
            .query('DELETE FROM dbo.Nguoi_Dung WHERE id = @id');
        testAdminId = null;
    });
});
