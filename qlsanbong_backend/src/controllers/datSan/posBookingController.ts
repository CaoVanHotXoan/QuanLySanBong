import { Request, Response } from 'express';
import { sql, poolPromise } from '../../config/db';
import { AuthRequest } from '../../types';
import memoryCache from '../../services/cacheService';
import * as datSanService from '../../services/datSanService';
import payOS from '../../config/payos';
import * as emailService from '../../services/emailService';
import { checkPosFacilityAccess, cleanTimeForSql, cleanDateForSql, resolveCustomerUserId } from './helpers';

/**
 * Thêm Đơn Đặt Sân (Admin Dashboard)
 * Method: POST /api/dat-san/don-dat-thanh-toan
 * Procedure: sp_ThemDonDatVaThanhToan
 */
export const themDonDatVaThanhToan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, ten_khach_hang, so_dien_thoai, ma_voucher, tien_giam_gia, thu_ho_web } = req.body;

        const pool = await poolPromise;
        if (String(req.originalUrl || req.path).includes('/pos/')) {
            const requestedCoSoId = parseInt(String(req.body.ma_co_so || ''), 10);
            if (!req.user?.id || !Number.isInteger(requestedCoSoId) || requestedCoSoId <= 0) {
                return res.status(400).json({ success: false, message: 'Vui lòng đăng nhập và chọn cơ sở hợp lệ để thu tiền tại quầy.' });
            }
            const pitchRes = await pool.request()
                .input('ma_san', sql.Int, parseInt(String(ma_san), 10))
                .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
            if (Number(pitchRes.recordset?.[0]?.ma_co_so) !== requestedCoSoId) {
                return res.status(403).json({ success: false, message: 'Sân không thuộc cơ sở đang được chọn.' });
            }
            const access = await checkPosFacilityAccess(pool, Number(req.user.id), requestedCoSoId);
            if (!access.allowed) {
                return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
            }
        }
        const trang_thai_chuan = (trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan')
            ? 'DA_THANH_TOAN'
            : (trang_thai === 'DA_COC' ? 'DA_COC' : (trang_thai === 'CHO_THANH_TOAN' ? 'CHO_THANH_TOAN' : (trang_thai || 'DA_COC')));
        const phuong_thuc_chuan = (phuong_thuc === 'CHUYEN_KHOAN') ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const tien_san_val = parseFloat(tien_san) || parseFloat(tong_tien) || 0;
        const tong_tien_val = parseFloat(tong_tien) || tien_san_val;
        
        let so_tien_val = 0;
        let loai_tt_val: string | null = null;
        if (trang_thai_chuan === 'DA_THANH_TOAN') {
            loai_tt_val = 'TRA_HET';
            so_tien_val = (so_tien !== undefined && so_tien !== null && parseFloat(so_tien) > 0) ? parseFloat(so_tien) : tong_tien_val;
        } else if (trang_thai_chuan === 'DA_COC') {
            loai_tt_val = 'DAT_COC';
            so_tien_val = (so_tien !== undefined && so_tien !== null && parseFloat(so_tien) > 0) ? parseFloat(so_tien) : Math.round(tong_tien_val * 0.3);
        } else {
            loai_tt_val = null;
            so_tien_val = 0;
        }

        const ngay_da_clean = cleanDateForSql(ngay_da);
        const gio_bd_clean = cleanTimeForSql(gio_bat_dau, '17:00:00');
        const gio_kt_clean = cleanTimeForSql(gio_ket_thuc, '18:30:00');

        // Phân giải mã người dùng: Nếu có điền tên/SĐT khách -> Lưu theo khách đó. Nếu không điền -> Lưu theo tài khoản đang đăng nhập
        const rawNote = typeof ghi_chu === 'string' ? ghi_chu : '';
        const tenKhach = (ten_khach_hang ? String(ten_khach_hang).trim() : '')
            || (rawNote.includes('Khách:') ? rawNote.replace('Khách:', '').split('-')[0].trim() : '');
        const phoneFromNote = rawNote.includes('Khách:') && rawNote.includes('-')
            ? rawNote.split('-')[1].trim().replace(/[^0-9+]/g, '')
            : '';
        const sdtKhach = (so_dien_thoai ? String(so_dien_thoai).trim() : phoneFromNote).slice(0, 20);
        const tenKhachSafe = tenKhach ? tenKhach.slice(0, 100) : null;
        const finalUserId = await resolveCustomerUserId(pool, tenKhachSafe || '', sdtKhach, parseInt(ma_nguoi_dung, 10) || req.user?.id || 1);

        const result = await pool.request()
            .input('ma_nguoi_dung', sql.Int, parseInt(ma_nguoi_dung, 10) || req.user?.id || 1)
            .input('ma_san', sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', sql.Date, ngay_da_clean)
            .input('gio_bat_dau', sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', sql.VarChar(8), gio_kt_clean)
            .input('tien_san', sql.Decimal(10, 2), tien_san_val)
            .input('tong_tien', sql.Decimal(10, 2), tong_tien_val)
            .input('phuong_thuc', sql.VarChar(20), phuong_thuc_chuan)
            .input('trang_thai', sql.VarChar(30), trang_thai_chuan)
            .input('ghi_chu', sql.NVarChar(sql.MAX), ghi_chu || null)
            .input('loai_thanh_toan', sql.VarChar(20), loai_tt_val)
            .input('so_tien', sql.Decimal(10, 2), so_tien_val)
            .input('trang_thai_gd', sql.VarChar(20), (trang_thai_chuan === 'DA_THANH_TOAN' || trang_thai_chuan === 'DA_COC') ? 'THANH_CONG' : (trang_thai_gd === 'CHO_XU_LY' ? 'DANG_CHO' : (trang_thai_gd || 'DANG_CHO')))
            .input('ten_khach_hang', sql.NVarChar(100), tenKhachSafe)
            .input('so_dien_thoai', sql.VarChar(20), sdtKhach || null)
            .input('ma_voucher', sql.VarChar(30), ma_voucher || null)
            .input('tien_giam_gia', sql.Decimal(10, 2), tien_giam_gia ? parseFloat(tien_giam_gia) : 0)
            .input('thu_ho_web', sql.Bit, thu_ho_web === true || thu_ho_web === 1)
            .execute('sp_ThemDonDatVaThanhToan');

        const orderData = result.recordset[0];
        const orderId = orderData?.id;

        if (orderId && Array.isArray(req.body.dich_vu_list) && req.body.dich_vu_list.length > 0) {
            for (const item of req.body.dich_vu_list) {
                if (item.ma_dich_vu && Number(item.so_luong) > 0) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, parseInt(orderId, 10))
                            .input('ma_dich_vu', sql.Int, parseInt(item.ma_dich_vu, 10))
                            .input('so_luong', sql.Int, parseInt(item.so_luong, 10))
                            .execute('sp_ThemDichVu');
                    } catch (e: any) {
                        console.warn('Lỗi thêm dịch vụ kèm đơn:', e.message);
                    }
                }
            }
            memoryCache.delPrefix('danh_sach_dich_vu');
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }

        return res.status(201).json({
            success: true,
            message: 'Thêm đơn đặt sân thành công!',
            data: orderData
        });
    } catch (error: any) {
        console.error('Lỗi sp_ThemDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thêm đơn đặt sân'
        });
    }
};

