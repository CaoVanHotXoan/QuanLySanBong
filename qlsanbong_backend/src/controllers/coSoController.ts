/**
 * =====================================================================
 * CONTROLLER: QUẢN LÝ CƠ SỞ THỂ THAO, ĐA CHỦ SÂN & BẢN ĐỒ TOÀN QUỐC (/api/co-so)
 * Thủ tục SQL Server:
 *  - sp_LayDanhSachCoSo (tìm kiếm, tỉnh thành, quận huyện, liên kết/tham khảo, GPS)
 *  - sp_LayChiTietCoSo (thông tin + danh sách sân con)
 *  - sp_ThemCoSo, sp_SuaCoSo, sp_XoaCoSo
 *  - sp_TimKiemSanTheoToaDoGPS
 *  - sp_LayDanhSachChuSan, sp_CapNhatTrangThaiChuSan
 *  - sp_LayDanhSachTinhThanh (63 tỉnh thành Việt Nam + số lượng sân)
 *  - sp_GuiYeuCauDatHo, sp_LayDanhSachYeuCauDatHo, sp_CapNhatYeuCauDatHo (Nhóm 2 - Cách 2)
 *  - sp_GuiYeuCauChuSan, sp_LayDanhSachYeuCauChuSan, sp_DuyetYeuCauChuSan (Nhóm 2 - Cách 3)
 * =====================================================================
 */

import { Response } from 'express';
import { sql, poolPromise } from '../config/db';
import { AuthRequest } from '../types';

/**
 * 1. Lấy danh sách cơ sở thể thao (hỗ trợ lọc tỉnh thành, trạng thái liên kết, môn, GPS)
 * GET /api/co-so
 */
export const layDanhSachCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const {
            tu_khoa,
            tinh_thanh,
            quan_huyen,
            ma_chu_san,
            da_lien_ket,
            loai_san_chinh,
            vi_do,
            kinh_do,
            ban_kinh_km,
            page,
            limit
        } = req.query;

        const pool = await poolPromise;
        const request = pool.request();

        const parsedPage = page && !isNaN(Number(page)) && Number(page) >= 1 ? Math.floor(Number(page)) : null;
        const parsedLimit = limit && !isNaN(Number(limit)) && Number(limit) >= 1 ? Math.floor(Number(limit)) : null;

        if (tu_khoa && String(tu_khoa).trim() !== '') {
            request.input('tu_khoa', sql.NVarChar(100), String(tu_khoa).trim());
        }
        if (tinh_thanh && String(tinh_thanh).trim() !== '' && tinh_thanh !== 'ALL') {
            request.input('tinh_thanh', sql.NVarChar(100), String(tinh_thanh).trim());
        }
        if (quan_huyen && String(quan_huyen).trim() !== '') {
            request.input('quan_huyen', sql.NVarChar(100), String(quan_huyen).trim());
        }
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            request.input('ma_chu_san', sql.Int, Number(ma_chu_san));
        }
        if (da_lien_ket !== undefined && da_lien_ket !== 'ALL' && da_lien_ket !== '') {
            request.input('da_lien_ket', sql.Bit, da_lien_ket === '1' || da_lien_ket === 'true' ? 1 : 0);
        }
        if (loai_san_chinh && String(loai_san_chinh).trim() !== '' && loai_san_chinh !== 'ALL') {
            request.input('loai_san_chinh', sql.NVarChar(100), String(loai_san_chinh).trim());
        }
        if (vi_do && !isNaN(Number(vi_do))) {
            request.input('vi_do_khach', sql.Decimal(10, 8), Number(vi_do));
        }
        if (kinh_do && !isNaN(Number(kinh_do))) {
            request.input('kinh_do_khach', sql.Decimal(11, 8), Number(kinh_do));
        }
        if (ban_kinh_km && !isNaN(Number(ban_kinh_km))) {
            request.input('ban_kinh_km', sql.Float, Number(ban_kinh_km));
        }
        if (parsedPage && parsedLimit) {
            request.input('page', sql.Int, parsedPage);
            request.input('limit', sql.Int, parsedLimit);
        }

        const result = await request.execute('sp_LayDanhSachCoSo');
        const rawData = result.recordset || [];
        const total = rawData.length > 0 && rawData[0].tong_ban_ghi !== undefined
            ? Number(rawData[0].tong_ban_ghi)
            : (parsedPage && parsedLimit ? 0 : rawData.length);
        const data = rawData.map(({ tong_ban_ghi: _total, ...rest }: any) => rest);
        const totalPages = parsedLimit ? Math.max(1, Math.ceil(total / parsedLimit)) : 1;

        return res.status(200).json({
            success: true,
            total,
            ...(parsedPage && parsedLimit ? { page: parsedPage, limit: parsedLimit, totalPages } : {}),
            data
        });
    } catch (error: any) {
        console.error('Lỗi layDanhSachCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách cơ sở thể thao'
        });
    }
};

