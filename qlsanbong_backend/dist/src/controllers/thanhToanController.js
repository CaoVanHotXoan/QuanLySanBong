"use strict";
/**
 * =====================================================================
 * CONTROLLER: THANH TOÁN & TÍCH HỢP PAYOS VIETQR (MB BANK)
 * 100% SỬ DỤNG STORED PROCEDURES (SQL SERVER):
 * 1. sp_DatSan
 * 2. sp_ThemNguoiDung
 * 3. sp_ThanhToanDon
 * 4. sp_LayDanhSachThanhToan
 * 5. sp_LayDanhSachHoanTien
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.xoaYeuCauRutTienAdmin = exports.suaYeuCauRutTienAdmin = exports.xuLyYeuCauRutTien = exports.taoYeuCauRutTien = exports.layTongQuanDoiSoat = exports.capNhatCauHinhThanhToanCoSo = exports.layCauHinhThanhToanCoSo = exports.layDanhSachCauHinhThanhToanAdmin = exports.taiAnhQRCode = exports.layDanhSachNganHang = exports.huyDonTamPayOS = exports.xoaHoanTien = exports.hoanTacHoanTien = exports.xacNhanHoanTien = exports.suaHoanTien = exports.themHoanTien = exports.layDanhSachHoanTien = exports.layDanhSachThanhToan = exports.xacNhanWebhookUrl = exports.xuLyWebhookPayOS = exports.kiemTraTrangThaiPayOS = exports.capNhatCheDoDemoChuyenKhoan = exports.layCheDoDemoChuyenKhoan = exports.taoThanhToanPayOS = exports.thanhToanPOS = exports.thanhToanDon = exports.lamSachNoiDungChuyenKhoan = void 0;
const db_1 = require("../config/db");
const payos_1 = __importStar(require("../config/payos"));
const datSanController_1 = require("./datSanController");
const emailService = __importStar(require("../services/emailService"));
const isAdminUser = (user) => {
    if (!user)
        return false;
    const role = String(user.vai_tro || '').trim().toUpperCase();
    const maVaiTro = Number(user.MaVaiTro);
    return (role === 'ADMIN' ||
        role === 'QUAN_TRI_VIEN' ||
        role === 'QUANTRIVIEN' ||
        maVaiTro === 1);
};
const checkPosFacilityAccess = async (pool, userId, coSoId) => {
    const result = await pool.request()
        .input('ma_nguoi_dung', db_1.sql.Int, userId)
        .input('ma_co_so', db_1.sql.Int, coSoId)
        .execute('dbo.sp_KiemTraQuyenPOS');
    const access = result.recordset?.[0];
    return { allowed: Boolean(access?.duoc_truy_cap), reason: access?.ly_do };
};
const maskSecret = (val) => {
    const s = String(val || '').trim();
    if (!s)
        return '';
    if (s.length <= 8)
        return '••••••••';
    return `${s.slice(0, 4)}••••${s.slice(-4)}`;
};
const parseBookingPayOSMeta = (ghiChu) => {
    const text = String(ghiChu || '');
    const csMatch = text.match(/\bCS:(\d+)\b/i);
    const kenhMatch = text.match(/\bKENH:(PAYOS_RIENG|SAN_THU_HO)\b/i);
    return {
        coSoId: csMatch ? parseInt(csMatch[1], 10) : null,
        kenhThu: kenhMatch ? kenhMatch[1].toUpperCase() : null
    };
};
/**
 * Dùng PayOS của Sport247 cho đơn mới; giữ hỗ trợ kênh cũ khi xác minh giao dịch đã tạo trước đó.
 */
const resolveFacilityPayOSContext = async (pool, opts) => {
    let targetCoSoId = opts.coSoId ? Number(opts.coSoId) : null;
    if (!targetCoSoId && opts.maDonDat) {
        const rs = await pool.request()
            .input('did', db_1.sql.Int, Number(opts.maDonDat))
            .query(`
                SELECT TOP 1 s.ma_co_so
                FROM Don_Dat_San d
                LEFT JOIN San s ON d.ma_san = s.id
                WHERE d.id = @did
            `);
        if (rs.recordset?.[0]?.ma_co_so) {
            targetCoSoId = Number(rs.recordset[0].ma_co_so);
        }
    }
    if (!targetCoSoId && opts.maSan) {
        const rs = await pool.request()
            .input('sid', db_1.sql.Int, Number(opts.maSan))
            .query('SELECT TOP 1 ma_co_so FROM San WHERE id = @sid');
        if (rs.recordset?.[0]?.ma_co_so) {
            targetCoSoId = Number(rs.recordset[0].ma_co_so);
        }
    }
    if (targetCoSoId) {
        try {
            const cfgRes = await pool.request()
                .input('ma_co_so', db_1.sql.Int, targetCoSoId)
                .execute('dbo.sp_LayCauHinhThanhToanCoSo');
            const cfg = cfgRes.recordset?.[0];
            if (cfg) {
                const wantDirect = opts.forcedKenhThu === 'PAYOS_RIENG';
                if (wantDirect && cfg.payos_client_id && cfg.payos_api_key && cfg.payos_checksum_key) {
                    const facilityClient = (0, payos_1.createPayOSInstance)(cfg.payos_client_id, cfg.payos_api_key, cfg.payos_checksum_key);
                    if (facilityClient) {
                        return {
                            client: facilityClient,
                            kenhThu: 'PAYOS_RIENG',
                            coSoId: targetCoSoId,
                            tenCoSo: cfg.ten_co_so || null,
                            tenNganHang: cfg.ten_ngan_hang || null,
                            soTaiKhoan: cfg.so_tai_khoan || null,
                            tenChuTaiKhoan: cfg.ten_chu_tai_khoan || null
                        };
                    }
                }
                return {
                    client: payos_1.default,
                    kenhThu: 'SAN_THU_HO',
                    coSoId: targetCoSoId,
                    tenCoSo: cfg.ten_co_so || null,
                    tenNganHang: cfg.ten_ngan_hang || null,
                    soTaiKhoan: cfg.so_tai_khoan || null,
                    tenChuTaiKhoan: cfg.ten_chu_tai_khoan || null
                };
            }
        }
        catch (err) {
            console.warn('⚠️ Không đọc được cấu hình PayOS cơ sở, dùng PayOS Sàn mặc định:', err.message);
        }
    }
    return {
        client: payos_1.default,
        kenhThu: 'SAN_THU_HO',
        coSoId: targetCoSoId,
        tenCoSo: null,
        tenNganHang: null,
        soTaiKhoan: null,
        tenChuTaiKhoan: null
    };
};
const getPayOSLink = async (client, numOrderCode) => {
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
const createPayOSLink = async (client, payload) => {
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
/**
 * Hàm làm sạch nội dung sao kê ngân hàng:
 * Lọc bỏ triệt để các mã kỹ thuật hệ thống (Mã tài khoản ảo Qamtnt..., CASSO..., Trace SNL..., FT Code, i1WZU...)
 * để chỉ giữ lại phần nội dung người dùng thực tế nhập (VD: CAO VAN HOT XOAN chuyen tien)
 */
const lamSachNoiDungChuyenKhoan = (rawDesc) => {
    if (!rawDesc)
        return '';
    let cleaned = rawDesc;
    // 1. Loại bỏ toàn bộ mã tài khoản ảo VietQR / MB Bank (Qam..., Qamt..., VQR..., VQRQ...)
    cleaned = cleaned.replace(/\b(Qam|VQR)[a-zA-Z0-9]+\b/gi, '');
    // 2. Loại bỏ mã định tuyến CASSO (CASSO12265 4, CASSO...)
    cleaned = cleaned.replace(/\bCASSO\w*(\s+\d+)?\b/gi, '');
    // 3. Loại bỏ mã tham chiếu trace hệ thống (SNL..., FT..., REF..., TRX...)
    cleaned = cleaned.replace(/\b(SNL|FT|REF|TRX)[a-zA-Z0-9]+\b/gi, '');
    // 4. Loại bỏ mã phiên giao dịch app ngân hàng sinh ở đuôi (ví dụ: i1WZU4KQ160165)
    cleaned = cleaned.replace(/\bi[a-zA-Z0-9]{5,}\b/gi, '');
    // 5. Loại bỏ hậu tố số tiền ngân hàng tự gắn dính liền (ví dụ: 1015VND, 2700VND)
    cleaned = cleaned.replace(/\b\d+VND\b/gi, '');
    // 6. Loại bỏ các chuỗi hash kỹ thuật ngẫu nhiên dài >= 12 ký tự
    cleaned = cleaned.replace(/\b[a-zA-Z0-9]{12,}\b/g, '');
    // 7. Chuẩn hóa khoảng trắng
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    return cleaned || rawDesc;
};
exports.lamSachNoiDungChuyenKhoan = lamSachNoiDungChuyenKhoan;
/**
 * 1. Xử lý thanh toán đơn đặt sân (Stored Procedure: sp_ThanhToanDon)
 * Method: POST /api/thanh-toan
 */
const thanhToanDon = async (req, res) => {
    try {
        const { ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien, ma_giao_dich } = req.body;
        if (!ma_don_dat || !phuong_thuc || !loai_thanh_toan || !so_tien) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_don_dat, phuong_thuc, loai_thanh_toan, so_tien!'
            });
        }
        const normalizedPhuongThuc = (phuong_thuc === 'TIEN_MAT') ? 'TIEN_MAT' : 'CHUYEN_KHOAN';
        const validLoaiThanhToan = ['DAT_COC', 'TRA_HET'];
        if (!validLoaiThanhToan.includes(loai_thanh_toan)) {
            return res.status(400).json({
                success: false,
                message: `Loại thanh toán không hợp lệ. Cho phép: ${validLoaiThanhToan.join(', ')}`
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('phuong_thuc', db_1.sql.VarChar(20), normalizedPhuongThuc)
            .input('loai_thanh_toan', db_1.sql.VarChar(20), loai_thanh_toan)
            .input('so_tien', db_1.sql.Decimal(10, 2), parseFloat(so_tien))
            .input('ma_giao_dich', db_1.sql.VarChar(100), ma_giao_dich || null)
            .input('noi_dung_chuyen_khoan', db_1.sql.NVarChar(255), req.body.noi_dung_chuyen_khoan || null)
            .execute('sp_ThanhToanDon');
        const payment = result.recordset[0];
        // Phát tín hiệu Real-time qua Socket.IO
        const io = req.app.get('io');
        if (io) {
            io.emit('payment_success', {
                ma_don_dat: parseInt(ma_don_dat, 10),
                so_tien: parseFloat(so_tien),
                phuong_thuc: normalizedPhuongThuc,
                loai_thanh_toan,
                ma_giao_dich: ma_giao_dich || null
            });
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Thanh toán đơn đặt sân thành công!',
            data: payment
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThanhToanDon:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xử lý thanh toán đơn đặt sân'
        });
    }
};
exports.thanhToanDon = thanhToanDon;
/**
 * Ghi nhận khoản thu tại quầy, luôn phân loại là doanh thu trực tiếp của cơ sở.
 */
const thanhToanPOS = async (req, res) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để ghi nhận thanh toán POS.' });
        }
        const maDonDat = parseInt(String(req.body.ma_don_dat || ''), 10);
        const maCoSo = parseInt(String(req.body.ma_co_so || ''), 10);
        const soTien = Number(req.body.so_tien);
        const phuongThuc = req.body.phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        if (!Number.isInteger(maDonDat) || maDonDat <= 0 ||
            !Number.isInteger(maCoSo) || maCoSo <= 0 ||
            !Number.isFinite(soTien) || soTien <= 0) {
            return res.status(400).json({ success: false, message: 'Thông tin thanh toán POS không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), maCoSo);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const bookingResult = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, maDonDat)
            .query(`
                SELECT d.id, d.tong_tien, d.trang_thai, s.ma_co_so,
                    ISNULL(SUM(CASE WHEN tt.trang_thai_gd = 'THANH_CONG' THEN tt.so_tien ELSE 0 END), 0) AS so_tien_da_tra
                FROM Don_Dat_San d
                LEFT JOIN San s ON s.id = d.ma_san
                LEFT JOIN Thanh_Toan tt ON tt.ma_don_dat = d.id
                WHERE d.id = @ma_don_dat
                GROUP BY d.id, d.tong_tien, d.trang_thai, s.ma_co_so
            `);
        const booking = bookingResult.recordset?.[0];
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt sân cần thanh toán.' });
        }
        if (booking.trang_thai === 'DA_HUY' || Number(booking.ma_co_so) !== maCoSo) {
            return res.status(400).json({ success: false, message: 'Đơn đã hủy hoặc không thuộc cơ sở đang thu tiền.' });
        }
        const amountDue = Math.max(0, Number(booking.tong_tien) - Number(booking.so_tien_da_tra));
        if (Math.abs(soTien - amountDue) > 0.01) {
            return res.status(409).json({ success: false, message: 'Số tiền còn phải trả đã thay đổi. Vui lòng tải lại đơn trước khi thu tiền.' });
        }
        const transactionId = `GD_POS_${maDonDat}_${Date.now()}`;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, maDonDat)
            .input('ma_co_so', db_1.sql.Int, maCoSo)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuongThuc)
            .input('so_tien', db_1.sql.Decimal(10, 2), soTien)
            .input('ma_giao_dich', db_1.sql.VarChar(100), transactionId)
            .input('cap_nhat_trang_thai_don', db_1.sql.Bit, 1)
            .execute('dbo.sp_GhiNhanThanhToanPOS');
        const io = req.app.get('io');
        if (io) {
            io.emit('payment_success', { ma_don_dat: maDonDat, so_tien: soTien, phuong_thuc: phuongThuc, ma_giao_dich: transactionId });
            io.emit('booking_updated');
        }
        return res.status(200).json({ success: true, message: 'Đã ghi nhận khoản thu trực tiếp cho cơ sở.', data: result.recordset?.[0] });
    }
    catch (error) {
        console.error('Lỗi ghi nhận thanh toán POS:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Lỗi khi ghi nhận thanh toán POS.' });
    }
};
exports.thanhToanPOS = thanhToanPOS;
/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 1]: TẠO ĐƠN TẠM THỜI & SINH LINK VIETQR PAYOS
 * API: POST /api/thanh-toan/payos/tao-link
 * Quy trình:
 * 1. Kiểm tra tài khoản khách (tìm theo SĐT hoặc gọi sp_ThemNguoiDung nếu là khách mới).
 * 2. Thực thi Stored Procedure sp_DatSan tạo đơn tạm thời với trạng thái 'CHO_THANH_TOAN'.
 * 3. Sinh mã giao dịch độc nhất 'orderCode' và nội dung chuyển khoản bắt buộc 'DS<ma_don_dat>'.
 * 4. Gọi PayOS SDK (payOS.createPaymentLink) kết nối Open Banking sinh mã VietQR MB Bank.
 * 5. Trả về cho Frontend: qrCode, orderCode, accountNumber, amount, checkoutUrl.
 * ===================================================================================
 */