/**
 * Sửa Đơn Đặt Sân
 * Method: PUT /api/dat-san/don-dat-thanh-toan/:id
 * Procedure: sp_SuaDonDatVaThanhToan
 */
export const suaDonDatVaThanhToan = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const parsedId = parseInt(id, 10);
        if (isNaN(parsedId) || parsedId > 2147483647 || parsedId < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const { ma_san, ma_nguoi_dung, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, ten_khach_hang, so_dien_thoai, ma_voucher, tien_giam_gia, thu_ho_web } = req.body;

        const pool = await poolPromise;
        const isPosUpdate = String(req.originalUrl || req.path).includes('/pos/');
        if (isPosUpdate) {
            if (!req.user?.id) {
                return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để ghi nhận thanh toán tại quầy.' });
            }
            const requestedCoSoId = parseInt(String(req.body.ma_co_so || ''), 10);
            const pitchId = parseInt(String(ma_san || ''), 10);
            const pitchRes = await pool.request()
                .input('ma_san', sql.Int, pitchId)
                .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
            if (!Number.isInteger(requestedCoSoId) || requestedCoSoId <= 0 ||
                Number(pitchRes.recordset?.[0]?.ma_co_so) !== requestedCoSoId) {
                return res.status(403).json({ success: false, message: 'Sân không thuộc cơ sở đang được chọn.' });
            }
            const access = await checkPosFacilityAccess(pool, Number(req.user.id), requestedCoSoId);
            if (!access.allowed) {
                return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
            }
        }
        const phuong_thuc_chuan = phuong_thuc ? ((phuong_thuc === 'CHUYEN_KHOAN') ? 'CHUYEN_KHOAN' : 'TIEN_MAT') : 'TIEN_MAT';
        const trang_thai_chuan = (trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan')
            ? 'DA_THANH_TOAN'
            : (trang_thai === 'DA_COC' ? 'DA_COC' : (trang_thai === 'CHO_THANH_TOAN' ? 'CHO_THANH_TOAN' : (trang_thai || 'DA_COC')));
        const tien_san_val = tien_san !== undefined ? parseFloat(tien_san) : null;
        const tong_tien_val = tong_tien !== undefined ? parseFloat(tong_tien) : null;
        
        let loai_tt_val = loai_thanh_toan;
        let so_tien_val = so_tien !== undefined ? parseFloat(so_tien) : null;
        if (trang_thai_chuan === 'DA_THANH_TOAN') {
            loai_tt_val = 'TRA_HET';
            if (so_tien_val === null || isNaN(so_tien_val)) so_tien_val = tong_tien_val;
        } else if (trang_thai_chuan === 'DA_COC') {
            loai_tt_val = 'DAT_COC';
            if (so_tien_val === null || isNaN(so_tien_val)) so_tien_val = tong_tien_val ? Math.round(tong_tien_val * 0.3) : null;
        } else if (trang_thai_chuan === 'CHO_THANH_TOAN') {
            loai_tt_val = null;
            so_tien_val = 0;
        }

        const ngay_da_clean = cleanDateForSql(ngay_da);
        const gio_bd_clean = cleanTimeForSql(gio_bat_dau, '17:00:00');
        const gio_kt_clean = cleanTimeForSql(gio_ket_thuc, '18:30:00');

        const rawNote = typeof ghi_chu === 'string' ? ghi_chu : '';
        const tenKhach = (ten_khach_hang ? String(ten_khach_hang).trim() : '')
            || (rawNote.includes('Khách:') ? rawNote.replace('Khách:', '').split('-')[0].trim() : '');
        const phoneFromNote = rawNote.includes('Khách:') && rawNote.includes('-')
            ? rawNote.split('-')[1].trim().replace(/[^0-9+]/g, '')
            : '';
        const sdtKhach = (so_dien_thoai ? String(so_dien_thoai).trim() : phoneFromNote).slice(0, 20);
        const tenKhachSafe = tenKhach ? tenKhach.slice(0, 100) : null;

        const result = await pool.request()
            .input('id', sql.Int, parsedId)
            .input('ma_nguoi_dung', sql.Int, ma_nguoi_dung ? parseInt(ma_nguoi_dung, 10) : (req.user?.id || 1))
            .input('ma_san', sql.Int, ma_san ? parseInt(ma_san, 10) : null)
            .input('ngay_da', sql.Date, ngay_da_clean)
            .input('gio_bat_dau', sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', sql.VarChar(8), gio_kt_clean)
            .input('tien_san', sql.Decimal(10, 2), tien_san_val)
            .input('tong_tien', sql.Decimal(10, 2), tong_tien_val)
            .input('phuong_thuc', sql.VarChar(20), phuong_thuc_chuan)
            .input('trang_thai', sql.VarChar(30), trang_thai_chuan)
            .input('ghi_chu', sql.NVarChar(sql.MAX), ghi_chu || null)
            .input('loai_thanh_toan', sql.VarChar(20), loai_tt_val)
            .input('so_tien', sql.Decimal(10, 2), so_tien_val)
            .input('trang_thai_gd', sql.VarChar(20), (trang_thai_chuan === 'DA_THANH_TOAN' || trang_thai_chuan === 'DA_COC') ? 'THANH_CONG' : (trang_thai_gd === 'CHO_XU_LY' ? 'DANG_CHO' : (trang_thai_gd || 'DANG_CHO')))
            .input('ten_khach_hang', sql.NVarChar(100), tenKhachSafe)
            .input('so_dien_thoai', sql.VarChar(20), sdtKhach || null)
            .input('ma_voucher', sql.VarChar(30), ma_voucher || null)
            .input('tien_giam_gia', sql.Decimal(10, 2), tien_giam_gia ? parseFloat(tien_giam_gia) : 0)
            .input('kenh_thu', sql.VarChar(20), isPosUpdate ? 'TAI_SAN' : null)
            .input('thu_ho_web', sql.Bit, isPosUpdate || thu_ho_web === undefined || thu_ho_web === null ? null : (thu_ho_web === true || thu_ho_web === 1))
            .execute('sp_SuaDonDatVaThanhToan');

        if (Array.isArray(req.body.dich_vu_list)) {
            // Lấy danh sách dịch vụ hiện có của đơn
            let currentServices: any[] = [];
            try {
                const existingDetailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
                currentServices = (existingDetailsRes.recordset || []).filter((d: any) => d.ma_don_dat === parseInt(id, 10));
            } catch (e: any) {
                console.warn('Lỗi lấy chi tiết dịch vụ cũ:', e.message);
            }

            const newServiceIds = new Set(req.body.dich_vu_list.map((item: any) => parseInt(item.ma_dich_vu, 10)));

            // Xóa các dịch vụ cũ không còn trong danh sách mới (hoặc đã xóa hết)
            for (const oldSvc of currentServices) {
                if (!newServiceIds.has(oldSvc.ma_dich_vu)) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, parseInt(id, 10))
                            .input('ma_dich_vu', sql.Int, parseInt(oldSvc.ma_dich_vu, 10))
                            .input('so_luong_moi', sql.Int, 0)
                            .execute('sp_CapNhatDichVuDonDat');
                    } catch (e: any) {
                        console.warn('Lỗi xóa dịch vụ cũ:', e.message);
                    }
                }
            }

            // Cập nhật hoặc thêm dịch vụ mới
            for (const item of req.body.dich_vu_list) {
                if (item.ma_dich_vu) {
                    try {
                        await pool.request()
                            .input('ma_don_dat', sql.Int, parseInt(id, 10))
                            .input('ma_dich_vu', sql.Int, parseInt(item.ma_dich_vu, 10))
                            .input('so_luong_moi', sql.Int, parseInt(item.so_luong || 0, 10))
                            .execute('sp_CapNhatDichVuDonDat');
                    } catch (e: any) {
                        console.warn('Lỗi cập nhật dịch vụ kèm đơn:', e.message);
                    }
                }
            }
            memoryCache.delPrefix('danh_sach_dich_vu');
        }

        // Lấy lại đơn đặt sau khi đã cập nhật dịch vụ từ CSDL SQL Server
        let finalData = result.recordset?.[0];
        try {
            const freshBooking = await pool.request()
                .input('id', sql.Int, parseInt(id, 10))
                .query(`
                    SELECT 
                        d.id, d.ma_san, sb.ten_san, ls.ten_loai, d.ma_nguoi_dung,
                        nd.ho_ten AS ten_khach_hang, nd.so_dien_thoai, d.ngay_da,
                        CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                        CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc,
                        d.tien_san, d.tong_tien, d.phuong_thuc, d.ghi_chu, d.trang_thai, d.ngay_tao
                    FROM Don_Dat_San d
                    INNER JOIN San_Bong sb ON d.ma_san = sb.id
                    INNER JOIN Loai_San ls ON sb.ma_loai_san = ls.id
                    INNER JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                    WHERE d.id = @id
                `);
            if (freshBooking.recordset && freshBooking.recordset.length > 0) {
                finalData = freshBooking.recordset[0];
            }
        } catch (fetchErr: any) {
            console.warn('Lỗi đọc lại đơn sau sửa:', fetchErr.message);
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (trang_thai_chuan === 'DA_THANH_TOAN') {
                io.emit('payment_success', {
                    id,
                    ma_don_dat: id,
                    ten_khach_hang: tenKhach,
                    so_tien: finalData?.tong_tien || tong_tien_val
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Cập nhật đơn đặt sân thành công!',
            data: finalData
        });
    } catch (error: any) {
        console.error('Lỗi sp_SuaDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi sửa đơn đặt sân'
        });
    }
};