/**
 * 2. Lấy chi tiết cơ sở & danh sách sân con
 * GET /api/co-so/:id
 */
export const layChiTietCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        if (!id || isNaN(Number(id))) {
            return res.status(400).json({ success: false, message: 'ID cơ sở không hợp lệ.' });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, Number(id))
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
    } catch (error: any) {
        console.error('Lỗi layChiTietCoSo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy chi tiết cơ sở'
        });
    }
};

/**
 * 3. Lấy danh sách 63 Tỉnh/Thành Việt Nam + số lượng sân thực tế
 * GET /api/co-so/tinh-thanh
 */
export const layDanhSachTinhThanh = async (req: AuthRequest, res: Response) => {
    try {
        const { vung_mien } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (vung_mien && String(vung_mien).trim() !== '' && vung_mien !== 'ALL') {
            request.input('vung_mien', sql.NVarChar(30), String(vung_mien).trim());
        }
        const result = await request.execute('sp_LayDanhSachTinhThanh');
        return res.status(200).json({
            success: true,
            total: result.recordset?.length || 0,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi layDanhSachTinhThanh:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách tỉnh thành'
        });
    }
};

/**
 * 4. Tìm kiếm sân gần nhất theo tọa độ GPS (Bản đồ)
 * GET /api/co-so/gan-nhat
 */
export const timKiemSanTheoGPS = async (req: AuthRequest, res: Response) => {
    try {
        const { vi_do, kinh_do, ban_kinh_km } = req.query;
        if (!vi_do || !kinh_do) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tọa độ vị trí của bạn (vi_do, kinh_do).'
            });
        }

        const pool = await poolPromise;
        const request = pool.request()
            .input('vi_do_khach', sql.Decimal(10, 8), Number(vi_do))
            .input('kinh_do_khach', sql.Decimal(11, 8), Number(kinh_do));

        if (ban_kinh_km && !isNaN(Number(ban_kinh_km))) {
            request.input('ban_kinh_km', sql.Float, Number(ban_kinh_km));
        }

        const result = await request.execute('sp_TimKiemSanTheoToaDoGPS');
        const data = result.recordset || [];

        return res.status(200).json({
            success: true,
            total: data.length,
            data
        });
    } catch (error: any) {
        console.error('Lỗi timKiemSanTheoGPS:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tìm kiếm sân theo GPS'
        });
    }
};

/**
 * 5. Nhóm 2 - Cách 2: Khách gửi yêu cầu đặt hộ (sân chưa liên kết)
 * POST /api/co-so/yeu-cau-dat-ho
 */
