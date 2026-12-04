"use strict";
/**
 * =====================================================================
 * CONTROLLER: XÁC THỰC VÀ QUẢN LÝ NGƯỜI DÙNG (AUTH & USER CONTROLLER)
 * 100% SỬ DỤNG STORED PROCEDURES (SQL SERVER):
 * 1. sp_ThemNguoiDung
 * 2. sp_DangNhap
 * 3. sp_LayThongTinNguoiDung
 * 4. sp_LayDanhSachNguoiDung
 * 5. sp_SuaNguoiDung
 * 6. sp_XoaNguoiDung
 * =====================================================================
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.capNhatCauHinh = exports.layDanhSachCauHinh = exports.capNhatEmail = exports.doiMatKhau = exports.xacThucOTP = exports.guiMaOTP = exports.xoaVaiTro = exports.suaVaiTro = exports.themVaiTro = exports.layDanhSachVaiTro = exports.xoaNguoiDung = exports.suaNguoiDung = exports.layDanhSachNguoiDung = exports.layThongTinCaNhan = exports.dangNhapGoogle = exports.dangNhap = exports.dangKy = void 0;
const db_1 = require("../config/db");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const dotenv_1 = __importDefault(require("dotenv"));
const google_auth_library_1 = require("google-auth-library");
const emailService_1 = require("../services/emailService");
const cacheService_1 = __importDefault(require("../services/cacheService"));
const accountPolicy_1 = require("../services/accountPolicy");
dotenv_1.default.config();
const googleClient = new google_auth_library_1.OAuth2Client(process.env.GOOGLE_CLIENT_ID || '728248489856-rcv5fd5ejleg717dqcj1f0oevm3lvn5e.apps.googleusercontent.com');
/**
 * 1. Đăng ký tài khoản người dùng mới (Lưu trực tiếp vào CSDL SQL Server)
 * Method: POST /api/auth/register hoặc POST /api/auth/users
 * Procedure: sp_ThemNguoiDung
 */
const dangKy = async (req, res) => {
    try {
        const { ho_ten, ten_dang_nhap, email, so_dien_thoai, mat_khau, vai_tro, anh_dai_dien, ma_otp, ma_chu_san_quan_ly } = req.body;
        const cleanHoTen = ho_ten ? String(ho_ten).trim() : '';
        const normalizedEmail = email && String(email).trim() ? String(email).toLowerCase().trim() : null;
        const normalizedUsername = ten_dang_nhap && String(ten_dang_nhap).trim() ? String(ten_dang_nhap).trim() : null;
        // Kiểm tra dữ liệu đầu vào bắt buộc (cho phép dùng Tên đăng nhập hoặc Gmail/Email)
        if (!cleanHoTen || (!normalizedEmail && !normalizedUsername) || !mat_khau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: Họ tên, (Tên đăng nhập hoặc Gmail/Email) và Mật khẩu!'
            });
        }
        // Kiểm tra độ dài mật khẩu: Tối thiểu 6 ký tự
        if (String(mat_khau).trim().length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Mật khẩu phải có tối thiểu 6 ký tự!'
            });
        }
        const pool = await db_1.poolPromise;
        // Nếu client truyền mã OTP (ví dụ từ form Đăng ký trên web), kiểm tra tính hợp lệ qua sp_KiemTraOTP
        if (ma_otp && normalizedEmail) {
            try {
                const otpCheck = await pool.request()
                    .input('email', db_1.sql.VarChar(255), normalizedEmail)
                    .input('ma_otp', db_1.sql.VarChar(10), String(ma_otp).trim())
                    .input('loai_otp', db_1.sql.VarChar(50), 'DANG_KY')
                    .execute('sp_KiemTraOTP');
                const checkRes = otpCheck.recordset && otpCheck.recordset[0];
                if (!checkRes || checkRes.hop_le !== 1) {
                    return res.status(400).json({
                        success: false,
                        message: checkRes?.thong_bao || 'Mã OTP không hợp lệ hoặc đã hết hạn!'
                    });
                }
            }
            catch (otpErr) {
                console.warn('Lỗi kiểm tra OTP sp_KiemTraOTP:', otpErr.message);
            }
        }
        const actorRole = req.user ? (0, accountPolicy_1.resolveDatabaseRole)(req.user) : 'KHACH_HANG';
        const assignedRole = actorRole === 'ADMIN'
            ? String(vai_tro || 'KHACH_HANG').trim().toUpperCase()
            : actorRole === 'CHU_SAN'
                ? 'NHAN_VIEN'
                : 'KHACH_HANG';
        const assignedOwnerId = actorRole === 'CHU_SAN'
            ? Number(req.user?.id)
            : assignedRole === 'NHAN_VIEN' && ma_chu_san_quan_ly
                ? Number(ma_chu_san_quan_ly)
                : null;
        const hashedPassword = await bcryptjs_1.default.hash(mat_khau, 10);
        const result = await pool.request()
            .input('ho_ten', db_1.sql.NVarChar(100), cleanHoTen)
            .input('email', db_1.sql.VarChar(255), normalizedEmail)
            .input('ten_dang_nhap', db_1.sql.NVarChar(100), normalizedUsername)
            .input('so_dien_thoai', db_1.sql.VarChar(15), so_dien_thoai || null)
            .input('mat_khau', db_1.sql.VarChar(255), hashedPassword)
            .input('vai_tro', db_1.sql.VarChar(50), assignedRole)
            .input('ma_chu_san_quan_ly', db_1.sql.Int, assignedOwnerId)
            .input('anh_dai_dien', db_1.sql.VarChar(255), anh_dai_dien || null)
            .execute('sp_ThemNguoiDung');
        return res.status(201).json({
            success: true,
            message: 'Tạo tài khoản thành công!',
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        console.error('Lỗi dangKy:', error.message);
        return res.status(Number(error?.number) >= 50000 ? 400 : 500).json({
            success: false,
            message: error.message || 'Lỗi khi đăng ký tài khoản vào cơ sở dữ liệu'
        });
    }
};
exports.dangKy = dangKy;
/**
 * 2. Đăng nhập tài khoản
 * Method: POST /api/auth/login
 * Procedure: sp_DangNhap
 */
