"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.xoaKhungGioGia = exports.suaKhungGioGia = exports.themKhungGioGia = exports.layKhungGioGia = exports.xoaSanBong = exports.suaSanBong = exports.themSanBong = exports.xoaLoaiSan = exports.suaLoaiSan = exports.themLoaiSan = exports.layDanhSachLoaiSan = exports.layDanhSachSan = void 0;
const db_1 = require("../../config/db");
const cacheService_1 = __importDefault(require("../../services/cacheService"));
const helpers_1 = require("./helpers");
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
 * 2b. Thêm loại sân mới (Admin Dashboard - Chỉ Admin Sàn)
 * Method: POST /api/dat-san/loai-san
 * Procedure: sp_ThemLoaiSan
 */
const themLoaiSan = async (req, res) => {
    try {
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        const { ten_san, ma_loai_san, hinh_anh, don_gia_phut, trang_thai, ma_co_so } = req.body;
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
            .input('trang_thai', db_1.sql.VarChar(20), trang_thai || 'SAN_SANG');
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
        const { ten_san, ma_loai_san, hinh_anh, don_gia_phut, trang_thai, ma_co_so } = req.body;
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
            .input('trang_thai', db_1.sql.VarChar(20), trang_thai || 'SAN_SANG');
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
