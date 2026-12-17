/**
 * =====================================================================
 * ROUTES: NỘI DUNG & QUẢN TRỊ (TIN TỨC, ABOUT US, LIÊN HỆ, BANNER)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as contentController from '../controllers/contentController';
import { invisibleCaptchaGuard } from '../middlewares/captchaGuard';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';

const router: Router = express.Router();

// --- LOẠI TIN TỨC ---
router.get('/tin-tuc/loai-tin', contentController.layDanhSachLoaiTinTuc);
router.get('/tin-tuc/loai-tin/admin', contentController.layDanhSachLoaiTinTucAdmin);
router.post('/tin-tuc/loai-tin', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.themLoaiTinTuc);
router.put('/tin-tuc/loai-tin/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaLoaiTinTuc);
router.delete('/tin-tuc/loai-tin/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaLoaiTinTuc);

// --- TIN TỨC ---
router.get('/tin-tuc', contentController.layDanhSachTinTuc);
router.get('/tin-tuc/admin', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachTinTucAdmin);
router.get('/tin-tuc/:id', contentController.layChiTietTinTuc);
router.post('/tin-tuc/extract-url', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.trichXuatTinTucTuUrl);
router.post('/tin-tuc', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.themTinTuc);
router.put('/tin-tuc/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaTinTuc);
router.delete('/tin-tuc/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaTinTuc);

// --- ABOUT US ---
router.get('/about-us', contentController.layThongTinAboutUs);
router.put('/about-us', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.capNhatAboutUs);

// --- LIÊN HỆ ---
router.post('/lien-he', invisibleCaptchaGuard, contentController.guiLienHe);
router.get('/lien-he', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachLienHe);
router.put('/lien-he/:id/trang-thai', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.capNhatTrangThaiLienHe);
router.post('/lien-he/:id/tra-loi', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.traLoiLienHe);
router.delete('/lien-he/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaLienHe);

// --- BANNER ---
router.get('/banner', contentController.layDanhSachBanner);
router.get('/banner/admin', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachBannerAdmin);
router.post('/banner/extract-video', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.trichXuatVideoBanner);
router.post('/banner', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.themBanner);
router.put('/banner/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaBanner);
router.delete('/banner/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaBanner);

// --- GÓI DỊCH VỤ PHẦN MỀM CHỦ SÂN ---
router.get('/goi-dich-vu', contentController.layDanhSachGoiDichVu);
router.post('/goi-dich-vu', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.themGoiDichVu);
router.put('/goi-dich-vu/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.capNhatGoiDichVu);
router.delete('/goi-dich-vu/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'QUANTRIVIEN', 'QUAN_TRI'), contentController.xoaGoiDichVu);

// --- CÂU HỎI THƯỜNG GẶP (FAQ) ---
router.get('/cau-hoi', contentController.layDanhSachCauHoi);
router.get('/cau-hoi/admin', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.layDanhSachCauHoiAdmin);
router.post('/cau-hoi', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.themCauHoi);
router.put('/cau-hoi/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.suaCauHoi);
router.delete('/cau-hoi/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN'), contentController.xoaCauHoi);

export default router;