/**
 * Xóa Đơn Đặt Sân & Thanh Toán
 * Method: DELETE /api/dat-san/don-dat-thanh-toan/:id
 * Procedure: sp_XoaDonDatVaThanhToan
 */
export const xoaDonDatVaThanhToan = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const parsedId = parseInt(id, 10);
        if (isNaN(parsedId) || parsedId > 2147483647 || parsedId < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const pool = await poolPromise;
        await pool.request()
            .input('id', sql.Int, parsedId)
            .execute('sp_XoaDonDatVaThanhToan');

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }

        return res.status(200).json({
            success: true,
            message: 'Xóa đơn đặt sân thành công!'
        });
    } catch (error: any) {
        console.error('Lỗi sp_XoaDonDatVaThanhToan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xóa đơn đặt sân'
        });
    }
};

/**
 * 23. Xác nhận vào sân / Đưa đơn vào sân đang đá
 * Method: POST /api/dat-san/vao-san/:id
 */
export const vaoSan = async (req: AuthRequest, res: Response) => {
    try {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id) || id > 2147483647 || id < -2147483648) {
            return res.status(400).json({
                success: false,
                message: 'ID đơn đặt không hợp lệ'
            });
        }
        const { trang_thai } = req.body;
        const pool = await poolPromise;
        const newStatus = trang_thai || 'DANG_DA';

        try {
            await pool.request()
                .input('id', sql.Int, id)
                .input('trang_thai', sql.VarChar(20), newStatus)
                .execute('sp_XacNhanVaoSan');
        } catch (procErr: any) {
            console.warn('Fallback sang query trực tiếp khi chưa có thủ tục:', procErr.message);
            await pool.request()
                .input('id', sql.Int, id)
                .input('trang_thai', sql.VarChar(20), newStatus)
                .query(`
                    UPDATE Don_Dat_San 
                    SET da_vao_san = 1, 
                        gio_vao_san = CONVERT(TIME, GETDATE()),
                        trang_thai = @trang_thai
                    WHERE id = @id
                `);
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }

        return res.status(200).json({
            success: true,
            message: 'Xác nhận vào sân thành công!',
            data: { id, da_vao_san: 1, trang_thai: newStatus }
        });
    } catch (error: any) {
        console.error('Lỗi khi xác nhận vào sân:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận vào sân'
        });
    }
};

