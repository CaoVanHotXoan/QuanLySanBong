"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.xoaYeuCauChuSan = exports.capNhatYeuCauChuSan = exports.duyetYeuCauChuSan = exports.layDanhSachYeuCauChuSan = exports.duyetYeuCauCoSoMoi = exports.guiYeuCauCoSoMoi = exports.guiYeuCauChuSan = exports.xoaYeuCauDatHo = exports.layYeuCauDatHoCuaToi = exports.capNhatYeuCauDatHo = exports.layDanhSachYeuCauDatHo = exports.guiYeuCauDatHo = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../../config/db");
const authService_1 = require("../../services/authService");
const emailService_1 = require("../../services/emailService");
const helpers_1 = require("./helpers");
/**
 * 5. Nhóm 2 - Cách 2: Khách gửi yêu cầu đặt hộ (sân chưa liên kết)
 * POST /api/co-so/yeu-cau-dat-ho
 */
const guiYeuCauDatHo = async (req, res) => {
    try {
        const { ma_co_so, ten_khach_hang, so_dien_thoai, email, ngay_da, gio_bat_dau, thoi_luong_phut, ghi_chu, ma_nguoi_dung } = req.body;
        if (!ma_co_so || !ten_khach_hang || !so_dien_thoai || !ngay_da || !gio_bat_dau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ Tên khách hàng, Số điện thoại, Ngày đá và Giờ bắt đầu.'
            });
        }
        let resolvedUserId = ma_nguoi_dung ? Number(ma_nguoi_dung) : null;
        const authHeader = req.headers.authorization;
        if (!resolvedUserId && authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const decoded = jsonwebtoken_1.default.verify(authHeader.split(' ')[1], process.env.JWT_SECRET || 'fallback_secret');
                if (decoded?.id)
                    resolvedUserId = Number(decoded.id);
            }
            catch { }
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
            .input('ma_nguoi_dung', db_1.sql.Int, resolvedUserId && !isNaN(resolvedUserId) ? resolvedUserId : null)
            .input('email', db_1.sql.VarChar(150), email ? String(email).trim() : null)
            .execute('sp_GuiYeuCauDatHo');
        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi yêu cầu đặt hộ thành công! Tổng đài Sport247 sẽ liên hệ sân xác nhận và gửi thông báo qua Gmail cho bạn.'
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
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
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
        const updatedRow = result.recordset?.[0] || null;
        let emailSent = false;
        if (updatedRow && trang_thai === 'DA_DAT_THANH_CONG' && updatedRow.email) {
            const rawDate = updatedRow.ngay_da instanceof Date
                ? updatedRow.ngay_da.toISOString().slice(0, 10)
                : String(updatedRow.ngay_da || '').slice(0, 10);
            const parts = rawDate.split('-');
            const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : rawDate;
            const fullAddress = [updatedRow.dia_chi, updatedRow.tinh_thanh].filter(Boolean).join(', ');
            emailSent = await (0, emailService_1.sendConciergeApprovedEmail)({
                toEmail: String(updatedRow.email).trim(),
                customerName: String(updatedRow.ten_khach_hang || 'Quý khách'),
                facilityName: String(updatedRow.ten_co_so || 'Cơ sở thể thao'),
                facilityAddress: fullAddress || null,
                bookingDate: formattedDate,
                startTime: String(updatedRow.gio_bat_dau || ''),
                durationMinutes: Number(updatedRow.thoi_luong_phut || 60)
            });
        }
        return res.status(200).json({
            success: true,
            emailSent,
            data: updatedRow
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatYeuCauDatHo = capNhatYeuCauDatHo;
/**
 * 7b. Lấy danh sách Yêu cầu đặt hộ của khách hàng đang đăng nhập
 * GET /api/co-so/yeu-cau-dat-ho/cua-toi
 */
const layYeuCauDatHoCuaToi = async (req, res) => {
    try {
        const userId = Number(req.user?.id || 0);
        const userEmail = String(req.user?.email || '').trim() || null;
        const userPhone = String(req.user?.so_dien_thoai || req.query.so_dien_thoai || '').trim() || null;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, userId > 0 ? userId : null)
            .input('email', db_1.sql.VarChar(150), userEmail)
            .input('so_dien_thoai', db_1.sql.VarChar(20), userPhone)
            .execute('dbo.sp_LayYeuCauDatHoCuaToi');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi layYeuCauDatHoCuaToi:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layYeuCauDatHoCuaToi = layYeuCauDatHoCuaToi;
/**
 * 7b. Xóa yêu cầu đặt hộ
 * DELETE /api/co-so/yeu-cau-dat-ho/:id
 */
const xoaYeuCauDatHo = async (req, res) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'ID yêu cầu đặt hộ không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('dbo.sp_XoaYeuCauDatHo');
        return res.status(200).json({
            success: true,
            message: 'Đã xóa yêu cầu đặt hộ thành công!'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.xoaYeuCauDatHo = xoaYeuCauDatHo;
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
        await (0, helpers_1.xuLyHetHanGoiHelper)(pool, null);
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