export const guiYeuCauDatHo = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_co_so, ten_khach_hang, so_dien_thoai, ngay_da, gio_bat_dau, thoi_luong_phut, ghi_chu } = req.body;
        if (!ma_co_so || !ten_khach_hang || !so_dien_thoai || !ngay_da || !gio_bat_dau) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng nhập đầy đủ Tên khách hàng, Số điện thoại, Ngày đá và Giờ bắt đầu.'
            });
        }

        const pool = await poolPromise;
        const result = await pool.request()
            .input('ma_co_so', sql.Int, Number(ma_co_so))
            .input('ten_khach_hang', sql.NVarChar(100), String(ten_khach_hang).trim())
            .input('so_dien_thoai', sql.VarChar(20), String(so_dien_thoai).trim())
            .input('ngay_da', sql.Date, ngay_da)
            .input('gio_bat_dau', sql.VarChar(5), String(gio_bat_dau).trim())
            .input('thoi_luong_phut', sql.Int, Number(thoi_luong_phut) || 60)
            .input('ghi_chu', sql.NVarChar(500), ghi_chu ? String(ghi_chu).trim() : null)
            .execute('sp_GuiYeuCauDatHo');

        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi yêu cầu đặt hộ thành công! Tổng đài Sport247 sẽ liên hệ sân xác nhận và gọi lại cho bạn.'
        });
    } catch (error: any) {
        console.error('Lỗi guiYeuCauDatHo:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi gửi yêu cầu đặt hộ'
        });
    }
};

/**
 * 6. Lấy danh sách Yêu cầu đặt hộ (Admin / Tổng đài)
 * GET /api/co-so/yeu-cau-dat-ho
 */
export const layDanhSachYeuCauDatHo = async (req: AuthRequest, res: Response) => {
    try {
        const { trang_thai } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (trang_thai && trang_thai !== 'ALL') {
            request.input('trang_thai', sql.VarChar(30), String(trang_thai));
        }
        const result = await request.execute('sp_LayDanhSachYeuCauDatHo');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        console.error('Lỗi layDanhSachYeuCauDatHo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 7. Cập nhật trạng thái Yêu cầu đặt hộ
 * PUT /api/co-so/yeu-cau-dat-ho/:id
 */
export const capNhatYeuCauDatHo = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { trang_thai, ghi_chu } = req.body;
        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, Number(id))
            .input('trang_thai', sql.VarChar(30), trang_thai)
            .input('ghi_chu', sql.NVarChar(500), ghi_chu || null)
            .execute('sp_CapNhatYeuCauDatHo');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    } catch (error: any) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 8. Nhóm 2 - Cách 3: Gửi yêu cầu xác nhận Chủ sân ("Bạn là chủ sân này?")
 * POST /api/co-so/yeu-cau-chu-san
 */
export const guiYeuCauChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { ma_co_so, ma_nguoi_dung, ho_ten, so_dien_thoai, email, ghi_chu_xac_minh, ma_goi_dich_vu, ma_goi } = req.body;
        const loggedUserId = req.user?.id || (ma_nguoi_dung ? Number(ma_nguoi_dung) : null);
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

        const pool = await poolPromise;
        const reqDb = pool.request()
            .input('ma_co_so', sql.Int, Number(ma_co_so))
            .input('ma_nguoi_dung', sql.Int, Number(loggedUserId))
            .input('ho_ten', sql.NVarChar(100), String(ho_ten).trim())
            .input('so_dien_thoai', sql.VarChar(20), String(so_dien_thoai).trim())
            .input('email', sql.VarChar(255), req.user?.email ? String(req.user.email).trim() : (email ? String(email).trim() : null))
            .input('ghi_chu_xac_minh', sql.NVarChar(500), ghi_chu_xac_minh ? String(ghi_chu_xac_minh).trim() : null);
        if (ma_goi_dich_vu && Number(ma_goi_dich_vu) > 0) {
            reqDb.input('ma_goi_dich_vu', sql.Int, Number(ma_goi_dich_vu));
        }
        if (ma_goi && String(ma_goi).trim() !== '') {
            reqDb.input('ma_goi', sql.VarChar(30), String(ma_goi).trim());
        }
        const result = await reqDb.execute('sp_GuiYeuCauChuSan');

        return res.status(201).json({
            success: true,
            data: result.recordset?.[0],
            message: 'Đã gửi yêu cầu nhận quyền quản lý sân thành công! Đội ngũ Sport247 sẽ liên hệ xác minh trong 24h.'
        });
    } catch (error: any) {
        console.error('Lỗi guiYeuCauChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi gửi yêu cầu chủ sân'
        });
    }
};

