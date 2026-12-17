/**
 * =====================================================================
 * ROUTES: QUẢN LÝ ĐẶT SÂN (/api/dat-san)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as datSanController from '../controllers/datSanController';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';

const router: Router = express.Router();

// Lấy danh sách sân bóng (sp_LayDanhSachSan)
router.get('/danh-sach-san', datSanController.layDanhSachSan);
router.get('/san-bong', datSanController.layDanhSachSan);

// Lấy, thêm, sửa, xóa loại sân (Loai_San - Chỉ Admin Sàn được thêm/sửa/xóa)
router.get('/loai-san', datSanController.layDanhSachLoaiSan);
router.post('/loai-san', verifyToken, datSanController.themLoaiSan);
router.put('/loai-san/:id', verifyToken, datSanController.suaLoaiSan);
router.delete('/loai-san/:id', verifyToken, datSanController.xoaLoaiSan);

// Thêm, sửa, xóa sân bóng (San_Bong)
router.post('/san-bong', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.themSanBong);
router.put('/san-bong/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.suaSanBong);
router.delete('/san-bong/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaSanBong);

// Lấy danh sách khung giờ từ CSDL (Chỉnh sửa khung giờ hệ thống chỉ dành cho Admin)
router.get('/khung-gio', datSanController.layDanhSachKhungGio);
router.get('/khung-gio/all', datSanController.layTatCaKhungGioAdmin);
router.post('/khung-gio', verifyToken, datSanController.themKhungGio);
router.put('/khung-gio/:id', verifyToken, datSanController.suaKhungGio);
router.delete('/khung-gio/:id', verifyToken, datSanController.xoaKhungGio);
router.post('/khung-gio/reset', verifyToken, datSanController.resetKhungGio);

// Lấy danh sách khung giờ giá
router.get('/khung-gio-gia', datSanController.layKhungGioGia);
router.post('/khung-gio-gia', datSanController.themKhungGioGia);
router.put('/khung-gio-gia/:id', datSanController.suaKhungGioGia);
router.delete('/khung-gio-gia/:id', datSanController.xoaKhungGioGia);

// Lấy & Quản lý tất cả đơn đặt sân & thanh toán (Admin Dashboard)
router.get('/tat-ca-don', datSanController.layTatCaDonDat);
router.post('/don-dat-thanh-toan', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.themDonDatVaThanhToan);
router.put('/don-dat-thanh-toan/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.suaDonDatVaThanhToan);
router.delete('/don-dat-thanh-toan/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaDonDatVaThanhToan);
router.post('/pos/don-dat-thanh-toan', verifyToken, datSanController.themDonDatVaThanhToan);
router.put('/pos/don-dat-thanh-toan/:id', verifyToken, datSanController.suaDonDatVaThanhToan);
router.post('/vao-san/:id', datSanController.vaoSan);

// Lấy lịch đặt sân theo ngày
router.get('/lich-san', datSanController.layLichSan);

// Quản lý khóa / mở khóa khung giờ theo ngày và sân (Chủ sân)
router.get('/khoa-khung-gio', datSanController.layDanhSachKhoaKhungGio);
router.get('/khoa-khung-gio-khoang', datSanController.layKhoaKhungGioTrongKhoang);
router.post('/khoa-khung-gio', verifyToken, datSanController.khoaKhungGio);
router.post('/mo-khoa-khung-gio', verifyToken, datSanController.moKhoaKhungGio);
router.delete('/khoa-khung-gio', verifyToken, datSanController.moKhoaKhungGio);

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
router.post('/doi-san/admin', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.themDoiSanAdmin);
router.put('/doi-san/admin/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), datSanController.suaDoiSanAdmin);
router.delete('/doi-san/admin/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), datSanController.xoaDoiSanAdmin);

// Gia hạn thời gian sân đang đá & Chuyển sân đá tiếp & Bán lẻ dịch vụ
router.post('/kiem-tra-gia-han', datSanController.kiemTraGiaHan);
router.post('/xac-nhan-gia-han', verifyToken, datSanController.xacNhanGiaHan);
router.post('/chuyen-san-da-tiep', verifyToken, datSanController.chuyenSanDaTiep);
router.post('/ban-le-dich-vu', verifyToken, datSanController.banLeDichVu);
router.post('/pos/ban-le-dich-vu', verifyToken, datSanController.banLeDichVu);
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

export default router;
