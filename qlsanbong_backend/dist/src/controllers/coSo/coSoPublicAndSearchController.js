"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.capNhatToaDoCoSo = exports.timToaDoTheoDiaChi = exports.giaiMaLinkGoogleMaps = exports.dongBoDiaGioiNgay = exports.capNhatCauHinhDongBoDiaGioi = exports.layTrangThaiDongBoDiaGioi = exports.layPhuongXaTheoTinh = exports.layDuLieuBanDoTongHop = exports.layDuLieuFooter = exports.timKiemSanTheoGPS = exports.layDanhSachTinhThanh = exports.layChiTietCoSo = exports.layDanhSachCoSo = void 0;
const db_1 = require("../../config/db");
const adminBoundarySyncService_1 = require("../../services/adminBoundarySyncService");
const helpers_1 = require("./helpers");
/**
 * 1. Lấy danh sách cơ sở thể thao (hỗ trợ lọc tỉnh thành, trạng thái liên kết, môn, GPS)
 * GET /api/co-so
 */
const layDanhSachCoSo = async (req, res) => {
    try {
        const { tu_khoa, tinh_thanh, quan_huyen, ma_chu_san, da_lien_ket, loai_san_chinh, vi_do, kinh_do, ban_kinh_km, page, limit } = req.query;
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
        const request = pool.request();
        const parsedPage = page && !isNaN(Number(page)) && Number(page) >= 1 ? Math.floor(Number(page)) : null;
        const parsedLimit = limit && !isNaN(Number(limit)) && Number(limit) >= 1 ? Math.floor(Number(limit)) : null;
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            request.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa).trim());
        }
        if (tinh_thanh && String(tinh_thanh).trim() !== '' && tinh_thanh !== 'ALL') {
            request.input('tinh_thanh', db_1.sql.NVarChar(100), String(tinh_thanh).trim());
        }
        if (quan_huyen && String(quan_huyen).trim() !== '') {
            request.input('quan_huyen', db_1.sql.NVarChar(100), String(quan_huyen).trim());
        }
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        if (da_lien_ket !== undefined && da_lien_ket !== 'ALL' && da_lien_ket !== '') {
            request.input('da_lien_ket', db_1.sql.Bit, da_lien_ket === '1' || da_lien_ket === 'true' ? 1 : 0);
        }
        if (loai_san_chinh && String(loai_san_chinh).trim() !== '' && loai_san_chinh !== 'ALL') {
            request.input('loai_san_chinh', db_1.sql.NVarChar(100), String(loai_san_chinh).trim());
        }
        if (vi_do && !isNaN(Number(vi_do))) {
            request.input('vi_do_khach', db_1.sql.Decimal(10, 8), Number(vi_do));
        }
        if (kinh_do && !isNaN(Number(kinh_do))) {
            request.input('kinh_do_khach', db_1.sql.Decimal(11, 8), Number(kinh_do));
        }
        if (ban_kinh_km && !isNaN(Number(ban_kinh_km))) {
            request.input('ban_kinh_km', db_1.sql.Float, Number(ban_kinh_km));
        }
        if (parsedPage && parsedLimit) {
            request.input('page', db_1.sql.Int, parsedPage);
            request.input('limit', db_1.sql.Int, parsedLimit);
        }
        const result = await request.execute('sp_LayDanhSachCoSo');
        const rawData = result.recordset || [];
        const total = rawData.length > 0 && rawData[0].tong_ban_ghi !== undefined
            ? Number(rawData[0].tong_ban_ghi)
            : (parsedPage && parsedLimit ? 0 : rawData.length);
        const data = rawData.map(({ tong_ban_ghi: _total, ...rest }) => rest);
        const totalPages = parsedLimit ? Math.max(1, Math.ceil(total / parsedLimit)) : 1;
        return res.status(200).json({
            success: true,
            total,
            ...(parsedPage && parsedLimit ? { page: parsedPage, limit: parsedLimit, totalPages } : {}),
            data
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách cơ sở thể thao'
        });
    }
};
exports.layDanhSachCoSo = layDanhSachCoSo;
/**
 * 2. Lấy chi tiết cơ sở & danh sách sân con
 * GET /api/co-so/:id
 */
