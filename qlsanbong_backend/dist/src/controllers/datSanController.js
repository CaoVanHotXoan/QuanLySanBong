"use strict";
/**
 * =====================================================================
 * CONTROLLER: QUẢN LÝ SÂN, LỊCH SÂN & ĐẶT SÂN (DAT SAN CONTROLLER)
 * 100% SỬ DỤNG STORED PROCEDURES (SQL SERVER):
 * 1. sp_LayDanhSachSan
 * 2. sp_LayDanhSachLoaiSan
 * 3. sp_ThemSanBong
 * 4. sp_SuaSanBong
 * 5. sp_XoaSanBong
 * 6. sp_LayKhungGioGia
 * 7. sp_ThemKhungGioGia
 * 8. sp_SuaKhungGioGia
 * 9. sp_XoaKhungGioGia
 * 10. sp_LayTatCaDonDat
 * 11. sp_LayLichSan
 * 12. sp_DatSan
 * 13. sp_HuyDonVaHoanCoc
 * =====================================================================
 */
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
exports.timKiemCaTrong = exports.xoaLichCoDinh = exports.capNhatLichCoDinh = exports.huyLichCoDinh = exports.doiTrangThaiLichCoDinh = exports.themLichCoDinh = exports.kiemTraTrungLichCoDinh = exports.layChiTietLichCoDinh = exports.layDanhSachLichCoDinh = exports.banLeDichVu = exports.chuyenSanDaTiep = exports.xacNhanGiaHan = exports.kiemTraGiaHan = exports.vaoSan = exports.xoaDonDatVaThanhToan = exports.suaDonDatVaThanhToan = exports.themDonDatVaThanhToan = exports.resetKhungGio = exports.xoaKhungGio = exports.suaKhungGio = exports.themKhungGio = exports.layTatCaKhungGioAdmin = exports.layDanhSachKhungGio = exports.ketThucTranDau = exports.ketThucDaLinhHoat = exports.batDauDaLinhHoat = exports.datSanLinhHoat = exports.tinhGiaLinhHoat = exports.xacNhanDoiSan = exports.kiemTraDoiSan = exports.huyDonVaHoanCoc = exports.layLichSuKhachHang = exports.datSan = exports.datNhieuSan = exports.layLichSan = exports.layTatCaDonDat = exports.xoaKhungGioGia = exports.suaKhungGioGia = exports.themKhungGioGia = exports.layKhungGioGia = exports.xoaSanBong = exports.suaSanBong = exports.themSanBong = exports.xoaLoaiSan = exports.suaLoaiSan = exports.themLoaiSan = exports.layDanhSachLoaiSan = exports.layDanhSachSan = exports.cleanDateForSql = exports.cleanTimeForSql = void 0;
exports.moKhoaKhungGio = exports.khoaKhungGio = exports.layKhoaKhungGioTrongKhoang = exports.layDanhSachKhoaKhungGio = exports.kiemTraThanhToanLichCoDinh = exports.taoQrThanhToanLichCoDinh = exports.xoaDoiSanAdmin = exports.suaDoiSanAdmin = exports.themDoiSanAdmin = exports.layDanhSachDoiSan = void 0;
const db_1 = require("../config/db");
const cacheService_1 = __importDefault(require("../services/cacheService"));
const datSanService = __importStar(require("../services/datSanService"));
const payos_1 = __importDefault(require("../config/payos"));
const emailService = __importStar(require("../services/emailService"));
const checkPosFacilityAccess = async (pool, userId, coSoId) => {
    const result = await pool.request()
        .input('ma_nguoi_dung', db_1.sql.Int, userId)
        .input('ma_co_so', db_1.sql.Int, coSoId)
        .execute('dbo.sp_KiemTraQuyenPOS');
    const access = result.recordset?.[0];
    return {
        allowed: Boolean(access?.duoc_truy_cap),
        reason: access?.ly_do
    };
};
const cleanTimeForSql = (val, fallback = '00:00:00') => {
    if (!val)
        return fallback;
    let s = String(val).trim();
    if (s.startsWith('24:00'))
        return '23:59:59';
    if (s.length === 5)
        return `${s}:00`;
    if (s.length === 8)
        return s;
    const match = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) {
        let h = parseInt(match[1], 10);
        let m = parseInt(match[2], 10);
        let sec = match[3] ? parseInt(match[3], 10) : 0;
        if (h >= 24) {
            h = 23;
            m = 59;
            sec = 59;
        }
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    return fallback;
};
exports.cleanTimeForSql = cleanTimeForSql;
const cleanDateForSql = (val) => {
    if (!val)
        return new Date().toISOString().substring(0, 10);
    const s = String(val).trim().split('T')[0];
    if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length === 3) {
            if (parts[2].length === 4)
                return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            if (parts[0].length === 4)
                return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        }
    }
    return s.substring(0, 10);
};
exports.cleanDateForSql = cleanDateForSql;
/**
 * 1. Lấy danh sách tất cả các sân bóng
 * Method: GET /api/dat-san/danh-sach-san
 * Procedure: sp_LayDanhSachSan
 */
const layDanhSachSan = async (req, res) => {
    try {
        const { ma_loai_san, trang_thai, tu_khoa, ma_co_so, ma_chu_san } = req.query;
        const cacheKey = `danh_sach_san_${ma_loai_san || 'ALL'}_${trang_thai || 'ALL'}_${tu_khoa || 'ALL'}_${ma_co_so || 'ALL'}_${ma_chu_san || 'ALL'}`;
        const cached = cacheService_1.default.get(cacheKey);
        if (cached) {
            return res.status(200).json({
                success: true,
                data: cached
            });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request();
        if (ma_loai_san && ma_loai_san !== 'ALL' && Number(ma_loai_san) > 0) {
            request.input('ma_loai_san', db_1.sql.Int, Number(ma_loai_san));
        }
        if (trang_thai && trang_thai !== 'ALL') {
            request.input('trang_thai', db_1.sql.VarChar(20), String(trang_thai));
        }
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            request.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa).trim());
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        const result = await request.execute('sp_LayDanhSachSan');
        const data = result.recordset || [];
        cacheService_1.default.set(cacheKey, data, 180); // Cache 3 phút
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách sân bóng'
        });
    }
};
exports.layDanhSachSan = layDanhSachSan;
/**
 * 2. Lấy danh sách loại sân (Sân 5, Sân 7, Pickleball...)
 * Method: GET /api/dat-san/loai-san
 * Procedure: sp_LayDanhSachLoaiSan
 */
const layDanhSachLoaiSan = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('danh_sach_loai_san');
        if (cached) {
            return res.status(200).json({
                success: true,
                data: cached
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .execute('sp_LayDanhSachLoaiSan');
        const data = result.recordset || [];
        cacheService_1.default.set('danh_sach_loai_san', data, 300); // Cache 5 phút
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachLoaiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách loại sân'
        });
    }
};
exports.layDanhSachLoaiSan = layDanhSachLoaiSan;
/**
 * Kiểm tra quyền Quản trị viên Sàn (Admin) để cấu hình danh mục dùng chung (như Loại Sân)
 */
const isPlatformAdmin = (user) => {
    if (!user)
        return false;
    const role = String(user.vai_tro || '').trim().toUpperCase();
    const maVaiTro = Number(user.MaVaiTro);
    return (role === 'ADMIN' ||
        role === 'QUAN_TRI_VIEN' ||
        role === 'QUANTRIVIEN' ||
        maVaiTro === 1);
};
/**
 * 2b. Thêm loại sân mới (Admin Dashboard - Chỉ Admin Sàn)
 * Method: POST /api/dat-san/loai-san
 * Procedure: sp_ThemLoaiSan
 */
const themLoaiSan = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({
                success: false,
                message: 'Chỉ Quản trị viên (Admin) mới có quyền thêm Loại Sân!'
            });
        }
        const { ten_loai, mo_ta, trang_thai, icon } = req.body;
        if (!ten_loai || !ten_loai.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập tên loại sân!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ten_loai', db_1.sql.NVarChar(50), ten_loai.trim())
            .input('mo_ta', db_1.sql.NVarChar(db_1.sql.MAX), mo_ta || null)
            .input('trang_thai', db_1.sql.Bit, trang_thai !== false ? 1 : 0)
            .input('icon', db_1.sql.NVarChar(500), icon || null)
            .execute('sp_ThemLoaiSan');
        cacheService_1.default.del('danh_sach_loai_san');
        cacheService_1.default.delPrefix('danh_sach_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated', { entity: 'loai_san' });
            io.emit('pitch_updated');
        }
        return res.status(201).json({
            success: true,
            message: 'Thêm loại sân mới thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemLoaiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm loại sân'
        });
    }
};
exports.themLoaiSan = themLoaiSan;
/**
 * 2c. Sửa thông tin loại sân (Admin Dashboard - Chỉ Admin Sàn)
 * Method: PUT /api/dat-san/loai-san/:id
 * Procedure: sp_SuaLoaiSan
 */
const suaLoaiSan = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({
                success: false,
                message: 'Chỉ Quản trị viên (Admin) mới có quyền sửa Loại Sân!'
            });
        }
        const id = String(req.params.id);
        const { ten_loai, mo_ta, trang_thai, icon } = req.body;
        if (!ten_loai || !ten_loai.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập tên loại sân!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('ten_loai', db_1.sql.NVarChar(50), ten_loai.trim())
            .input('mo_ta', db_1.sql.NVarChar(db_1.sql.MAX), mo_ta !== undefined ? (mo_ta ? mo_ta.trim() : null) : null)
            .input('trang_thai', db_1.sql.Bit, trang_thai !== false ? 1 : 0)
            .input('icon', db_1.sql.NVarChar(500), icon !== undefined ? (icon ? icon.trim() : '') : null)
            .execute('sp_SuaLoaiSan');
        cacheService_1.default.del('danh_sach_loai_san');
        cacheService_1.default.delPrefix('danh_sach_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated', { entity: 'loai_san' });
            io.emit('pitch_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Cập nhật loại sân thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaLoaiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật loại sân'
        });
    }
};
exports.suaLoaiSan = suaLoaiSan;
/**
 * 2d. Xóa loại sân (Admin Dashboard - Chỉ Admin Sàn)
 * Method: DELETE /api/dat-san/loai-san/:id
 * Procedure: sp_XoaLoaiSan
 */
const xoaLoaiSan = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({
                success: false,
                message: 'Chỉ Quản trị viên (Admin) mới có quyền xóa Loại Sân!'
            });
        }
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaLoaiSan');
        cacheService_1.default.del('danh_sach_loai_san');
        cacheService_1.default.delPrefix('danh_sach_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated', { entity: 'loai_san' });
            io.emit('pitch_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Xóa loại sân thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaLoaiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa loại sân'
        });
    }
};
exports.xoaLoaiSan = xoaLoaiSan;
/**
 * 3. Thêm sân bóng mới (Admin Dashboard)
 * Method: POST /api/dat-san/san-bong
 * Procedure: sp_ThemSanBong
 */