const dangNhap = async (req, res) => {
    try {
        const { email, ten_dang_nhap, tai_khoan, mat_khau, chi_quan_tri } = req.body;
        const loginInput = email || ten_dang_nhap || tai_khoan || '';
        if (!String(loginInput).trim() || !mat_khau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ Tên đăng nhập / Email và Mật khẩu!'
            });
        }
        const normalizedEmail = String(loginInput).trim();
        const pool = await db_1.poolPromise;
        let user = null;
        try {
            // Gọi Stored Procedure sp_DangNhap
            const result = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .input('chi_quan_tri', db_1.sql.Bit, chi_quan_tri ? 1 : 0)
                .execute('sp_DangNhap');
            user = result.recordset && result.recordset[0];
        }
        catch (procErr) {
            console.log('sp_DangNhap thông báo:', procErr.message);
            if (procErr.message && procErr.message.includes('Thông tin đăng nhập không hợp lệ')) {
                return res.status(400).json({
                    success: false,
                    message: 'Thông tin đăng nhập không hợp lệ'
                });
            }
        }
        if (!user) {
            return res.status(400).json({
                success: false,
                message: chi_quan_tri ? 'Thông tin đăng nhập không hợp lệ' : 'Tài khoản hoặc mật khẩu không chính xác!'
            });
        }
        // So khớp bcrypt; legacy plaintext chỉ được nâng cấp sau khi xác thực đúng.
        let isMatch = false;
        if (user.mat_khau) {
            try {
                isMatch = await bcryptjs_1.default.compare(mat_khau, user.mat_khau);
            }
            catch (e) {
                isMatch = false;
            }
        }
        if (!isMatch && user.mat_khau === mat_khau) {
            isMatch = true;
            const upgradedHash = await bcryptjs_1.default.hash(mat_khau, 10);
            await pool.request()
                .input('id', db_1.sql.Int, user.id)
                .input('mat_khau', db_1.sql.VarChar(255), upgradedHash)
                .execute('sp_CapNhatMatKhauNguoiDung');
        }
        if (!isMatch) {
            return res.status(400).json({
                success: false,
                message: chi_quan_tri ? 'Thông tin đăng nhập không hợp lệ' : 'Email hoặc mật khẩu không chính xác!'
            });
        }
        const userRole = (0, accountPolicy_1.resolveDatabaseRole)(user);
        // Chỉ cho phép tài khoản có vai trò hiện tại trong SQL Server vào cổng quản trị.
        if (chi_quan_tri) {
            const roleUpper = userRole.toUpperCase();
            if (roleUpper !== 'ADMIN' && roleUpper !== 'QUAN_TRI' && roleUpper !== 'NHAN_VIEN' && roleUpper !== 'CHU_SAN') {
                return res.status(400).json({
                    success: false,
                    message: 'Thông tin đăng nhập không hợp lệ'
                });
            }
        }
        // Tạo JWT Token
        const payload = {
            id: user.id,
            email: user.email || user.ten_dang_nhap || '',
            ten_dang_nhap: user.ten_dang_nhap || null,
            ho_ten: user.ho_ten,
            vai_tro: userRole
        };
        const secretKey = process.env.JWT_SECRET || 'super_secret_jwt_key_qlsanbong_2026';
        const token = jsonwebtoken_1.default.sign(payload, secretKey, {
            expiresIn: (process.env.JWT_EXPIRES_IN || '7d')
        });
        // Ẩn mật khẩu khi trả về client
        delete user.mat_khau;
        user.vai_tro = userRole;
        return res.status(200).json({
            success: true,
            message: 'Đăng nhập thành công!',
            token,
            data: user
        });
    }
    catch (error) {
        console.error('Lỗi dangNhap:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đăng nhập'
        });
    }
};
exports.dangNhap = dangNhap;
/**
 * 2.1. Đăng nhập / Đăng ký nhanh qua Google OAuth 2.0 (Google Sign-In)
 * Method: POST /api/auth/google
 * Procedure: sp_DangNhapGoogle
 */