/**
 * 24. Kiểm tra khả năng gia hạn thêm thời gian đá cho sân đang đá
 * Method: POST /api/dat-san/kiem-tra-gia-han
 * Procedure: sp_KiemTraVaGiaHanSan
 */
export const kiemTraGiaHan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_don_dat, so_phut_them, gio_ket_thuc_moi } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({ success: false, message: 'Vui lòng cung cấp ma_don_dat!' });
        }

        const pool = await poolPromise;
        const request = pool.request()
            .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
            .input('so_phut_them', sql.Int, so_phut_them ? parseInt(so_phut_them, 10) : 30)
            .input('xac_nhan_gia_han', sql.Bit, 0);

        if (gio_ket_thuc_moi) {
            request.input('gio_ket_thuc_moi', sql.VarChar(8), gio_ket_thuc_moi.length === 5 ? `${gio_ket_thuc_moi}:00` : gio_ket_thuc_moi);
        } else {
            request.input('gio_ket_thuc_moi', sql.VarChar(8), null);
        }

        const result = await request.execute('sp_KiemTraVaGiaHanSan');
        const checkInfo = result.recordsets[0]?.[0];
        const alternativePitches = result.recordsets[1] || [];

        return res.status(200).json({
            success: true,
            data: {
                ...checkInfo,
                san_thay_the: alternativePitches
            }
        });
    } catch (error: any) {
        console.error('Lỗi kiemTraGiaHan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kiểm tra gia hạn sân'
        });
    }
};