const layChiTietCoSo = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || isNaN(Number(id))) {
            return res.status(400).json({ success: false, message: 'ID cơ sở không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, Number(id));
        const result = await pool.request()
            .input('id', db_1.sql.Int, Number(id))
            .execute('sp_LayChiTietCoSo');
        const coSo = result.recordsets[0]?.[0];
        if (!coSo) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở thể thao.' });
        }
        const danhSachSan = result.recordsets[1] || [];
        return res.status(200).json({
            success: true,
            data: {
                ...coSo,
                danh_sach_san: danhSachSan
            }
        });
    }
    catch (error) {
        console.error('Lỗi layChiTietCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy chi tiết cơ sở'
        });
    }
};
exports.layChiTietCoSo = layChiTietCoSo;
/**
 * 3. Lấy danh sách 34 đơn vị hành chính cấp tỉnh + số lượng cơ sở thực tế
 * GET /api/co-so/tinh-thanh
 */
const layDanhSachTinhThanh = async (req, res) => {
    try {
        const { vung_mien } = req.query;
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
        const request = pool.request();
        if (vung_mien && String(vung_mien).trim() !== '' && vung_mien !== 'ALL') {
            request.input('vung_mien', db_1.sql.NVarChar(30), String(vung_mien).trim());
        }
        const result = await request.execute('sp_LayDanhSachTinhThanh');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachTinhThanh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách tỉnh thành'
        });
    }
};
exports.layDanhSachTinhThanh = layDanhSachTinhThanh;
/**
 * 4. Tìm kiếm sân gần nhất theo tọa độ GPS (Bản đồ)
 * GET /api/co-so/gan-nhat
 */
const timKiemSanTheoGPS = async (req, res) => {
    try {
        const { vi_do, kinh_do, ban_kinh_km } = req.query;
        if (!vi_do || !kinh_do) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tọa độ vị trí của bạn (vi_do, kinh_do).'
            });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('vi_do_khach', db_1.sql.Decimal(10, 8), Number(vi_do))
            .input('kinh_do_khach', db_1.sql.Decimal(11, 8), Number(kinh_do));
        if (ban_kinh_km && !isNaN(Number(ban_kinh_km))) {
            request.input('ban_kinh_km', db_1.sql.Float, Number(ban_kinh_km));
        }
        const result = await request.execute('sp_TimKiemSanTheoToaDoGPS');
        const data = result.recordset || [];
        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });
    }
    catch (error) {
        console.error('Lỗi timKiemSanTheoGPS:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tìm kiếm sân theo GPS'
        });
    }
};
exports.timKiemSanTheoGPS = timKiemSanTheoGPS;
/**
 * 16. Lấy dữ liệu tổng hợp cho Footer (About_Us, Loại sân, Top 10 tỉnh thành, Thống kê)
 * GET /api/co-so/footer
 */
const layDuLieuFooter = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDuLieuFooter');
        return res.status(200).json({
            success: true,
            data: {
                about: result.recordsets[0]?.[0] || null,
                loai_san: result.recordsets[1] || [],
                top_tinh_thanh: result.recordsets[2] || [],
                thong_ke: result.recordsets[3]?.[0] || { tong_co_so: 0, tong_tinh_thanh: 63, tong_doi_tac: 0 }
            }
        });
    }
    catch (error) {
        console.error('Lỗi layDuLieuFooter:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy dữ liệu footer'
        });
    }
};
exports.layDuLieuFooter = layDuLieuFooter;
/**
 * 19. Dữ liệu thống kê bản đồ theo 3 Miền (Bắc - Trung - Nam), 34 tỉnh/thành & Môn thể thao
 * GET /api/co-so/ban-do/thong-ke
 */
