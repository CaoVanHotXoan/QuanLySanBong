"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.kiemTraThanhToanLichCoDinh = exports.taoQrThanhToanLichCoDinh = exports.xoaDoiSanAdmin = exports.suaDoiSanAdmin = exports.themDoiSanAdmin = exports.layDanhSachDoiSan = exports.timKiemCaTrong = exports.xoaLichCoDinh = exports.capNhatLichCoDinh = exports.huyLichCoDinh = exports.doiTrangThaiLichCoDinh = exports.themLichCoDinh = exports.goiYKhungGioTrongLichCoDinh = exports.kiemTraTrungLichCoDinh = exports.layChiTietLichCoDinh = exports.layDanhSachLichCoDinh = void 0;
const db_1 = require("../../config/db");
const cacheService_1 = __importDefault(require("../../services/cacheService"));
const datSanService = __importStar(require("../../services/datSanService"));
const payos_1 = __importDefault(require("../../config/payos"));
const helpers_1 = require("./helpers");
const layDanhSachLichCoDinh = async (req, res) => {
    try {
        const { trang_thai, ma_san, tu_khoa, ma_chu_san, ma_co_so } = req.query;
        const list = await datSanService.layDanhSachLichCoDinh({
            trang_thai: trang_thai ? String(trang_thai) : undefined,
            ma_san: ma_san ? Number(ma_san) : undefined,
            tu_khoa: tu_khoa ? String(tu_khoa) : undefined,
            ma_chu_san: ma_chu_san ? Number(ma_chu_san) : undefined,
            ma_co_so: ma_co_so ? Number(ma_co_so) : undefined
        });
        return res.status(200).json({
            success: true,
            data: list
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách lịch cố định'
        });
    }
};
exports.layDanhSachLichCoDinh = layDanhSachLichCoDinh;
const layChiTietLichCoDinh = async (req, res) => {
    try {
        const { id } = req.params;
        const data = await datSanService.layChiTietLichCoDinh(Number(id));
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi layChiTietLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy chi tiết lịch cố định'
        });
    }
};
exports.layChiTietLichCoDinh = layChiTietLichCoDinh;
const kiemTraTrungLichCoDinh = async (req, res) => {
    try {
        const { ma_san, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, don_gia_moi_buoi } = req.body;
        if (!ma_san || !cac_thu_trong_tuan || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin: Sân, thứ trong tuần, khung giờ và khoảng ngày!'
            });
        }
        const data = await datSanService.kiemTraTrungLichCoDinh({
            ma_san: Number(ma_san),
            cac_thu_trong_tuan: String(cac_thu_trong_tuan),
            gio_bat_dau: String(gio_bat_dau),
            gio_ket_thuc: String(gio_ket_thuc),
            tu_ngay: String(tu_ngay),
            den_ngay: String(den_ngay),
            don_gia_moi_buoi: Number(don_gia_moi_buoi || 0)
        });
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraTrungLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kiểm tra trùng lịch'
        });
    }
};
exports.kiemTraTrungLichCoDinh = kiemTraTrungLichCoDinh;
const goiYKhungGioTrongLichCoDinh = async (req, res) => {
    try {
        const { ma_san, danh_sach_ma_san, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay } = req.body || {};
        const courtIds = Array.isArray(danh_sach_ma_san) && danh_sach_ma_san.length > 0
            ? Array.from(new Set(danh_sach_ma_san.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)))
            : (ma_san && Number(ma_san) > 0 ? [Number(ma_san)] : []);
        if (courtIds.length === 0 || !cac_thu_trong_tuan || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin sân, thứ, khung giờ và khoảng ngày.'
            });
        }
        const pool = await db_1.poolPromise;
        const perCourtLists = [];
        for (const courtId of courtIds) {
            const result = await pool.request()
                .input('ma_san', db_1.sql.Int, courtId)
                .input('cac_thu_trong_tuan', db_1.sql.VarChar(50), String(cac_thu_trong_tuan))
                .input('gio_bat_dau_mong_muon', db_1.sql.VarChar(8), String(gio_bat_dau))
                .input('gio_ket_thuc_mong_muon', db_1.sql.VarChar(8), String(gio_ket_thuc))
                .input('tu_ngay', db_1.sql.Date, String(tu_ngay))
                .input('den_ngay', db_1.sql.Date, String(den_ngay))
                .execute('dbo.sp_GoiYKhungGioTrongLichCoDinh');
            perCourtLists.push(result.recordset || []);
        }
        let commonSuggestions = perCourtLists[0] || [];
        for (let i = 1; i < perCourtLists.length; i++) {
            const keySet = new Set(perCourtLists[i].map((s) => `${s.gio_bat_dau}|${s.thoi_luong_phut}`));
            commonSuggestions = commonSuggestions.filter((s) => keySet.has(`${s.gio_bat_dau}|${s.thoi_luong_phut}`));
        }
        return res.status(200).json({
            success: true,
            data: commonSuggestions.slice(0, 8)
        });
    }
    catch (error) {
        console.error('Lỗi goiYKhungGioTrongLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể gợi ý khung giờ trống.'
        });
    }
};
exports.goiYKhungGioTrongLichCoDinh = goiYKhungGioTrongLichCoDinh;
const themLichCoDinh = async (req, res) => {
    try {
        const { ma_san, ten_doi_bong, so_dien_thoai, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, don_gia_moi_buoi, tien_coc, bo_qua_ngay_trung, ghi_chu } = req.body;
        if (!ma_san || !ten_doi_bong || !so_dien_thoai || !cac_thu_trong_tuan || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ các thông tin bắt buộc của hợp đồng lịch cố định!'
            });
        }
        const isCreatingNewCustomer = Boolean(req.body.tao_khach_moi) || req.body.ma_nguoi_dung === null;
        const currentUserId = isCreatingNewCustomer
            ? null
            : (req.body.ma_nguoi_dung ? Number(req.body.ma_nguoi_dung) : (req.user?.id || null));
        const result = await datSanService.themLichCoDinh({
            ma_nguoi_dung: currentUserId ? Number(currentUserId) : undefined,
            ma_san: Number(ma_san),
            ten_doi_bong: String(ten_doi_bong).trim(),
            so_dien_thoai: String(so_dien_thoai).trim(),
            cac_thu_trong_tuan: String(cac_thu_trong_tuan),
            gio_bat_dau: String(gio_bat_dau),
            gio_ket_thuc: String(gio_ket_thuc),
            tu_ngay: String(tu_ngay),
            den_ngay: String(den_ngay),
            don_gia_moi_buoi: Number(don_gia_moi_buoi || 0),
            tien_coc: Number(tien_coc || 0),
            bo_qua_ngay_trung: Boolean(bo_qua_ngay_trung),
            ghi_chu: ghi_chu ? String(ghi_chu) : undefined
        });
        // Bắn Socket.IO cập nhật real-time lịch sân
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }
        return res.status(201).json({
            success: true,
            message: `Tạo hợp đồng lịch cố định cho "${ten_doi_bong}" thành công! Đã tự động sinh ${result.danh_sach_buoi?.length || 0} buổi thi đấu.`,
            data: result
        });
    }
    catch (error) {
        console.error('Lỗi themLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tạo hợp đồng lịch cố định'
        });
    }
};
exports.themLichCoDinh = themLichCoDinh;
const doiTrangThaiLichCoDinh = async (req, res) => {
    try {
        const { id } = req.params;
        const { trang_thai, ghi_chu } = req.body;
        if (!trang_thai) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp trạng thái mới!'
            });
        }
        const updated = await datSanService.doiTrangThaiLichCoDinh(Number(id), String(trang_thai), ghi_chu);
        return res.status(200).json({
            success: true,
            message: 'Cập nhật trạng thái hợp đồng thành công!',
            data: updated
        });
    }
    catch (error) {
        console.error('Lỗi doiTrangThaiLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đổi trạng thái lịch cố định'
        });
    }
};
exports.doiTrangThaiLichCoDinh = doiTrangThaiLichCoDinh;
const huyLichCoDinh = async (req, res) => {
    try {
        const { id } = req.params;
        const { ly_do } = req.body;
        const cancelled = await datSanService.huyLichCoDinh(Number(id), ly_do);
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã hủy hợp đồng lịch cố định và tự động giải phóng các ca đá chưa diễn ra!',
            data: cancelled
        });
    }
    catch (error) {
        console.error('Lỗi huyLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi hủy hợp đồng lịch cố định'
        });
    }
};
exports.huyLichCoDinh = huyLichCoDinh;
const capNhatLichCoDinh = async (req, res) => {
    try {
        const { id } = req.params;
        const { ten_doi_bong, so_dien_thoai, don_gia_moi_buoi, tien_coc, trang_thai, ghi_chu } = req.body;
        const updated = await datSanService.capNhatLichCoDinh({
            id: Number(id),
            ten_doi_bong,
            so_dien_thoai,
            don_gia_moi_buoi: don_gia_moi_buoi !== undefined ? Number(don_gia_moi_buoi) : undefined,
            tien_coc: tien_coc !== undefined ? Number(tien_coc) : undefined,
            trang_thai,
            ghi_chu
        });
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật hợp đồng lịch cố định thành công!',
            data: updated
        });
    }
    catch (error) {
        console.error('Lỗi capNhatLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật hợp đồng lịch cố định'
        });
    }
};
exports.capNhatLichCoDinh = capNhatLichCoDinh;
const xoaLichCoDinh = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await datSanService.xoaLichCoDinh(Number(id));
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã xóa vĩnh viễn hợp đồng lịch cố định thành công!',
            data: result
        });
    }
    catch (error) {
        console.error('Lỗi xoaLichCoDinh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa hợp đồng lịch cố định'
        });
    }
};
exports.xoaLichCoDinh = xoaLichCoDinh;
/**
 * Tìm kiếm ngày và ca trống cho khách hàng (7 - 30 ngày)
 * Method: GET /api/dat-san/tim-ca-trong
 * Procedure: sp_TimKiemCaTrong
 */
