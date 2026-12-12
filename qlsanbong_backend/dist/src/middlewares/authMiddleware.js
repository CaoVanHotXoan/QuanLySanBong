"use strict";
/**
 * =====================================================================
 * MIDDLEWARE XÁC THỰC VÀ PHÂN QUYỀN JWT
 * =====================================================================
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorizeRoles = exports.verifyToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const dotenv_1 = __importDefault(require("dotenv"));
const db_1 = require("../config/db");
dotenv_1.default.config();
/**
 * Middleware kiểm tra và giải mã Token JWT từ Header
 */
const verifyToken = async (req, res, next) => {
    const authHeader = (req.headers['authorization'] || req.headers['Authorization']);
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            success: false,
            message: 'Không tìm thấy Token xác thực hoặc Token không hợp lệ. Vui lòng đăng nhập!'
        });
    }
    const secretKey = process.env.JWT_SECRET;
    if (!secretKey) {
        console.error('❌ Thiếu biến môi trường JWT_SECRET!');
        return res.status(500).json({
            success: false,
            message: 'Lỗi cấu hình bảo mật máy chủ.'
        });
    }
    let decoded;
    try {
        decoded = jsonwebtoken_1.default.verify(authHeader.split(' ')[1], secretKey);
    }
    catch {
        return res.status(403).json({
            success: false,
            message: 'Token đã hết hạn hoặc không hợp lệ!'
        });
    }
    try {
        const role = String(decoded.vai_tro || '').toUpperCase();
        if (role === 'CHU_SAN' || role === 'NHAN_VIEN') {
            const pool = await db_1.poolPromise;
            const result = await pool.request()
                .input('id', db_1.sql.Int, Number(decoded.id))
                .execute('sp_KiemTraTaiKhoanHoatDong');
            if (!result.recordset?.[0]?.is_active) {
                return res.status(401).json({
                    success: false,
                    message: 'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ quản trị viên.'
                });
            }
        }
        req.user = decoded;
        return next();
    }
    catch (error) {
        console.error('Lỗi xác minh trạng thái tài khoản:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Không thể xác minh trạng thái tài khoản. Vui lòng thử lại.'
        });
    }
};
exports.verifyToken = verifyToken;
/**
 * Middleware phân quyền người dùng theo vai trò (Roles)
 * @param  {...string} roles - Danh sách vai trò được phép truy cập (VD: 'ADMIN', 'NHAN_VIEN')
 */
const authorizeRoles = (...roles) => {
    const normalizedAllowed = roles.map((r) => String(r).trim().toUpperCase().replace(/\s+/g, '_'));
    return (req, res, next) => {
        const userRole = String(req.user?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
        if (!req.user || !normalizedAllowed.includes(userRole)) {
            return res.status(403).json({
                success: false,
                message: `Bạn không có quyền thực hiện hành động này. Yêu cầu quyền: [${roles.join(', ')}]`
            });
        }
        next();
    };
};
exports.authorizeRoles = authorizeRoles;