/**
 * 9. Lấy danh sách Yêu cầu Chủ sân (Admin Dashboard)
 * GET /api/co-so/yeu-cau-chu-san
 */
export const layDanhSachYeuCauChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { trang_thai } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (trang_thai && trang_thai !== 'ALL') {
            request.input('trang_thai', sql.VarChar(30), String(trang_thai));
        }
        const result = await request.execute('sp_LayDanhSachYeuCauChuSan');
        return res.status(200).json({
            success: true,
            data: result.recordset || []
        });
    } catch (error: any) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 10. Admin duyệt Yêu cầu Chủ sân -> Nâng cấp sân lên Đối tác Nhóm 1
 * PUT /api/co-so/yeu-cau-chu-san/:id
 */
export const duyetYeuCauChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { trang_thai, ma_goi_dich_vu, so_thang } = req.body; // 'DA_DUYET' | 'TU_CHOI'
        const pool = await poolPromise;
        const reqDb = pool.request()
            .input('id', sql.Int, Number(id))
            .input('trang_thai', sql.VarChar(30), trang_thai);
        if (ma_goi_dich_vu && Number(ma_goi_dich_vu) > 0) {
            reqDb.input('ma_goi_dich_vu', sql.Int, Number(ma_goi_dich_vu));
        }
        if (so_thang !== undefined && so_thang !== null && !isNaN(Number(so_thang))) {
            reqDb.input('so_thang', sql.Int, Number(so_thang));
        }
        const result = await reqDb.execute('sp_DuyetYeuCauChuSan');

        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    } catch (error: any) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 11. Thêm cơ sở thể thao mới (Chủ sân / Admin)
 * POST /api/co-so
 */
export const themCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const {
            ten_co_so, dia_chi, quan_huyen, tinh_thanh,
            kinh_do, vi_do, so_dien_thoai, hinh_anh,
            gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san
        } = req.body;

        if (!ten_co_so || !dia_chi) {
            return res.status(400).json({
                success: false,
                message: 'Tên cơ sở và Địa chỉ là bắt buộc.'
            });
        }

        const pool = await poolPromise;
        const request = pool.request()
            .input('ten_co_so', sql.NVarChar(150), ten_co_so)
            .input('dia_chi', sql.NVarChar(255), dia_chi);

        if (quan_huyen) request.input('quan_huyen', sql.NVarChar(100), quan_huyen);
        if (tinh_thanh) request.input('tinh_thanh', sql.NVarChar(100), tinh_thanh);
        if (kinh_do) request.input('kinh_do', sql.Decimal(11, 8), Number(kinh_do));
        if (vi_do) request.input('vi_do', sql.Decimal(10, 8), Number(vi_do));
        if (so_dien_thoai) request.input('so_dien_thoai', sql.VarChar(20), so_dien_thoai);
        if (hinh_anh) request.input('hinh_anh', sql.NVarChar(500), hinh_anh);
        if (gio_mo_cua) request.input('gio_mo_cua', sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua) request.input('gio_dong_cua', sql.VarChar(5), gio_dong_cua);
        if (tien_ich) request.input('tien_ich', sql.NVarChar(sql.MAX), typeof tien_ich === 'string' ? tien_ich : JSON.stringify(tien_ich));
        if (mo_ta) request.input('mo_ta', sql.NVarChar(sql.MAX), mo_ta);
        if (ma_chu_san) request.input('ma_chu_san', sql.Int, Number(ma_chu_san));

        const result = await request.execute('sp_ThemCoSo');
        const created = result.recordset?.[0];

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
            gio_mo_cua, gio_dong_cua, tien_ich, mo_ta, ma_chu_san, trang_thai
        } = req.body;

        const pool = await poolPromise;
        const request = pool.request()
            .input('id', sql.Int, Number(id))
            .input('ten_co_so', sql.NVarChar(150), ten_co_so)
            .input('dia_chi', sql.NVarChar(255), dia_chi);

        if (quan_huyen) request.input('quan_huyen', sql.NVarChar(100), quan_huyen);
        if (tinh_thanh) request.input('tinh_thanh', sql.NVarChar(100), tinh_thanh);
        if (kinh_do) request.input('kinh_do', sql.Decimal(11, 8), Number(kinh_do));
        if (vi_do) request.input('vi_do', sql.Decimal(10, 8), Number(vi_do));
        if (so_dien_thoai) request.input('so_dien_thoai', sql.VarChar(20), so_dien_thoai);
        if (hinh_anh) request.input('hinh_anh', sql.NVarChar(500), hinh_anh);
        if (gio_mo_cua) request.input('gio_mo_cua', sql.VarChar(5), gio_mo_cua);
        if (gio_dong_cua) request.input('gio_dong_cua', sql.VarChar(5), gio_dong_cua);
        if (tien_ich) request.input('tien_ich', sql.NVarChar(sql.MAX), typeof tien_ich === 'string' ? tien_ich : JSON.stringify(tien_ich));
        if (mo_ta) request.input('mo_ta', sql.NVarChar(sql.MAX), mo_ta);
        if (ma_chu_san) request.input('ma_chu_san', sql.Int, Number(ma_chu_san));
        if (trang_thai !== undefined) request.input('trang_thai', sql.Bit, Boolean(trang_thai));

        const result = await request.execute('sp_SuaCoSo');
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