const dangNhapGoogle = async (req, res) => {
    try {
        const { id_token, credential, access_token, userInfo } = req.body;
        const tokenToVerify = id_token || credential;
        if (!tokenToVerify && !access_token) {
            return res.status(400).json({
                success: false,
                message: 'Thiếu Google Token xác thực (id_token, credential hoặc access_token)!'
            });
        }
        const clientId = process.env.GOOGLE_CLIENT_ID || '728248489856-rcv5fd5ejleg717dqcj1f0oevm3lvn5e.apps.googleusercontent.com';
        let googleEmail = '';
        let googleName = '';
        let googleAvatar = null;
        let googlePhone = null;
        // Trường hợp 1: Sử dụng access_token từ custom button qua useGoogleLogin()
        if (access_token) {
            try {
                const tokenInfo = await googleClient.getTokenInfo(access_token);
                if (!tokenInfo || !tokenInfo.email) {
                    return res.status(401).json({
                        success: false,
                        message: 'Google Access Token không hợp lệ hoặc đã hết hạn!'
                    });
                }
                googleEmail = tokenInfo.email.toLowerCase().trim();
                googleName = userInfo?.name || userInfo?.given_name || (tokenInfo.email.split('@')[0]) || 'Khách hàng Google';
                googleAvatar = userInfo?.picture || null;
                if (userInfo?.phone_number || userInfo?.phoneNumber) {
                    googlePhone = String(userInfo.phone_number || userInfo.phoneNumber).trim();
                }
            }
            catch (tokenErr) {
                console.error('Lỗi getTokenInfo Google:', tokenErr.message);
                return res.status(401).json({
                    success: false,
                    message: 'Xác thực Google Access Token thất bại!'
                });
            }
        }
        else if (tokenToVerify) {
            // Trường hợp 2: Xác thực Google ID Token với Google Server (Cryptographic verification)
            let ticket;
            try {
                ticket = await googleClient.verifyIdToken({
                    idToken: tokenToVerify,
                    audience: clientId,
                });
            }
            catch (verifyErr) {
                console.error('Lỗi xác thực Google Token:', verifyErr.message);
                return res.status(401).json({
                    success: false,
                    message: 'Token Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại!'
                });
            }
            const payload = ticket.getPayload();
            if (!payload || !payload.email) {
                return res.status(400).json({
                    success: false,
                    message: 'Không lấy được thông tin email từ tài khoản Google!'
                });
            }
            googleEmail = payload.email.toLowerCase().trim();
            googleName = payload.name || payload.given_name || 'Khách hàng Google';
            googleAvatar = payload.picture || null;
            if (payload.phone_number || payload.phoneNumber) {
                googlePhone = String(payload.phone_number || payload.phoneNumber).trim();
            }
        }
        // 2. Gọi Stored Procedure sp_DangNhapGoogle trong SQL Server
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('email', db_1.sql.VarChar(255), googleEmail)
            .input('ho_ten', db_1.sql.NVarChar(100), googleName)
            .input('anh_dai_dien', db_1.sql.VarChar(db_1.sql.MAX), googleAvatar)
            .input('so_dien_thoai', db_1.sql.VarChar(20), googlePhone || null)
            .execute('sp_DangNhapGoogle');
        const user = result.recordset && result.recordset[0];
        if (!user) {
            return res.status(500).json({
                success: false,
                message: 'Không thể xử lý thông tin người dùng trong cơ sở dữ liệu!'
            });
        }
        const userRole = (0, accountPolicy_1.resolveDatabaseRole)(user);
        // 3. Ký JWT Token hệ thống Sport247
        const jwtPayload = {
            id: user.id,
            email: user.email,
            vai_tro: userRole,
            so_dien_thoai: user.so_dien_thoai
        };
        const secretKey = process.env.JWT_SECRET || 'super_secret_jwt_key_qlsanbong_2026';
        const token = jsonwebtoken_1.default.sign(jwtPayload, secretKey, {
            expiresIn: (process.env.JWT_EXPIRES_IN || '7d')
        });
        user.vai_tro = userRole;
        return res.status(200).json({
            success: true,
            message: 'Đăng nhập Google thành công!',
            token,
            data: user
        });
    }
    catch (error) {
        console.error('Lỗi dangNhapGoogle:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi xử lý đăng nhập Google trên máy chủ'
        });
    }
};
exports.dangNhapGoogle = dangNhapGoogle;
/**
 * 3. Lấy thông tin cá nhân (Profile)
 * Method: GET /api/auth/profile
 * Procedure: sp_LayThongTinNguoiDung
 */
const layThongTinCaNhan = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user?.id;
        const pool = await db_1.poolPromise;
        let user = null;
        try {
            await pool.request().execute('dbo.sp_XuLyHetHanGoiCoSo');
        }
        catch {
            // Bỏ qua nếu chưa có procedure
        }
        try {
            const result = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
                .execute('sp_LayThongTinNguoiDung');
            user = result.recordset && result.recordset[0];
        }
        catch (procErr) {
            console.log('sp_LayThongTinNguoiDung:', procErr.message);
        }
        if (!user) {
            const queryRes = await pool.request()
                .input('id', db_1.sql.Int, ma_nguoi_dung)
                .query(`
                    SELECT nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai, nd.dia_chi, nd.anh_dai_dien,
                           nd.MaVaiTro, vt.TenVaiTro AS vai_tro, vt.TenVaiTro, vt.MoTa AS vai_tro_mota
                    FROM Nguoi_Dung nd
                    LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
                    WHERE nd.id = @id
                `);
            user = queryRes.recordset && queryRes.recordset[0];
        }
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Tài khoản không còn tồn tại.'
            });
        }
        user.vai_tro = (0, accountPolicy_1.resolveDatabaseRole)(user);
        delete user.mat_khau;
        return res.status(200).json({
            success: true,
            data: user
        });
    }
    catch (error) {
        console.error('Lỗi layThongTinCaNhan:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Không thể tải thông tin tài khoản từ cơ sở dữ liệu.'
        });
    }
};
exports.layThongTinCaNhan = layThongTinCaNhan;
/**
 * 4. Lấy danh sách tất cả người dùng (Admin Dashboard)
 * Method: GET /api/auth/users
 * Procedure: sp_LayDanhSachNguoiDung
 */
