import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { sql, poolPromise } from '../../config/db';
import {
    getBoundarySyncStatus,
    updateBoundarySyncConfig,
    syncAdminBoundariesFromOpenApi
} from '../../services/adminBoundarySyncService';
import { emitCmsUpdate } from '../../services/realtimeService';
import payOS from '../../config/payos';
import { AuthRequest } from '../../types';
import { hashPassword } from '../../services/authService';
import { ensureCloudinaryUrl } from '../../services/uploadService';
import {
    sendConciergeApprovedEmail,
    sendNewFacilityApprovalEmail,
    sendOwnerAccountCredentialsEmail
} from '../../services/emailService';
import {
    xuLyHetHanGoiHelper,
    createPayOSPkgLink,
    getPayOSPkgLink,
    parseNullableNumber,
    parseBoolean,
    isValidFacilityHours,
    extractCoordsFromText,
    isDemoTransferEnabled
} from './helpers';

/**
 * 11. Thêm cơ sở thể thao mới (Chủ sân / Admin)
 * POST /api/co-so
 */
export const themCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const {
            ten_co_so, dia_chi, quan_huyen, tinh_thanh,
            kinh_do, vi_do, so_dien_thoai, hinh_anh,
            gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san,
            loai_san_chinh, da_lien_ket
        } = req.body;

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

        const resolvedHinhAnh = hinh_anh ? await ensureCloudinaryUrl(String(hinh_anh).trim(), 'IMAGE') : hinh_anh;

        const pool = await poolPromise;
        const request = pool.request()
            .input('ten_co_so', sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', sql.NVarChar(255), String(dia_chi).trim())
            .input('kinh_do', sql.Decimal(11, 8), longitude)
            .input('vi_do', sql.Decimal(10, 8), latitude);

        if (quan_huyen !== undefined) request.input('quan_huyen', sql.NVarChar(100), String(quan_huyen || '').trim() || null);
        if (tinh_thanh !== undefined) request.input('tinh_thanh', sql.NVarChar(100), String(tinh_thanh || '').trim() || null);
        if (so_dien_thoai) request.input('so_dien_thoai', sql.VarChar(20), so_dien_thoai);
        if (resolvedHinhAnh) request.input('hinh_anh', sql.NVarChar(500), resolvedHinhAnh);
        if (gio_mo_cua) request.input('gio_mo_cua', sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua) request.input('gio_dong_cua', sql.VarChar(5), gio_dong_cua);
        if (tien_ich !== undefined) request.input('tien_ich', sql.NVarChar(sql.MAX), tien_ich ? (typeof tien_ich === 'string' ? tien_ich.trim() || null : JSON.stringify(tien_ich)) : null);
        if (mo_ta) request.input('mo_ta', sql.NVarChar(sql.MAX), mo_ta);
        if (ma_chu_san !== undefined) request.input('ma_chu_san', sql.Int, ownerId);
        if (loai_san_chinh !== undefined) request.input('loai_san_chinh', sql.NVarChar(100), String(loai_san_chinh || 'Bóng Đá').trim());
        if (da_lien_ket !== undefined) request.input('da_lien_ket', sql.Bit, parseBoolean(da_lien_ket));

        const result = await request.execute('sp_ThemCoSo');
        const created = result.recordset?.[0];
        emitCmsUpdate('facility');

        return res.status(201).json({
            success: true,
            data: created,
            message: 'Thêm cơ sở thể thao thành công!'
        });
    } catch (error: any) {
        console.error('Lỗi themCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm cơ sở'
        });
    }
};

/**
 * 12. Cập nhật cơ sở thể thao
 * PUT /api/co-so/:id
 */