const taoThanhToanPayOS = async (req, res) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập tài khoản trước khi đặt sân online!'
            });
        }
        if (!payos_1.default) {
            return res.status(500).json({
                success: false,
                message: 'Cổng thanh toán PayOS chưa được cấu hình đúng key trong máy chủ!'
            });
        }
        const { ma_don_dat, bookingData, so_tien, amount: bodyAmount, tong_tien: bodyTongTien, ghi_chu: bodyGhiChu, loai_thanh_toan } = req.body;
        const amount = Math.round(Number(so_tien ?? bodyAmount) || 0);
        if (amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Số tiền thanh toán phải lớn hơn 0!'
            });
        }
        const pool = await db_1.poolPromise;
        const userDbRes = await pool.request()
            .input('uid', db_1.sql.Int, Number(req.user.id))
            .query('SELECT TOP 1 id, ho_ten, so_dien_thoai, email FROM Nguoi_Dung WHERE id = @uid');
        if (!userDbRes.recordset || userDbRes.recordset.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Tài khoản đăng nhập không tồn tại. Vui lòng đăng nhập lại!'
            });
        }
        const authDbUser = userDbRes.recordset[0];
        const ma_nd = Number(authDbUser.id);
        const ten_khach = (authDbUser.ho_ten || 'Khách Đặt Sân').trim();
        const sdt_khach = (authDbUser.so_dien_thoai || '0900000000').trim();
        // Kiểm tra không cho phép thanh toán gộp nhiều cơ sở khác nhau trong 1 lần quét QR
        if (Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san.length > 1) {
            const pitchIds = Array.from(new Set(req.body.danh_sach_san.map((s) => Number(s.ma_san)).filter(Boolean)));
            if (pitchIds.length > 1) {
                const csCheck = await pool.request()
                    .query(`SELECT DISTINCT ma_co_so FROM San WHERE id IN (${pitchIds.join(',')})`);
                const distinctCs = (csCheck.recordset || []).map((r) => r.ma_co_so).filter(Boolean);
                if (distinctCs.length > 1) {
                    return res.status(400).json({
                        success: false,
                        message: 'Vui lòng đặt các sân thuộc cùng một cơ sở trong một lần thanh toán để tiền chuyển đúng tài khoản chủ sân!'
                    });
                }
            }
        }
        let finalDonDatId = ma_don_dat ? parseInt(ma_don_dat, 10) : null;
        const firstPitchId = Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san[0]?.ma_san
            ? Number(req.body.danh_sach_san[0].ma_san)
            : (bookingData?.ma_san ? Number(bookingData.ma_san) : null);
        const explicitCoSoId = req.body.ma_co_so ? Number(req.body.ma_co_so) : (bookingData?.ma_co_so ? Number(bookingData.ma_co_so) : null);
        // Xác định ngữ cảnh PayOS theo cơ sở (Cách 1 thu hộ Sàn hoặc Cách 2 PayOS riêng của Chủ sân)
        const payOSCtx = await resolveFacilityPayOSContext(pool, {
            coSoId: explicitCoSoId,
            maSan: firstPitchId,
            maDonDat: finalDonDatId
        });
        if (!payOSCtx.client) {
            return res.status(500).json({
                success: false,
                message: 'Cổng thanh toán PayOS chưa được cấu hình cho cơ sở này hoặc máy chủ!'
            });
        }
        // Nếu tạo đơn mới trước khi thanh toán -> Thực thi Procedure sp_DatNhieuSan hoặc sp_DatSan
        const hasMultiCourts = Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san.length > 0;
        if (!finalDonDatId && (bookingData || hasMultiCourts)) {
            const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu } = bookingData || {};
            const isTraHet = (loai_thanh_toan === 'TRA_HET');
            const initialStatus = 'CHO_THANH_TOAN';
            if (hasMultiCourts) {
                const tongTienFinal = tong_tien ?? bodyTongTien;
                const ghiChuFinal = ghi_chu ?? bodyGhiChu;
                // Đặt nhiều sân cùng lúc qua sp_DatNhieuSan
                const datNhieuResult = await pool.request()
                    .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                    .input('ho_ten', db_1.sql.NVarChar(100), ten_khach || 'Khách đặt nhiều sân')
                    .input('so_dien_thoai', db_1.sql.VarChar(15), sdt_khach || '0900000000')
                    .input('tong_tien', db_1.sql.Decimal(10, 2), tongTienFinal ? parseFloat(tongTienFinal) : Number(amount))
                    .input('phuong_thuc', db_1.sql.VarChar(20), 'CHUYEN_KHOAN')
                    .input('trang_thai', db_1.sql.VarChar(30), initialStatus)
                    .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghiChuFinal || `PayOS VietQR MB Bank Nhiều Sân - ${isTraHet ? '100%' : '30%'}`)
                    .input('danh_sach_san', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(req.body.danh_sach_san))
                    .input('dich_vu_chon', db_1.sql.NVarChar(db_1.sql.MAX), req.body.dich_vu_chon ? JSON.stringify(req.body.dich_vu_chon) : null)
                    .execute('sp_DatNhieuSan');
                if (datNhieuResult.recordset && datNhieuResult.recordset[0]) {
                    finalDonDatId = datNhieuResult.recordset[0].id;
                    if (req.body.ma_voucher || req.body.tien_giam_gia) {
                        try {
                            await pool.request()
                                .input('id', db_1.sql.Int, finalDonDatId)
                                .input('ma_voucher', db_1.sql.VarChar(30), req.body.ma_voucher || null)
                                .input('tien_giam_gia', db_1.sql.Decimal(10, 2), req.body.tien_giam_gia ? parseFloat(req.body.tien_giam_gia) : 0)
                                .query(`UPDATE Don_Dat_San SET ma_voucher = @ma_voucher, tien_giam_gia = @tien_giam_gia WHERE id = @id`);
                        }
                        catch (e) {
                            console.warn('⚠️ Lỗi cập nhật voucher vào đơn đặt nhiều sân:', e.message);
                        }
                    }
                }
            }
            else {
                const gio_bd_clean = (0, datSanController_1.cleanTimeForSql)(gio_bat_dau, '06:00:00');
                const gio_kt_clean = (0, datSanController_1.cleanTimeForSql)(gio_ket_thuc, '07:30:00');
                // Thực thi Stored Procedure sp_DatSan
                const datSanResult = await pool.request()
                    .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                    .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
                    .input('ngay_da', db_1.sql.Date, ngay_da)
                    .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
                    .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
                    .input('tien_san', db_1.sql.Decimal(10, 2), tien_san ? parseFloat(tien_san) : null)
                    .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien ? parseFloat(tong_tien) : null)
                    .input('phuong_thuc', db_1.sql.VarChar(20), 'CHUYEN_KHOAN')
                    .input('trang_thai', db_1.sql.VarChar(20), initialStatus)
                    .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || `PayOS VietQR MB Bank - ${isTraHet ? '100%' : '30%'}`)
                    .input('ma_voucher', db_1.sql.VarChar(30), (bookingData.ma_voucher || req.body.ma_voucher || null))
                    .input('tien_giam_gia', db_1.sql.Decimal(10, 2), (bookingData.tien_giam_gia || req.body.tien_giam_gia ? parseFloat(bookingData.tien_giam_gia || req.body.tien_giam_gia) : 0))
                    .execute('sp_DatSan');
                if (datSanResult.recordset && datSanResult.recordset[0]) {
                    finalDonDatId = datSanResult.recordset[0].id;
                }
            }
        }
        // Tạo orderCode độc nhất
        const orderCode = Number(String(Date.now()).slice(-6) + Math.floor(Math.random() * 90 + 10));
        const description = `DS${finalDonDatId || orderCode}`.slice(0, 25);
        // Lưu orderCode + ngữ cảnh cơ sở & kênh thu vào ghi chú đơn để Polling/Webhook tra cứu đúng PayOS
        if (finalDonDatId) {
            try {
                await pool.request()
                    .input('id', db_1.sql.Int, finalDonDatId)
                    .input('orderCodeStr', db_1.sql.NVarChar(150), ` | PayOS #${orderCode} | CS:${payOSCtx.coSoId || 0} | KENH:${payOSCtx.kenhThu}`)
                    .query(`UPDATE Don_Dat_San SET ghi_chu = ISNULL(ghi_chu, '') + @orderCodeStr WHERE id = @id`);
            }
            catch (errDb) {
                console.warn('⚠️ Không thể update ghi chú orderCode:', errDb.message);
            }
        }
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const cancelUrl = `${frontendUrl}/?payment=cancel&orderCode=${orderCode}`;
        const returnUrl = `${frontendUrl}/?payment=success&orderCode=${orderCode}`;
        // Khởi tạo link thanh toán PayOS VietQR (dùng PayOS riêng của Chủ sân hoặc PayOS Sàn)
        const payload = {
            orderCode,
            amount,
            description,
            cancelUrl,
            returnUrl,
            items: [
                {
                    name: `Dat san ${finalDonDatId ? `#${finalDonDatId}` : ''}`,
                    quantity: 1,
                    price: amount
                }
            ]
        };
        const paymentResult = await createPayOSLink(payOSCtx.client, payload);
        console.log(`💳 [PayOS ${payOSCtx.kenhThu}]: Đơn #${finalDonDatId} (Cơ sở #${payOSCtx.coSoId || 'N/A'}) -> OrderCode: ${orderCode}, Số tiền: ${amount} VND`);
        return res.status(200).json({
            success: true,
            message: payOSCtx.kenhThu === 'PAYOS_RIENG'
                ? `Tạo mã VietQR trực tiếp về Chủ sân (${payOSCtx.tenCoSo || 'Cơ sở đối tác'}) thành công!`
                : 'Tạo mã thanh toán VietQR qua cổng thu hộ Sport247 thành công!',
            data: {
                orderCode,
                ma_don_dat: finalDonDatId,
                ma_co_so: payOSCtx.coSoId,
                ten_co_so: payOSCtx.tenCoSo,
                kenh_thu: payOSCtx.kenhThu,
                amount: paymentResult?.amount || amount,
                description: paymentResult?.description || description,
                accountNumber: paymentResult?.accountNumber || payOSCtx.soTaiKhoan || 'VQRQAMKSW8778',
                accountName: paymentResult?.accountName || payOSCtx.tenChuTaiKhoan || 'CAO VAN HOT XOAN',
                bin: paymentResult?.bin || '970422',
                bankName: payOSCtx.kenhThu === 'PAYOS_RIENG' && payOSCtx.tenNganHang
                    ? payOSCtx.tenNganHang
                    : 'MB Bank (Cổng Thu Hộ Sport247)',
                checkoutUrl: paymentResult?.checkoutUrl,
                qrCode: paymentResult?.qrCode,
                paymentLinkId: paymentResult?.paymentLinkId || paymentResult?.id,
                status: paymentResult?.status || 'PENDING'
            }
        });
    }
    catch (error) {
        console.error('🔥 [Lỗi taoThanhToanPayOS]:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi khởi tạo thanh toán PayOS'
        });
    }
};
exports.taoThanhToanPayOS = taoThanhToanPayOS;
/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 2A]: POLLING KIỂM TRA & ĐỐI SOÁT THANH TOÁN
 * API: GET /api/thanh-toan/payos/trang-thai/:orderCode
 * Quy trình:
 * 1. Gọi payOS.getPaymentLinkInformation(orderCode) để tra cứu trạng thái giao dịch từ MB Bank.
 * 2. Nếu đã trả tiền (isPaid): Đối soát nội dung sao kê xem có chứa đúng cú pháp 'DS<ma_don_dat>'.
 *    - Nếu sai nội dung: Ghi nhận cảnh báo qua Stored Procedure sp_GhiNhanChuyenKhoanSaiNoiDung.
 *    - Nếu đúng nội dung: Thực thi Stored Procedure sp_ThanhToanDon cập nhật DA_COC/DA_THANH_TOAN.
 * 3. Bắn sự kiện Socket.io: 'payment_success' (báo khách thanh toán xong) & 'booking_updated' (báo cập nhật ma trận lịch).
 * ===================================================================================
 */