const layDanhSachNguoiDung = async (req, res) => {
    try {
        const actorRole = (0, accountPolicy_1.resolveDatabaseRole)(req.user || {});
        const portalMode = actorRole === 'CHU_SAN'
            ? 'CHU_SAN'
            : actorRole === 'ADMIN' && req.query.portal_mode
                ? String(req.query.portal_mode).trim().toUpperCase()
                : null;
        const maChuSan = actorRole === 'CHU_SAN'
            ? Number(req.user?.id)
            : req.query.ma_chu_san && !isNaN(Number(req.query.ma_chu_san))
                ? Number(req.query.ma_chu_san)
                : null;
        const pool = await db_1.poolPromise;
        let users = [];
        try {
            const reqList = pool.request();
            if (portalMode)
                reqList.input('portal_mode', db_1.sql.VarChar(20), portalMode);
            if (maChuSan && maChuSan > 0)
                reqList.input('ma_chu_san', db_1.sql.Int, maChuSan);
            const result = await reqList.execute('sp_LayDanhSachNguoiDung');
            users = result.recordset || [];
        }
        catch (procErr) {
            console.warn('sp_LayDanhSachNguoiDung không thực thi được, fallback query:', procErr.message);
            const fallbackRes = await pool.request().query(`
                SELECT nd.id, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.so_dien_thoai, nd.anh_dai_dien,
                       nd.MaVaiTro, nd.ma_chu_san_quan_ly, ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS vai_tro, ISNULL(vt.TenVaiTro, 'KHACH_HANG') AS TenVaiTro
                FROM Nguoi_Dung nd
                LEFT JOIN Vai_Tro vt ON nd.MaVaiTro = vt.MaVaiTro
                ORDER BY nd.id DESC
            `);
            users = fallbackRes.recordset || [];
        }
        users.forEach((u) => {
            delete u.mat_khau;
            delete u.ma_otp;
            delete u.het_han_luc;
        });
        return res.status(200).json({
            success: true,
            data: users
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachNguoiDung:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách người dùng'
        });
    }
};
exports.layDanhSachNguoiDung = layDanhSachNguoiDung;
/**
 * 5. Cập nhật thông tin người dùng (Admin Dashboard)
 * Method: PUT /api/auth/users/:id
 * Procedure: sp_SuaNguoiDung
 */
const suaNguoiDung = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const actorId = Number(req.user?.id);
        const actorRole = (0, accountPolicy_1.resolveDatabaseRole)(req.user || {});
        const { ho_ten, ten_dang_nhap, email, so_dien_thoai, vai_tro, mat_khau, anh_dai_dien, diaChi, dia_chi, ma_chu_san_quan_ly } = req.body;
        if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(actorId) || actorId <= 0) {
            return res.status(400).json({ success: false, message: 'Thông tin tài khoản không hợp lệ.' });
        }
        const pool = await db_1.poolPromise;
        const targetResult = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, id)
            .execute('sp_LayThongTinNguoiDung');
        const target = targetResult.recordset?.[0];
        if (!target) {
            return res.status(404).json({ success: false, message: 'Người dùng không tồn tại.' });
        }
        if ((0, accountPolicy_1.isSystemAdminAccount)(id)) {
            if (actorRole !== 'ADMIN') {
                return res.status(403).json({ success: false, message: 'Chỉ quản trị viên mới được đổi mật khẩu tài khoản hệ thống.' });
            }
            if (Object.keys(req.body).some((key) => key !== 'mat_khau')) {
                return res.status(400).json({ success: false, message: 'Tài khoản quản trị hệ thống chỉ được đổi mật khẩu.' });
            }
            if (typeof mat_khau !== 'string' || mat_khau.trim().length < 6) {
                return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
            }
            const hashedPassword = await bcryptjs_1.default.hash(mat_khau, 10);
            await pool.request()
                .input('id', db_1.sql.Int, id)
                .input('mat_khau', db_1.sql.VarChar(255), hashedPassword)
                .execute('sp_CapNhatMatKhauNguoiDung');
            return res.status(200).json({
                success: true,
                message: 'Đã đổi mật khẩu tài khoản quản trị hệ thống.',
                data: { ...target, vai_tro: 'ADMIN', TenVaiTro: 'ADMIN' }
            });
        }
        const targetRole = (0, accountPolicy_1.resolveDatabaseRole)(target);
        const isSelf = actorId === id;
        const isOwnedStaff = actorRole === 'CHU_SAN'
            && targetRole === 'NHAN_VIEN'
            && Number(target.ma_chu_san_quan_ly) === actorId;
        if (actorRole !== 'ADMIN' && !isSelf && !isOwnedStaff) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền sửa tài khoản này.' });
        }
        const requestedRole = vai_tro === undefined ? targetRole : String(vai_tro).trim().toUpperCase();
        if ((isSelf || actorRole === 'CHU_SAN') && requestedRole !== targetRole) {
            return res.status(403).json({ success: false, message: 'Không thể tự thay đổi vai trò tài khoản.' });
        }
        const cleanHoTen = ho_ten === undefined ? String(target.ho_ten || '').trim() : String(ho_ten || '').trim();
        const normalizedEmail = email === undefined
            ? (target.email ? String(target.email).toLowerCase().trim() : null)
            : (String(email || '').trim() ? String(email).toLowerCase().trim() : null);
        const normalizedUsername = ten_dang_nhap === undefined
            ? (target.ten_dang_nhap ? String(target.ten_dang_nhap).trim() : null)
            : (String(ten_dang_nhap || '').trim() ? String(ten_dang_nhap).trim() : null);
        if (!cleanHoTen || (!normalizedEmail && !normalizedUsername)) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập Họ tên và ít nhất Tên đăng nhập hoặc Gmail/Email!'
            });
        }
        const rawDiaChi = dia_chi !== undefined ? dia_chi : diaChi;
        const userDiaChi = rawDiaChi === undefined
            ? (target.dia_chi || null)
            : (rawDiaChi ? String(rawDiaChi).trim() : null);
        const userPhone = so_dien_thoai === undefined
            ? (target.so_dien_thoai || null)
            : (so_dien_thoai ? String(so_dien_thoai).trim() : null);
        const userAvatar = anh_dai_dien === undefined
            ? (target.anh_dai_dien || null)
            : (anh_dai_dien ? String(anh_dai_dien).trim() : null);
        let hashedPassword = null;
        if (typeof mat_khau === 'string' && mat_khau.trim()) {
            if (mat_khau.trim().length < 6) {
                return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự.' });
            }
            hashedPassword = await bcryptjs_1.default.hash(mat_khau, 10);
        }
        const ownerId = actorRole === 'CHU_SAN'
            ? actorId
            : (ma_chu_san_quan_ly ? Number(ma_chu_san_quan_ly) : 0);
        const result = await pool.request()
            .input('id', db_1.sql.Int, id)
            .input('ho_ten', db_1.sql.NVarChar(100), cleanHoTen)
            .input('email', db_1.sql.VarChar(255), normalizedEmail)
            .input('ten_dang_nhap', db_1.sql.NVarChar(100), normalizedUsername)
            .input('so_dien_thoai', db_1.sql.VarChar(15), userPhone)
            .input('vai_tro', db_1.sql.VarChar(50), requestedRole)
            .input('mat_khau', db_1.sql.VarChar(255), hashedPassword)
            .input('dia_chi', db_1.sql.NVarChar(255), userDiaChi)
            .input('ma_chu_san_quan_ly', db_1.sql.Int, ownerId)
            .input('anh_dai_dien', db_1.sql.VarChar(255), userAvatar)
            .execute('sp_SuaNguoiDung');
        return res.status(200).json({
            success: true,
            message: 'Cập nhật tài khoản thành công!',
            data: result.recordset?.[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaNguoiDung:', error.message);
        return res.status(Number(error?.number) >= 50000 ? 400 : 500).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật người dùng'
        });
    }
};
exports.suaNguoiDung = suaNguoiDung;
/**
 * 6. Xóa người dùng (Admin Dashboard)
 * Method: DELETE /api/auth/users/:id
 * Procedure: sp_XoaNguoiDung
 */
