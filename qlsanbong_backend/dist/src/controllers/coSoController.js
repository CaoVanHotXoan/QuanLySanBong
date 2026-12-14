"use strict";
/**
 * =====================================================================
 * CONTROLLER: QUẢN LÝ CƠ SỞ THỂ THAO, ĐA CHỦ SÂN & BẢN ĐỒ TOÀN QUỐC (/api/co-so)
 * Thủ tục SQL Server:
 *  - sp_LayDanhSachCoSo (tìm kiếm, tỉnh thành, quận huyện, liên kết/tham khảo, GPS)
 *  - sp_LayChiTietCoSo (thông tin + danh sách sân con)
 *  - sp_ThemCoSo, sp_SuaCoSo, sp_XoaCoSo
 *  - sp_TimKiemSanTheoToaDoGPS
 *  - sp_LayDanhSachChuSan, sp_CapNhatTrangThaiChuSan
 *  - sp_LayDanhSachTinhThanh (34 đơn vị hành chính cấp tỉnh + số lượng cơ sở)
 *  - sp_GuiYeuCauDatHo, sp_LayDanhSachYeuCauDatHo, sp_CapNhatYeuCauDatHo (Nhóm 2 - Cách 2)
 *  - sp_GuiYeuCauChuSan, sp_LayDanhSachYeuCauChuSan, sp_DuyetYeuCauChuSan (Nhóm 2 - Cách 3)
 * =====================================================================
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.capNhatChoPhepLichCoDinh = exports.capNhatTuDongGiaHan = exports.kiemTraQRThanhToanGoi = exports.kiemTraThanhToanDangKyGoi = exports.taoQRDangKyGoi = exports.taoQRThanhToanGoi = exports.giaHanGoiBangVi = exports.capNhatToaDoCoSo = exports.timToaDoTheoDiaChi = exports.giaiMaLinkGoogleMaps = exports.kiemTraQuyenPOS = exports.capNhatGoiDichVuCoSo = exports.layDanhSachCoSoGoiDichVu = exports.dongBoDiaGioiNgay = exports.capNhatCauHinhDongBoDiaGioi = exports.layTrangThaiDongBoDiaGioi = exports.layPhuongXaTheoTinh = exports.layDuLieuBanDoTongHop = exports.layThongKeSanAdmin = exports.layKhachHangTheoChuSan = exports.layDuLieuFooter = exports.xoaYeuCauChuSan = exports.capNhatYeuCauChuSan = exports.voHieuHoaChuSan = exports.taoDoiTacChuSanAdmin = exports.taoTaiKhoanChuSanChoCoSo = exports.capNhatChuSan = exports.layCoSoCoTheGanChuSanAdmin = exports.layDanhSachCoSoAdmin = exports.layDanhSachChuSan = exports.xoaVinhVienCoSoAdmin = exports.xoaCoSo = exports.suaCoSo = exports.themCoSo = exports.duyetYeuCauChuSan = exports.layDanhSachYeuCauChuSan = exports.duyetYeuCauCoSoMoi = exports.guiYeuCauCoSoMoi = exports.guiYeuCauChuSan = exports.capNhatYeuCauDatHo = exports.layDanhSachYeuCauDatHo = exports.guiYeuCauDatHo = exports.timKiemSanTheoGPS = exports.layDanhSachTinhThanh = exports.layChiTietCoSo = exports.layDanhSachCoSo = void 0;
const db_1 = require("../config/db");
const adminBoundarySyncService_1 = require("../services/adminBoundarySyncService");
const realtimeService_1 = require("../services/realtimeService");
const payos_1 = __importDefault(require("../config/payos"));
const authService_1 = require("../services/authService");
const emailService_1 = require("../services/emailService");
const xuLyHetHanGoiHelper = async (pool, maCoSo) => {
    try {
        const reqDb = pool.request();
        if (maCoSo && !isNaN(Number(maCoSo))) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(maCoSo));
        }
        await reqDb.execute('dbo.sp_XuLyHetHanGoiCoSo');
    }
    catch {
        // Bỏ qua an toàn nếu procedure chưa có
    }
};
const createPayOSPkgLink = async (payload) => {
    const client = payos_1.default;
    if (!client)
        return null;
    if (client.paymentRequests && typeof client.paymentRequests.create === 'function') {
        return client.paymentRequests.create(payload);
    }
    if (typeof client.createPaymentLink === 'function') {
        return client.createPaymentLink(payload);
    }
    return null;
};
const getPayOSPkgLink = async (numOrderCode) => {
    const client = payos_1.default;
    if (!client)
        return null;
    if (client.paymentRequests && typeof client.paymentRequests.get === 'function') {
        return client.paymentRequests.get(numOrderCode);
    }
    if (typeof client.getPaymentLinkInformation === 'function') {
        return client.getPaymentLinkInformation(numOrderCode);
    }
    return null;
};
const parseNullableNumber = (value) => {
    if (value === undefined || value === null || value === '')
        return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : Number.NaN;
};
const parseBoolean = (value) => value === true || value === 1 || value === '1' || value === 'true';
const isValidFacilityHours = (open, close) => {
    const opening = String(open || '06:00');
    const closing = String(close || '23:00');
    const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;
    if (!validTime.test(opening) || !validTime.test(closing))
        return false;
    const toMinutes = (value) => value === '24:00'
        ? 24 * 60
        : Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
    return toMinutes(opening) < toMinutes(closing);
};
/**
 * 1. Lấy danh sách cơ sở thể thao (hỗ trợ lọc tỉnh thành, trạng thái liên kết, môn, GPS)
 * GET /api/co-so
 */
const layDanhSachCoSo = async (req, res) => {
    try {
        const { tu_khoa, tinh_thanh, quan_huyen, ma_chu_san, da_lien_ket, loai_san_chinh, vi_do, kinh_do, ban_kinh_km, page, limit } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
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
        await xuLyHetHanGoiHelper(pool, Number(id));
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
        await xuLyHetHanGoiHelper(pool, null);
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
 * 5. Nhóm 2 - Cách 2: Khách gửi yêu cầu đặt hộ (sân chưa liên kết)
 * POST /api/co-so/yeu-cau-dat-ho
 */
const guiYeuCauDatHo = async (req, res) => {
    try {
        const { ma_co_so, ten_khach_hang, so_dien_thoai, ngay_da, gio_bat_dau, thoi_luong_phut, ghi_chu } = req.body;
        if (!ma_co_so || !ten_khach_hang || !so_dien_thoai || !ngay_da || !gio_bat_dau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ Tên khách hàng, Số điện thoại, Ngày đá và Giờ bắt đầu.'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_co_so', db_1.sql.Int, Number(ma_co_so))
            .input('ten_khach_hang', db_1.sql.NVarChar(100), String(ten_khach_hang).trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), String(so_dien_thoai).trim())
            .input('ngay_da', db_1.sql.Date, ngay_da)
            .input('gio_bat_dau', db_1.sql.VarChar(5), String(gio_bat_dau).trim())
            .input('thoi_luong_phut', db_1.sql.Int, Number(thoi_luong_phut) || 60)
            .input('ghi_chu', db_1.sql.NVarChar(500), ghi_chu ? String(ghi_chu).trim() : null)
            .execute('sp_GuiYeuCauDatHo');
        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi yêu cầu đặt hộ thành công! Tổng đài Sport247 sẽ liên hệ sân xác nhận và gọi lại cho bạn.'
        });
    }
    catch (error) {
        console.error('Lỗi guiYeuCauDatHo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi gửi yêu cầu đặt hộ'
        });
    }
};
exports.guiYeuCauDatHo = guiYeuCauDatHo;
/**
 * 6. Lấy danh sách Yêu cầu đặt hộ (Admin / Tổng đài)
 * GET /api/co-so/yeu-cau-dat-ho
 */
