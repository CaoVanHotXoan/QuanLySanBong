"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ketThucTranDau = exports.ketThucDaLinhHoat = exports.batDauDaLinhHoat = exports.datSanLinhHoat = exports.tinhGiaLinhHoat = exports.xacNhanDoiSan = exports.kiemTraDoiSan = exports.huyDonVaHoanCoc = exports.layLichSuKhachHang = exports.datSan = exports.datNhieuSan = exports.layLichSan = exports.layTatCaDonDat = void 0;
const db_1 = require("../../config/db");
const cacheService_1 = __importDefault(require("../../services/cacheService"));
const emailService = __importStar(require("../../services/emailService"));
const helpers_1 = require("./helpers");
/**
 * 10. Lấy tất cả danh sách đơn đặt sân (Admin Dashboard & KPI)
 * Method: GET /api/dat-san/tat-ca-don
 * Procedure: sp_LayTatCaDonDat
 */
const layTatCaDonDat = async (req, res) => {
    try {
        const { ma_chu_san, ma_co_so } = req.query;
        const pool = await db_1.poolPromise;
        const reqDb = pool.request();
        if (ma_chu_san && Number(ma_chu_san) > 0) {
            reqDb.input('ma_chu_san', db_1.sql.Int, Number(ma_chu_san));
        }
        if (ma_co_so && Number(ma_co_so) > 0) {
            reqDb.input('ma_co_so', db_1.sql.Int, Number(ma_co_so));
        }
        const result = await reqDb.execute('sp_LayTatCaDonDat');
        const bookings = result.recordset || [];
        // Lấy toàn bộ chi tiết dịch vụ cho các đơn bằng Procedure sp_LayDanhSachChiTietDichVu
        const detailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
        const allDetails = detailsRes.recordset || [];
        // Lấy toàn bộ lịch sử thanh toán để tính so_tien_da_tra
        let allPayments = [];
        try {
            const paymentsRes = await pool.request().execute('sp_LayDanhSachThanhToan');
            allPayments = paymentsRes.recordset || [];
        }
        catch (payErr) {
            console.warn('Lỗi sp_LayDanhSachThanhToan:', payErr.message);
        }
        const merged = bookings.map((b) => {
            const bId = Number(b.id || b.ma_don_dat || 0);
            const services = allDetails.filter((d) => Number(d.ma_don_dat) === bId);
            const payments = allPayments.filter((p) => Number(p.ma_don_dat) === bId);
            const so_tien_da_tra = payments.reduce((sum, p) => sum + (Number(p.so_tien) || 0), 0);
            return {
                ...b,
                id: bId,
                chi_tiet_dich_vu: services,
                dich_vu_da_dung: services,
                dich_vu: services,
                so_tien_da_tra
            };
        });
        return res.status(200).json({
            success: true,
            data: merged
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayTatCaDonDat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy danh sách tất cả đơn đặt sân'
        });
    }
};
exports.layTatCaDonDat = layTatCaDonDat;
/**
 * 11. Lấy lịch đặt sân theo ngày và mã sân (Timeline Grid Matrix)
 * Method: GET /api/dat-san/lich-san?ngay_da=YYYY-MM-DD&ma_san=1
 * Procedure: sp_LayLichSan
 */
const layLichSan = async (req, res) => {
    try {
        const { ngay_da, ma_san } = req.query;
        if (!ngay_da) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp tham số ngay_da (Định dạng: YYYY-MM-DD)!'
            });
        }
        const pool = await db_1.poolPromise;
        const request = pool.request()
            .input('ngay_da', db_1.sql.Date, ngay_da);
        if (ma_san) {
            request.input('ma_san', db_1.sql.Int, parseInt(ma_san, 10));
        }
        else {
            request.input('ma_san', db_1.sql.Int, null);
        }
        const result = await request.execute('sp_LayLichSan');
        const rawList = result.recordset || [];
        // Lấy chi tiết dịch vụ và thanh toán để gắn vào từng booking
        const detailsRes = await pool.request().execute('sp_LayDanhSachChiTietDichVu');
        const allDetails = detailsRes.recordset || [];
        let allPayments = [];
        try {
            const paymentsRes = await pool.request().execute('sp_LayDanhSachThanhToan');
            allPayments = paymentsRes.recordset || [];
        }
        catch (payErr) {
            console.warn('Lỗi sp_LayDanhSachThanhToan:', payErr.message);
        }
        const merged = rawList.map((b) => {
            const bId = Number(b.ma_don_dat || b.id || 0);
            const services = allDetails.filter((d) => Number(d.ma_don_dat) === bId);
            const payments = allPayments.filter((p) => Number(p.ma_don_dat) === bId);
            const so_tien_da_tra = payments.reduce((sum, p) => sum + (Number(p.so_tien) || 0), 0);
            return {
                ...b,
                id: bId,
                chi_tiet_dich_vu: services,
                dich_vu_da_dung: services,
                dich_vu: services,
                so_tien_da_tra
            };
        });
        return res.status(200).json({
            success: true,
            data: merged
        });
    }
    catch (error) {
        console.error('Lỗi sp_LayLichSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy lịch đặt sân'
        });
    }
};
exports.layLichSan = layLichSan;
/**
 * 12A. Đặt nhiều sân bóng cùng lúc (Multi-court Booking)
 * Procedure: sp_DatNhieuSan
 * Method: POST /api/dat-san/nhieu-san
 */