const xoaNguoiDung = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const actorId = Number(req.user?.id);
        const actorRole = (0, accountPolicy_1.resolveDatabaseRole)(req.user || {});
        if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(actorId) || actorId <= 0) {
            return res.status(400).json({ success: false, message: 'Thông tin tài khoản không hợp lệ.' });
        }
        if ((0, accountPolicy_1.isSystemAdminAccount)(id)) {
            return res.status(400).json({ success: false, message: 'Không thể xóa tài khoản quản trị hệ thống.' });
        }
        if (id === actorId) {
            return res.status(400).json({ success: false, message: 'Không thể tự xóa tài khoản đang đăng nhập.' });
        }
        if (actorRole !== 'ADMIN' && actorRole !== 'CHU_SAN') {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền xóa tài khoản.' });
        }
        const pool = await db_1.poolPromise;
        if (actorRole === 'CHU_SAN') {
            const targetResult = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, id)
                .execute('sp_LayThongTinNguoiDung');
            const target = targetResult.recordset?.[0];
            if (!target || (0, accountPolicy_1.resolveDatabaseRole)(target) !== 'NHAN_VIEN' || Number(target.ma_chu_san_quan_ly) !== actorId) {
                return res.status(403).json({ success: false, message: 'Chủ sân chỉ được xóa nhân viên thuộc cơ sở của mình.' });
            }
        }
        await pool.request()
            .input('id', db_1.sql.Int, id)
            .execute('sp_XoaNguoiDung');
        return res.status(200).json({
            success: true,
            message: 'Xóa tài khoản thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaNguoiDung:', error.message);
        return res.status(Number(error?.number) >= 50000 ? 400 : 500).json({
            success: false,
            message: error.message || 'Lỗi khi xóa người dùng'
        });
    }
};
exports.xoaNguoiDung = xoaNguoiDung;
/**
 * 7. Lấy danh sách Vai Trò (Vai_Tro)
 * Method: GET /api/auth/vai-tro
 * Procedure: sp_LayDanhSachVaiTro
 */
const layDanhSachVaiTro = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachVaiTro');
        return res.status(200).json({
            success: true,
            data: result.recordset
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachVaiTro:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách vai trò'
        });
    }
};
exports.layDanhSachVaiTro = layDanhSachVaiTro;
/**
 * 8. Thêm vai trò mới
 * Method: POST /api/auth/vai-tro
 * Procedure: sp_ThemVaiTro
 */