const layDuLieuBanDoTongHop = async (req, res) => {
    try {
        const { loai_san_chinh, da_lien_ket } = req.query;
        const pool = await db_1.poolPromise;
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
        const request = pool.request();
        if (loai_san_chinh && loai_san_chinh !== 'ALL') {
            request.input('loai_san_chinh', db_1.sql.NVarChar(100), String(loai_san_chinh).trim());
        }
        if (da_lien_ket !== undefined && da_lien_ket !== 'ALL' && da_lien_ket !== '') {
            request.input('da_lien_ket', db_1.sql.Bit, da_lien_ket === '1' || da_lien_ket === 'true' ? 1 : 0);
        }
        const result = await request.execute('sp_LayDuLieuBanDoTongHop');
        const recordsets = result.recordsets || [];
        return res.status(200).json({
            success: true,
            data: {
                vungMien: recordsets[0] || [],
                tinhThanh: recordsets[1] || [],
                monTheThao: recordsets[2] || []
            }
        });
    }
    catch (error) {
        console.error('Lỗi layDuLieuBanDoTongHop:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDuLieuBanDoTongHop = layDuLieuBanDoTongHop;
/**
 * 19b. Lấy danh sách Phường/Xã theo Tỉnh/Thành phố
 * GET /api/co-so/ban-do/phuong-xa?tinh_thanh=...
 */
const layPhuongXaTheoTinh = async (req, res) => {
    try {
        const tinhThanh = String(req.query.tinh_thanh || '').trim();
        if (!tinhThanh) {
            return res.status(200).json({ success: true, data: [] });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('tinh_thanh', db_1.sql.NVarChar(100), tinhThanh)
            .execute('dbo.sp_LayPhuongXaTheoTinh');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    }
    catch (error) {
        console.error('Lỗi layPhuongXaTheoTinh:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layPhuongXaTheoTinh = layPhuongXaTheoTinh;
const layTrangThaiDongBoDiaGioi = async (_req, res) => {
    try {
        const data = await (0, adminBoundarySyncService_1.getBoundarySyncStatus)();
        return res.status(200).json({ success: true, data });
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layTrangThaiDongBoDiaGioi = layTrangThaiDongBoDiaGioi;
const capNhatCauHinhDongBoDiaGioi = async (req, res) => {
    try {
        const { tu_dong, chu_ky_ngay } = req.body;
        const data = await (0, adminBoundarySyncService_1.updateBoundarySyncConfig)(Boolean(tu_dong), Number(chu_ky_ngay || 7));
        return res.status(200).json({ success: true, message: 'Đã cập nhật cấu hình đồng bộ định kỳ!', data });
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.capNhatCauHinhDongBoDiaGioi = capNhatCauHinhDongBoDiaGioi;
const dongBoDiaGioiNgay = async (_req, res) => {
    try {
        const data = await (0, adminBoundarySyncService_1.syncAdminBoundariesFromOpenApi)('ADMIN_MANUAL');
        return res.status(200).json({
            success: true,
            message: 'Đồng bộ địa giới 34 tỉnh/thành & phường/xã từ API mở thành công!',
            data
        });
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.dongBoDiaGioiNgay = dongBoDiaGioiNgay;
/**
 * 23. Giải mã link Google Maps (kể cả link rút gọn maps.app.goo.gl) ra Vĩ độ / Kinh độ
 * POST /api/co-so/giai-ma-link-map
 */
const giaiMaLinkGoogleMaps = async (req, res) => {
    try {
        const rawInput = String(req.body?.url || req.query?.url || '').trim();
        if (!rawInput) {
            return res.status(400).json({ success: false, message: 'Vui lòng dán link Google Maps hoặc tọa độ.' });
        }
        // Thử tách trực tiếp nếu link đã chứa tọa độ hoặc là chuỗi lat, lng
        const direct = (0, helpers_1.extractCoordsFromText)(rawInput);
        if (direct) {
            return res.status(200).json({ success: true, data: { ...direct, resolved_url: rawInput } });
        }
        let parsedUrl;
        try {
            parsedUrl = new URL(rawInput);
        }
        catch (_e) {
            return res.status(400).json({ success: false, message: 'Link không hợp lệ. Vui lòng dán đúng link Google Maps (ví dụ: https://maps.app.goo.gl/...).' });
        }
        if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            return res.status(400).json({ success: false, message: 'Giao thức URL không hợp lệ.' });
        }
        const host = parsedUrl.hostname.toLowerCase();
        const allowedHosts = ['maps.app.goo.gl', 'goo.gl', 'www.google.com', 'google.com', 'maps.google.com', 'www.google.com.vn', 'google.com.vn'];
        if (!allowedHosts.includes(host)) {
            return res.status(400).json({ success: false, message: 'Chỉ hỗ trợ giải mã đường dẫn từ Google Maps (maps.app.goo.gl hoặc google.com/maps).' });
        }
        const resp = await fetch(parsedUrl.toString(), {
            redirect: 'follow',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
            }
        });
        const resolvedUrl = resp.url || rawInput;
        let coords = (0, helpers_1.extractCoordsFromText)(resolvedUrl);
        if (!coords) {
            const html = await resp.text();
            coords = (0, helpers_1.extractCoordsFromText)(html);
        }
        if (!coords) {
            return res.status(400).json({
                success: false,
                message: 'Không tìm thấy tọa độ từ link Google Maps này. Vui lòng thử mở link rồi copy URL có chứa tọa độ @lat,lng hoặc chấm trực tiếp trên bản đồ.'
            });
        }
        return res.status(200).json({
            success: true,
            data: {
                ...coords,
                resolved_url: resolvedUrl
            }
        });
    }
    catch (error) {
        console.error('Lỗi giaiMaLinkGoogleMaps:', error.message);
        return res.status(400).json({ success: false, message: 'Không thể giải mã link Google Maps: ' + error.message });
    }
};
exports.giaiMaLinkGoogleMaps = giaiMaLinkGoogleMaps;
/**
 * 24. Tìm tọa độ GPS theo địa chỉ văn bản (Nominatim OpenStreetMap)
 * GET /api/co-so/tim-toa-do?q=...&fallback=...
 */
const timToaDoTheoDiaChi = async (req, res) => {
    try {
        const q = String(req.query?.q || '').trim();
        const fallback = String(req.query?.fallback || '').trim();
        if (!q && !fallback) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ hoặc tỉnh/thành để tìm tọa độ.' });
        }
        const queryNominatim = async (text) => {
            const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(text)}`;
            const resp = await fetch(url, {
                headers: {
                    'User-Agent': 'Sport247-FacilityLocator/1.0',
                    'Accept-Language': 'vi,en'
                }
            });
            if (!resp.ok)
                return null;
            const list = await resp.json();
            return Array.isArray(list) && list.length > 0 ? list[0] : null;
        };
        let hit = q ? await queryNominatim(q) : null;
        if (!hit && fallback && fallback !== q) {
            hit = await queryNominatim(fallback);
        }
        if (!hit) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy địa chỉ trên bản đồ. Bạn có thể dán link Google Maps hoặc bấm chọn trực tiếp trên bản đồ.'
            });
        }
        return res.status(200).json({
            success: true,
            data: {
                vi_do: Number(hit.lat),
                kinh_do: Number(hit.lon),
                display_name: hit.display_name || q
            }
        });
    }
    catch (error) {
        console.error('Lỗi timToaDoTheoDiaChi:', error.message);
        return res.status(400).json({ success: false, message: 'Lỗi khi tìm tọa độ từ địa chỉ: ' + error.message });
    }
};
exports.timToaDoTheoDiaChi = timToaDoTheoDiaChi;
/**
 * 25. Cập nhật nhanh tọa độ GPS của cơ sở (dbo.sp_CapNhatToaDoCoSo)
 * PUT /api/co-so/:id/toa-do
 */
const capNhatToaDoCoSo = async (req, res) => {
    try {
        const coSoId = Number(req.params.id);
        const vi_do = Number(req.body?.vi_do);
        const kinh_do = Number(req.body?.kinh_do);
        if (!coSoId || !Number.isFinite(vi_do) || !Number.isFinite(kinh_do)) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ ID cơ sở, Vĩ độ và Kinh độ hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, coSoId)
            .input('vi_do', db_1.sql.Decimal(10, 8), vi_do)
            .input('kinh_do', db_1.sql.Decimal(11, 8), kinh_do)
            .execute('dbo.sp_CapNhatToaDoCoSo');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: 'Đã cập nhật tọa độ cơ sở thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi capNhatToaDoCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatToaDoCoSo = capNhatToaDoCoSo;
