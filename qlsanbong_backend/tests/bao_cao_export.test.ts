import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';

const mockState = vi.hoisted(() => ({
    orders: [] as Record<string, unknown>[],
    refunds: [] as Record<string, unknown>[],
    queryParameters: [] as Record<string, unknown>[]
}));

vi.mock('../src/config/db', () => ({
    sql: { Int: 'Int', Date: 'Date' },
    poolPromise: Promise.resolve({
        request() {
            const parameters: Record<string, unknown> = {};
            const request = {
                input(name: string, _type: unknown, value: unknown) {
                    parameters[name] = value;
                    return this;
                },
                async query(query: string) {
                    mockState.queryParameters.push(parameters);
                    return {
                        recordset: query.includes('FROM Lich_Su_Hoan_Tien lh')
                            ? mockState.refunds
                            : mockState.orders
                    };
                }
            };
            return request;
        }
    })
}));

import { buildFacilityReportWorkbook } from '../src/services/baoCaoExportService';

describe('Xuất báo cáo Excel theo cơ sở', () => {
    beforeEach(() => {
        mockState.orders = [
            {
                id: 21,
                ngay_da: new Date('2026-03-04T00:00:00.000Z'),
                gio_bat_dau: '18:00',
                gio_ket_thuc: '19:00',
                ten_san: 'Sân 5',
                ten_khach_hang: 'Khách A',
                trang_thai: 'HOAN_THANH',
                phuong_thuc: 'TIEN_MAT',
                tien_san: 100000,
                tien_dich_vu: 50000,
                tong_tien: 150000,
                so_tien_da_thu: 150000,
                doanh_thu_ghi_nhan: 150000
            },
            {
                id: 22,
                ngay_da: new Date('2026-03-04T00:00:00.000Z'),
                gio_bat_dau: '20:00',
                gio_ket_thuc: '21:00',
                ten_san: 'Sân 7',
                ten_khach_hang: 'Khách B',
                trang_thai: 'DA_HUY',
                phuong_thuc: 'CHUYEN_KHOAN',
                tien_san: 80000,
                tien_dich_vu: 0,
                tong_tien: 80000,
                so_tien_da_thu: 0,
                doanh_thu_ghi_nhan: 0
            }
        ];
        mockState.refunds = [
            {
                id: 3,
                ma_don_dat: 22,
                ngay_hoan: new Date('2026-03-05T00:00:00.000Z'),
                so_tien_hoan: 20000,
                trang_thai_hoan: 'DA_HOAN',
                ly_do_huy: 'Khách hủy đơn'
            }
        ];
        mockState.queryParameters = [];
    });

    it('tạo các sheet, tính doanh thu đã ghi nhận và lọc truy vấn theo cơ sở', async () => {
        const file = await buildFacilityReportWorkbook(17, 'Cơ sở A', '2026-03-04', '2026-03-05');
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(Buffer.from(file));

        expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
            'Tong quan',
            'Doanh thu ngay',
            'Chi tiet don',
            'Hoan tien'
        ]);
        const summary = workbook.getWorksheet('Tong quan');
        expect(summary?.getCell('B14').value).toBe(150000);
        expect(summary?.getCell('B15').value).toBe(20000);
        expect(summary?.getCell('B16').value).toBe(130000);

        const daily = workbook.getWorksheet('Doanh thu ngay');
        expect(daily?.getCell('B2').value).toBe(1);
        expect(daily?.getCell('E2').value).toBe(150000);
        expect(daily?.getCell('B3').value).toBe(0);

        expect(mockState.queryParameters).toHaveLength(2);
        expect(mockState.queryParameters.every((params) => params.ma_co_so === 17)).toBe(true);
    });
});