const datNhieuSan = async (req, res) => {
    try {
        const { danh_sach_san, ho_ten, so_dien_thoai, tong_tien, phuong_thuc, loai_thanh_toan, trang_thai, ghi_chu, dich_vu_chon } = req.body;
        if (!danh_sach_san || !Array.isArray(danh_sach_san) || danh_sach_san.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp danh sách sân cần đặt!'
            });
        }
        const pool = await db_1.poolPromise;
        const ma_nd = req.user ? req.user.id : (req.body.ma_nguoi_dung || null);
        const targetStatus = trang_thai || (loai_thanh_toan === 'DAT_COC' ? 'DA_COC' : 'DA_THANH_TOAN');
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
            .input('ho_ten', db_1.sql.NVarChar(100), (ho_ten && ho_ten.trim()) || 'Khách đặt nhiều sân')
            .input('so_dien_thoai', db_1.sql.VarChar(15), (so_dien_thoai && so_dien_thoai.trim()) || '0900000000')
            .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien ? parseFloat(tong_tien) : null)
            .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc || 'CHUYEN_KHOAN')
            .input('trang_thai', db_1.sql.VarChar(30), targetStatus)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('danh_sach_san', db_1.sql.NVarChar(db_1.sql.MAX), JSON.stringify(danh_sach_san))
            .input('dich_vu_chon', db_1.sql.NVarChar(db_1.sql.MAX), dich_vu_chon ? JSON.stringify(dich_vu_chon) : null)
            .execute('sp_DatNhieuSan');
        const donMoi = result.recordset && result.recordset[0];
        // Xóa cache lịch sân
        cacheService_1.default.delPrefix('lich_san_');
        return res.status(201).json({
            success: true,
            message: 'Đặt nhiều sân thành công!',
            data: donMoi
        });
    }
    catch (error) {
        console.error('Lỗi khi đặt nhiều sân:', error);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đặt nhiều sân'
        });
    }
};
exports.datNhieuSan = datNhieuSan;
/**
 * 12. Đặt sân bóng (Lưu trạng thái DA_COC hoặc DA_THANH_TOAN vào bảng Don_Dat_San)
 * Method: POST /api/dat-san
 */
