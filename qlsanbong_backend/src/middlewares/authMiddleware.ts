/**
 * =====================================================================
 * MIDDLEWARE XÁC THỰC VÀ PHÂN QUYỀN JWT
 * =====================================================================
 */

import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { sql, poolPromise } from '../config/db';
import { AuthRequest, JwtPayload } from '../types';

dotenv.config();

/**
 * Middleware kiểm tra và giải mã Token JWT từ Header
 */
export const verifyToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = (req.headers['authorization'] || req.headers['Authorization']) as string | undefined;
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
    let decoded: JwtPayload;
    try {
        decoded = jwt.verify(authHeader.split(' ')[1], secretKey) as JwtPayload;
    } catch {
        return res.status(403).json({
            success: false,
            message: 'Token đã hết hạn hoặc không hợp lệ!'
        });
    }

    try {
        const role = String(decoded.vai_tro || '').toUpperCase();
        if (role === 'CHU_SAN' || role === 'NHAN_VIEN') {
            const pool = await poolPromise;
            const result = await pool.request()
                .input('id', sql.Int, Number(decoded.id))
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
    } catch (error: any) {
        console.error('Lỗi xác minh trạng thái tài khoản:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Không thể xác minh trạng thái tài khoản. Vui lòng thử lại.'
        });
    }
};

/**
 * Middleware phân quyền người dùng theo vai trò (Roles)
 * @param  {...string} roles - Danh sách vai trò được phép truy cập (VD: 'ADMIN', 'NHAN_VIEN')
 */
export const authorizeRoles = (...roles: string[]) => {
    const normalizedAllowed = roles.map((r) => String(r).trim().toUpperCase().replace(/\s+/g, '_'));
    return (req: AuthRequest, res: Response, next: NextFunction) => {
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