const themSanBong = async (req, res) => {
    try {
        const { ten_san, ma_loai_san, hinh_anh, don_gia_phut, trang_thai, tien_ich, ma_co_so } = req.body;
        if (!ten_san || !ten_san.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tên sân bóng!'
            });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('ten_san', db_1.sql.NVarChar(50), ten_san.trim())
            .input('ma_loai_san', db_1.sql.Int, ma_loai_san ? parseInt(String(ma_loai_san), 10) : null)
            .input('hinh_anh', db_1.sql.VarChar(255), hinh_anh || null)
            .input('don_gia_phut', db_1.sql.Decimal(10, 2), don_gia_phut ? parseFloat(String(don_gia_phut)) : 5000.00)
            .input('trang_thai', db_1.sql.VarChar(20), trang_thai || 'SAN_SANG')
            .input('tien_ich', db_1.sql.NVarChar(db_1.sql.MAX), tien_ich ? (typeof tien_ich === 'object' ? JSON.stringify(tien_ich) : String(tien_ich).trim()) : null);
        if (ma_co_so && Number(ma_co_so) > 0) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        const result = await reqDb.execute('sp_ThemSanBong');
        cacheService_1.default.delPrefix('danh_sach_san_');
        return res.status(201).json({
            success: true,
            message: 'Thêm sân bóng mới thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemSanBong:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm sân bóng'
        });
    }
};
exports.themSanBong = themSanBong;
/**
 * 4. Sửa thông tin sân bóng (Admin Dashboard)
 * Method: PUT /api/dat-san/san-bong/:id
 * Procedure: sp_SuaSanBong
 */
const suaSanBong = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { ten_san, ma_loai_san, hinh_anh, don_gia_phut, trang_thai, tien_ich, ma_co_so } = req.body;
        if (!ten_san || !ten_san.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tên sân bóng!'
            });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('ten_san', db_1.sql.NVarChar(50), ten_san.trim())
            .input('ma_loai_san', db_1.sql.Int, ma_loai_san ? parseInt(String(ma_loai_san), 10) : null)
            .input('hinh_anh', db_1.sql.VarChar(255), hinh_anh !== undefined ? (hinh_anh ? hinh_anh.trim() : null) : null)
            .input('don_gia_phut', db_1.sql.Decimal(10, 2), don_gia_phut ? parseFloat(String(don_gia_phut)) : null)
            .input('trang_thai', db_1.sql.VarChar(20), trang_thai || 'SAN_SANG')
            .input('tien_ich', db_1.sql.NVarChar(db_1.sql.MAX), tien_ich !== undefined ? (typeof tien_ich === 'object' ? JSON.stringify(tien_ich) : (tien_ich ? String(tien_ich).trim() : null)) : null);
        if (ma_co_so && Number(ma_co_so) > 0) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        const result = await reqDb.execute('sp_SuaSanBong');
        cacheService_1.default.delPrefix('danh_sach_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('pitch_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Cập nhật sân bóng thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaSanBong:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật sân bóng'
        });
    }
};
exports.suaSanBong = suaSanBong;
/**
 * 5. Xóa sân bóng (Admin Dashboard)
 * Method: DELETE /api/dat-san/san-bong/:id
 * Procedure: sp_XoaSanBong
 */
const xoaSanBong = async (req, res) => {
    try {
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaSanBong');
        cacheService_1.default.delPrefix('danh_sach_san_');
        return res.status(200).json({
            success: true,
            message: 'Xóa sân bóng thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaSanBong:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa sân bóng'
        });
    }
};
exports.xoaSanBong = xoaSanBong;
/**
 * 6. Lấy danh sách khung giờ giá
 * Method: GET /api/dat-san/khung-gio-gia
 * Procedure: sp_LayKhungGioGia
 */
const layKhungGioGia = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .execute('sp_LayKhungGioGia');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayKhungGioGia:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy khung giờ giá'
        });
    }
};
exports.layKhungGioGia = layKhungGioGia;
/**
 * 7. Thêm khung giờ giá mới (Admin Dashboard)
 * Method: POST /api/dat-san/khung-gio-gia
 * Procedure: sp_ThemKhungGioGia
 */
const themKhungGioGia = async (req, res) => {
    try {
        const { ma_loai_san, gio_bat_dau, gio_ket_thuc, la_cuoi_tuan, don_gia } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_loai_san', db_1.sql.Int, parseInt(ma_loai_san, 10))
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .input('la_cuoi_tuan', db_1.sql.Bit, la_cuoi_tuan ? 1 : 0)
            .input('don_gia', db_1.sql.Decimal(10, 2), parseFloat(don_gia))
            .execute('sp_ThemKhungGioGia');
        return res.status(201).json({
            success: true,
            message: 'Thêm khung giờ giá mới thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemKhungGioGia:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm khung giờ giá'
        });
    }
};
exports.themKhungGioGia = themKhungGioGia;
/**
 * 8. Sửa khung giờ giá (Admin Dashboard)
 * Method: PUT /api/dat-san/khung-gio-gia/:id
 * Procedure: sp_SuaKhungGioGia
 */
const suaKhungGioGia = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { ma_loai_san, gio_bat_dau, gio_ket_thuc, la_cuoi_tuan, don_gia } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('ma_loai_san', db_1.sql.Int, parseInt(ma_loai_san, 10))
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .input('la_cuoi_tuan', db_1.sql.Bit, la_cuoi_tuan ? 1 : 0)
            .input('don_gia', db_1.sql.Decimal(10, 2), parseFloat(don_gia))
            .execute('sp_SuaKhungGioGia');
        return res.status(200).json({
            success: true,
            message: 'Cập nhật khung giờ giá thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaKhungGioGia:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật khung giờ giá'
        });
    }
};
exports.suaKhungGioGia = suaKhungGioGia;
/**
 * 9. Xóa khung giờ giá (Admin Dashboard)
 * Method: DELETE /api/dat-san/khung-gio-gia/:id
 * Procedure: sp_XoaKhungGioGia
 */
const xoaKhungGioGia = async (req, res) => {
    try {
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaKhungGioGia');
        return res.status(200).json({
            success: true,
            message: 'Xóa khung giờ giá thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaKhungGioGia:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa khung giờ giá'
        });
    }
};
exports.xoaKhungGioGia = xoaKhungGioGia;
/**
 * 10. Lấy tất cả danh sách đơn đặt sân (Admin Dashboard & KPI)
 * Method: GET /api/dat-san/tat-ca-don
 * Procedure: sp_LayTatCaDonDat
 */
const layTatCaDonDat = async (req, res) => {
    try {
        const { ma_chu_san, ma_co_so } = req.query;
        const pool = await db_1.poolPromise;
        const reqDb = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        const result = await reqDb.execute('sp_LayTatCaDonDat');
        const bookings = result.recordset || [];
        // Lấy toàn bộ chi tiết dịch vụ cho các đơn bằng Procedure sp_LayDanhSachChiTietDichVu
        const detailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
        const allDetails = detailsRes.recordset || [];
        // Lấy toàn bộ lịch sử thanh toán để tính so_tien_da_tra
        let allPayments = [];
        try {
            const paymentsRes = await pool.request().execute('sp_LayDanhSachThanhToan');
            allPayments = paymentsRes.recordset || [];
        }
        catch (payErr) {
            console.warn('Lỗi sp_LayDanhSachThanhToan:', payErr.message);
        }
        const merged = bookings.map((b) => {
            const bId = Number(b.id || b.ma_don_dat || 0);
            const services = allDetails.filter((d) => Number(d.ma_don_dat) === bId);
            const payments = allPayments.filter((p) => Number(p.ma_don_dat) === bId);
            const so_tien_da_tra = payments.reduce((sum, p) => sum + (Number(p.so_tien) || 0), 0);
            return {
                ...b,
                id: bId,
                chi_tiet_dich_vu: services,
                dich_vu_da_dung: services,
                dich_vu: services,
                so_tien_da_tra
            };
        });
        return res.status(200).json({
            success: true,
            data: merged
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayTatCaDonDat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách tất cả đơn đặt sân'
        });
    }
};
exports.layTatCaDonDat = layTatCaDonDat;
/**
 * 11. Lấy lịch đặt sân theo ngày và mã sân (Timeline Grid Matrix)
 * Method: GET /api/dat-san/lich-san?ngay_da=YYYY-MM-DD&ma_san=1
 * Procedure: sp_LayLichSan
 */
const layLichSan = async (req, res) => {
    try {
        const { ngay_da, ma_san } = req.query;
        if (!ngay_da) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tham số ngay_da (Định dạng: YYYY-MM-DD)!'
            });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ngay_da', db_1.sql.Date, ngay_da);
        if (ma_san) {
            request.input('ma_san', db_1.sql.Int, parseInt(ma_san, 10));
        }
        else {
            request.input('ma_san', db_1.sql.Int, null);
        }
        const result = await request.execute('sp_LayLichSan');
        const rawList = result.recordset || [];
        // Lấy chi tiết dịch vụ và thanh toán để gắn vào từng booking
        const detailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
        const allDetails = detailsRes.recordset || [];
        let allPayments = [];
        try {
            const paymentsRes = await pool.request().execute('sp_LayDanhSachThanhToan');
            allPayments = paymentsRes.recordset || [];
        }
        catch (payErr) {
            console.warn('Lỗi sp_LayDanhSachThanhToan:', payErr.message);
        }
        const merged = rawList.map((b) => {
            const bId = Number(b.ma_don_dat || b.id || 0);
            const services = allDetails.filter((d) => Number(d.ma_don_dat) === bId);
            const payments = allPayments.filter((p) => Number(p.ma_don_dat) === bId);
            const so_tien_da_tra = payments.reduce((sum, p) => sum + (Number(p.so_tien) || 0), 0);
            return {
                ...b,
                id: bId,
                chi_tiet_dich_vu: services,
                dich_vu_da_dung: services,
                dich_vu: services,
                so_tien_da_tra
            };
        });
        return res.status(200).json({
            success: true,
            data: merged
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayLichSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy lịch đặt sân'
        });
    }
};
exports.layLichSan = layLichSan;
/**
 * 12A. Đặt nhiều sân bóng cùng lúc (Multi-court Booking)
 * Procedure: sp_DatNhieuSan
 * Method: POST /api/dat-san/nhieu-san
 */