const findBookingByPayOSOrder = async (pool, orderCode, fallbackDesc) => {
    let donDatId = null;
    const matchId = String(fallbackDesc || '').match(/DS(\d+)/i);
    if (matchId && matchId[1]) {
        donDatId = parseInt(matchId[1], 10);
    }
    const byOrder = await pool.request()
        .input('searchStr', db_1.sql.NVarChar(100), `%PayOS #${orderCode}%`)
        .query(`
            SELECT TOP 1 d.id, d.ghi_chu, s.ma_co_so
            FROM Don_Dat_San d
            LEFT JOIN San s ON d.ma_san = s.id
            WHERE d.ghi_chu LIKE @searchStr
            ORDER BY d.id DESC
        `);
    if (byOrder.recordset && byOrder.recordset[0]) {
        const row = byOrder.recordset[0];
        const meta = parseBookingPayOSMeta(row.ghi_chu);
        return {
            donDatId: donDatId || row.id,
            coSoId: meta.coSoId || (row.ma_co_so ? Number(row.ma_co_so) : null),
            kenhThu: meta.kenhThu
        };
    }
    if (donDatId) {
        const byId = await pool.request()
            .input('did', db_1.sql.Int, donDatId)
            .query(`
                SELECT TOP 1 d.id, d.ghi_chu, s.ma_co_so
                FROM Don_Dat_San d
                LEFT JOIN San s ON d.ma_san = s.id
                WHERE d.id = @did
            `);
        if (byId.recordset && byId.recordset[0]) {
            const row = byId.recordset[0];
            const meta = parseBookingPayOSMeta(row.ghi_chu);
            return {
                donDatId: row.id,
                coSoId: meta.coSoId || (row.ma_co_so ? Number(row.ma_co_so) : null),
                kenhThu: meta.kenhThu
            };
        }
    }
    return { donDatId, coSoId: null, kenhThu: null };
};
const settlePayOSBooking = async (pool, req, params) => {
    const bookingRes = await pool.request()
        .input('id', db_1.sql.Int, params.donDatId)
        .query(`
            SELECT TOP 1 d.id, d.trang_thai, d.tong_tien, d.ghi_chu, nd.ho_ten AS ten_khach_hang, s.ma_co_so
            FROM Don_Dat_San d
            LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
            LEFT JOIN San s ON d.ma_san = s.id
            WHERE d.id = @id
        `);
    if (!bookingRes.recordset || bookingRes.recordset.length === 0)
        return;
    const booking = bookingRes.recordset[0];
    const meta = parseBookingPayOSMeta(booking.ghi_chu);
    const resolvedCoSoId = params.coSoId || meta.coSoId || (booking.ma_co_so ? Number(booking.ma_co_so) : null);
    const resolvedKenhThu = params.kenhThu || meta.kenhThu || null;
    const isDatCoc = (booking.trang_thai === 'CHO_THANH_TOAN' || !booking.trang_thai) && ((booking.ghi_chu || '').includes('30%') || (booking.ghi_chu || '').includes('DAT_COC'));
    const checkTt = await pool.request()
        .input('magd', db_1.sql.VarChar(100), String(params.orderCode))
        .query('SELECT TOP 1 id FROM Thanh_Toan WHERE ma_giao_dich = @magd');
    if (!checkTt.recordset || checkTt.recordset.length === 0) {
        const payReq = pool.request()
            .input('ma_don_dat', db_1.sql.Int, params.donDatId)
            .input('phuong_thuc', db_1.sql.VarChar(20), 'CHUYEN_KHOAN')
            .input('loai_thanh_toan', db_1.sql.VarChar(20), isDatCoc ? 'DAT_COC' : 'TRA_HET')
            .input('so_tien', db_1.sql.Decimal(10, 2), params.amount)
            .input('ma_giao_dich', db_1.sql.VarChar(100), String(params.orderCode))
            .input('noi_dung_chuyen_khoan', db_1.sql.NVarChar(255), params.desc);
        if (resolvedCoSoId)
            payReq.input('ma_co_so', db_1.sql.Int, resolvedCoSoId);
        if (resolvedKenhThu)
            payReq.input('kenh_thu', db_1.sql.VarChar(20), resolvedKenhThu);
        await payReq.execute('sp_ThanhToanDon');
        const io = req.app.get('io');
        if (io) {
            io.emit('payment_success', {
                orderCode: Number(params.orderCode),
                ma_don_dat: params.donDatId,
                ma_co_so: resolvedCoSoId,
                kenh_thu: resolvedKenhThu || 'SAN_THU_HO',
                so_tien: params.amount,
                ten_khach_hang: booking?.ten_khach_hang || 'Khách MB Bank',
                trang_thai: 'PAID',
                ngan_hang: params.nganHangLabel || 'MB Bank',
                thoi_gian: new Date()
            });
            io.emit('booking_updated');
            io.emit('payout_updated');
        }
    }
};
const layCheDoDemoChuyenKhoan = async (_req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_cau_hinh', db_1.sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
            .execute('sp_LayGiaTriCauHinh');
        const enabled = String(result.recordset?.[0]?.gia_tri || '0') === '1';
        return res.status(200).json({ success: true, demo_chuyen_khoan: enabled });
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.layCheDoDemoChuyenKhoan = layCheDoDemoChuyenKhoan;
const capNhatCheDoDemoChuyenKhoan = async (req, res) => {
    try {
        const enabled = Boolean(req.body?.enabled);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('ma_cau_hinh', db_1.sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
            .input('gia_tri', db_1.sql.NVarChar(255), enabled ? '1' : '0')
            .execute('sp_CapNhatCauHinh');
        return res.status(200).json({
            success: true,
            demo_chuyen_khoan: enabled,
            message: enabled
                ? 'Đã bật chế độ Demo: bấm "Tôi đã chuyển khoản" sẽ xác nhận thanh toán thành công ngay.'
                : 'Đã bật chế độ Chuyển khoản thật qua PayOS.'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.capNhatCheDoDemoChuyenKhoan = capNhatCheDoDemoChuyenKhoan;
const kiemTraTrangThaiPayOS = async (req, res) => {
    try {
        const { orderCode } = req.params;
        if (!orderCode) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã orderCode!'
            });
        }
        const pool = await db_1.poolPromise;
        const orderMeta = await findBookingByPayOSOrder(pool, String(orderCode));
        const payOSCtx = await resolveFacilityPayOSContext(pool, {
            coSoId: orderMeta.coSoId,
            maDonDat: orderMeta.donDatId,
            forcedKenhThu: orderMeta.kenhThu
        });
        const isManualClick = String(req.query.manual || '') === '1';
        if (isManualClick) {
            const cfgRes = await pool.request()
                .input('ma_cau_hinh', db_1.sql.VarChar(50), 'DEMO_CHUYEN_KHOAN')
                .execute('sp_LayGiaTriCauHinh');
            const isDemoEnabled = String(cfgRes.recordset?.[0]?.gia_tri || '0') === '1';
            if (isDemoEnabled) {
                let demoAmount = 0;
                let demoDesc = `DS${orderMeta.donDatId || ''}`;
                if (orderMeta.donDatId) {
                    const donRes = await pool.request()
                        .input('id', db_1.sql.Int, orderMeta.donDatId)
                        .query('SELECT TOP 1 tong_tien FROM Don_Dat_San WHERE id = @id');
                    demoAmount = Number(donRes.recordset?.[0]?.tong_tien || 0);
                }
                const clientToQueryDemo = payOSCtx.client || payos_1.default;
                let demoPaymentInfo = null;
                if (clientToQueryDemo) {
                    try {
                        demoPaymentInfo = await getPayOSLink(clientToQueryDemo, Number(orderCode));
                    }
                    catch {
                        demoPaymentInfo = null;
                    }
                }
                if (demoPaymentInfo?.amount) {
                    demoAmount = Number(demoPaymentInfo.amount);
                }
                if (demoPaymentInfo?.description) {
                    demoDesc = demoPaymentInfo.description;
                }
                if (orderMeta.donDatId) {
                    await settlePayOSBooking(pool, req, {
                        donDatId: orderMeta.donDatId,
                        orderCode: String(orderCode),
                        amount: demoAmount,
                        desc: demoDesc,
                        coSoId: orderMeta.coSoId || payOSCtx.coSoId,
                        kenhThu: orderMeta.kenhThu || payOSCtx.kenhThu,
                        nganHangLabel: payOSCtx.tenNganHang || 'MB Bank'
                    });
                }
                else if (orderCode) {
                    try {
                        const pkgRes = await pool.request()
                            .input('order_code', db_1.sql.BigInt, Number(orderCode))
                            .input('so_tien', db_1.sql.Decimal(12, 0), Number(demoAmount || 0))
                            .execute('dbo.sp_XacNhanThanhToanGoiPayOS');
                        if (pkgRes.recordset?.[0]?.found) {
                            const io = req.app.get('io');
                            if (io)
                                io.emit('payout_updated');
                        }
                    }
                    catch (pkgErr) {
                        console.warn('⚠️ Lỗi sp_XacNhanThanhToanGoiPayOS (demo):', pkgErr.message);
                    }
                }
                return res.status(200).json({
                    success: true,
                    isPaid: true,
                    status: 'PAID',
                    demoMode: true,
                    kenh_thu: payOSCtx.kenhThu,
                    data: demoPaymentInfo || { orderCode: Number(orderCode), status: 'PAID', amount: demoAmount }
                });
            }
        }
        const clientToQuery = payOSCtx.client || payos_1.default;
        if (!clientToQuery) {
            return res.status(500).json({
                success: false,
                message: 'PayOS chưa được cấu hình!'
            });
        }
        const numOrderCode = Number(orderCode);
        let paymentInfo = await getPayOSLink(clientToQuery, numOrderCode);
        if (!paymentInfo && clientToQuery !== payos_1.default && payos_1.default) {
            paymentInfo = await getPayOSLink(payos_1.default, numOrderCode);
        }
        if (!paymentInfo) {
            return res.status(404).json({
                success: false,
                message: 'Không tìm thấy thông tin giao dịch trên PayOS!'
            });
        }
        const isPaid = paymentInfo.status === 'PAID' || (paymentInfo.amountPaid && paymentInfo.amountPaid >= paymentInfo.amount);
        if (isPaid) {
            const desc = paymentInfo.description || '';
            const resolvedOrder = orderMeta.donDatId ? orderMeta : await findBookingByPayOSOrder(pool, String(orderCode), desc);
            const donDatId = resolvedOrder.donDatId;
            if (donDatId) {
                const expectedCode = `DS${donDatId}`;
                const transactions = paymentInfo.transactions || [];
                const isValidDesc = (rawText) => {
                    if (!rawText)
                        return false;
                    const pattern = new RegExp(`DS\\s*0*${donDatId}(?!\\d)`, 'i');
                    if (pattern.test(rawText))
                        return true;
                    if (orderCode && rawText.includes(String(orderCode)))
                        return true;
                    return false;
                };
                const matchedTx = transactions.find((tx) => isValidDesc(tx.description));
                const actualTxDesc = transactions.length > 0 ? transactions[0]?.description : desc;
                if (transactions.length > 0 && !matchedTx) {
                    const cleanDesc = (0, exports.lamSachNoiDungChuyenKhoan)(actualTxDesc);
                    console.warn(`⚠️ [PayOS Check]: Đơn #${donDatId} nhận tiền nhưng SAI NỘI DUNG CK: "${cleanDesc}". Yêu cầu: "${expectedCode}".`);
                    try {
                        await pool.request()
                            .input('ma_don_dat', db_1.sql.Int, donDatId)
                            .input('so_tien', db_1.sql.Decimal(10, 2), paymentInfo.amountPaid || paymentInfo.amount)
                            .input('ma_giao_dich', db_1.sql.VarChar(100), String(orderCode))
                            .input('noi_dung_thuc_te', db_1.sql.NVarChar(255), cleanDesc)
                            .execute('sp_GhiNhanChuyenKhoanSaiNoiDung');
                        const io = req.app.get('io');
                        if (io)
                            io.emit('booking_updated');
                    }
                    catch (errDb) {
                        console.warn('⚠️ Lỗi sp_GhiNhanChuyenKhoanSaiNoiDung:', errDb.message);
                    }
                    return res.status(200).json({
                        success: false,
                        isPaid: false,
                        invalidDescription: true,
                        expectedDescription: expectedCode,
                        actualDescription: cleanDesc || '(trống)',
                        message: `Hệ thống phát hiện bạn đã chuyển khoản nhưng SAI NỘI DUNG CHUYỂN KHOẢN! Nội dung nhận được: "${cleanDesc || '(trống)'}". Nội dung yêu cầu: "${expectedCode}". Đơn đặt sân không thể tự động duyệt! Vui lòng liên hệ ban quản lý để được hỗ trợ.`
                    });
                }
                await settlePayOSBooking(pool, req, {
                    donDatId,
                    orderCode: String(orderCode),
                    amount: paymentInfo.amountPaid || paymentInfo.amount,
                    desc: matchedTx?.description || desc || expectedCode,
                    coSoId: resolvedOrder.coSoId || payOSCtx.coSoId,
                    kenhThu: resolvedOrder.kenhThu || payOSCtx.kenhThu,
                    nganHangLabel: payOSCtx.tenNganHang || 'MB Bank'
                });
            }
            else if (orderCode) {
                try {
                    const pkgRes = await pool.request()
                        .input('order_code', db_1.sql.BigInt, Number(orderCode))
                        .input('so_tien', db_1.sql.Decimal(12, 0), Number(paymentInfo.amountPaid || paymentInfo.amount || 0))
                        .execute('dbo.sp_XacNhanThanhToanGoiPayOS');
                    if (pkgRes.recordset?.[0]?.found) {
                        const io = req.app.get('io');
                        if (io)
                            io.emit('payout_updated');
                    }
                }
                catch (pkgErr) {
                    console.warn('⚠️ Lỗi sp_XacNhanThanhToanGoiPayOS (poll):', pkgErr.message);
                }
            }
        }
        return res.status(200).json({
            success: true,
            isPaid,
            status: paymentInfo.status,
            kenh_thu: payOSCtx.kenhThu,
            data: paymentInfo
        });
    }
    catch (error) {
        console.error('Lỗi kiemTraTrangThaiPayOS:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi kiểm tra trạng thái thanh toán'
        });
    }
};
exports.kiemTraTrangThaiPayOS = kiemTraTrangThaiPayOS;
const xuLyWebhookPayOS = async (req, res) => {
    try {
        console.log('🔔 [PayOS Webhook Received]:', JSON.stringify(req.body));
        const pool = await db_1.poolPromise;
        const paramCoSoId = req.params.coSoId ? parseInt(String(req.params.coSoId), 10) : null;
        const rawOrderCode = req.body?.data?.orderCode || req.body?.orderCode;
        const orderMeta = rawOrderCode ? await findBookingByPayOSOrder(pool, String(rawOrderCode), req.body?.data?.description) : { donDatId: null, coSoId: null, kenhThu: null };
        const payOSCtx = await resolveFacilityPayOSContext(pool, {
            coSoId: paramCoSoId || orderMeta.coSoId,
            maDonDat: orderMeta.donDatId,
            forcedKenhThu: paramCoSoId ? 'PAYOS_RIENG' : orderMeta.kenhThu
        });
        const clientToVerify = payOSCtx.client || payos_1.default;
        if (!clientToVerify) {
            return res.status(200).json({ success: false, message: 'PayOS chưa cấu hình' });
        }
        let webhookData = req.body;
        try {
            if (clientToVerify.webhooks && typeof clientToVerify.webhooks.verify === 'function') {
                webhookData = await clientToVerify.webhooks.verify(req.body);
            }
            else if (typeof clientToVerify.verifyPaymentWebhookData === 'function') {
                webhookData = await clientToVerify.verifyPaymentWebhookData(req.body);
            }
        }
        catch (verifyErr) {
            console.warn('⚠️ [PayOS Webhook]: Bỏ qua lỗi chữ ký:', verifyErr.message);
        }
        const data = webhookData.data || webhookData;
        const orderCode = data.orderCode;
        const code = webhookData.code || data.code;
        const registrationOrderCode = Number(orderCode);
        if (!orderMeta.donDatId && !paramCoSoId && Number.isSafeInteger(registrationOrderCode) && registrationOrderCode > 0) {
            const registrationResult = await pool.request()
                .input('order_code', db_1.sql.BigInt, registrationOrderCode)
                .execute('dbo.sp_LayDonDangKyGoiPayOS_TheoOrderCode');
            const registrationOrder = registrationResult.recordset?.[0];
            if (registrationOrder) {
                const paymentInfo = await getPayOSLink(clientToVerify, registrationOrderCode);
                const amountPaid = Number(paymentInfo?.amountPaid ?? paymentInfo?.amount ?? 0);
                const isPaid = String(paymentInfo?.status || '').toUpperCase() === 'PAID'
                    && amountPaid === Number(registrationOrder.so_tien);
                if (isPaid) {
                    await pool.request()
                        .input('order_code', db_1.sql.BigInt, registrationOrderCode)
                        .input('ma_nguoi_dung', db_1.sql.Int, Number(registrationOrder.ma_nguoi_dung))
                        .input('so_tien', db_1.sql.Decimal(12, 0), amountPaid)
                        .execute('dbo.sp_XacNhanDonDangKyGoiPayOS');
                    const io = req.app.get('io');
                    if (io)
                        io.emit('owner_claim_updated');
                }
                return res.status(200).json({
                    success: true,
                    isPaid,
                    message: isPaid
                        ? 'PayOS đã xác nhận khoản thanh toán đăng ký gói.'
                        : 'Đơn đăng ký được giữ nguyên cho đến khi PayOS xác nhận đủ số tiền.'
                });
            }
        }
        if (code === '00' || String(code) === '00' || webhookData.success === true || data.status === 'PAID') {
            const amount = data.amount;
            const desc = data.description || '';
            const resolvedOrder = orderMeta.donDatId ? orderMeta : await findBookingByPayOSOrder(pool, String(orderCode), desc);
            const donDatId = resolvedOrder.donDatId;
            console.log(`✅ [PayOS Webhook SUCCESS]: Order #${orderCode}, Cơ sở #${resolvedOrder.coSoId || paramCoSoId || 'N/A'}, Số tiền: ${amount} VND`);
            if (donDatId) {
                const expectedCode = `DS${donDatId}`;
                const isValidDesc = (rawText) => {
                    if (!rawText)
                        return false;
                    const pattern = new RegExp(`DS\\s*0*${donDatId}(?!\\d)`, 'i');
                    if (pattern.test(rawText))
                        return true;
                    if (orderCode && rawText.includes(String(orderCode)))
                        return true;
                    return false;
                };
                if (desc && !isValidDesc(desc)) {
                    const cleanDesc = (0, exports.lamSachNoiDungChuyenKhoan)(desc);
                    console.warn(`⚠️ [PayOS Webhook]: Đơn #${donDatId} nhận giao dịch nhưng SAI NỘI DUNG: "${cleanDesc}". Yêu cầu: "${expectedCode}".`);
                    try {
                        await pool.request()
                            .input('ma_don_dat', db_1.sql.Int, donDatId)
                            .input('so_tien', db_1.sql.Decimal(10, 2), amount)
                            .input('ma_giao_dich', db_1.sql.VarChar(100), String(orderCode))
                            .input('noi_dung_thuc_te', db_1.sql.NVarChar(255), cleanDesc)
                            .execute('sp_GhiNhanChuyenKhoanSaiNoiDung');
                        const io = req.app.get('io');
                        if (io)
                            io.emit('booking_updated');
                    }
                    catch (eDb) {
                        console.warn('⚠️ Lỗi sp_GhiNhanChuyenKhoanSaiNoiDung:', eDb.message);
                    }
                    return res.status(200).json({
                        success: false,
                        message: `Giao dịch nhận tiền nhưng nội dung không khớp (Thực tế: "${cleanDesc}", Yêu cầu: "${expectedCode}")`
                    });
                }
                await settlePayOSBooking(pool, req, {
                    donDatId,
                    orderCode: String(orderCode),
                    amount,
                    desc: desc || expectedCode,
                    coSoId: resolvedOrder.coSoId || paramCoSoId || payOSCtx.coSoId,
                    kenhThu: resolvedOrder.kenhThu || (paramCoSoId ? 'PAYOS_RIENG' : payOSCtx.kenhThu),
                    nganHangLabel: payOSCtx.tenNganHang || 'MB Bank'
                });
            }
            else if (orderCode) {
                try {
                    const pkgRes = await pool.request()
                        .input('order_code', db_1.sql.BigInt, Number(orderCode))
                        .input('so_tien', db_1.sql.Decimal(12, 0), Number(amount || 0))
                        .execute('dbo.sp_XacNhanThanhToanGoiPayOS');
                    if (pkgRes.recordset?.[0]?.found) {
                        const io = req.app.get('io');
                        if (io)
                            io.emit('payout_updated');
                    }
                }
                catch (pkgErr) {
                    console.warn('⚠️ Lỗi sp_XacNhanThanhToanGoiPayOS (webhook):', pkgErr.message);
                }
            }
        }
        return res.status(200).json({
            success: true,
            message: 'Webhook nhận và xử lý thành công!'
        });
    }
    catch (error) {
        console.error('🔥 [Lỗi xuLyWebhookPayOS]:', error.message);
        return res.status(200).json({
            success: false,
            message: error.message
        });
    }
};
exports.xuLyWebhookPayOS = xuLyWebhookPayOS;
/**
 * 5. Xác thực Webhook URL với PayOS
 * Method: POST /api/thanh-toan/payos/confirm-webhook
 */
const xacNhanWebhookUrl = async (req, res) => {
    try {
        const { webhookUrl } = req.body;
        if (!webhookUrl) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp webhookUrl'
            });
        }
        if (!payos_1.default) {
            return res.status(500).json({
                success: false,
                message: 'PayOS chưa cấu hình!'
            });
        }
        let result = null;
        if (payos_1.default.webhooks && typeof payos_1.default.webhooks.confirm === 'function') {
            result = await payos_1.default.webhooks.confirm(webhookUrl);
        }
        else if (typeof payos_1.default.confirmWebhook === 'function') {
            result = await payos_1.default.confirmWebhook(webhookUrl);
        }
        return res.status(200).json({
            success: true,
            message: 'Đăng ký Webhook URL với PayOS thành công!',
            data: result
        });
    }
    catch (error) {
        console.error('Lỗi xacNhanWebhookUrl:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận Webhook URL với PayOS'
        });
    }
};
exports.xacNhanWebhookUrl = xacNhanWebhookUrl;
/**
 * 6. Lấy danh sách lịch sử giao dịch thanh toán (Stored Procedure: sp_LayDanhSachThanhToan)
 * Method: GET /api/thanh-toan/danh-sach
 */
