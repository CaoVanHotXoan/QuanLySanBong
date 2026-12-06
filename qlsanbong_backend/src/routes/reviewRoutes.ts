/**
 * =====================================================================
 * ROUTES QUẢN LÝ ĐÁNH GIÁ VÀ BÌNH LUẬN THEO CƠ SỞ
 * =====================================================================
 */

import { Router } from 'express';
import * as facilityReviewController from '../controllers/facilityReviewController';
import { verifyToken } from '../middlewares/authMiddleware';

const router = Router();

// Đánh giá theo cơ sở: đọc công khai, mọi thao tác ghi đều yêu cầu đăng nhập.
router.get('/co-so/:coSoId', facilityReviewController.layDanhGiaTheoCoSo);
router.post('/co-so', verifyToken, facilityReviewController.themDanhGiaCoSo);
router.delete('/co-so/:id', verifyToken, facilityReviewController.xoaDanhGiaCoSo);
router.put('/co-so/:id', verifyToken, facilityReviewController.suaDanhGiaCoSo);

export default router;