const layDanhSachYeuCauDatHo = async (req, res) => {
    try {
        const { trang_thai } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (trang_thai && trang_thai !== 'ALL') {
            request.input('trang_thai', db_1.sql.VarChar(30), String(trang_thai));
        }
        const result = await request.execute('sp_LayDanhSachYeuCauDatHo');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachYeuCauDatHo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDanhSachYeuCauDatHo = layDanhSachYeuCauDatHo;
/**
 * 7. Cập nhật trạng thái Yêu cầu đặt hộ
 * PUT /api/co-so/yeu-cau-dat-ho/:id
 */
const capNhatYeuCauDatHo = async (req, res) => {
    try {
        const { id } = req.params;
        const { trang_thai, ghi_chu } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, Number(id))
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai)
            .input('ghi_chu', db_1.sql.NVarChar(500), ghi_chu || null)
            .execute('sp_CapNhatYeuCauDatHo');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatYeuCauDatHo = capNhatYeuCauDatHo;
/**
 * 8. Nhóm 2 - Cách 3: Gửi yêu cầu xác nhận Chủ sân ("Bạn là chủ sân này?")
 * POST /api/co-so/yeu-cau-chu-san
 */
const guiYeuCauChuSan = async (req, res) => {
    try {
        const { ma_co_so, ho_ten, so_dien_thoai, email, ghi_chu_xac_minh, ma_goi_dich_vu, ma_goi, la_dung_thu } = req.body;
        const loggedUserId = req.user?.id;
        if (!loggedUserId) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu nhận quyền Chủ sân.'
            });
        }
        if (!ma_co_so || !ho_ten || !so_dien_thoai) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ Họ tên và Số điện thoại chủ sân.'
            });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('ma_co_so', db_1.sql.Int, Number(ma_co_so))
            .input('ma_nguoi_dung', db_1.sql.Int, Number(loggedUserId))
            .input('ho_ten', db_1.sql.NVarChar(100), String(ho_ten).trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), String(so_dien_thoai).trim())
            .input('email', db_1.sql.VarChar(255), req.user?.email ? String(req.user.email).trim() : (email ? String(email).trim() : null))
            .input('ghi_chu_xac_minh', db_1.sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null);
        if (ma_goi_dich_vu && Number(ma_goi_dich_vu) > 0) {
            reqDb.input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu));
        }
        if (ma_goi && String(ma_goi).trim() !== '') {
            reqDb.input('ma_goi', db_1.sql.VarChar(30), String(ma_goi).trim());
        }
        if (la_dung_thu !== undefined && la_dung_thu !== null) {
            reqDb.input('la_dung_thu', db_1.sql.Bit, la_dung_thu ? 1 : 0);
        }
        const result = await reqDb.execute('sp_GuiYeuCauChuSan');
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi yêu cầu nhận quyền quản lý sân thành công! Đội ngũ Sport247 sẽ liên hệ xác minh trong 24h.'
        });
    }
    catch (error) {
        console.error('Lỗi guiYeuCauChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi gửi yêu cầu chủ sân'
        });
    }
};
exports.guiYeuCauChuSan = guiYeuCauChuSan;
const guiYeuCauCoSoMoi = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const { ho_ten, so_dien_thoai, ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, ma_goi_dich_vu, la_dung_thu, ghi_chu_xac_minh, loai_san_chinh } = req.body || {};
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập trước khi gửi thông tin cơ sở.' });
        }
        if (![ho_ten, so_dien_thoai, ten_co_so, dia_chi, tinh_thanh].every((value) => typeof value === 'string' && value.trim())) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tên cơ sở, địa chỉ, tỉnh/thành và thông tin liên hệ.' });
        }
        if (!Number.isInteger(Number(ma_goi_dich_vu)) || Number(ma_goi_dich_vu) <= 0) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn gói dịch vụ hợp lệ.' });
        }
        if (typeof la_dung_thu !== 'boolean') {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn mua gói hoặc dùng thử.' });
        }
        const parseCoordinate = (value, min, max) => {
            if (value === undefined || value === null || value === '')
                return null;
            const coordinate = Number(value);
            if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) {
                throw new Error('Tọa độ cơ sở không hợp lệ.');
            }
            return coordinate;
        };
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .input('ho_ten', db_1.sql.NVarChar(100), String(ho_ten).trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), String(so_dien_thoai).trim())
            .input('ten_co_so', db_1.sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', db_1.sql.NVarChar(255), String(dia_chi).trim())
            .input('quan_huyen', db_1.sql.NVarChar(100), quan_huyen ? String(quan_huyen).trim() : null)
            .input('tinh_thanh', db_1.sql.NVarChar(100), String(tinh_thanh).trim())
            .input('kinh_do', db_1.sql.Decimal(11, 8), parseCoordinate(kinh_do, -180, 180))
            .input('vi_do', db_1.sql.Decimal(10, 8), parseCoordinate(vi_do, -90, 90))
            .input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu))
            .input('la_dung_thu', db_1.sql.Bit, la_dung_thu ? 1 : 0)
            .input('ghi_chu_xac_minh', db_1.sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null)
            .input('loai_san_chinh', db_1.sql.NVarChar(100), loai_san_chinh ? String(loai_san_chinh).trim() : 'Bóng Đá')
            .execute('dbo.sp_GuiYeuCauCoSoMoi');
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi thông tin cơ sở mới. Admin sẽ xét duyệt và gửi email hướng dẫn bước tiếp theo.'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Không thể gửi thông tin cơ sở mới.' });
    }
};
exports.guiYeuCauCoSoMoi = guiYeuCauCoSoMoi;
const duyetYeuCauCoSoMoi = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { trang_thai } = req.body || {};
        if (!Number.isInteger(id) || id <= 0 || !['DA_DUYET', 'TU_CHOI'].includes(trang_thai)) {
            return res.status(400).json({ success: false, message: 'Yêu cầu hoặc trạng thái xử lý không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai)
            .execute('dbo.sp_DuyetYeuCauCoSoMoi');
        const approved = result.recordset?.[0];
        if (!approved) {
            return res.status(500).json({ success: false, message: 'Không nhận được kết quả duyệt cơ sở từ cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        if (trang_thai === 'TU_CHOI') {
            return res.status(200).json({ success: true, data: approved, message: 'Đã từ chối thông tin cơ sở mới.' });
        }
        const isTrial = Number(approved.la_dung_thu) === 1;
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        let purchaseUrl = null;
        if (!isTrial) {
            const url = new URL('/phan-mem', frontendUrl);
            url.searchParams.set('co_so_id', String(approved.ma_co_so));
            url.searchParams.set('yeu_cau_id', String(approved.id));
            url.searchParams.set('goi', String(approved.ma_goi || ''));
            purchaseUrl = url.toString();
        }
        const emailSent = await (0, emailService_1.sendNewFacilityApprovalEmail)({
            toEmail: String(approved.email || ''),
            ownerName: String(approved.ho_ten || ''),
            facilityName: String(approved.ten_co_so || ''),
            purchaseUrl,
            trialDays: isTrial ? 30 : null
        });
        if (!emailSent) {
            return res.status(502).json({
                success: false,
                facilityApproved: true,
                purchaseUrl,
                data: approved,
                message: 'Cơ sở đã được duyệt nhưng email thông báo chưa gửi được. Kiểm tra cấu hình SMTP và gửi lại đường dẫn cho khách.'
            });
        }
        return res.status(200).json({
            success: true,
            data: approved,
            purchaseUrl,
            message: isTrial
                ? 'Đã duyệt cơ sở. Yêu cầu dùng thử được chuyển sang bước Admin cấp tài khoản.'
                : 'Đã duyệt cơ sở và gửi email để khách quay lại chọn gói, thanh toán qua PayOS.'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Không thể duyệt cơ sở mới.' });
    }
};
exports.duyetYeuCauCoSoMoi = duyetYeuCauCoSoMoi;
/**
 * 9. Lấy danh sách Yêu cầu Chủ sân (Admin Dashboard)
 * GET /api/co-so/yeu-cau-chu-san
 */
const layDanhSachYeuCauChuSan = async (req, res) => {
    try {
        const { trang_thai } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (trang_thai && trang_thai !== 'ALL') {
            request.input('trang_thai', db_1.sql.VarChar(30), String(trang_thai));
        }
        const result = await request.execute('sp_LayDanhSachYeuCauChuSan');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDanhSachYeuCauChuSan = layDanhSachYeuCauChuSan;
/**
 * 10. Admin duyệt Yêu cầu Chủ sân -> Nâng cấp sân lên Đối tác Nhóm 1
 * PUT /api/co-so/yeu-cau-chu-san/:id
 */
const duyetYeuCauChuSan = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { trang_thai, ma_goi_dich_vu, so_thang, so_ngay_dung_thu, ten_dang_nhap, mat_khau } = req.body || {};
        if (!Number.isInteger(id) || id <= 0 || !['DA_DUYET', 'TU_CHOI'].includes(trang_thai)) {
            return res.status(400).json({ success: false, message: 'Yêu cầu hoặc trạng thái xử lý không hợp lệ.' });
        }
        const credentials = trang_thai === 'DA_DUYET'
            ? {
                username: typeof ten_dang_nhap === 'string' ? ten_dang_nhap.trim() : '',
                password: typeof mat_khau === 'string' ? mat_khau : ''
            }
            : null;
        if (credentials && (!/^[A-Za-z0-9._-]{4,100}$/.test(credentials.username)
            || credentials.password.length < 8
            || Buffer.byteLength(credentials.password, 'utf8') > 72)) {
            return res.status(400).json({
                success: false,
                message: 'Tên đăng nhập phải có 4-100 ký tự chữ/số hoặc . _ -, mật khẩu phải từ 8 ký tự và tối đa 72 byte.'
            });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('id', db_1.sql.Int, id)
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai);
        if (ma_goi_dich_vu && Number(ma_goi_dich_vu) > 0) {
            reqDb.input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu));
        }
        if (so_thang !== undefined && so_thang !== null && !isNaN(Number(so_thang))) {
            reqDb.input('so_thang', db_1.sql.Int, Number(so_thang));
        }
        if (so_ngay_dung_thu !== undefined && so_ngay_dung_thu !== null && !isNaN(Number(so_ngay_dung_thu)) && Number(so_ngay_dung_thu) > 0) {
            reqDb.input('so_ngay_dung_thu', db_1.sql.Int, Number(so_ngay_dung_thu));
        }
        if (credentials) {
            reqDb
                .input('ten_dang_nhap', db_1.sql.NVarChar(100), credentials.username)
                .input('mat_khau', db_1.sql.VarChar(255), await (0, authService_1.hashPassword)(credentials.password));
        }
        const result = await reqDb.execute('sp_DuyetYeuCauChuSan');
        const approvedRequest = result.recordset?.[0];
        if (!approvedRequest) {
            return res.status(500).json({ success: false, message: 'Không nhận được kết quả xử lý yêu cầu từ cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        if (trang_thai === 'DA_DUYET' && credentials && approvedRequest) {
            const emailSent = await (0, emailService_1.sendOwnerAccountCredentialsEmail)({
                toEmail: String(approvedRequest.email || ''),
                ownerName: String(approvedRequest.ho_ten || ''),
                username: credentials.username,
                temporaryPassword: credentials.password,
                packageName: String(approvedRequest.ten_goi || 'Gói dịch vụ'),
                trialDays: Number(approvedRequest.la_dung_thu) === 1 ? 30 : null
            });
            if (!emailSent) {
                return res.status(502).json({
                    success: false,
                    accountCreated: true,
                    message: 'Tài khoản đã được tạo nhưng email gửi thông tin đăng nhập thất bại. Vui lòng kiểm tra cấu hình SMTP; không duyệt lại yêu cầu này.'
                });
            }
        }
        return res.status(200).json({
            success: true,
            data: approvedRequest,
            message: trang_thai === 'DA_DUYET'
                ? 'Đã tạo tài khoản chủ sân và gửi thông tin đăng nhập qua Gmail.'
                : 'Đã từ chối yêu cầu nhận quyền chủ sân.'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.duyetYeuCauChuSan = duyetYeuCauChuSan;
/**
 * 11. Thêm cơ sở thể thao mới (Chủ sân / Admin)
 * POST /api/co-so
 */
const themCoSo = async (req, res) => {
    try {
        const { ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, so_dien_thoai, hinh_anh, gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san, loai_san_chinh, da_lien_ket } = req.body;
        if (!String(ten_co_so || '').trim() || !String(dia_chi || '').trim()) {
            return res.status(400).json({
                success: false,
                message: 'Tên cơ sở và Địa chỉ là bắt buộc.'
            });
        }
        if (!isValidFacilityHours(gio_mo_cua, gio_dong_cua)) {
            return res.status(400).json({ success: false, message: 'Giờ mở cửa phải hợp lệ và sớm hơn giờ đóng cửa.' });
        }
        const latitude = parseNullableNumber(vi_do);
        const longitude = parseNullableNumber(kinh_do);
        if ((latitude !== null && (Number.isNaN(latitude) || latitude < -90 || latitude > 90)) ||
            (longitude !== null && (Number.isNaN(longitude) || longitude < -180 || longitude > 180))) {
            return res.status(400).json({ success: false, message: 'Tọa độ vĩ độ/kinh độ không hợp lệ.' });
        }
        const ownerId = ma_chu_san === '' || ma_chu_san === null || ma_chu_san === undefined
            ? null
            : Number(ma_chu_san);
        if (ownerId !== null && (!Number.isInteger(ownerId) || ownerId <= 0)) {
            return res.status(400).json({ success: false, message: 'Mã chủ sân không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ten_co_so', db_1.sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', db_1.sql.NVarChar(255), String(dia_chi).trim())
            .input('kinh_do', db_1.sql.Decimal(11, 8), longitude)
            .input('vi_do', db_1.sql.Decimal(10, 8), latitude);
        if (quan_huyen !== undefined)
            request.input('quan_huyen', db_1.sql.NVarChar(100), String(quan_huyen || '').trim() || null);
        if (tinh_thanh !== undefined)
            request.input('tinh_thanh', db_1.sql.NVarChar(100), String(tinh_thanh || '').trim() || null);
        if (so_dien_thoai)
            request.input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai);
        if (hinh_anh)
            request.input('hinh_anh', db_1.sql.NVarChar(500), hinh_anh);
        if (gio_mo_cua)
            request.input('gio_mo_cua', db_1.sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua)
            request.input('gio_dong_cua', db_1.sql.VarChar(5), gio_dong_cua);
        if (tien_ich !== undefined)
            request.input('tien_ich', db_1.sql.NVarChar(db_1.sql.MAX), tien_ich ? (typeof tien_ich === 'string' ? tien_ich.trim() || null : JSON.stringify(tien_ich)) : null);
        if (mo_ta)
            request.input('mo_ta', db_1.sql.NVarChar(db_1.sql.MAX), mo_ta);
        if (ma_chu_san !== undefined)
            request.input('ma_chu_san', db_1.sql.Int, ownerId);
        if (loai_san_chinh !== undefined)
            request.input('loai_san_chinh', db_1.sql.NVarChar(100), String(loai_san_chinh || 'Bóng Đá').trim());
        if (da_lien_ket !== undefined)
            request.input('da_lien_ket', db_1.sql.Bit, parseBoolean(da_lien_ket));
        const result = await request.execute('sp_ThemCoSo');
        const created = result.recordset?.[0];
        (0, realtimeService_1.emitCmsUpdate)('facility');
        return res.status(201).json({
            success: true,
            data: created,
            message: 'Thêm cơ sở thể thao thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi themCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm cơ sở'
        });
    }
};
exports.themCoSo = themCoSo;
/**
 * 12. Cập nhật cơ sở thể thao
 * PUT /api/co-so/:id
 */
const suaCoSo = async (req, res) => {
    try {
        const { id } = req.params;
        const { ten_co_so, dia_chi, quan_huyen, tinh_thanh, kinh_do, vi_do, so_dien_thoai, hinh_anh, gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san, trang_thai, loai_san_chinh, da_lien_ket } = req.body;
        if (!String(ten_co_so || '').trim() || !String(dia_chi || '').trim()) {
            return res.status(400).json({ success: false, message: 'Tên cơ sở và Địa chỉ là bắt buộc.' });
        }
        if (!isValidFacilityHours(gio_mo_cua, gio_dong_cua)) {
            return res.status(400).json({ success: false, message: 'Giờ mở cửa phải hợp lệ và sớm hơn giờ đóng cửa.' });
        }
        const facilityId = Number(id);
        if (!Number.isInteger(facilityId) || facilityId <= 0) {
            return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
        }
        const latitude = parseNullableNumber(vi_do);
        const longitude = parseNullableNumber(kinh_do);
        if ((latitude !== null && (Number.isNaN(latitude) || latitude < -90 || latitude > 90)) ||
            (longitude !== null && (Number.isNaN(longitude) || longitude < -180 || longitude > 180))) {
            return res.status(400).json({ success: false, message: 'Tọa độ vĩ độ/kinh độ không hợp lệ.' });
        }
        const ownerId = ma_chu_san === '' || ma_chu_san === null || ma_chu_san === undefined
            ? null
            : Number(ma_chu_san);
        if (ownerId !== null && (!Number.isInteger(ownerId) || ownerId <= 0)) {
            return res.status(400).json({ success: false, message: 'Mã chủ sân không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('id', db_1.sql.Int, facilityId)
            .input('ten_co_so', db_1.sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', db_1.sql.NVarChar(255), String(dia_chi).trim())
            .input('kinh_do', db_1.sql.Decimal(11, 8), longitude)
            .input('vi_do', db_1.sql.Decimal(10, 8), latitude);
        if (quan_huyen !== undefined)
            request.input('quan_huyen', db_1.sql.NVarChar(100), String(quan_huyen || '').trim() || null);
        if (tinh_thanh !== undefined)
            request.input('tinh_thanh', db_1.sql.NVarChar(100), String(tinh_thanh || '').trim() || null);
        if (so_dien_thoai)
            request.input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai);
        if (hinh_anh)
            request.input('hinh_anh', db_1.sql.NVarChar(500), hinh_anh);
        if (gio_mo_cua)
            request.input('gio_mo_cua', db_1.sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua)
            request.input('gio_dong_cua', db_1.sql.VarChar(5), gio_dong_cua);
        if (tien_ich !== undefined)
            request.input('tien_ich', db_1.sql.NVarChar(db_1.sql.MAX), tien_ich ? (typeof tien_ich === 'string' ? tien_ich.trim() || null : JSON.stringify(tien_ich)) : null);
        if (mo_ta)
            request.input('mo_ta', db_1.sql.NVarChar(db_1.sql.MAX), mo_ta);
        if (ma_chu_san !== undefined)
            request.input('ma_chu_san', db_1.sql.Int, ownerId);
        if (loai_san_chinh !== undefined)
            request.input('loai_san_chinh', db_1.sql.NVarChar(100), String(loai_san_chinh || 'Bóng Đá').trim());
        if (da_lien_ket !== undefined)
            request.input('da_lien_ket', db_1.sql.Bit, parseBoolean(da_lien_ket));
        if (trang_thai !== undefined)
            request.input('trang_thai', db_1.sql.Bit, parseBoolean(trang_thai));
        const result = await request.execute('sp_SuaCoSo');
        (0, realtimeService_1.emitCmsUpdate)('facility');
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Cập nhật cơ sở thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi suaCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật cơ sở'
        });
    }
};
exports.suaCoSo = suaCoSo;
/**
 * 13. Xóa / Tạm ngừng cơ sở thể thao
 * DELETE /api/co-so/:id
 */
const xoaCoSo = async (req, res) => {
    try {
        const { id } = req.params;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, Number(id))
            .execute('sp_XoaCoSo');
        (0, realtimeService_1.emitCmsUpdate)('facility');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        console.error('Lỗi xoaCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa cơ sở'
        });
    }
};
exports.xoaCoSo = xoaCoSo;
const xoaVinhVienCoSoAdmin = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('dbo.sp_XoaVinhVienCoSoAdmin');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        console.error('Lỗi xoaVinhVienCoSoAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể xóa vĩnh viễn cơ sở.'
        });
    }
};
exports.xoaVinhVienCoSoAdmin = xoaVinhVienCoSoAdmin;
/**
 * 14. Lấy danh sách Chủ Sân cho Dashboard Admin
 * GET /api/co-so/admin/chu-san
 */
const layDanhSachChuSan = async (req, res) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (tu_khoa)
            request.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa));
        const result = await request.execute('sp_LayDanhSachChuSan');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách chủ sân'
        });
    }
};
exports.layDanhSachChuSan = layDanhSachChuSan;
const layDanhSachCoSoAdmin = async (_req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('dbo.sp_LayDanhSachCoSoAdmin');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    }
    catch (error) {
        console.error('Lỗi layDanhSachCoSoAdmin:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Không thể lấy danh sách cơ sở quản trị.'
        });
    }
};
exports.layDanhSachCoSoAdmin = layDanhSachCoSoAdmin;
const layCoSoCoTheGanChuSanAdmin = async (_req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('dbo.sp_LayCoSoCoTheGanChuSanAdmin');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    }
    catch (error) {
        console.error('Lỗi layCoSoCoTheGanChuSanAdmin:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Không thể tải danh sách cơ sở có thể liên kết.'
        });
    }
};
exports.layCoSoCoTheGanChuSanAdmin = layCoSoCoTheGanChuSanAdmin;
/**
 * 15. Cập nhật thông tin / trạng thái tài khoản Chủ Sân (Admin)
 * PUT /api/co-so/admin/chu-san/:id
 */