const datSan = async (req, res) => {
    try {
        if (req.body.danh_sach_san && Array.isArray(req.body.danh_sach_san) && req.body.danh_sach_san.length > 0) {
            return (0, exports.datNhieuSan)(req, res);
        }
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, phuong_thuc, loai_thanh_toan, trang_thai, ghi_chu, ho_ten, so_dien_thoai } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng điền đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        // 1. Xác định hoặc tạo mới người dùng theo đúng Tên và Số điện thoại khách đặt sân
        let ma_nd = null;
        const ten_khach = (ho_ten && ho_ten.trim()) ? ho_ten.trim() : '';
        const sdt_khach = (so_dien_thoai && so_dien_thoai.trim()) ? so_dien_thoai.trim() : '';
        if (sdt_khach || ten_khach) {
            // Tìm theo số điện thoại trước
            if (sdt_khach) {
                const userByPhone = await pool.request()
                    .input('sdt', db_1.sql.VarChar(20), sdt_khach)
                    .query('SELECT TOP 1 id, ho_ten FROM Nguoi_Dung WHERE so_dien_thoai = @sdt');
                if (userByPhone.recordset && userByPhone.recordset.length > 0) {
                    ma_nd = userByPhone.recordset[0].id;
                    if (ten_khach && userByPhone.recordset[0].ho_ten !== ten_khach) {
                        await pool.request()
                            .input('uid', db_1.sql.Int, ma_nd)
                            .input('ten', db_1.sql.NVarChar(100), ten_khach)
                            .query('UPDATE Nguoi_Dung SET ho_ten = @ten WHERE id = @uid');
                    }
                }
            }
            // Nếu chưa có theo SĐT, tìm theo họ tên
            if (!ma_nd && ten_khach) {
                const userByName = await pool.request()
                    .input('ten', db_1.sql.NVarChar(100), ten_khach)
                    .query('SELECT TOP 1 id FROM Nguoi_Dung WHERE ho_ten = @ten');
                if (userByName.recordset && userByName.recordset.length > 0) {
                    ma_nd = userByName.recordset[0].id;
                    if (sdt_khach) {
                        await pool.request()
                            .input('uid', db_1.sql.Int, ma_nd)
                            .input('sdt', db_1.sql.VarChar(20), sdt_khach)
                            .query('UPDATE Nguoi_Dung SET so_dien_thoai = @sdt WHERE id = @uid');
                    }
                }
            }
            // Nếu vẫn chưa có, tạo mới bản ghi khách hàng chuẩn
            if (!ma_nd) {
                const cleanPhone = sdt_khach || `09${Math.floor(10000000 + Math.random() * 90000000)}`;
                const uniqueEmail = `khach_${Date.now()}_${Math.floor(Math.random() * 1000)}@sport247.vn`;
                const insU = await pool.request()
                    .input('ho_ten', db_1.sql.NVarChar(100), ten_khach || 'Khách Đặt Sân')
                    .input('email', db_1.sql.VarChar(255), uniqueEmail)
                    .input('sdt', db_1.sql.VarChar(20), cleanPhone)
                    .query(`
                        INSERT INTO Nguoi_Dung (ho_ten, email, so_dien_thoai, MaVaiTro)
                        OUTPUT inserted.id
                        VALUES (@ho_ten, @email, @sdt, 3)
                    `);
                ma_nd = insU.recordset && insU.recordset[0] ? insU.recordset[0].id : null;
            }
        }
        // Fallback nếu không có tên/SĐT được truyền vào
        if (!ma_nd) {
            const checkU = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
            if (checkU) {
                const checkDb = await pool.request().input('uid', db_1.sql.Int, checkU).query('SELECT id FROM Nguoi_Dung WHERE id = @uid');
                if (checkDb.recordset && checkDb.recordset.length > 0)
                    ma_nd = checkU;
            }
        }
        if (!ma_nd) {
            const firstU = await pool.request().query('SELECT TOP 1 id FROM Nguoi_Dung ORDER BY id ASC');
            if (firstU.recordset && firstU.recordset.length > 0) {
                ma_nd = firstU.recordset[0].id;
            }
        }
        // 2. Chuẩn hóa trạng thái và phương thức thanh toán
        const isTraHet = (loai_thanh_toan === 'TRA_HET' || trang_thai === 'DA_THANH_TOAN' || trang_thai === 'Da Thanh Toan');
        let trang_thai_chuan = 'DANG_DA';
        if (isTraHet) {
            trang_thai_chuan = 'DA_THANH_TOAN';
        }
        else if (trang_thai === 'DA_COC' || loai_thanh_toan === 'DAT_COC') {
            trang_thai_chuan = 'DA_COC';
        }
        else if (trang_thai) {
            trang_thai_chuan = trang_thai;
        }
        const phuong_thuc_chuan = (phuong_thuc === 'TIEN_MAT') ? 'TIEN_MAT' : 'CHUYEN_KHOAN';
        const tien_san_val = tien_san ? parseFloat(tien_san) : (tong_tien ? parseFloat(tong_tien) : 0);
        const tong_tien_val = tong_tien ? parseFloat(tong_tien) : tien_san_val;
        const gio_bd_clean = (gio_bat_dau && gio_bat_dau.length === 5) ? `${gio_bat_dau}:00` : (gio_bat_dau || '06:00:00');
        const gio_kt_clean = (gio_ket_thuc && gio_ket_thuc.length === 5) ? `${gio_ket_thuc}:00` : (gio_ket_thuc || '07:30:00');
        // 3. Kiểm tra trùng lịch nguyên tử (UPDLOCK, HOLDLOCK) và lưu vào Don_Dat_San
        let booking = null;
        try {
            const insertRes = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                .input('ma_san', db_1.sql.Int, ma_san ? parseInt(ma_san, 10) : null)
                .input('ngay_da', db_1.sql.Date, ngay_da)
                .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
                .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
                .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
                .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
                .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
                .input('trang_thai', db_1.sql.VarChar(30), trang_thai_chuan)
                .query(`
                    SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
                    BEGIN TRANSACTION;
                    IF EXISTS (
                        SELECT 1 FROM Don_Dat_San WITH (UPDLOCK, HOLDLOCK)
                        WHERE ma_san = @ma_san
                          AND ngay_da = @ngay_da
                          AND trang_thai NOT IN ('DA_HUY', 'HUY', 'Huy', 'CHUA_THANH_TOAN_HET_HAN')
                          AND gio_bat_dau < CAST(@gio_ket_thuc AS TIME)
                          AND CAST(@gio_bat_dau AS TIME) < gio_ket_thuc
                    )
                    BEGIN
                        ROLLBACK TRANSACTION;
                        SELECT 1 AS is_conflict;
                    END
                    ELSE
                    BEGIN
                        INSERT INTO Don_Dat_San (
                            ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
                            tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
                        )
                        OUTPUT inserted.*, 0 AS is_conflict
                        VALUES (
                            @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
                            @tien_san, @tong_tien, @phuong_thuc, @ghi_chu, @trang_thai, GETDATE()
                        );
                        COMMIT TRANSACTION;
                    END
                `);
            const row = insertRes.recordset && insertRes.recordset[0];
            if (row && row.is_conflict === 1) {
                return res.status(409).json({
                    success: false,
                    message: 'Khung giờ này vừa có người đặt. Vui lòng chọn khung giờ khác!'
                });
            }
            booking = row;
        }
        catch (insertErr) {
            console.warn('Thử fallback lưu Don_Dat_San:', insertErr.message);
            const fallbackTrangThai = isTraHet ? 'Da Thanh Toan' : 'DA_COC';
            const fallbackRes = await pool.request()
                .input('ma_nguoi_dung', db_1.sql.Int, ma_nd)
                .input('ma_san', db_1.sql.Int, ma_san ? parseInt(ma_san, 10) : null)
                .input('ngay_da', db_1.sql.Date, ngay_da)
                .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bd_clean)
                .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_kt_clean)
                .input('tien_san', db_1.sql.Decimal(10, 2), tien_san_val)
                .input('tong_tien', db_1.sql.Decimal(10, 2), tong_tien_val)
                .input('phuong_thuc', db_1.sql.VarChar(20), phuong_thuc_chuan)
                .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
                .input('trang_thai', db_1.sql.VarChar(30), fallbackTrangThai)
                .query(`
                    INSERT INTO Don_Dat_San (
                        ma_nguoi_dung, ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, 
                        tien_san, tong_tien, phuong_thuc, ghi_chu, trang_thai, ngay_tao
                    )
                    OUTPUT inserted.*
                    VALUES (
                        @ma_nguoi_dung, @ma_san, @ngay_da, @gio_bat_dau, @gio_ket_thuc, 
                        @tien_san, @tong_tien, @phuong_thuc, @ghi_chu, @trang_thai, GETDATE()
                    )
                `);
            booking = fallbackRes.recordset && fallbackRes.recordset[0];
        }
        // 4. Lưu chi tiết dịch vụ vào bảng Chi_Tiet_Dich_Vu và cập nhật tồn kho Dich_Vu
        const donDatId = booking ? (booking.id || booking.ma_don_dat) : null;
        const selectedServices = req.body.dich_vu_list !== undefined
            ? req.body.dich_vu_list
            : (req.body.dich_vu_chon !== undefined ? req.body.dich_vu_chon : req.body.dich_vu);
        if (donDatId && selectedServices !== undefined) {
            let serviceItems = [];
            if (Array.isArray(selectedServices)) {
                serviceItems = selectedServices;
            }
            else if (typeof selectedServices === 'object' && selectedServices !== null) {
                Object.entries(selectedServices).forEach(([dvId, qty]) => {
                    const numQty = parseInt(qty, 10);
                    if (numQty > 0) {
                        serviceItems.push({ ma_dich_vu: parseInt(dvId, 10), so_luong: numQty });
                    }
                });
            }
            try {
                // Bước 4.1: Hoàn lại tồn kho cho toàn bộ dịch vụ cũ của đơn này
                await pool.request()
                    .input('madon', db_1.sql.Int, donDatId)
                    .query(`
                        UPDATE dv
                        SET dv.ton_kho = dv.ton_kho + ct.so_luong
                        FROM Dich_Vu dv
                        INNER JOIN Chi_Tiet_Dich_Vu ct ON dv.id = ct.ma_dich_vu
                        WHERE ct.ma_don_dat = @madon;

                        DELETE FROM Chi_Tiet_Dich_Vu WHERE ma_don_dat = @madon;
                    `);
                // Bước 4.2: Chèn lại danh sách dịch vụ mới và trừ kho
                let totalServiceCalculated = 0;
                for (const item of serviceItems) {
                    const dvId = item.ma_dich_vu || item.id;
                    const sl = parseInt(item.so_luong, 10) || 1;
                    if (!dvId || sl <= 0)
                        continue;
                    const dvRes = await pool.request()
                        .input('dvid', db_1.sql.Int, dvId)
                        .query('SELECT id, don_gia, ton_kho FROM Dich_Vu WHERE id = @dvid');
                    if (dvRes.recordset && dvRes.recordset.length > 0) {
                        const donGia = parseFloat(dvRes.recordset[0].don_gia) || 0;
                        const tongTienDv = sl * donGia;
                        totalServiceCalculated += tongTienDv;
                        await pool.request()
                            .input('madon', db_1.sql.Int, donDatId)
                            .input('madv', db_1.sql.Int, dvId)
                            .input('sl', db_1.sql.Int, sl)
                            .input('tongtien', db_1.sql.Decimal(10, 2), tongTienDv)
                            .query(`
                                INSERT INTO Chi_Tiet_Dich_Vu (ma_don_dat, ma_dich_vu, so_luong, tongtien_dichvu)
                                VALUES (@madon, @madv, @sl, @tongtien);

                                UPDATE Dich_Vu 
                                SET ton_kho = CASE WHEN ton_kho >= @sl THEN ton_kho - @sl ELSE 0 END
                                WHERE id = @madv;
                            `);
                    }
                }
            }
            catch (serviceErr) {
                console.error('Lỗi khi đồng bộ Chi_Tiet_Dich_Vu và kho:', serviceErr.message);
            }
            cacheService_1.default.delPrefix('danh_sach_dich_vu');
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            if (isTraHet) {
                io.emit('payment_success', {
                    id: donDatId,
                    ma_don_dat: donDatId,
                    ten_khach_hang: ten_khach,
                    so_tien: tong_tien
                });
            }
        }
        return res.status(201).json({
            success: true,
            message: `Đặt sân thành công! Trạng thái đơn: ${isTraHet ? 'Đã thanh toán' : 'Đã cọc'}`,
            data: booking
        });
    }
    catch (error) {
        console.error('Lỗi datSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thực hiện đặt sân'
        });
    }
};
exports.datSan = datSan;
/**
 * 12b. Lấy lịch sử đặt sân của khách hàng (Đúng dữ liệu CSDL SQL Server - sp_LayLichSuDatSan)
 * Method: GET /api/dat-san/lich-su-khach-hang
 */
