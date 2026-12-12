/**
 * =====================================================================
 * ROUTES: XÁC THỰC & NGƯỜI DÙNG (/api/auth)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as authController from '../controllers/authController';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';
import { invisibleCaptchaGuard, otpSecurityGuard } from '../middlewares/captchaGuard';

const router: Router = express.Router();

// Đăng ký tài khoản mới (Bảo vệ bởi Captcha ngầm & Anti-Bot Guard)
router.post('/register', invisibleCaptchaGuard, authController.dangKy);

// Đăng nhập (Bảo vệ bởi Captcha ngầm & Anti-Bot Guard)
router.post('/login', invisibleCaptchaGuard, authController.dangNhap);

// Đăng nhập / Đăng ký nhanh qua Google OAuth 2.0
router.post('/google', authController.dangNhapGoogle);

// Gửi mã OTP qua Gmail (Bảo vệ chống spam/bom OTP bằng OtpSecurityGuard: Rate Limit IP + Cooldown 60s theo Email + Anti-Bot)
router.post('/send-otp', otpSecurityGuard, authController.guiMaOTP);

// Xác thực mã OTP (Chống brute-force dò mã 6 số)
router.post('/verify-otp', invisibleCaptchaGuard, authController.xacThucOTP);

// Đổi mật khẩu tài khoản
router.post('/change-password', authController.doiMatKhau);

// Cập nhật địa chỉ Gmail mới kèm xác thực mã OTP
router.post('/update-email', verifyToken, authController.capNhatEmail);

// Lấy thông tin tài khoản hiện tại (Profile / Me)
router.get('/profile', verifyToken, authController.layThongTinCaNhan);
router.get('/me', verifyToken, authController.layThongTinCaNhan);

// Lấy danh sách người dùng cho các portal đã đăng nhập
router.get('/users', verifyToken, authorizeRoles('ADMIN', 'CHU_SAN', 'NHAN_VIEN'), authController.layDanhSachNguoiDung);

// Tạo người dùng quản trị / nhân viên
router.post('/users', verifyToken, authorizeRoles('ADMIN', 'CHU_SAN'), authController.dangKy);

// Cập nhật hồ sơ của chính mình hoặc tài khoản được quản lý
router.put('/users/:id', verifyToken, authController.suaNguoiDung);

// Xóa tài khoản được quản lý
router.delete('/users/:id', verifyToken, authController.xoaNguoiDung);

// Lấy danh sách vai trò (Vai_Tro)
router.get('/vai-tro', authController.layDanhSachVaiTro);

// Thêm vai trò mới
router.post('/vai-tro', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), authController.themVaiTro);

// Cập nhật vai trò
router.put('/vai-tro/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), authController.suaVaiTro);

// Xóa vai trò
router.delete('/vai-tro/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), authController.xoaVaiTro);

// Quản lý Cấu hình hệ thống & Bật/Tắt chức năng (Dashboard Admin)
router.get('/cau-hinh', authController.layDanhSachCauHinh);
router.put('/cau-hinh/:ma_cau_hinh', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), authController.capNhatCauHinh);

export default router;