const layDanhSachThanhToan = async (req, res) => {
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
        const result = await request.execute('sp_LayDanhSachThanhToan');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách thanh toán'
        });
    }
};
exports.layDanhSachThanhToan = layDanhSachThanhToan;
/**
 * 7. Lấy danh sách hoàn tiền (Stored Procedure: sp_LayDanhSachHoanTien)
 * Method: GET /api/thanh-toan/hoan-tien
 */
const layDanhSachHoanTien = async (req, res) => {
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
        const result = await request.execute('sp_LayDanhSachHoanTien');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách hoàn tiền'
        });
    }
};
exports.layDanhSachHoanTien = layDanhSachHoanTien;
/**
 * 8. Quản lý hoàn tiền (Thực thi Stored Procedures: sp_ThemHoanTien, sp_SuaHoanTien, sp_XoaHoanTien)
 */
const themHoanTien = async (req, res) => {
    try {
        const { ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('so_tien_hoan', db_1.sql.Decimal(10, 2), parseFloat(so_tien_hoan) || 0)
            .input('ty_le_hoan', db_1.sql.Int, parseInt(ty_le_hoan, 10) || 100)
            .input('ly_do_huy', db_1.sql.NVarChar(255), ly_do_huy || 'Hủy sân hoàn cọc')
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), ten_chu_tai_khoan || null)
            .input('trang_thai_hoan', db_1.sql.VarChar(30), trang_thai_hoan || 'CHO_HOAN')
            .execute('sp_ThemHoanTien');
        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }
        return res.status(201).json({
            success: true,
            message: 'Thêm bản ghi hoàn tiền thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm bản ghi hoàn tiền'
        });
    }
};
exports.themHoanTien = themHoanTien;
const suaHoanTien = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { so_tien_hoan, ty_le_hoan, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai_hoan, ghi_chu_admin } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('so_tien_hoan', db_1.sql.Decimal(10, 2), parseFloat(so_tien_hoan) || 0)
            .input('ty_le_hoan', db_1.sql.Int, parseInt(ty_le_hoan, 10) || 100)
            .input('ly_do_huy', db_1.sql.NVarChar(255), ly_do_huy || '')
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), ten_chu_tai_khoan || null)
            .input('trang_thai_hoan', db_1.sql.VarChar(30), trang_thai_hoan || null)
            .input('ghi_chu_admin', db_1.sql.NVarChar(255), ghi_chu_admin || null)
            .execute('sp_SuaHoanTien');
        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Cập nhật bản ghi hoàn tiền thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi sửa bản ghi hoàn tiền'
        });
    }
};
exports.suaHoanTien = suaHoanTien;
/**
 * 9. Xác nhận đã hoàn tiền (Thực thi Stored Procedure: sp_XacNhanDaHoanTien)
 * Method: POST /api/thanh-toan/hoan-tien/:id/xac-nhan
 */