const layLichSuKhachHang = async (req, res) => {
    try {
        const { ma_nguoi_dung, so_dien_thoai, email } = req.query;
        const pool = await db_1.poolPromise;
        const request = pool.request();
        let ma_nd_param = null;
        let sdt_param = null;
        let email_param = null;
        if (ma_nguoi_dung && parseInt(ma_nguoi_dung, 10)) {
            ma_nd_param = parseInt(ma_nguoi_dung, 10);
            request.input('ma_nguoi_dung', db_1.sql.Int, ma_nd_param);
        }
        else {
            request.input('ma_nguoi_dung', db_1.sql.Int, null);
        }
        if (so_dien_thoai && so_dien_thoai.trim()) {
            sdt_param = so_dien_thoai.trim();
            request.input('so_dien_thoai', db_1.sql.VarChar(20), sdt_param);
        }
        else {
            request.input('so_dien_thoai', db_1.sql.VarChar(20), null);
        }
        if (email && email.trim()) {
            email_param = email.trim();
            request.input('email', db_1.sql.VarChar(255), email_param);
        }
        else {
            request.input('email', db_1.sql.VarChar(255), null);
        }
        // Bảo mật dữ liệu người dùng: Nếu không truyền danh tính, thử lấy từ Token hoặc trả về mảng rỗng
        if (!ma_nd_param && !sdt_param && !email_param) {
            if (req.user) {
                if (req.user.id) {
                    ma_nd_param = req.user.id;
                    request.input('ma_nguoi_dung', db_1.sql.Int, ma_nd_param);
                }
                if (req.user.so_dien_thoai) {
                    sdt_param = req.user.so_dien_thoai;
                    request.input('so_dien_thoai', db_1.sql.VarChar(20), sdt_param);
                }
                if (req.user.email) {
                    email_param = req.user.email;
                    request.input('email', db_1.sql.VarChar(255), email_param);
                }
            }
            else {
                return res.status(200).json({
                    success: true,
                    data: []
                });
            }
        }
        const result = await request.execute('sp_LayLichSuDatSan');
        const data = result.recordset || [];
        // 100% Stored Procedure: Lấy chi tiết dịch vụ bằng sp_LayChiTietDichVuDonDat
        if (data.length > 0) {
            const dvRes = await pool.request().execute('sp_LayChiTietDichVuDonDat');
            const dvMap = {};
            (dvRes.recordset || []).forEach((dv) => {
                if (!dvMap[dv.ma_don_dat])
                    dvMap[dv.ma_don_dat] = [];
                dvMap[dv.ma_don_dat].push(dv);
            });
            data.forEach((order) => {
                order.chi_tiet_dich_vu = dvMap[order.id] || [];
                order.tien_coc = Number(order.tien_coc || 0);
                order.tien_da_nhan = Number(order.tien_da_nhan || 0);
                order.tien_thieu = Number(order.tien_thieu || 0);
            });
        }
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi layLichSuKhachHang:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi lấy lịch sử đặt sân của khách hàng'
        });
    }
};
exports.layLichSuKhachHang = layLichSuKhachHang;
/**
 * 13. Hủy đơn đặt sân và hoàn cọc
 * Method: POST /api/dat-san/huy-don
 * Procedure: sp_HuyDonVaHoanCoc
 */