const datNhieuSan = async (req, res) => {
    try {
        const { danh_sach_san, ho_ten, so_dien_thoai, tong_tien, phuong_thuc, loai_thanh_toan, trang_thai, ghi_chu, dich_vu_chon } = req.body;
        if (!danh_sach_san || !Array.isArray(danh_sach_san) || danh_sach_san.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp danh sách sân cần đặt!'
            });
        }
        const pool = await db_1.poolPromise;
        const ma_nd = req.user ? req.user.id : (req.body.ma_nguoi_dung || null);
        const targetStatus = trang_thai || (loai_thanh_toan === 'DAT_COC' ? 'DA_COC' : 'DA_THANH_TOAN');
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
            .input('ho_ten', db_1.sql.NVarChar(100), (ho_ten && ho_ten.trim()) || 'Khách đặt nhiều sân')
            .input('so_dien_thoai', db_1.sql.VarChar(15), (so_dien_thoai && so_dien_thoai.trim()) || '0900000000')
            .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien ? parseFloat(tong_tien) : null)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc || 'CHUYEN_KHOAN')
            .input('trang_thai', db_1.sql.VarChar(30), targetStatus)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('danh_sach_san', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(danh_sach_san))
            .input('dich_vu_chon', db_1.sql.NVarChar(db_1.sql.MAX), dich_vu_chon ? JSON.stringify(dich_vu_chon) : null)
            .execute('sp_DatNhieuSan');
        const donMoi = result.recordset && result.recordset[0];
        // Xóa cache lịch sân
        cacheService_1.default.delPrefix('lich_san_');
        return res.status(201).json({
            success: true,
            message: 'Đặt nhiều sân thành công!',
            data: donMoi
        });
    }
    catch (error) {
        console.error('Lỗi khi đặt nhiều sân:', error);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đặt nhiều sân'
        });
    }
};
exports.datNhieuSan = datNhieuSan;
/**
 * 12. Đặt sân bóng (Lưu trạng thái DA_COC hoặc DA_THANH_TOAN vào bảng Don_Dat_San)
 * Method: POST /api/dat-san
 */
const datSan = async (req, res) => {
    try {
        if (req.body.danh_sach_san && Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san.length > 0) {
            return (0, exports.datNhieuSan)(req, res);
        }
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, phuong_thuc, loai_thanh_toan, trang_thai, ghi_chu, ho_ten, so_dien_thoai } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        // 1. Xác định hoặc tạo mới người dùng theo đúng Tên và Số điện thoại khách đặt sân
        let ma_nd = null;
        const ten_khach = (ho_ten && ho_ten.trim()) ? ho_ten.trim() : '';
        const sdt_khach = (so_dien_thoai && so_dien_thoai.trim()) ? so_dien_thoai.trim() : '';
        if (sdt_khach || ten_khach) {
            // Tìm theo số điện thoại trước
            if (sdt_khach) {
                const userByPhone = await pool.request()
                    .input('sdt', db_1.sql.VarChar(20), sdt_khach)
                    .query('SELECT TOP 1 id, ho_ten FROM Nguoi_Dung WHERE so_dien_thoai = @sdt');
                if (userByPhone.recordset && userByPhone.recordset.length > 0) {
                    ma_nd = userByPhone.recordset[0].id;
                    if (ten_khach && userByPhone.recordset[0].ho_ten !== ten_khach) {
                        await pool.request()
                            .input('uid', db_1.sql.Int, ma_nd)
                            .input('ten', db_1.sql.NVarChar(100), ten_khach)
                            .query('UPDATE Nguoi_Dung SET ho_ten = @ten WHERE id = @uid');
                    }
                }
            }
            // Nếu chưa có theo SĐT, tìm theo họ tên
            if (!ma_nd && ten_khach) {
                const userByName = await pool.request()
                    .input('ten', db_1.sql.NVarChar(100), ten_khach)
                    .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE ho_ten = @ten');
                if (userByName.recordset && userByName.recordset.length > 0) {
                    ma_nd = userByName.recordset[0].id;
                    if (sdt_khach) {
                        await pool.request()
                            .input('uid', db_1.sql.Int, ma_nd)
                            .input('sdt', db_1.sql.VarChar(20), sdt_khach)
                            .query('UPDATE Nguoi_Dung SET so_dien_thoai = @sdt WHERE id = @uid');
                    }
                }
            }
            // Nếu vẫn chưa có, tạo mới bản ghi khách hàng chuẩn
            if (!ma_nd) {
                const cleanPhone = sdt_khach || `09${Math.floor(10000000 + Math.random() * 90000000)}`;
                const uniqueEmail = `khach_${Date.now()}_${Math.floor(Math.random() * 1000)}@sport247.vn`;
                const insU = await pool.request()
                    .input('ho_ten', db_1.sql.NVarChar(100), ten_khach || 'Khách Đặt Sân')
                    .input('email', db_1.sql.VarChar(255), uniqueEmail)
                    .input('sdt', db_1.sql.VarChar(20), cleanPhone)
                    .query(`
                        INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                        OUTPUT inserted.id
                        VALUES (@ho_ten, @email, @sdt, 3)
                    `);
                ma_nd = insU.recordset && insU.recordset[0] ? insU.recordset[0].id : null;
            }
        }
        // Fallback nếu không có tên/SĐT được truyền vào
        if (!ma_nd) {
            const checkU = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
            if (checkU) {
                const checkDb = await pool.request().input('uid', db_1.sql.Int, checkU).query('SELECT id FROM Nguoi_Dung WHERE id = @uid');
                if (checkDb.recordset && checkDb.recordset.length > 0)
                    ma_nd = checkU;
            }
        }
        if (!ma_nd) {
            const firstU = await pool.request().query('SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id ASC');
            if (firstU.recordset && firstU.recordset.length > 0) {
                ma_nd = firstU.recordset[0].id;
            }
        }
        // 2. Chuẩn hóa trạng thái và phương thức thanh toán
        const isTraHet = (loai_thanh_toan === 'TRA_HET' || trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan');
        let trang_thai_chuan = 'DANG_DA';
        if (isTraHet) {
            trang_thai_chuan = 'DA_THANH_TOAN';
        }
        else if (trang_thai === 'DA_COC' || loai_thanh_toan === 'DAT_COC') {
            trang_thai_chuan = 'DA_COC';
        }
        else if (trang_thai) {
            trang_thai_chuan = trang_thai;
        }
        const phuong_thuc_chuan = (phuong_thuc === 'TIEN_MAT') ? 'TIEN_MAT' : 'CHUYEN_KHOAN';
        const tien_san_val = tien_san ? parseFloat(tien_san) : (tong_tien ? parseFloat(tong_tien) : 0);
        const tong_tien_val = tong_tien ? parseFloat(tong_tien) : tien_san_val;
        const gio_bd_clean = (gio_bat_dau && gio_bat_dau.length === 5) ? `${gio_bat_dau}:00` : (gio_bat_dau || '06:00:00');
        const gio_kt_clean = (gio_ket_thuc && gio_ket_thuc.length === 5) ? `${gio_ket_thuc}:00` : (gio_ket_thuc || '07:30:00');
        // 3. Kiểm tra trùng lịch nguyên tử (UPDLOCK, HOLDLOCK) và lưu vào Don_Dat_San
        let booking = null;
        try {
            const insertRes = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                .input('ma_san', db_1.sql.Int, ma_san ? parseInt(ma_san, 10) : null)
                .input('ngay_da', db_1.sql.Date, ngay_da)
                .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
                .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
                .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
                .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
                .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
                .input('trang_thai', db_1.sql.VarChar(30), trang_thai_chuan)
                .query(`
                    SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
                    BEGIN TRANSACTION;
                    IF EXISTS (
                        SELECT 1 FROM Don_Dat_San WITH (UPDLOCK, HOLDLOCK)
                        WHERE ma_san = @ma_san
                          AND ngay_da = @ngay_da
                          AND trang_thai NOT IN ('DA_HUY', 'HUY', 'Huy', 'CHUA_THANH_TOAN_HET_HAN')
                          AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
                          AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
                    )
                    BEGIN
                        ROLLBACK TRANSACTION;
                        SELECT 1 AS is_conflict;
                    END
                    ELSE
                    BEGIN
                        INSERT INTO Don_Dat_San (
                            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
                            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
                        )
                        OUTPUT inserted.*, 0 AS is_conflict
                        VALUES (
                            @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
                            @tien_san, @tong_tien, @phuong_thuc, @ghi_chu, @trang_thai, GETDATE()
                        );
                        COMMIT TRANSACTION;
                    END
                `);
            const row = insertRes.recordset && insertRes.recordset[0];
            if (row && row.is_conflict === 1) {
                return res.status(409).json({
                    success: false,
                    message: 'Khung giờ này vừa có người đặt. Vui lòng chọn khung giờ khác!'
                });
            }
            booking = row;
        }
        catch (insertErr) {
            console.warn('Thử fallback lưu Don_Dat_San:', insertErr.message);
            const fallbackTrangThai = isTraHet ? 'Da Thanh Toan' : 'DA_COC';
            const fallbackRes = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                .input('ma_san', db_1.sql.Int, ma_san ? parseInt(ma_san, 10) : null)
                .input('ngay_da', db_1.sql.Date, ngay_da)
                .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
                .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
                .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
                .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
                .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
                .input('trang_thai', db_1.sql.VarChar(30), fallbackTrangThai)
                .query(`
                    INSERT INTO Don_Dat_San (
                        ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
                        tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
                    )
                    OUTPUT inserted.*
                    VALUES (
                        @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
                        @tien_san, @tong_tien, @phuong_thuc, @ghi_chu, @trang_thai, GETDATE()
                    )
                `);
            booking = fallbackRes.recordset && fallbackRes.recordset[0];
        }
        // 4. Lưu chi tiết dịch vụ vào bảng Chi_Tiet_Dich_Vu và cập nhật tồn kho Dich_Vu
        const donDatId = booking ? (booking.id || booking.ma_don_dat) : null;
        const selectedServices = req.body.dich_vu_list !== undefined
            ? req.body.dich_vu_list
            : (req.body.dich_vu_chon !== undefined ? req.body.dich_vu_chon : req.body.dich_vu);
        if (donDatId && selectedServices !== undefined) {
            let serviceItems = [];
            if (Array.isArray(selectedServices)) {
                serviceItems = selectedServices;
            }
            else if (typeof selectedServices === 'object' && selectedServices !== null) {
                Object.entries(selectedServices).forEach(([dvId, qty]) => {
                    const numQty = parseInt(qty, 10);
                    if (numQty > 0) {
                        serviceItems.push({ ma_dich_vu: parseInt(dvId, 10), so_luong: numQty });
                    }
                });
            }
            try {
                // Bước 4.1: Hoàn lại tồn kho cho toàn bộ dịch vụ cũ của đơn này
                await pool.request()
                    .input('madon', db_1.sql.Int, donDatId)
                    .query(`
                        UPDATE dv
                        SET dv.ton_kho = dv.ton_kho + ct.so_luong
                        FROM Dich_Vu dv
                        INNER JOIN Chi_Tiet_Dich_Vu ct ON dv.id = ct.ma_dich_vu
                        WHERE ct.ma_don_dat = @madon;

                        DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat = @madon;
                    `);
                // Bước 4.2: Chèn lại danh sách dịch vụ mới và trừ kho
                let totalServiceCalculated = 0;
                for (const item of serviceItems) {
                    const dvId = item.ma_dich_vu || item.id;
                    const sl = parseInt(item.so_luong, 10) || 1;
                    if (!dvId || sl <= 0)
                        continue;
                    const dvRes = await pool.request()
                        .input('dvid', db_1.sql.Int, dvId)
                        .query('SELECT id, don_gia, ton_kho FROM Dich_Vu WHERE id = @dvid');
                    if (dvRes.recordset && dvRes.recordset.length > 0) {
                        const donGia = parseFloat(dvRes.recordset[0].don_gia) || 0;
                        const tongTienDv = sl * donGia;
                        totalServiceCalculated += tongTienDv;
                        await pool.request()
                            .input('madon', db_1.sql.Int, donDatId)
                            .input('madv', db_1.sql.Int, dvId)
                            .input('sl', db_1.sql.Int, sl)
                            .input('tongtien', db_1.sql.Decimal(10, 2), tongTienDv)
                            .query(`
                                INSERT INTO Chi_Tiet_Dich_Vu (ma_don_dat, ma_dich_vu, so_luong, tongtien_dichvu)
                                VALUES (@madon, @madv, @sl, @tongtien);

                                UPDATE Dich_Vu 
                                SET ton_kho = CASE WHEN ton_kho >= @sl THEN ton_kho - @sl ELSE 0 END
                                WHERE id = @madv;
                            `);
                    }
                }
            }
            catch (serviceErr) {
                console.error('Lỗi khi đồng bộ Chi_Tiet_Dich_Vu và kho:', serviceErr.message);
            }
            cacheService_1.default.delPrefix('danh_sach_dich_vu');
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (isTraHet) {
                io.emit('payment_success', {
                    id: donDatId,
                    ma_don_dat: donDatId,
                    ten_khach_hang: ten_khach,
                    so_tien: tong_tien
                });
            }
        }
        return res.status(201).json({
            success: true,
            message: `Đặt sân thành công! Trạng thái đơn: ${isTraHet ? 'Đã thanh toán' : 'Đã cọc'}`,
            data: booking
        });
    }
    catch (error) {
        console.error('Lỗi datSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thực hiện đặt sân'
        });
    }
};
exports.datSan = datSan;
/**
 * 12b. Lấy lịch sử đặt sân của khách hàng (Đúng dữ liệu CSDL SQL Server - sp_LayLichSuDatSan)
 * Method: GET /api/dat-san/lich-su-khach-hang
 */
