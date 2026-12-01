import React from 'react';
import { DashboardWorkspace } from './Dashboard';

/**
 * Trang Dashboard Quản Lý Sân Dành Riêng Cho Chủ Sân (/chusan-dashboard)
 * Chứa đầy đủ các chức năng kinh doanh sân: Loại sân, Sân, Khung giờ, Dịch vụ, Nhập kho,
 * Đơn đặt sân & Thanh toán, Lịch cố định, Hủy/Đổi sân, Voucher & Khách hàng của sân.
 */
export default function ChuSanDashboardPage() {
  return <DashboardWorkspace portalMode="CHU_SAN" />;
}
