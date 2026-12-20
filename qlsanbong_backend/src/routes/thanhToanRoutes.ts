/**
 * =====================================================================
 * ROUTES: THANH TOÁN (/api/thanh-toan)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as thanhToanController from '../controllers/thanhToanController';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';

const router: Router = express.Router();

// =====================================================================
// PAYOS VIETQR MB BANK & SPORT247 COLLECTION
// =====================================================================
// 1. Tạo liên kết và mã VietQR thanh toán PayOS thu hộ qua Sport247
router.post('/payos/tao-link', verifyToken, thanhToanController.taoThanhToanPayOS);

// 2. Kiểm tra trạng thái thanh toán từ PayOS (Polling / Xác nhận kết quả)
router.get('/payos/trang-thai/:orderCode', thanhToanController.kiemTraTrangThaiPayOS);
router.get('/che-do-demo', thanhToanController.layCheDoDemoChuyenKhoan);
router.put('/che-do-demo', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), thanhToanController.capNhatCheDoDemoChuyenKhoan);

// 3. Webhook nhận thông báo tự động từ PayOS (giữ route riêng để xử lý giao dịch cũ)
router.post('/payos/webhook', thanhToanController.xuLyWebhookPayOS);
router.post('/payos/webhook/:coSoId', thanhToanController.xuLyWebhookPayOS);

// 4. Cấu hình tài khoản ngân hàng cho từng cơ sở + Đối soát / Rút tiền Chủ sân
router.get('/cau-hinh-co-so', verifyToken, thanhToanController.layDanhSachCauHinhThanhToanAdmin);
router.get('/cau-hinh-co-so/:coSoId', verifyToken, thanhToanController.layCauHinhThanhToanCoSo);
router.put('/cau-hinh-co-so/:coSoId', verifyToken, thanhToanController.capNhatCauHinhThanhToanCoSo);
router.get('/doi-soat', verifyToken, thanhToanController.layTongQuanDoiSoat);
router.post('/rut-tien', verifyToken, thanhToanController.taoYeuCauRutTien);
router.put('/rut-tien/:id', verifyToken, thanhToanController.xuLyYeuCauRutTien);
router.put('/rut-tien/:id/sua', verifyToken, thanhToanController.suaYeuCauRutTienAdmin);
router.delete('/rut-tien/:id', verifyToken, thanhToanController.xoaYeuCauRutTienAdmin);

// 4. Xác nhận Webhook URL với hệ thống PayOS
router.post('/payos/confirm-webhook', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), thanhToanController.xacNhanWebhookUrl);

// 5. Hủy đơn đặt sân tạm thời khi đóng modal
router.post('/payos/huy-don-tam', thanhToanController.huyDonTamPayOS);

// 6. Lấy danh sách ngân hàng thật (VietQR Open Banking API)
router.get('/danh-sach-ngan-hang', thanhToanController.layDanhSachNganHang);

// 7. Proxy tải ảnh mã QR VietQR MB Bank (chống lỗi CORS, tải trực tiếp file về máy)
router.get('/tai-qr', thanhToanController.taiAnhQRCode);

// =====================================================================
// LỊCH SỬ GIAO DỊCH & QUẢN LÝ HOÀN TIỀN
// =====================================================================
// Lấy danh sách giao dịch thanh toán (Thanh_Toan)
router.get('/danh-sach', thanhToanController.layDanhSachThanhToan);

// Lấy & Quản lý danh sách hoàn tiền / hủy đơn (Lich_Su_Hoan_Tien)
router.get('/hoan-tien', verifyToken, thanhToanController.layDanhSachHoanTien);
router.post('/hoan-tien', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.themHoanTien);
router.post('/hoan-tien/:id/xac-nhan', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.xacNhanHoanTien);
router.post('/hoan-tien/:id/hoan-tac', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.hoanTacHoanTien);
router.put('/hoan-tien/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.suaHoanTien);
router.delete('/hoan-tien/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), thanhToanController.xoaHoanTien);

// Thanh toán đơn đặt sân truyền thống
router.post('/', thanhToanController.thanhToanDon);
router.post('/pos', verifyToken, thanhToanController.thanhToanPOS);

export default router;