const layLichSuKhachHang = async (req, res) => {
    try {
        const { ma_nguoi_dung, so_dien_thoai, email } = req.query;
        const pool = await db_1.poolPromise;
        const request = pool.request();
        let ma_nd_param = null;
        let sdt_param = null;
        let email_param = null;
        if (ma_nguoi_dung && parseInt(ma_nguoi_dung, 10)) {
            ma_nd_param = parseInt(ma_nguoi_dung, 10);
            request.input('ma_nguoi_dung', db_1.sql.Int, ma_nd_param);
        }
        else {
            request.input('ma_nguoi_dung', db_1.sql.Int, null);
        }
        if (so_dien_thoai && so_dien_thoai.trim()) {
            sdt_param = so_dien_thoai.trim();
            request.input('so_dien_thoai', db_1.sql.VarChar(20), sdt_param);
        }
        else {
            request.input('so_dien_thoai', db_1.sql.VarChar(20), null);
        }
        if (email && email.trim()) {
            email_param = email.trim();
            request.input('email', db_1.sql.VarChar(255), email_param);
        }
        else {
            request.input('email', db_1.sql.VarChar(255), null);
        }
        // Bảo mật dữ liệu người dùng: Nếu không truyền danh tính, thử lấy từ Token hoặc trả về mảng rỗng
        if (!ma_nd_param && !sdt_param && !email_param) {
            if (req.user) {
                if (req.user.id) {
                    ma_nd_param = req.user.id;
                    request.input('ma_nguoi_dung', db_1.sql.Int, ma_nd_param);
                }
                if (req.user.so_dien_thoai) {
                    sdt_param = req.user.so_dien_thoai;
                    request.input('so_dien_thoai', db_1.sql.VarChar(20), sdt_param);
                }
                if (req.user.email) {
                    email_param = req.user.email;
                    request.input('email', db_1.sql.VarChar(255), email_param);
                }
            }
            else {
                return res.status(200).json({
                    success: true,
                    data: []
                });
            }
        }
        const result = await request.execute('sp_LayLichSuDatSan');
        const data = result.recordset || [];
        // 100% Stored Procedure: Lấy chi tiết dịch vụ bằng sp_LayChiTietDichVuDonDat
        if (data.length > 0) {
            const dvRes = await pool.request().execute('sp_LayChiTietDichVuDonDat');
            const dvMap = {};
            (dvRes.recordset || []).forEach((dv) => {
                if (!dvMap[dv.ma_don_dat])
                    dvMap[dv.ma_don_dat] = [];
                dvMap[dv.ma_don_dat].push(dv);
            });
            data.forEach((order) => {
                order.chi_tiet_dich_vu = dvMap[order.id] || [];
                order.tien_coc = Number(order.tien_coc || 0);
                order.tien_da_nhan = Number(order.tien_da_nhan || 0);
                order.tien_thieu = Number(order.tien_thieu || 0);
            });
        }
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi layLichSuKhachHang:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy lịch sử đặt sân của khách hàng'
        });
    }
};
exports.layLichSuKhachHang = layLichSuKhachHang;
/**
 * 13. Hủy đơn đặt sân và hoàn cọc
 * Method: POST /api/dat-san/huy-don
 * Procedure: sp_HuyDonVaHoanCoc
 */
const huyDonVaHoanCoc = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp ma_don_dat để hủy đơn!'
            });
        }
        const pool = await db_1.poolPromise;
        // Truy vấn thông tin đơn trước khi cập nhật để có thông tin gửi mail
        let cInfo = null;
        try {
            const customerQuery = await pool.request()
                .input('ma_don_dat_info', db_1.sql.Int, parseInt(ma_don_dat, 10))
                .query(`
                    SELECT nd.ho_ten, nd.email, sb.ten_san, 
                           CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da,
                           CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                           CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc
                    FROM Don_Dat_San d
                    LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                    LEFT JOIN San_Bong sb ON d.ma_san = sb.id
                    WHERE d.id = @ma_don_dat_info
                `);
            cInfo = customerQuery.recordset && customerQuery.recordset[0];
        }
        catch (eInfo) {
            console.warn('Lỗi lấy thông tin đơn hủy:', eInfo.message);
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
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .input('ly_do_huy', db_1.sql.NVarChar(255), ly_do_huy || 'Khách hàng yêu cầu hủy đơn')
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .execute('sp_HuyDonVaHoanCoc');
        const cancelResult = result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
            io.emit('refund_updated');
        }
        // Tự động gửi email thông báo hủy đơn tới khách hàng nếu có email
        if (cInfo && cInfo.email) {
            emailService.sendCancelBookingEmail({
                toEmail: cInfo.email,
                customerName: cInfo.ho_ten || cancelResult.ten_chu_tai_khoan || 'Quý khách',
                bookingId: parseInt(ma_don_dat, 10),
                pitchName: cInfo.ten_san,
                playDate: cInfo.ngay_da,
                startTime: cInfo.gio_bat_dau,
                endTime: cInfo.gio_ket_thuc,
                totalPaid: cancelResult.tong_tien_da_coc,
                refundRate: cancelResult.ty_le_hoan,
                refundAmount: cancelResult.so_tien_hoan,
                bankName: cancelResult.ten_ngan_hang,
                bankAccount: cancelResult.so_tai_khoan,
                accountHolder: cancelResult.ten_chu_tai_khoan,
                cancelReason: cancelResult.ly_do_huy
            }).catch((err) => console.warn('Lỗi gửi email hủy đơn:', err.message));
        }
        return res.status(200).json({
            success: true,
            message: 'Hủy đơn đặt sân và xử lý hoàn tiền thành công!',
            data: cancelResult
        });
    }
    catch (error) {
        console.error('Lỗi sp_HuyDonVaHoanCoc:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi hủy đơn đặt sân'
        });
    }
};
exports.huyDonVaHoanCoc = huyDonVaHoanCoc;
/**
 * 13.1 Kiểm tra đổi sân và tính toán chênh lệch tiền
 * Method: POST /api/dat-san/kiem-tra-doi-san
 * Procedure: sp_KiemTraDoiSan
 */
const kiemTraDoiSan = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi } = req.body;
        if (!ma_don_dat || !ma_san_moi || !ngay_da_moi || !gio_bat_dau_moi || !gio_ket_thuc_moi) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi!'
            });
        }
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
            .input('ngay_da_moi', db_1.sql.Date, (0, exports.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_ket_thuc_moi))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .execute('sp_KiemTraDoiSan');
        const data = result.recordset && result.recordset[0];
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi sp_KiemTraDoiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi kiểm tra đổi sân'
        });
    }
};
exports.kiemTraDoiSan = kiemTraDoiSan;
/**
 * 13.2 Xác nhận đổi sân và cập nhật CSDL nguyên tử
 * Method: POST /api/dat-san/xac-nhan-doi-san
 * Procedure: sp_KhachHangDoiSan
 */
const xacNhanDoiSan = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi, ly_do_doi, hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, tien_bu_da_tra, ma_giao_dich_bu, phuong_thuc_bu } = req.body;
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
            .input('ngay_da_moi', db_1.sql.Date, (0, exports.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_ket_thuc_moi))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .input('ly_do_doi', db_1.sql.NVarChar(255), ly_do_doi || 'Khách hàng yêu cầu đổi sân')
            .input('hinh_thuc_nhan_tien_thua', db_1.sql.NVarChar(100), hinh_thuc_nhan_tien_thua || null)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .input('tien_bu_da_tra', db_1.sql.Decimal(10, 2), Number(tien_bu_da_tra) || 0)
            .input('ma_giao_dich_bu', db_1.sql.VarChar(100), ma_giao_dich_bu || null)
            .input('phuong_thuc_bu', db_1.sql.VarChar(20), phuong_thuc_bu || 'CHUYEN_KHOAN')
            .execute('sp_KhachHangDoiSan');
        const doiSanResult = result.recordset && result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
            io.emit('refund_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đổi sân thành công!',
            data: doiSanResult
        });
    }
    catch (error) {
        console.error('Lỗi sp_KhachHangDoiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thực hiện đổi sân'
        });
    }
};
exports.xacNhanDoiSan = xacNhanDoiSan;
/**
 * 14. Tính giá sân linh hoạt theo số phút
 * Method: POST /api/dat-san/tinh-gia-linh-hoat
 * Procedure: sp_TinhGiaSanLinhHoat
 */