export const suaCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const {
            ten_co_so, dia_chi, quan_huyen, tinh_thanh,
            kinh_do, vi_do, so_dien_thoai, hinh_anh,
            gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san, trang_thai,
            loai_san_chinh, da_lien_ket
        } = req.body;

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

        const resolvedHinhAnh = hinh_anh ? await ensureCloudinaryUrl(String(hinh_anh).trim(), 'IMAGE') : hinh_anh;

        const pool = await poolPromise;
        const request = pool.request()
            .input('id', sql.Int, facilityId)
            .input('ten_co_so', sql.NVarChar(150), String(ten_co_so).trim())
            .input('dia_chi', sql.NVarChar(255), String(dia_chi).trim())
            .input('kinh_do', sql.Decimal(11, 8), longitude)
            .input('vi_do', sql.Decimal(10, 8), latitude);

        if (quan_huyen !== undefined) request.input('quan_huyen', sql.NVarChar(100), String(quan_huyen || '').trim() || null);
        if (tinh_thanh !== undefined) request.input('tinh_thanh', sql.NVarChar(100), String(tinh_thanh || '').trim() || null);
        if (so_dien_thoai) request.input('so_dien_thoai', sql.VarChar(20), so_dien_thoai);
        if (resolvedHinhAnh) request.input('hinh_anh', sql.NVarChar(500), resolvedHinhAnh);
        if (gio_mo_cua) request.input('gio_mo_cua', sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua) request.input('gio_dong_cua', sql.VarChar(5), gio_dong_cua);
        if (tien_ich !== undefined) request.input('tien_ich', sql.NVarChar(sql.MAX), tien_ich ? (typeof tien_ich === 'string' ? tien_ich.trim() || null : JSON.stringify(tien_ich)) : null);
        if (mo_ta) request.input('mo_ta', sql.NVarChar(sql.MAX), mo_ta);
        if (ma_chu_san !== undefined) request.input('ma_chu_san', sql.Int, ownerId);
        if (loai_san_chinh !== undefined) request.input('loai_san_chinh', sql.NVarChar(100), String(loai_san_chinh || 'Bóng Đá').trim());
        if (da_lien_ket !== undefined) request.input('da_lien_ket', sql.Bit, parseBoolean(da_lien_ket));
        if (trang_thai !== undefined) request.input('trang_thai', sql.Bit, parseBoolean(trang_thai));

        const result = await request.execute('sp_SuaCoSo');
        emitCmsUpdate('facility');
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
    } catch (error: any) {
        console.error('Lỗi suaCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật cơ sở'
        });
    }
};

/**
 * 13. Xóa / Tạm ngừng cơ sở thể thao
 * DELETE /api/co-so/:id
 */
export const xoaCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, Number(id))
            .execute('sp_XoaCoSo');
        emitCmsUpdate('facility');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    } catch (error: any) {
        console.error('Lỗi xoaCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa cơ sở'
        });
    }
};

export const xoaVinhVienCoSoAdmin = async (req: AuthRequest, res: Response) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Mã cơ sở không hợp lệ.' });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, id)
            .execute('dbo.sp_XoaVinhVienCoSoAdmin');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    } catch (error: any) {
        console.error('Lỗi xoaVinhVienCoSoAdmin:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Không thể xóa vĩnh viễn cơ sở.'
        });
    }
};

/**
 * 14. Lấy danh sách Chủ Sân cho Dashboard Admin
 * GET /api/co-so/admin/chu-san
 */
export const layDanhSachChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (tu_khoa) request.input('tu_khoa', sql.NVarChar(100), String(tu_khoa));

        const result = await request.execute('sp_LayDanhSachChuSan');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi layDanhSachChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách chủ sân'
        });
    }
};

export const layDanhSachCoSoAdmin = async (_req: AuthRequest, res: Response) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().execute('dbo.sp_LayDanhSachCoSoAdmin');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    } catch (error: any) {
        console.error('Lỗi layDanhSachCoSoAdmin:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Không thể lấy danh sách cơ sở quản trị.'
        });
    }
};

export const layCoSoCoTheGanChuSanAdmin = async (_req: AuthRequest, res: Response) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().execute('dbo.sp_LayCoSoCoTheGanChuSanAdmin');
        return res.status(200).json({ success: true, data: result.recordset || [] });
    } catch (error: any) {
        console.error('Lỗi layCoSoCoTheGanChuSanAdmin:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Không thể tải danh sách cơ sở có thể liên kết.'
        });
    }
};

/**
 * 15. Cập nhật thông tin / trạng thái tài khoản Chủ Sân (Admin)
 * PUT /api/co-so/admin/chu-san/:id
 */