/**
 * 14. Lấy danh sách Chủ Sân cho Dashboard Admin
 * GET /api/co-so/admin/chu-san
 */
export const layDanhSachChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await poolPromise;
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

/**
 * 15. Cập nhật thông tin / trạng thái tài khoản Chủ Sân (Admin)
 * PUT /api/co-so/admin/chu-san/:id
 */
export const capNhatChuSan = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { ho_ten, so_dien_thoai, dia_chi, ma_vai_tro } = req.body;

        const pool = await poolPromise;
        const request = pool.request().input('id', sql.Int, Number(id));
        if (ho_ten) request.input('ho_ten', sql.NVarChar(100), ho_ten);
        if (so_dien_thoai) request.input('so_dien_thoai', sql.VarChar(20), so_dien_thoai);
        if (dia_chi) request.input('dia_chi', sql.NVarChar(255), dia_chi);
        if (ma_vai_tro) request.input('ma_vai_tro', sql.Int, Number(ma_vai_tro));

        const result = await request.execute('sp_CapNhatTrangThaiChuSan');
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0]
        });
    } catch (error: any) {
        console.error('Lỗi capNhatChuSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi cập nhật chủ sân'
        });
    }
};

/**
 * 16. Lấy dữ liệu tổng hợp cho Footer (About_Us, Loại sân, Top 10 tỉnh thành, Thống kê)
 * GET /api/co-so/footer
 */