const tinhGiaLinhHoat = async (req, res) => {
    try {
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', db_1.sql.Date, ngay_da)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .execute('sp_TinhGiaSanLinhHoat');
        return res.status(200).json({
            success: true,
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_TinhGiaSanLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tính giá sân linh hoạt'
        });
    }
};
exports.tinhGiaLinhHoat = tinhGiaLinhHoat;
/**
 * 15. Đặt sân theo giờ linh hoạt
 * Method: POST /api/dat-san/dat-linh-hoat
 * Procedure: sp_DatSanLinhHoat
 */
const datSanLinhHoat = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung || 1);
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, ghi_chu, tien_coc } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, parseInt(ma_nguoi_dung, 10))
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', db_1.sql.Date, ngay_da)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('tien_coc', db_1.sql.Decimal(10, 2), tien_coc ? parseFloat(tien_coc) : 0)
            .execute('sp_DatSanLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(201).json({
            success: true,
            message: 'Đặt sân tính giờ linh hoạt thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_DatSanLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đặt sân linh hoạt'
        });
    }
};
exports.datSanLinhHoat = datSanLinhHoat;
/**
 * 16. Bắt đầu tính giờ linh hoạt ngay tại quầy (Check-in tức thì)
 * Method: POST /api/dat-san/checkin-linh-hoat
 * Procedure: sp_BatDauDaLinhHoat
 */
const batDauDaLinhHoat = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung || 3);
        const { ma_san, ten_khach_hang, so_dien_thoai, ghi_chu } = req.body;
        if (!ma_san) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã sân (ma_san)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, parseInt(ma_nguoi_dung, 10))
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ten_khach_hang', db_1.sql.NVarChar(100), ten_khach_hang || null)
            .input('so_dien_thoai', db_1.sql.VarChar(15), so_dien_thoai || null)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .execute('sp_BatDauDaLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(201).json({
            success: true,
            message: 'Đã check-in và bắt đầu tính giờ đá linh hoạt cho sân!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_BatDauDaLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi bắt đầu tính giờ đá linh hoạt'
        });
    }
};
exports.batDauDaLinhHoat = batDauDaLinhHoat;
/**
 * 17. Kết thúc đá linh hoạt và chốt thanh toán theo phút (Check-out)
 * Method: POST /api/dat-san/checkout-linh-hoat
 * Procedure: sp_KetThucDaLinhHoat
 */
const ketThucDaLinhHoat = async (req, res) => {
    try {
        const { ma_don_dat, gio_ket_thuc } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã đơn đặt (ma_don_dat)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc || null)
            .execute('sp_KetThucDaLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã chốt giờ và tính tiền sân linh hoạt thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_KetThucDaLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kết thúc tính giờ đá linh hoạt'
        });
    }
};
exports.ketThucDaLinhHoat = ketThucDaLinhHoat;
/**
 * 17b. Kết thúc trận đấu, giải phóng sân và mở lại các khung giờ
 * Method: POST /api/dat-san/ket-thuc-tran-dau
 * Procedure: sp_KetThucTranDau
 */
const ketThucTranDau = async (req, res) => {
    try {
        const { ma_don_dat } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã đơn đặt sân (ma_don_dat)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .execute('sp_KetThucTranDau');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated', { ma_don_dat });
            io.emit('slots_updated');
        }
        return res.status(200).json({
            success: true,
            message: '⚽ Đã kết thúc trận đấu và giải phóng sân thành công!',
            data: result.recordset && result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_KetThucTranDau:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kết thúc trận đấu'
        });
    }
};
exports.ketThucTranDau = ketThucTranDau;
/**
 * 18. Lấy danh sách khung giờ từ CSDL (Bảng Khung_Gio)
 * Method: GET /api/dat-san/khung-gio
 * Procedure: sp_LayDanhSachKhungGio
 */
const layDanhSachKhungGio = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachKhungGio');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách khung giờ'
        });
    }
};
exports.layDanhSachKhungGio = layDanhSachKhungGio;
/**
 * Lấy tất cả khung giờ cho Admin Dashboard (Bao gồm cả đang khóa)
 * Method: GET /api/dat-san/khung-gio/all
 * Procedure: sp_LayTatCaKhungGioAdmin
 */
const layTatCaKhungGioAdmin = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayTatCaKhungGioAdmin');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayTatCaKhungGioAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách khung giờ cho Admin'
        });
    }
};
exports.layTatCaKhungGioAdmin = layTatCaKhungGioAdmin;
/**
 * Thêm mới khung giờ
 * Method: POST /api/dat-san/khung-gio
 * Procedure: sp_ThemKhungGio
 */
const themKhungGio = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin hệ thống mới được quản lý bảng khung giờ!' });
        }
        const { gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai } = req.body;
        if (!gio_bat_dau || !gio_ket_thuc || !nhan_hien_thi) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ gio_bat_dau, gio_ket_thuc, nhan_hien_thi!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('gio_bat_dau', db_1.sql.VarChar(5), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(5), gio_ket_thuc)
            .input('nhan_hien_thi', db_1.sql.NVarChar(50), nhan_hien_thi)
            .input('thu_tu', db_1.sql.Int, parseInt(thu_tu, 10) || 1)
            .input('trang_thai', db_1.sql.Bit, trang_thai === undefined || trang_thai === null || trang_thai === true || trang_thai === 1 ? 1 : 0)
            .execute('sp_ThemKhungGio');
        return res.status(201).json({
            success: true,
            message: 'Thêm khung giờ mới thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm khung giờ'
        });
    }
};
exports.themKhungGio = themKhungGio;
/**
 * Cập nhật khung giờ
 * Method: PUT /api/dat-san/khung-gio/:id
 * Procedure: sp_SuaKhungGio
 */
const suaKhungGio = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin hệ thống mới được quản lý bảng khung giờ!' });
        }
        const id = String(req.params.id);
        const { gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('gio_bat_dau', db_1.sql.VarChar(5), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(5), gio_ket_thuc)
            .input('nhan_hien_thi', db_1.sql.NVarChar(50), nhan_hien_thi)
            .input('thu_tu', db_1.sql.Int, parseInt(thu_tu, 10) || 1)
            .input('trang_thai', db_1.sql.Bit, trang_thai ? 1 : 0)
            .execute('sp_SuaKhungGio');
        return res.status(200).json({
            success: true,
            message: 'Cập nhật khung giờ thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật khung giờ'
        });
    }
};
exports.suaKhungGio = suaKhungGio;
/**
 * Xóa khung giờ
 * Method: DELETE /api/dat-san/khung-gio/:id
 * Procedure: sp_XoaKhungGio
 */
const xoaKhungGio = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin hệ thống mới được quản lý bảng khung giờ!' });
        }
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaKhungGio');
        return res.status(200).json({
            success: true,
            message: 'Xóa khung giờ thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa khung giờ'
        });
    }
};
exports.xoaKhungGio = xoaKhungGio;
/**
 * Đặt lại 27 khung giờ mặc định (6h - 19h30)
 * Method: POST /api/dat-san/khung-gio/reset
 * Procedure: sp_ResetKhungGio
 */
