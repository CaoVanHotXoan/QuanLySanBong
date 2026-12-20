"use strict";
/**
 * =====================================================================
 * ROUTES: QUẢN LÝ ĐẶT SÂN (/api/dat-san)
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const datSanController = __importStar(require("../controllers/datSanController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
// Lấy danh sách sân bóng (sp_LayDanhSachSan)
router.get('/danh-sach-san', datSanController.layDanhSachSan);
router.get('/san-bong', datSanController.layDanhSachSan);
// Lấy, thêm, sửa, xóa loại sân (Loai_San - Chỉ Admin Sàn được thêm/sửa/xóa)
router.get('/loai-san', datSanController.layDanhSachLoaiSan);
router.post('/loai-san', authMiddleware_1.verifyToken, datSanController.themLoaiSan);
router.put('/loai-san/:id', authMiddleware_1.verifyToken, datSanController.suaLoaiSan);
router.delete('/loai-san/:id', authMiddleware_1.verifyToken, datSanController.xoaLoaiSan);
// Thêm, sửa, xóa sân bóng (San_Bong)
router.post('/san-bong', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.themSanBong);
router.put('/san-bong/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.suaSanBong);
router.delete('/san-bong/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaSanBong);
// Lấy danh sách khung giờ từ CSDL (Chỉnh sửa khung giờ hệ thống chỉ dành cho Admin)
router.get('/khung-gio', datSanController.layDanhSachKhungGio);
router.get('/khung-gio/all', datSanController.layTatCaKhungGioAdmin);
router.post('/khung-gio', authMiddleware_1.verifyToken, datSanController.themKhungGio);
router.put('/khung-gio/:id', authMiddleware_1.verifyToken, datSanController.suaKhungGio);
router.delete('/khung-gio/:id', authMiddleware_1.verifyToken, datSanController.xoaKhungGio);
router.post('/khung-gio/reset', authMiddleware_1.verifyToken, datSanController.resetKhungGio);
// Lấy danh sách khung giờ giá
router.get('/khung-gio-gia', datSanController.layKhungGioGia);
router.post('/khung-gio-gia', datSanController.themKhungGioGia);
router.put('/khung-gio-gia/:id', datSanController.suaKhungGioGia);
router.delete('/khung-gio-gia/:id', datSanController.xoaKhungGioGia);
// Lấy & Quản lý tất cả đơn đặt sân & thanh toán (Admin Dashboard)
router.get('/tat-ca-don', datSanController.layTatCaDonDat);
router.post('/don-dat-thanh-toan', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.themDonDatVaThanhToan);
router.put('/don-dat-thanh-toan/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.suaDonDatVaThanhToan);
router.delete('/don-dat-thanh-toan/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaDonDatVaThanhToan);
router.post('/pos/don-dat-thanh-toan', authMiddleware_1.verifyToken, datSanController.themDonDatVaThanhToan);
router.put('/pos/don-dat-thanh-toan/:id', authMiddleware_1.verifyToken, datSanController.suaDonDatVaThanhToan);
router.post('/vao-san/:id', datSanController.vaoSan);
// Lấy lịch đặt sân theo ngày
router.get('/lich-san', datSanController.layLichSan);
// Quản lý khóa / mở khóa khung giờ theo ngày và sân (Chủ sân)
router.get('/khoa-khung-gio', datSanController.layDanhSachKhoaKhungGio);
router.get('/khoa-khung-gio-khoang', datSanController.layKhoaKhungGioTrongKhoang);
router.post('/khoa-khung-gio', authMiddleware_1.verifyToken, datSanController.khoaKhungGio);
router.post('/mo-khoa-khung-gio', authMiddleware_1.verifyToken, datSanController.moKhoaKhungGio);
router.delete('/khoa-khung-gio', authMiddleware_1.verifyToken, datSanController.moKhoaKhungGio);
// Tìm kiếm ngày và ca trống cho khách hàng
router.get('/tim-ca-trong', datSanController.timKiemCaTrong);
// Lấy lịch sử đặt sân của khách hàng (CSDL SQL Server)
router.get('/lich-su-khach-hang', datSanController.layLichSuKhachHang);
// Đặt sân bóng (sp_DatSan)
router.post('/', datSanController.datSan);
// Đặt nhiều sân cùng lúc (sp_DatNhieuSan)
router.post('/nhieu-san', datSanController.datNhieuSan);
// Đặt sân & tính giờ linh hoạt theo số phút (Flexible Booking)
router.post('/tinh-gia-linh-hoat', datSanController.tinhGiaLinhHoat);
router.post('/dat-linh-hoat', datSanController.datSanLinhHoat);
router.post('/checkin-linh-hoat', datSanController.batDauDaLinhHoat);
router.post('/checkout-linh-hoat', datSanController.ketThucDaLinhHoat);
// Hủy đơn đặt sân và hoàn cọc (sp_HuyDonVaHoanCoc)
router.post('/huy-don', datSanController.huyDonVaHoanCoc);
// Đổi sân cho khách hàng (sp_KiemTraDoiSan & sp_KhachHangDoiSan)
router.post('/kiem-tra-doi-san', datSanController.kiemTraDoiSan);
router.post('/xac-nhan-doi-san', datSanController.xacNhanDoiSan);
// Quản lý Đổi Sân cho Admin (sp_LayDanhSachDoiSan, sp_ThemDoiSanAdmin, sp_SuaDoiSanAdmin, sp_XoaDoiSanAdmin)
router.get('/doi-san/danh-sach', datSanController.layDanhSachDoiSan);
router.post('/doi-san/admin', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.themDoiSanAdmin);
router.put('/doi-san/admin/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.suaDoiSanAdmin);
router.delete('/doi-san/admin/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaDoiSanAdmin);
// Gia hạn thời gian sân đang đá & Chuyển sân đá tiếp & Bán lẻ dịch vụ
router.post('/kiem-tra-gia-han', datSanController.kiemTraGiaHan);
router.post('/xac-nhan-gia-han', authMiddleware_1.verifyToken, datSanController.xacNhanGiaHan);
router.post('/chuyen-san-da-tiep', authMiddleware_1.verifyToken, datSanController.chuyenSanDaTiep);
router.post('/ban-le-dich-vu', authMiddleware_1.verifyToken, datSanController.banLeDichVu);
router.post('/pos/ban-le-dich-vu', authMiddleware_1.verifyToken, datSanController.banLeDichVu);
router.post('/ket-thuc-tran-dau', datSanController.ketThucTranDau);
// Quản lý hợp đồng Lịch Cố Định (Fixed / Recurring Bookings)
router.get('/lich-co-dinh', datSanController.layDanhSachLichCoDinh);
router.get('/lich-co-dinh/:id', datSanController.layChiTietLichCoDinh);
router.post('/lich-co-dinh/kiem-tra', datSanController.kiemTraTrungLichCoDinh);
router.post('/lich-co-dinh/goi-y', datSanController.goiYKhungGioTrongLichCoDinh);
router.post('/lich-co-dinh/tao-qr', datSanController.taoQrThanhToanLichCoDinh);
router.get('/lich-co-dinh/kiem-tra-thanh-toan/:orderCode', datSanController.kiemTraThanhToanLichCoDinh);
router.post('/lich-co-dinh', datSanController.themLichCoDinh);
router.put('/lich-co-dinh/:id/trang-thai', datSanController.doiTrangThaiLichCoDinh);
router.put('/lich-co-dinh/:id', datSanController.capNhatLichCoDinh);
router.delete('/lich-co-dinh/:id/vinh-vien', datSanController.xoaLichCoDinh);
router.delete('/lich-co-dinh/:id', datSanController.huyLichCoDinh);
exports.default = router;
