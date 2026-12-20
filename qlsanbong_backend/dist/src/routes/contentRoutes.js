"use strict";
/**
 * =====================================================================
 * ROUTES: NỘI DUNG & QUẢN TRỊ (TIN TỨC, ABOUT US, LIÊN HỆ, BANNER)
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
const contentController = __importStar(require("../controllers/contentController"));
const captchaGuard_1 = require("../middlewares/captchaGuard");
const authMiddleware_1 = require("../middlewares/authMiddleware");
const router = express_1.default.Router();
// --- LOẠI TIN TỨC ---
router.get('/tin-tuc/loai-tin', contentController.layDanhSachLoaiTinTuc);
router.get('/tin-tuc/loai-tin/admin', contentController.layDanhSachLoaiTinTucAdmin);
router.post('/tin-tuc/loai-tin', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.themLoaiTinTuc);
router.put('/tin-tuc/loai-tin/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaLoaiTinTuc);
router.delete('/tin-tuc/loai-tin/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaLoaiTinTuc);
// --- TIN TỨC ---
router.get('/tin-tuc', contentController.layDanhSachTinTuc);
router.get('/tin-tuc/admin', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachTinTucAdmin);
router.get('/tin-tuc/:id', contentController.layChiTietTinTuc);
router.post('/tin-tuc/extract-url', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.trichXuatTinTucTuUrl);
router.post('/tin-tuc', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.themTinTuc);
router.put('/tin-tuc/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaTinTuc);
router.delete('/tin-tuc/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaTinTuc);
// --- ABOUT US ---
router.get('/about-us', contentController.layThongTinAboutUs);
router.put('/about-us', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.capNhatAboutUs);
// --- LIÊN HỆ ---
router.post('/lien-he', captchaGuard_1.invisibleCaptchaGuard, contentController.guiLienHe);
router.get('/lien-he', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachLienHe);
router.put('/lien-he/:id/trang-thai', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.capNhatTrangThaiLienHe);
router.post('/lien-he/:id/tra-loi', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.traLoiLienHe);
router.delete('/lien-he/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaLienHe);
// --- BANNER ---
router.get('/banner', contentController.layDanhSachBanner);
router.get('/banner/admin', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachBannerAdmin);
router.post('/banner/extract-video', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.trichXuatVideoBanner);
router.post('/banner', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.themBanner);
router.put('/banner/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaBanner);
router.delete('/banner/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaBanner);
// --- GÓI DỊCH VỤ PHẦN MỀM CHỦ SÂN ---
router.get('/goi-dich-vu', contentController.layDanhSachGoiDichVu);
router.post('/goi-dich-vu', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.themGoiDichVu);
router.put('/goi-dich-vu/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.capNhatGoiDichVu);
router.delete('/goi-dich-vu/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.xoaGoiDichVu);
// --- CÂU HỎI THƯỜNG GẶP (FAQ) ---
router.get('/cau-hoi', contentController.layDanhSachCauHoi);
router.get('/cau-hoi/admin', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachCauHoiAdmin);
router.post('/cau-hoi', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.themCauHoi);
router.put('/cau-hoi/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaCauHoi);
router.delete('/cau-hoi/:id', authMiddleware_1.verifyToken, (0, authMiddleware_1.authorizeRoles)('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaCauHoi);
exports.default = router;