/**
 * 25. Xác nhận gia hạn thêm thời gian đá cho sân đang đá
 * Method: POST /api/dat-san/xac-nhan-gia-han
 * Procedure: sp_KiemTraVaGiaHanSan
 */
export const xacNhanGiaHan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_don_dat, ma_co_so, so_phut_them, gio_ket_thuc_moi, da_thanh_toan_luon, phuong_thuc } = req.body;
        if (!ma_don_dat || !req.user?.id) {
            return res.status(400).json({ success: false, message: 'Vui lòng đăng nhập và cung cấp ma_don_dat!' });
        }

        const pool = await poolPromise;
        const coSoId = parseInt(String(ma_co_so || ''), 10);
        const bookingRes = await pool.request()
            .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
            .query(`
                SELECT s.ma_co_so
                FROM Don_Dat_San d
                LEFT JOIN San s ON s.id = d.ma_san
                WHERE d.id = @ma_don_dat
            `);
        if (!Number.isInteger(coSoId) || Number(bookingRes.recordset?.[0]?.ma_co_so) !== coSoId) {
            return res.status(403).json({ success: false, message: 'Đơn đặt sân không thuộc cơ sở đang được chọn.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }

        const request = pool.request()
            .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
            .input('so_phut_them', sql.Int, so_phut_them ? parseInt(so_phut_them, 10) : 30)
            .input('xac_nhan_gia_han', sql.Bit, 1);

        if (gio_ket_thuc_moi) {
            request.input('gio_ket_thuc_moi', sql.VarChar(8), gio_ket_thuc_moi.length === 5 ? `${gio_ket_thuc_moi}:00` : gio_ket_thuc_moi);
        } else {
            request.input('gio_ket_thuc_moi', sql.VarChar(8), null);
        }

        const result = await request.execute('sp_KiemTraVaGiaHanSan');
        const updateInfo = result.recordsets[0]?.[0];

        if (!updateInfo || updateInfo.co_the_gia_han === 0) {
            return res.status(400).json({
                success: false,
                message: updateInfo?.thong_bao || 'Sân đã bị trùng lịch, không thể gia hạn trực tiếp!',
                data: {
                    ...updateInfo,
                    san_thay_the: result.recordsets[1] || []
                }
            });
        }

        // Ghi nhận khoản gia hạn vào doanh thu trực tiếp của cơ sở.
        if (da_thanh_toan_luon && updateInfo.tien_san_them > 0) {
            await pool.request()
                .input('ma_don_dat', sql.Int, parseInt(ma_don_dat, 10))
                .input('ma_co_so', sql.Int, coSoId)
                .input('phuong_thuc', sql.VarChar(20), phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT')
                .input('so_tien', sql.Decimal(10, 2), Number(updateInfo.tien_san_them))
                .input('ma_giao_dich', sql.VarChar(100), `GD_GIAHAN_${ma_don_dat}_${Date.now()}`)
                .input('cap_nhat_trang_thai_don', sql.Bit, 0)
                .execute('dbo.sp_GhiNhanThanhToanPOS');
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }

        return res.status(200).json({
            success: true,
            message: updateInfo.thong_bao || 'Gia hạn thời gian đá sân thành công!',
            data: updateInfo
        });
    } catch (error: any) {
        console.error('Lỗi xacNhanGiaHan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi xác nhận gia hạn sân'
        });
    }
};

/**
 * 26. Chuyển khách sang sân khác đá tiếp (khi sân cũ hết lịch)
 * Method: POST /api/dat-san/chuyen-san-da-tiep
 * Procedure: sp_ChuyenSanDaTiep
 */
export const chuyenSanDaTiep = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_don_cu, ma_san_moi, gio_bat_dau, gio_ket_thuc, phuong_thuc, so_tien } = req.body;
        if (!req.user?.id || !ma_don_cu || !ma_san_moi || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng đăng nhập và cung cấp đầy đủ thông tin sân cần chuyển!'
            });
        }

        const pool = await poolPromise;
        const coSoRes = await pool.request()
            .input('ma_san', sql.Int, parseInt(ma_san_moi, 10))
            .query('SELECT ma_co_so FROM San WHERE id = @ma_san');
        const coSoId = Number(coSoRes.recordset?.[0]?.ma_co_so);
        if (!coSoId) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy cơ sở của sân mới.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const gio_bd_clean = gio_bat_dau.length === 5 ? `${gio_bat_dau}:00` : gio_bat_dau;
        const gio_kt_clean = gio_ket_thuc.length === 5 ? `${gio_ket_thuc}:00` : gio_ket_thuc;
        const phuong_thuc_chuan = phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const so_tien_val = so_tien ? parseFloat(so_tien) : 0;

        const result = await pool.request()
            .input('ma_don_cu', sql.Int, parseInt(ma_don_cu, 10))
            .input('ma_san_moi', sql.Int, parseInt(ma_san_moi, 10))
            .input('gio_bat_dau', sql.VarChar(8), gio_bd_clean)
            .input('gio_ket_thuc', sql.VarChar(8), gio_kt_clean)
            .input('phuong_thuc', sql.VarChar(20), phuong_thuc_chuan)
            .input('loai_thanh_toan', sql.VarChar(20), so_tien_val > 0 ? 'TRA_HET' : 'DAT_COC')
            .input('so_tien', sql.Decimal(10, 2), so_tien_val)
            .execute('sp_ChuyenSanDaTiep');

        const newBooking = result.recordset[0];

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('pitch_updated');
        }

        return res.status(201).json({
            success: true,
            message: `Chuyển khách sang ${newBooking?.ten_san || 'sân mới'} đá thêm thành công! Đã tạo hóa đơn mới #${newBooking?.id}.`,
            data: newBooking
        });
    } catch (error: any) {
        console.error('Lỗi chuyenSanDaTiep:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi chuyển khách sang sân khác đá tiếp'
        });
    }
};