const xacNhanHoanTien = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { ghi_chu_admin } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('ghi_chu_admin', db_1.sql.NVarChar(255), ghi_chu_admin || 'Quản trị viên đã chuyển khoản hoàn tất')
            .execute('sp_XacNhanDaHoanTien');
        const updated = result.recordset && result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }
        // Tự động gửi email thông báo hoàn tiền thành công tới khách hàng nếu có email
        if (updated && updated.email) {
            let pitchName = updated.ten_san;
            let playDate = updated.ngay_da_dmy || (updated.ngay_da ? new Date(updated.ngay_da).toLocaleDateString('vi-VN') : '');
            let playTime = (updated.gio_bat_dau && updated.gio_ket_thuc)
                ? `${String(updated.gio_bat_dau).substring(0, 5)} - ${String(updated.gio_ket_thuc).substring(0, 5)}`
                : (updated.gio_bat_dau ? String(updated.gio_bat_dau).substring(0, 5) : '');
            emailService.sendRefundSuccessEmail({
                toEmail: updated.email,
                customerName: updated.ten_khach_hang || updated.ten_chu_tai_khoan || 'Quý khách',
                bookingId: updated.ma_don_dat,
                pitchName: pitchName || 'Sân bóng Sport247',
                playDate: playDate || '',
                playTime: playTime || '',
                cancelReason: updated.ly_do_huy || 'Hủy sân theo quy định',
                refundAmount: updated.so_tien_hoan,
                bankName: updated.ten_ngan_hang,
                bankAccount: updated.so_tai_khoan,
                accountHolder: updated.ten_chu_tai_khoan
            }).catch((err) => console.warn('Lỗi gửi email hoàn tiền:', err.message));
        }
        return res.status(200).json({
            success: true,
            message: 'Xác nhận đã chuyển tiền hoàn thành công!',
            data: updated
        });
    }
    catch (error) {
        console.error('Lỗi sp_XacNhanDaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận hoàn tiền'
        });
    }
};
exports.xacNhanHoanTien = xacNhanHoanTien;
const hoanTacHoanTien = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { ly_do_hoan_tac } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .input('ly_do_hoan_tac', db_1.sql.NVarChar(255), ly_do_hoan_tac || 'Quản trị viên hoàn tác về Chờ hoàn tiền')
            .execute('sp_HoanTacTrangThaiHoanTien');
        const updated = result.recordset && result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('refund_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã hoàn tác trạng thái về Chờ hoàn tiền thành công!',
            data: updated
        });
    }
    catch (error) {
        console.error('Lỗi sp_HoanTacTrangThaiHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi hoàn tác trạng thái hoàn tiền'
        });
    }
};
exports.hoanTacHoanTien = hoanTacHoanTien;
const xoaHoanTien = async (req, res) => {
    try {
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaHoanTien');
        return res.status(200).json({
            success: true,
            message: 'Xóa bản ghi hoàn tiền thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaHoanTien:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa bản ghi hoàn tiền'
        });
    }
};
exports.xoaHoanTien = xoaHoanTien;
/**
 * ===================================================================================
 * [BACKEND LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 3]: HỦY ĐƠN TẠM THỜI KHI KHÁCH THOÁT / HỦY GIAO DỊCH
 * API: POST /api/thanh-toan/payos/huy-don-tam
 * Quy trình:
 * 1. Nhận ma_don_dat hoặc orderCode từ Client (qua fetch hoặc navigator.sendBeacon).
 * 2. Thực thi Stored Procedure sp_HuyDonTam để xóa đơn tạm 'CHO_THANH_TOAN' khỏi CSDL.
 * 3. Phát tín hiệu Socket.io 'booking_updated' để giải phóng slot về màu xanh TRỐNG cho mọi khách.
 * ===================================================================================
 */