const huyDonVaHoanCoc = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ly_do_huy, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp ma_don_dat để hủy đơn!'
            });
        }
        const pool = await db_1.poolPromise;
        // Truy vấn thông tin đơn trước khi cập nhật để có thông tin gửi mail
        let cInfo = null;
        try {
            const customerQuery = await pool.request()
                .input('ma_don_dat_info', db_1.sql.Int, parseInt(ma_don_dat, 10))
                .query(`
                    SELECT nd.ho_ten, nd.email, sb.ten_san, 
                           CONVERT(VARCHAR(10), d.ngay_da, 103) AS ngay_da,
                           CONVERT(VARCHAR(5), d.gio_bat_dau, 108) AS gio_bat_dau,
                           CONVERT(VARCHAR(5), d.gio_ket_thuc, 108) AS gio_ket_thuc
                    FROM Don_Dat_San d
                    LEFT JOIN Nguoi_Dung nd ON d.ma_nguoi_dung = nd.id
                    LEFT JOIN San_Bong sb ON d.ma_san = sb.id
                    WHERE d.id = @ma_don_dat_info
                `);
            cInfo = customerQuery.recordset && customerQuery.recordset[0];
        }
        catch (eInfo) {
            console.warn('Lỗi lấy thông tin đơn hủy:', eInfo.message);
        }
        const cleanAccountHolder = ten_chu_tai_khoan
            ? String(ten_chu_tai_khoan)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toUpperCase()
                .trim()
            : null;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .input('ly_do_huy', db_1.sql.NVarChar(255), ly_do_huy || 'Khách hàng yêu cầu hủy đơn')
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .execute('sp_HuyDonVaHoanCoc');
        const cancelResult = result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
            io.emit('refund_updated');
        }
        // Tự động gửi email thông báo hủy đơn tới khách hàng nếu có email
        if (cInfo && cInfo.email) {
            emailService.sendCancelBookingEmail({
                toEmail: cInfo.email,
                customerName: cInfo.ho_ten || cancelResult.ten_chu_tai_khoan || 'Quý khách',
                bookingId: parseInt(ma_don_dat, 10),
                pitchName: cInfo.ten_san,
                playDate: cInfo.ngay_da,
                startTime: cInfo.gio_bat_dau,
                endTime: cInfo.gio_ket_thuc,
                totalPaid: cancelResult.tong_tien_da_coc,
                refundRate: cancelResult.ty_le_hoan,
                refundAmount: cancelResult.so_tien_hoan,
                bankName: cancelResult.ten_ngan_hang,
                bankAccount: cancelResult.so_tai_khoan,
                accountHolder: cancelResult.ten_chu_tai_khoan,
                cancelReason: cancelResult.ly_do_huy
            }).catch((err) => console.warn('Lỗi gửi email hủy đơn:', err.message));
        }
        return res.status(200).json({
            success: true,
            message: 'Hủy đơn đặt sân và xử lý hoàn tiền thành công!',
            data: cancelResult
        });
    }
    catch (error) {
        console.error('Lỗi sp_HuyDonVaHoanCoc:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi hủy đơn đặt sân'
        });
    }
};
exports.huyDonVaHoanCoc = huyDonVaHoanCoc;
/**
 * 13.1 Kiểm tra đổi sân và tính toán chênh lệch tiền
 * Method: POST /api/dat-san/kiem-tra-doi-san
 * Procedure: sp_KiemTraDoiSan
 */