/**
 * 27. Bán lẻ dịch vụ / nước uống tại quầy (Không cần đặt sân)
 * Method: POST /api/dat-san/ban-le-dich-vu
 * Procedure: sp_BanLeDichVu
 */
export const banLeDichVu = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_co_so, ten_khach_hang, so_dien_thoai, phuong_thuc, ghi_chu, dich_vu_list, da_thanh_toan } = req.body;
        if (!req.user?.id || !Array.isArray(dich_vu_list) || dich_vu_list.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng đăng nhập và chọn ít nhất 1 dịch vụ / món nước để bán lẻ!'
            });
        }

        const pool = await poolPromise;
        const coSoId = parseInt(String(ma_co_so || ''), 10);
        if (!Number.isInteger(coSoId) || coSoId <= 0) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở bán hàng.' });
        }
        const access = await checkPosFacilityAccess(pool, Number(req.user.id), coSoId);
        if (!access.allowed) {
            return res.status(403).json({ success: false, message: access.reason || 'Bạn không có quyền sử dụng POS tại cơ sở này.' });
        }
        const phuong_thuc_chuan = phuong_thuc === 'CHUYEN_KHOAN' ? 'CHUYEN_KHOAN' : 'TIEN_MAT';
        const trang_thai_chuan = (da_thanh_toan === false || da_thanh_toan === 0) ? 'CHO_THANH_TOAN' : 'DA_THANH_TOAN';

        // 1. Tạo đơn bán lẻ (ma_san NULL)
        const orderRes = await pool.request()
            .input('ma_nguoi_dung', sql.Int, req.user?.id || 1)
            .input('ten_khach_hang', sql.NVarChar(100), ten_khach_hang || 'Khách lẻ quầy')
            .input('so_dien_thoai', sql.VarChar(20), so_dien_thoai || null)
            .input('phuong_thuc', sql.VarChar(20), phuong_thuc_chuan)
            .input('ghi_chu', sql.NVarChar(sql.MAX), ghi_chu || 'Bán lẻ dịch vụ / nước uống tại quầy')
            .input('trang_thai', sql.VarChar(20), 'CHO_THANH_TOAN')
            .execute('sp_BanLeDichVu');

        const newOrder = orderRes.recordset[0];
        const ma_don_dat = newOrder.id;

        // 2. Thêm từng dịch vụ vào Chi_Tiet_Dich_Vu và trừ kho
        let tongTienDv = 0;
        for (const item of dich_vu_list) {
            const dvId = parseInt(item.ma_dich_vu || item.id, 10);
            const sl = parseInt(item.so_luong, 10) || 1;
            if (dvId && sl > 0) {
                try {
                    const dvItemRes = await pool.request()
                        .input('ma_don_dat', sql.Int, ma_don_dat)
                        .input('ma_dich_vu', sql.Int, dvId)
                        .input('so_luong', sql.Int, sl)
                        .execute('sp_ThemDichVu');
                    if (dvItemRes.recordset?.[0]?.tong_tien_don_moi) {
                        tongTienDv = parseFloat(dvItemRes.recordset[0].tong_tien_don_moi);
                    }
                } catch (dvErr: any) {
                    console.warn(`Lỗi thêm dịch vụ #${dvId} vào đơn bán lẻ:`, dvErr.message);
                }
            }
        }

        // 3. Nếu thanh toán ngay -> Lưu vào Thanh_Toan
        if (trang_thai_chuan === 'DA_THANH_TOAN' && tongTienDv > 0) {
            await pool.request()
                .input('ma_don_dat', sql.Int, ma_don_dat)
                .input('ma_co_so', sql.Int, coSoId)
                .input('phuong_thuc', sql.VarChar(20), phuong_thuc_chuan)
                .input('so_tien', sql.Decimal(10, 2), tongTienDv)
                .input('ma_giao_dich', sql.VarChar(100), `GD_BANLE_${ma_don_dat}_${Date.now()}`)
                .input('cap_nhat_trang_thai_don', sql.Bit, 1)
                .execute('dbo.sp_GhiNhanThanhToanPOS');
        }

        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (trang_thai_chuan === 'DA_THANH_TOAN') {
                io.emit('payment_success', {
                    id: ma_don_dat,
                    ma_don_dat,
                    ten_khach_hang: ten_khach_hang || 'Khách lẻ quầy',
                    so_tien: tongTienDv
                });
            }
        }

        return res.status(201).json({
            success: true,
            message: `Bán lẻ dịch vụ thành công! Đơn hàng #${ma_don_dat} (${trang_thai_chuan === 'DA_THANH_TOAN' ? 'Đã thanh toán' : 'Chờ thanh toán'}).`,
            data: {
                ...newOrder,
                tong_tien: tongTienDv,
                chi_tiet_dich_vu: dich_vu_list
            }
        });
    } catch (error: any) {
        console.error('Lỗi banLeDichVu:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi bán lẻ dịch vụ'
        });
    }
};

/**
 * =====================================================================
 * CÁC CONTROLLER QUẢN LÝ LỊCH CỐ ĐỊNH (FIXED / RECURRING BOOKINGS)
 * =====================================================================
 */