const themVaiTro = async (req, res) => {
    try {
        const { TenVaiTro, MoTa } = req.body;
        if (!TenVaiTro) {
            return res.status(400).json({ success: false, message: 'Tên vai trò không được bỏ trống!' });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('TenVaiTro', db_1.sql.NVarChar(50), TenVaiTro)
            .input('MoTa', db_1.sql.NVarChar(255), MoTa || null)
            .execute('sp_ThemVaiTro');
        return res.status(201).json({
            success: true,
            message: 'Thêm vai trò mới thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_ThemVaiTro:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm vai trò'
        });
    }
};
exports.themVaiTro = themVaiTro;
/**
 * 9. Sửa vai trò
 * Method: PUT /api/auth/vai-tro/:id
 * Procedure: sp_SuaVaiTro
 */
const suaVaiTro = async (req, res) => {
    try {
        const id = String(req.params.id);
        const { TenVaiTro, MoTa } = req.body;
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('MaVaiTro', db_1.sql.Int, parseInt(id, 10))
            .input('TenVaiTro', db_1.sql.NVarChar(50), TenVaiTro)
            .input('MoTa', db_1.sql.NVarChar(255), MoTa || null)
            .execute('sp_SuaVaiTro');
        return res.status(200).json({
            success: true,
            message: 'Cập nhật vai trò thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_SuaVaiTro:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi sửa vai trò'
        });
    }
};
exports.suaVaiTro = suaVaiTro;
/**
 * 10. Xóa vai trò
 * Method: DELETE /api/auth/vai-tro/:id
 * Procedure: sp_XoaVaiTro
 */
const xoaVaiTro = async (req, res) => {
    try {
        const id = String(req.params.id);
        const pool = await db_1.poolPromise;
        await pool.request()
            .input('MaVaiTro', db_1.sql.Int, parseInt(id, 10))
            .execute('sp_XoaVaiTro');
        return res.status(200).json({
            success: true,
            message: 'Xóa vai trò thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi sp_XoaVaiTro:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa vai trò'
        });
    }
};
exports.xoaVaiTro = xoaVaiTro;
/**
 * 11. Gửi mã OTP xác thực qua Gmail (Đăng ký, Đổi mật khẩu, Cập nhật Email)
 * Method: POST /api/auth/send-otp
 * Procedure: sp_LuuMaOTP
 */
const guiMaOTP = async (req, res) => {
    try {
        const { email, loai_otp, ho_ten } = req.body;
        let userName = ho_ten;
        if (!email || !email.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp địa chỉ Email!'
            });
        }
        const validTypes = ['DANG_KY', 'DOI_MAT_KHAU', 'QUEN_MAT_KHAU', 'CAP_NHAT_EMAIL'];
        if (!loai_otp || !validTypes.includes(loai_otp)) {
            return res.status(400).json({
                success: false,
                message: 'Loại mã OTP không hợp lệ (DANG_KY, DOI_MAT_KHAU, QUEN_MAT_KHAU, CAP_NHAT_EMAIL)!'
            });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const pool = await db_1.poolPromise;
        // Kiểm tra nghiệp vụ theo từng loại OTP
        if (loai_otp === 'DANG_KY') {
            const checkUser = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE email = @email');
            if (checkUser.recordset && checkUser.recordset.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Địa chỉ Email này đã được đăng ký! Vui lòng chọn đăng nhập hoặc dùng email khác.'
                });
            }
        }
        else if (loai_otp === 'DOI_MAT_KHAU' || loai_otp === 'QUEN_MAT_KHAU') {
            const checkUser = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .query('SELECT TOP 1 id, ho_ten FROM Nguoi_Dung WHERE email = @email');
            if (!checkUser.recordset || checkUser.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy tài khoản nào khớp với địa chỉ Email này!'
                });
            }
            if (!userName && checkUser.recordset[0].ho_ten) {
                userName = checkUser.recordset[0].ho_ten;
            }
        }
        else if (loai_otp === 'CAP_NHAT_EMAIL') {
            const currentUserId = req.user?.id;
            const checkUser = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE email = @email');
            if (checkUser.recordset && checkUser.recordset.length > 0) {
                if (!currentUserId || checkUser.recordset[0].id !== currentUserId) {
                    return res.status(400).json({
                        success: false,
                        message: 'Địa chỉ Email này đã được sử dụng bởi một tài khoản khác!'
                    });
                }
            }
        }
        // Sinh mã OTP 6 số ngẫu nhiên
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown-ip';
        // Lưu vào CSDL SQL Server qua Stored Procedure sp_LuuMaOTP (Tích hợp kiểm tra bảo mật đa tầng)
        let dbResult;
        try {
            dbResult = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .input('ma_otp', db_1.sql.VarChar(10), otpCode)
                .input('loai_otp', db_1.sql.VarChar(50), loai_otp)
                .input('thoi_gian_phut', db_1.sql.Int, 5)
                .input('ip_gui', db_1.sql.VarChar(45), clientIp)
                .execute('sp_LuuMaOTP');
        }
        catch (argErr) {
            // Dự phòng tương thích nếu DB đang dùng sp_LuuMaOTP phiên bản cũ 4 tham số
            dbResult = await pool.request()
                .input('email', db_1.sql.VarChar(255), normalizedEmail)
                .input('ma_otp', db_1.sql.VarChar(10), otpCode)
                .input('loai_otp', db_1.sql.VarChar(50), loai_otp)
                .input('thoi_gian_phut', db_1.sql.Int, 5)
                .execute('sp_LuuMaOTP');
        }
        const otpRecord = dbResult.recordset && dbResult.recordset[0];
        // Nếu tầng CSDL phát hiện vi phạm bảo mật (spam / cooldown 60s / quá số lần cho phép) -> Chặn ngay, không gửi Gmail
        if (otpRecord && otpRecord.hop_le === 0) {
            return res.status(429).json({
                success: false,
                message: otpRecord.thong_bao || 'Yêu cầu gửi mã OTP vi phạm giới hạn an toàn!'
            });
        }
        // Kiểm tra xem dịch vụ gửi Gmail SMTP có đang BẬT hay TẮT
        const mailEnabled = await (0, emailService_1.isMailServiceEnabled)();
        if (!mailEnabled) {
            console.log(`🔑 [CHẾ ĐỘ TẮT GMAIL] Mã OTP thử nghiệm cho ${normalizedEmail}: ${otpCode}`);
            return res.status(200).json({
                success: true,
                mailDisabled: true,
                otpCode,
                message: `[Chế độ tắt Gmail] Mã OTP thử nghiệm của bạn là: ${otpCode}. Mã có hiệu lực trong 5 phút!`
            });
        }
        // Gửi mã OTP về Gmail người dùng qua nodemailer
        const sent = await (0, emailService_1.sendOtpEmail)({
            toEmail: normalizedEmail,
            otpCode,
            purpose: loai_otp,
            userName: userName || req.user?.ho_ten || 'Quý khách'
        });
        if (!sent) {
            return res.status(500).json({
                success: false,
                message: 'Không thể gửi email OTP lúc này. Vui lòng kiểm tra lại địa chỉ email hoặc kết nối mạng!'
            });
        }
        return res.status(200).json({
            success: true,
            message: `Mã OTP xác thực gồm 6 chữ số đã được gửi tới Gmail: ${normalizedEmail}. Mã có hiệu lực trong 5 phút!`
        });
    }
    catch (error) {
        console.error('Lỗi guiMaOTP:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi xử lý gửi mã OTP'
        });
    }
};
exports.guiMaOTP = guiMaOTP;
/**
 * 12. Xác thực mã OTP
 * Method: POST /api/auth/verify-otp
 * Procedure: sp_KiemTraOTP
 */