export const capNhatChuSan = async (req: AuthRequest, res: Response) => {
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

        const pool = await poolPromise;
        const request = pool.request()
            .input('id', sql.Int, id)
            .input('ho_ten', sql.NVarChar(100), ho_ten || null)
            .input('so_dien_thoai', sql.VarChar(20), so_dien_thoai || null)
            .input('dia_chi', sql.NVarChar(255), dia_chi || null)
            .input('email', sql.VarChar(255), email)
            .input('ma_vai_tro', sql.Int, ma_vai_tro ? Number(ma_vai_tro) : null)
            .input('ten_dang_nhap', sql.NVarChar(100), tenDangNhap)
            .input('mat_khau', sql.VarChar(255), matKhau ? await hashPassword(matKhau) : null);

        const result = await request.execute('sp_CapNhatTrangThaiChuSan');
        const updatedOwner = result.recordset?.[0];
        let message = updatedOwner?.message || 'Đã cập nhật thông tin tài khoản Chủ sân.';
        if (matKhau && updatedOwner?.email) {
            const emailSent = await sendOwnerAccountCredentialsEmail({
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
        } else if (matKhau) {
            message = 'Đã cập nhật tài khoản nhưng không tìm thấy Gmail để gửi mật khẩu mới.';
        }
        return res.status(200).json({
            success: true,
            data: updatedOwner,
            message
        });
    } catch (error: any) {
        console.error('Lỗi capNhatChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật chủ sân'
        });
    }
};

export const taoTaiKhoanChuSanChoCoSo = async (req: AuthRequest, res: Response) => {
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

        const pool = await poolPromise;
        const request = pool.request()
            .input('ma_co_so', sql.Int, coSoId)
            .input('ho_ten', sql.NVarChar(100), hoTen)
            .input('ten_dang_nhap', sql.NVarChar(100), username)
            .input('email', sql.VarChar(255), email)
            .input('so_dien_thoai', sql.VarChar(20), phone || null)
            .input('dia_chi', sql.NVarChar(255), address || null)
            .input('mat_khau', sql.VarChar(255), await hashPassword(password));
        if (packageId !== null) {
            request.input('ma_goi_dich_vu', sql.Int, packageId)
                .input('so_thang', sql.Int, packageMonths);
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

        const emailSent = await sendOwnerAccountCredentialsEmail({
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
    } catch (error: any) {
        console.error('Lỗi taoTaiKhoanChuSanChoCoSo:', error.message);
        return res.status(Number(error?.number) >= 50000 || error?.number === 2601 || error?.number === 2627 ? 400 : 500).json({
            success: false,
            message: error.message || 'Không thể cấp tài khoản Chủ sân cho cơ sở.'
        });
    }
};

export const taoDoiTacChuSanAdmin = async (req: AuthRequest, res: Response) => {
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

        const pool = await poolPromise;
        const request = pool.request()
            .input('ten_co_so', sql.NVarChar(150), facilityName)
            .input('dia_chi_co_so', sql.NVarChar(255), facilityAddress)
            .input('tinh_thanh', sql.NVarChar(100), province)
            .input('ho_ten', sql.NVarChar(100), ownerName)
            .input('ten_dang_nhap', sql.NVarChar(100), username)
            .input('email', sql.VarChar(255), email)
            .input('so_dien_thoai', sql.VarChar(20), phone || null)
            .input('dia_chi', sql.NVarChar(255), address || null)
            .input('mat_khau', sql.VarChar(255), await hashPassword(password));
        if (packageId !== null) {
            request.input('ma_goi_dich_vu', sql.Int, packageId)
                .input('so_thang', sql.Int, packageMonths);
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

        const emailSent = await sendOwnerAccountCredentialsEmail({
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
    } catch (error: any) {
        console.error('Lỗi taoDoiTacChuSanAdmin:', error.message);
        return res.status(Number(error?.number) >= 50000 || error?.number === 2601 || error?.number === 2627 ? 400 : 500).json({
            success: false,
            message: error.message || 'Không thể tạo đối tác và tài khoản Chủ sân.'
        });
    }
};

export const voHieuHoaChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ success: false, message: 'Tài khoản chủ sân không hợp lệ.' });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, id)
            .execute('sp_VoHieuHoaTaiKhoanChuSan_Admin');

        const io = req.app.get('io');
        if (io) io.emit('owner_claim_updated');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0],
            message: result.recordset?.[0]?.message
        });
    } catch (error: any) {
        console.error('Lỗi voHieuHoaChuSan:', error.message);
        return res.status(400).json({ success: false, message: error.message || 'Không thể vô hiệu hóa tài khoản chủ sân.' });
    }
};

/**
 * 17. Lấy danh sách Khách Hàng đặt sân của Chủ Sân (sp_LayKhachHangTheoChuSan)
 * GET /api/co-so/chu-san/khach-hang
 */