const kiemTraDoiSan = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi } = req.body;
        if (!ma_don_dat || !ma_san_moi || !ngay_da_moi || !gio_bat_dau_moi || !gio_ket_thuc_moi) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi!'
            });
        }
        const pool = await db_1.poolPromise;
        // Quy định: Mỗi đơn đặt sân chỉ được phép đổi sân 1 lần duy nhất
        const checkDoiSan = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .query('SELECT TOP 1 id FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat');
        if (checkDoiSan.recordset && checkDoiSan.recordset.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa 1 lần duy nhất!'
            });
        }
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('ma_san_moi', db_1.sql.Int, parseInt(ma_san_moi, 10))
            .input('ngay_da_moi', db_1.sql.Date, (0, helpers_1.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_ket_thuc_moi))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .execute('sp_KiemTraDoiSan');
        const data = result.recordset && result.recordset[0];
        return res.status(200).json({
            success: true,
            data
        });
    }
    catch (error) {
        console.error('Lỗi sp_KiemTraDoiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi kiểm tra đổi sân'
        });
    }
};
exports.kiemTraDoiSan = kiemTraDoiSan;
/**
 * 13.2 Xác nhận đổi sân và cập nhật CSDL nguyên tử
 * Method: POST /api/dat-san/xac-nhan-doi-san
 * Procedure: sp_KhachHangDoiSan
 */
