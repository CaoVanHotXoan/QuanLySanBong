"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.moKhoaKhungGio = exports.khoaKhungGio = exports.layKhoaKhungGioTrongKhoang = exports.layDanhSachKhoaKhungGio = exports.resetKhungGio = exports.xoaKhungGio = exports.suaKhungGio = exports.themKhungGio = exports.layTatCaKhungGioAdmin = exports.layDanhSachKhungGio = void 0;
const db_1 = require("../../config/db");
const cacheService_1 = __importDefault(require("../../services/cacheService"));
const helpers_1 = require("./helpers");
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
        if (!(0, helpers_1.isPlatformAdmin)(req.user)) {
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
/**
 * Quản lý Khóa / Mở Khung Giờ theo ngày & sân (Chủ sân)
 */
const layDanhSachKhoaKhungGio = async (req, res) => {
    try {
        const rawNgay = req.query.ngay_khoa || req.query.ngay_da;
        const ngay_khoa = rawNgay ? (0, helpers_1.cleanDateForSql)(rawNgay) : null;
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
        const tu_ngay = (0, helpers_1.cleanDateForSql)(req.query.tu_ngay);
        const den_ngay = (0, helpers_1.cleanDateForSql)(req.query.den_ngay || req.query.tu_ngay);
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
            .input('ngay_khoa', db_1.sql.Date, ngay_khoa ? (0, helpers_1.cleanDateForSql)(ngay_khoa) : null)
            .input('gio_bat_dau', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_bat_dau))
            .input('gio_ket_thuc', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_ket_thuc))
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
        const ngay_khoa = source.ngay_khoa ? (0, helpers_1.cleanDateForSql)(source.ngay_khoa) : null;
        const gio_bat_dau = source.gio_bat_dau ? (0, helpers_1.cleanTimeForSql)(source.gio_bat_dau) : null;
        const gio_ket_thuc = source.gio_ket_thuc ? (0, helpers_1.cleanTimeForSql)(source.gio_ket_thuc) : null;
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