const xacThucOTP = async (req, res) => {
    try {
        const { email, ma_otp, loai_otp } = req.body;
        if (!email || !ma_otp || !loai_otp) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: Email, Mã OTP và Loại xác thực!'
            });
        }
        const normalizedEmail = email.toLowerCase().trim();
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('email', db_1.sql.VarChar(255), normalizedEmail)
            .input('ma_otp', db_1.sql.VarChar(10), String(ma_otp).trim())
            .input('loai_otp', db_1.sql.VarChar(50), loai_otp)
            .execute('sp_KiemTraOTP');
        const row = result.recordset && result.recordset[0];
        if (!row || row.hop_le !== 1) {
            return res.status(400).json({
                success: false,
                message: row?.thong_bao || 'Mã OTP không chính xác hoặc đã hết hiệu lực!'
            });
        }
        return res.status(200).json({
            success: true,
            message: row.thong_bao || 'Xác thực mã OTP thành công!'
        });
    }
    catch (error) {
        console.error('Lỗi xacThucOTP:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi xác thực mã OTP'
        });
    }
};
exports.xacThucOTP = xacThucOTP;
/**
 * 13. Đổi mật khẩu tài khoản (Hỗ trợ xác thực mã OTP qua Gmail hoặc Mật khẩu cũ)
 * Method: POST /api/auth/change-password
 * Procedure: sp_DoiMatKhau
 */
const doiMatKhau = async (req, res) => {
    try {
        const { email, ma_otp, mat_khau_cu, mat_khau_moi } = req.body;
        const targetEmail = (email || req.user?.email || '').toLowerCase().trim();
        if (!targetEmail) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp địa chỉ Email cần đổi mật khẩu!'
            });
        }
        if (!mat_khau_moi || mat_khau_moi.trim().length < 6) {
            return res.status(400).json({
                success: false,
                message: 'Mật khẩu mới phải có tối thiểu 6 ký tự!'
            });
        }
        const pool = await db_1.poolPromise;
        // Nếu có mã OTP -> Xác thực bằng OTP qua sp_KiemTraOTP
        if (ma_otp) {
            const reqLoaiOtp = req.body.loai_otp || 'QUEN_MAT_KHAU';
            let otpRes = await pool.request()
                .input('email', db_1.sql.VarChar(255), targetEmail)
                .input('ma_otp', db_1.sql.VarChar(10), String(ma_otp).trim())
                .input('loai_otp', db_1.sql.VarChar(50), reqLoaiOtp)
                .execute('sp_KiemTraOTP');
            let check = otpRes.recordset && otpRes.recordset[0];
            if ((!check || check.hop_le !== 1) && reqLoaiOtp !== 'DOI_MAT_KHAU') {
                otpRes = await pool.request()
                    .input('email', db_1.sql.VarChar(255), targetEmail)
                    .input('ma_otp', db_1.sql.VarChar(10), String(ma_otp).trim())
                    .input('loai_otp', db_1.sql.VarChar(50), 'DOI_MAT_KHAU')
                    .execute('sp_KiemTraOTP');
                check = otpRes.recordset && otpRes.recordset[0];
            }
            if (!check || check.hop_le !== 1) {
                return res.status(400).json({
                    success: false,
                    message: check?.thong_bao || 'Mã OTP xác thực không hợp lệ hoặc đã hết hạn!'
                });
            }
        }
        else if (mat_khau_cu) {
            // Xác thực bằng mật khẩu cũ nếu không có OTP
            const userRes = await pool.request()
                .input('email', db_1.sql.VarChar(255), targetEmail)
                .query('SELECT TOP 1 id, mat_khau FROM Nguoi_Dung WHERE email = @email');
            if (!userRes.recordset || userRes.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Không tìm thấy tài khoản!'
                });
            }
            const currentDbPass = userRes.recordset[0].mat_khau;
            let isOldMatch = false;
            try {
                isOldMatch = await bcryptjs_1.default.compare(mat_khau_cu, currentDbPass);
            }
            catch {
                isOldMatch = false;
            }
            if (!isOldMatch && currentDbPass === mat_khau_cu) {
                isOldMatch = true;
            }
            if (!isOldMatch) {
                return res.status(400).json({
                    success: false,
                    message: 'Mật khẩu hiện tại không chính xác!'
                });
            }
        }
        else {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp Mã OTP gửi qua Gmail hoặc Mật khẩu hiện tại!'
            });
        }
        // Mã hóa mật khẩu mới bằng bcrypt
        const salt = await bcryptjs_1.default.genSalt(10);
        const hashedPassword = await bcryptjs_1.default.hash(mat_khau_moi.trim(), salt);
        // Cập nhật qua Stored Procedure sp_DoiMatKhau
        await pool.request()
            .input('email', db_1.sql.VarChar(255), targetEmail)
            .input('mat_khau_moi', db_1.sql.VarChar(255), hashedPassword)
            .execute('sp_DoiMatKhau');
        return res.status(200).json({
            success: true,
            message: 'Đổi mật khẩu thành công! Bạn có thể sử dụng mật khẩu mới để đăng nhập.'
        });
    }
    catch (error) {
        console.error('Lỗi doiMatKhau:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi đổi mật khẩu'
        });
    }
};
exports.doiMatKhau = doiMatKhau;
/**
 * 14. Cập nhật địa chỉ Gmail mới kèm xác thực OTP
 * Method: POST /api/auth/update-email
 * Procedure: sp_CapNhatEmailNguoiDung
 */