const resetKhungGio = async (req, res) => {
    try {
        if (!isPlatformAdmin(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin hệ thống mới được quản lý bảng khung giờ!' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_ResetKhungGio');
        return res.status(200).json({
            success: true,
            message: 'Đã nạp lại 27 khung giờ mặc định thành công!',
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_ResetKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đặt lại khung giờ'
        });
    }
};
exports.resetKhungGio = resetKhungGio;
async function resolveCustomerUserId(pool, ten_khach_hang, so_dien_thoai, fallbackId = 1) {
    const ten = (ten_khach_hang || '').trim();
    const phone = (so_dien_thoai || '').trim();
    // Nếu KHÔNG điền tên khách hàng VÀ KHÔNG điền số điện thoại -> Dùng tài khoản đang đăng nhập (fallbackId)
    if (!ten && !phone) {
        return fallbackId;
    }
    try {
        // 1. Tìm theo SĐT nếu có
        if (phone) {
            const res = await pool.request()
                .input('phone', db_1.sql.VarChar(20), phone)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE so_dien_thoai = @phone');
            if (res.recordset[0]?.id) {
                return res.recordset[0].id;
            }
        }
        // 2. Tìm theo Tên khách hàng
        if (ten) {
            const res = await pool.request()
                .input('ten', db_1.sql.NVarChar(100), ten)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE ho_ten = @ten');
            if (res.recordset[0]?.id) {
                return res.recordset[0].id;
            }
        }
        // 3. Nếu chưa có trong CSDL -> Tự động thêm khách hàng mới vào bảng Nguoi_Dung
        const email = `khach_${Date.now()}_${Math.floor(Math.random() * 1000)}@khachhang.pos`;
        const insertRes = await pool.request()
            .input('ho_ten', db_1.sql.NVarChar(100), ten || `Khách ${phone}`)
            .input('email', db_1.sql.VarChar(255), email)
            .input('so_dien_thoai', db_1.sql.VarChar(15), phone || null)
            .input('MaVaiTro', db_1.sql.Int, 3)
            .query(`
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @email, @so_dien_thoai, @MaVaiTro)
            `);
        if (insertRes.recordset[0]?.id) {
            return insertRes.recordset[0].id;
        }
    }
    catch (err) {
        console.warn('Lỗi tự động định danh khách hàng:', err.message);
    }
    return fallbackId;
}
/**
 * Thêm Đơn Đặt Sân (Admin Dashboard)
 * Method: POST /api/dat-san/don-dat-thanh-toan
 * Procedure: sp_ThemDonDatVaThanhToan
 */
const themDonDatVaThanhToan = async (req, res) => {
    try {
        const { ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, ten_khach_hang, so_dien_thoai, ma_voucher, tien_giam_gia, thu_ho_web } = req.body;
        const pool = await db_1.poolPromise;
        if (String(req.originalUrl || req.path).includes('/pos/')) {
            const requestedCoSoId = parseInt(String(req.body.ma_co_so || ''), 10);
            if (!req.user?.id || !Number.isInteger(requestedCoSoId) || requestedCoSoId <= 0) {
                return res.status(400).json({ success: false, message: 'Vui lòng đăng nhập và chọn cơ sở hợp lệ để thu tiền tại quầy.' });
            }
            const pitchRes = await pool.request()
                .input('ma_san', db_1.sql.Int, parseInt(String(ma_san), 10))
                .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
            if (Number(pitchRes.recordset?.[0]?.ma_co_so) !== requestedCoSoId) {
                return res.status(403).json({ success: false, message: 'Sân không thuộc cơ sở đang được chọn.' });
            }
            const access = await checkPosFacilityAccess(pool, Number(req.user.id), requestedCoSoId);
            if (!access.allowed) {
                return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
            }
        }
        const trang_thai_chuan = (trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan')
            ? 'DA_THANH_TOAN'
            : (trang_thai === 'DA_COC' ? 'DA_COC' : (trang_thai === 'CHO_THANH_TOAN' ? 'CHO_THANH_TOAN' : (trang_thai || 'DA_COC')));
        const phuong_thuc_chuan = (phuong_thuc === 'CHUYEN_KHOAN') ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const tien_san_val = parseFloat(tien_san) || parseFloat(tong_tien) || 0;
        const tong_tien_val = parseFloat(tong_tien) || tien_san_val;
        let so_tien_val = 0;
        let loai_tt_val = null;
        if (trang_thai_chuan === 'DA_THANH_TOAN') {
            loai_tt_val = 'TRA_HET';
            so_tien_val = (so_tien !== undefined && so_tien !== null && parseFloat(so_tien) > 0) ? parseFloat(so_tien) : tong_tien_val;
        }
        else if (trang_thai_chuan === 'DA_COC') {
            loai_tt_val = 'DAT_COC';
            so_tien_val = (so_tien !== undefined && so_tien !== null && parseFloat(so_tien) > 0) ? parseFloat(so_tien) : Math.round(tong_tien_val * 0.3);
        }
        else {
            loai_tt_val = null;
            so_tien_val = 0;
        }
        const ngay_da_clean = (0, exports.cleanDateForSql)(ngay_da);
        const gio_bd_clean = (0, exports.cleanTimeForSql)(gio_bat_dau, '17:00:00');
        const gio_kt_clean = (0, exports.cleanTimeForSql)(gio_ket_thuc, '18:30:00');
        // Phân giải mã người dùng: Nếu có điền tên/SĐT khách -> Lưu theo khách đó. Nếu không điền -> Lưu theo tài khoản đang đăng nhập
        const tenKhach = ten_khach_hang || (ghi_chu?.includes('Khách:') ? ghi_chu.replace('Khách:', '').split('-')[0].trim() : '');
        const sdtKhach = so_dien_thoai || (ghi_chu?.includes('-') ? ghi_chu.split('-')[1].trim() : '');
        const finalUserId = await resolveCustomerUserId(pool, tenKhach, sdtKhach, parseInt(ma_nguoi_dung, 10) || req.user?.id || 1);
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, parseInt(ma_nguoi_dung, 10) || req.user?.id || 1)
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', db_1.sql.Date, ngay_da_clean)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
            .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
            .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai_chuan)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('loai_thanh_toan', db_1.sql.VarChar(20), loai_tt_val)
            .input('so_tien', db_1.sql.Decimal(10, 2), so_tien_val)
            .input('trang_thai_gd', db_1.sql.VarChar(20), (trang_thai_chuan === 'DA_THANH_TOAN' || trang_thai_chuan === 'DA_COC') ? 'THANH_CONG' : (trang_thai_gd === 'CHO_XU_LY' ? 'DANG_CHO' : (trang_thai_gd || 'DANG_CHO')))
            .input('ten_khach_hang', db_1.sql.NVarChar(100), tenKhach || null)
            .input('so_dien_thoai', db_1.sql.VarChar(20), sdtKhach || null)
            .input('ma_voucher', db_1.sql.VarChar(30), ma_voucher || null)
            .input('tien_giam_gia', db_1.sql.Decimal(10, 2), tien_giam_gia ? parseFloat(tien_giam_gia) : 0)
            .input('thu_ho_web', db_1.sql.Bit, thu_ho_web === true || thu_ho_web === 1)
            .execute('sp_ThemDonDatVaThanhToan');
        const orderData = result.recordset[0];
        const orderId = orderData?.id;
        if (orderId && Array.isArray(req.body.dich_vu_list) && req.body.dich_vu_list.length > 0) {
            for (const item of req.body.dich_vu_list) {
                if (item.ma_dich_vu && Number(item.so_luong) > 0) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', db_1.sql.Int, parseInt(orderId, 10))
                            .input('ma_dich_vu', db_1.sql.Int, parseInt(item.ma_dich_vu, 10))
                            .input('so_luong', db_1.sql.Int, parseInt(item.so_luong, 10))
                            .execute('sp_ThemDichVu');
                    }
                    catch (e) {
                        console.warn('Lỗi thêm dịch vụ kèm đơn:', e.message);
                    }
                }
            }
            cacheService_1.default.delPrefix('danh_sach_dich_vu');
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(201).json({
            success: true,
            message: 'Thêm đơn đặt sân thành công!',
            data: orderData
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm đơn đặt sân'
        });
    }
};
exports.themDonDatVaThanhToan = themDonDatVaThanhToan;
/**
 * Sửa Đơn Đặt Sân
 * Method: PUT /api/dat-san/don-dat-thanh-toan/:id
 * Procedure: sp_SuaDonDatVaThanhToan
 */
const suaDonDatVaThanhToan = async (req, res) => {
    try {
        const id = String(req.params.id);
        const parsedId = parseInt(id, 10);
        if (isNaN(parsedId) || parsedId > 2147483647 || parsedId < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const { ma_san, ma_nguoi_dung, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, ten_khach_hang, so_dien_thoai, ma_voucher, tien_giam_gia, thu_ho_web } = req.body;
        const pool = await db_1.poolPromise;
        const isPosUpdate = String(req.originalUrl || req.path).includes('/pos/');
        if (isPosUpdate) {
            if (!req.user?.id) {
                return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để ghi nhận thanh toán tại quầy.' });
            }
            const requestedCoSoId = parseInt(String(req.body.ma_co_so || ''), 10);
            const pitchId = parseInt(String(ma_san || ''), 10);
            const pitchRes = await pool.request()
                .input('ma_san', db_1.sql.Int, pitchId)
                .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
            if (!Number.isInteger(requestedCoSoId) || requestedCoSoId <= 0 ||
                Number(pitchRes.recordset?.[0]?.ma_co_so) !== requestedCoSoId) {
                return res.status(403).json({ success: false, message: 'Sân không thuộc cơ sở đang được chọn.' });
            }
            const access = await checkPosFacilityAccess(pool, Number(req.user.id), requestedCoSoId);
            if (!access.allowed) {
                return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
            }
        }
        const phuong_thuc_chuan = phuong_thuc ? ((phuong_thuc === 'CHUYEN_KHOAN') ? 'CHUYEN_KHOAN' : 'TIEN_MAT') : 'TIEN_MAT';
        const trang_thai_chuan = (trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan')
            ? 'DA_THANH_TOAN'
            : (trang_thai === 'DA_COC' ? 'DA_COC' : (trang_thai === 'CHO_THANH_TOAN' ? 'CHO_THANH_TOAN' : (trang_thai || 'DA_COC')));
        const tien_san_val = tien_san !== undefined ? parseFloat(tien_san) : null;
        const tong_tien_val = tong_tien !== undefined ? parseFloat(tong_tien) : null;
        let loai_tt_val = loai_thanh_toan;
        let so_tien_val = so_tien !== undefined ? parseFloat(so_tien) : null;
        if (trang_thai_chuan === 'DA_THANH_TOAN') {
            loai_tt_val = 'TRA_HET';
            if (so_tien_val === null || isNaN(so_tien_val))
                so_tien_val = tong_tien_val;
        }
        else if (trang_thai_chuan === 'DA_COC') {
            loai_tt_val = 'DAT_COC';
            if (so_tien_val === null || isNaN(so_tien_val))
                so_tien_val = tong_tien_val ? Math.round(tong_tien_val * 0.3) : null;
        }
        else if (trang_thai_chuan === 'CHO_THANH_TOAN') {
            loai_tt_val = null;
            so_tien_val = 0;
        }
        const ngay_da_clean = (0, exports.cleanDateForSql)(ngay_da);
        const gio_bd_clean = (0, exports.cleanTimeForSql)(gio_bat_dau, '17:00:00');
        const gio_kt_clean = (0, exports.cleanTimeForSql)(gio_ket_thuc, '18:30:00');
        const tenKhach = ten_khach_hang || (ghi_chu?.includes('Khách:') ? ghi_chu.replace('Khách:', '').split('-')[0].trim() : '');
        const sdtKhach = so_dien_thoai || (ghi_chu?.includes('-') ? ghi_chu.split('-')[1].trim() : '');
        const result = await pool.request()
            .input('id', db_1.sql.Int, parsedId)
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung ? parseInt(ma_nguoi_dung, 10) : (req.user?.id || 1))
            .input('ma_san', db_1.sql.Int, ma_san ? parseInt(ma_san, 10) : null)
            .input('ngay_da', db_1.sql.Date, ngay_da_clean)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
            .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
            .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai_chuan)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('loai_thanh_toan', db_1.sql.VarChar(20), loai_tt_val)
            .input('so_tien', db_1.sql.Decimal(10, 2), so_tien_val)
            .input('trang_thai_gd', db_1.sql.VarChar(20), (trang_thai_chuan === 'DA_THANH_TOAN' || trang_thai_chuan === 'DA_COC') ? 'THANH_CONG' : (trang_thai_gd === 'CHO_XU_LY' ? 'DANG_CHO' : (trang_thai_gd || 'DANG_CHO')))
            .input('ten_khach_hang', db_1.sql.NVarChar(100), tenKhach || null)
            .input('so_dien_thoai', db_1.sql.VarChar(20), sdtKhach || null)
            .input('ma_voucher', db_1.sql.VarChar(30), ma_voucher || null)
            .input('tien_giam_gia', db_1.sql.Decimal(10, 2), tien_giam_gia ? parseFloat(tien_giam_gia) : 0)
            .input('kenh_thu', db_1.sql.VarChar(20), isPosUpdate ? 'TAI_SAN' : null)
            .input('thu_ho_web', db_1.sql.Bit, isPosUpdate || thu_ho_web === undefined || thu_ho_web === null ? null : (thu_ho_web === true || thu_ho_web === 1))
            .execute('sp_SuaDonDatVaThanhToan');
        if (Array.isArray(req.body.dich_vu_list)) {
            // Lấy danh sách dịch vụ hiện có của đơn
            let currentServices = [];
            try {
                const existingDetailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
                currentServices = (existingDetailsRes.recordset || []).filter((d) => d.ma_don_dat === parseInt(id, 10));
            }
            catch (e) {
                console.warn('Lỗi lấy chi tiết dịch vụ cũ:', e.message);
            }
            const newServiceIds = new Set(req.body.dich_vu_list.map((item) => parseInt(item.ma_dich_vu, 10)));
            // Xóa các dịch vụ cũ không còn trong danh sách mới (hoặc đã xóa hết)
            for (const oldSvc of currentServices) {
                if (!newServiceIds.has(oldSvc.ma_dich_vu)) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', db_1.sql.Int, parseInt(id, 10))
                            .input('ma_dich_vu', db_1.sql.Int, parseInt(oldSvc.ma_dich_vu, 10))
                            .input('so_luong_moi', db_1.sql.Int, 0)
                            .execute('sp_CapNhatDichVuDonDat');
                    }
                    catch (e) {
                        console.warn('Lỗi xóa dịch vụ cũ:', e.message);
                    }
                }
            }
            // Cập nhật hoặc thêm dịch vụ mới
            for (const item of req.body.dich_vu_list) {
                if (item.ma_dich_vu) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', db_1.sql.Int, parseInt(id, 10))
                            .input('ma_dich_vu', db_1.sql.Int, parseInt(item.ma_dich_vu, 10))
                            .input('so_luong_moi', db_1.sql.Int, parseInt(item.so_luong || 0, 10))
                            .execute('sp_CapNhatDichVuDonDat');
                    }
                    catch (e) {
                        console.warn('Lỗi cập nhật dịch vụ kèm đơn:', e.message);
                    }
                }
            }
            cacheService_1.default.delPrefix('danh_sach_dich_vu');
        }
        // Lấy lại đơn đặt sau khi đã cập nhật dịch vụ từ CSDL SQL Server
        let finalData = result.recordset?.[0];
        try {
            const freshBooking = await pool.request()
                .input('id', db_1.sql.Int, parseInt(id, 10))
                .query(`
                    SELECT 
                        d.id, d.ma_san, sb.ten_san, ls.ten_loai, d.ma_nguoi_dung,
                        nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
                        CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                        CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
                        d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao
                    FROM Don_Dat_San d
                    INNER JOIN San_Bong sb ON d.ma_san = sb.id
                    INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
                    INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                    WHERE d.id = @id
                `);
            if (freshBooking.recordset && freshBooking.recordset.length > 0) {
                finalData = freshBooking.recordset[0];
            }
        }
        catch (fetchErr) {
            console.warn('Lỗi đọc lại đơn sau sửa:', fetchErr.message);
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (trang_thai_chuan === 'DA_THANH_TOAN') {
                io.emit('payment_success', {
                    id,
                    ma_don_dat: id,
                    ten_khach_hang: tenKhach,
                    so_tien: finalData?.tong_tien || tong_tien_val
                });
            }
        }
        return res.status(200).json({
            success: true,
            message: 'Cập nhật đơn đặt sân thành công!',
            data: finalData
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi sửa đơn đặt sân'
        });
    }
};
exports.suaDonDatVaThanhToan = suaDonDatVaThanhToan;
/**
 * Xóa Đơn Đặt Sân & Thanh Toán
 * Method: DELETE /api/dat-san/don-dat-thanh-toan/:id
 * Procedure: sp_XoaDonDatVaThanhToan
 */
