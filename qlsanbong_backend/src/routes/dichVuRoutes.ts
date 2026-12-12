/**
 * =====================================================================
 * ROUTES: QUẢN LÝ DỊCH VỤ & KHO (/api/dich-vu)
 * =====================================================================
 */

import express, { Router } from 'express';
import * as dichVuController from '../controllers/dichVuController';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware';

const router: Router = express.Router();

// Lấy danh sách dịch vụ (Dich_Vu)
router.get('/', dichVuController.layDanhSachDichVu);

// Lấy danh sách phiếu nhập kho (Phieu_Nhap_Kho)
router.get('/phieu-nhap', dichVuController.layDanhSachPhieuNhapKho);

// Nhập kho dịch vụ
router.post('/nhap-kho', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN', 'NHAN_VIEN'), dichVuController.nhapKhoDichVu);

// Sửa phiếu nhập kho
router.put('/phieu-nhap/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), dichVuController.suaPhieuNhapKho);

// Xóa phiếu nhập kho
router.delete('/phieu-nhap/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), dichVuController.xoaPhieuNhapKho);

// Lấy danh sách chi tiết dịch vụ đã bán (Chi_Tiet_Dich_Vu)
router.get('/chi-tiet-ban-hang', dichVuController.layDanhSachChiTietDichVu);

// Bán/Thêm dịch vụ vào đơn đặt sân
router.post('/them-vao-don', verifyToken, dichVuController.themDichVuVaoDon);

// Cập nhật số lượng / Thêm / Xóa dịch vụ trong đơn đặt sân
router.post('/cap-nhat-don', verifyToken, dichVuController.capNhatDichVuDon);

// Thêm mới dịch vụ
router.post('/', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), dichVuController.themDichVu);

// Cập nhật dịch vụ
router.put('/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), dichVuController.suaDichVu);

// Xóa dịch vụ
router.delete('/:id', verifyToken, authorizeRoles('ADMIN', 'QUAN_TRI_VIEN', 'CHU_SAN'), dichVuController.xoaDichVu);

export default router;