export const layKhachHangTheoChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_chu_san, ma_co_so, tu_khoa } = req.query;
        const pool = await poolPromise;
        await xuLyHetHanGoiHelper(pool, null);
        const request = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            request.input('ma_co_so', sql.Int, Number(ma_co_so));
        }
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            request.input('tu_khoa', sql.NVarChar(100), String(tu_khoa).trim());
        }
        const result = await request.execute('sp_LayKhachHangTheoChuSan');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi layKhachHangTheoChuSan:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 18. Lấy thống kê tổng quan sàn cho Admin Dashboard (sp_LayThongKeSanAdmin)
 * GET /api/co-so/admin/thong-ke
 */
export const layThongKeSanAdmin = async (req: AuthRequest, res: Response) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().execute('sp_LayThongKeSanAdmin');
        const baseStats = result.recordset?.[0] || {};

        // Doanh thu sàn (Phí sàn + Gói phần mềm) theo 7 ngày / 4 tuần / 12 tháng + Cơ cấu gói đang dùng
        const [dailyRes, weeklyRes, monthlyRes, pkgRes] = await Promise.all([
            pool.request().query(`
                WITH Days AS (
                    SELECT CAST(DATEADD(DAY, -n, CAST(GETDATE() AS DATE)) AS DATE) AS d
                    FROM (VALUES (6),(5),(4),(3),(2),(1),(0)) v(n)
                ),
                FeeAgg AS (
                    SELECT CAST(tt.ngay_thanh_toan AS DATE) AS d, SUM(ISNULL(tt.so_tien_phi_san, 0)) AS phi_san
                    FROM Thanh_Toan tt
                    WHERE tt.trang_thai_gd = 'THANH_CONG'
                      AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                      AND CAST(tt.ngay_thanh_toan AS DATE) >= DATEADD(DAY, -6, CAST(GETDATE() AS DATE))
                    GROUP BY CAST(tt.ngay_thanh_toan AS DATE)
                ),
                PkgAgg AS (
                    SELECT CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) AS d, SUM(ISNULL(dtt.so_tien, 0)) AS doanh_thu_goi
                    FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                    WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                      AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) >= DATEADD(DAY, -6, CAST(GETDATE() AS DATE))
                    GROUP BY CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE)
                )
                SELECT
                    FORMAT(Days.d, 'dd/MM') AS label,
                    ISNULL(FeeAgg.phi_san, 0) AS phiSan,
                    ISNULL(PkgAgg.doanh_thu_goi, 0) AS doanhThuGoi
                FROM Days
                LEFT JOIN FeeAgg ON FeeAgg.d = Days.d
                LEFT JOIN PkgAgg ON PkgAgg.d = Days.d
                ORDER BY Days.d ASC
            `),
            pool.request().query(`
                WITH Weeks AS (
                    SELECT
                        n,
                        DATEADD(DAY, -((DATEPART(WEEKDAY, GETDATE()) + @@DATEFIRST - 2) % 7) - (n * 7), CAST(GETDATE() AS DATE)) AS w_start,
                        DATEADD(DAY, 6 - ((DATEPART(WEEKDAY, GETDATE()) + @@DATEFIRST - 2) % 7) - (n * 7), CAST(GETDATE() AS DATE)) AS w_end
                    FROM (VALUES (3),(2),(1),(0)) v(n)
                )
                SELECT
                    CASE WHEN Weeks.n = 0 THEN N'Tuần này' ELSE CONCAT(N'Tuần -', Weeks.n) END AS label,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND CAST(tt.ngay_thanh_toan AS DATE) BETWEEN Weeks.w_start AND Weeks.w_end
                    ), 0) AS phiSan,
                    ISNULL((
                        SELECT SUM(ISNULL(dtt.so_tien, 0))
                        FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                        WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                          AND CAST(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao) AS DATE) BETWEEN Weeks.w_start AND Weeks.w_end
                    ), 0) AS doanhThuGoi
                FROM Weeks
                ORDER BY Weeks.n DESC
            `),
            pool.request().query(`
                WITH Months AS (
                    SELECT n, DATEADD(MONTH, -n, DATEFROMPARTS(YEAR(GETDATE()), MONTH(GETDATE()), 1)) AS m_start
                    FROM (VALUES (11),(10),(9),(8),(7),(6),(5),(4),(3),(2),(1),(0)) v(n)
                )
                SELECT
                    FORMAT(Months.m_start, 'MM/yy') AS label,
                    ISNULL((
                        SELECT SUM(ISNULL(tt.so_tien_phi_san, 0))
                        FROM Thanh_Toan tt
                        WHERE tt.trang_thai_gd = 'THANH_CONG'
                          AND ISNULL(tt.kenh_thu, 'SAN_THU_HO') = 'SAN_THU_HO'
                          AND YEAR(tt.ngay_thanh_toan) = YEAR(Months.m_start)
                          AND MONTH(tt.ngay_thanh_toan) = MONTH(Months.m_start)
                    ), 0) AS phiSan,
                    ISNULL((
                        SELECT SUM(ISNULL(dtt.so_tien, 0))
                        FROM Don_Thanh_Toan_Goi_Dich_Vu dtt
                        WHERE dtt.trang_thai = 'DA_THANH_TOAN'
                          AND YEAR(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao)) = YEAR(Months.m_start)
                          AND MONTH(ISNULL(dtt.ngay_thanh_toan, dtt.ngay_tao)) = MONTH(Months.m_start)
                    ), 0) AS doanhThuGoi
                FROM Months
                ORDER BY Months.m_start ASC
            `),
            pool.request().query(`
                SELECT
                    CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN 'DUNG_THU' ELSE ISNULL(g.ma_goi, 'KHAC') END AS ma_goi,
                    CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN N'Dùng thử (30 ngày)' ELSE ISNULL(g.ten_goi, N'Gói khác') END AS ten_goi,
                    COUNT(*) AS so_co_so
                FROM Co_So cs
                LEFT JOIN Goi_Dich_Vu g ON cs.ma_goi_dich_vu = g.id
                WHERE cs.trang_thai = 1
                  AND cs.ma_goi_dich_vu IS NOT NULL
                  AND (cs.ngay_het_han_goi IS NULL OR cs.ngay_het_han_goi >= GETDATE())
                GROUP BY
                    CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN 'DUNG_THU' ELSE ISNULL(g.ma_goi, 'KHAC') END,
                    CASE WHEN ISNULL(cs.la_dung_thu, 0) = 1 THEN N'Dùng thử (30 ngày)' ELSE ISNULL(g.ten_goi, N'Gói khác') END
                ORDER BY COUNT(*) DESC
            `)
        ]);

        const mapChart = (rows: any[]) =>
            (rows || []).map((r) => {
                const phiSan = Number(r.phiSan || 0);
                const doanhThuGoi = Number(r.doanhThuGoi || 0);
                return { label: String(r.label || ''), phiSan, doanhThuGoi, tongTien: phiSan + doanhThuGoi };
            });

        const pkgRows = pkgRes.recordset || [];
        const totalPkgFacilities = pkgRows.reduce((s: number, r: any) => s + Number(r.so_co_so || 0), 0);
        const pkgColors = ['#274F9D', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
        const packageDistribution = pkgRows.map((r: any, idx: number) => {
            const count = Number(r.so_co_so || 0);
            return {
                ma_goi: String(r.ma_goi || ''),
                ten_goi: String(r.ten_goi || ''),
                so_co_so: count,
                percentage: totalPkgFacilities > 0 ? Math.round((count / totalPkgFacilities) * 100) : 0,
                color: pkgColors[idx % pkgColors.length]
            };
        });

        return res.status(200).json({
            success: true,
            data: {
                ...baseStats,
                platformRevenueChart: {
                    NGAY: mapChart(dailyRes.recordset || []),
                    TUAN: mapChart(weeklyRes.recordset || []),
                    THANG: mapChart(monthlyRes.recordset || [])
                },
                packageDistribution
            }
        });
    } catch (error: any) {
        console.error('Lỗi layThongKeSanAdmin:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Bật / tắt chức năng đặt sân lịch cố định theo từng cơ sở riêng biệt
 * PUT /api/co-so/:id/lich-co-dinh
 */
export const capNhatChoPhepLichCoDinh = async (req: AuthRequest, res: Response) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { cho_phep_dat_lich_co_dinh } = req.body || {};
        if (isNaN(coSoId) || cho_phep_dat_lich_co_dinh === undefined) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật không hợp lệ.' });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_co_so', sql.Int, coSoId)
            .input('cho_phep_dat_lich_co_dinh', sql.Bit, Boolean(cho_phep_dat_lich_co_dinh) ? 1 : 0)
            .execute('dbo.sp_CapNhatChoPhepLichCoDinh');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: Boolean(cho_phep_dat_lich_co_dinh)
                ? 'Đã bật đặt sân cố định (Lịch Tháng) cho cơ sở này!'
                : 'Đã tắt đặt sân cố định (Lịch Tháng) cho cơ sở này!'
        });
    } catch (error: any) {
        console.error('Lỗi capNhatChoPhepLichCoDinh:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Cập nhật cấu hình bật/tắt & chính sách Hủy sân / Đổi sân theo từng cơ sở
 * PUT /api/co-so/:id/chinh-sach-huy-doi
 */
export const capNhatChinhSachHuyDoiCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        if (isNaN(coSoId)) {
            return res.status(400).json({ success: false, message: 'ID cơ sở không hợp lệ.' });
        }

        const {
            cho_phep_huy_san = true,
            cho_phep_doi_san = true,
            gio_huy_hoan_100 = 5,
            ty_le_hoan_som = 100,
            gio_huy_hoan_mot_phan = 1,
            ty_le_hoan_muon = 50,
            phut_toi_thieu_doi_san = 30,
            so_lan_doi_toi_da = 1,
            chinh_sach_huy_doi = null
        } = req.body || {};

        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_co_so', sql.Int, coSoId)
            .input('cho_phep_huy_san', sql.Bit, Boolean(cho_phep_huy_san) ? 1 : 0)
            .input('cho_phep_doi_san', sql.Bit, Boolean(cho_phep_doi_san) ? 1 : 0)
            .input('gio_huy_hoan_100', sql.Int, Math.max(0, parseInt(String(gio_huy_hoan_100), 10) || 0))
            .input('ty_le_hoan_som', sql.Int, Math.min(100, Math.max(0, parseInt(String(ty_le_hoan_som), 10) || 0)))
            .input('gio_huy_hoan_mot_phan', sql.Int, Math.max(0, parseInt(String(gio_huy_hoan_mot_phan), 10) || 0))
            .input('ty_le_hoan_muon', sql.Int, Math.min(100, Math.max(0, parseInt(String(ty_le_hoan_muon), 10) || 0)))
            .input('phut_toi_thieu_doi_san', sql.Int, Math.max(0, parseInt(String(phut_toi_thieu_doi_san), 10) || 0))
            .input('so_lan_doi_toi_da', sql.Int, Math.max(1, parseInt(String(so_lan_doi_toi_da), 10) || 1))
            .input('chinh_sach_huy_doi', sql.NVarChar(sql.MAX), chinh_sach_huy_doi ? String(chinh_sach_huy_doi).trim() : null)
            .execute('dbo.sp_CapNhatChinhSachHuyDoiCoSo');

        const updatedPolicy = result.recordset?.[0] || null;
        emitCmsUpdate('facility', {
            ma_co_so: coSoId,
            policy: updatedPolicy,
        });

        return res.status(200).json({
            success: true,
            data: updatedPolicy,
            message: 'Đã cập nhật chính sách Hủy sân & Đổi sân cho cơ sở!'
        });
    } catch (error: any) {
        console.error('Lỗi capNhatChinhSachHuyDoiCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * Bật / tắt hiển thị cơ sở trên web & bản đồ
 * PUT /api/co-so/:id/trang-thai-hien-thi
 */
export const capNhatTrangThaiHienThiCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { trang_thai } = req.body || {};
        if (isNaN(coSoId) || trang_thai === undefined) {
            return res.status(400).json({ success: false, message: 'Dữ liệu cập nhật không hợp lệ.' });
        }

        const nextStatus = Boolean(Number(trang_thai) || trang_thai === true);
        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_co_so', sql.Int, coSoId)
            .input('trang_thai', sql.Bit, nextStatus ? 1 : 0)
            .execute('dbo.sp_CapNhatTrangThaiHienThiCoSo');

        emitCmsUpdate('facility', { ma_co_so: coSoId });

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || null,
            message: nextStatus
                ? 'Đã bật hiển thị cơ sở trên web & bản đồ!'
                : 'Đã ẩn cơ sở khỏi web & bản đồ!'
        });
    } catch (error: any) {
        console.error('Lỗi capNhatTrangThaiHienThiCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
