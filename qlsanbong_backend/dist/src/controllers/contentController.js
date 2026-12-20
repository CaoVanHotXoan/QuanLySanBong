"use strict";
/**
 * =====================================================================
 * CONTROLLER: NỘI DUNG TRANG WEB & QUẢN TRỊ (CMS CONTROLLER)
 * 100% SỬ DỤNG STORED PROCEDURES (SQL SERVER):
 * - Banner: sp_LayDanhSachBanner, sp_LayDanhSachBannerAdmin, sp_ThemBanner, sp_SuaBanner, sp_XoaBanner
 * - Gói dịch vụ: sp_LayDanhSachGoiDichVu, sp_ThemGoiDichVu, sp_SuaGoiDichVu, sp_XoaGoiDichVu
 * - Tin Tức: sp_LayDanhSachLoaiTinTuc, sp_LayDanhSachLoaiTinTucAdmin, sp_ThemLoaiTinTuc, sp_SuaLoaiTinTuc, sp_XoaLoaiTinTuc
 * - Bài Viết: sp_LayDanhSachTinTuc, sp_LayDanhSachTinTucAdmin, sp_LayChiTietTinTuc, sp_ThemTinTuc, sp_SuaTinTuc, sp_XoaTinTuc
 * - About Us: sp_LayThongTinAboutUs, sp_CapNhatAboutUs
 * - Liên Hệ: sp_GuiLienHe, sp_LayDanhSachLienHe, sp_CapNhatTrangThaiLienHe, sp_XoaLienHe
 * =====================================================================
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.xoaCauHoi = exports.suaCauHoi = exports.themCauHoi = exports.layDanhSachCauHoiAdmin = exports.layDanhSachCauHoi = exports.xoaGoiDichVu = exports.capNhatGoiDichVu = exports.themGoiDichVu = exports.layDanhSachGoiDichVu = exports.xoaBanner = exports.suaBanner = exports.themBanner = exports.trichXuatVideoBanner = exports.layDanhSachBannerAdmin = exports.layDanhSachBanner = exports.xoaLienHe = exports.traLoiLienHe = exports.capNhatTrangThaiLienHe = exports.layDanhSachLienHe = exports.guiLienHe = exports.capNhatAboutUs = exports.layThongTinAboutUs = exports.xoaTinTuc = exports.suaTinTuc = exports.themTinTuc = exports.trichXuatTinTucTuUrl = exports.layChiTietTinTuc = exports.layDanhSachTinTucAdmin = exports.layDanhSachTinTuc = exports.xoaLoaiTinTuc = exports.suaLoaiTinTuc = exports.themLoaiTinTuc = exports.layDanhSachLoaiTinTucAdmin = exports.layDanhSachLoaiTinTuc = void 0;
const db_1 = require("../config/db");
const uploadService_1 = require("../services/uploadService");
const emailService_1 = require("../services/emailService");
const cacheService_1 = __importDefault(require("../services/cacheService"));
const realtimeService_1 = require("../services/realtimeService");
const newsExtractor_1 = require("../utils/newsExtractor");
const videoExtractor_1 = require("../utils/videoExtractor");
// =====================================================================
// 1. NHÓM LOẠI TIN TỨC (DANH MỤC)
// =====================================================================
const layDanhSachLoaiTinTuc = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('loai_tin_client');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachLoaiTinTuc');
        const data = result.recordset || [];
        cacheService_1.default.set('loai_tin_client', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachLoaiTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachLoaiTinTuc = layDanhSachLoaiTinTuc;
const layDanhSachLoaiTinTucAdmin = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('loai_tin_admin');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachLoaiTinTucAdmin');
        const data = result.recordset || [];
        cacheService_1.default.set('loai_tin_admin', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachLoaiTinTucAdmin:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachLoaiTinTucAdmin = layDanhSachLoaiTinTucAdmin;
const themLoaiTinTuc = async (req, res) => {
    try {
        const { ten_loai, trang_thai } = req.body;
        if (!ten_loai) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên loại tin tức!' });
        }
        const isStatusActive = trang_thai == 1 || trang_thai === true || trang_thai === undefined;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ten_loai', db_1.sql.NVarChar(100), ten_loai)
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .execute('sp_ThemLoaiTinTuc');
        cacheService_1.default.delPrefix('loai_tin_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(201).json({ success: true, message: 'Thêm loại tin tức thành công!', data: result.recordset ? result.recordset[0] : null });
    }
    catch (error) {
        console.error('Lỗi sp_ThemLoaiTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.themLoaiTinTuc = themLoaiTinTuc;
const suaLoaiTinTuc = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const { ten_loai, trang_thai } = req.body;
        if (isNaN(id) || !ten_loai) {
            return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ!' });
        }
        const isStatusActive = trang_thai == 1 || trang_thai === true;
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ten_loai', db_1.sql.NVarChar(100), ten_loai)
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .execute('sp_SuaLoaiTinTuc');
        cacheService_1.default.delPrefix('loai_tin_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(200).json({ success: true, message: 'Cập nhật loại tin tức thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_SuaLoaiTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.suaLoaiTinTuc = suaLoaiTinTuc;
const xoaLoaiTinTuc = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const pool = await db_1.poolPromise;
        // 1. Dọn dẹp ảnh Cloudinary của các bài viết thuộc danh mục này nếu có
        try {
            const articlesResult = await pool.request()
                .input('ma_loai_tin', db_1.sql.Int, id)
                .query('SELECT hinh_anh FROM Tin_Tuc WHERE ma_loai_tin = @ma_loai_tin');
            if (articlesResult.recordset && articlesResult.recordset.length > 0) {
                for (const row of articlesResult.recordset) {
                    if (row.hinh_anh) {
                        await (0, uploadService_1.deleteFromCloudinary)(row.hinh_anh, 'image').catch(() => { });
                    }
                }
            }
        }
        catch (imgErr) {
            console.warn('Cảnh báo dọn dẹp ảnh Cloudinary của bài viết liên quan:', imgErr);
        }
        // 2. Xóa danh mục và cascade toàn bộ bài viết trong Stored Procedure
        await pool.request().input('id', db_1.sql.Int, id).execute('sp_XoaLoaiTinTuc');
        // 3. Xóa cache cả loại tin và tin tức
        cacheService_1.default.delPrefix('loai_tin_');
        cacheService_1.default.delPrefix('tin_tuc_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(200).json({ success: true, message: 'Xóa loại tin tức và các bài viết liên quan thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_XoaLoaiTinTuc:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.xoaLoaiTinTuc = xoaLoaiTinTuc;
// =====================================================================
// 2. NHÓM TIN TỨC (BÀI VIẾT)
// =====================================================================
const layDanhSachTinTuc = async (req, res) => {
    try {
        const ma_loai_tin = req.query.ma_loai_tin ? parseInt(req.query.ma_loai_tin, 10) : null;
        const tu_khoa = req.query.tu_khoa || null;
        const page = req.query.page ? Math.max(1, parseInt(req.query.page, 10)) : 1;
        const limit = req.query.limit ? Math.max(1, parseInt(req.query.limit, 10)) : 50;
        const cacheKey = `tin_tuc_client_${ma_loai_tin || 'all'}_${tu_khoa || ''}_${page}_${limit}`;
        const cached = cacheService_1.default.get(cacheKey);
        if (cached) {
            return res.status(200).json(cached);
        }
        const pool = await db_1.poolPromise;
        const request = pool.request();
        request.input('ma_loai_tin', db_1.sql.Int, ma_loai_tin);
        request.input('tu_khoa', db_1.sql.NVarChar(100), tu_khoa);
        request.input('page', db_1.sql.Int, page);
        request.input('limit', db_1.sql.Int, limit);
        const result = await request.execute('sp_LayDanhSachTinTuc');
        let total = 0;
        let data = [];
        if (result.recordsets && result.recordsets.length > 1) {
            total = result.recordsets[0][0]?.total || 0;
            data = result.recordsets[1] || [];
        }
        else {
            data = result.recordset || [];
            total = data.length;
        }
        const totalPages = Math.ceil(total / limit) || 1;
        const responseData = {
            success: true,
            pagination: {
                page,
                limit,
                total,
                totalPages
            },
            data
        };
        cacheService_1.default.set(cacheKey, responseData, 180); // Cache 3 phút
        return res.status(200).json(responseData);
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachTinTuc = layDanhSachTinTuc;
const layDanhSachTinTucAdmin = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('tin_tuc_admin');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachTinTucAdmin');
        const data = result.recordset || [];
        cacheService_1.default.set('tin_tuc_admin', data, 180);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachTinTucAdmin:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachTinTucAdmin = layDanhSachTinTucAdmin;
const layChiTietTinTuc = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const pool = await db_1.poolPromise;
        const result = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietTinTuc');
        if (!result.recordset || result.recordset.length === 0) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết tin tức!' });
        }
        return res.status(200).json({ success: true, data: result.recordset[0] });
    }
    catch (error) {
        console.error('Lỗi sp_LayChiTietTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layChiTietTinTuc = layChiTietTinTuc;
const trichXuatTinTucTuUrl = async (req, res) => {
    try {
        const { url } = req.body;
        if (!url || typeof url !== 'string' || !url.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đường dẫn bài viết (URL)!' });
        }
        const extracted = await (0, newsExtractor_1.extractNewsFromUrl)(url);
        return res.status(200).json({
            success: true,
            message: 'Đã trích xuất thông tin bài viết thành công!',
            data: extracted,
        });
    }
    catch (error) {
        console.error('Lỗi trichXuatTinTucTuUrl:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể trích xuất thông tin từ đường dẫn này!',
        });
    }
};
exports.trichXuatTinTucTuUrl = trichXuatTinTucTuUrl;
const themTinTuc = async (req, res) => {
    try {
        let { ma_loai_tin, tieu_de, tom_tat, noi_dung, hinh_anh, trang_thai } = req.body;
        if (!tieu_de || !noi_dung) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ Tiêu đề và Nội dung bài viết!' });
        }
        // Chuẩn hóa mã loại tin
        const parsedMaLoai = parseInt(String(ma_loai_tin), 10);
        const finalMaLoai = (!isNaN(parsedMaLoai) && parsedMaLoai > 0) ? parsedMaLoai : null;
        // 1. Tự động lưu trữ ảnh lên Cloudinary nếu là link ngoài
        if (hinh_anh) {
            hinh_anh = await (0, uploadService_1.ensureCloudinaryUrl)(hinh_anh, 'IMAGE');
        }
        const isStatusActive = trang_thai == 1 || trang_thai === true || trang_thai === undefined;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_loai_tin', db_1.sql.Int, finalMaLoai)
            .input('tieu_de', db_1.sql.NVarChar(255), tieu_de.trim())
            .input('tom_tat', db_1.sql.NVarChar(500), tom_tat?.trim() || null)
            .input('noi_dung', db_1.sql.NVarChar(db_1.sql.MAX), noi_dung)
            .input('hinh_anh', db_1.sql.VarChar(255), hinh_anh || null)
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .execute('sp_ThemTinTuc');
        cacheService_1.default.delPrefix('tin_tuc_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(201).json({ success: true, message: 'Thêm bài viết tin tức thành công!', data: result.recordset ? result.recordset[0] : null });
    }
    catch (error) {
        console.error('Lỗi sp_ThemTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.themTinTuc = themTinTuc;
const suaTinTuc = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        let { ma_loai_tin, tieu_de, tom_tat, noi_dung, hinh_anh, trang_thai } = req.body;
        if (isNaN(id) || !tieu_de || !noi_dung) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ thông tin bài viết!' });
        }
        const parsedMaLoai = parseInt(String(ma_loai_tin), 10);
        const finalMaLoai = (!isNaN(parsedMaLoai) && parsedMaLoai > 0) ? parsedMaLoai : null;
        const pool = await db_1.poolPromise;
        // 1. Lấy thông tin bài viết cũ qua Stored Procedure
        const oldResult = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietTinTucAdmin');
        const oldNews = oldResult.recordset && oldResult.recordset.length > 0 ? oldResult.recordset[0] : null;
        // 2. Tự động lưu trữ ảnh lên Cloudinary nếu là link ngoài
        if (hinh_anh) {
            hinh_anh = await (0, uploadService_1.ensureCloudinaryUrl)(hinh_anh, 'IMAGE');
        }
        // 3. Nếu ảnh cũ trên Cloudinary khác với ảnh mới, xóa ảnh cũ trên Cloudinary
        if (oldNews && oldNews.hinh_anh && oldNews.hinh_anh !== hinh_anh) {
            await (0, uploadService_1.deleteFromCloudinary)(oldNews.hinh_anh, 'image').catch(() => { });
        }
        // 4. Cập nhật bài viết qua Stored Procedure
        const isStatusActive = trang_thai == 1 || trang_thai === true;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ma_loai_tin', db_1.sql.Int, finalMaLoai)
            .input('tieu_de', db_1.sql.NVarChar(255), tieu_de.trim())
            .input('tom_tat', db_1.sql.NVarChar(500), tom_tat?.trim() || null)
            .input('noi_dung', db_1.sql.NVarChar(db_1.sql.MAX), noi_dung)
            .input('hinh_anh', db_1.sql.VarChar(255), hinh_anh || null)
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .execute('sp_SuaTinTuc');
        cacheService_1.default.delPrefix('tin_tuc_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(200).json({ success: true, message: 'Cập nhật tin tức thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_SuaTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.suaTinTuc = suaTinTuc;
const xoaTinTuc = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const pool = await db_1.poolPromise;
        // 1. Lấy thông tin bài viết để lấy link ảnh cũ
        const oldResult = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietTinTucAdmin');
        const oldNews = oldResult.recordset && oldResult.recordset.length > 0 ? oldResult.recordset[0] : null;
        // 2. Xóa ảnh bài viết trên Cloudinary nếu có
        if (oldNews && oldNews.hinh_anh) {
            await (0, uploadService_1.deleteFromCloudinary)(oldNews.hinh_anh, 'image');
        }
        // 3. Xóa bài viết trong CSDL qua Stored Procedure
        await pool.request().input('id', db_1.sql.Int, id).execute('sp_XoaTinTuc');
        cacheService_1.default.delPrefix('tin_tuc_');
        (0, realtimeService_1.emitCmsUpdate)('news');
        return res.status(200).json({ success: true, message: 'Xóa bài viết tin tức thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_XoaTinTuc:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.xoaTinTuc = xoaTinTuc;
// =====================================================================
// 3. NHÓM ABOUT US
// =====================================================================
const layThongTinAboutUs = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('about_us');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayThongTinAboutUs');
        const aboutData = result.recordset && result.recordset.length > 0 ? result.recordset[0] : null;
        if (aboutData) {
            cacheService_1.default.set('about_us', aboutData, 600); // Cache 10 phút
        }
        return res.status(200).json({ success: true, data: aboutData });
    }
    catch (error) {
        console.error('Lỗi sp_LayThongTinAboutUs:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layThongTinAboutUs = layThongTinAboutUs;
const capNhatAboutUs = async (req, res) => {
    try {
        let { ten_trung_tam, hotline, email, dia_chi, link_map, gioi_thieu_ngan, bai_viet_about_us, link_facebook, link_zalo } = req.body;
        // Tự động bóc tách link src chuẩn nếu người dùng dán cả thẻ <iframe src="..."></iframe>
        if (link_map && typeof link_map === 'string') {
            const trimmed = link_map.trim();
            const iframeMatch = trimmed.match(/src=["']([^"']+)["']/i);
            if (iframeMatch && iframeMatch[1]) {
                link_map = iframeMatch[1];
            }
            else {
                link_map = trimmed;
            }
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('ten_trung_tam', db_1.sql.NVarChar(150), ten_trung_tam || 'Trung Tâm Thể Thao Sport247')
            .input('hotline', db_1.sql.VarChar(20), hotline || '0816344504')
            .input('email', db_1.sql.VarChar(255), email || null)
            .input('dia_chi', db_1.sql.NVarChar(255), dia_chi || 'Biên Hòa - Đồng Nai')
            .input('link_map', db_1.sql.VarChar(500), link_map || null)
            .input('gioi_thieu_ngan', db_1.sql.NVarChar(db_1.sql.MAX), gioi_thieu_ngan || null)
            .input('bai_viet_about_us', db_1.sql.NVarChar(db_1.sql.MAX), bai_viet_about_us || null)
            .input('link_facebook', db_1.sql.VarChar(255), link_facebook || null)
            .input('link_zalo', db_1.sql.VarChar(255), link_zalo || null)
            .execute('sp_CapNhatAboutUs');
        cacheService_1.default.del('about_us');
        (0, realtimeService_1.emitCmsUpdate)('about');
        return res.status(200).json({ success: true, message: 'Cập nhật thông tin About Us thành công!', data: { link_map } });
    }
    catch (error) {
        console.error('Lỗi sp_CapNhatAboutUs:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.capNhatAboutUs = capNhatAboutUs;
// =====================================================================
// 4. NHÓM LIÊN HỆ
// =====================================================================
const guiLienHe = async (req, res) => {
    try {
        const { ho_ten, email, so_dien_thoai, tieu_de, noi_dung } = req.body;
        let cleanPhone = so_dien_thoai ? String(so_dien_thoai).replace(/\D/g, '') : '';
        if (cleanPhone.length !== 10 || !cleanPhone.startsWith('0')) {
            return res.status(400).json({ success: false, message: 'Số điện thoại không hợp lệ! Vui lòng nhập đúng 10 chữ số (Bắt đầu bằng số 0).' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ho_ten', db_1.sql.NVarChar(100), ho_ten)
            .input('email', db_1.sql.VarChar(255), email || null)
            .input('so_dien_thoai', db_1.sql.VarChar(20), cleanPhone)
            .input('tieu_de', db_1.sql.NVarChar(150), tieu_de || null)
            .input('noi_dung', db_1.sql.NVarChar(db_1.sql.MAX), noi_dung)
            .execute('sp_GuiLienHe');
        // Gửi email thông báo về Gmail của Admin trong background (không chặn kết quả trả về)
        (0, emailService_1.sendContactEmailToAdmin)({
            ho_ten,
            email,
            so_dien_thoai,
            tieu_de,
            noi_dung
        }).catch((err) => {
            console.error('Lỗi khi gửi email thông báo liên hệ:', err);
        });
        return res.status(201).json({
            success: true,
            message: 'Cảm ơn bạn đã liên hệ! Thông tin đã được lưu vào hệ thống và gửi thông báo trực tiếp đến ban quản lý Sport247.',
            data: result.recordset ? result.recordset[0] : null
        });
    }
    catch (error) {
        console.error('Lỗi sp_GuiLienHe:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.guiLienHe = guiLienHe;
const layDanhSachLienHe = async (req, res) => {
    try {
        const trang_thai_xu_ly = req.query.trang_thai_xu_ly || null;
        const pool = await db_1.poolPromise;
        const request = pool.request();
        request.input('trang_thai_xu_ly', db_1.sql.NVarChar(30), trang_thai_xu_ly);
        const result = await request.execute('sp_LayDanhSachLienHe');
        const list = (result.recordset || []).map((row) => ({
            ...row,
            trang_thai: row.trang_thai_xu_ly || row.trang_thai || 'CHUA_XU_LY',
            trang_thai_xu_ly: row.trang_thai_xu_ly || row.trang_thai || 'CHUA_XU_LY'
        }));
        return res.status(200).json({ success: true, data: list });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachLienHe:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachLienHe = layDanhSachLienHe;
const capNhatTrangThaiLienHe = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const { trang_thai_xu_ly } = req.body;
        if (isNaN(id) || !trang_thai_xu_ly) {
            return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ!' });
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('trang_thai_xu_ly', db_1.sql.NVarChar(30), trang_thai_xu_ly)
            .execute('sp_CapNhatTrangThaiLienHe');
        return res.status(200).json({ success: true, message: 'Cập nhật trạng thái liên hệ thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_CapNhatTrangThaiLienHe:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.capNhatTrangThaiLienHe = capNhatTrangThaiLienHe;
const traLoiLienHe = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const { tieu_de_tra_loi, noi_dung_tra_loi } = req.body;
        if (isNaN(id) || !noi_dung_tra_loi || !noi_dung_tra_loi.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập nội dung phản hồi!' });
        }
        const pool = await db_1.poolPromise;
        // 1. Lấy thông tin liên hệ hiện tại qua Stored Procedure sp_LayChiTietLienHe
        const detailResult = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietLienHe');
        const contact = detailResult.recordset && detailResult.recordset.length > 0 ? detailResult.recordset[0] : null;
        if (!contact) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin liên hệ này!' });
        }
        // 2. Cập nhật nội dung trả lời vào CSDL qua Stored Procedure sp_TraLoiLienHe
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('noi_dung_tra_loi', db_1.sql.NVarChar(db_1.sql.MAX), noi_dung_tra_loi.trim())
            .execute('sp_TraLoiLienHe');
        // 3. Tiến hành gửi email cho khách hàng (nếu lỗi/không gửi được thì tự động fallback về Gmail Admin)
        const emailResult = await (0, emailService_1.sendContactReplyEmail)({
            toEmail: contact.email,
            customerName: contact.ho_ten,
            customerPhone: contact.so_dien_thoai,
            originalSubject: contact.tieu_de,
            originalMessage: contact.noi_dung,
            replySubject: tieu_de_tra_loi || `⚽ [Sport247] Phản hồi yêu cầu: ${contact.tieu_de || 'Đặt sân thể thao'}`,
            replyMessage: noi_dung_tra_loi.trim(),
        });
        return res.status(200).json({
            success: true,
            message: emailResult.message || 'Đã lưu phản hồi liên hệ thành công!',
            data: {
                sentToCustomer: emailResult.sentToCustomer,
                sentToAdminFallback: emailResult.sentToAdminFallback
            }
        });
    }
    catch (error) {
        console.error('Lỗi traLoiLienHe:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.traLoiLienHe = traLoiLienHe;
const xoaLienHe = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const pool = await db_1.poolPromise;
        await pool.request().input('id', db_1.sql.Int, id).execute('sp_XoaLienHe');
        return res.status(200).json({ success: true, message: 'Xóa liên hệ thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_XoaLienHe:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.xoaLienHe = xoaLienHe;
// =====================================================================
// 5. NHÓM BANNER
// =====================================================================
const normalizeBannerLink = (linkDieuHuong, lienKet) => {
    const value = linkDieuHuong !== undefined ? linkDieuHuong : lienKet;
    if (typeof value !== 'string')
        return null;
    return value.trim() || null;
};
const layDanhSachBanner = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('banner_client');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachBanner');
        const data = result.recordset || [];
        cacheService_1.default.set('banner_client', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachBanner:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachBanner = layDanhSachBanner;
const layDanhSachBannerAdmin = async (req, res) => {
    try {
        const cached = cacheService_1.default.get('banner_admin');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachBannerAdmin');
        const data = result.recordset || [];
        cacheService_1.default.set('banner_admin', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachBannerAdmin:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachBannerAdmin = layDanhSachBannerAdmin;
const trichXuatVideoBanner = async (req, res) => {
    try {
        const { input } = req.body;
        if (!input || typeof input !== 'string' || !input.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đường dẫn Pinterest hoặc mã <iframe>!' });
        }
        const mp4Url = await (0, videoExtractor_1.extractMp4FromVideoInput)(input);
        return res.status(200).json({
            success: true,
            message: 'Đã bóc tách đường dẫn file .mp4 thành công!',
            data: { video_url: mp4Url },
        });
    }
    catch (error) {
        console.error('Lỗi trichXuatVideoBanner:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể lấy file .mp4 từ đường dẫn/iframe này!',
        });
    }
};
exports.trichXuatVideoBanner = trichXuatVideoBanner;
const themBanner = async (req, res) => {
    try {
        let { tieu_de, loai_banner, hinh_anh, video_url, lien_ket, link_dieu_huong, thu_tu, trang_thai } = req.body;
        const finalLienKet = normalizeBannerLink(link_dieu_huong, lien_ket);
        const normalizedType = loai_banner === 'VIDEO' ? 'VIDEO' : 'IMAGE';
        // 1. Tự động chuyển đổi và lưu file ảnh/video lên Cloudinary nếu là link ngoài
        if (normalizedType === 'IMAGE' && hinh_anh) {
            hinh_anh = await (0, uploadService_1.ensureCloudinaryUrl)(hinh_anh, 'IMAGE');
        }
        else if (normalizedType === 'VIDEO' && video_url) {
            if ((0, videoExtractor_1.isPinterestOrIframeInput)(video_url)) {
                video_url = await (0, videoExtractor_1.extractMp4FromVideoInput)(video_url);
            }
            video_url = await (0, uploadService_1.ensureCloudinaryUrl)(video_url, 'VIDEO');
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('tieu_de', db_1.sql.NVarChar(150), tieu_de || null)
            .input('loai_banner', db_1.sql.VarChar(10), normalizedType)
            .input('hinh_anh', db_1.sql.VarChar(db_1.sql.MAX), hinh_anh || null)
            .input('video_url', db_1.sql.VarChar(db_1.sql.MAX), video_url || null)
            .input('lien_ket', db_1.sql.VarChar(500), finalLienKet)
            .input('thu_tu', db_1.sql.Int, thu_tu ? parseInt(thu_tu, 10) : 1)
            .input('trang_thai', db_1.sql.Bit, trang_thai === undefined || trang_thai === true || trang_thai == 1 ? 1 : 0)
            .execute('sp_ThemBanner');
        cacheService_1.default.delPrefix('banner_');
        (0, realtimeService_1.emitCmsUpdate)('banner');
        return res.status(201).json({ success: true, message: 'Thêm banner thành công!', data: result.recordset ? result.recordset[0] : null });
    }
    catch (error) {
        console.error('Lỗi sp_ThemBanner:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.themBanner = themBanner;
const suaBanner = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        let { tieu_de, loai_banner, hinh_anh, video_url, lien_ket, link_dieu_huong, thu_tu, trang_thai } = req.body;
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const finalLienKet = normalizeBannerLink(link_dieu_huong, lien_ket);
        const normalizedType = loai_banner === 'VIDEO' ? 'VIDEO' : 'IMAGE';
        const pool = await db_1.poolPromise;
        // 1. Lấy thông tin banner hiện tại từ CSDL bằng Stored Procedure
        const oldBannerResult = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietBanner');
        const oldBanner = oldBannerResult.recordset && oldBannerResult.recordset.length > 0 ? oldBannerResult.recordset[0] : null;
        // 2. Tự động chuyển đổi và lưu file ảnh/video lên Cloudinary nếu là link ngoài
        if (normalizedType === 'IMAGE' && hinh_anh) {
            hinh_anh = await (0, uploadService_1.ensureCloudinaryUrl)(hinh_anh, 'IMAGE');
        }
        else if (normalizedType === 'VIDEO' && video_url) {
            if ((0, videoExtractor_1.isPinterestOrIframeInput)(video_url)) {
                video_url = await (0, videoExtractor_1.extractMp4FromVideoInput)(video_url);
            }
            video_url = await (0, uploadService_1.ensureCloudinaryUrl)(video_url, 'VIDEO');
        }
        // 3. Nếu file cũ trên Cloudinary khác với file mới (hoặc chuyển đổi loại banner), xóa file cũ trên Cloudinary
        if (oldBanner) {
            if (oldBanner.hinh_anh && oldBanner.hinh_anh !== hinh_anh) {
                await (0, uploadService_1.deleteFromCloudinary)(oldBanner.hinh_anh, 'image');
            }
            if (oldBanner.video_url && oldBanner.video_url !== video_url) {
                await (0, uploadService_1.deleteFromCloudinary)(oldBanner.video_url, 'video');
            }
        }
        // 4. Cập nhật thông tin vào CSDL qua Stored Procedure
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('tieu_de', db_1.sql.NVarChar(150), tieu_de || null)
            .input('loai_banner', db_1.sql.VarChar(10), normalizedType)
            .input('hinh_anh', db_1.sql.VarChar(db_1.sql.MAX), hinh_anh || null)
            .input('video_url', db_1.sql.VarChar(db_1.sql.MAX), video_url || null)
            .input('lien_ket', db_1.sql.VarChar(500), finalLienKet)
            .input('thu_tu', db_1.sql.Int, thu_tu ? parseInt(thu_tu, 10) : 1)
            .input('trang_thai', db_1.sql.Bit, trang_thai === undefined || trang_thai === true || trang_thai == 1 ? 1 : 0)
            .execute('sp_SuaBanner');
        cacheService_1.default.delPrefix('banner_');
        (0, realtimeService_1.emitCmsUpdate)('banner');
        return res.status(200).json({ success: true, message: 'Cập nhật banner thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_SuaBanner:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.suaBanner = suaBanner;
const xoaBanner = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id))
            return res.status(400).json({ success: false, message: 'ID không hợp lệ!' });
        const pool = await db_1.poolPromise;
        // 1. Lấy thông tin banner trước khi xóa bằng Stored Procedure
        const bannerResult = await pool.request().input('id', db_1.sql.Int, id).execute('sp_LayChiTietBanner');
        const banner = bannerResult.recordset && bannerResult.recordset.length > 0 ? bannerResult.recordset[0] : null;
        // 2. Xóa ảnh và video tương ứng trên Cloudinary
        if (banner) {
            if (banner.hinh_anh) {
                await (0, uploadService_1.deleteFromCloudinary)(banner.hinh_anh, 'image');
            }
            if (banner.video_url) {
                await (0, uploadService_1.deleteFromCloudinary)(banner.video_url, 'video');
            }
        }
        // 3. Xóa bản ghi trong CSDL bằng Stored Procedure
        await pool.request().input('id', db_1.sql.Int, id).execute('sp_XoaBanner');
        cacheService_1.default.delPrefix('banner_');
        (0, realtimeService_1.emitCmsUpdate)('banner');
        return res.status(200).json({ success: true, message: 'Xóa banner thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_XoaBanner:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.xoaBanner = xoaBanner;
const normalizeGoiDichVuPayload = (body) => {
    const data = body && typeof body === 'object' ? body : {};
    const toBit = (value, fallback = 0) => value === undefined || value === null || value === ''
        ? fallback
        : value === true || value === 1 || value === '1' ? 1 : 0;
    const rawFeatures = data.danh_sach_tinh_nang;
    let features = [];
    if (Array.isArray(rawFeatures)) {
        features = rawFeatures.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean);
    }
    else if (typeof rawFeatures === 'string' && rawFeatures.trim()) {
        try {
            const parsed = JSON.parse(rawFeatures);
            features = Array.isArray(parsed)
                ? parsed.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
                : [];
        }
        catch {
            features = rawFeatures.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
        }
    }
    const rawLimit = data.so_san_toi_da;
    const rawSortOrder = data.thu_tu;
    return {
        ma_goi: typeof data.ma_goi === 'string' ? data.ma_goi.trim().toUpperCase() : '',
        ten_goi: typeof data.ten_goi === 'string' ? data.ten_goi.trim() : '',
        mo_ta_ngan: typeof data.mo_ta_ngan === 'string' && data.mo_ta_ngan.trim() ? data.mo_ta_ngan.trim() : null,
        gia_thang: Number(data.gia_thang),
        so_san_toi_da: rawLimit === null || rawLimit === undefined || rawLimit === '' ? null : Number(rawLimit),
        co_dashboard_chu_san: toBit(data.co_dashboard_chu_san, 1),
        co_bao_cao_doanh_thu: toBit(data.co_bao_cao_doanh_thu, 1),
        co_man_hinh_quay_pos: toBit(data.co_man_hinh_quay_pos),
        co_voucher: toBit(data.co_voucher),
        danh_sach_tinh_nang: features,
        noi_bat: toBit(data.noi_bat),
        thu_tu: rawSortOrder === undefined || rawSortOrder === null || rawSortOrder === '' ? 1 : Number(rawSortOrder),
        trang_thai: toBit(data.trang_thai, 1)
    };
};
const validateGoiDichVuPayload = (payload) => {
    if (!/^[A-Z0-9_-]{1,30}$/.test(payload.ma_goi))
        return 'Mã gói chỉ gồm chữ, số, dấu gạch dưới hoặc gạch ngang (tối đa 30 ký tự).';
    if (!payload.ten_goi || payload.ten_goi.length > 120)
        return 'Tên gói là bắt buộc và tối đa 120 ký tự.';
    if (payload.mo_ta_ngan && payload.mo_ta_ngan.length > 300)
        return 'Mô tả ngắn không được vượt quá 300 ký tự.';
    if (!Number.isInteger(payload.gia_thang) || payload.gia_thang < 0)
        return 'Giá tháng phải là số nguyên không âm.';
    if (payload.so_san_toi_da !== null && (!Number.isInteger(payload.so_san_toi_da) || payload.so_san_toi_da < 1)) {
        return 'Số sân tối đa phải là số nguyên dương hoặc để trống để không giới hạn.';
    }
    if (!Number.isInteger(payload.thu_tu) || payload.thu_tu < 1)
        return 'Thứ tự hiển thị phải là số nguyên dương.';
    return null;
};
const getGoiDichVuErrorNumber = (error) => error && typeof error === 'object' && 'number' in error ? error.number : undefined;
const getGoiDichVuErrorMessage = (error, fallback) => error instanceof Error ? error.message : fallback;
const layDanhSachGoiDichVu = async (req, res) => {
    try {
        const showAll = req.query.all === '1' || req.query.all === 'true';
        const cacheKey = showAll ? 'goi_dich_vu_all' : 'goi_dich_vu_active';
        const cached = cacheService_1.default.get(cacheKey);
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('chi_hien_dang_bat', db_1.sql.Bit, showAll ? 0 : 1)
            .execute('dbo.sp_LayDanhSachGoiDichVu');
        const data = (result.recordset || []).map((row) => {
            let features = [];
            if (row.danh_sach_tinh_nang) {
                try {
                    const parsed = JSON.parse(row.danh_sach_tinh_nang);
                    if (Array.isArray(parsed))
                        features = parsed;
                }
                catch (_e) { }
            }
            return { ...row, tinh_nang_list: features };
        });
        cacheService_1.default.set(cacheKey, data, 120);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachGoiDichVu:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachGoiDichVu = layDanhSachGoiDichVu;
const themGoiDichVu = async (req, res) => {
    const payload = normalizeGoiDichVuPayload(req.body);
    const validationError = validateGoiDichVuPayload(payload);
    if (validationError)
        return res.status(400).json({ success: false, message: validationError });
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_goi', db_1.sql.VarChar(30), payload.ma_goi)
            .input('ten_goi', db_1.sql.NVarChar(120), payload.ten_goi)
            .input('mo_ta_ngan', db_1.sql.NVarChar(300), payload.mo_ta_ngan)
            .input('gia_thang', db_1.sql.Decimal(12, 0), payload.gia_thang)
            .input('so_san_toi_da', db_1.sql.Int, payload.so_san_toi_da)
            .input('co_dashboard_chu_san', db_1.sql.Bit, payload.co_dashboard_chu_san)
            .input('co_bao_cao_doanh_thu', db_1.sql.Bit, payload.co_bao_cao_doanh_thu)
            .input('co_man_hinh_quay_pos', db_1.sql.Bit, payload.co_man_hinh_quay_pos)
            .input('co_voucher', db_1.sql.Bit, payload.co_voucher)
            .input('danh_sach_tinh_nang', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(payload.danh_sach_tinh_nang))
            .input('noi_bat', db_1.sql.Bit, payload.noi_bat)
            .input('thu_tu', db_1.sql.Int, payload.thu_tu)
            .input('trang_thai', db_1.sql.Bit, payload.trang_thai)
            .execute('dbo.sp_ThemGoiDichVu');
        cacheService_1.default.delPrefix('goi_dich_vu_');
        (0, realtimeService_1.emitCmsUpdate)('package');
        return res.status(201).json({ success: true, message: 'Thêm gói dịch vụ thành công!', data: result.recordset?.[0] || null });
    }
    catch (error) {
        const errorNumber = getGoiDichVuErrorNumber(error);
        console.error('Lỗi sp_ThemGoiDichVu:', getGoiDichVuErrorMessage(error, 'Lỗi không xác định.'));
        const statusCode = errorNumber === 50085 || errorNumber === 2601 || errorNumber === 2627 ? 409 : 500;
        return res.status(statusCode).json({
            success: false,
            message: getGoiDichVuErrorMessage(error, 'Không thể thêm gói dịch vụ.')
        });
    }
};
exports.themGoiDichVu = themGoiDichVu;
const capNhatGoiDichVu = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id < 1)
            return res.status(400).json({ success: false, message: 'ID gói dịch vụ không hợp lệ!' });
        const payload = normalizeGoiDichVuPayload(req.body);
        const validationError = validateGoiDichVuPayload(payload);
        if (validationError)
            return res.status(400).json({ success: false, message: validationError });
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ma_goi', db_1.sql.VarChar(30), payload.ma_goi)
            .input('ten_goi', db_1.sql.NVarChar(120), payload.ten_goi)
            .input('mo_ta_ngan', db_1.sql.NVarChar(300), payload.mo_ta_ngan)
            .input('gia_thang', db_1.sql.Decimal(12, 0), payload.gia_thang)
            .input('so_san_toi_da', db_1.sql.Int, payload.so_san_toi_da)
            .input('co_dashboard_chu_san', db_1.sql.Bit, payload.co_dashboard_chu_san)
            .input('co_bao_cao_doanh_thu', db_1.sql.Bit, payload.co_bao_cao_doanh_thu)
            .input('co_man_hinh_quay_pos', db_1.sql.Bit, payload.co_man_hinh_quay_pos)
            .input('co_voucher', db_1.sql.Bit, payload.co_voucher)
            .input('danh_sach_tinh_nang', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(payload.danh_sach_tinh_nang))
            .input('noi_bat', db_1.sql.Bit, payload.noi_bat)
            .input('thu_tu', db_1.sql.Int, payload.thu_tu)
            .input('trang_thai', db_1.sql.Bit, payload.trang_thai)
            .execute('dbo.sp_SuaGoiDichVu');
        cacheService_1.default.delPrefix('goi_dich_vu_');
        (0, realtimeService_1.emitCmsUpdate)('package');
        return res.status(200).json({ success: true, message: 'Cập nhật gói dịch vụ thành công!', data: result.recordset?.[0] || null });
    }
    catch (error) {
        const errorNumber = getGoiDichVuErrorNumber(error);
        console.error('Lỗi sp_SuaGoiDichVu:', getGoiDichVuErrorMessage(error, 'Lỗi không xác định.'));
        const statusCode = errorNumber === 50085 || errorNumber === 2601 || errorNumber === 2627 ? 409 : 500;
        return res.status(statusCode).json({
            success: false,
            message: getGoiDichVuErrorMessage(error, 'Không thể cập nhật gói dịch vụ.')
        });
    }
};
exports.capNhatGoiDichVu = capNhatGoiDichVu;
const xoaGoiDichVu = async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({ success: false, message: 'ID gói dịch vụ không hợp lệ!' });
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('dbo.sp_XoaGoiDichVu');
        cacheService_1.default.delPrefix('goi_dich_vu_');
        (0, realtimeService_1.emitCmsUpdate)('package');
        return res.status(200).json({
            success: true,
            message: 'Đã ngừng gói dịch vụ; dữ liệu gói và lịch sử liên quan được giữ lại.',
            data: result.recordset?.[0] || null
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaGoiDichVu:', getGoiDichVuErrorMessage(error, 'Lỗi không xác định.'));
        const statusCode = getGoiDichVuErrorNumber(error) === 50080 ? 404 : 500;
        return res.status(statusCode).json({
            success: false,
            message: getGoiDichVuErrorMessage(error, 'Không thể xóa gói dịch vụ.')
        });
    }
};
exports.xoaGoiDichVu = xoaGoiDichVu;
// =====================================================================
// 7. NHÓM CÂU HỎI THƯỜNG GẶP (FAQ)
// =====================================================================
const layDanhSachCauHoi = async (_req, res) => {
    try {
        const cached = cacheService_1.default.get('faq_client');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('chi_hien_thi', db_1.sql.Bit, 1)
            .execute('dbo.sp_LayDanhSachCauHoiThuongGap');
        const data = result.recordset || [];
        cacheService_1.default.set('faq_client', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachCauHoiThuongGap:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachCauHoi = layDanhSachCauHoi;
const layDanhSachCauHoiAdmin = async (_req, res) => {
    try {
        const cached = cacheService_1.default.get('faq_admin');
        if (cached) {
            return res.status(200).json({ success: true, data: cached });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('chi_hien_thi', db_1.sql.Bit, 0)
            .execute('dbo.sp_LayDanhSachCauHoiThuongGap');
        const data = result.recordset || [];
        cacheService_1.default.set('faq_admin', data, 300);
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachCauHoiThuongGap (Admin):', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layDanhSachCauHoiAdmin = layDanhSachCauHoiAdmin;
const themCauHoi = async (req, res) => {
    try {
        const { nhan, cau_hoi, cau_tra_loi, thu_tu, trang_thai, tieu_bieu } = req.body;
        if (!cau_hoi || !cau_tra_loi) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ câu hỏi và câu trả lời!' });
        }
        const isStatusActive = trang_thai == 1 || trang_thai === true || trang_thai === undefined;
        const isFeatured = tieu_bieu == 1 || tieu_bieu === true;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('nhan', db_1.sql.NVarChar(50), String(nhan || 'Chung'))
            .input('cau_hoi', db_1.sql.NVarChar(500), String(cau_hoi))
            .input('cau_tra_loi', db_1.sql.NVarChar(db_1.sql.MAX), String(cau_tra_loi))
            .input('thu_tu', db_1.sql.Int, Number(thu_tu || 1))
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .input('tieu_bieu', db_1.sql.Bit, isFeatured ? 1 : 0)
            .execute('dbo.sp_ThemCauHoiThuongGap');
        cacheService_1.default.delPrefix('faq_');
        (0, realtimeService_1.emitCmsUpdate)('faq');
        return res.status(201).json({ success: true, message: 'Thêm câu hỏi thành công!', data: result.recordset?.[0] || null });
    }
    catch (error) {
        console.error('Lỗi sp_ThemCauHoiThuongGap:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.themCauHoi = themCauHoi;
const suaCauHoi = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        const { nhan, cau_hoi, cau_tra_loi, thu_tu, trang_thai, tieu_bieu } = req.body;
        if (isNaN(id) || !cau_hoi || !cau_tra_loi) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật câu hỏi không hợp lệ!' });
        }
        const isStatusActive = trang_thai == 1 || trang_thai === true;
        const isFeatured = tieu_bieu == 1 || tieu_bieu === true;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('nhan', db_1.sql.NVarChar(50), String(nhan || 'Chung'))
            .input('cau_hoi', db_1.sql.NVarChar(500), String(cau_hoi))
            .input('cau_tra_loi', db_1.sql.NVarChar(db_1.sql.MAX), String(cau_tra_loi))
            .input('thu_tu', db_1.sql.Int, Number(thu_tu || 1))
            .input('trang_thai', db_1.sql.Bit, isStatusActive ? 1 : 0)
            .input('tieu_bieu', db_1.sql.Bit, isFeatured ? 1 : 0)
            .execute('dbo.sp_SuaCauHoiThuongGap');
        cacheService_1.default.delPrefix('faq_');
        (0, realtimeService_1.emitCmsUpdate)('faq');
        return res.status(200).json({ success: true, message: 'Cập nhật câu hỏi thành công!', data: result.recordset?.[0] || null });
    }
    catch (error) {
        console.error('Lỗi sp_SuaCauHoiThuongGap:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.suaCauHoi = suaCauHoi;
const xoaCauHoi = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            return res.status(400).json({ success: false, message: 'ID câu hỏi không hợp lệ!' });
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('dbo.sp_XoaCauHoiThuongGap');
        cacheService_1.default.delPrefix('faq_');
        (0, realtimeService_1.emitCmsUpdate)('faq');
        return res.status(200).json({ success: true, message: 'Xóa câu hỏi thành công!' });
    }
    catch (error) {
        console.error('Lỗi sp_XoaCauHoiThuongGap:', error.message);
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.xoaCauHoi = xoaCauHoi;
