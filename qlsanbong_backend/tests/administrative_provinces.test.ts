import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { ConnectionPool, Transaction } from 'mssql';
import { sql, poolPromise } from '../src/config/db';

describe('Danh mục đơn vị hành chính cấp tỉnh mới', () => {
    let pool: ConnectionPool | null = null;
    let transaction: Transaction | null = null;

    beforeAll(async () => {
        try {
            pool = await poolPromise;
        } catch {
            console.warn('SQL Server không khả dụng; bỏ qua kiểm thử danh mục tỉnh/thành.');
        }
    });

    afterEach(async () => {
        if (transaction) {
            try {
                await transaction.rollback();
            } catch {
                // The procedure may already have rolled back the test transaction.
            }
            transaction = null;
        }
    });

    it('chuẩn hóa địa danh cũ, cập nhật 34 đơn vị và trả thống kê mới cho bản đồ', async () => {
        if (!pool) return;

        transaction = new sql.Transaction(pool);
        await transaction.begin();
        const request = () => new sql.Request(transaction!);
        const fixture = await request().query(`
            SELECT TOP 1 id
            FROM Co_So
            WHERE trang_thai = 1
            ORDER BY id;
        `);
        const facilityId = fixture.recordset[0]?.id as number | undefined;
        if (!facilityId) return;

        await request()
            .input('facility_id', sql.Int, facilityId)
            .query("UPDATE Co_So SET tinh_thanh = N'Bình Dương' WHERE id = @facility_id;");
        await request().execute('dbo.sp_CapNhatDanhMucTinhThanhHanhChinhMoi');

        const normalized = await request()
            .input('facility_id', sql.Int, facilityId)
            .query('SELECT tinh_thanh FROM Co_So WHERE id = @facility_id;');
        expect(normalized.recordset[0]?.tinh_thanh).toBe('Hồ Chí Minh');

        const provinces = await request().execute('dbo.sp_LayDanhSachTinhThanh');
        expect(provinces.recordset).toHaveLength(34);
        expect(provinces.recordset.map((province: { ten_ngan: string }) => province.ten_ngan))
            .toContain('Hồ Chí Minh');
        expect(provinces.recordset.map((province: { ten_ngan: string }) => province.ten_ngan))
            .not.toContain('Bình Dương');
        expect(provinces.recordset
            .filter((province: { ten_tinh: string }) => province.ten_tinh.startsWith('Thành phố')))
            .toHaveLength(6);

        const mapSummary = await request().execute('dbo.sp_LayDuLieuBanDoTongHop');
        expect(mapSummary.recordsets[1]).toHaveLength(34);
        expect(mapSummary.recordsets[0]).toHaveLength(3);

        const filteredFacilities = await request()
            .input('tinh_thanh', sql.NVarChar(100), 'Hồ Chí Minh')
            .execute('dbo.sp_LayDanhSachCoSo');
        expect(filteredFacilities.recordset.some((facility: { id: number }) => facility.id === facilityId)).toBe(true);
    });
});