const timKiemCaTrong = async (req, res) => {
    try {
        const { ma_san, ma_loai_san, tu_ngay, so_ngay, buoi } = req.query;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_san', db_1.sql.Int, ma_san && ma_san !== 'ALL' ? parseInt(String(ma_san), 10) : null)
            .input('ma_loai_san', db_1.sql.Int, ma_loai_san && ma_loai_san !== 'ALL' ? parseInt(String(ma_loai_san), 10) : null)
            .input('tu_ngay', db_1.sql.Date, tu_ngay ? String(tu_ngay) : null)
            .input('so_ngay', db_1.sql.Int, so_ngay ? parseInt(String(so_ngay), 10) : 7)
            .input('buoi', db_1.sql.VarChar(10), buoi && buoi !== 'ALL' ? String(buoi) : null)
            .execute('sp_TimKiemCaTrong');
        return res.status(200).json({
            success: true,
            message: 'Lấy danh sách ca trống thành công!',
            total: result.recordset.length,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_TimKiemCaTrong:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi tìm kiếm ca trống'
        });
    }
};
exports.timKiemCaTrong = timKiemCaTrong;
/**
 * 15. Lấy danh sách lịch sử đổi sân cho Admin
 * Method: GET /api/dat-san/doi-san/danh-sach
 * Procedure: sp_LayDanhSachDoiSan
 */
