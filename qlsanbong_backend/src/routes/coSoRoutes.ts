/**
 * =====================================================================
 * ROUTES: QUẢN LÝ CƠ SỞ THỂ THAO, ĐA CHỦ SÂN & BẢN ĐỒ TOÀN QUỐC (/api/co-so)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as coSoController from '../controllers/coSoController';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';

const router: Router = express.Router();

// Dữ liệu tổng hợp Footer (About_Us, Loại sân, Top 10 tỉnh/thành, Thống kê)
router.get('/footer', coSoController.layDuLieuFooter);

// Danh mục 34 đơn vị hành chính cấp tỉnh + Thống kê số lượng cơ sở
router.get('/tinh-thanh', coSoController.layDanhSachTinhThanh);

// Tìm kiếm nhanh cơ sở gần nhất theo GPS
router.get('/gan-nhat', coSoController.timKiemSanTheoGPS);

// Nhóm 2 - Cách 2: Yêu cầu đặt hộ (sân chưa liên kết)
router.get('/yeu-cau-dat-ho', coSoController.layDanhSachYeuCauDatHo);
router.get('/yeu-cau-dat-ho/cua-toi', verifyToken, coSoController.layYeuCauDatHoCuaToi);
router.post('/yeu-cau-dat-ho', coSoController.guiYeuCauDatHo);
router.put('/yeu-cau-dat-ho/:id', coSoController.capNhatYeuCauDatHo);
router.delete('/yeu-cau-dat-ho/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaYeuCauDatHo);

// Nhóm 2 - Cách 3: Yêu cầu xác nhận quyền Chủ sân ("Bạn là chủ sân này?")
router.get('/yeu-cau-chu-san', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachYeuCauChuSan);
router.post('/yeu-cau-chu-san', verifyToken, coSoController.guiYeuCauChuSan);
router.post('/yeu-cau-co-so-moi', verifyToken, coSoController.guiYeuCauCoSoMoi);
router.put('/yeu-cau-chu-san/:id/phe-duyet-co-so', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.duyetYeuCauCoSoMoi);
router.put('/yeu-cau-chu-san/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.duyetYeuCauChuSan);
router.patch('/yeu-cau-chu-san/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatYeuCauChuSan);
router.delete('/yeu-cau-chu-san/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaYeuCauChuSan);

// Quản lý chủ sân dành cho Dashboard Admin
router.get('/admin/thong-ke', coSoController.layThongKeSanAdmin);
router.get('/admin/co-so', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachCoSoAdmin);
router.post('/admin/co-so', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.themCoSo);
router.put('/admin/co-so/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.suaCoSo);
router.get('/admin/chu-san', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachChuSan);
router.get('/admin/co-so-co-the-gan-chu-san', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layCoSoCoTheGanChuSanAdmin);
router.get('/admin/goi-dich-vu', coSoController.layDanhSachCoSoGoiDichVu);
router.post('/admin/doi-tac', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.taoDoiTacChuSanAdmin);
router.post('/admin/co-so/:id/chu-san', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.taoTaiKhoanChuSanChoCoSo);
router.put('/admin/chu-san/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatChuSan);
router.delete('/admin/chu-san/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.voHieuHoaChuSan);
router.delete('/admin/co-so/:id/vinh-vien', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaVinhVienCoSoAdmin);
router.delete('/admin/co-so/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaCoSo);

// Khách hàng đặt sân của Chủ Sân (/chusan-dashboard)
router.get('/chu-san/khach-hang', coSoController.layKhachHangTheoChuSan);

// Thống kê bản đồ 3 miền - 34 tỉnh/thành - môn thể thao
router.get('/ban-do/thong-ke', coSoController.layDuLieuBanDoTongHop);
router.get('/ban-do/phuong-xa', coSoController.layPhuongXaTheoTinh);

// Đồng bộ định kỳ địa giới hành chính (Admin)
router.get('/admin/dong-bo-dia-gioi/trang-thai', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layTrangThaiDongBoDiaGioi);
router.put('/admin/dong-bo-dia-gioi/cau-hinh', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatCauHinhDongBoDiaGioi);
router.post('/admin/dong-bo-dia-gioi/chay-ngay', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.dongBoDiaGioiNgay);

// Kiểm tra quyền truy cập Màn hình quầy POS theo gói Cơ sở
router.get('/kiem-tra-pos', coSoController.kiemTraQuyenPOS);

// Thanh toán / Gia hạn Gói phần mềm (Cách 1 PayOS QR & Cách 3 Ví Thu Hộ)
router.get('/goi-dich-vu/kiem-tra-qr/:orderCode', coSoController.kiemTraQRThanhToanGoi);
router.post('/dang-ky-goi/tao-qr', verifyToken, coSoController.taoQRDangKyGoi);
router.get('/dang-ky-goi/kiem-tra/:orderCode', verifyToken, coSoController.kiemTraThanhToanDangKyGoi);

// Hỗ trợ lấy tọa độ GPS dễ dàng (từ Link Google Maps rút gọn hoặc Địa chỉ)
router.post('/giai-ma-link-map', coSoController.giaiMaLinkGoogleMaps);
router.get('/tim-toa-do', coSoController.timToaDoTheoDiaChi);

// Lấy danh sách cơ sở (lọc theo tỉnh thành, liên kết/tham khảo, từ khóa, GPS)
router.get('/', coSoController.layDanhSachCoSo);

// Chi tiết cơ sở & danh sách sân con
router.get('/:id', coSoController.layChiTietCoSo);

// Thêm, sửa, xóa cơ sở (Chủ sân / Admin)
router.post('/', coSoController.themCoSo);
router.post('/:id/goi-dich-vu/gia-han-vi', verifyToken, coSoController.giaHanGoiBangVi);
router.post('/:id/goi-dich-vu/tao-qr', verifyToken, coSoController.taoQRThanhToanGoi);
router.put('/:id/goi-dich-vu/tu-dong-gia-han', verifyToken, coSoController.capNhatTuDongGiaHan);
router.put('/:id/lich-co-dinh', verifyToken, coSoController.capNhatChoPhepLichCoDinh);
router.put('/:id/chinh-sach-huy-doi', verifyToken, coSoController.capNhatChinhSachHuyDoiCoSo);
router.put('/:id/trang-thai-hien-thi', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatTrangThaiHienThiCoSo);
router.put('/:id/goi-dich-vu', coSoController.capNhatGoiDichVuCoSo);
router.put('/:id/toa-do', coSoController.capNhatToaDoCoSo);
router.put('/:id', coSoController.suaCoSo);
router.delete('/:id', coSoController.xoaCoSo);

export default router;