const xoaDonDatVaThanhToan = async (req, res) => {
    try {
        const id = String(req.params.id);
        const parsedId = parseInt(id, 10);
        if (isNaN(parsedId) || parsedId > 2147483647 || parsedId < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parsedId)
            .execute('sp_XoaDonDatVaThanhToan');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(200).json({
            success: true,
            message: 'Xóa đơn đặt sân thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa đơn đặt sân'
        });
    }
};
exports.xoaDonDatVaThanhToan = xoaDonDatVaThanhToan;
/**
 * 23. Xác nhận vào sân / Đưa đơn vào sân đang đá
 * Method: POST /api/dat-san/vao-san/:id
 */
const vaoSan = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id) || id > 2147483647 || id < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const { trang_thai } = req.body;
        const pool = await db_1.poolPromise;
        const newStatus = trang_thai || 'DANG_DA';
        try {
            await pool.request()
                .input('id', db_1.sql.Int, id)
                .input('trang_thai', db_1.sql.VarChar(20), newStatus)
                .execute('sp_XacNhanVaoSan');
        }
        catch (procErr) {
            console.warn('Fallback sang query trực tiếp khi chưa có thủ tục:', procErr.message);
            await pool.request()
                .input('id', db_1.sql.Int, id)
                .input('trang_thai', db_1.sql.VarChar(20), newStatus)
                .query(`
                    UPDATE Don_Dat_San 
                    SET da_vao_san = 1, 
                        gio_vao_san = CONVERT(TIME, GETDATE()),
                        trang_thai = @trang_thai
                    WHERE id = @id
                `);
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Xác nhận vào sân thành công!',
            data: { id, da_vao_san: 1, trang_thai: newStatus }
        });
    }
    catch (error) {
        console.error('Lỗi khi xác nhận vào sân:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận vào sân'
        });
    }
};
exports.vaoSan = vaoSan;
/**
 * 24. Kiểm tra khả năng gia hạn thêm thời gian đá cho sân đang đá
 * Method: POST /api/dat-san/kiem-tra-gia-han
 * Procedure: sp_KiemTraVaGiaHanSan
 */
const kiemTraGiaHan = async (req, res) => {
    try {
        const { ma_don_dat, so_phut_them, gio_ket_thuc_moi } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ma_don_dat!' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('so_phut_them', db_1.sql.Int, so_phut_them ? parseInt(so_phut_them, 10) : 30)
            .input('xac_nhan_gia_han', db_1.sql.Bit, 0);
        if (gio_ket_thuc_moi) {
            request.input('gio_ket_thuc_moi', db_1.sql.VarChar(8), gio_ket_thuc_moi.length === 5 ? `${gio_ket_thuc_moi}:00` : gio_ket_thuc_moi);
        }
        else {
            request.input('gio_ket_thuc_moi', db_1.sql.VarChar(8), null);
        }
        const result = await request.execute('sp_KiemTraVaGiaHanSan');
        const checkInfo = result.recordsets[0]?.[0];
        const alternativePitches = result.recordsets[1] || [];
        return res.status(200).json({
            success: true,
            data: {
                ...checkInfo,
                san_thay_the: alternativePitches
            }
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraGiaHan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kiểm tra gia hạn sân'
        });
    }
};
exports.kiemTraGiaHan = kiemTraGiaHan;
/**
 * 25. Xác nhận gia hạn thêm thời gian đá cho sân đang đá
 * Method: POST /api/dat-san/xac-nhan-gia-han
 * Procedure: sp_KiemTraVaGiaHanSan
 */
const xacNhanGiaHan = async (req, res) => {
    try {
        const { ma_don_dat, ma_co_so, so_phut_them, gio_ket_thuc_moi, da_thanh_toan_luon, phuong_thuc } = req.body;
        if (!ma_don_dat || !req.user?.id) {
            return res.status(400).json({ success: false, message: 'Vui lòng đăng nhập và cung cấp ma_don_dat!' });
        }
        const pool = await db_1.poolPromise;
        const coSoId = parseInt(String(ma_co_so || ''), 10);
        const bookingRes = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .query(`
                SELECT s.ma_co_so
                FROM Don_Dat_San d
                LEFT JOIN San s ON s.id = d.ma_san
                WHERE d.id = @ma_don_dat
            `);
        if (!Number.isInteger(coSoId) || Number(bookingRes.recordset?.[0]?.ma_co_so) !== coSoId) {
            return res.status(403).json({ success: false, message: 'Đơn đặt sân không thuộc cơ sở đang được chọn.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const request = pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('so_phut_them', db_1.sql.Int, so_phut_them ? parseInt(so_phut_them, 10) : 30)
            .input('xac_nhan_gia_han', db_1.sql.Bit, 1);
        if (gio_ket_thuc_moi) {
            request.input('gio_ket_thuc_moi', db_1.sql.VarChar(8), gio_ket_thuc_moi.length === 5 ? `${gio_ket_thuc_moi}:00` : gio_ket_thuc_moi);
        }
        else {
            request.input('gio_ket_thuc_moi', db_1.sql.VarChar(8), null);
        }
        const result = await request.execute('sp_KiemTraVaGiaHanSan');
        const updateInfo = result.recordsets[0]?.[0];
        if (!updateInfo || updateInfo.co_the_gia_han === 0) {
            return res.status(400).json({
                success: false,
                message: updateInfo?.thong_bao || 'Sân đã bị trùng lịch, không thể gia hạn trực tiếp!',
                data: {
                    ...updateInfo,
                    san_thay_the: result.recordsets[1] || []
                }
            });
        }
        // Ghi nhận khoản gia hạn vào doanh thu trực tiếp của cơ sở.
        if (da_thanh_toan_luon && updateInfo.tien_san_them > 0) {
            await pool.request()
                .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
                .input('ma_co_so', db_1.sql.Int, coSoId)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT')
                .input('so_tien', db_1.sql.Decimal(10, 2), Number(updateInfo.tien_san_them))
                .input('ma_giao_dich', db_1.sql.VarChar(100), `GD_GIAHAN_${ma_don_dat}_${Date.now()}`)
                .input('cap_nhat_trang_thai_don', db_1.sql.Bit, 0)
                .execute('dbo.sp_GhiNhanThanhToanPOS');
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }
        return res.status(200).json({
            success: true,
            message: updateInfo.thong_bao || 'Gia hạn thời gian đá sân thành công!',
            data: updateInfo
        });
    }
    catch (error) {
        console.error('Lỗi xacNhanGiaHan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận gia hạn sân'
        });
    }
};
exports.xacNhanGiaHan = xacNhanGiaHan;
/**
 * 26. Chuyển khách sang sân khác đá tiếp (khi sân cũ hết lịch)
 * Method: POST /api/dat-san/chuyen-san-da-tiep
 * Procedure: sp_ChuyenSanDaTiep
 */
const chuyenSanDaTiep = async (req, res) => {
    try {
        const { ma_don_cu, ma_san_moi, gio_bat_dau, gio_ket_thuc, phuong_thuc, so_tien } = req.body;
        if (!req.user?.id || !ma_don_cu || !ma_san_moi || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng đăng nhập và cung cấp đầy đủ thông tin sân cần chuyển!'
            });
        }
        const pool = await db_1.poolPromise;
        const coSoRes = await pool.request()
            .input('ma_san', db_1.sql.Int, parseInt(ma_san_moi, 10))
            .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
        const coSoId = Number(coSoRes.recordset?.[0]?.ma_co_so);
        if (!coSoId) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở của sân mới.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const gio_bd_clean = gio_bat_dau.length === 5 ? `${gio_bat_dau}:00` : gio_bat_dau;
        const gio_kt_clean = gio_ket_thuc.length === 5 ? `${gio_ket_thuc}:00` : gio_ket_thuc;
        const phuong_thuc_chuan = phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const so_tien_val = so_tien ? parseFloat(so_tien) : 0;
        const result = await pool.request()
            .input('ma_don_cu', db_1.sql.Int, parseInt(ma_don_cu, 10))
            .input('ma_san_moi', db_1.sql.Int, parseInt(ma_san_moi, 10))
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
            .input('loai_thanh_toan', db_1.sql.VarChar(20), so_tien_val > 0 ? 'TRA_HET' : 'DAT_COC')
            .input('so_tien', db_1.sql.Decimal(10, 2), so_tien_val)
            .execute('sp_ChuyenSanDaTiep');
        const newBooking = result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }
        return res.status(201).json({
            success: true,
            message: `Chuyển khách sang ${newBooking?.ten_san || 'sân mới'} đá thêm thành công! Đã tạo hóa đơn mới #${newBooking?.id}.`,
            data: newBooking
        });
    }
    catch (error) {
        console.error('Lỗi chuyenSanDaTiep:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi chuyển khách sang sân khác đá tiếp'
        });
    }
};
exports.chuyenSanDaTiep = chuyenSanDaTiep;
/**
 * 27. Bán lẻ dịch vụ / nước uống tại quầy (Không cần đặt sân)
 * Method: POST /api/dat-san/ban-le-dich-vu
 * Procedure: sp_BanLeDichVu
 */