const layDanhSachDoiSan = async (req, res) => {
    try {
        const { ma_chu_san, ma_co_so } = req.query;
        const pool = await db_1.poolPromise;
        const request = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        const result = await request.execute('sp_LayDanhSachDoiSan');
        return res.status(200).json({
            success: true,
            total: result.recordset.length,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachDoiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách đổi sân'
        });
    }
};
exports.layDanhSachDoiSan = layDanhSachDoiSan;
/**
 * 16. Admin tạo giao dịch đổi sân
 * Method: POST /api/dat-san/doi-san/admin
 * Procedure: sp_ThemDoiSanAdmin
 */
const themDoiSanAdmin = async (req, res) => {
    try {
        const { ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi, ly_do_doi, tien_bu_da_tra, tien_thua_hoan, hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan } = req.body;
        if (!ma_don_dat || !ma_san_moi || !ngay_da_moi || !gio_bat_dau_moi || !gio_ket_thuc_moi) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin đổi sân!'
            });
        }
        const cleanAccountHolder = ten_chu_tai_khoan
            ? String(ten_chu_tai_khoan)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toUpperCase()
                .trim()
            : null;
        const pool = await db_1.poolPromise;
        // Quy định: Mỗi đơn đặt sân chỉ được phép đổi sân 1 lần duy nhất
        const checkDoiSan = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .query('SELECT TOP 1 id FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat');
        if (checkDoiSan.recordset && checkDoiSan.recordset.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa 1 lần duy nhất!'
            });
        }
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('ma_san_moi', db_1.sql.Int, parseInt(ma_san_moi, 10))
            .input('ngay_da_moi', db_1.sql.Date, (0, helpers_1.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_ket_thuc_moi))
            .input('ly_do_doi', db_1.sql.NVarChar(255), ly_do_doi || 'Quản trị viên hỗ trợ đổi sân')
            .input('tien_bu_da_tra', db_1.sql.Decimal(10, 2), Number(tien_bu_da_tra) || 0)
            .input('tien_thua_hoan', db_1.sql.Decimal(10, 2), Number(tien_thua_hoan) || 0)
            .input('hinh_thuc_nhan_tien_thua', db_1.sql.NVarChar(100), hinh_thuc_nhan_tien_thua || null)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .execute('sp_ThemDoiSanAdmin');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('refund_updated');
        }
        return res.status(201).json({
            success: true,
            message: 'Tạo giao dịch đổi sân thành công!',
            data: result.recordset && result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemDoiSanAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tạo giao dịch đổi sân'
        });
    }
};
exports.themDoiSanAdmin = themDoiSanAdmin;
/**
 * 17. Admin cập nhật ghi chú / thông tin giao dịch đổi sân
 * Method: PUT /api/dat-san/doi-san/admin/:id
 * Procedure: sp_SuaDoiSanAdmin
 */