const huyDonTamPayOS = async (req, res) => {
    try {
        let body = req.body;
        if (typeof body === 'string') {
            try {
                body = JSON.parse(body);
            }
            catch (_e) { }
        }
        const ma_don_dat = body?.ma_don_dat;
        const orderCode = body?.orderCode;
        const pool = await db_1.poolPromise;
        const request = pool.request();
        if (ma_don_dat) {
            request.input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10));
        }
        else {
            request.input('ma_don_dat', db_1.sql.Int, null);
        }
        if (orderCode) {
            request.input('searchStr', db_1.sql.NVarChar(100), `%PayOS #${orderCode}%`);
        }
        else {
            request.input('searchStr', db_1.sql.NVarChar(100), null);
        }
        await request.execute('sp_HuyDonTam');
        // Phát tín hiệu Socket.IO để các client cập nhật lại ma trận lịch ngay lập tức
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã hủy đơn tạm thời và giải phóng lịch sân'
        });
    }
    catch (error) {
        console.error('Lỗi huyDonTamPayOS:', error.message);
        return res.status(200).json({
            success: false,
            message: error.message
        });
    }
};
exports.huyDonTamPayOS = huyDonTamPayOS;
/**
 * Danh sách ngân hàng chuẩn Napas dự phòng
 */