const capNhatEmail = async (req, res) => {
    try {
        const { email_moi, ma_otp } = req.body;
        const userId = req.user?.id;
        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Vui lòng đăng nhập để thực hiện thao tác này!'
            });
        }
        if (!email_moi || !email_moi.trim() || !ma_otp) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp địa chỉ Gmail mới và Mã OTP xác thực!'
            });
        }
        const cleanEmail = email_moi.toLowerCase().trim();
        const pool = await db_1.poolPromise;
        // Xác thực mã OTP qua Stored Procedure sp_KiemTraOTP
        const otpCheck = await pool.request()
            .input('email', db_1.sql.VarChar(255), cleanEmail)
            .input('ma_otp', db_1.sql.VarChar(10), String(ma_otp).trim())
            .input('loai_otp', db_1.sql.VarChar(50), 'CAP_NHAT_EMAIL')
            .execute('sp_KiemTraOTP');
        const row = otpCheck.recordset && otpCheck.recordset[0];
        if (!row || row.hop_le !== 1) {
            return res.status(400).json({
                success: false,
                message: row?.thong_bao || 'Mã OTP không chính xác hoặc đã hết hiệu lực!'
            });
        }
        // Cập nhật email trong SQL Server qua Stored Procedure sp_CapNhatEmailNguoiDung
        const updateRes = await pool.request()
            .input('id', db_1.sql.Int, userId)
            .input('email_moi', db_1.sql.VarChar(255), cleanEmail)
            .execute('sp_CapNhatEmailNguoiDung');
        const updatedUser = updateRes.recordset && updateRes.recordset[0];
        return res.status(200).json({
            success: true,
            message: `Cập nhật địa chỉ Gmail thành công thành: ${cleanEmail}!`,
            data: updatedUser
        });
    }
    catch (error) {
        console.error('Lỗi capNhatEmail:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật Gmail'
        });
    }
};
exports.capNhatEmail = capNhatEmail;
/**
 * =====================================================================
 * 15. QUẢN LÝ CẤU HÌNH HỆ THỐNG & BẬT / TẮT CHỨC NĂNG (FEATURE FLAGS)
 * Procedures: sp_LayDanhSachCauHinh, sp_CapNhatCauHinh
 * =====================================================================
 */
// Lấy danh sách cấu hình hệ thống
const layDanhSachCauHinh = async (req, res) => {
    try {
        const pool = await db_1.poolPromise;
        const result = await pool.request().execute('sp_LayDanhSachCauHinh');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayDanhSachCauHinh:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách cấu hình hệ thống'
        });
    }
};
exports.layDanhSachCauHinh = layDanhSachCauHinh;
// Cập nhật cấu hình hệ thống (Bật / Tắt chức năng)
const capNhatCauHinh = async (req, res) => {
    try {
        const ma_cau_hinh = String(req.params.ma_cau_hinh || '').trim();
        const { gia_tri } = req.body;
        if (!ma_cau_hinh || gia_tri === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã cấu hình và giá trị cập nhật!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_cau_hinh', db_1.sql.VarChar(50), ma_cau_hinh)
            .input('gia_tri', db_1.sql.NVarChar(255), String(gia_tri))
            .execute('sp_CapNhatCauHinh');
        // Xóa cache RAM để thay đổi có hiệu lực ngay lập tức
        cacheService_1.default.del(ma_cau_hinh);
        if (ma_cau_hinh === 'GMAIL_SMTP_ENABLED') {
            const isEnabled = String(gia_tri) === '1' || String(gia_tri) === 'true';
            cacheService_1.default.set('GMAIL_SMTP_ENABLED', isEnabled, 60);
        }
        const updated = result.recordset && result.recordset[0];
        return res.status(200).json({
            success: true,
            message: `Cập nhật cấu hình [${ma_cau_hinh}] thành công!`,
            data: updated
        });
    }
    catch (error) {
        console.error('Lỗi sp_CapNhatCauHinh:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật cấu hình hệ thống'
        });
    }
};
exports.capNhatCauHinh = capNhatCauHinh;
