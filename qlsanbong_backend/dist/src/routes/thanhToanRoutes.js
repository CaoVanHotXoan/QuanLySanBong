"use strict";
/**
 * =====================================================================
 * ROUTES: THANH TOÁN (/api/thanh-toan)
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
const thanhToanController = __importStar(require("../controllers/thanhToanController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
// =====================================================================
// PAYOS VIETQR MB BANK & SPORT247 COLLECTION
// =====================================================================
// 1. Tạo liên kết và mã VietQR thanh toán PayOS thu hộ qua Sport247
router.post('/payos/tao-link', authMiddleware_1.verifyToken, thanhToanController.taoThanhToanPayOS);
// 2. Kiểm tra trạng thái thanh toán từ PayOS (Polling / Xác nhận kết quả)
router.get('/payos/trang-thai/:orderCode', thanhToanController.kiemTraTrangThaiPayOS);
router.get('/che-do-demo', thanhToanController.layCheDoDemoChuyenKhoan);
router.put('/che-do-demo', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), thanhToanController.capNhatCheDoDemoChuyenKhoan);
// 3. Webhook nhận thông báo tự động từ PayOS (giữ route riêng để xử lý giao dịch cũ)
router.post('/payos/webhook', thanhToanController.xuLyWebhookPayOS);
router.post('/payos/webhook/:coSoId', thanhToanController.xuLyWebhookPayOS);
// 4. Cấu hình tài khoản ngân hàng cho từng cơ sở + Đối soát / Rút tiền Chủ sân
router.get('/cau-hinh-co-so', authMiddleware_1.verifyToken, thanhToanController.layDanhSachCauHinhThanhToanAdmin);
router.get('/cau-hinh-co-so/:coSoId', authMiddleware_1.verifyToken, thanhToanController.layCauHinhThanhToanCoSo);
router.put('/cau-hinh-co-so/:coSoId', authMiddleware_1.verifyToken, thanhToanController.capNhatCauHinhThanhToanCoSo);
router.get('/doi-soat', authMiddleware_1.verifyToken, thanhToanController.layTongQuanDoiSoat);
router.post('/rut-tien', authMiddleware_1.verifyToken, thanhToanController.taoYeuCauRutTien);
router.put('/rut-tien/:id', authMiddleware_1.verifyToken, thanhToanController.xuLyYeuCauRutTien);
router.put('/rut-tien/:id/sua', authMiddleware_1.verifyToken, thanhToanController.suaYeuCauRutTienAdmin);
router.delete('/rut-tien/:id', authMiddleware_1.verifyToken, thanhToanController.xoaYeuCauRutTienAdmin);
// 4. Xác nhận Webhook URL với hệ thống PayOS
router.post('/payos/confirm-webhook', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), thanhToanController.xacNhanWebhookUrl);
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
router.get('/hoan-tien', authMiddleware_1.verifyToken, thanhToanController.layDanhSachHoanTien);
router.post('/hoan-tien', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.themHoanTien);
router.post('/hoan-tien/:id/xac-nhan', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.xacNhanHoanTien);
router.post('/hoan-tien/:id/hoan-tac', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.hoanTacHoanTien);
router.put('/hoan-tien/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), thanhToanController.suaHoanTien);
router.delete('/hoan-tien/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), thanhToanController.xoaHoanTien);
// Thanh toán đơn đặt sân truyền thống
router.post('/', thanhToanController.thanhToanDon);
router.post('/pos', authMiddleware_1.verifyToken, thanhToanController.thanhToanPOS);
exports.default = router;