const DEFAULT_BANKS = [
    { id: 21, code: 'MB', shortName: 'MBBank', name: 'Ngân hàng TMCP Quân đội', bin: '970422' },
    { id: 43, code: 'VCB', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam', bin: '970436' },
    { id: 17, code: 'ICB', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam', bin: '970415' },
    { id: 2, code: 'BIDV', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam', bin: '970418' },
    { id: 38, code: 'TCB', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam', bin: '970407' },
    { id: 47, code: 'VPB', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', bin: '970432' },
    { id: 1, code: 'ACB', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu', bin: '970416' },
    { id: 42, code: 'VBA', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam', bin: '970405' },
    { id: 40, code: 'TPB', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong', bin: '970423' },
    { id: 35, code: 'STB', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín', bin: '970403' },
    { id: 13, code: 'HDB', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP.HCM', bin: '970437' },
    { id: 44, code: 'VIB', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam', bin: '970441' },
    { id: 33, code: 'SHB', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn - Hà Nội', bin: '970443' },
    { id: 22, code: 'MSB', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải', bin: '970426' },
    { id: 32, code: 'SSB', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á', bin: '970440' },
    { id: 27, code: 'OCB', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông', bin: '970448' },
    { id: 9, code: 'EIB', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam', bin: '970431' },
    { id: 20, code: 'LPB', shortName: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam', bin: '970449' }
];
let cachedBanks = null;
let lastBanksFetchTime = 0;
/**
 * Lấy danh sách ngân hàng thương mại Việt Nam (Dữ liệu thật 100% từ VietQR / Napas Open API)
 * GET /api/thanh-toan/danh-sach-ngan-hang
 */
const layDanhSachNganHang = async (req, res) => {
    try {
        const now = Date.now();
        if (cachedBanks && cachedBanks.length > 0 && now - lastBanksFetchTime < 1000 * 60 * 60 * 24) {
            return res.status(200).json({ success: true, data: cachedBanks });
        }
        const response = await fetch('https://api.vietqr.io/v2/banks', { signal: AbortSignal.timeout(4000) });
        const data = await response.json();
        if (data && data.code === '00' && Array.isArray(data.data)) {
            cachedBanks = data.data.map((b) => ({
                id: b.id,
                name: b.name,
                code: b.code,
                bin: b.bin,
                shortName: b.shortName || b.short_name,
                logo: b.logo
            }));
            lastBanksFetchTime = now;
            return res.status(200).json({ success: true, data: cachedBanks });
        }
        return res.status(200).json({ success: true, data: DEFAULT_BANKS });
    }
    catch (error) {
        return res.status(200).json({ success: true, data: cachedBanks || DEFAULT_BANKS });
    }
};
exports.layDanhSachNganHang = layDanhSachNganHang;
/**
 * API: GET /api/thanh-toan/tai-qr
 * Proxy tải ảnh mã QR từ VietQR CDN về máy người dùng
 * Giải quyết triệt để lỗi CORS của trình duyệt web khi client tải ảnh trực tiếp từ img.vietqr.io
 * Trả về header Content-Disposition: attachment; filename="..." để trình duyệt tải trực tiếp về máy, không mở tab mới
 */
const taiAnhQRCode = async (req, res) => {
    try {
        const { url, fileName } = req.query;
        if (!url || typeof url !== 'string') {
            return res.status(400).json({ success: false, message: 'Thiếu đường dẫn URL ảnh QR!' });
        }
        // Kiểm tra an toàn: Chỉ cho phép proxy từ hệ thống VietQR
        if (!url.startsWith('https://img.vietqr.io/') && !url.startsWith('https://api.vietqr.io/')) {
            return res.status(403).json({ success: false, message: 'Nguồn ảnh không hợp lệ!' });
        }
        // Tự động chuẩn hóa đuôi .svg sang .png nếu có, để thiết bị và App ngân hàng quét được trực tiếp
        const pngUrl = url.replace(/\.svg(\?|$)/i, '.png$1');
        const targetFileName = (typeof fileName === 'string' && fileName.trim())
            ? (fileName.trim().endsWith('.png') ? fileName.trim() : `${fileName.trim()}.png`)
            : 'Sport247_VietQR_MBBank.png';
        let qrRes = await fetch(pngUrl, { signal: AbortSignal.timeout(8000) });
        if (!qrRes.ok) {
            // Thử tải lại với URL gốc nếu .png không khả dụng
            qrRes = await fetch(url, { signal: AbortSignal.timeout(8000) });
            if (!qrRes.ok) {
                return res.status(qrRes.status).json({ success: false, message: 'Không thể lấy ảnh từ máy chủ VietQR' });
            }
        }
        const arrayBuffer = await qrRes.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const contentType = qrRes.headers.get('content-type') || 'image/png';
        res.setHeader('Content-Type', contentType);
        res.setHeader('Content-Disposition', `attachment; filename="${targetFileName}"`);
        res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
        return res.send(buffer);
    }
    catch (error) {
        console.error('Lỗi khi proxy tải ảnh VietQR:', error);
        return res.status(500).json({ success: false, message: 'Lỗi khi tải ảnh mã QR về máy: ' + error.message });
    }
};
exports.taiAnhQRCode = taiAnhQRCode;
/**
 * =====================================================================
 * MULTI-TENANT THANH TOÁN & ĐỐI SOÁT CHỦ SÂN (CÁCH 1 + CÁCH 2)
 * =====================================================================
 */
const sanitizePaymentConfigForClient = (cfg) => {
    if (!cfg)
        return null;
    return {
        ma_co_so: cfg.ma_co_so,
        ten_co_so: cfg.ten_co_so,
        ma_chu_san: cfg.ma_chu_san,
        che_do_thanh_toan: cfg.che_do_thanh_toan || 'SAN_THU_HO',
        ty_le_phi_san: Number(cfg.ty_le_phi_san || 0),
        ten_ngan_hang: cfg.ten_ngan_hang || '',
        ma_bin_ngan_hang: cfg.ma_bin_ngan_hang || '',
        so_tai_khoan: cfg.so_tai_khoan || '',
        ten_chu_tai_khoan: cfg.ten_chu_tai_khoan || '',
        payos_client_id_masked: maskSecret(cfg.payos_client_id),
        payos_api_key_masked: maskSecret(cfg.payos_api_key),
        payos_checksum_key_masked: maskSecret(cfg.payos_checksum_key),
        da_cau_hinh_payos_rieng: Boolean(cfg.da_cau_hinh_payos_rieng)
    };
};
/**
 * Admin xem cấu hình thanh toán của toàn bộ cơ sở đối tác
 * GET /api/thanh-toan/cau-hinh-co-so
 */
const layDanhSachCauHinhThanhToanAdmin = async (req, res) => {
    try {
        if (!isAdminUser(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin mới có quyền xem danh sách cấu hình thanh toán!' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('dbo.sp_LayDanhSachCauHinhThanhToanCoSo');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layDanhSachCauHinhThanhToanAdmin = layDanhSachCauHinhThanhToanAdmin;
/**
 * Chủ sân / Admin xem cấu hình ngân hàng của 1 cơ sở
 * GET /api/thanh-toan/cau-hinh-co-so/:coSoId
 */
const layCauHinhThanhToanCoSo = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.coSoId), 10);
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .execute('dbo.sp_LayCauHinhThanhToanCoSo');
        const cfg = result.recordset?.[0];
        if (!cfg) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở thể thao!' });
        }
        if (!isAdminUser(req.user) && Number(cfg.ma_chu_san) !== Number(req.user?.id)) {
            const access = req.user?.id
                ? await checkPosFacilityAccess(pool, Number(req.user.id), coSoId)
                : { allowed: false };
            if (!access.allowed) {
                return res.status(403).json({ success: false, message: 'Bạn không có quyền xem cấu hình thanh toán của cơ sở này!' });
            }
        }
        return res.status(200).json({ success: true, data: sanitizePaymentConfigForClient(cfg) });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layCauHinhThanhToanCoSo = layCauHinhThanhToanCoSo;
/**
 * Chủ sân / Admin cập nhật tài khoản ngân hàng của cơ sở
 * PUT /api/thanh-toan/cau-hinh-co-so/:coSoId
 */
const capNhatCauHinhThanhToanCoSo = async (req, res) => {
    try {
        const coSoId = parseInt(String(req.params.coSoId), 10);
        const pool = await db_1.poolPromise;
        const currentRes = await pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .execute('dbo.sp_LayCauHinhThanhToanCoSo');
        const currentCfg = currentRes.recordset?.[0];
        if (!currentCfg) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở thể thao!' });
        }
        const admin = isAdminUser(req.user);
        if (!admin && Number(currentCfg.ma_chu_san) !== Number(req.user?.id)) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa cấu hình thanh toán của cơ sở này!' });
        }
        const { che_do_thanh_toan, ty_le_phi_san, ten_ngan_hang, ma_bin_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, xoa_payos_key } = req.body;
        if (che_do_thanh_toan === 'PAYOS_RIENG') {
            return res.status(400).json({
                success: false,
                message: 'PayOS riêng đã ngừng hỗ trợ. Các đơn thanh toán online mới được thu hộ qua Sport247.'
            });
        }
        const targetMode = 'SAN_THU_HO';
        const request = pool.request()
            .input('ma_co_so', db_1.sql.Int, coSoId)
            .input('che_do_thanh_toan', db_1.sql.VarChar(20), targetMode)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang !== undefined ? String(ten_ngan_hang) : null)
            .input('ma_bin_ngan_hang', db_1.sql.VarChar(20), ma_bin_ngan_hang !== undefined ? String(ma_bin_ngan_hang) : null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan !== undefined ? String(so_tai_khoan) : null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), ten_chu_tai_khoan !== undefined ? String(ten_chu_tai_khoan).toUpperCase() : null)
            .input('xoa_payos_key', db_1.sql.Bit, xoa_payos_key ? 1 : 0);
        // Chỉ Admin được phép điều chỉnh % phí sàn
        if (admin && ty_le_phi_san !== undefined && !isNaN(Number(ty_le_phi_san))) {
            request.input('ty_le_phi_san', db_1.sql.Decimal(5, 2), Math.max(0, Math.min(50, Number(ty_le_phi_san))));
        }
        const updatedRes = await request.execute('dbo.sp_CapNhatCauHinhThanhToanCoSo');
        return res.status(200).json({
            success: true,
            message: 'Đã lưu cấu hình thanh toán & tài khoản ngân hàng thành công!',
            data: sanitizePaymentConfigForClient(updatedRes.recordset?.[0])
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Lỗi khi lưu cấu hình thanh toán' });
    }
};
exports.capNhatCauHinhThanhToanCoSo = capNhatCauHinhThanhToanCoSo;
/**
 * Lấy tổng quan đối soát số dư + danh sách yêu cầu rút tiền (Chủ sân & Admin)
 * GET /api/thanh-toan/doi-soat
 */
const layTongQuanDoiSoat = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const admin = isAdminUser(req.user);
        const requestedOwner = req.query.ma_chu_san ? Number(req.query.ma_chu_san) : null;
        const maChuSan = admin ? (requestedOwner || 0) : Number(req.user?.id || 0);
        const maCoSo = req.query.ma_co_so ? Number(req.query.ma_co_so) : null;
        try {
            const expReq = pool.request();
            if (maCoSo)
                expReq.input('ma_co_so', db_1.sql.Int, maCoSo);
            await expReq.execute('dbo.sp_XuLyHetHanGoiCoSo');
        }
        catch {
            // Bỏ qua nếu chưa có procedure
        }
        const reqDb = pool.request()
            .input('ma_chu_san', db_1.sql.Int, maChuSan || null);
        if (maCoSo)
            reqDb.input('ma_co_so', db_1.sql.Int, maCoSo);
        const result = await reqDb.execute('dbo.sp_LayTongQuanDoiSoatChuSan');
        const recordsets = result.recordsets;
        const summary = recordsets?.[0]?.[0] || {
            doanh_thu_truc_tiep: 0,
            tong_san_thu_ho: 0,
            tong_phi_san: 0,
            so_du_kha_dung: 0,
            dang_cho_chi_tra: 0,
            da_chi_tra: 0,
            so_giao_dich_chua_rut: 0
        };
        const requests = recordsets?.[1] || [];
        return res.status(200).json({
            success: true,
            data: { summary, requests }
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message });
    }
};
exports.layTongQuanDoiSoat = layTongQuanDoiSoat;
/**
 * Chủ sân gửi yêu cầu rút tiền từ ví thu hộ Sàn về STK ngân hàng cá nhân
 * POST /api/thanh-toan/rut-tien
 */
const taoYeuCauRutTien = async (req, res) => {
    try {
        const maChuSan = Number(req.user?.id || req.body?.ma_chu_san);
        if (!maChuSan) {
            return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập tài khoản Chủ sân!' });
        }
        const { ma_co_so, ghi_chu_chu_san } = req.body || {};
        const pool = await db_1.poolPromise;
        const dbReq = pool.request()
            .input('ma_chu_san', db_1.sql.Int, maChuSan)
            .input('ghi_chu_chu_san', db_1.sql.NVarChar(255), ghi_chu_chu_san ? String(ghi_chu_chu_san).trim() : null)
            .input('la_admin', db_1.sql.Bit, isAdminUser(req.user) ? 1 : 0);
        if (ma_co_so)
            dbReq.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        const result = await dbReq.execute('dbo.sp_TaoYeuCauRutTien');
        const io = req.app.get('io');
        if (io)
            io.emit('payout_updated');
        return res.status(201).json({
            success: true,
            message: 'Đã gửi yêu cầu rút tiền về tài khoản ngân hàng thành công! Admin sẽ đối soát và chuyển khoản cho bạn.',
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Không thể tạo yêu cầu rút tiền' });
    }
};
exports.taoYeuCauRutTien = taoYeuCauRutTien;
/**
 * Admin xác nhận đã chuyển khoản chi trả hoặc từ chối yêu cầu rút tiền Chủ sân
 * PUT /api/thanh-toan/rut-tien/:id
 */
const xuLyYeuCauRutTien = async (req, res) => {
    try {
        if (!isAdminUser(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin Sàn mới có quyền duyệt chi trả rút tiền!' });
        }
        const id = parseInt(String(req.params.id), 10);
        const { trang_thai, ma_giao_dich_chi, ghi_chu_admin } = req.body || {};
        if (!['DA_CHUYEN_KHOAN', 'TU_CHOI'].includes(trang_thai)) {
            return res.status(400).json({ success: false, message: 'Trạng thái xử lý không hợp lệ!' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai)
            .input('ma_giao_dich_chi', db_1.sql.VarChar(100), ma_giao_dich_chi ? String(ma_giao_dich_chi).trim() : null)
            .input('ghi_chu_admin', db_1.sql.NVarChar(255), ghi_chu_admin ? String(ghi_chu_admin).trim() : null)
            .execute('dbo.sp_XuLyYeuCauRutTien');
        const io = req.app.get('io');
        if (io) {
            io.emit('payout_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: trang_thai === 'DA_CHUYEN_KHOAN'
                ? 'Đã xác nhận chuyển khoản chi trả cho Chủ sân thành công!'
                : 'Đã từ chối yêu cầu và hoàn số dư khả dụng lại cho Chủ sân.',
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Lỗi khi xử lý yêu cầu rút tiền' });
    }
};
exports.xuLyYeuCauRutTien = xuLyYeuCauRutTien;
/**
 * Admin sửa thông tin yêu cầu rút tiền
 * PUT /api/thanh-toan/rut-tien/:id/sua
 */
const suaYeuCauRutTienAdmin = async (req, res) => {
    try {
        if (!isAdminUser(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin Sàn mới có quyền sửa yêu cầu rút tiền!' });
        }
        const id = parseInt(String(req.params.id), 10);
        const { ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, trang_thai, ma_giao_dich_chi, ghi_chu_admin } = req.body || {};
        if (!id || !ten_ngan_hang || !so_tai_khoan || !ten_chu_tai_khoan || !['CHO_DUYET', 'DA_CHUYEN_KHOAN', 'TU_CHOI'].includes(trang_thai)) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ thông tin ngân hàng và trạng thái hợp lệ!' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), String(ten_ngan_hang).trim())
            .input('so_tai_khoan', db_1.sql.VarChar(50), String(so_tai_khoan).trim())
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), String(ten_chu_tai_khoan).trim())
            .input('trang_thai', db_1.sql.VarChar(30), trang_thai)
            .input('ma_giao_dich_chi', db_1.sql.VarChar(100), ma_giao_dich_chi ? String(ma_giao_dich_chi).trim() : null)
            .input('ghi_chu_admin', db_1.sql.NVarChar(255), ghi_chu_admin ? String(ghi_chu_admin).trim() : null)
            .execute('dbo.sp_SuaYeuCauRutTienAdmin');
        const io = req.app.get('io');
        if (io) {
            io.emit('payout_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật thông tin yêu cầu rút tiền!',
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Lỗi khi sửa yêu cầu rút tiền' });
    }
};
exports.suaYeuCauRutTienAdmin = suaYeuCauRutTienAdmin;
/**
 * Admin xóa yêu cầu rút tiền
 * DELETE /api/thanh-toan/rut-tien/:id
 */
const xoaYeuCauRutTienAdmin = async (req, res) => {
    try {
        if (!isAdminUser(req.user)) {
            return res.status(403).json({ success: false, message: 'Chỉ Admin Sàn mới có quyền xóa yêu cầu rút tiền!' });
        }
        const id = parseInt(String(req.params.id), 10);
        if (!id || isNaN(id)) {
            return res.status(400).json({ success: false, message: 'ID yêu cầu rút tiền không hợp lệ!' });
        }
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('dbo.sp_XoaYeuCauRutTienAdmin');
        const io = req.app.get('io');
        if (io) {
            io.emit('payout_updated');
            io.emit('booking_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã xóa yêu cầu rút tiền thành công!'
        });
    }
    catch (error) {
        return res.status(400).json({ success: false, message: error.message || 'Lỗi khi xóa yêu cầu rút tiền' });
    }
};
exports.xoaYeuCauRutTienAdmin = xoaYeuCauRutTienAdmin;