const capNhatChuSan = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { ho_ten, so_dien_thoai, dia_chi, ma_vai_tro } = req.body || {};
        const tenDangNhap = typeof req.body?.ten_dang_nhap === 'string' ? req.body.ten_dang_nhap.trim() : null;
        const matKhau = typeof req.body?.mat_khau === 'string' ? req.body.mat_khau : '';
        const email = typeof req.body?.email === 'string' && req.body.email.trim()
            ? req.body.email.trim().toLowerCase()
            : null;
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Tài khoản chủ sân không hợp lệ.' });
        }
        if (tenDangNhap !== null && !/^[A-Za-z0-9._-]{4,100}$/.test(tenDangNhap)) {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập phải có 4-100 ký tự chữ/số hoặc . _ -.' });
        }
        if (email !== null && (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
            return res.status(400).json({ success: false, message: 'Địa chỉ Gmail/Email không hợp lệ.' });
        }
        if (matKhau && (matKhau.length < 8 || Buffer.byteLength(matKhau, 'utf8') > 72)) {
            return res.status(400).json({ success: false, message: 'Mật khẩu mới phải từ 8 ký tự và tối đa 72 byte.' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ho_ten', db_1.sql.NVarChar(100), ho_ten || null)
            .input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai || null)
            .input('dia_chi', db_1.sql.NVarChar(255), dia_chi || null)
            .input('email', db_1.sql.VarChar(255), email)
            .input('ma_vai_tro', db_1.sql.Int, ma_vai_tro ? Number(ma_vai_tro) : null)
            .input('ten_dang_nhap', db_1.sql.NVarChar(100), tenDangNhap)
            .input('mat_khau', db_1.sql.VarChar(255), matKhau ? await (0, authService_1.hashPassword)(matKhau) : null);
        const result = await request.execute('sp_CapNhatTrangThaiChuSan');
        const updatedOwner = result.recordset?.[0];
        let message = updatedOwner?.message || 'Đã cập nhật thông tin tài khoản Chủ sân.';
        if (matKhau && updatedOwner?.email) {
            const emailSent = await (0, emailService_1.sendOwnerAccountCredentialsEmail)({
                toEmail: String(updatedOwner.email),
                ownerName: String(updatedOwner.ho_ten || ''),
                username: String(updatedOwner.ten_dang_nhap || ''),
                temporaryPassword: matKhau,
                packageName: 'Gói dịch vụ Chủ sân',
                trialDays: null
            });
            if (!emailSent) {
                return res.status(502).json({
                    success: false,
                    accountUpdated: true,
                    message: 'Tài khoản đã cập nhật mật khẩu nhưng email gửi thông tin mới thất bại. Mật khẩu mới vẫn đang có hiệu lực.'
                });
            }
            message = 'Đã cập nhật tài khoản và gửi thông tin đăng nhập mới qua Gmail.';
        }
        else if (matKhau) {
            message = 'Đã cập nhật tài khoản nhưng không tìm thấy Gmail để gửi mật khẩu mới.';
        }
        return res.status(200).json({
            success: true,
            data: updatedOwner,
            message
        });
    }
    catch (error) {
        console.error('Lỗi capNhatChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật chủ sân'
        });
    }
};
exports.capNhatChuSan = capNhatChuSan;
const taoTaiKhoanChuSanChoCoSo = async (req, res) => {
    try {
        const coSoId = Number(req.params.id);
        const hoTen = typeof req.body?.ho_ten === 'string' ? req.body.ho_ten.trim() : '';
        const username = typeof req.body?.ten_dang_nhap === 'string' ? req.body.ten_dang_nhap.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const phone = typeof req.body?.so_dien_thoai === 'string' ? req.body.so_dien_thoai.trim() : '';
        const address = typeof req.body?.dia_chi === 'string' ? req.body.dia_chi.trim() : '';
        const password = typeof req.body?.mat_khau === 'string' ? req.body.mat_khau : '';
        const packageId = req.body?.ma_goi_dich_vu === undefined || req.body?.ma_goi_dich_vu === null || req.body?.ma_goi_dich_vu === ''
            ? null
            : Number(req.body.ma_goi_dich_vu);
        const packageMonths = req.body?.so_thang === undefined || req.body?.so_thang === null || req.body?.so_thang === ''
            ? 1
            : Number(req.body.so_thang);
        if (!Number.isInteger(coSoId) || coSoId <= 0) {
            return res.status(400).json({ success: false, message: 'Cơ sở không hợp lệ.' });
        }
        if (!hoTen || hoTen.length > 100) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên chủ sân (tối đa 100 ký tự).' });
        }
        if (!/^[A-Za-z0-9._-]{4,100}$/.test(username)) {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập phải có 4-100 ký tự chữ/số hoặc . _ -.' });
        }
        if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ Gmail/Email hợp lệ.' });
        }
        if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte.' });
        }
        if (phone.length > 20 || address.length > 255) {
            return res.status(400).json({ success: false, message: 'Số điện thoại hoặc địa chỉ vượt quá độ dài cho phép.' });
        }
        if (packageId !== null && (!Number.isInteger(packageId) || packageId <= 0 || !Number.isInteger(packageMonths) || packageMonths < 1 || packageMonths > 120)) {
            return res.status(400).json({ success: false, message: 'Gói dịch vụ hoặc thời hạn gói không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ho_ten', db_1.sql.NVarChar(100), hoTen)
            .input('ten_dang_nhap', db_1.sql.NVarChar(100), username)
            .input('email', db_1.sql.VarChar(255), email)
            .input('so_dien_thoai', db_1.sql.VarChar(20), phone || null)
            .input('dia_chi', db_1.sql.NVarChar(255), address || null)
            .input('mat_khau', db_1.sql.VarChar(255), await (0, authService_1.hashPassword)(password));
        if (packageId !== null) {
            request.input('ma_goi_dich_vu', db_1.sql.Int, packageId)
                .input('so_thang', db_1.sql.Int, packageMonths);
        }
        const result = await request.execute('dbo.sp_TaoTaiKhoanChuSanChoCoSo');
        const recordsets = result.recordsets || [];
        const owner = recordsets[recordsets.length - 1]?.[0] || result.recordset?.[0];
        if (!owner) {
            return res.status(500).json({ success: false, message: 'Không nhận được kết quả tạo tài khoản từ cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated');
            io.emit('owner_claim_updated');
        }
        const emailSent = await (0, emailService_1.sendOwnerAccountCredentialsEmail)({
            toEmail: email,
            ownerName: hoTen,
            username,
            temporaryPassword: password,
            packageName: String(owner.ten_goi || 'Chưa gán gói dịch vụ'),
            trialDays: null
        });
        if (!emailSent) {
            return res.status(502).json({
                success: false,
                accountCreated: true,
                message: 'Tài khoản đã được tạo và gắn với cơ sở nhưng không gửi được Gmail. Hãy kiểm tra cấu hình email; không tạo lại tài khoản.'
            });
        }
        return res.status(201).json({
            success: true,
            data: owner,
            message: packageId
                ? `Đã cấp tài khoản Chủ sân, gắn với cơ sở và gán ${owner.ten_goi} trong ${packageMonths} tháng.`
                : 'Đã cấp tài khoản Chủ sân, gắn với cơ sở và gửi thông tin đăng nhập qua Gmail.'
        });
    }
    catch (error) {
        console.error('Lỗi taoTaiKhoanChuSanChoCoSo:', error.message);
        return res.status(Number(error?.number) >= 50000 || error?.number === 2601 || error?.number === 2627 ? 400 : 500).json({
            success: false,
            message: error.message || 'Không thể cấp tài khoản Chủ sân cho cơ sở.'
        });
    }
};
exports.taoTaiKhoanChuSanChoCoSo = taoTaiKhoanChuSanChoCoSo;
const taoDoiTacChuSanAdmin = async (req, res) => {
    try {
        const facilityName = typeof req.body?.ten_co_so === 'string' ? req.body.ten_co_so.trim() : '';
        const facilityAddress = typeof req.body?.dia_chi_co_so === 'string' ? req.body.dia_chi_co_so.trim() : '';
        const province = typeof req.body?.tinh_thanh === 'string' ? req.body.tinh_thanh.trim() : '';
        const ownerName = typeof req.body?.ho_ten === 'string' ? req.body.ho_ten.trim() : '';
        const username = typeof req.body?.ten_dang_nhap === 'string' ? req.body.ten_dang_nhap.trim() : '';
        const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
        const phone = typeof req.body?.so_dien_thoai === 'string' ? req.body.so_dien_thoai.trim() : '';
        const address = typeof req.body?.dia_chi === 'string' ? req.body.dia_chi.trim() : '';
        const password = typeof req.body?.mat_khau === 'string' ? req.body.mat_khau : '';
        const packageId = req.body?.ma_goi_dich_vu === undefined || req.body?.ma_goi_dich_vu === null || req.body?.ma_goi_dich_vu === ''
            ? null
            : Number(req.body.ma_goi_dich_vu);
        const packageMonths = req.body?.so_thang === undefined || req.body?.so_thang === null || req.body?.so_thang === ''
            ? 1
            : Number(req.body.so_thang);
        if (!facilityName || facilityName.length > 150) {
            return res.status(400).json({ success: false, message: 'Tên cơ sở là bắt buộc và tối đa 150 ký tự.' });
        }
        if (!facilityAddress || facilityAddress.length > 255 || !province || province.length > 100) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ cơ sở và tỉnh/thành hợp lệ.' });
        }
        if (!ownerName || ownerName.length > 100) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên chủ sân (tối đa 100 ký tự).' });
        }
        if (!/^[A-Za-z0-9._-]{4,100}$/.test(username)) {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập phải có 4-100 ký tự chữ/số hoặc . _ -.' });
        }
        if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ Gmail/Email hợp lệ.' });
        }
        if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 8 ký tự và tối đa 72 byte.' });
        }
        if (phone.length > 20 || address.length > 255) {
            return res.status(400).json({ success: false, message: 'Số điện thoại hoặc địa chỉ vượt quá độ dài cho phép.' });
        }
        if (packageId !== null && (!Number.isInteger(packageId) || packageId <= 0 || !Number.isInteger(packageMonths) || packageMonths < 1 || packageMonths > 120)) {
            return res.status(400).json({ success: false, message: 'Gói dịch vụ hoặc thời hạn gói không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ten_co_so', db_1.sql.NVarChar(150), facilityName)
            .input('dia_chi_co_so', db_1.sql.NVarChar(255), facilityAddress)
            .input('tinh_thanh', db_1.sql.NVarChar(100), province)
            .input('ho_ten', db_1.sql.NVarChar(100), ownerName)
            .input('ten_dang_nhap', db_1.sql.NVarChar(100), username)
            .input('email', db_1.sql.VarChar(255), email)
            .input('so_dien_thoai', db_1.sql.VarChar(20), phone || null)
            .input('dia_chi', db_1.sql.NVarChar(255), address || null)
            .input('mat_khau', db_1.sql.VarChar(255), await (0, authService_1.hashPassword)(password));
        if (packageId !== null) {
            request.input('ma_goi_dich_vu', db_1.sql.Int, packageId)
                .input('so_thang', db_1.sql.Int, packageMonths);
        }
        const result = await request.execute('dbo.sp_TaoDoiTacChuSanAdmin');
        const recordsets = result.recordsets || [];
        const partner = recordsets[recordsets.length - 1]?.[0] || result.recordset?.[0];
        if (!partner) {
            return res.status(500).json({ success: false, message: 'Không nhận được kết quả tạo đối tác từ cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('data_updated');
            io.emit('owner_claim_updated');
        }
        const emailSent = await (0, emailService_1.sendOwnerAccountCredentialsEmail)({
            toEmail: email,
            ownerName,
            username,
            temporaryPassword: password,
            packageName: String(partner.ten_goi || 'Chưa gán gói dịch vụ'),
            trialDays: null
        });
        if (!emailSent) {
            return res.status(502).json({
                success: false,
                accountCreated: true,
                message: 'Cơ sở và tài khoản đã được tạo nhưng gửi email thất bại. Hãy kiểm tra cấu hình email; không tạo lại đối tác.'
            });
        }
        return res.status(201).json({
            success: true,
            data: partner,
            message: packageId
                ? `Đã tạo cơ sở, tài khoản Chủ sân và gán ${partner.ten_goi} trong ${packageMonths} tháng.`
                : 'Đã tạo cơ sở và tài khoản Chủ sân, thông tin đăng nhập đã được gửi qua email.'
        });
    }
    catch (error) {
        console.error('Lỗi taoDoiTacChuSanAdmin:', error.message);
        return res.status(Number(error?.number) >= 50000 || error?.number === 2601 || error?.number === 2627 ? 400 : 500).json({
            success: false,
            message: error.message || 'Không thể tạo đối tác và tài khoản Chủ sân.'
        });
    }
};
exports.taoDoiTacChuSanAdmin = taoDoiTacChuSanAdmin;
const voHieuHoaChuSan = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Tài khoản chủ sân không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('sp_VoHieuHoaTaiKhoanChuSan_Admin');
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0],
            message: result.recordset?.[0]?.message
        });
    }
    catch (error) {
        console.error('Lỗi voHieuHoaChuSan:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể vô hiệu hóa tài khoản chủ sân.' });
    }
};
exports.voHieuHoaChuSan = voHieuHoaChuSan;
const capNhatYeuCauChuSan = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { ten_co_so, dia_chi, ho_ten, so_dien_thoai, email, ghi_chu_xac_minh, ma_goi_dich_vu, la_dung_thu } = req.body || {};
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Yêu cầu chủ sân không hợp lệ.' });
        }
        if (![ten_co_so, dia_chi, ho_ten, so_dien_thoai, email].every((value) => typeof value === 'string' && value.trim())) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tên cơ sở, địa chỉ, họ tên, số điện thoại và email.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
            return res.status(400).json({ success: false, message: 'Email nhận thông tin tài khoản không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ten_co_so', db_1.sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', db_1.sql.NVarChar(255), String(dia_chi).trim())
            .input('ho_ten', db_1.sql.NVarChar(100), String(ho_ten).trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), String(so_dien_thoai).trim())
            .input('email', db_1.sql.VarChar(255), String(email).trim())
            .input('ghi_chu_xac_minh', db_1.sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null)
            .input('ma_goi_dich_vu', db_1.sql.Int, ma_goi_dich_vu ? Number(ma_goi_dich_vu) : null)
            .input('la_dung_thu', db_1.sql.Bit, la_dung_thu ? 1 : 0)
            .execute('sp_CapNhatYeuCauChuSan_Admin');
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        return res.status(200).json({ success: true, data: result.recordset?.[0] });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Không thể cập nhật yêu cầu chủ sân.' });
    }
};
exports.capNhatYeuCauChuSan = capNhatYeuCauChuSan;
const xoaYeuCauChuSan = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Yêu cầu chủ sân không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('sp_XoaYeuCauChuSan_Admin');
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        return res.status(200).json({ success: true, data: result.recordset?.[0] });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Không thể xóa yêu cầu chủ sân.' });
    }
};
exports.xoaYeuCauChuSan = xoaYeuCauChuSan;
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
 * 17. Lấy danh sách Khách Hàng đặt sân của Chủ Sân (sp_LayKhachHangTheoChuSan)
 * GET /api/co-so/chu-san/khach-hang
 */
