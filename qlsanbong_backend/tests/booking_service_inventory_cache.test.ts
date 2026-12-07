import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Response } from 'express';
import type { AuthRequest } from '../src/types';
import { memoryCache } from '../src/services/cacheService';

const { mockPool, mockRequest } = vi.hoisted(() => {
    const request = {
        input: vi.fn(),
        execute: vi.fn()
    };
    const pool = {
        request: vi.fn(() => request)
    };
    return { mockPool: pool, mockRequest: request };
});

vi.mock('../src/config/db', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../src/config/db')>();
    return { ...actual, poolPromise: Promise.resolve(mockPool) };
});

import { themDonDatVaThanhToan } from '../src/controllers/datSanController';

describe('Tồn kho dịch vụ trong đơn đặt sân', () => {
    afterEach(() => {
        memoryCache.delPrefix('danh_sach_dich_vu');
        vi.clearAllMocks();
    });

    it('xóa cache tồn kho sau khi thêm dịch vụ vào đơn', async () => {
        mockRequest.input.mockReturnValue(mockRequest);
        mockRequest.execute.mockResolvedValue({ recordset: [{ id: 45 }] });
        memoryCache.set('danh_sach_dich_vu_ALL', [{ id: 10, ton_kho: 50 }]);
        memoryCache.set('danh_sach_dich_vu_3', [{ id: 10, ton_kho: 50 }]);

        const request = {
            body: {
                ma_nguoi_dung: 1,
                ma_san: 1,
                ngay_da: '2026-12-07',
                gio_bat_dau: '19:00',
                gio_ket_thuc: '20:30',
                tien_san: 90000,
                tong_tien: 100000,
                trang_thai: 'DA_THANH_TOAN',
                dich_vu_list: [{ ma_dich_vu: 10, so_luong: 1 }]
            },
            originalUrl: '/api/dat-san/don-dat-thanh-toan',
            app: { get: vi.fn() }
        } as unknown as AuthRequest;
        const response = {
            status: vi.fn().mockReturnThis(),
            json: vi.fn().mockReturnThis()
        } as unknown as Response;

        await themDonDatVaThanhToan(request, response);

        expect(mockRequest.execute).toHaveBeenCalledWith('sp_ThemDichVu');
        expect(memoryCache.get('danh_sach_dich_vu_ALL')).toBeNull();
        expect(memoryCache.get('danh_sach_dich_vu_3')).toBeNull();
        expect(response.status).toHaveBeenCalledWith(201);
    });
});