const suaDoiSanAdmin = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const { ly_do_doi, hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan } = req.body;
        const cleanAccountHolder = ten_chu_tai_khoan
            ? String(ten_chu_tai_khoan)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toUpperCase()
                .trim()
            : null;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ly_do_doi', db_1.sql.NVarChar(255), ly_do_doi || 'Cập nhật thông tin đổi sân')
            .input('hinh_thuc_nhan_tien_thua', db_1.sql.NVarChar(100), hinh_thuc_nhan_tien_thua || null)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .execute('sp_SuaDoiSanAdmin');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('refund_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Cập nhật thông tin đổi sân thành công!',
            data: result.recordset && result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaDoiSanAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật giao dịch đổi sân'
        });
    }
};
exports.suaDoiSanAdmin = suaDoiSanAdmin;
/**
 * 18. Admin xóa bản ghi lịch sử đổi sân
 * Method: DELETE /api/dat-san/doi-san/admin/:id
 * Procedure: sp_XoaDoiSanAdmin
 */
const xoaDoiSanAdmin = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('sp_XoaDoiSanAdmin');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('refund_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã xóa bản ghi đổi sân thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaDoiSanAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa bản ghi đổi sân'
        });
    }
};
exports.xoaDoiSanAdmin = xoaDoiSanAdmin;
// =====================================================================
// ĐẶT SÂN THEO THÁNG (LỊCH CỐ ĐỊNH) - THANH TOÁN PAYOS TRƯỚC KHI TẠO HỢP ĐỒNG
// =====================================================================
const pendingMonthlyContractMap = new Map();
const cleanupExpiredMonthlyPending = () => {
    const now = Date.now();
    for (const [key, val] of pendingMonthlyContractMap.entries()) {
        if (now - val.createdAt > 45 * 60 * 1000) {
            pendingMonthlyContractMap.delete(key);
        }
    }
};
const taoQrThanhToanLichCoDinh = async (req, res) => {
    try {
        cleanupExpiredMonthlyPending();
        const { ma_nguoi_dung, ma_san, courts: rawCourts, ten_doi_bong, so_dien_thoai, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, don_gia_moi_buoi, loai_thanh_toan, bo_qua_ngay_trung, ghi_chu } = req.body || {};
        const courtList = Array.isArray(rawCourts) && rawCourts.length > 0
            ? rawCourts.map((c) => ({
                ma_san: Number(c.ma_san),
                don_gia_moi_buoi: Math.max(0, Number(c.don_gia_moi_buoi) || 0)
            })).filter((c) => Number.isInteger(c.ma_san) && c.ma_san > 0)
            : (ma_san ? [{ ma_san: Number(ma_san), don_gia_moi_buoi: Math.max(0, Number(don_gia_moi_buoi) || 0) }] : []);
        if (courtList.length === 0 || !ten_doi_bong || !so_dien_thoai || !cac_thu_trong_tuan || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin đặt lịch tháng và chọn ít nhất 1 sân.' });
        }
        let totalValidSessions = 0;
        let totalTien = 0;
        const verifiedCourts = [];
        const validCourtDates = [];
        for (const c of courtList) {
            const checkResult = await datSanService.kiemTraTrungLichCoDinh({
                ma_san: c.ma_san,
                cac_thu_trong_tuan: String(cac_thu_trong_tuan),
                gio_bat_dau: String(gio_bat_dau),
                gio_ket_thuc: String(gio_ket_thuc),
                tu_ngay: String(tu_ngay),
                den_ngay: String(den_ngay),
                don_gia_moi_buoi: c.don_gia_moi_buoi
            });
            const tongQuan = checkResult.tong_quan || {};
            const soBuoiHopLe = Number(tongQuan.so_buoi_hop_le || 0);
            const soBuoiTrung = Number(tongQuan.so_buoi_bi_trung || 0);
            if (!bo_qua_ngay_trung && soBuoiTrung > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Sân #${c.ma_san} có ${soBuoiTrung} buổi bị trùng lịch. Vui lòng bật bỏ qua buổi trùng hoặc đổi khung giờ.`
                });
            }
            if (soBuoiHopLe > 0) {
                const courtTotal = Math.round(Number(tongQuan.tong_tien_du_kien || soBuoiHopLe * c.don_gia_moi_buoi));
                totalValidSessions += soBuoiHopLe;
                totalTien += courtTotal;
                verifiedCourts.push({
                    ma_san: c.ma_san,
                    don_gia_moi_buoi: c.don_gia_moi_buoi,
                    so_buoi_hop_le: soBuoiHopLe,
                    tong_tien: courtTotal
                });
                const dates = (checkResult.chi_tiet_ngay || [])
                    .filter((d) => !d.bi_trung && d.ngay_da)
                    .map((d) => {
                    const raw = d.ngay_da instanceof Date ? d.ngay_da.toISOString() : String(d.ngay_da);
                    return raw.slice(0, 10);
                });
                validCourtDates.push({ ma_san: c.ma_san, dates });
            }
        }
        if (verifiedCourts.length === 0 || totalValidSessions <= 0) {
            return res.status(400).json({ success: false, message: 'Không có buổi trống nào hợp lệ cho các sân đã chọn.' });
        }
        const payMode = loai_thanh_toan === 'TOAN_BO' ? 'TOAN_BO' : 'COC_30';
        const amount = payMode === 'TOAN_BO' ? Math.max(2000, totalTien) : Math.max(2000, Math.round(totalTien * 0.3));
        if (!payos_1.default) {
            return res.status(500).json({ success: false, message: 'Cổng thanh toán PayOS chưa được cấu hình.' });
        }
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(100 + Math.random() * 900)}`);
        const description = verifiedCourts.length > 1
            ? `DAT THANG ${verifiedCourts.length}SAN ${String(orderCode).slice(-4)}`.slice(0, 25)
            : `DAT THANG S${verifiedCourts[0].ma_san} ${String(orderCode).slice(-4)}`.slice(0, 25);
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const paymentPayload = {
            orderCode,
            amount,
            description,
            returnUrl: `${frontendUrl}/dat-san`,
            cancelUrl: `${frontendUrl}/dat-san`
        };
        const paymentRes = payos_1.default.paymentRequests?.create
            ? await payos_1.default.paymentRequests.create(paymentPayload)
            : await payos_1.default.createPaymentLink(paymentPayload);
        pendingMonthlyContractMap.set(orderCode, {
            payload: {
                ma_nguoi_dung: Number(ma_nguoi_dung || req.user?.id || 0) || undefined,
                ten_doi_bong: String(ten_doi_bong).trim(),
                so_dien_thoai: String(so_dien_thoai).trim(),
                cac_thu_trong_tuan: String(cac_thu_trong_tuan),
                gio_bat_dau: String(gio_bat_dau),
                gio_ket_thuc: String(gio_ket_thuc),
                tu_ngay: String(tu_ngay),
                den_ngay: String(den_ngay),
                bo_qua_ngay_trung: Boolean(bo_qua_ngay_trung),
                ghi_chu: ghi_chu ? String(ghi_chu).trim() : undefined
            },
            courts: verifiedCourts,
            amount,
            tong_tien: totalTien,
            loai_thanh_toan: payMode,
            createdAt: Date.now()
        });
        return res.status(200).json({
            success: true,
            data: {
                orderCode,
                amount,
                tong_tien: totalTien,
                so_buoi_hop_le: totalValidSessions,
                so_san: verifiedCourts.length,
                valid_court_dates: validCourtDates,
                loai_thanh_toan: payMode,
                description: paymentRes?.description || description,
                checkoutUrl: paymentRes?.checkoutUrl || null,
                bin: paymentRes?.bin || null,
                accountNumber: paymentRes?.accountNumber || null,
                accountName: paymentRes?.accountName || null,
                status: paymentRes?.status || 'PENDING'
            }
        });
    }
    catch (error) {
        console.error('Lỗi taoQrThanhToanLichCoDinh:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo mã thanh toán lịch tháng.' });
    }
};
exports.taoQrThanhToanLichCoDinh = taoQrThanhToanLichCoDinh;
const kiemTraThanhToanLichCoDinh = async (req, res) => {
    try {
        const orderCode = Number(req.params.orderCode);
        if (!Number.isInteger(orderCode) || orderCode <= 0) {
            return res.status(400).json({ success: false, message: 'Mã đơn thanh toán không hợp lệ.' });
        }
        const entry = pendingMonthlyContractMap.get(orderCode);
        if (!entry) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy phiên thanh toán lịch tháng hoặc đã hết hạn.' });
        }
        if (entry.createdContract) {
            return res.status(200).json({ success: true, status: 'PAID', data: entry.createdContract });
        }
        let isDemoConfirmed = false;
        if (String(req.query.manual || '') === '1') {
            const pool = await db_1.poolPromise;
            const cfgRes = await pool.request()
                .input('ma_cau_hinh', db_1.sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
                .execute('sp_LayGiaTriCauHinh');
            isDemoConfirmed = String(cfgRes.recordset?.[0]?.gia_tri || '0') === '1';
        }
        let status = '';
        if (isDemoConfirmed) {
            status = 'PAID';
        }
        else {
            if (!payos_1.default) {
                return res.status(500).json({ success: false, message: 'Cổng thanh toán PayOS chưa sẵn sàng.' });
            }
            const info = payos_1.default.paymentRequests?.get
                ? await payos_1.default.paymentRequests.get(orderCode)
                : await payos_1.default.getPaymentLinkInformation(orderCode);
            status = String(info?.status || '').toUpperCase();
        }
        if (status === 'PAID') {
            const notePrefix = entry.loai_thanh_toan === 'TOAN_BO'
                ? `Đã thanh toán 100% qua PayOS (#${orderCode})`
                : `Đã đặt cọc 30% qua PayOS (#${orderCode})`;
            const groupTag = entry.courts.length > 1 ? ` [Nhóm ${entry.courts.length} sân]` : '';
            const mergedNote = entry.payload.ghi_chu
                ? `${notePrefix}${groupTag} | ${entry.payload.ghi_chu}`
                : `${notePrefix}${groupTag}`;
            const createdContracts = [];
            for (const c of entry.courts) {
                const courtDeposit = entry.loai_thanh_toan === 'TOAN_BO'
                    ? c.tong_tien
                    : Math.round(c.tong_tien * 0.3);
                const created = await datSanService.themLichCoDinh({
                    ...entry.payload,
                    ma_san: c.ma_san,
                    don_gia_moi_buoi: c.don_gia_moi_buoi,
                    tien_coc: courtDeposit,
                    ghi_chu: mergedNote
                });
                createdContracts.push(created);
            }
            entry.createdContract = createdContracts;
            cacheService_1.default.delPrefix('lich_san_');
            const io = req.app.get('io');
            if (io)
                io.emit('booking_updated');
            return res.status(200).json({
                success: true,
                status: 'PAID',
                data: createdContracts,
                message: `Thanh toán thành công và đã tạo ${createdContracts.length} hợp đồng đặt sân theo tháng!`
            });
        }
        return res.status(200).json({ success: true, status });
    }
    catch (error) {
        console.error('Lỗi kiemTraThanhToanLichCoDinh:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể kiểm tra trạng thái thanh toán.' });
    }
};
exports.kiemTraThanhToanLichCoDinh = kiemTraThanhToanLichCoDinh;
