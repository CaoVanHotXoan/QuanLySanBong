"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPlatformAdmin = exports.cleanDateForSql = exports.cleanTimeForSql = exports.checkPosFacilityAccess = void 0;
exports.resolveCustomerUserId = resolveCustomerUserId;
const db_1 = require("../../config/db");
const checkPosFacilityAccess = async (pool, userId, coSoId) => {
    const result = await pool.request()
        .input('ma_nguoi_dung', db_1.sql.Int, userId)
        .input('ma_co_so', db_1.sql.Int, coSoId)
        .execute('dbo.sp_KiemTraQuyenPOS');
    const access = result.recordset?.[0];
    return {
        allowed: Boolean(access?.duoc_truy_cap),
        reason: access?.ly_do
    };
};
exports.checkPosFacilityAccess = checkPosFacilityAccess;
const cleanTimeForSql = (val, fallback = '00:00:00') => {
    if (!val)
        return fallback;
    let s = String(val).trim();
    if (s.startsWith('24:00'))
        return '23:59:59';
    if (s.length === 5)
        return `${s}:00`;
    if (s.length === 8)
        return s;
    const match = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (match) {
        let h = parseInt(match[1], 10);
        let m = parseInt(match[2], 10);
        let sec = match[3] ? parseInt(match[3], 10) : 0;
        if (h >= 24) {
            h = 23;
            m = 59;
            sec = 59;
        }
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    }
    return fallback;
};
exports.cleanTimeForSql = cleanTimeForSql;
const cleanDateForSql = (val) => {
    if (!val)
        return new Date().toISOString().substring(0, 10);
    const s = String(val).trim().split('T')[0];
    if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length === 3) {
            if (parts[2].length === 4)
                return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            if (parts[0].length === 4)
                return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
        }
    }
    return s.substring(0, 10);
};
exports.cleanDateForSql = cleanDateForSql;
/**
 * Kiểm tra quyền Quản trị viên Sàn (Admin) để cấu hình danh mục dùng chung (như Loại Sân)
 */
const isPlatformAdmin = (user) => {
    if (!user)
        return false;
    const role = String(user.vai_tro || '').trim().toUpperCase();
    const maVaiTro = Number(user.MaVaiTro);
    return (role === 'ADMIN' ||
        role === 'QUAN_TRI_VIEN' ||
        role === 'QUANTRIVIEN' ||
        maVaiTro === 1);
};
exports.isPlatformAdmin = isPlatformAdmin;
async function resolveCustomerUserId(pool, ten_khach_hang, so_dien_thoai, fallbackId = 1) {
    const ten = (ten_khach_hang || '').trim();
    const phone = (so_dien_thoai || '').trim();
    // Nếu KHÔNG điền tên khách hàng VÀ KHÔNG điền số điện thoại -> Dùng tài khoản đang đăng nhập (fallbackId)
    if (!ten && !phone) {
        return fallbackId;
    }
    try {
        // 1. Tìm theo SĐT nếu có
        if (phone) {
            const res = await pool.request()
                .input('phone', db_1.sql.VarChar(20), phone)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE so_dien_thoai = @phone');
            if (res.recordset[0]?.id) {
                return res.recordset[0].id;
            }
        }
        // 2. Tìm theo Tên khách hàng
        if (ten) {
            const res = await pool.request()
                .input('ten', db_1.sql.NVarChar(100), ten)
                .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE ho_ten = @ten');
            if (res.recordset[0]?.id) {
                return res.recordset[0].id;
            }
        }
        // 3. Nếu chưa có trong CSDL -> Tự động thêm khách hàng mới vào bảng Nguoi_Dung
        const email = `khach_${Date.now()}_${Math.floor(Math.random() * 1000)}@khachhang.pos`;
        const insertRes = await pool.request()
            .input('ho_ten', db_1.sql.NVarChar(100), ten || `Khách ${phone}`)
            .input('email', db_1.sql.VarChar(255), email)
            .input('so_dien_thoai', db_1.sql.VarChar(15), phone || null)
            .input('MaVaiTro', db_1.sql.Int, 3)
            .query(`
                INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                OUTPUT INSERTED.id
                VALUES (@ho_ten, @email, @so_dien_thoai, @MaVaiTro)
            `);
        if (insertRes.recordset[0]?.id) {
            return insertRes.recordset[0].id;
        }
    }
    catch (err) {
        console.warn('Lỗi tự động định danh khách hàng:', err.message);
    }
    return fallbackId;
}