const layKhachHangTheoChuSan = async (req, res) => {
    try {
        const { ma_chu_san, ma_co_so, tu_khoa } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            request.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa).trim());
        }
        const result = await request.execute('sp_LayKhachHangTheoChuSan');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layKhachHangTheoChuSan:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layKhachHangTheoChuSan = layKhachHangTheoChuSan;
/**
 * 18. Lấy thống kê tổng quan sàn cho Admin Dashboard (sp_LayThongKeSanAdmin)
 * GET /api/co-so/admin/thong-ke
 */
const layThongKeSanAdmin = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayThongKeSanAdmin');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || {}
        });
    }
    catch (error) {
        console.error('Lỗi layThongKeSanAdmin:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layThongKeSanAdmin = layThongKeSanAdmin;
/**
 * 19. Dữ liệu thống kê bản đồ theo 3 Miền (Bắc - Trung - Nam), 34 tỉnh/thành & Môn thể thao
 * GET /api/co-so/ban-do/thong-ke
 */
const layDuLieuBanDoTongHop = async (req, res) => {
    try {
        const { loai_san_chinh, da_lien_ket } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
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
 * 20. Lấy danh sách Cơ sở Đối tác kèm Gói phần mềm & Lịch sử cấp gói (Admin)
 * GET /api/co-so/admin/goi-dich-vu
 */
const layDanhSachCoSoGoiDichVu = async (req, res) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const reqDb = pool.request();
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            reqDb.input('tu_khoa', db_1.sql.NVarChar(100), String(tu_khoa).trim());
        }
        const result = await reqDb.execute('dbo.sp_LayDanhSachCoSoGoiDichVu');
        const recordsets = result.recordsets || [];
        return res.status(200).json({
            success: true,
            data: {
                facilities: recordsets[0] || [],
                history: recordsets[1] || []
            }
        });
    }
    catch (error) {
        console.error('Lỗi layDanhSachCoSoGoiDichVu:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDanhSachCoSoGoiDichVu = layDanhSachCoSoGoiDichVu;
/**
 * 21. Cấp / Đổi / Gia hạn Gói phần mềm cho 1 Cơ sở (Admin)
 * PUT /api/co-so/:id/goi-dich-vu
 */
const capNhatGoiDichVuCoSo = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang, gia_thuc_thu, ghi_chu } = req.body;
        if (isNaN(coSoId) || !ma_goi_dich_vu) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở và gói dịch vụ hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu))
            .input('so_thang', db_1.sql.Int, so_thang !== undefined && so_thang !== null ? Number(so_thang) : 1);
        if (gia_thuc_thu !== undefined && gia_thuc_thu !== null && gia_thuc_thu !== '') {
            reqDb.input('gia_thuc_thu', db_1.sql.Decimal(12, 0), Number(gia_thuc_thu));
        }
        if (ghi_chu && String(ghi_chu).trim() !== '') {
            reqDb.input('ghi_chu', db_1.sql.NVarChar(300), String(ghi_chu).trim());
        }
        const result = await reqDb.execute('dbo.sp_CapNhatGoiDichVuCoSo');
        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật gói dịch vụ cho cơ sở thành công!',
            data: result.recordset?.[0] || null
        });
    }
    catch (error) {
        console.error('Lỗi capNhatGoiDichVuCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatGoiDichVuCoSo = capNhatGoiDichVuCoSo;
/**
 * 22. Kiểm tra quyền truy cập Màn hình quầy POS theo gói dịch vụ của Cơ sở
 * GET /api/co-so/kiem-tra-pos
 */
const kiemTraQuyenPOS = async (req, res) => {
    try {
        const maNguoiDung = req.query.ma_nguoi_dung ? Number(req.query.ma_nguoi_dung) : (req.user?.id ? Number(req.user.id) : null);
        const maCoSo = req.query.ma_co_so && req.query.ma_co_so !== 'ALL' ? Number(req.query.ma_co_so) : null;
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, maCoSo && !isNaN(maCoSo) ? maCoSo : null);
        const reqDb = pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, maNguoiDung && !isNaN(maNguoiDung) ? maNguoiDung : null)
            .input('ma_co_so', db_1.sql.Int, maCoSo && !isNaN(maCoSo) ? maCoSo : null);
        const result = await reqDb.execute('dbo.sp_KiemTraQuyenPOS');
        const row = result.recordset?.[0] || { duoc_truy_cap: false, duoc_dung_voucher: false, ten_goi: null, ly_do: 'Không có quyền truy cập POS.' };
        return res.status(200).json({
            success: true,
            data: {
                duoc_truy_cap: Boolean(row.duoc_truy_cap),
                duoc_dung_voucher: row.duoc_dung_voucher === undefined ? Boolean(row.duoc_truy_cap) : Boolean(row.duoc_dung_voucher),
                ten_goi: row.ten_goi || null,
                ly_do: row.ly_do || ''
            }
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraQuyenPOS:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.kiemTraQuyenPOS = kiemTraQuyenPOS;
const extractCoordsFromText = (raw) => {
    if (!raw)
        return null;
    // 1. Google Maps exact pin (!3dLAT!4dLNG)
    const d3d4 = raw.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    // 2. Viewport / center (@LAT,LNG)
    const atMatch = raw.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    // 3. Query string (q=LAT,LNG / ll=LAT,LNG / center=LAT,LNG)
    const qMatch = raw.match(/[?&](?:q|query|ll|center)=(-?\d{1,2}\.\d+)(?:,|%2C|\s+)(-?\d{1,3}\.\d+)/i);
    // 4. Plain "LAT, LNG" string
    const plainMatch = raw.trim().match(/^(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)$/);
    const m = d3d4 || atMatch || qMatch || plainMatch;
    if (!m)
        return null;
    const vi_do = Number(m[1]);
    const kinh_do = Number(m[2]);
    if (!Number.isFinite(vi_do) || !Number.isFinite(kinh_do) || vi_do < -90 || vi_do > 90 || kinh_do < -180 || kinh_do > 180) {
        return null;
    }
    let place_name;
    const placeMatch = raw.match(/\/maps\/place\/([^/@?]+)/);
    if (placeMatch?.[1]) {
        try {
            place_name = decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ');
        }
        catch (_e) { }
    }
    return { vi_do, kinh_do, place_name };
};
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
        const direct = extractCoordsFromText(rawInput);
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
        let coords = extractCoordsFromText(resolvedUrl);
        if (!coords) {
            const html = await resp.text();
            coords = extractCoordsFromText(html);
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
/**
 * 25. Cách 3: Gia hạn / Nâng cấp gói bằng Số dư Ví Thu Hộ của Chủ Sân
 * POST /api/co-so/:id/goi-dich-vu/gia-han-vi
 */
const giaHanGoiBangVi = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang } = req.body || {};
        if (isNaN(coSoId)) {
            return res.status(400).json({ success: false, message: 'ID cơ sở không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        await xuLyHetHanGoiHelper(pool, coSoId);
        const reqDb = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('so_thang', db_1.sql.Int, so_thang !== undefined && so_thang !== null ? Math.max(1, Number(so_thang)) : 1);
        if (ma_goi_dich_vu !== undefined && ma_goi_dich_vu !== null && ma_goi_dich_vu !== '') {
            reqDb.input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu));
        }
        if (req.user?.id) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(req.user.id));
        }
        const result = await reqDb.execute('dbo.sp_GiaHanGoiBangViThuHo');
        const row = result.recordset?.[0] || null;
        const io = req.app.get('io');
        if (io)
            io.emit('payout_updated');
        return res.status(200).json({
            success: true,
            message: `Thanh toán ${row?.ten_goi || 'gói phần mềm'} (${row?.so_thang || 1} tháng) bằng Số dư Thu Hộ thành công!`,
            data: row
        });
    }
    catch (error) {
        console.error('Lỗi giaHanGoiBangVi:', error.message);
        const insufficient = String(error.message || '').includes('không đủ');
        return res.status(400).json({
            success: false,
            insufficientBalance: insufficient,
            message: error.message || 'Không thể thanh toán gói bằng số dư thu hộ.'
        });
    }
};
exports.giaHanGoiBangVi = giaHanGoiBangVi;
/**
 * 26. Cách 1: Tạo mã QR PayOS để Chủ sân thanh toán / gia hạn / nâng cấp gói
 * POST /api/co-so/:id/goi-dich-vu/tao-qr
 */
const taoQRThanhToanGoi = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang, returnUrl: clientReturnUrl, cancelUrl: clientCancelUrl } = req.body || {};
        if (isNaN(coSoId) || !ma_goi_dich_vu) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở và gói dịch vụ hợp lệ.' });
        }
        const months = so_thang !== undefined && so_thang !== null ? Math.max(1, Number(so_thang)) : 1;
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(1000 + Math.random() * 9000)}`);
        const pool = await db_1.poolPromise;
        const reqDb = pool.request()
            .input('order_code', db_1.sql.BigInt, orderCode)
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('ma_goi_dich_vu', db_1.sql.Int, Number(ma_goi_dich_vu))
            .input('so_thang', db_1.sql.Int, months);
        if (req.user?.id) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(req.user.id));
        }
        const dbRes = await reqDb.execute('dbo.sp_TaoDonThanhToanGoiPayOS');
        const orderRow = dbRes.recordset?.[0];
        if (!orderRow) {
            return res.status(400).json({ success: false, message: 'Không thể khởi tạo đơn thanh toán gói.' });
        }
        const amount = Math.round(Number(orderRow.so_tien || 0));
        const origin = req.headers.origin || process.env.FRONTEND_URL || 'http://localhost:3000';
        const returnUrl = clientReturnUrl || `${origin}/chusan-dashboard?pkg_paid=${orderCode}`;
        const cancelUrl = clientCancelUrl || `${origin}/chusan-dashboard?pkg_cancel=${orderCode}`;
        const description = `GOI CS${coSoId} G${ma_goi_dich_vu} ${months}T`.slice(0, 25);
        const paymentResult = await createPayOSPkgLink({
            orderCode,
            amount,
            description,
            cancelUrl,
            returnUrl,
            items: [
                {
                    name: `${orderRow.ten_goi || 'Goi phan mem'} (${months} thang)`.slice(0, 50),
                    quantity: 1,
                    price: amount
                }
            ]
        });
        return res.status(200).json({
            success: true,
            message: 'Tạo mã QR PayOS thanh toán gói thành công!',
            data: {
                orderCode,
                ma_co_so: coSoId,
                ten_co_so: orderRow.ten_co_so,
                ma_goi_dich_vu: Number(ma_goi_dich_vu),
                ten_goi: orderRow.ten_goi,
                so_thang: months,
                amount: paymentResult?.amount || amount,
                description: paymentResult?.description || description,
                accountNumber: paymentResult?.accountNumber || 'VQRQAMKSW8778',
                accountName: paymentResult?.accountName || 'CAO VAN HOT XOAN',
                bin: paymentResult?.bin || '970422',
                bankName: 'MB Bank (Sport247)',
                checkoutUrl: paymentResult?.checkoutUrl || null,
                qrCode: paymentResult?.qrCode || null,
                paymentLinkId: paymentResult?.paymentLinkId || paymentResult?.id || null,
                status: paymentResult?.status || 'PENDING'
            }
        });
    }
    catch (error) {
        console.error('Lỗi taoQRThanhToanGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo mã QR thanh toán gói.' });
    }
};
exports.taoQRThanhToanGoi = taoQRThanhToanGoi;
const taoQRDangKyGoi = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const { ma_co_so, ma_yeu_cau_chu_san, ma_goi_dich_vu, so_thang, ho_ten, so_dien_thoai, ghi_chu_xac_minh } = req.body || {};
        const facilityId = Number(ma_co_so);
        const packageId = Number(ma_goi_dich_vu);
        const claimId = ma_yeu_cau_chu_san === undefined || ma_yeu_cau_chu_san === null || ma_yeu_cau_chu_san === ''
            ? null
            : Number(ma_yeu_cau_chu_san);
        const months = Number(so_thang || 1);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập trước khi mua gói.' });
        }
        if (!Number.isInteger(facilityId) || facilityId <= 0
            || !Number.isInteger(packageId) || packageId <= 0
            || !Number.isInteger(months) || months < 1 || months > 12
            || (claimId !== null && (!Number.isInteger(claimId) || claimId <= 0))) {
            return res.status(400).json({ success: false, message: 'Cơ sở, gói dịch vụ hoặc thời hạn đăng ký không hợp lệ.' });
        }
        if (typeof ho_ten !== 'string' || !ho_ten.trim()
            || typeof so_dien_thoai !== 'string' || !so_dien_thoai.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập họ tên và số điện thoại liên hệ.' });
        }
        const orderCode = Number(`${Date.now().toString().slice(-7)}${Math.floor(1000 + Math.random() * 9000)}`);
        const pool = await db_1.poolPromise;
        const createOrder = async (requestedOrderCode) => pool.request()
            .input('order_code', db_1.sql.BigInt, requestedOrderCode)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .input('ma_co_so', db_1.sql.Int, facilityId)
            .input('ma_yeu_cau_chu_san', db_1.sql.Int, claimId)
            .input('ma_goi_dich_vu', db_1.sql.Int, packageId)
            .input('so_thang', db_1.sql.Int, months)
            .input('ho_ten', db_1.sql.NVarChar(100), ho_ten.trim())
            .input('so_dien_thoai', db_1.sql.VarChar(20), so_dien_thoai.trim())
            .input('ghi_chu_xac_minh', db_1.sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null)
            .execute('dbo.sp_TaoDonDangKyGoiPayOS');
        let order = (await createOrder(orderCode)).recordset?.[0];
        if (!order) {
            return res.status(500).json({ success: false, message: 'Không thể khởi tạo đơn đăng ký trong cơ sở dữ liệu.' });
        }
        const io = req.app.get('io');
        if (io)
            io.emit('owner_claim_updated');
        let actualOrderCode = Number(order.order_code || orderCode);
        let paymentResult = actualOrderCode === orderCode ? null : await getPayOSPkgLink(actualOrderCode);
        const externalStatus = String(paymentResult?.status || '').toUpperCase();
        if (['CANCELLED', 'CANCELED', 'EXPIRED'].includes(externalStatus)) {
            await pool.request()
                .input('order_code', db_1.sql.BigInt, actualOrderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .execute('dbo.sp_HuyDonDangKyGoiPayOS');
            order = (await createOrder(orderCode)).recordset?.[0];
            actualOrderCode = Number(order?.order_code || orderCode);
            paymentResult = null;
        }
        const amount = Math.round(Number(order.so_tien));
        const origin = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/+$/, '');
        const description = `DANG KY CS${facilityId} G${order.ma_goi_dich_vu} ${order.so_thang}T`.slice(0, 25);
        const alreadyPaid = String(paymentResult?.status || '').toUpperCase() === 'PAID';
        if (alreadyPaid) {
            await pool.request()
                .input('order_code', db_1.sql.BigInt, actualOrderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .input('so_tien', db_1.sql.Decimal(12, 0), Number(paymentResult.amountPaid ?? paymentResult.amount))
                .execute('dbo.sp_XacNhanDonDangKyGoiPayOS');
        }
        paymentResult = paymentResult || await createPayOSPkgLink({
            orderCode: actualOrderCode,
            amount,
            description,
            cancelUrl: `${origin}/phan-mem?pkg_cancel=${actualOrderCode}`,
            returnUrl: `${origin}/phan-mem?pkg_paid=${actualOrderCode}`,
            items: [{
                    name: `${String(order.ten_goi || 'Goi phan mem')} (${order.so_thang} thang)`.slice(0, 50),
                    quantity: 1,
                    price: amount
                }]
        });
        if (!paymentResult?.checkoutUrl && !alreadyPaid) {
            return res.status(502).json({ success: false, message: 'PayOS chưa trả về đường dẫn thanh toán. Vui lòng thử lại.' });
        }
        return res.status(201).json({
            success: true,
            message: 'Đã tạo đơn thanh toán PayOS. Sau khi thanh toán, Admin sẽ duyệt và gửi tài khoản qua Gmail.',
            data: {
                orderCode: actualOrderCode,
                ma_yeu_cau_chu_san: Number(order.ma_yeu_cau_chu_san),
                ma_co_so: facilityId,
                ten_co_so: order.ten_co_so,
                ma_goi_dich_vu: packageId,
                ten_goi: order.ten_goi,
                so_thang: months,
                amount,
                description,
                checkoutUrl: paymentResult.checkoutUrl,
                qrCode: paymentResult.qrCode || null,
                bin: paymentResult.bin || null,
                accountNumber: paymentResult.accountNumber || null,
                accountName: paymentResult.accountName || null,
                paymentLinkId: paymentResult.paymentLinkId || paymentResult.id || null,
                status: alreadyPaid ? 'PAID' : paymentResult.status || 'PENDING'
            }
        });
    }
    catch (error) {
        console.error('Lỗi taoQRDangKyGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo đơn PayOS đăng ký gói.' });
    }
};
exports.taoQRDangKyGoi = taoQRDangKyGoi;
const kiemTraThanhToanDangKyGoi = async (req, res) => {
    try {
        const userId = Number(req.user?.id);
        const orderCode = Number(req.params.orderCode);
        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập lại để kiểm tra đơn thanh toán.' });
        }
        if (!Number.isSafeInteger(orderCode) || orderCode <= 0) {
            return res.status(400).json({ success: false, message: 'Mã đơn PayOS không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const orderResult = await pool.request()
            .input('order_code', db_1.sql.BigInt, orderCode)
            .input('ma_nguoi_dung', db_1.sql.Int, userId)
            .execute('dbo.sp_LayDonDangKyGoiPayOS');
        const order = orderResult.recordset?.[0];
        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn thanh toán của tài khoản này.' });
        }
        if (order.trang_thai === 'DA_THANH_TOAN') {
            return res.status(200).json({
                success: true,
                isPaid: true,
                status: 'PAID',
                message: 'Đã thanh toán. Admin sẽ duyệt và gửi thông tin tài khoản qua Gmail.'
            });
        }
        const paymentInfo = await getPayOSPkgLink(orderCode);
        const isPaid = paymentInfo?.status === 'PAID';
        if (isPaid) {
            const amountPaid = Number(paymentInfo.amountPaid ?? paymentInfo.amount);
            await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .input('so_tien', db_1.sql.Decimal(12, 0), amountPaid)
                .execute('dbo.sp_XacNhanDonDangKyGoiPayOS');
            const io = req.app.get('io');
            if (io)
                io.emit('owner_claim_updated');
        }
        else if (['CANCELLED', 'CANCELED', 'EXPIRED'].includes(String(paymentInfo?.status || '').toUpperCase())) {
            await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCode)
                .input('ma_nguoi_dung', db_1.sql.Int, userId)
                .execute('dbo.sp_HuyDonDangKyGoiPayOS');
        }
        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo?.status || order.trang_thai,
            message: isPaid
                ? 'Đã thanh toán. Yêu cầu đang chờ Admin cấp tài khoản qua Gmail.'
                : 'PayOS chưa xác nhận thanh toán. Đơn hàng vẫn đang chờ thanh toán.'
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraThanhToanDangKyGoi:', error.message);
        return res.status(502).json({ success: false, message: error.message || 'Không kiểm tra được trạng thái đơn PayOS.' });
    }
};
exports.kiemTraThanhToanDangKyGoi = kiemTraThanhToanDangKyGoi;
/**
 * 27. Kiểm tra trạng thái đơn QR PayOS mua/gia hạn gói & tự động kích hoạt
 * GET /api/co-so/goi-dich-vu/kiem-tra-qr/:orderCode
 */
const kiemTraQRThanhToanGoi = async (req, res) => {
    try {
        const orderCodeNum = Number(req.params.orderCode);
        if (!orderCodeNum || isNaN(orderCodeNum)) {
            return res.status(400).json({ success: false, message: 'Mã đơn PayOS không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const paymentInfo = await getPayOSPkgLink(orderCodeNum);
        const isPaid = Boolean(paymentInfo &&
            (paymentInfo.status === 'PAID' || (paymentInfo.amountPaid && Number(paymentInfo.amountPaid) >= Number(paymentInfo.amount || 0))));
        let activated = null;
        if (isPaid) {
            const confirmRes = await pool.request()
                .input('order_code', db_1.sql.BigInt, orderCodeNum)
                .input('so_tien', db_1.sql.Decimal(12, 0), Number(paymentInfo.amountPaid || paymentInfo.amount || 0))
                .execute('dbo.sp_XacNhanThanhToanGoiPayOS');
            activated = confirmRes.recordset?.[0] || null;
            const io = req.app.get('io');
            if (io && activated?.found)
                io.emit('payout_updated');
        }
        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo?.status || 'PENDING',
            activated,
            message: isPaid
                ? `Thanh toán thành công! Gói ${activated?.ten_goi || ''} đã được kích hoạt.`
                : 'Đang chờ chủ sân quét mã QR thanh toán...'
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraQRThanhToanGoi:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Lỗi kiểm tra thanh toán gói PayOS.' });
    }
};
exports.kiemTraQRThanhToanGoi = kiemTraQRThanhToanGoi;
/**
 * 28. Bật / Tắt tự động gia hạn gói bằng Ví Thu Hộ khi tới hạn
 * PUT /api/co-so/:id/goi-dich-vu/tu-dong-gia-han
 */
const capNhatTuDongGiaHan = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { tu_dong_gia_han } = req.body || {};
        if (isNaN(coSoId) || tu_dong_gia_han === undefined) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, coSoId)
            .input('tu_dong_gia_han', db_1.sql.Bit, Boolean(tu_dong_gia_han) ? 1 : 0)
            .execute('dbo.sp_CapNhatTuDongGiaHanGoi');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: Boolean(tu_dong_gia_han)
                ? 'Đã bật tự động gia hạn gói bằng Số dư Thu Hộ!'
                : 'Đã tắt tự động gia hạn (gói sẽ bị hủy nếu không gia hạn trước ngày hết hạn).'
        });
    }
    catch (error) {
        console.error('Lỗi capNhatTuDongGiaHan:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatTuDongGiaHan = capNhatTuDongGiaHan;
/**
 * Bật / tắt chức năng đặt sân lịch cố định theo từng cơ sở riêng biệt
 * PUT /api/co-so/:id/lich-co-dinh
 */
const capNhatChoPhepLichCoDinh = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { cho_phep_dat_lich_co_dinh } = req.body || {};
        if (isNaN(coSoId) || cho_phep_dat_lich_co_dinh === undefined) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('cho_phep_dat_lich_co_dinh', db_1.sql.Bit, Boolean(cho_phep_dat_lich_co_dinh) ? 1 : 0)
            .execute('dbo.sp_CapNhatChoPhepLichCoDinh');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: Boolean(cho_phep_dat_lich_co_dinh)
                ? 'Đã bật đặt sân cố định (Lịch Tháng) cho cơ sở này!'
                : 'Đã tắt đặt sân cố định (Lịch Tháng) cho cơ sở này!'
        });
    }
    catch (error) {
        console.error('Lỗi capNhatChoPhepLichCoDinh:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatChoPhepLichCoDinh = capNhatChoPhepLichCoDinh;