export const layDuLieuFooter = async (req: AuthRequest, res: Response) => {
    try {
        const pool = await poolPromise;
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
    } catch (error: any) {
        console.error('Lỗi layDuLieuFooter:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy dữ liệu footer'
        });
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
        return res.status(200).json({
            success: true,
            data: result.recordset?.[0] || {}
        });
    } catch (error: any) {
        console.error('Lỗi layThongKeSanAdmin:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 19. Dữ liệu thống kê bản đồ theo 3 Miền (Bắc - Trung - Nam), 63 Tỉnh/Thành & Môn thể thao
 * GET /api/co-so/ban-do/thong-ke
 */
export const layDuLieuBanDoTongHop = async (req: AuthRequest, res: Response) => {
    try {
        const { loai_san_chinh, da_lien_ket } = req.query;
        const pool = await poolPromise;
        const request = pool.request();
        if (loai_san_chinh && loai_san_chinh !== 'ALL') {
            request.input('loai_san_chinh', sql.NVarChar(100), String(loai_san_chinh).trim());
        }
        if (da_lien_ket !== undefined && da_lien_ket !== 'ALL' && da_lien_ket !== '') {
            request.input('da_lien_ket', sql.Bit, da_lien_ket === '1' || da_lien_ket === 'true' ? 1 : 0);
        }
        const result = await request.execute('sp_LayDuLieuBanDoTongHop');
        const recordsets = (result.recordsets as any[]) || [];
        return res.status(200).json({
            success: true,
            data: {
                vungMien: recordsets[0] || [],
                tinhThanh: recordsets[1] || [],
                monTheThao: recordsets[2] || []
            }
        });
    } catch (error: any) {
        console.error('Lỗi layDuLieuBanDoTongHop:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 20. Lấy danh sách Cơ sở Đối tác kèm Gói phần mềm & Lịch sử cấp gói (Admin)
 * GET /api/co-so/admin/goi-dich-vu
 */
export const layDanhSachCoSoGoiDichVu = async (req: AuthRequest, res: Response) => {
    try {
        const { tu_khoa } = req.query;
        const pool = await poolPromise;
        const reqDb = pool.request();
        if (tu_khoa && String(tu_khoa).trim() !== '') {
            reqDb.input('tu_khoa', sql.NVarChar(100), String(tu_khoa).trim());
        }
        const result = await reqDb.execute('dbo.sp_LayDanhSachCoSoGoiDichVu');
        const recordsets = (result.recordsets as any[]) || [];
        return res.status(200).json({
            success: true,
            data: {
                facilities: recordsets[0] || [],
                history: recordsets[1] || []
            }
        });
    } catch (error: any) {
        console.error('Lỗi layDanhSachCoSoGoiDichVu:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};

/**
 * 21. Cấp / Đổi / Gia hạn Gói phần mềm cho 1 Cơ sở (Admin)
 * PUT /api/co-so/:id/goi-dich-vu
 */
export const capNhatGoiDichVuCoSo = async (req: AuthRequest, res: Response) => {
    try {
        const coSoId = parseInt(String(req.params.id), 10);
        const { ma_goi_dich_vu, so_thang, gia_thuc_thu, ghi_chu } = req.body;
        if (isNaN(coSoId) || !ma_goi_dich_vu) {
            return res.status(400).json({ success: false, message: 'Vui lòng chọn cơ sở và gói dịch vụ hợp lệ.' });
        }

        const pool = await poolPromise;
        const reqDb = pool.request()
            .input('ma_co_so', sql.Int, coSoId)
            .input('ma_goi_dich_vu', sql.Int, Number(ma_goi_dich_vu))
            .input('so_thang', sql.Int, so_thang !== undefined && so_thang !== null ? Number(so_thang) : 1);
        if (gia_thuc_thu !== undefined && gia_thuc_thu !== null && gia_thuc_thu !== '') {
            reqDb.input('gia_thuc_thu', sql.Decimal(12, 0), Number(gia_thuc_thu));
        }
        if (ghi_chu && String(ghi_chu).trim() !== '') {
            reqDb.input('ghi_chu', sql.NVarChar(300), String(ghi_chu).trim());
        }
        const result = await reqDb.execute('dbo.sp_CapNhatGoiDichVuCoSo');

        return res.status(200).json({
            success: true,
            message: 'Đã cập nhật gói dịch vụ cho cơ sở thành công!',
            data: result.recordset?.[0] || null
        });
    } catch (error: any) {
        console.error('Lỗi capNhatGoiDichVuCoSo:', error.message);
        return res.status(400).json({ success: false, message: error.message });
    }
};
