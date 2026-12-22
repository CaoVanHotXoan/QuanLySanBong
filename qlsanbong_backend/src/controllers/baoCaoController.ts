/**
 * =====================================================================
 * CONTROLLER: BÁO CÁO & THỐNG KÊ (BAO CAO CONTROLLER)
 * Thực thi Stored Procedures phân tích Dashboard
 * =====================================================================
 */

import { Response } from 'express';
import { sql, poolPromise } from '../config/db';
import { AuthRequest } from '../types';
import { buildFacilityReportWorkbook, buildAdminPlatformReportWorkbook } from '../services/baoCaoExportService';

const isValidIsoDate = (value: unknown): value is string => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

/**
 * Xuất báo cáo Excel theo cơ sở thuộc tài khoản chủ sân đang đăng nhập.
 * Method: GET /api/bao-cao/xuat-excel?ma_co_so=1&tu_ngay=YYYY-MM-DD&den_ngay=YYYY-MM-DD
 */
export const xuatBaoCaoExcel = async (req: AuthRequest, res: Response) => {
    const facilityId = Number(req.query.ma_co_so);
    const ownerId = Number(req.user?.id);
    const { tu_ngay, den_ngay } = req.query;

    if (!Number.isInteger(facilityId) || facilityId <= 0) {
        return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
    }
    if (!isValidIsoDate(tu_ngay) || !isValidIsoDate(den_ngay)) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng chọn ngày hợp lệ theo định dạng YYYY-MM-DD.'
        });
    }
    const rangeDays = (Date.parse(`${den_ngay}T00:00:00.000Z`) - Date.parse(`${tu_ngay}T00:00:00.000Z`)) / 86400000;
    if (rangeDays < 0) {
        return res.status(400).json({ success: false, message: 'Từ ngày không được lớn hơn đến ngày.' });
    }
    if (rangeDays > 365) {
        return res.status(400).json({ success: false, message: 'Khoảng thời gian xuất báo cáo tối đa là 1 năm.' });
    }

    try {
        const pool = await poolPromise;
        const facilityResult = await pool.request()
            .input('ma_co_so', sql.Int, facilityId)
            .input('ma_chu_san', sql.Int, ownerId)
            .query('SELECT id, ten_co_so FROM Co_So WHERE id = @ma_co_so AND ma_chu_san = @ma_chu_san');
        const facility = facilityResult.recordset?.[0];
        if (!facility) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy cơ sở hoặc bạn không có quyền xuất báo cáo cơ sở này.'
            });
        }

        const buffer = await buildFacilityReportWorkbook(
            facilityId,
            facility.ten_co_so,
            tu_ngay,
            den_ngay
        );
        const filename = `BaoCao_CoSo_${facilityId}_${tu_ngay}_${den_ngay}.xlsx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(Buffer.from(buffer));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Lỗi không xác định';
        console.error('Lỗi xuất báo cáo Excel theo cơ sở:', message);
        return res.status(500).json({
            success: false,
            message: 'Không thể tạo báo cáo Excel. Vui lòng thử lại.'
        });
    }
};

/**
 * Xuất báo cáo Excel Tổng quan sàn cho Admin.
 * Method: GET /api/bao-cao/admin/xuat-excel?tu_ngay=YYYY-MM-DD&den_ngay=YYYY-MM-DD
 */
export const xuatBaoCaoSanAdminExcel = async (req: AuthRequest, res: Response) => {
    const { tu_ngay, den_ngay } = req.query;

    if (!isValidIsoDate(tu_ngay) || !isValidIsoDate(den_ngay)) {
        return res.status(400).json({
            success: false,
            message: 'Vui lòng chọn ngày hợp lệ theo định dạng YYYY-MM-DD.'
        });
    }
    const rangeDays = (Date.parse(`${den_ngay}T00:00:00.000Z`) - Date.parse(`${tu_ngay}T00:00:00.000Z`)) / 86400000;
    if (rangeDays < 0) {
        return res.status(400).json({ success: false, message: 'Từ ngày không được lớn hơn đến ngày.' });
    }
    if (rangeDays > 365) {
        return res.status(400).json({ success: false, message: 'Khoảng thời gian xuất báo cáo tối đa là 1 năm.' });
    }

    try {
        const buffer = await buildAdminPlatformReportWorkbook(tu_ngay, den_ngay);
        const filename = `BaoCao_TongQuanSan_${tu_ngay}_${den_ngay}.xlsx`;
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(Buffer.from(buffer));
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Lỗi không xác định';
        console.error('Lỗi xuất báo cáo Excel Tổng quan sàn:', message);
        return res.status(500).json({
            success: false,
            message: 'Không thể tạo báo cáo Excel Tổng quan sàn. Vui lòng thử lại.'
        });
    }
};

/**
 * 1. Thống kê báo cáo doanh thu theo khoảng thời gian
 * Method: GET /api/bao-cao/doanh-thu?tu_ngay=YYYY-MM-DD&den_ngay=YYYY-MM-DD
 */
export const baoCaoDoanhThu = async (req: AuthRequest, res: Response) => {
    try {
        const { tu_ngay, den_ngay } = req.query;

        if (!tu_ngay || !den_ngay) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ tu_ngay và den_ngay (Định dạng: YYYY-MM-DD)!'
            });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('tu_ngay', sql.Date, tu_ngay as string)
            .input('den_ngay', sql.Date, den_ngay as string)
            .execute('sp_BaoCaoDoanhThu');

        const tongQuan = result.recordsets[0] ? result.recordsets[0][0] : {};
        const chiTietTheoNgay = result.recordsets[1] || [];

        return res.status(200).json({
            success: true,
            data: {
                tong_quan: tongQuan,
                chi_tiet_ngay: chiTietTheoNgay
            }
        });
    } catch (error: any) {
        console.error('Lỗi sp_BaoCaoDoanhThu:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy báo cáo doanh thu'
        });
    }
};

/**
 * 2. Thống kê doanh thu phục vụ vẽ biểu đồ (Ngày, Tuần, Tháng)
 * Method: GET /api/bao-cao/doanh-thu-bieu-do?kieu=NGAY|TUAN|THANG&ngay_moc=YYYY-MM-DD
 */
export const baoCaoDoanhThuBieuDo = async (req: AuthRequest, res: Response) => {
    try {
        const kieu = (req.query.kieu as string) || 'NGAY';
        const ngay_moc = (req.query.ngay_moc as string) || null;

        const pool = await poolPromise;
        const result = await pool.request()
            .input('kieu_thoi_gian', sql.VarChar(10), kieu.toUpperCase())
            .input('ngay_moc', sql.Date, ngay_moc)
            .execute('sp_BaoCaoDoanhThuBieuDo');

        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi sp_BaoCaoDoanhThuBieuDo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy dữ liệu biểu đồ doanh thu'
        });
    }
};

/**
 * 3. Top dịch vụ bán chạy nhất (Pie / Donut chart & Ranking list)
 * Method: GET /api/bao-cao/top-dich-vu?top=5
 */
export const topDichVuBanChay = async (req: AuthRequest, res: Response) => {
    try {
        const top_n = parseInt((req.query.top as string) || '5', 10);
        const pool = await poolPromise;
        const result = await pool.request()
            .input('top_n', sql.Int, top_n)
            .execute('sp_TopDichVuBanChay');

        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi sp_TopDichVuBanChay:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách top dịch vụ'
        });
    }
};

/**
 * 4. Lấy danh sách đơn đặt sân mới nhất (Recent Bookings)
 * Method: GET /api/bao-cao/don-moi-nhat?limit=5
 */
export const layDonDatMoiNhat = async (req: AuthRequest, res: Response) => {
    try {
        const so_luong = parseInt((req.query.limit as string) || '5', 10);
        const pool = await poolPromise;
        const result = await pool.request()
            .input('so_luong', sql.Int, so_luong)
            .execute('sp_LayDonDatMoiNhat');

        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi sp_LayDonDatMoiNhat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách đơn đặt sân mới nhất'
        });
    }
};

/**
 * 5. Lấy trạng thái sân trực quan theo thời gian thực
 * Method: GET /api/bao-cao/trang-thai-san?ngay=YYYY-MM-DD
 */
export const layTrangThaiSanTrucQuan = async (req: AuthRequest, res: Response) => {
    try {
        const ngay = (req.query.ngay as string) || null;
        const pool = await poolPromise;
        const result = await pool.request()
            .input('ngay_da', sql.Date, ngay)
            .input('gio_hien_tai', sql.Time, null)
            .execute('sp_LayTrangThaiSanTrucQuan');

        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi sp_LayTrangThaiSanTrucQuan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy trạng thái trực quan các sân bóng'
        });
    }
};

/**
 * 6. Lấy tổng doanh thu của ngày (hôm nay hoặc ngày chỉ định)
 * Method: GET /api/bao-cao/doanh-thu-ngay?ngay=YYYY-MM-DD
 * Procedure: sp_LayDoanhThuNgay
 */
export const layDoanhThuNgay = async (req: AuthRequest, res: Response) => {
    try {
        const ngay = (req.query.ngay as string) || null;
        const pool = await poolPromise;
        const result = await pool.request()
            .input('ngay_da', sql.Date, ngay)
            .execute('sp_LayDoanhThuNgay');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || {
                ngay_da: ngay,
                tong_doanh_thu: 0,
                tong_so_don: 0,
                tien_san: 0,
                tien_dich_vu: 0
            }
        });
    } catch (error: any) {
        console.error('Lỗi sp_LayDoanhThuNgay:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy doanh thu ngày'
        });
    }
};