const banLeDichVu = async (req, res) => {
    try {
        const { ma_co_so, ten_khach_hang, so_dien_thoai, phuong_thuc, ghi_chu, dich_vu_list, da_thanh_toan } = req.body;
        if (!req.user?.id || !Array.isArray(dich_vu_list) || dich_vu_list.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng đăng nhập và chọn ít nhất 1 dịch vụ / món nước để bán lẻ!'
            });
        }
        const pool = await db_1.poolPromise;
        const coSoId = parseInt(String(ma_co_so || ''), 10);
        if (!Number.isInteger(coSoId) || coSoId <= 0) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở bán hàng.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const phuong_thuc_chuan = phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const trang_thai_chuan = (da_thanh_toan === false || da_thanh_toan === 0) ? 'CHO_THANH_TOAN' : 'DA_THANH_TOAN';
        // 1. Tạo đơn bán lẻ (ma_san NULL)
        const orderRes = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, req.user?.id || 1)
            .input('ten_khach_hang', db_1.sql.NVarChar(100), ten_khach_hang || 'Khách lẻ quầy')
            .input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai || null)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || 'Bán lẻ dịch vụ / nước uống tại quầy')
            .input('trang_thai', db_1.sql.VarChar(20), 'CHO_THANH_TOAN')
            .execute('sp_BanLeDichVu');
        const newOrder = orderRes.recordset[0];
        const ma_don_dat = newOrder.id;
        // 2. Thêm từng dịch vụ vào Chi_Tiet_Dich_Vu và trừ kho
        let tongTienDv = 0;
        for (const item of dich_vu_list) {
            const dvId = parseInt(item.ma_dich_vu || item.id, 10);
            const sl = parseInt(item.so_luong, 10) || 1;
            if (dvId && sl > 0) {
                try {
                    const dvItemRes = await pool.request()
                        .input('ma_don_dat', db_1.sql.Int, ma_don_dat)
                        .input('ma_dich_vu', db_1.sql.Int, dvId)
                        .input('so_luong', db_1.sql.Int, sl)
                        .execute('sp_ThemDichVu');
                    if (dvItemRes.recordset?.[0]?.tong_tien_don_moi) {
                        tongTienDv = parseFloat(dvItemRes.recordset[0].tong_tien_don_moi);
                    }
                }
                catch (dvErr) {
                    console.warn(`Lỗi thêm dịch vụ #${dvId} vào đơn bán lẻ:`, dvErr.message);
                }
            }
        }
        // 3. Nếu thanh toán ngay -> Lưu vào Thanh_Toan
        if (trang_thai_chuan === 'DA_THANH_TOAN' && tongTienDv > 0) {
            await pool.request()
                .input('ma_don_dat', db_1.sql.Int, ma_don_dat)
                .input('ma_co_so', db_1.sql.Int, coSoId)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
                .input('so_tien', db_1.sql.Decimal(10, 2), tongTienDv)
                .input('ma_giao_dich', db_1.sql.VarChar(100), `GD_BANLE_${ma_don_dat}_${Date.now()}`)
                .input('cap_nhat_trang_thai_don', db_1.sql.Bit, 1)
                .execute('dbo.sp_GhiNhanThanhToanPOS');
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (trang_thai_chuan === 'DA_THANH_TOAN') {
                io.emit('payment_success', {
                    id: ma_don_dat,
                    ma_don_dat,
                    ten_khach_hang: ten_khach_hang || 'Khách lẻ quầy',
                    so_tien: tongTienDv
                });
            }
        }
        return res.status(201).json({
            success: true,
            message: `Bán lẻ dịch vụ thành công! Đơn hàng #${ma_don_dat} (${trang_thai_chuan === 'DA_THANH_TOAN' ? 'Đã thanh toán' : 'Chờ thanh toán'}).`,
            data: {
                ...newOrder,
                tong_tien: tongTienDv,
                chi_tiet_dich_vu: dich_vu_list
            }
        });
    }
    catch (error) {
        console.error('Lỗi banLeDichVu:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi bán lẻ dịch vụ'
        });
    }
};
exports.banLeDichVu = banLeDichVu;
/**
 * =====================================================================
 * CÁC CONTROLLER QUẢN LÝ LỊCH CỐ ĐỊNH (FIXED / RECURRING BOOKINGS)
 * =====================================================================
 */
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
            .input('ngay_da_moi', db_1.sql.Date, (0, exports.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_ket_thuc_moi))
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
        if (!payos_1.default) {
            return res.status(500).json({ success: false, message: 'Cổng thanh toán PayOS chưa sẵn sàng.' });
        }
        const info = payos_1.default.paymentRequests?.get
            ? await payos_1.default.paymentRequests.get(orderCode)
            : await payos_1.default.getPaymentLinkInformation(orderCode);
        const status = String(info?.status || '').toUpperCase();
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
/**
 * Quản lý Khóa / Mở Khung Giờ theo ngày & sân (Chủ sân)
 */
const layDanhSachKhoaKhungGio = async (req, res) => {
    try {
        const rawNgay = req.query.ngay_khoa || req.query.ngay_da;
        const ngay_khoa = rawNgay ? (0, exports.cleanDateForSql)(rawNgay) : null;
        const ma_co_so = req.query.ma_co_so ? parseInt(String(req.query.ma_co_so), 10) : null;
        const ma_san = req.query.ma_san ? parseInt(String(req.query.ma_san), 10) : null;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ngay_khoa', db_1.sql.Date, ngay_khoa)
            .input('ma_co_so', db_1.sql.Int, Number.isFinite(ma_co_so) ? ma_co_so : null)
            .input('ma_san', db_1.sql.Int, Number.isFinite(ma_san) ? ma_san : null)
            .execute('sp_LayDanhSachKhoaKhungGio');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachKhoaKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể lấy danh sách khung giờ đã khóa.'
        });
    }
};
exports.layDanhSachKhoaKhungGio = layDanhSachKhoaKhungGio;
const layKhoaKhungGioTrongKhoang = async (req, res) => {
    try {
        const tu_ngay = (0, exports.cleanDateForSql)(req.query.tu_ngay);
        const den_ngay = (0, exports.cleanDateForSql)(req.query.den_ngay || req.query.tu_ngay);
        const ma_co_so = req.query.ma_co_so ? parseInt(String(req.query.ma_co_so), 10) : null;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('tu_ngay', db_1.sql.Date, tu_ngay)
            .input('den_ngay', db_1.sql.Date, den_ngay)
            .input('ma_co_so', db_1.sql.Int, Number.isFinite(ma_co_so) ? ma_co_so : null)
            .execute('sp_LayKhoaKhungGioTrongKhoang');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layKhoaKhungGioTrongKhoang:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể lấy danh sách khung giờ đã khóa trong khoảng ngày.'
        });
    }
};
exports.layKhoaKhungGioTrongKhoang = layKhoaKhungGioTrongKhoang;
const khoaKhungGio = async (req, res) => {
    try {
        const { ma_san, ma_co_so, ngay_khoa, gio_bat_dau, gio_ket_thuc, ly_do } = req.body;
        if (!gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ giờ bắt đầu và giờ kết thúc.'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_san', db_1.sql.Int, ma_san ? parseInt(String(ma_san), 10) : null)
            .input('ma_co_so', db_1.sql.Int, ma_co_so ? parseInt(String(ma_co_so), 10) : null)
            .input('ngay_khoa', db_1.sql.Date, ngay_khoa ? (0, exports.cleanDateForSql)(ngay_khoa) : null)
            .input('gio_bat_dau', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_bat_dau))
            .input('gio_ket_thuc', db_1.sql.VarChar(8), (0, exports.cleanTimeForSql)(gio_ket_thuc))
            .input('ly_do', db_1.sql.NVarChar(255), ly_do ? String(ly_do).trim() : null)
            .input('nguoi_khoa', db_1.sql.Int, req.user?.id || null)
            .execute('sp_KhoaKhungGio');
        cacheService_1.default.delPrefix('lich_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('slots_updated');
        }
        const row = result.recordset?.[0] || { locked_count: 1, skipped_booked_count: 0 };
        return res.status(200).json({
            success: true,
            data: row,
            message: 'Đã khóa cố định khung giờ cho cơ sở thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi khoaKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể khóa khung giờ.'
        });
    }
};
exports.khoaKhungGio = khoaKhungGio;
const moKhoaKhungGio = async (req, res) => {
    try {
        const source = { ...req.query, ...req.body };
        const id = source.id ? parseInt(String(source.id), 10) : null;
        const ma_san = source.ma_san ? parseInt(String(source.ma_san), 10) : null;
        const ma_co_so = source.ma_co_so ? parseInt(String(source.ma_co_so), 10) : null;
        const ngay_khoa = source.ngay_khoa ? (0, exports.cleanDateForSql)(source.ngay_khoa) : null;
        const gio_bat_dau = source.gio_bat_dau ? (0, exports.cleanTimeForSql)(source.gio_bat_dau) : null;
        const gio_ket_thuc = source.gio_ket_thuc ? (0, exports.cleanTimeForSql)(source.gio_ket_thuc) : null;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, Number.isFinite(id) ? id : null)
            .input('ma_san', db_1.sql.Int, Number.isFinite(ma_san) ? ma_san : null)
            .input('ma_co_so', db_1.sql.Int, Number.isFinite(ma_co_so) ? ma_co_so : null)
            .input('ngay_khoa', db_1.sql.Date, ngay_khoa)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .execute('sp_MoKhoaKhungGio');
        cacheService_1.default.delPrefix('lich_san_');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('slots_updated');
        }
        const row = result.recordset?.[0] || { unlocked_count: 1 };
        return res.status(200).json({
            success: true,
            data: row,
            message: 'Đã mở khóa khung giờ thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi moKhoaKhungGio:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể mở khóa khung giờ.'
        });
    }
};
exports.moKhoaKhungGio = moKhoaKhungGio;
