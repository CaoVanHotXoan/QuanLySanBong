"use strict";
/**
 * =====================================================================
 * ROUTES: QUẢN LÝ CƠ SỞ THỂ THAO, ĐA CHỦ SÂN & BẢN ĐỒ TOÀN QUỐC (/api/co-so)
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
const coSoController = __importStar(require("../controllers/coSoController"));
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
// Dữ liệu tổng hợp Footer (About_Us, Loại sân, Top 10 tỉnh/thành, Thống kê)
router.get('/footer', coSoController.layDuLieuFooter);
// Danh mục 34 đơn vị hành chính cấp tỉnh + Thống kê số lượng cơ sở
router.get('/tinh-thanh', coSoController.layDanhSachTinhThanh);
// Tìm kiếm nhanh cơ sở gần nhất theo GPS
router.get('/gan-nhat', coSoController.timKiemSanTheoGPS);
// Nhóm 2 - Cách 2: Yêu cầu đặt hộ (sân chưa liên kết)
router.get('/yeu-cau-dat-ho', coSoController.layDanhSachYeuCauDatHo);
router.get('/yeu-cau-dat-ho/cua-toi', authMiddleware_1.verifyToken, coSoController.layYeuCauDatHoCuaToi);
router.post('/yeu-cau-dat-ho', coSoController.guiYeuCauDatHo);
router.put('/yeu-cau-dat-ho/:id', coSoController.capNhatYeuCauDatHo);
router.delete('/yeu-cau-dat-ho/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaYeuCauDatHo);
// Nhóm 2 - Cách 3: Yêu cầu xác nhận quyền Chủ sân ("Bạn là chủ sân này?")
router.get('/yeu-cau-chu-san', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachYeuCauChuSan);
router.post('/yeu-cau-chu-san', authMiddleware_1.verifyToken, coSoController.guiYeuCauChuSan);
router.post('/yeu-cau-co-so-moi', authMiddleware_1.verifyToken, coSoController.guiYeuCauCoSoMoi);
router.put('/yeu-cau-chu-san/:id/phe-duyet-co-so', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.duyetYeuCauCoSoMoi);
router.put('/yeu-cau-chu-san/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.duyetYeuCauChuSan);
router.patch('/yeu-cau-chu-san/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatYeuCauChuSan);
router.delete('/yeu-cau-chu-san/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaYeuCauChuSan);
// Quản lý chủ sân dành cho Dashboard Admin
router.get('/admin/thong-ke', coSoController.layThongKeSanAdmin);
router.get('/admin/co-so', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachCoSoAdmin);
router.post('/admin/co-so', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.themCoSo);
router.put('/admin/co-so/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.suaCoSo);
router.get('/admin/chu-san', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layDanhSachChuSan);
router.get('/admin/co-so-co-the-gan-chu-san', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layCoSoCoTheGanChuSanAdmin);
router.get('/admin/goi-dich-vu', coSoController.layDanhSachCoSoGoiDichVu);
router.post('/admin/doi-tac', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.taoDoiTacChuSanAdmin);
router.post('/admin/co-so/:id/chu-san', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.taoTaiKhoanChuSanChoCoSo);
router.put('/admin/chu-san/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatChuSan);
router.delete('/admin/chu-san/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.voHieuHoaChuSan);
router.delete('/admin/co-so/:id/vinh-vien', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaVinhVienCoSoAdmin);
router.delete('/admin/co-so/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.xoaCoSo);
// Khách hàng đặt sân của Chủ Sân (/chusan-dashboard)
router.get('/chu-san/khach-hang', coSoController.layKhachHangTheoChuSan);
// Thống kê bản đồ 3 miền - 34 tỉnh/thành - môn thể thao
router.get('/ban-do/thong-ke', coSoController.layDuLieuBanDoTongHop);
router.get('/ban-do/phuong-xa', coSoController.layPhuongXaTheoTinh);
// Đồng bộ định kỳ địa giới hành chính (Admin)
router.get('/admin/dong-bo-dia-gioi/trang-thai', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.layTrangThaiDongBoDiaGioi);
router.put('/admin/dong-bo-dia-gioi/cau-hinh', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatCauHinhDongBoDiaGioi);
router.post('/admin/dong-bo-dia-gioi/chay-ngay', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.dongBoDiaGioiNgay);
// Kiểm tra quyền truy cập Màn hình quầy POS theo gói Cơ sở
router.get('/kiem-tra-pos', coSoController.kiemTraQuyenPOS);
// Thanh toán / Gia hạn Gói phần mềm (Cách 1 PayOS QR & Cách 3 Ví Thu Hộ)
router.get('/goi-dich-vu/kiem-tra-qr/:orderCode', coSoController.kiemTraQRThanhToanGoi);
router.post('/dang-ky-goi/tao-qr', authMiddleware_1.verifyToken, coSoController.taoQRDangKyGoi);
router.get('/dang-ky-goi/kiem-tra/:orderCode', authMiddleware_1.verifyToken, coSoController.kiemTraThanhToanDangKyGoi);
// Hỗ trợ lấy tọa độ GPS dễ dàng (từ Link Google Maps rút gọn hoặc Địa chỉ)
router.post('/giai-ma-link-map', coSoController.giaiMaLinkGoogleMaps);
router.get('/tim-toa-do', coSoController.timToaDoTheoDiaChi);
// Lấy danh sách cơ sở (lọc theo tỉnh thành, liên kết/tham khảo, từ khóa, GPS)
router.get('/', coSoController.layDanhSachCoSo);
// Chi tiết cơ sở & danh sách sân con
router.get('/:id', coSoController.layChiTietCoSo);
// Thêm, sửa, xóa cơ sở (Chủ sân / Admin)
router.post('/', coSoController.themCoSo);
router.post('/:id/goi-dich-vu/gia-han-vi', authMiddleware_1.verifyToken, coSoController.giaHanGoiBangVi);
router.post('/:id/goi-dich-vu/tao-qr', authMiddleware_1.verifyToken, coSoController.taoQRThanhToanGoi);
router.put('/:id/goi-dich-vu/tu-dong-gia-han', authMiddleware_1.verifyToken, coSoController.capNhatTuDongGiaHan);
router.put('/:id/lich-co-dinh', authMiddleware_1.verifyToken, coSoController.capNhatChoPhepLichCoDinh);
router.put('/:id/chinh-sach-huy-doi', authMiddleware_1.verifyToken, coSoController.capNhatChinhSachHuyDoiCoSo);
router.put('/:id/trang-thai-hien-thi', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), coSoController.capNhatTrangThaiHienThiCoSo);
router.put('/:id/goi-dich-vu', coSoController.capNhatGoiDichVuCoSo);
router.put('/:id/toa-do', coSoController.capNhatToaDoCoSo);
router.put('/:id', coSoController.suaCoSo);
router.delete('/:id', coSoController.xoaCoSo);
exports.default = router;