const xacNhanDoiSan = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung ? parseInt(req.body.ma_nguoi_dung, 10) : null);
        const { ma_don_dat, ma_san_moi, ngay_da_moi, gio_bat_dau_moi, gio_ket_thuc_moi, ly_do_doi, hinh_thuc_nhan_tien_thua, ten_ngan_hang, so_tai_khoan, ten_chu_tai_khoan, tien_bu_da_tra, ma_giao_dich_bu, phuong_thuc_bu } = req.body;
        if (!ma_don_dat || !ma_san_moi || !ngay_da_moi || !gio_bat_dau_moi || !gio_ket_thuc_moi) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ thông tin đổi sân!'
            });
        }
        const cleanAccountHolder = ten_chu_tai_khoan
            ? String(ten_chu_tai_khoan)
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .replace(/đ/g, 'd')
                .replace(/Đ/g, 'D')
                .toUpperCase()
                .trim()
            : null;
        const pool = await db_1.poolPromise;
        // Quy định: Mỗi đơn đặt sân chỉ được phép đổi sân 1 lần duy nhất
        const checkDoiSan = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .query('SELECT TOP 1 id FROM Lich_Su_Doi_San WHERE ma_don_dat = @ma_don_dat');
        if (checkDoiSan.recordset && checkDoiSan.recordset.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa 1 lần duy nhất!'
            });
        }
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('ma_san_moi', db_1.sql.Int, parseInt(ma_san_moi, 10))
            .input('ngay_da_moi', db_1.sql.Date, (0, helpers_1.cleanDateForSql)(ngay_da_moi))
            .input('gio_bat_dau_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_bat_dau_moi))
            .input('gio_ket_thuc_moi', db_1.sql.VarChar(8), (0, helpers_1.cleanTimeForSql)(gio_ket_thuc_moi))
            .input('ma_nguoi_dung', db_1.sql.Int, ma_nguoi_dung)
            .input('ly_do_doi', db_1.sql.NVarChar(255), ly_do_doi || 'Khách hàng yêu cầu đổi sân')
            .input('hinh_thuc_nhan_tien_thua', db_1.sql.NVarChar(100), hinh_thuc_nhan_tien_thua || null)
            .input('ten_ngan_hang', db_1.sql.NVarChar(100), ten_ngan_hang || null)
            .input('so_tai_khoan', db_1.sql.VarChar(50), so_tai_khoan || null)
            .input('ten_chu_tai_khoan', db_1.sql.NVarChar(100), cleanAccountHolder)
            .input('tien_bu_da_tra', db_1.sql.Decimal(10, 2), Number(tien_bu_da_tra) || 0)
            .input('ma_giao_dich_bu', db_1.sql.VarChar(100), ma_giao_dich_bu || null)
            .input('phuong_thuc_bu', db_1.sql.VarChar(20), phuong_thuc_bu || 'CHUYEN_KHOAN')
            .execute('sp_KhachHangDoiSan');
        const doiSanResult = result.recordset && result.recordset[0];
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
            io.emit('refund_updated');
        }
        return res.status(200).json({
            success: true,
            message: 'Đổi sân thành công!',
            data: doiSanResult
        });
    }
    catch (error) {
        console.error('Lỗi sp_KhachHangDoiSan:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi thực hiện đổi sân'
        });
    }
};
exports.xacNhanDoiSan = xacNhanDoiSan;
/**
 * 14. Tính giá sân linh hoạt theo số phút
 * Method: POST /api/dat-san/tinh-gia-linh-hoat
 * Procedure: sp_TinhGiaSanLinhHoat
 */
const tinhGiaLinhHoat = async (req, res) => {
    try {
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', db_1.sql.Date, ngay_da)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .execute('sp_TinhGiaSanLinhHoat');
        return res.status(200).json({
            success: true,
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_TinhGiaSanLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi tính giá sân linh hoạt'
        });
    }
};
exports.tinhGiaLinhHoat = tinhGiaLinhHoat;
/**
 * 15. Đặt sân theo giờ linh hoạt
 * Method: POST /api/dat-san/dat-linh-hoat
 * Procedure: sp_DatSanLinhHoat
 */
