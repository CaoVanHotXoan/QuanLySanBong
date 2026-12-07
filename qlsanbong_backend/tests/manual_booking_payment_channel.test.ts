import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ConnectionPool, Transaction } from 'mssql';
import { sql, poolPromise } from '../src/config/db';

describe('Quy tắc thanh toán và đối soát Chủ sân', () => {
    let pool: ConnectionPool | null = null;
    let transaction: Transaction | null = null;

    beforeAll(async () => {
        try {
            pool = await poolPromise;
        } catch {
            console.warn('SQL Server không khả dụng; bỏ qua kiểm thử tích hợp thanh toán đơn thủ công.');
        }
    });

    afterEach(async () => {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch {
                // A failed stored procedure may already have rolled back the test transaction.
            }
            transaction = null;
        }
    });

    it('ghi nhận giao dịch thêm/sửa thủ công là tiền trực tiếp của Chủ sân', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1
                s.id AS court_id,
                s.ma_co_so AS facility_id,
                (SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id) AS customer_id
            FROM San s
            ORDER BY s.id;
        `);
        const courtId = fixture.recordset[0]?.court_id as number | undefined;
        const customerId = fixture.recordset[0]?.customer_id as number | undefined;
        if (!courtId || !customerId) return;

        const added = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-30T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '09:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '10:00:00')
            .input('tien_san', sql.Decimal(10, 2), 100000)
            .input('tong_tien', sql.Decimal(10, 2), 100000)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('trang_thai', sql.VarChar(30), 'DA_THANH_TOAN')
            .input('so_tien', sql.Decimal(10, 2), 100000)
            .execute('sp_ThemDonDatVaThanhToan');
        const addedBookingId = added.recordset[0].id as number;

        const unpaid = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-31T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '11:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '12:00:00')
            .input('tien_san', sql.Decimal(10, 2), 120000)
            .input('tong_tien', sql.Decimal(10, 2), 120000)
            .input('trang_thai', sql.VarChar(30), 'CHO_THANH_TOAN')
            .execute('sp_ThemDonDatVaThanhToan');
        const editedBookingId = unpaid.recordset[0].id as number;

        await request()
            .input('id', sql.Int, editedBookingId)
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-31T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '11:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '12:00:00')
            .input('tien_san', sql.Decimal(10, 2), 120000)
            .input('tong_tien', sql.Decimal(10, 2), 120000)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('trang_thai', sql.VarChar(30), 'DA_THANH_TOAN')
            .input('so_tien', sql.Decimal(10, 2), 120000)
            .input('kenh_thu', sql.VarChar(20), 'TAI_SAN')
            .execute('sp_SuaDonDatVaThanhToan');

        const payments = await request()
            .input('added_id', sql.Int, addedBookingId)
            .input('edited_id', sql.Int, editedBookingId)
            .query(`
                SELECT ma_don_dat, so_tien, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                FROM Thanh_Toan
                WHERE ma_don_dat IN (@added_id, @edited_id);
            `);

        expect(payments.recordset).toHaveLength(2);
        for (const payment of payments.recordset) {
            const expectedAmount = payment.ma_don_dat === addedBookingId ? 100000 : 120000;
            expect(Number(payment.so_tien)).toBe(expectedAmount);
            expect(payment.kenh_thu).toBe('TAI_SAN');
            expect(Number(payment.so_tien_phi_san)).toBe(0);
            expect(Number(payment.so_tien_chu_san)).toBe(expectedAmount);
            expect(payment.trang_thai_doi_soat).toBe('TRUC_TIEP_CHU_SAN');
        }
    });

    it('ghi nhận đơn thủ công được chọn thu hộ web vào ví thu hộ khi thêm và sửa', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1
                s.id AS court_id,
                s.ma_co_so AS facility_id,
                ISNULL(cs.ty_le_phi_san, 0) AS fee_rate,
                (SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id) AS customer_id
            FROM San s
            INNER JOIN Co_So cs ON cs.id = s.ma_co_so
            ORDER BY s.id;
        `);
        const courtId = fixture.recordset[0]?.court_id as number | undefined;
        const facilityId = fixture.recordset[0]?.facility_id as number | undefined;
        const feeRate = Number(fixture.recordset[0]?.fee_rate || 0);
        const customerId = fixture.recordset[0]?.customer_id as number | undefined;
        if (!courtId || !facilityId || !customerId) return;

        const walletBeforeResult = await request()
            .input('ma_co_so', sql.Int, facilityId)
            .execute('dbo.sp_LayTongQuanDoiSoatChuSan');
        const walletBefore = walletBeforeResult.recordset[0];

        const added = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-25T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '09:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '10:00:00')
            .input('tien_san', sql.Decimal(10, 2), 100000)
            .input('tong_tien', sql.Decimal(10, 2), 100000)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('trang_thai', sql.VarChar(30), 'DA_THANH_TOAN')
            .input('so_tien', sql.Decimal(10, 2), 100000)
            .input('thu_ho_web', sql.Bit, 1)
            .execute('sp_ThemDonDatVaThanhToan');
        const addedBookingId = added.recordset[0].id as number;

        const unpaid = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-26T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '11:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '12:00:00')
            .input('tien_san', sql.Decimal(10, 2), 120000)
            .input('tong_tien', sql.Decimal(10, 2), 120000)
            .input('trang_thai', sql.VarChar(30), 'CHO_THANH_TOAN')
            .execute('sp_ThemDonDatVaThanhToan');
        const editedBookingId = unpaid.recordset[0].id as number;

        await request()
            .input('id', sql.Int, editedBookingId)
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-26T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '11:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '12:00:00')
            .input('tien_san', sql.Decimal(10, 2), 120000)
            .input('tong_tien', sql.Decimal(10, 2), 120000)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('trang_thai', sql.VarChar(30), 'DA_COC')
            .input('so_tien', sql.Decimal(10, 2), 36000)
            .input('thu_ho_web', sql.Bit, 1)
            .execute('sp_SuaDonDatVaThanhToan');

        const payments = await request()
            .input('added_id', sql.Int, addedBookingId)
            .input('edited_id', sql.Int, editedBookingId)
            .query(`
                SELECT ma_don_dat, ma_co_so, so_tien, kenh_thu, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                FROM Thanh_Toan
                WHERE ma_don_dat IN (@added_id, @edited_id);
            `);

        expect(payments.recordset).toHaveLength(2);
        for (const payment of payments.recordset) {
            const grossAmount = payment.ma_don_dat === addedBookingId ? 100000 : 36000;
            const expectedFee = Math.round(grossAmount * feeRate / 100);
            expect(Number(payment.ma_co_so)).toBe(facilityId);
            expect(Number(payment.so_tien)).toBe(grossAmount);
            expect(payment.kenh_thu).toBe('SAN_THU_HO');
            expect(Number(payment.so_tien_phi_san)).toBe(expectedFee);
            expect(Number(payment.so_tien_chu_san)).toBe(grossAmount - expectedFee);
            expect(payment.trang_thai_doi_soat).toBe('CHUA_DOI_SOAT');
        }

        const walletAfterResult = await request()
            .input('ma_co_so', sql.Int, facilityId)
            .execute('dbo.sp_LayTongQuanDoiSoatChuSan');
        const walletAfter = walletAfterResult.recordset[0];
        expect(Number(walletAfter.tong_san_thu_ho) - Number(walletBefore.tong_san_thu_ho)).toBe(136000);
        expect(Number(walletAfter.so_giao_dich_chua_rut) - Number(walletBefore.so_giao_dich_chua_rut)).toBe(2);
        expect(Number(walletAfter.so_du_kha_dung)).toBeGreaterThanOrEqual(Number(walletBefore.so_du_kha_dung));
    });

    it('từ chối tạo đơn có khoảng giờ chồng lấn với đơn hiện có trên cùng sân', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1
                s.id AS court_id,
                (SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id) AS customer_id
            FROM San s
            ORDER BY s.id;
        `);
        const courtId = fixture.recordset[0]?.court_id as number | undefined;
        const customerId = fixture.recordset[0]?.customer_id as number | undefined;
        if (!courtId || !customerId) return;

        const createBooking = (startTime: string, endTime: string) => request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-27T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), startTime)
            .input('gio_ket_thuc', sql.VarChar(8), endTime)
            .input('tien_san', sql.Decimal(10, 2), 90000)
            .input('tong_tien', sql.Decimal(10, 2), 90000)
            .input('trang_thai', sql.VarChar(30), 'CHO_THANH_TOAN')
            .execute('sp_ThemDonDatVaThanhToan');

        await createBooking('09:00:00', '10:00:00');
        await expect(createBooking('09:30:00', '10:30:00'))
            .rejects.toThrow('Khung giờ này sân đã có người đặt');
    });

    it('ghi nhận thanh toán POS trực tiếp mà vẫn giữ nguyên giao dịch thu hộ trước đó', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1
                s.id AS court_id,
                s.ma_co_so AS facility_id,
                (SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id) AS customer_id
            FROM San s
            INNER JOIN Co_So cs ON cs.id = s.ma_co_so
            WHERE cs.trang_thai = 1
            ORDER BY s.id;
        `);
        const courtId = fixture.recordset[0]?.court_id as number | undefined;
        const facilityId = fixture.recordset[0]?.facility_id as number | undefined;
        const customerId = fixture.recordset[0]?.customer_id as number | undefined;
        if (!courtId || !facilityId || !customerId) return;

        const added = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-28T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '12:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '13:00:00')
            .input('tien_san', sql.Decimal(10, 2), 100000)
            .input('tong_tien', sql.Decimal(10, 2), 100000)
            .input('trang_thai', sql.VarChar(30), 'CHO_THANH_TOAN')
            .execute('sp_ThemDonDatVaThanhToan');
        const bookingId = added.recordset[0].id as number;

        await request()
            .input('ma_don_dat', sql.Int, bookingId)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('loai_thanh_toan', sql.VarChar(20), 'DAT_COC')
            .input('so_tien', sql.Decimal(10, 2), 30000)
            .input('ma_co_so', sql.Int, facilityId)
            .execute('sp_ThanhToanDon');

        await request()
            .input('ma_don_dat', sql.Int, bookingId)
            .input('ma_co_so', sql.Int, facilityId)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('so_tien', sql.Decimal(10, 2), 70000)
            .input('ma_giao_dich', sql.VarChar(100), `GD_POS_TEST_${Date.now()}`)
            .input('cap_nhat_trang_thai_don', sql.Bit, 1)
            .execute('dbo.sp_GhiNhanThanhToanPOS');

        const payments = await request()
            .input('booking_id', sql.Int, bookingId)
            .query(`
                SELECT so_tien, kenh_thu, ma_co_so, so_tien_phi_san, so_tien_chu_san, trang_thai_doi_soat
                FROM Thanh_Toan
                WHERE ma_don_dat = @booking_id
                ORDER BY id;
            `);

        expect(payments.recordset).toHaveLength(2);
        expect(payments.recordset[0].kenh_thu).toBe('SAN_THU_HO');
        expect(Number(payments.recordset[0].so_tien)).toBe(30000);
        expect(payments.recordset[1].kenh_thu).toBe('TAI_SAN');
        expect(Number(payments.recordset[1].so_tien)).toBe(70000);
        for (const payment of payments.recordset.slice(1)) {
            expect(Number(payment.ma_co_so)).toBe(facilityId);
            expect(Number(payment.so_tien_phi_san)).toBe(0);
            expect(Number(payment.so_tien_chu_san)).toBe(Number(payment.so_tien));
            expect(payment.trang_thai_doi_soat).toBe('TRUC_TIEP_CHU_SAN');
        }

        await request()
            .input('id', sql.Int, bookingId)
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-28T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '12:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '13:00:00')
            .input('tong_tien', sql.Decimal(10, 2), 100000)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('trang_thai', sql.VarChar(30), 'DA_THANH_TOAN')
            .input('so_tien', sql.Decimal(10, 2), 100000)
            .input('thu_ho_web', sql.Bit, 1)
            .execute('sp_SuaDonDatVaThanhToan');

        const reclassifiedPayments = await request()
            .input('booking_id', sql.Int, bookingId)
            .query(`
                SELECT so_tien, kenh_thu, trang_thai_doi_soat
                FROM Thanh_Toan
                WHERE ma_don_dat = @booking_id
                ORDER BY id;
            `);
        expect(reclassifiedPayments.recordset.map((payment: { so_tien: number }) => Number(payment.so_tien)))
            .toEqual([30000, 70000]);
        expect(reclassifiedPayments.recordset.map((payment: { kenh_thu: string }) => payment.kenh_thu))
            .toEqual(['SAN_THU_HO', 'SAN_THU_HO']);
    });

    it('không cho bật lại PayOS riêng trong cấu hình cơ sở', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query('SELECT TOP 1 id FROM Co_So ORDER BY id;');
        const facilityId = fixture.recordset[0]?.id as number | undefined;
        if (!facilityId) return;

        const config = await request()
            .input('ma_co_so', sql.Int, facilityId)
            .input('che_do_thanh_toan', sql.VarChar(20), 'PAYOS_RIENG')
            .execute('dbo.sp_CapNhatCauHinhThanhToanCoSo');

        expect(config.recordset[0]?.che_do_thanh_toan).toBe('SAN_THU_HO');
    });

    it('thu hộ qua Sàn cho đơn online mới dù cơ sở còn cấu hình PayOS riêng cũ', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1
                s.id AS court_id,
                s.ma_co_so AS facility_id,
                (SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id) AS customer_id
            FROM San s
            ORDER BY s.id;
        `);
        const courtId = fixture.recordset[0]?.court_id as number | undefined;
        const facilityId = fixture.recordset[0]?.facility_id as number | undefined;
        const customerId = fixture.recordset[0]?.customer_id as number | undefined;
        if (!courtId || !facilityId || !customerId) return;

        const added = await request()
            .input('ma_nguoi_dung', sql.Int, customerId)
            .input('ma_san', sql.Int, courtId)
            .input('ngay_da', sql.Date, new Date('2099-12-29T00:00:00'))
            .input('gio_bat_dau', sql.VarChar(8), '16:00:00')
            .input('gio_ket_thuc', sql.VarChar(8), '17:00:00')
            .input('tien_san', sql.Decimal(10, 2), 130000)
            .input('tong_tien', sql.Decimal(10, 2), 130000)
            .input('trang_thai', sql.VarChar(30), 'CHO_THANH_TOAN')
            .execute('sp_ThemDonDatVaThanhToan');
        const bookingId = added.recordset[0].id as number;

        await request()
            .input('facility_id', sql.Int, facilityId)
            .query("UPDATE Co_So SET che_do_thanh_toan = 'PAYOS_RIENG' WHERE id = @facility_id;");

        await request()
            .input('ma_don_dat', sql.Int, bookingId)
            .input('phuong_thuc', sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('loai_thanh_toan', sql.VarChar(20), 'TRA_HET')
            .input('so_tien', sql.Decimal(10, 2), 130000)
            .input('ma_co_so', sql.Int, facilityId)
            .execute('sp_ThanhToanDon');

        const payment = await request()
            .input('booking_id', sql.Int, bookingId)
            .query('SELECT kenh_thu FROM Thanh_Toan WHERE ma_don_dat = @booking_id;');

        expect(payment.recordset[0]?.kenh_thu).toBe('SAN_THU_HO');
    });
});