const datSanLinhHoat = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung || 1);
        const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, ghi_chu, tien_coc } = req.body;
        if (!ma_san || !ngay_da || !gio_bat_dau || !gio_ket_thuc) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp đầy đủ: ma_san, ngay_da, gio_bat_dau, gio_ket_thuc!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, parseInt(ma_nguoi_dung, 10))
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ngay_da', db_1.sql.Date, ngay_da)
            .input('gio_bat_dau', db_1.sql.VarChar(8), gio_bat_dau)
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .input('tien_coc', db_1.sql.Decimal(10, 2), tien_coc ? parseFloat(tien_coc) : 0)
            .execute('sp_DatSanLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(201).json({
            success: true,
            message: 'Đặt sân tính giờ linh hoạt thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_DatSanLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi đặt sân linh hoạt'
        });
    }
};
exports.datSanLinhHoat = datSanLinhHoat;
/**
 * 16. Bắt đầu tính giờ linh hoạt ngay tại quầy (Check-in tức thì)
 * Method: POST /api/dat-san/checkin-linh-hoat
 * Procedure: sp_BatDauDaLinhHoat
 */
const batDauDaLinhHoat = async (req, res) => {
    try {
        const ma_nguoi_dung = req.user ? req.user.id : (req.body.ma_nguoi_dung || 3);
        const { ma_san, ten_khach_hang, so_dien_thoai, ghi_chu } = req.body;
        if (!ma_san) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã sân (ma_san)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_nguoi_dung', db_1.sql.Int, parseInt(ma_nguoi_dung, 10))
            .input('ma_san', db_1.sql.Int, parseInt(ma_san, 10))
            .input('ten_khach_hang', db_1.sql.NVarChar(100), ten_khach_hang || null)
            .input('so_dien_thoai', db_1.sql.VarChar(15), so_dien_thoai || null)
            .input('ghi_chu', db_1.sql.NVarChar(db_1.sql.MAX), ghi_chu || null)
            .execute('sp_BatDauDaLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(201).json({
            success: true,
            message: 'Đã check-in và bắt đầu tính giờ đá linh hoạt cho sân!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_BatDauDaLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi bắt đầu tính giờ đá linh hoạt'
        });
    }
};
exports.batDauDaLinhHoat = batDauDaLinhHoat;
/**
 * 17. Kết thúc đá linh hoạt và chốt thanh toán theo phút (Check-out)
 * Method: POST /api/dat-san/checkout-linh-hoat
 * Procedure: sp_KetThucDaLinhHoat
 */
const ketThucDaLinhHoat = async (req, res) => {
    try {
        const { ma_don_dat, gio_ket_thuc } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã đơn đặt (ma_don_dat)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .input('gio_ket_thuc', db_1.sql.VarChar(8), gio_ket_thuc || null)
            .execute('sp_KetThucDaLinhHoat');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated');
            io.emit('payment_success');
        }
        return res.status(200).json({
            success: true,
            message: 'Đã chốt giờ và tính tiền sân linh hoạt thành công!',
            data: result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_KetThucDaLinhHoat:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kết thúc tính giờ đá linh hoạt'
        });
    }
};
exports.ketThucDaLinhHoat = ketThucDaLinhHoat;
/**
 * 17b. Kết thúc trận đấu, giải phóng sân và mở lại các khung giờ
 * Method: POST /api/dat-san/ket-thuc-tran-dau
 * Procedure: sp_KetThucTranDau
 */
const ketThucTranDau = async (req, res) => {
    try {
        const { ma_don_dat } = req.body;
        if (!ma_don_dat) {
            return res.status(400).json({
                success: false,
                message: 'Vui lòng cung cấp mã đơn đặt sân (ma_don_dat)!'
            });
        }
        const pool = await db_1.poolPromise;
        const result = await pool.request()
            .input('ma_don_dat', db_1.sql.Int, parseInt(ma_don_dat, 10))
            .execute('sp_KetThucTranDau');
        const io = req.app.get('io');
        if (io) {
            io.emit('booking_updated', { ma_don_dat });
            io.emit('slots_updated');
        }
        return res.status(200).json({
            success: true,
            message: '⚽ Đã kết thúc trận đấu và giải phóng sân thành công!',
            data: result.recordset && result.recordset[0]
        });
    }
    catch (error) {
        console.error('Lỗi sp_KetThucTranDau:', error.message);
        return res.status(400).json({
            success: false,
            message: error.message || 'Lỗi khi kết thúc trận đấu'
        });
    }
};
exports.ketThucTranDau = ketThucTranDau;
