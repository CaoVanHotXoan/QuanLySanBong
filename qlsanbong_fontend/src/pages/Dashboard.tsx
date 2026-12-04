import React, { useState, useMemo, useEffect } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';

const LocationPickerMap = dynamic(() => import('../components/LocationPickerMap'), { ssr: false });
import { io, Socket } from 'socket.io-client';
import SoccerLoader from '../components/SoccerLoader';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  LayoutDashboard,
  Calendar,
  CalendarClock,
  CalendarDays,
  Repeat,
  Layers,
  Clock,
  Coffee,
  Users,
  BarChart3,
  Plus,
  Edit2,
  Trash2,
  Search,
  Bell,
  User,
  LogOut,
  CheckCircle2,
  AlertCircle,
  XCircle,
  X,
  CreditCard,
  Tag,
  DollarSign,
  Activity,
  PackagePlus,
  Receipt,
  QrCode,
  ShieldCheck,
  Sun,
  Moon,
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  Flame,
  ArrowUpRight,
  TrendingUp,
  Download,
  Check,
  RefreshCw,
  ArrowLeftRight,
  Trophy,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  FileText,
  Filter,
  Eye,
  Shield,
  ShoppingCart,
  Percent,
  FolderTree,
  Lock,
  ShieldAlert,
  ArrowLeft,
  Upload,
  ImageIcon,
  Loader2,
  Minus,
  PieChart,
  ExternalLink,
  Zap,
  BarChart,
  MessageSquare,
  MessageSquareReply,
  Send,
  Save,
  Menu,
  Code2,
  RotateCcw,
  Landmark,
  Ticket,
  Building2,
  Crown,
  Wallet
} from 'lucide-react';
import { AuthUser } from './Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem } from '../services/contentService';
import SwaggerApiDocs from '../components/SwaggerApiDocs';

// Logo hình con chim (Đại học Lạc Hồng) đồng bộ toàn bộ trang web
function SoccerBallIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <img
      src="/logo-bird-transparent.png"
      alt="Logo"
      className={`${className} object-contain`}
    />
  );
}

// =====================================================================
// 1. ĐỊNH NGHĨA KIỂU DỮ LIỆU & TABS (ÁNH XẠ 11 BẢNG CSDL)
// =====================================================================

export type TabType =
  // 1. Nhóm Thống Kê & Tổng Quan
  | 'OVERVIEW'
  | 'CHU_SAN_CO_SO'
  | 'GOI_DICH_VU'
  | 'CO_SO_CUA_TOI'
  | 'KHACH_HANG_SAN'
  | 'ABOUT_US'
  | 'BANNER'
  | 'LIEN_HE'
  | 'VOUCHER'
  // 2. Nhóm Quản Lý Tin Tức
  | 'LOAI_TIN_TUC'
  | 'TIN_TUC'
  // 3. Quản Lý Sân Bóng (San_Bong, Loai_San, Khung_Gio_Gia)
  | 'SAN_BONG'
  | 'LOAI_SAN_GIA'
  // 4. Dịch Vụ & Kho (Dich_Vu, Phieu_Nhap_Kho)
  | 'DICH_VU'
  | 'PHIEU_NHAP_KHO'
  // 5. Tài Chính & Giao Dịch (Don_Dat_San & Thanh_Toan, Lich_Su_Hoan_Tien, Khung_Gio, Lich_Co_Dinh)
  | 'DON_DAT_THANH_TOAN'
  | 'DOI_SOAT_RUT_TIEN'
  | 'LICH_CO_DINH'
  | 'HOAN_TIEN'
  | 'KHUNG_GIO'
  // 6. Hệ Thống & Phân Quyền (Nguoi_Dung, Vai_Tro, OpenAPI)
  | 'NGUOI_DUNG'
  | 'VAI_TRO'
  | 'CHUC_NANG'
  | 'OPENAPI';

// Danh sách các khung giờ 24h từ 00:00 đến 24:00
export const TIME_OPTIONS_24H: string[] = [
  '00:00', '00:30', '01:00', '01:30', '02:00', '02:30', '03:00', '03:30',
  '04:00', '04:30', '05:00', '05:30', '06:00', '06:30', '07:00', '07:30',
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30',
  '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30',
  '24:00'
];

// Helper chuẩn hóa dữ liệu ô nhập số: Cho phép xóa rỗng '', tự động bỏ số 0 đứng đầu thừa (VD: '0500' -> 500, '0' -> 0)
export const parseCleanNumberInput = (value: string | number, allowDecimal = false): any => {
  if (value === '' || value === undefined || value === null) return '';
  let cleaned = String(value).trim();
  // Bỏ số 0 thừa đứng đầu (ví dụ: '0500' -> '500', '00' -> '0'), trừ số thập phân '0.xxx'
  if (!allowDecimal || !cleaned.includes('.')) {
    cleaned = cleaned.replace(/^0+(?=\d)/, '');
  }
  const parsed = allowDecimal ? parseFloat(cleaned) : parseInt(cleaned, 10);
  return isNaN(parsed) ? '' : parsed;
};

// 1. San_Bong
export interface SanBong {
  id: number;
  ma_loai_san: number;
  ten_san: string;
  ten_loai?: string;
  hinh_anh: string;
  don_gia_phut: number;
  trang_thai: 'SAN_SANG' | 'BAO_TRI' | 'KHOA_SAN';
  tien_ich?: string | null;
}

// 2. Loai_San
export interface LoaiSan {
  id: number;
  ten_loai: string;
  mo_ta: string;
  icon?: string | null;
  trang_thai?: boolean;
}

// 3. Khung_Gio (CSDL SQL Server)
export interface KhungGio {
  id: number;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  nhan_hien_thi: string;
  thu_tu: number;
  trang_thai: boolean;
}

// 4. Don_Dat_San
export interface DonDatSan {
  id: number;
  ma_nguoi_dung: number;
  ten_khach_hang: string;
  so_dien_thoai: string;
  ma_san: number;
  ten_san: string;
  ngay_da: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  khung_gio?: string;
  tien_san: number;
  tong_tien: number;
  phuong_thuc?: 'TIEN_MAT' | 'CHUYEN_KHOAN' | string;
  tien_coc_da_tra?: number;
  so_tien_da_tra?: number;
  kieu_dat?: 'CO_DINH' | 'LINH_HOAT';
  so_phut_da?: number;
  ghi_chu?: string;
  trang_thai: 'DA_COC' | 'DA_THANH_TOAN' | 'CHO_XAC_NHAN' | 'DA_CHOT' | 'HOAN_THANH' | 'DA_HUY' | string;
  da_vao_san?: boolean | number;
  gio_vao_san?: string;
  trang_thai_vao_san?: string;
  dich_vu_da_dung?: {
    ma_dich_vu: number;
    ten_dich_vu: string;
    so_luong: number;
    gia_luc_ban: number;
    don_vi_tinh?: string;
    thanh_tien?: number;
  }[];
  chi_tiet_dich_vu?: {
    id?: number;
    ma_dich_vu: number;
    ten_dich_vu: string;
    so_luong: number;
    gia_luc_ban?: number;
    don_gia?: number;
    don_vi_tinh?: string;
    thanh_tien?: number;
  }[];
  ma_loai_san?: number;
  ten_loai?: string;
  ma_voucher?: string;
  tien_giam_gia?: number;
}

// 5. Chi_Tiet_Dich_Vu
export interface ChiTietDichVu {
  id: number;
  ma_don_dat: number;
  ten_khach_hang?: string;
  ten_san?: string;
  ma_dich_vu: number;
  ten_dich_vu: string;
  don_vi_tinh: string;
  so_luong: number;
  gia_luc_ban: number;
  thanh_tien: number;
  ngay_tao?: string;
}

// 6. Dich_Vu
export interface DichVu {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
  hinh_anh?: string | null;
}

// 7. Phieu_Nhap_Kho
export interface PhieuNhapKho {
  id: number;
  ma_dich_vu: number;
  ten_dich_vu?: string;
  don_vi_tinh?: string;
  so_luong_nhap: number;
  gia_nhap: number;
  tong_tien_nhap?: number;
  ngay_nhap: string;
}

// 8. Thanh_Toan
export interface ThanhToan {
  id: number;
  ma_don_dat: number;
  ten_khach_hang?: string;
  so_dien_thoai?: string;
  ten_san?: string;
  ngay_da?: string;
  so_tien: number;
  phuong_thuc: 'TIEN_MAT' | 'CHUYEN_KHOAN';
  loai_thanh_toan: 'DAT_COC' | 'TRA_HET';
  ma_giao_dich?: string;
  ngay_thanh_toan: string;
}

// 9. Lich_Su_Hoan_Tien
export interface LichSuHoanTien {
  id: number;
  ma_don_dat: number;
  ten_khach_hang?: string;
  so_dien_thoai?: string;
  ten_san?: string;
  ngay_da?: string;
  so_tien_hoan: number;
  ty_le_hoan: number;
  ly_do_huy: string;
  ngay_hoan: string;
  ten_ngan_hang?: string;
  so_tai_khoan?: string;
  ten_chu_tai_khoan?: string;
  trang_thai_hoan?: string;
  ngay_chuyen_khoan?: string;
  ghi_chu_admin?: string;
}

// 9.1. Lich_Su_Doi_San
export interface LichSuDoiSan {
  id: number;
  ma_don_dat: number;
  ma_nguoi_dung?: number;
  ten_khach_hang?: string;
  so_dien_thoai?: string;
  email?: string;
  ma_san_cu?: number;
  ten_san_cu?: string;
  ma_san_moi?: number;
  ten_san_moi?: string;
  ngay_da_cu?: string;
  ngay_da_cu_dmy?: string;
  ngay_da_moi?: string;
  ngay_da_moi_dmy?: string;
  gio_bat_dau_cu?: string;
  gio_ket_thuc_cu?: string;
  gio_bat_dau_moi?: string;
  gio_ket_thuc_moi?: string;
  tien_san_cu?: number;
  tien_san_moi?: number;
  da_thanh_toan_cu?: number;
  chenh_lech_tien?: number;
  tien_chenh_lech?: number;
  tien_bu_da_tra?: number;
  tien_thua_hoan?: number;
  hinh_thuc_nhan_tien_thua?: string;
  hinh_thuc_xu_ly?: string;
  ten_ngan_hang?: string;
  ngan_hang_nhan?: string;
  so_tai_khoan?: string;
  so_tai_khoan_nhan?: string;
  ten_chu_tai_khoan?: string;
  ly_do_doi?: string;
  ghi_chu?: string;
  ngay_doi?: string;
  nguoi_thuc_hien?: string;
}

// 10. Nguoi_Dung
export interface NguoiDung {
  id: number;
  ho_ten: string;
  ten_dang_nhap?: string | null;
  email?: string | null;
  so_dien_thoai: string;
  mat_khau?: string;
  vai_tro: 'ADMIN' | 'NHAN_VIEN' | 'CHU_SAN' | 'KHACH_HANG' | string;
  MaVaiTro?: number;
  TenVaiTro?: string;
  ma_chu_san_quan_ly?: number | null;
  anh_dai_dien?: string;
  ngay_tao: string;
}

// 11. Vai_Tro
export interface CauHinhHeThong {
  ma_cau_hinh: string;
  ten_cau_hinh: string;
  gia_tri: string;
  mo_ta?: string;
  ngay_cap_nhat?: string;
}

export interface VaiTro {
  MaVaiTro: number;
  TenVaiTro: string;
  MoTa: string;
}

import { getApiBaseUrl } from '../utils/apiConfig';

const API_BASE = (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && (!process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL.includes('localhost')))
  ? 'https://qlsbbackend.vercel.app/api'
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api');

const getAuthHeaders = () => {
  const token = typeof window !== 'undefined'
    ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
    : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

const formatVNDate = (dateStr?: string) => {
  if (!dateStr) return '';
  const raw = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = raw.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return raw;
};

const formatTimeSlot = (timeVal?: any) => {
  if (!timeVal) return '';
  const s = String(timeVal).trim();
  if (s.includes('T')) {
    return s.split('T')[1].slice(0, 5);
  }
  if (s.includes(' ')) {
    return s.split(' ')[1].slice(0, 5);
  }
  return s.slice(0, 5);
};


interface SidebarItem {
  id: TabType;
  label: string;
  icon: any;
  badge?: string;
  tableHint?: string;
}

interface SidebarGroup {
  groupTitle: string;
  groupIcon: any;
  items: SidebarItem[];
}

// Cấu trúc cây Menu Sidebar dành cho ADMIN SÀN (/Dashboard)
const ADMIN_SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    groupTitle: 'THỐNG KÊ & QUẢN TRỊ SÀN',
    groupIcon: BarChart3,
    items: [
      { id: 'OVERVIEW', label: 'Dashboard Tổng Quan Sàn', icon: LayoutDashboard, badge: 'KPI' },
      { id: 'CHU_SAN_CO_SO', label: 'Chủ Sân & Duyệt Yêu Cầu', icon: Building2, badge: 'Mới' },
      { id: 'GOI_DICH_VU', label: 'Quản Lý Gói Phần Mềm', icon: Crown, badge: '3 Gói', tableHint: 'Goi_Dich_Vu' },
      { id: 'DOI_SOAT_RUT_TIEN', label: 'Chi Trả & Đối Soát Chủ Sân', icon: DollarSign, badge: 'Mới' },
      { id: 'LOAI_SAN_GIA', label: 'Quản Lý Loại Sân', icon: Layers, tableHint: 'Loai_San' },
      { id: 'KHUNG_GIO', label: 'Bảng Khung Giờ Hệ Thống', icon: Clock, tableHint: 'Khung_Gio' },
      { id: 'ABOUT_US', label: 'Quản Lý About Us', icon: Sparkles, tableHint: 'About_Us' },
      { id: 'BANNER', label: 'Quản Lý Banner', icon: ImageIcon, tableHint: 'Banner' },
      { id: 'LIEN_HE', label: 'Quản Lý Liên Hệ', icon: Mail, tableHint: 'Lien_He' }
    ]
  },
  {
    groupTitle: 'QUẢN LÝ TIN TỨC',
    groupIcon: FileText,
    items: [
      { id: 'LOAI_TIN_TUC', label: 'Loại Tin Tức', icon: FolderTree, tableHint: 'Loai_Tin_Tuc' },
      { id: 'TIN_TUC', label: 'Tin Tức & Bài Viết', icon: FileText, tableHint: 'Tin_Tuc' }
    ]
  },
  {
    groupTitle: 'HỆ THỐNG & PHÂN QUYỀN',
    groupIcon: Users,
    items: [
      { id: 'NGUOI_DUNG', label: 'Danh Sách Người Dùng', icon: User, tableHint: 'Nguoi_Dung' },
      { id: 'VAI_TRO', label: 'Phân Quyền & Vai Trò', icon: ShieldCheck, tableHint: 'Vai_Tro' },
      { id: 'OPENAPI', label: 'OpenAPI (Swagger)', icon: Code2, badge: 'API' }
    ]
  }
];

// Cấu trúc cây Menu Sidebar dành cho CHỦ SÂN (/chusan-dashboard)
const CHU_SAN_SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    groupTitle: 'THỐNG KÊ & CƠ SỞ',
    groupIcon: BarChart3,
    items: [
      { id: 'OVERVIEW', label: 'Tổng Quan Kinh Doanh', icon: LayoutDashboard, badge: 'KPI' },
      { id: 'CO_SO_CUA_TOI', label: 'Thông Tin Cơ Sở Sân', icon: Building2, tableHint: 'Co_So' },
      { id: 'VOUCHER', label: 'Quản Lý Voucher', icon: Ticket, badge: 'Ưu Đãi', tableHint: 'Khuyen_Mai' }
    ]
  },
  {
    groupTitle: 'QUẢN LÝ SÂN BÓNG',
    groupIcon: Trophy,
    items: [
      { id: 'SAN_BONG', label: 'Danh Sách Sân', icon: Layers, tableHint: 'San' }
    ]
  },
  {
    groupTitle: 'DỊCH VỤ & KHO HÀNG',
    groupIcon: ShoppingCart,
    items: [
      { id: 'DICH_VU', label: 'Danh Mục Dịch Vụ', icon: PackagePlus, tableHint: 'Dich_Vu' },
      { id: 'PHIEU_NHAP_KHO', label: 'Quản Lý Nhập Kho', icon: Download, tableHint: 'Phieu_Nhap_Kho' }
    ]
  },
  {
    groupTitle: 'TÀI CHÍNH & GIAO DỊCH',
    groupIcon: CreditCard,
    items: [
      { id: 'DON_DAT_THANH_TOAN', label: 'Đơn Đặt Sân & Thanh Toán', icon: Receipt, tableHint: 'Don_Dat_San, Thanh_Toan' },
      { id: 'DOI_SOAT_RUT_TIEN', label: 'Ngân Hàng & Ví Rút Tiền', icon: CreditCard, badge: 'Mới', tableHint: 'Yeu_Cau_Rut_Tien' },
      { id: 'LICH_CO_DINH', label: 'Hợp Đồng Lịch Cố Định', icon: CalendarClock, tableHint: 'Lich_Co_Dinh' },
      { id: 'HOAN_TIEN', label: 'Hủy Sân và Đổi Sân', icon: ArrowLeftRight, tableHint: 'Lich_Su_Hoan_Tien, Lich_Su_Doi_San' }
    ]
  },
  {
    groupTitle: 'NHÂN VIÊN & KHÁCH HÀNG',
    groupIcon: Users,
    items: [
      { id: 'NGUOI_DUNG', label: 'Quản Lý Nhân Viên', icon: User, tableHint: 'Nguoi_Dung' },
      { id: 'KHACH_HANG_SAN', label: 'Khách Hàng Đặt Sân', icon: Users, tableHint: 'Khach_Hang' }
    ]
  }
];

// =====================================================================
// COMPONENT PHÂN TRANG CHUẨN CHO CÁC BẢNG TRONG DASHBOARD (10 BẢN GHI/TRANG)
// =====================================================================
interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  isDarkMode?: boolean;
}

function TablePagination({
  currentPage,
  totalItems,
  pageSize = 10,
  onPageChange,
  isDarkMode = true,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages: number[] = [];
  const maxButtons = 5;
  let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
  let endPage = Math.min(totalPages, startPage + maxButtons - 1);
  if (endPage - startPage + 1 < maxButtons) {
    startPage = Math.max(1, endPage - maxButtons + 1);
  }
  for (let p = startPage; p <= endPage; p++) {
    pages.push(p);
  }

  return (
    <div
      className={`p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t text-xs font-bold ${
        isDarkMode
          ? 'border-emerald-900/40 bg-[#0b132b] text-slate-300'
          : 'border-slate-200 bg-slate-50 text-slate-700'
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-medium">
        <span>Hiển thị</span>
        <span className="font-black text-emerald-600 dark:text-emerald-400">
          {startItem} - {endItem}
        </span>
        <span>trên tổng số</span>
        <span className="font-black text-emerald-600 dark:text-emerald-400">
          {totalItems}
        </span>
        <span>bản ghi (Trang {currentPage} / {totalPages})</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage <= 1
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
          title="Về trang đầu"
        >
          &laquo;
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage <= 1
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
        >
          Trước
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={`min-w-8 h-8 px-2 rounded-lg text-xs font-black transition-all ${
              p === currentPage
                ? 'bg-emerald-600 text-white shadow-md scale-105'
                : 'hover:bg-slate-200 dark:hover:bg-emerald-900/50 border border-slate-300 dark:border-emerald-900/40 text-slate-700 dark:text-slate-200 cursor-pointer'
            }`}
          >
            {p}
          </button>
        ))}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage >= totalPages
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
        >
          Sau
        </button>
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${
            currentPage >= totalPages
              ? 'opacity-30 cursor-not-allowed border-transparent text-slate-400'
              : 'hover:bg-emerald-600 hover:text-white border-slate-300 dark:border-emerald-900/60 text-slate-700 dark:text-slate-200 cursor-pointer shadow-sm'
          }`}
          title="Đến trang cuối"
        >
          &raquo;
        </button>
      </div>
    </div>
  );
}

export function DashboardWorkspace({ portalMode = 'ADMIN' }: { portalMode?: 'ADMIN' | 'CHU_SAN' }) {
  const router = useRouter();
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);
  const [activeTab, setActiveTab] = useState<TabType>('OVERVIEW');

  // State Đa Chủ Sân & Quản trị Sàn
  const [ownerCoSoList, setOwnerCoSoList] = useState<any[]>([]);
  const [selectedOwnerCoSoId, setSelectedOwnerCoSoId] = useState<number | null>(1);
  const [adminSanStats, setAdminSanStats] = useState<any>(null);
  const [adminChuSanList, setAdminChuSanList] = useState<any[]>([]);
  const [adminYeuCauChuSan, setAdminYeuCauChuSan] = useState<any[]>([]);
  const [adminYeuCauDatHo, setAdminYeuCauDatHo] = useState<any[]>([]);
  const [ownerApprovalModal, setOwnerApprovalModal] = useState<any>(null);
  const [ownerEditModal, setOwnerEditModal] = useState<any>(null);
  const [claimEditModal, setClaimEditModal] = useState<any>(null);
  const [chuSanCustomers, setChuSanCustomers] = useState<any[]>([]);
  const [customerSearchKeyword, setCustomerSearchKeyword] = useState<string>('');
  const [coSoEditForm, setCoSoEditForm] = useState<any>(null);
  const [isSavingCoSo, setIsSavingCoSo] = useState<boolean>(false);

  // Quản Lý 3 Gói Phần Mềm Chủ Sân theo Cơ Sở (Admin) & Phân Quyền Theo Gói (Chủ Sân)
  const [goiDichVuList, setGoiDichVuList] = useState<any[]>([]);
  const [adminCoSoPackages, setAdminCoSoPackages] = useState<any[]>([]);
  const [adminPackageHistory, setAdminPackageHistory] = useState<any[]>([]);
  const [packageSearch, setPackageSearch] = useState<string>('');
  const [claimSelectedPackages, setClaimSelectedPackages] = useState<Record<number, { ma_goi_dich_vu: number; so_thang: number }>>({});
  const [editGoiModal, setEditGoiModal] = useState<{ isOpen: boolean; data: any; isSaving?: boolean }>({
    isOpen: false,
    data: {}
  });
  const [assignCoSoPackageModal, setAssignCoSoPackageModal] = useState<{
    isOpen: boolean;
    coSo: any;
    ma_goi_dich_vu: number;
    so_thang: number;
    gia_thuc_thu: string;
    ghi_chu: string;
    isSaving?: boolean;
  }>({
    isOpen: false,
    coSo: null,
    ma_goi_dich_vu: 1,
    so_thang: 1,
    gia_thuc_thu: '',
    ghi_chu: ''
  });
  const [ownerPackageModal, setOwnerPackageModal] = useState<{
    isOpen: boolean;
    ma_goi_dich_vu: number;
    so_thang: number;
    isSubmittingWallet: boolean;
    isCreatingQR: boolean;
    isTogglingAutoRenew: boolean;
    qrData: any | null;
  }>({
    isOpen: false,
    ma_goi_dich_vu: 1,
    so_thang: 1,
    isSubmittingWallet: false,
    isCreatingQR: false,
    isTogglingAutoRenew: false,
    qrData: null
  });

  // Cấu hình tài khoản ngân hàng và Ví Đối Soát / Rút Tiền
  const [bankList, setBankList] = useState<any[]>([]);
  const [paymentConfigForm, setPaymentConfigForm] = useState<any>({
    ty_le_phi_san: 0,
    ten_ngan_hang: '',
    ma_bin_ngan_hang: '',
    so_tai_khoan: '',
    ten_chu_tai_khoan: ''
  });
  const [isSavingPaymentCfg, setIsSavingPaymentCfg] = useState<boolean>(false);
  const [payoutOverview, setPayoutOverview] = useState<{
    summary: {
      doanh_thu_truc_tiep: number;
      tong_san_thu_ho: number;
      tong_phi_san: number;
      so_du_kha_dung: number;
      dang_cho_chi_tra: number;
      da_chi_tra: number;
      so_giao_dich_chua_rut: number;
    };
    requests: any[];
  }>({
    summary: {
      doanh_thu_truc_tiep: 0,
      tong_san_thu_ho: 0,
      tong_phi_san: 0,
      so_du_kha_dung: 0,
      dang_cho_chi_tra: 0,
      da_chi_tra: 0,
      so_giao_dich_chua_rut: 0
    },
    requests: []
  });
  const [payoutNote, setPayoutNote] = useState<string>('');
  const [isCreatingPayoutReq, setIsCreatingPayoutReq] = useState<boolean>(false);
  const [adminCoSoPayConfigs, setAdminCoSoPayConfigs] = useState<any[]>([]);
  const [payoutProcessModal, setPayoutProcessModal] = useState<{
    isOpen: boolean;
    item: any | null;
    ma_giao_dich_chi: string;
    ghi_chu_admin: string;
  }>({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' });
  const [isProcessingPayout, setIsProcessingPayout] = useState<boolean>(false);

  // Quản lý phân trang cho từng Tab (10 bản ghi/trang)
  const [tabPages, setTabPages] = useState<Record<string, number>>({});
  const getTabPage = (tabKey: string) => tabPages[tabKey] || 1;
  const setTabPage = (tabKey: string, page: number) => {
    setTabPages((prev) => ({ ...prev, [tabKey]: page }));
  };

  const getPaginatedData = <T,>(list: T[], tabKey: string, pageSize = 10) => {
    const rawPage = getTabPage(tabKey);
    const total = (list || []).length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(Math.max(1, rawPage), totalPages);
    const startIndex = (currentPage - 1) * pageSize;
    return {
      items: (list || []).slice(startIndex, startIndex + pageSize),
      currentPage,
      totalItems: total,
      pageSize,
    };
  };

  // Quản lý xác thực & Phân quyền Admin
  const [currentAdminUser, setCurrentAdminUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  // Dữ liệu 11 Bảng CSDL từ SQL Server (100% Real Database Data)
  const [courtList, setCourtList] = useState<SanBong[]>([]);
  const [categoryList, setCategoryList] = useState<LoaiSan[]>([]);
  const [bookingList, setBookingList] = useState<DonDatSan[]>([]);
  const [fixedScheduleList, setFixedScheduleList] = useState<any[]>([]);
  const [fixedScheduleModal, setFixedScheduleModal] = useState<{
    isOpen: boolean;
    data: {
      ma_nguoi_dung?: number | '';
      ma_san: number | '';
      ten_doi_bong: string;
      so_dien_thoai: string;
      cac_thu_trong_tuan: string[];
      gio_bat_dau: string;
      gio_ket_thuc: string;
      tu_ngay: string;
      den_ngay: string;
      don_gia_moi_buoi: number;
      tien_coc: number;
      bo_qua_ngay_trung: boolean;
      ghi_chu: string;
    };
    checkResult: {
      checked: boolean;
      loading: boolean;
      tong_so_buoi_du_kien?: number;
      so_buoi_hop_le?: number;
      so_buoi_bi_trung?: number;
      tong_tien_du_kien?: number;
      hop_le_hoan_toan?: boolean;
      chi_tiet_ngay?: any[];
      error?: string;
    };
  }>({
    isOpen: false,
    data: {
      ma_nguoi_dung: '',
      ma_san: '',
      ten_doi_bong: '',
      so_dien_thoai: '',
      cac_thu_trong_tuan: ['2', '4', '6'],
      gio_bat_dau: '18:30',
      gio_ket_thuc: '20:00',
      tu_ngay: '',
      den_ngay: '',
      don_gia_moi_buoi: 300000,
      tien_coc: 1000000,
      bo_qua_ngay_trung: false,
      ghi_chu: ''
    },
    checkResult: {
      checked: false,
      loading: false
    }
  });
  const [viewScheduleSessionsModal, setViewScheduleSessionsModal] = useState<{
    isOpen: boolean;
    schedule: any | null;
    sessions: any[];
    loading: boolean;
  }>({
    isOpen: false,
    schedule: null,
    sessions: [],
    loading: false
  });
  const [editFixedScheduleModal, setEditFixedScheduleModal] = useState<{
    isOpen: boolean;
    submitting: boolean;
    data: {
      id: number;
      ma_nguoi_dung?: number | '';
      ten_doi_bong: string;
      so_dien_thoai: string;
      don_gia_moi_buoi: number;
      tien_coc: number;
      trang_thai: string;
      ghi_chu: string;
      ten_san?: string;
      gio_bat_dau?: string;
      gio_ket_thuc?: string;
      cac_thu_trong_tuan?: string;
      tu_ngay?: string;
      den_ngay?: string;
      tong_so_buoi?: number;
    };
  }>({
    isOpen: false,
    submitting: false,
    data: {
      id: 0,
      ma_nguoi_dung: '',
      ten_doi_bong: '',
      so_dien_thoai: '',
      don_gia_moi_buoi: 0,
      tien_coc: 0,
      trang_thai: 'DANG_HIEU_LUC',
      ghi_chu: ''
    }
  });
  const [fixedScheduleSearch, setFixedScheduleSearch] = useState<string>('');
  const [fixedScheduleStatusFilter, setFixedScheduleStatusFilter] = useState<string>('ALL');
  const [fixedScheduleCourtFilter, setFixedScheduleCourtFilter] = useState<string>('ALL');
  const [serviceDetailList, setServiceDetailList] = useState<ChiTietDichVu[]>([]);
  const [serviceList, setServiceList] = useState<DichVu[]>([]);
  const [inventoryList, setInventoryList] = useState<PhieuNhapKho[]>([]);
  const [paymentList, setPaymentList] = useState<ThanhToan[]>([]);
  const [refundList, setRefundList] = useState<LichSuHoanTien[]>([]);
  const [exchangeList, setExchangeList] = useState<LichSuDoiSan[]>([]);
  const [cancelExchangeSubTab, setCancelExchangeSubTab] = useState<'HUY_SAN' | 'DOI_SAN'>('HUY_SAN');
  const [exchangeSearch, setExchangeSearch] = useState<string>('');
  const [exchangeModal, setExchangeModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: any;
  }>({
    isOpen: false,
    mode: 'ADD',
    data: {}
  });
  const [adminRefundQRModal, setAdminRefundQRModal] = useState<LichSuHoanTien | null>(null);
  const [confirmRefundModal, setConfirmRefundModal] = useState<{
    isOpen: boolean;
    data: LichSuHoanTien | null;
    ghiChuAdmin: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    ghiChuAdmin: '',
    isSubmitting: false
  });
  const [revertRefundModal, setRevertRefundModal] = useState<{
    isOpen: boolean;
    data: LichSuHoanTien | null;
    lyDoHoanTac: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    lyDoHoanTac: '',
    isSubmitting: false
  });
  const [khungGioList, setKhungGioList] = useState<KhungGio[]>([]);
  const [userList, setUserList] = useState<NguoiDung[]>([]);
  const [roleList, setRoleList] = useState<VaiTro[]>([]);
  const [configList, setConfigList] = useState<CauHinhHeThong[]>([
    {
      ma_cau_hinh: 'GMAIL_SMTP_ENABLED',
      ten_cau_hinh: 'Gửi Email & OTP qua Gmail SMTP',
      gia_tri: '1',
      mo_ta: 'Bật/Tắt chức năng gửi mã OTP và email thông báo qua máy chủ Google Gmail SMTP'
    }
  ]);
  const [isUpdatingConfig, setIsUpdatingConfig] = useState<string | null>(null);
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);

  // Dữ liệu mở rộng: Banner, Liên Hệ, Loại Tin Tức, Tin Tức, About Us
  const [bannerList, setBannerList] = useState<BannerItem[]>([]);
  const [lienHeList, setLienHeList] = useState<LienHePayload[]>([]);
  const [loaiTinList, setLoaiTinList] = useState<LoaiTinTuc[]>([]);
  const [newsList, setNewsList] = useState<TinTucItem[]>([]);
  const [aboutUsData, setAboutUsData] = useState<AboutUsData>({
    ten_trung_tam: 'Trung Tâm Thể Thao Sport247',
    hotline: '0816344504',
    email: 'sinhvienxoan@gmail.com',
    dia_chi: 'Biên Hòa - Đồng Nai',
    link_map: '',
    gioi_thieu_ngan: '',
    bai_viet_about_us: '',
    link_facebook: '',
    link_zalo: ''
  });
  const [isSavingAboutUs, setIsSavingAboutUs] = useState<boolean>(false);

  const [bannerModal, setBannerModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<BannerItem> }>({
    isOpen: false,
    mode: 'ADD',
    data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 }
  });
  const [loaiTinModal, setLoaiTinModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LoaiTinTuc> }>({
    isOpen: false,
    mode: 'ADD',
    data: { trang_thai: 1 }
  });
  const [newsModal, setNewsModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<TinTucItem> }>({
    isOpen: false,
    mode: 'ADD',
    data: { ma_loai_tin: 1, trang_thai: 1 }
  });
  const [lienHeDetailModal, setLienHeDetailModal] = useState<{ isOpen: boolean; data: LienHePayload | null }>({
    isOpen: false,
    data: null
  });
  const [replyLienHeModal, setReplyLienHeModal] = useState<{
    isOpen: boolean;
    data: LienHePayload | null;
    tieu_de_tra_loi: string;
    noi_dung_tra_loi: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    data: null,
    tieu_de_tra_loi: '',
    noi_dung_tra_loi: '',
    isSubmitting: false,
  });

  // Quản lý Voucher & Khuyến Mãi
  const [voucherList, setVoucherList] = useState<VoucherAdminItem[]>([]);
  const [voucherSearch, setVoucherSearch] = useState<string>('');
  const [voucherFilterStatus, setVoucherFilterStatus] = useState<string>('ALL');
  const [voucherModal, setVoucherModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: Partial<VoucherAdminItem>;
    isSubmitting?: boolean;
  }>({
    isOpen: false,
    mode: 'ADD',
    data: {
      ma_code: '',
      tieu_de: '',
      mo_ta: '',
      loai_giam: 'PHAN_TRAM',
      gia_tri_giam: 10,
      giam_toi_da: 50000,
      don_toi_thieu: 0,
      chi_danh_cho_khach_moi: 0,
      gio_bat_dau: '',
      gio_ket_thuc: '',
      thu_trong_tuan: '',
      so_luong: '' as any,
      trang_thai: 1
    }
  });

  // Bộ lọc cho Đơn Đặt Sân & Thanh Toán
  const [filterCourtType, setFilterCourtType] = useState<string>('ALL');
  const [filterCourtId, setFilterCourtId] = useState<string>('ALL');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<'ALL' | 'TIEN_MAT' | 'CHUYEN_KHOAN'>('ALL');
  const [filterBookingStatus, setFilterBookingStatus] = useState<'ALL' | 'DA_THANH_TOAN' | 'DA_COC' | 'CHUA_THANH_TOAN' | 'DA_HUY'>('ALL');
  const [filterCustomerType, setFilterCustomerType] = useState<'ALL' | 'KHACH_LE' | 'KHACH_DAT'>('ALL');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [isUploadingLoaiSanIcon, setIsUploadingLoaiSanIcon] = useState<boolean>(false);
  const [isUploadingServiceImage, setIsUploadingServiceImage] = useState<boolean>(false);

  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 3800);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  // Xử lý tải ảnh từ File máy tính lên Cloudinary
  const handleUploadImageFile = async (file: File) => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: data.url } }));
        setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh lên Cloudinary thành công!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
      }
    } catch (err: any) {
      console.error('Lỗi upload file:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload ảnh' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Xử lý Dán link ảnh và chuyển sang lưu trữ trên Cloudinary
  const handleUploadImageUrl = async (url: string) => {
    if (!url || !url.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập đường link ảnh!' });
      return;
    }
    if (url.includes('cloudinary.com')) {
      setToastMessage({ type: 'info', message: 'Link ảnh này đã nằm trên Cloudinary!' });
      return;
    }
    setIsUploadingImage(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ url: url.trim() })
      });
      const data = await res.json();
      if (data.success && data.url) {
        setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: data.url } }));
        setToastMessage({ type: 'success', message: '☁️ Đã chuyển đổi và lưu ảnh lên Cloudinary!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi chuyển đổi link ảnh sang Cloudinary' });
      }
    } catch (err: any) {
      console.error('Lỗi upload url:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload ảnh từ link' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Xử lý tải file trực tiếp từ máy tính (ảnh hoặc video) cho Banner Modal
  const handleUploadBannerFile = async (file: File, type: 'IMAGE' | 'VIDEO') => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        if (type === 'VIDEO') {
          setBannerModal((prev) => ({
            ...prev,
            data: { ...prev.data, video_url: data.url, loai_banner: 'VIDEO' }
          }));
          setToastMessage({ type: 'success', message: '🎥 Đã tải file video lên Cloudinary thành công!' });
        } else {
          setBannerModal((prev) => ({
            ...prev,
            data: { ...prev.data, hinh_anh: data.url, loai_banner: 'IMAGE' }
          }));
          setToastMessage({ type: 'success', message: '🖼️ Đã tải file ảnh lên Cloudinary thành công!' });
        }
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi tải file lên máy chủ' });
      }
    } catch (err: any) {
      console.error('Lỗi upload banner file:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để upload file' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Xử lý tải file ảnh trực tiếp từ máy tính cho Tin Tức Modal
  const handleUploadNewsImageFile = async (file: File) => {
    setIsUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
      const res = await fetch(`${API_BASE}/upload`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });
      const data = await res.json();
      if (data.success && data.url) {
        setNewsModal((prev) => ({
          ...prev,
          data: { ...prev.data, hinh_anh: data.url }
        }));
        setToastMessage({ type: 'success', message: '🖼️ Đã tải ảnh bài viết lên Cloudinary thành công!' });
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi tải ảnh bài viết' });
      }
    } catch (err: any) {
      console.error('Lỗi upload news image:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ upload' });
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Hàm kiểm tra linh hoạt vai trò Admin
  const checkIsAdmin = (user: any): boolean => {
    if (!user) return false;
    const role = (user.vai_tro || user.TenVaiTro || user.role || '').trim().toUpperCase();
    const maVaiTro = Number(user.MaVaiTro);
    return (
      role === 'ADMIN' ||
      role === 'QUAN_TRI_VIEN' ||
      role === 'QUANTRIVIEN' ||
      maVaiTro === 1
    );
  };

  // Hàm kiểm tra vai trò Chủ Sân hoặc Admin (cho /chusan-dashboard)
  const checkIsAuthorizedForPortal = (user: any): boolean => {
    if (!user) return false;
    if (checkIsAdmin(user)) return true;
    if (portalMode === 'CHU_SAN') {
      const role = (user.vai_tro || user.TenVaiTro || user.role || '').trim().toUpperCase();
      const maVaiTro = Number(user.MaVaiTro);
      return role === 'CHU_SAN' || maVaiTro === 4;
    }
    return false;
  };

  // Kiểm tra quyền Admin khi tải trang (Bảo mật 2 lớp: Local + Xác thực Backend)
  const verifyAdminRole = async (silent: boolean = false): Promise<boolean> => {
    if (!silent) setIsAuthChecking(true);
    try {
      const token = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
        : '';
      const savedUserStr = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user') || '')
        : '';

      if (!token && !savedUserStr) {
        setCurrentAdminUser(null);
        setIsAuthorized(false);
        return false;
      }

      let parsedUser: any = null;
      if (savedUserStr) {
        try {
          parsedUser = JSON.parse(savedUserStr);
        } catch (err) {
          console.error('Lỗi parse saved user:', err);
        }
      }

      // Xác minh lại với server nếu có token
      if (token) {
        try {
          const res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok && data.success && data.data) {
            const serverUser = data.data;
            if (checkIsAuthorizedForPortal(serverUser)) {
              const userObj: AuthUser = {
                ...(parsedUser || {}),
                ...serverUser,
                id: serverUser.id || parsedUser?.id,
                ho_ten: serverUser.ho_ten || parsedUser?.ho_ten || 'Quản Trị Viên',
                email: serverUser.email || parsedUser?.email || 'Admin@gmail.com',
                so_dien_thoai: serverUser.so_dien_thoai || parsedUser?.so_dien_thoai || '',
                vai_tro: serverUser.vai_tro || parsedUser?.vai_tro || 'ADMIN',
                anh_dai_dien: serverUser.anh_dai_dien || parsedUser?.anh_dai_dien
              };
              const nextStr = JSON.stringify(userObj);
              if (nextStr !== savedUserStr) {
                localStorage.setItem('auth_user', nextStr);
              }
              setCurrentAdminUser((prev) => (prev && JSON.stringify(prev) === nextStr ? prev : userObj));
              setIsAuthorized(true);
              return true;
            } else {
              setCurrentAdminUser(serverUser);
              setIsAuthorized(false);
              return false;
            }
          }
        } catch (serverErr) {
          console.warn('Lỗi kết nối server xác thực, kiểm tra qua local storage:', serverErr);
        }
      }

      // Fallback kiểm tra từ local storage
      if (parsedUser && checkIsAuthorizedForPortal(parsedUser)) {
        setCurrentAdminUser((prev) => (prev && JSON.stringify(prev) === JSON.stringify(parsedUser) ? prev : parsedUser));
        setIsAuthorized(true);
        return true;
      }

      setCurrentAdminUser(parsedUser);
      setIsAuthorized(false);
      return false;
    } catch (e) {
      console.error('Lỗi xác thực Admin:', e);
      setCurrentAdminUser(null);
      setIsAuthorized(false);
      return false;
    } finally {
      if (!silent) setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    verifyAdminRole().then((isOk) => {
      if (isOk) {
        loadAllDataFromBackend();
      } else {
        // Chưa đăng nhập hoặc không phải ADMIN -> Chuyển hướng ngay về Trang chủ và bật modal đăng nhập
        router.replace('/?login=true&requireAdmin=true');
      }
    });

    const authKeys = new Set(['auth_user', 'auth_token', 'token', 'soccer_current_user']);
    const handleUserUpdated = (ev?: Event) => {
      if (ev && ev.type === 'storage') {
        const key = (ev as StorageEvent).key;
        if (key !== null && !authKeys.has(key)) return;
      }
      verifyAdminRole(true);
    };
    window.addEventListener('app:user-updated', handleUserUpdated);
    window.addEventListener('storage', handleUserUpdated);
    return () => {
      window.removeEventListener('app:user-updated', handleUserUpdated);
      window.removeEventListener('storage', handleUserUpdated);
    };
  }, []);

  // Lắng nghe Socket Real-time đồng bộ các khung giờ đang chọn và dữ liệu mới
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || (typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:5000` : 'http://localhost:5000');
    const socket: Socket = io(socketUrl, { transports: ['websocket', 'polling'] });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('booking_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('payment_success', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('service_updated', (payload?: any) => {
      if (payload?.data && payload.action === 'update') {
        setServiceList((prev) => prev.map((s) => (s.id === payload.data.id ? { ...s, ...payload.data } : s)));
      } else if (payload?.data && payload.action === 'create') {
        setServiceList((prev) => {
          const exists = prev.some(s => s.id === payload.data.id);
          return exists ? prev.map(s => s.id === payload.data.id ? payload.data : s) : [...prev, payload.data];
        });
      } else if (payload?.id && payload.action === 'delete') {
        setServiceList((prev) => prev.filter(s => s.id !== payload.id));
      }
      loadAllDataFromBackend(false);
    });

    socket.on('data_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('pitch_updated', () => {
      loadAllDataFromBackend(false);
    });

    socket.on('payout_updated', () => {
      loadPaymentAndPayoutData();
    });

    socket.on('owner_claim_updated', () => {
      if (portalMode === 'ADMIN') loadAllDataFromBackend(false);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Bảo vệ tab Quản Lý Loại Sân & Khung Giờ Hệ Thống: Chỉ Admin Sàn (/Dashboard) được phép mở
  useEffect(() => {
    if (portalMode === 'CHU_SAN' && (activeTab === 'LOAI_SAN_GIA' || activeTab === 'KHUNG_GIO')) {
      setActiveTab('OVERVIEW');
    }
  }, [portalMode, activeTab]);

  // Xử lý Đăng xuất Admin -> Chuyển hướng ngay về Trang chủ Khách hàng
  const handleAdminLogout = () => {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('token');
    localStorage.removeItem('soccer_current_user');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('app:logout'));
    }
    setCurrentAdminUser(null);
    setIsAuthorized(false);
    router.replace('/');
  };

  // Đồng bộ toàn bộ các bảng từ Backend CSDL Stored Procedures (Hỗ trợ Multi-Tenant Chủ Sân)
  const loadAllDataFromBackend = async (showSpinner: boolean = true, overrideCoSoId?: number) => {
    if (showSpinner) setIsLoading(true);
    try {
      // Xác định cơ sở & chủ sân đang hoạt động nếu ở chế độ CHU_SAN
      let activeCoSoId: number | null = overrideCoSoId || selectedOwnerCoSoId || null;
      let activeChuSanId: number | null = null;
      let isNonAdminChuSan = false;
      let savedUser: any = null;
      try {
        savedUser = JSON.parse(localStorage.getItem('auth_user') || 'null');
        if (savedUser?.id && !checkIsAdmin(savedUser)) {
          activeChuSanId = Number(savedUser.id);
          isNonAdminChuSan = true;
        }
      } catch (_e) {}

      let hasOwnerFacilities = true;
      if (portalMode === 'CHU_SAN') {
        const coSoUrl = activeChuSanId
          ? `${API_BASE}/co-so?ma_chu_san=${activeChuSanId}`
          : `${API_BASE}/co-so?da_lien_ket=1`;
        const csRes = await fetch(coSoUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (csRes?.success && Array.isArray(csRes.data) && csRes.data.length > 0) {
          setOwnerCoSoList(csRes.data);
          const matched = csRes.data.find((c: any) => c.id === activeCoSoId) || csRes.data[0];
          activeCoSoId = matched.id;
          activeChuSanId = matched.ma_chu_san || activeChuSanId;
          setSelectedOwnerCoSoId(matched.id);
          setCoSoEditForm({ ...matched });
        } else {
          hasOwnerFacilities = false;
          activeCoSoId = null;
          setOwnerCoSoList([]);
          setSelectedOwnerCoSoId(null);
          setCoSoEditForm({
            ten_co_so: '',
            dia_chi: '',
            quan_huyen: '',
            tinh_thanh: 'Đồng Nai',
            so_dien_thoai: savedUser?.so_dien_thoai || '',
            gio_mo_cua: '06:00',
            gio_dong_cua: '23:00',
            mo_ta: ''
          });
        }
      }

      // Nếu là Chủ sân mới chưa có cơ sở nào: Cô lập hoàn toàn, trả về rỗng toàn bộ dữ liệu vận hành (không rò rỉ dữ liệu sàn)
      const isChuSanEmpty = portalMode === 'CHU_SAN' && isNonAdminChuSan && !hasOwnerFacilities;
      const coSoParam = portalMode === 'CHU_SAN' && activeCoSoId ? `ma_co_so=${activeCoSoId}` : '';
      const chuSanParam = portalMode === 'CHU_SAN' && activeChuSanId ? `ma_chu_san=${activeChuSanId}` : '';
      const ownerQuery = [chuSanParam, coSoParam].filter(Boolean).join('&');
      const ownerQuerySuffix = ownerQuery ? `?${ownerQuery}` : '';
      const sanQuery = portalMode === 'CHU_SAN' && activeCoSoId ? `?ma_co_so=${activeCoSoId}` : '';
      const donQuery = portalMode === 'CHU_SAN' && activeCoSoId ? `?ma_co_so=${activeCoSoId}` : '';
      const chuSanOnlySuffix = chuSanParam ? `?${chuSanParam}` : '';
      const emptySuccess = Promise.resolve({ success: true, data: [] });

      const results = await Promise.allSettled([
        // 0: Sân bóng (lọc theo cơ sở nếu ở trang Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/san-bong${sanQuery}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 1: Loại sân (danh mục dùng chung)
        fetch(`${API_BASE}/dat-san/loai-san`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 2: Tất cả đơn đặt sân (lọc theo cơ sở nếu ở trang Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/tat-ca-don${donQuery}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 3: Chi tiết bán hàng dịch vụ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu/chi-tiet-ban-hang${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 4: Danh mục dịch vụ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu${chuSanOnlySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 5: Phiếu nhập kho
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dich-vu/phieu-nhap${chuSanOnlySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 6: Giao dịch thanh toán
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/thanh-toan/danh-sach${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 7: Lịch sử hoàn tiền
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/thanh-toan/hoan-tien${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 8: Khung giờ (danh mục dùng chung)
        fetch(`${API_BASE}/dat-san/khung-gio/all`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 9: Người dùng (Users - tách rõ portal Admin vs Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : fetch(
              `${API_BASE}/auth/users?portal_mode=${portalMode}${portalMode === 'CHU_SAN' && activeChuSanId ? `&ma_chu_san=${activeChuSanId}` : ''}`,
              { headers: getAuthHeaders() }
            ).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 10: Vai trò (Roles)
        fetch(`${API_BASE}/auth/vai-tro`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 11: Banners quảng cáo
        fetch(`${API_BASE}/banner/admin`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 12: Liên hệ khách hàng
        fetch(`${API_BASE}/lien-he`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 13: Loại tin tức
        fetch(`${API_BASE}/tin-tuc/loai-tin/admin`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 14: Danh sách tin tức
        fetch(`${API_BASE}/tin-tuc/admin`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 15: Cấu hình hệ thống Bật/Tắt
        fetch(`${API_BASE}/auth/cau-hinh`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 16: Nội dung About Us
        contentService.getAboutUs().catch(() => null),
        // 17: Hợp đồng Lịch cố định
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/lich-co-dinh${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 18: Danh sách Lịch sử Đổi Sân & Dời Giờ
        isChuSanEmpty
          ? emptySuccess
          : fetch(`${API_BASE}/dat-san/doi-san/danh-sach${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        // 19: Danh sách Voucher Khuyến Mãi (lọc theo cơ sở khi ở portal Chủ Sân)
        isChuSanEmpty
          ? emptySuccess
          : contentService.getVouchersAdmin(
              portalMode === 'CHU_SAN'
                ? {
                    ...(activeChuSanId ? { ma_chu_san: activeChuSanId } : {}),
                    ...(activeCoSoId ? { ma_co_so: activeCoSoId } : {})
                  }
                : undefined
            ).catch(() => null),
        // 20: Dữ liệu Quản trị Sàn Admin (hoặc Khách hàng đặt sân tại cơ sở đang chọn của Chủ sân)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/admin/thong-ke`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : (isChuSanEmpty
            ? emptySuccess
            : fetch(`${API_BASE}/co-so/chu-san/khach-hang${ownerQuerySuffix}`).then((r) => (r.ok ? r.json() : null)).catch(() => null)),
        // 21: Danh sách Chủ Sân (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/admin/chu-san`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        // 22: Yêu cầu xác nhận Chủ Sân (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/yeu-cau-chu-san`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
        // 23: Yêu cầu đặt hộ từ Bản Đồ (Admin)
        portalMode === 'ADMIN'
          ? fetch(`${API_BASE}/co-so/yeu-cau-dat-ho`).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : Promise.resolve(null),
      ]);

      // 0. Sân bóng
      let loadedCourts: SanBong[] = [];
      if (results[0].status === 'fulfilled' && results[0].value?.success && Array.isArray(results[0].value.data)) {
        loadedCourts = results[0].value.data;
        setCourtList(loadedCourts);
      }
      const ownerCourtIds = new Set(loadedCourts.map((c: any) => Number(c.id)));

      // 1. Loại sân
      if (results[1].status === 'fulfilled' && results[1].value?.success && Array.isArray(results[1].value.data)) {
        setCategoryList(results[1].value.data);
      }
      // 2. Tất cả đơn đặt sân
      let loadedBookings: any[] = [];
      if (results[2].status === 'fulfilled' && results[2].value?.success && Array.isArray(results[2].value.data)) {
        loadedBookings = results[2].value.data.map((b: any) => ({ ...b, dich_vu_da_dung: b.dich_vu_da_dung || b.chi_tiet_dich_vu || [] }));
        setBookingList(loadedBookings);
      }
      const ownerBookingIds = new Set(loadedBookings.map((b: any) => Number(b.id)));
      // 3. Chi tiết bán hàng dịch vụ
      if (results[3].status === 'fulfilled' && results[3].value?.success && Array.isArray(results[3].value.data)) {
        setServiceDetailList(results[3].value.data);
      }
      // 4. Danh mục dịch vụ
      if (results[4].status === 'fulfilled' && results[4].value?.success && Array.isArray(results[4].value.data)) {
        setServiceList(results[4].value.data);
      }
      // 5. Phiếu nhập kho
      if (results[5].status === 'fulfilled' && results[5].value?.success && Array.isArray(results[5].value.data)) {
        setInventoryList(results[5].value.data);
      }
      // 6. Giao dịch thanh toán
      if (results[6].status === 'fulfilled' && results[6].value?.success && Array.isArray(results[6].value.data)) {
        setPaymentList(results[6].value.data);
      }
      // 7. Lịch sử hoàn tiền
      if (results[7].status === 'fulfilled' && results[7].value?.success && Array.isArray(results[7].value.data)) {
        setRefundList(results[7].value.data);
      }
      // 8. Khung giờ
      if (results[8].status === 'fulfilled' && results[8].value?.success && Array.isArray(results[8].value.data)) {
        setKhungGioList(results[8].value.data);
      }
      // 9. Người dùng (Users)
      if (results[9].status === 'fulfilled' && results[9].value?.success && Array.isArray(results[9].value.data)) {
        const uData: NguoiDung[] = results[9].value.data;
        setUserList(uData);
        // Tự động đồng bộ ảnh đại diện và họ tên mới nhất cho tài khoản Admin đang đăng nhập
        setCurrentAdminUser((prevAdmin) => {
          if (!prevAdmin) return prevAdmin;
          const matched = uData.find((u) => u.id === prevAdmin.id || (u.email && prevAdmin.email && u.email.toLowerCase() === prevAdmin.email.toLowerCase()));
          if (matched && (matched.anh_dai_dien !== prevAdmin.anh_dai_dien || matched.ho_ten !== prevAdmin.ho_ten)) {
            const updated = {
              ...prevAdmin,
              ho_ten: matched.ho_ten || prevAdmin.ho_ten,
              anh_dai_dien: matched.anh_dai_dien || prevAdmin.anh_dai_dien
            };
            try {
              if (localStorage.getItem('auth_user')) {
                localStorage.setItem('auth_user', JSON.stringify(updated));
              }
            } catch (e) {}
            return updated;
          }
          return prevAdmin;
        });
      }
      // 10. Vai trò (Roles)
      if (results[10].status === 'fulfilled' && results[10].value?.success && Array.isArray(results[10].value.data)) {
        setRoleList(results[10].value.data);
      }
      // 11. Banners quảng cáo
      if (results[11].status === 'fulfilled' && results[11].value?.success && Array.isArray(results[11].value.data)) {
        setBannerList(results[11].value.data);
      }
      // 12. Liên hệ khách hàng
      if (results[12].status === 'fulfilled' && results[12].value?.success && Array.isArray(results[12].value.data)) {
        setLienHeList(results[12].value.data);
      }
      // 13. Loại tin tức
      if (results[13].status === 'fulfilled' && results[13].value?.success && Array.isArray(results[13].value.data)) {
        setLoaiTinList(results[13].value.data);
      }
      // 14. Danh sách tin tức
      if (results[14].status === 'fulfilled' && results[14].value?.success && Array.isArray(results[14].value.data)) {
        setNewsList(results[14].value.data);
      }
      // 15. Cấu hình hệ thống Bật/Tắt
      const res15: any = results[15];
      if (res15 && res15.status === 'fulfilled' && res15.value?.success && Array.isArray(res15.value.data)) {
        setConfigList(res15.value.data);
      }
      // 16. Nội dung About Us
      const res16: any = results[16];
      if (res16 && res16.status === 'fulfilled' && res16.value?.success && res16.value.data) {
        setAboutUsData(res16.value.data);
      }
      // 17. Hợp đồng Lịch Cố Định
      const res17: any = results[17];
      if (res17 && res17.status === 'fulfilled' && res17.value?.success && Array.isArray(res17.value.data)) {
        const rawFixed = res17.value.data;
        setFixedScheduleList(portalMode === 'CHU_SAN' && ownerCourtIds.size > 0
          ? rawFixed.filter((f: any) => ownerCourtIds.has(Number(f.ma_san)))
          : rawFixed);
      }
      // 18. Lịch Sử Đổi Sân & Dời Giờ
      const res18: any = results[18];
      if (res18 && res18.status === 'fulfilled' && res18.value?.success && Array.isArray(res18.value.data)) {
        const rawEx = res18.value.data;
        setExchangeList(portalMode === 'CHU_SAN' && ownerBookingIds.size > 0
          ? rawEx.filter((ex: any) => ownerBookingIds.has(Number(ex.ma_don_dat)))
          : rawEx);
      }
      // 19. Voucher Khuyến Mãi
      const res19: any = results[19];
      if (res19 && res19.status === 'fulfilled' && res19.value?.success && Array.isArray(res19.value.data)) {
        setVoucherList(res19.value.data);
      }
      // 20. Thống kê Admin hoặc Khách hàng của Chủ sân
      const res20: any = results[20];
      if (res20 && res20.status === 'fulfilled' && res20.value?.success) {
        if (portalMode === 'ADMIN') {
          setAdminSanStats(res20.value.data);
        } else if (Array.isArray(res20.value.data)) {
          setChuSanCustomers(res20.value.data);
        }
      }
      // 21-23. Dữ liệu Quản trị Chủ Sân & Duyệt Yêu Cầu (Admin)
      const res21: any = results[21];
      if (res21 && res21.status === 'fulfilled' && res21.value?.success && Array.isArray(res21.value.data)) {
        setAdminChuSanList(res21.value.data);
      }
      const res22: any = results[22];
      if (res22 && res22.status === 'fulfilled' && res22.value?.success && Array.isArray(res22.value.data)) {
        setAdminYeuCauChuSan(res22.value.data);
      }
      const res23: any = results[23];
      if (res23 && res23.status === 'fulfilled' && res23.value?.success && Array.isArray(res23.value.data)) {
        setAdminYeuCauDatHo(res23.value.data);
      }

      // Đồng bộ tài khoản ngân hàng và đối soát Chủ Sân
      await loadPaymentAndPayoutData(activeCoSoId, activeChuSanId);
      if (portalMode === 'ADMIN') {
        await loadPackageAdminData();
      } else {
        try {
          const gRes = await fetch(`${API_BASE}/goi-dich-vu?all=1`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
          if (gRes?.success && Array.isArray(gRes.data)) {
            setGoiDichVuList(gRes.data);
          }
        } catch {}
      }
    } catch (err) {
      console.warn('Lỗi tải dữ liệu từ CSDL:', err);
    } finally {
      if (showSpinner) setIsLoading(false);
    }
  };

  const loadPaymentAndPayoutData = async (overrideCoSoId?: number | null, overrideChuSanId?: number | null) => {
    try {
      const headers = getAuthHeaders();
      const targetCoSoId = overrideCoSoId !== undefined ? overrideCoSoId : selectedOwnerCoSoId;
      const targetChuSanId = overrideChuSanId !== undefined ? overrideChuSanId : currentAdminUser?.id;

      const jobs: Promise<any>[] = [
        bankList.length > 0
          ? Promise.resolve({ success: true, data: bankList })
          : fetch(`${API_BASE}/thanh-toan/danh-sach-ngan-hang`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(
          `${API_BASE}/thanh-toan/doi-soat${
            portalMode === 'CHU_SAN'
              ? `?${[targetChuSanId ? `ma_chu_san=${targetChuSanId}` : '', targetCoSoId ? `ma_co_so=${targetCoSoId}` : ''].filter(Boolean).join('&')}`
              : ''
          }`,
          { headers }
        ).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        portalMode === 'CHU_SAN' && targetCoSoId
          ? fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${targetCoSoId}`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          : portalMode === 'ADMIN'
            ? fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
            : Promise.resolve(null)
      ];

      const [bRes, dsRes, cfgRes] = await Promise.all(jobs);
      if (bRes?.success && Array.isArray(bRes.data)) {
        setBankList(bRes.data);
      }
      if (dsRes?.success && dsRes.data) {
        setPayoutOverview({
          summary: dsRes.data.summary || {
            doanh_thu_truc_tiep: 0,
            tong_san_thu_ho: 0,
            tong_phi_san: 0,
            so_du_kha_dung: 0,
            dang_cho_chi_tra: 0,
            da_chi_tra: 0,
            so_giao_dich_chua_rut: 0
          },
          requests: Array.isArray(dsRes.data.requests) ? dsRes.data.requests : []
        });
      }
      if (portalMode === 'CHU_SAN' && cfgRes?.success && cfgRes.data) {
        setPaymentConfigForm((prev: any) => ({
          ...prev,
          ...cfgRes.data,
          che_do_thanh_toan: 'SAN_THU_HO'
        }));
      } else if (portalMode === 'ADMIN' && cfgRes?.success && Array.isArray(cfgRes.data)) {
        setAdminCoSoPayConfigs(cfgRes.data);
      }
    } catch (e) {
      console.warn('Lỗi tải dữ liệu đối soát/ngân hàng:', e);
    }
  };

  const loadPackageAdminData = async () => {
    try {
      const headers = getAuthHeaders();
      const [gRes, csRes] = await Promise.all([
        fetch(`${API_BASE}/goi-dich-vu?all=1`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`${API_BASE}/co-so/admin/goi-dich-vu`, { headers }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);
      if (gRes?.success && Array.isArray(gRes.data)) {
        setGoiDichVuList(gRes.data);
      }
      if (csRes?.success && csRes.data) {
        setAdminCoSoPackages(Array.isArray(csRes.data.facilities) ? csRes.data.facilities : []);
        setAdminPackageHistory(Array.isArray(csRes.data.history) ? csRes.data.history : []);
      }
    } catch (e) {
      console.warn('Lỗi tải dữ liệu gói dịch vụ:', e);
    }
  };

  const handleSaveGoiDichVu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editGoiModal.data?.id) return;
    setEditGoiModal((p) => ({ ...p, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/goi-dich-vu/${editGoiModal.data.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...editGoiModal.data,
          gia_thang: Number(editGoiModal.data.gia_thang) || 0,
          so_san_toi_da: editGoiModal.data.so_san_toi_da ? Number(editGoiModal.data.so_san_toi_da) : null
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({ type: 'success', message: `✅ Đã cập nhật ${editGoiModal.data.ten_goi} thành công!` });
        setEditGoiModal({ isOpen: false, data: {} });
        await loadPackageAdminData();
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể cập nhật gói dịch vụ' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setEditGoiModal((p) => ({ ...p, isSaving: false }));
    }
  };

  const handleAssignCoSoPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignCoSoPackageModal.coSo?.ma_co_so) return;
    setAssignCoSoPackageModal((p) => ({ ...p, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${assignCoSoPackageModal.coSo.ma_co_so}/goi-dich-vu`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(assignCoSoPackageModal.ma_goi_dich_vu),
          so_thang: Number(assignCoSoPackageModal.so_thang),
          gia_thuc_thu: assignCoSoPackageModal.gia_thuc_thu !== '' ? Number(assignCoSoPackageModal.gia_thuc_thu) : undefined,
          ghi_chu: assignCoSoPackageModal.ghi_chu
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({
          type: 'success',
          message: `👑 Đã cập nhật gói cho cơ sở [${assignCoSoPackageModal.coSo.ten_co_so}]!`
        });
        setAssignCoSoPackageModal({
          isOpen: false,
          coSo: null,
          ma_goi_dich_vu: 1,
          so_thang: 1,
          gia_thuc_thu: '',
          ghi_chu: ''
        });
        await loadPackageAdminData();
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể gán gói cho cơ sở' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setAssignCoSoPackageModal((p) => ({ ...p, isSaving: false }));
    }
  };

  const openOwnerPackageModal = (preferredGoiId?: number) => {
    const fallbackGoi = preferredGoiId || Number(activeOwnerCoSo?.ma_goi_dich_vu || goiDichVuList[0]?.id || 1);
    setOwnerPackageModal({
      isOpen: true,
      ma_goi_dich_vu: fallbackGoi,
      so_thang: 1,
      isSubmittingWallet: false,
      isCreatingQR: false,
      isTogglingAutoRenew: false,
      qrData: null
    });
  };

  const handleOwnerRenewByWallet = async () => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isSubmittingWallet: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/gia-han-vi`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(ownerPackageModal.ma_goi_dich_vu),
          so_thang: Number(ownerPackageModal.so_thang || 1)
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({ type: 'success', message: `👑 ${json.message || 'Thanh toán gói bằng Số dư Thu Hộ thành công!'}` });
        setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }));
        await loadAllDataFromBackend(true);
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Số dư thu hộ không đủ, vui lòng tạo mã QR PayOS để thanh toán!' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi thanh toán bằng số dư thu hộ' });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isSubmittingWallet: false }));
    }
  };

  const handleOwnerCreatePackageQR = async () => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isCreatingQR: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/tao-qr`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_goi_dich_vu: Number(ownerPackageModal.ma_goi_dich_vu),
          so_thang: Number(ownerPackageModal.so_thang || 1)
        })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setOwnerPackageModal((p) => ({ ...p, qrData: json.data }));
        setToastMessage({ type: 'info', message: '📱 Đã tạo mã QR PayOS! Quét mã bằng app ngân hàng để kích hoạt gói tự động.' });
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể tạo mã QR thanh toán gói' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi tạo mã QR PayOS' });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isCreatingQR: false }));
    }
  };

  const handleToggleAutoRenew = async (nextVal: boolean) => {
    const coSoId = Number(activeOwnerCoSo?.id || selectedOwnerCoSoId);
    if (!coSoId) return;
    setOwnerPackageModal((p) => ({ ...p, isTogglingAutoRenew: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/goi-dich-vu/tu-dong-gia-han`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ tu_dong_gia_han: nextVal })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setToastMessage({ type: 'success', message: json.message || 'Đã cập nhật cài đặt tự động gia hạn!' });
        await loadAllDataFromBackend(true);
      } else {
        setToastMessage({ type: 'error', message: json.message || 'Không thể cập nhật tự động gia hạn' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setOwnerPackageModal((p) => ({ ...p, isTogglingAutoRenew: false }));
    }
  };

  useEffect(() => {
    if (!ownerPackageModal.isOpen || !ownerPackageModal.qrData?.orderCode) return;
    const orderCode = ownerPackageModal.qrData.orderCode;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/co-so/goi-dich-vu/kiem-tra-qr/${orderCode}`, { headers: getAuthHeaders() });
        const json = await res.json();
        if (json?.success && json?.isPaid) {
          clearInterval(timer);
          setToastMessage({ type: 'success', message: `🎉 ${json.message || 'Thanh toán QR thành công! Gói phần mềm đã được kích hoạt.'}` });
          setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }));
          await loadAllDataFromBackend(true);
        }
      } catch {}
    }, 3000);
    return () => clearInterval(timer);
  }, [ownerPackageModal.isOpen, ownerPackageModal.qrData?.orderCode]);

  useEffect(() => {
    const paidOrder = router.query?.pkg_paid;
    if (!paidOrder || portalMode !== 'CHU_SAN') return;
    fetch(`${API_BASE}/co-so/goi-dich-vu/kiem-tra-qr/${paidOrder}`, { headers: getAuthHeaders() })
      .then((r) => r.json())
      .then((json) => {
        if (json?.isPaid) {
          setToastMessage({ type: 'success', message: `🎉 ${json.message || 'Gói phần mềm đã được gia hạn thành công!'}` });
          loadAllDataFromBackend(true);
        }
      })
      .catch(() => {});
  }, [router.query?.pkg_paid]);

  useEffect(() => {
    loadAllDataFromBackend();
  }, []);

  // =====================================================================
  // MODAL STATES (ĐẦY ĐỦ THÊM / SỬA / XÓA CHO TẤT CẢ CÁC BẢNG)
  // =====================================================================

  const [courtModal, setCourtModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<SanBong> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [courtAmenitiesList, setCourtAmenitiesList] = useState<string[]>([]);

  useEffect(() => {
    if (courtModal.isOpen) {
      const raw = courtModal.data.tien_ich;
      if (raw && typeof raw === 'string' && raw.trim()) {
        const trimmed = raw.trim();
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
          try {
            const arr = JSON.parse(trimmed);
            if (Array.isArray(arr) && arr.length > 0) {
              setCourtAmenitiesList(arr.map((s: any) => String(s).trim()).filter(Boolean));
              return;
            }
          } catch {}
        }
        if (trimmed.includes('\n')) {
          setCourtAmenitiesList(trimmed.split('\n').map((s: string) => s.trim().replace(/^[-*•]\s*/, '')).filter(Boolean));
          return;
        }
        if (trimmed.includes(';')) {
          setCourtAmenitiesList(trimmed.split(';').map((s: string) => s.trim()).filter(Boolean));
          return;
        }
        setCourtAmenitiesList([trimmed]);
      } else {
        setCourtAmenitiesList([]);
      }
    }
  }, [courtModal.isOpen, courtModal.data.id, courtModal.data.tien_ich]);

  const handleAddAmenityRow = () => {
    setCourtAmenitiesList((prev) => [...prev, '']);
  };

  const handleUpdateAmenityRow = (index: number, val: string) => {
    setCourtAmenitiesList((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleDeleteAmenityRow = (index: number) => {
    setCourtAmenitiesList((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddTemplateAmenity = (text: string) => {
    setCourtAmenitiesList((prev) => {
      if (prev.some((item) => item.trim().toLowerCase() === text.trim().toLowerCase())) return prev;
      return [...prev, text];
    });
  };
  const [courtCategoryFilter, setCourtCategoryFilter] = useState<string>('ALL');
  const [courtStatusFilter, setCourtStatusFilter] = useState<string>('ALL');
  const [isCourtCategoryDropdownOpen, setIsCourtCategoryDropdownOpen] = useState<boolean>(false);
  const [isCourtStatusDropdownOpen, setIsCourtStatusDropdownOpen] = useState<boolean>(false);
  const [loaiSanModal, setLoaiSanModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LoaiSan> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [serviceModal, setServiceModal] = useState<{
    isOpen: boolean;
    mode: 'ADD' | 'EDIT';
    data: Partial<DichVu> & {
      tao_phieu_nhap?: boolean;
      so_luong_nhap?: number;
      gia_nhap?: number;
      ngay_nhap?: string;
    };
  }>({
    isOpen: false,
    mode: 'ADD',
    data: { don_vi_tinh: 'Chai', ton_kho: 0, tao_phieu_nhap: true, so_luong_nhap: 50, gia_nhap: 10000, ngay_nhap: new Date().toISOString().split('T')[0] }
  });
  const [importStockModal, setImportStockModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<PhieuNhapKho> }>({ isOpen: false, mode: 'ADD', data: { ma_dich_vu: 1, so_luong_nhap: 50, gia_nhap: 12000 } });
  const [bookingModal, setBookingModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: any }>({
    isOpen: false,
    mode: 'ADD',
    data: { ma_san: 1, ma_nguoi_dung: 1, ngay_da: new Date().toISOString().split('T')[0], gio_bat_dau: '17:00', gio_ket_thuc: '18:30', tien_san: 350000, tong_tien: 350000, trang_thai: 'DA_CHOT', phuong_thuc: 'TIEN_MAT', loai_thanh_toan: 'TRA_HET', so_tien: 350000, trang_thai_gd: 'THANH_CONG' }
  });
  const [refundModal, setRefundModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<LichSuHoanTien> }>({ isOpen: false, mode: 'ADD', data: { ty_le_hoan: 100, ly_do_huy: 'Báo hủy trước 24h' } });
  const [khungGioModal, setKhungGioModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<KhungGio> }>({
    isOpen: false,
    mode: 'ADD',
    data: { gio_bat_dau: '19:30', gio_ket_thuc: '20:00', nhan_hien_thi: '19h30', thu_tu: 28, trang_thai: true }
  });
  const [userModal, setUserModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<NguoiDung> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [roleModal, setRoleModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<VaiTro> }>({ isOpen: false, mode: 'ADD', data: {} });
  const [bookingEditModal, setBookingEditModal] = useState<{ isOpen: boolean; mode: 'ADD' | 'EDIT'; data: Partial<DonDatSan> }>({ isOpen: false, mode: 'ADD', data: {} });

  // State tìm kiếm & chọn khách hàng và hóa đơn trong Modal Hoàn Tiền (Thêm / Sửa)
  const [refundCustomerSearch, setRefundCustomerSearch] = useState<string>('');
  const [refundSelectedCustomerPhone, setRefundSelectedCustomerPhone] = useState<string>('');
  const [refundIsChoosingCustomer, setRefundIsChoosingCustomer] = useState<boolean>(false);
  const [refundIsChoosingOrder, setRefundIsChoosingOrder] = useState<boolean>(false);

  // Danh sách khách hàng duy nhất tổng hợp từ bookingList và userList cho Modal Hoàn Tiền
  const refundUniqueCustomers = useMemo(() => {
    const map = new Map<string, {
      key: string;
      ten_khach_hang: string;
      so_dien_thoai: string;
      email?: string;
      ma_nguoi_dung?: number;
      totalBookings: number;
    }>();

    bookingList.forEach((b) => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          key,
          ten_khach_hang: name || 'Khách vãng lai',
          so_dien_thoai: phone || 'Chưa có SĐT',
          ma_nguoi_dung: b.ma_nguoi_dung,
          totalBookings: 1
        });
      } else {
        const existing = map.get(key)!;
        existing.totalBookings += 1;
        if ((!existing.so_dien_thoai || existing.so_dien_thoai === 'Chưa có SĐT') && phone) existing.so_dien_thoai = phone;
        if (existing.ten_khach_hang === 'Khách vãng lai' && name) existing.ten_khach_hang = name;
      }
    });

    userList.forEach((u) => {
      const phone = (u.so_dien_thoai || '').trim();
      const name = (u.ho_ten || '').trim();
      const key = phone || name || `user_${u.id}`;
      if (!key) return;

      if (!map.has(key)) {
        map.set(key, {
          key,
          ten_khach_hang: name || 'Khách hàng',
          so_dien_thoai: phone || 'Chưa có SĐT',
          email: u.email || undefined,
          ma_nguoi_dung: u.id,
          totalBookings: 0
        });
      } else {
        const existing = map.get(key)!;
        if (u.email && !existing.email) existing.email = u.email;
        if (u.id && !existing.ma_nguoi_dung) existing.ma_nguoi_dung = u.id;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.totalBookings - a.totalBookings);
  }, [bookingList, userList]);

  // Lọc danh sách khách hàng theo từ khóa tìm kiếm
  const refundFilteredCustomers = useMemo(() => {
    if (!refundCustomerSearch.trim()) return refundUniqueCustomers;
    const kw = refundCustomerSearch.toLowerCase().trim();
    return refundUniqueCustomers.filter(c =>
      c.ten_khach_hang.toLowerCase().includes(kw) ||
      c.so_dien_thoai.toLowerCase().includes(kw) ||
      (c.email && c.email.toLowerCase().includes(kw))
    );
  }, [refundUniqueCustomers, refundCustomerSearch]);

  // Khách hàng hiện được chọn trong Modal Hoàn Tiền
  const refundSelectedCustomer = useMemo(() => {
    if (refundSelectedCustomerPhone) {
      const found = refundUniqueCustomers.find(c => c.key === refundSelectedCustomerPhone);
      if (found) return found;
    }
    if (refundModal.data.ma_don_dat) {
      const foundB = bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat));
      if (foundB) {
        const phone = (foundB.so_dien_thoai || '').trim();
        const name = (foundB.ten_khach_hang || '').trim();
        const key = phone || name || `user_${foundB.ma_nguoi_dung}`;
        return refundUniqueCustomers.find(c => c.key === key) || {
          key,
          ten_khach_hang: name || 'Khách đặt sân',
          so_dien_thoai: phone || 'Chưa có SĐT',
          ma_nguoi_dung: foundB.ma_nguoi_dung,
          totalBookings: 1
        };
      }
    }
    return null;
  }, [refundUniqueCustomers, refundSelectedCustomerPhone, refundModal.data.ma_don_dat, bookingList]);

  // Danh sách các đơn đặt sân / hóa đơn của khách hàng đang chọn
  const refundCustomerInvoices = useMemo(() => {
    if (!refundSelectedCustomer) return [];
    const customerKey = refundSelectedCustomer.key;
    const userId = refundSelectedCustomer.ma_nguoi_dung;
    return bookingList.filter(b => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (key === customerKey) return true;
      if (userId && b.ma_nguoi_dung && userId === b.ma_nguoi_dung) return true;
      if (refundSelectedCustomer.so_dien_thoai && phone && refundSelectedCustomer.so_dien_thoai === phone && phone !== 'Chưa có SĐT') return true;
      return false;
    }).sort((a, b) => (b.id || 0) - (a.id || 0));
  }, [bookingList, refundSelectedCustomer]);

  // Đơn đặt sân / hóa đơn hiện đang được chọn
  const refundSelectedBooking = useMemo(() => {
    if (!refundModal.data.ma_don_dat) return null;
    return bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat)) || null;
  }, [bookingList, refundModal.data.ma_don_dat]);

  // Helper định dạng ngày tháng DD/MM/YYYY cho đặt sân & hoàn tiền
  const formatBookingDateDMY = (dateVal?: string | Date) => {
    if (!dateVal) return '';
    const s = String(dateVal).split('T')[0];
    const p = s.split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : s;
  };
  const formatBookingTimeRange = (start?: string, end?: string) => {
    const s = start ? String(start).substring(0, 5) : '';
    const e = end ? String(end).substring(0, 5) : '';
    if (s && e) return `(${s} - ${e})`;
    if (s) return `(${s})`;
    return '';
  };

  // Helper lấy icon theo môn thể thao cho Loại sân (Hỗ trợ URL ảnh / SVG hoặc Emoji)
  const getSportIcon = (name?: string, customIcon?: string | null) => {
    const raw = (customIcon || '').trim();
    if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/') || raw.startsWith('data:image')) {
      return (
        <img
          src={raw}
          alt={name || 'Icon'}
          className="w-full h-full object-contain p-0.5"
          onError={(e) => {
            (e.currentTarget as HTMLElement).style.display = 'none';
          }}
        />
      );
    }

    const c = raw.toLowerCase();
    if (c === 'pickleball') return '🏓';
    if (c === 'bong-da' || c === 'soccer' || c === 'football') return '⚽';
    if (c === 'quan-vot' || c === 'tennis') return '🎾';
    if (c === 'cau-long' || c === 'badminton') return '🏸';
    if (c === 'bong-ro' || c === 'basketball') return '🏀';
    if (c === 'bong-ban' || c === 'table-tennis' || c === 'ping-pong') return '🏓';
    if (c === 'bong-chuyen' || c === 'volleyball') return '🏐';

    if (raw && !raw.includes('?') && !raw.includes('đŸ') && !raw.includes('â')) {
      return raw;
    }

    const n = (name || '')
      .toLowerCase()
      .replace(/[đĐ]/g, 'd')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (n.includes('pickleball')) return '🏓';
    if (n.includes('bong da') || n.includes('san 5') || n.includes('san 7') || n.includes('futsal')) return '⚽';
    if (n.includes('cau long') || n.includes('badminton')) return '🏸';
    if (n.includes('quan vot') || n.includes('tennis')) return '🎾';
    if (n.includes('bong ro') || n.includes('basketball')) return '🏀';
    if (n.includes('bong chuyen') || n.includes('volleyball')) return '🏐';
    if (n.includes('bong ban') || n.includes('table tennis') || n.includes('ping pong')) return '🏓';
    return '🏟️';
  };

  // Kiểm tra đơn hoàn tiền hiện tại có liên quan đến Đổi Sân sang sân giá thấp hơn không
  const refundRelatedExchange = useMemo(() => {
    if (!refundModal.data.ma_don_dat) return null;
    return exchangeList.find(ex => ex.ma_don_dat === Number(refundModal.data.ma_don_dat)) || null;
  }, [exchangeList, refundModal.data.ma_don_dat]);

  const refundIsExchangeRefund = useMemo(() => {
    if (refundRelatedExchange && (Number(refundRelatedExchange.tien_thua_hoan || 0) > 0 || Number(refundRelatedExchange.tien_chenh_lech || 0) < 0)) {
      return true;
    }
    const reason = (refundModal.data.ly_do_huy || '').toLowerCase();
    return reason.includes('đổi sang sân giá thấp') || reason.includes('tiền thừa khi đổi') || reason.includes('tiền thừa');
  }, [refundRelatedExchange, refundModal.data.ly_do_huy]);

  const refundBaseAmount = useMemo(() => {
    if (refundIsExchangeRefund) {
      if (refundRelatedExchange?.tien_thua_hoan) return Number(refundRelatedExchange.tien_thua_hoan);
      if (refundRelatedExchange?.tien_chenh_lech && Number(refundRelatedExchange.tien_chenh_lech) < 0) return Math.abs(Number(refundRelatedExchange.tien_chenh_lech));
      if (refundModal.data.so_tien_hoan) return Number(refundModal.data.so_tien_hoan);
    }
    if (refundSelectedBooking) {
      const tienCoc = refundSelectedBooking.tien_coc_da_tra !== undefined && refundSelectedBooking.tien_coc_da_tra !== null
        ? Number(refundSelectedBooking.tien_coc_da_tra)
        : (refundSelectedBooking.so_tien_da_tra !== undefined && refundSelectedBooking.so_tien_da_tra !== null
          ? Number(refundSelectedBooking.so_tien_da_tra)
          : (refundSelectedBooking.trang_thai === 'DA_COC' ? Math.round((refundSelectedBooking.tong_tien || 0) * 0.3) : Number(refundSelectedBooking.tong_tien || 0)));
      return tienCoc > 0 ? tienCoc : Number(refundSelectedBooking.tong_tien || 0);
    }
    return Number(refundModal.data.so_tien_hoan || 0);
  }, [refundIsExchangeRefund, refundRelatedExchange, refundSelectedBooking, refundModal.data.so_tien_hoan]);

  // Chọn khách hàng trong Modal Hoàn tiền
  const handleSelectCustomerForRefund = (customer: any) => {
    setRefundSelectedCustomerPhone(customer.key);
    setRefundIsChoosingCustomer(false);
    setRefundCustomerSearch('');

    const invoices = bookingList.filter(b => {
      const phone = (b.so_dien_thoai || '').trim();
      const name = (b.ten_khach_hang || '').trim();
      const key = phone || name || `user_${b.ma_nguoi_dung}`;
      if (key === customer.key) return true;
      if (customer.ma_nguoi_dung && b.ma_nguoi_dung && customer.ma_nguoi_dung === b.ma_nguoi_dung) return true;
      if (customer.so_dien_thoai && phone && customer.so_dien_thoai === phone && phone !== 'Chưa có SĐT') return true;
      return false;
    });

    if (invoices.length === 1) {
      handleSelectBookingForRefund(invoices[0]);
    } else {
      setRefundIsChoosingOrder(true);
    }
  };

  // Chọn đơn đặt sân / hóa đơn của khách trong Modal Hoàn tiền
  const handleSelectBookingForRefund = (booking: DonDatSan) => {
    const ex = exchangeList.find(e => e.ma_don_dat === booking.id);
    const isExWithRefund = ex && (Number(ex.tien_thua_hoan || 0) > 0 || Number(ex.tien_chenh_lech || 0) < 0);
    const excessMoney = isExWithRefund ? (Number(ex.tien_thua_hoan) || Math.abs(Number(ex.tien_chenh_lech) || 0)) : 0;

    const tienCoc = booking.tien_coc_da_tra !== undefined && booking.tien_coc_da_tra !== null
      ? Number(booking.tien_coc_da_tra)
      : (booking.so_tien_da_tra !== undefined && booking.so_tien_da_tra !== null
        ? Number(booking.so_tien_da_tra)
        : (booking.trang_thai === 'DA_COC' ? Math.round((booking.tong_tien || 0) * 0.3) : Number(booking.tong_tien || 0)));

    const baseAmount = isExWithRefund ? excessMoney : (tienCoc > 0 ? tienCoc : Number(booking.tong_tien || 0));
    const currentRatio = Number(refundModal.data.ty_le_hoan !== undefined && refundModal.data.ty_le_hoan !== null ? refundModal.data.ty_le_hoan : 100);
    const suggestedRefund = Math.round(baseAmount * (currentRatio / 100));

    setRefundModal(prev => ({
      ...prev,
      data: {
        ...prev.data,
        ma_don_dat: booking.id,
        so_tien_hoan: suggestedRefund > 0 ? suggestedRefund : baseAmount,
        ly_do_huy: isExWithRefund
          ? `Hoàn tiền thừa khi đổi sang sân giá thấp hơn (Đơn #${booking.id})`
          : (prev.data.ly_do_huy || `Khách báo hủy đơn #${booking.id} (${booking.ten_san})`)
      }
    }));

    setRefundIsChoosingOrder(false);
  };

  // Đồng bộ khách hàng khi mở modal Hoàn tiền (EDIT hoặc ADD)
  useEffect(() => {
    if (refundModal.isOpen) {
      if (refundModal.data.ma_don_dat) {
        const foundBooking = bookingList.find(b => b.id === Number(refundModal.data.ma_don_dat));
        if (foundBooking) {
          const phone = (foundBooking.so_dien_thoai || '').trim();
          const name = (foundBooking.ten_khach_hang || '').trim();
          const key = phone || name || `user_${foundBooking.ma_nguoi_dung}`;
          setRefundSelectedCustomerPhone(key);
        } else {
          setRefundSelectedCustomerPhone('');
        }
        setRefundIsChoosingCustomer(false);
        setRefundIsChoosingOrder(false);
      } else {
        setRefundSelectedCustomerPhone('');
        setRefundIsChoosingCustomer(true);
        setRefundIsChoosingOrder(false);
      }
      setRefundCustomerSearch('');
    }
  }, [refundModal.isOpen]);

  // Bộ lọc vai trò người dùng trong tab NGUOI_DUNG
  const [userRoleFilter, setUserRoleFilter] = useState<'ALL' | 'ADMIN' | 'NHAN_VIEN' | 'CHU_SAN' | 'KHACH_HANG'>('ALL');

  // Modal xác nhận xóa chuẩn đẹp cho TẤT CẢ các bảng
  const [deleteConfirmModal, setDeleteConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    itemDescription?: string;
    onConfirm: () => void | Promise<void>;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => { }
  });

  const openDeleteConfirm = (title: string, message: string, itemDescription: string, onConfirm: () => void | Promise<void>) => {
    setDeleteConfirmModal({
      isOpen: true,
      title,
      message,
      itemDescription,
      onConfirm
    });
  };

  const [checkoutModal, setCheckoutModal] = useState<{ isOpen: boolean; booking: DonDatSan | null; paymentMethod: 'TIEN_MAT' | 'CHUYEN_KHOAN'; discount: number }>({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
  const [miniPosModal, setMiniPosModal] = useState<{ isOpen: boolean; booking: DonDatSan | null; maDichVuChon: number; soLuong: number }>({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });

  // Form Đặt Sân Tính Giờ Linh Hoạt & Cố Định
  const [bookingForm, setBookingForm] = useState<{
    ma_san: number;
    ngay_da: string;
    gio_bat_dau: string;
    gio_ket_thuc: string;
    ten_khach_hang: string;
    so_dien_thoai: string;
    ghi_chu: string;
    tien_coc: number;
    isRealtimeCheckin: boolean;
    so_phut: number;
    don_gia_gio: number;
    don_gia_phut: number;
    tien_san: number;
    cong_thuc: string;
  }>({
    ma_san: 1,
    ngay_da: new Date().toISOString().split('T')[0],
    gio_bat_dau: '17:15',
    gio_ket_thuc: '18:40',
    ten_khach_hang: 'Khách Vãng Lai (Đá Linh Hoạt)',
    so_dien_thoai: '0909000888',
    ghi_chu: 'Khách đá linh hoạt theo phút',
    tien_coc: 0,
    isRealtimeCheckin: false,
    so_phut: 85,
    don_gia_gio: 350000,
    don_gia_phut: 5833,
    tien_san: 496000,
    cong_thuc: '85 phút × 350.000 đ / 60 = 496.000 đ'
  });

  const recalculateBookingPrice = (maSan: number, ngayDa: string, gioBat: string, gioKet: string) => {
    const [h1, m1] = (gioBat || '17:15').split(':').map(Number);
    const [h2, m2] = (gioKet || '18:40').split(':').map(Number);
    let totalMinutes = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (isNaN(totalMinutes) || totalMinutes <= 0) totalMinutes = 60;

    const selectedCourt = courtList.find((c) => c.id === Number(maSan)) || courtList[0];
    const donGiaPhut = Number(selectedCourt?.don_gia_phut || 5000);
    const calcPrice = totalMinutes * donGiaPhut;

    return {
      so_phut: totalMinutes,
      don_gia_gio: donGiaPhut * 60,
      don_gia_phut: donGiaPhut,
      tien_san: calcPrice,
      cong_thuc: `${totalMinutes} phút × ${donGiaPhut.toLocaleString('vi-VN')} đ/phút = ${calcPrice.toLocaleString('vi-VN')} đ`
    };
  };

  // State chuyển đổi bộ lọc cho 4 Widgets Dashboard
  const [revenuePeriod, setRevenuePeriod] = useState<'NGAY' | 'TUAN' | 'THANG'>('NGAY');
  const [revenueChartType, setRevenueChartType] = useState<'BAR' | 'LINE'>('BAR');
  const [serviceViewMode, setServiceViewMode] = useState<'LIST' | 'DONUT'>('LIST');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  // KPI Stats
  const kpiStats = useMemo(() => {
    const curDate = selectedDate
      ? (String(selectedDate).includes('T') ? String(selectedDate).split('T')[0] : String(selectedDate).substring(0, 10))
      : (() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      })();

    // Lọc tất cả đơn đặt sân / hóa đơn trong ngày đó (không tính đơn hủy)
    const todayOrders = bookingList.filter((b) => {
      const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
      const st = (b.trang_thai || '').toUpperCase();
      return bDate === curDate && st !== 'DA_HUY';
    });

    // Doanh thu ngày hôm nay: Chỉ cộng tiền vào cho trạng thái ĐÃ THANH TOÁN (100% tổng tiền hóa đơn) và ĐÃ CỌC (số tiền cọc tương ứng)
    // Các đơn CHƯA THANH TOÁN / CHỜ THANH TOÁN / CHỜ XÁC NHẬN / ĐÃ HỦY: Không cộng vào (0 đ)
    // Nếu tổng tiền trong hóa đơn thay đổi thì doanh thu tự động thay đổi theo
    const totalRevenue = todayOrders.reduce((sum, b) => {
      const raw = String(b.trang_thai || '').toUpperCase();
      const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
      if (isCancelled) return sum;

      const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);

      // Tính tổng tiền hóa đơn hiện tại (tiền sân + dịch vụ)
      let orderTotal = Number(b.tong_tien);
      if (isNaN(orderTotal) || orderTotal === 0) {
        const dvList = b.dich_vu_da_dung || b.chi_tiet_dich_vu || [];
        const dvSum = Array.isArray(dvList)
          ? dvList.reduce((s: number, d: any) => s + (Number(d.so_luong || 0) * Number(d.gia_luc_ban || d.don_gia || 0)), 0)
          : 0;
        orderTotal = Number(b.tien_san || 0) + dvSum;
      }

      const isFullyPaid = (orderTotal > 0 && soTienDaTra >= orderTotal) ||
        raw === 'DA_THANH_TOAN' ||
        raw === 'HOAN_THANH' ||
        raw === 'DA_CHOT' ||
        raw.includes('DA_THANH_TOAN') ||
        raw.includes('ĐÃ THANH TOÁN') ||
        raw.includes('ĐÃ_THANH_TOÁN');

      const isDeposit = !isFullyPaid && (
        (soTienDaTra > 0 && soTienDaTra < orderTotal) ||
        raw === 'DA_COC' ||
        raw.includes('COC') ||
        raw.includes('CỌC')
      );

      // 1. ĐÃ THANH TOÁN: Cộng toàn bộ tổng tiền hóa đơn (nếu hóa đơn thay đổi thì cộng theo số mới)
      if (isFullyPaid) {
        return sum + Math.max(orderTotal, soTienDaTra);
      }

      // 2. ĐÃ CỌC: Cộng số tiền cọc tương ứng (soTienDaTra thực tế hoặc 30% tổng tiền hóa đơn)
      if (isDeposit) {
        const depositAmount = soTienDaTra > 0 ? soTienDaTra : Math.round(orderTotal * 0.3);
        return sum + depositAmount;
      }

      // 3. CHƯA THANH TOÁN / CHỜ THANH TOÁN / CHỜ XÁC NHẬN: Không cộng (0 đ)
      return sum;
    }, 0);

    const totalOrders = bookingList.length;

    // Đếm số sân đang có người đá thực tế tại thời điểm hiện tại (Đồng bộ tuyệt đối với Quản lý sân và CSDL)
    const now = new Date();
    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isCurDateToday = curDate === todayStr;

    const activeCourtsCount = courtList.filter(c => {
      // Chỉ tính sân đang đá nếu ngày xem là ngày hôm nay
      if (!isCurDateToday) return false;

      return bookingList.some(b => {
        const bDate = b.ngay_da ? (String(b.ngay_da).includes('T') ? String(b.ngay_da).split('T')[0] : String(b.ngay_da).substring(0, 10)) : '';
        if (bDate !== curDate) return false;
        if (Number(b.ma_san) !== c.id) return false;

        const st = (b.trang_thai || '').toUpperCase();
        if (st === 'DA_HUY' || st.includes('HUY') || st === 'HOAN_THANH' || st === 'KET_THUC') return false;

        const isDangDa = (b as any).da_vao_san === 1 || (b as any).da_vao_san === true || st === 'DANG_DA' || (b as any).trang_thai_vao_san === 'DANG_DA';
        if (!isDangDa) return false;

        // Kiểm tra khung giờ kết thúc: nếu đã quá giờ kết thúc thì trận đấu đã xong, sân đã giải phóng
        const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
          String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
        if (endTimeStr) {
          const [endH, endM] = endTimeStr.split(':').map(Number);
          if (Number.isInteger(endH) && Number.isInteger(endM)) {
            if (currentTotalMin >= endH * 60 + endM) {
              return false; // Đã hết giờ thi đấu
            }
          }
        }
        return true;
      });
    }).length;

    return { totalRevenue, totalOrders, activeCourtsCount };
  }, [bookingList, courtList, selectedDate]);

  // 1. Dữ liệu Biểu đồ Doanh thu (Theo Ngày / Tuần / Tháng)
  const revenueAnalytics = useMemo(() => {
    if (revenuePeriod === 'NGAY') {
      // 7 ngày gần nhất tính từ ngày được chọn
      const baseDate = selectedDate ? new Date(selectedDate) : new Date();
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(baseDate);
        d.setDate(baseDate.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayLabel = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

        const ordersOnDay = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate === dateStr && st !== 'DA_HUY';
        });

        const tienSan = ordersOnDay.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersOnDay.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        days.push({
          label: dayLabel,
          fullDate: dateStr,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersOnDay.length
        });
      }
      return days;
    } else if (revenuePeriod === 'TUAN') {
      // 4 tuần gần nhất
      const weeks = [];
      const baseDate = selectedDate ? new Date(selectedDate) : new Date();
      for (let w = 3; w >= 0; w--) {
        const startWeek = new Date(baseDate);
        startWeek.setDate(baseDate.getDate() - w * 7 - 6);
        const endWeek = new Date(baseDate);
        endWeek.setDate(baseDate.getDate() - w * 7);

        const startStr = startWeek.toISOString().split('T')[0];
        const endStr = endWeek.toISOString().split('T')[0];

        const ordersInWeek = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate >= startStr && bDate <= endStr && st !== 'DA_HUY';
        });

        const tienSan = ordersInWeek.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersInWeek.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        weeks.push({
          label: `Tuần ${4 - w}`,
          subLabel: `${startWeek.getDate()}/${startWeek.getMonth() + 1} - ${endWeek.getDate()}/${endWeek.getMonth() + 1}`,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersInWeek.length
        });
      }
      return weeks;
    } else {
      // 12 tháng của năm hiện tại
      const year = selectedDate ? new Date(selectedDate).getFullYear() : new Date().getFullYear();
      const months = [];
      for (let m = 0; m < 12; m++) {
        const monthNum = m + 1;
        const monthStr = `${year}-${String(monthNum).padStart(2, '0')}`;

        const ordersInMonth = bookingList.filter(b => {
          const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
          const st = (b.trang_thai || '').toUpperCase();
          return bDate.startsWith(monthStr) && st !== 'DA_HUY';
        });

        const tienSan = ordersInMonth.reduce((sum, b) => sum + Number(b.tien_san || 0), 0);
        const tongTien = ordersInMonth.reduce((sum, b) => sum + Number(b.tong_tien || b.tien_san || 0), 0);
        const tienDichVu = Math.max(0, tongTien - tienSan);

        months.push({
          label: `Thg ${monthNum}`,
          tienSan,
          tienDichVu,
          tongTien,
          soDon: ordersInMonth.length
        });
      }
      return months;
    }
  }, [revenuePeriod, selectedDate, bookingList]);

  // 2. Top Dịch Vụ Bán Chạy Nhất (Pie Chart / Donut Chart / List)
  const topServicesAnalytics = useMemo(() => {
    const mapCount = new Map<number, { id: number; name: string; unit: string; price: number; quantity: number; revenue: number }>();

    serviceList.forEach(s => {
      mapCount.set(s.id, {
        id: s.id,
        name: s.ten_dich_vu,
        unit: s.don_vi_tinh || 'Món',
        price: Number(s.don_gia || 0),
        quantity: 0,
        revenue: 0
      });
    });

    serviceDetailList.forEach(d => {
      const exist = mapCount.get(Number(d.ma_dich_vu));
      if (exist) {
        exist.quantity += Number(d.so_luong || 0);
        exist.revenue += Number(d.thanh_tien || (d.so_luong * (d.gia_luc_ban || exist.price)));
      }
    });

    bookingList.forEach(b => {
      const services = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
        ? b.dich_vu_da_dung
        : (b.chi_tiet_dich_vu || []);
      services.forEach((s: any) => {
        const exist = mapCount.get(Number(s.ma_dich_vu));
        if (exist && serviceDetailList.length === 0) {
          exist.quantity += Number(s.so_luong || 0);
          exist.revenue += Number(s.so_luong || 0) * Number(s.gia_luc_ban || s.don_gia || exist.price);
        }
      });
    });

    const list = Array.from(mapCount.values())
      .filter(item => item.quantity > 0 || item.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
      .slice(0, 5);

    if (list.length === 0 && serviceList.length > 0) {
      serviceList.slice(0, 5).forEach((s, idx) => {
        list.push({
          id: s.id,
          name: s.ten_dich_vu,
          unit: s.don_vi_tinh || 'Chai',
          price: Number(s.don_gia || 0),
          quantity: Math.max(1, 15 - idx * 3),
          revenue: Math.max(1, 15 - idx * 3) * Number(s.don_gia || 0)
        });
      });
    }

    const totalRevenue = list.reduce((sum, item) => sum + item.revenue, 0) || 1;
    return list.map((item, idx) => ({
      ...item,
      percentage: Math.round((item.revenue / totalRevenue) * 100),
      color: ['#10b981', '#0ea5e9', '#f59e0b', '#ec4899', '#8b5cf6'][idx % 5]
    }));
  }, [serviceList, serviceDetailList, bookingList]);

  // 3. Đơn Đặt Sân Mới Nhất (Recent Bookings - 5 dòng)
  const recentBookingsAnalytics = useMemo(() => {
    return [...bookingList]
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))
      .slice(0, 5);
  }, [bookingList]);

  // 4. Trạng Thái Sân Trực Quan (Live Pitch Status Matrix)
  const livePitchStatusAnalytics = useMemo(() => {
    const curDateStr = selectedDate ? String(selectedDate).split('T')[0] : new Date().toISOString().split('T')[0];
    const now = new Date();
    const currentTotalMin = now.getHours() * 60 + now.getMinutes();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const isCurDateToday = curDateStr === todayStr;

    return courtList.map(court => {
      const courtBookings = bookingList.filter(b => {
        const bDate = b.ngay_da ? String(b.ngay_da).split('T')[0] : '';
        const st = (b.trang_thai || '').toUpperCase();
        return Number(b.ma_san) === court.id && bDate === curDateStr && st !== 'DA_HUY';
      });

      if (court.trang_thai === 'BAO_TRI') {
        return {
          court,
          statusType: 'BAO_TRI' as const,
          label: 'Bảo trì',
          activeBooking: null,
          todayBookingsCount: courtBookings.length,
          courtBookings
        };
      }

      // Tìm ca đá đang diễn ra thực tế tại thời điểm hiện tại
      const activeBooking = courtBookings.find(b => {
        const st = (b.trang_thai || '').toUpperCase();
        if (st === 'DA_HUY' || st === 'HOAN_THANH' || st === 'KET_THUC') return false;
        const isDangDa = (b as any).da_vao_san === 1 || (b as any).da_vao_san === true || st === 'DANG_DA' || (b as any).trang_thai_vao_san === 'DANG_DA';
        if (!isDangDa) return false;

        if (isCurDateToday) {
          const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
            String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
          if (endTimeStr) {
            const [endH, endM] = endTimeStr.split(':').map(Number);
            if (Number.isInteger(endH) && Number.isInteger(endM)) {
              if (currentTotalMin >= endH * 60 + endM) {
                return false;
              }
            }
          }
        } else {
          return false;
        }
        return true;
      });

      if (activeBooking) {
        return {
          court,
          statusType: 'DANG_DA' as const,
          label: 'Đang có trận',
          activeBooking,
          todayBookingsCount: courtBookings.length,
          courtBookings
        };
      }

      if (courtBookings.length > 0) {
        // Kiểm tra xem có ca nào sắp đá trong ngày hôm nay hoặc các ca của ngày được chọn
        const upcomingBookings = courtBookings.filter(b => {
          if (!isCurDateToday) return true;
          const endTimeStr = String((b as any).khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
            String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
          if (endTimeStr) {
            const [endH, endM] = endTimeStr.split(':').map(Number);
            if (Number.isInteger(endH) && Number.isInteger(endM)) {
              return currentTotalMin < endH * 60 + endM;
            }
          }
          return true;
        });

        if (upcomingBookings.length > 0) {
          return {
            court,
            statusType: 'DA_DAT' as const,
            label: 'Đã có lịch',
            activeBooking: upcomingBookings[0],
            todayBookingsCount: courtBookings.length,
            courtBookings
          };
        }
      }

      return {
        court,
        statusType: 'SAN_SANG' as const,
        label: 'Sẵn sàng',
        activeBooking: null,
        todayBookingsCount: 0,
        courtBookings: []
      };
    });
  }, [courtList, bookingList, selectedDate]);

  // Danh sách Đơn Đặt Sân & Thanh Toán theo các Bộ Lọc: Loại Sân, Sân Bóng, Phương Thức, Trạng Thái, Khách Lẻ Quầy
  const filteredBookingList = useMemo(() => {
    return bookingList.filter((b) => {
      // 1. Lọc Loại Sân
      if (filterCourtType !== 'ALL') {
        const court = courtList.find((c) => Number(c.id) === Number(b.ma_san));
        const courtTypeId = court ? String(court.ma_loai_san) : String(b.ma_loai_san || '');
        const courtTypeName = (b.ten_loai || '').toLowerCase();
        const targetType = String(filterCourtType).toLowerCase();
        if (courtTypeId !== filterCourtType && !courtTypeName.includes(targetType)) {
          return false;
        }
      }

      // 2. Lọc Sân Bóng Cụ Thể
      if (filterCourtId !== 'ALL') {
        if (Number(b.ma_san) !== Number(filterCourtId)) return false;
      }

      // 3. Lọc Phương Thức
      if (filterPaymentMethod !== 'ALL') {
        const pm = (b.phuong_thuc || 'TIEN_MAT').toUpperCase();
        if (filterPaymentMethod === 'CHUYEN_KHOAN' && pm !== 'CHUYEN_KHOAN') return false;
        if (filterPaymentMethod === 'TIEN_MAT' && pm === 'CHUYEN_KHOAN') return false;
      }

      // 4. Lọc Trạng Thái
      if (filterBookingStatus !== 'ALL') {
        const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
        const tongTien = Number(b.tong_tien || b.tien_san || 0);
        const raw = String(b.trang_thai || '').toUpperCase();

        const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');

        const isFullyPaid = !isCancelled && ((tongTien > 0 && soTienDaTra >= tongTien) ||
          raw === 'DA_THANH_TOAN' ||
          raw === 'HOAN_THANH' ||
          raw.includes('DA_THANH_TOAN') ||
          raw.includes('ĐÃ THANH TOÁN') ||
          raw.includes('ĐÃ_THANH_TOÁN'));

        const isDeposit = !isCancelled && !isFullyPaid && (
          (soTienDaTra > 0 && soTienDaTra < tongTien) ||
          raw === 'DA_COC' ||
          raw.includes('COC') ||
          raw.includes('CỌC')
        );

        const isUnpaid = !isCancelled && !isFullyPaid && !isDeposit;

        if (filterBookingStatus === 'DA_THANH_TOAN' && !isFullyPaid) return false;
        if (filterBookingStatus === 'DA_COC' && !isDeposit) return false;
        if (filterBookingStatus === 'CHUA_THANH_TOAN' && !isUnpaid) return false;
        if (filterBookingStatus === 'DA_HUY' && !isCancelled) return false;
      }

      // 5. Lọc Khách Lẻ Quầy
      if (filterCustomerType !== 'ALL') {
        const name = (b.ten_khach_hang || '').toLowerCase();
        const san = (b.ten_san || '').toLowerCase();
        const isKhachLe = name.includes('khách lẻ') || san.includes('quầy nước') || san.includes('dịch vụ lẻ') || !b.ma_san || b.ma_san === 0;

        if (filterCustomerType === 'KHACH_LE' && !isKhachLe) return false;
        if (filterCustomerType === 'KHACH_DAT' && isKhachLe) return false;
      }

      return true;
    });
  }, [bookingList, courtList, filterCourtType, filterCourtId, filterPaymentMethod, filterBookingStatus, filterCustomerType]);

  // =====================================================================
  // HANDLERS CRUD CHO TẤT CẢ CÁC BẢNG (GỌI STORED PROCEDURES)
  // =====================================================================

  // 1. Lưu Đặt Sân
  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const { ma_san, ngay_da, gio_bat_dau, gio_ket_thuc, ten_khach_hang, so_dien_thoai, ghi_chu, tien_coc, isRealtimeCheckin, so_phut, tien_san } = bookingForm;

    try {
      if (isRealtimeCheckin) {
        const res = await fetch(`${API_BASE}/dat-san/checkin-linh-hoat`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_san: Number(ma_san), ten_khach_hang, so_dien_thoai, ghi_chu })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏱️ Đã Check-in và bấm giờ thực tế cho ${ten_khach_hang}!` });
          loadAllDataFromBackend();
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/dat-linh-hoat`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_nguoi_dung: 3, ma_san: Number(ma_san), ngay_da, gio_bat_dau, gio_ket_thuc, ghi_chu, tien_coc: Number(tien_coc) })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⚡ Đã tạo đơn đặt sân [${gio_bat_dau} - ${gio_ket_thuc}] (${so_phut} phút) thành công!` });
          loadAllDataFromBackend();
          return;
        }
      }
    } catch (err) { }

    const court = courtList.find((c) => c.id === Number(ma_san));
    const newB: DonDatSan = {
      id: Math.floor(Math.random() * 900) + 100,
      ma_nguoi_dung: 3,
      ten_khach_hang: ten_khach_hang || 'Khách Đặt Sân',
      so_dien_thoai: so_dien_thoai || '0900000000',
      ma_san: Number(ma_san),
      ten_san: court?.ten_san || 'Sân bóng',
      ngay_da,
      gio_bat_dau,
      gio_ket_thuc,
      tien_san,
      tong_tien: tien_san,
      tien_coc_da_tra: Number(tien_coc),
      kieu_dat: 'LINH_HOAT',
      so_phut_da: so_phut,
      ghi_chu,
      trang_thai: Number(tien_coc) > 0 || isRealtimeCheckin ? 'DA_CHOT' : 'CHO_XAC_NHAN',
      dich_vu_da_dung: []
    };
    setBookingList([newB, ...bookingList]);
    setToastMessage({ type: 'success', message: `⚡ Đã tạo đơn đặt sân [${so_phut} phút - ${tien_san.toLocaleString('vi-VN')} đ]!` });
  };

  // State ảnh chờ upload Cloudinary khi nhấn Lưu
  const [pendingCourtImageFile, setPendingCourtImageFile] = useState<File | null>(null);

  // 2. Thêm/Sửa Sân Bóng (San_Bong)
  const handleSaveCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ten_san, ma_loai_san, don_gia_phut, trang_thai, hinh_anh } = courtModal.data;
    const effectiveMaLoaiSan = ma_loai_san || categoryList[0]?.id || 1;
    if (!ten_san || !ten_san.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên sân bóng!' });
      return;
    }

    setIsUploadingImage(true);
    let finalImageUrl = hinh_anh || '';

    try {
      const oldCourt = courtList.find((c) => c.id === id);
      const oldImageUrl = oldCourt?.hinh_anh || '';

      // Trường hợp 1: Có File ảnh từ máy tính đang chờ Lưu -> Xóa ảnh cũ & Đẩy lên Cloudinary
      if (pendingCourtImageFile) {
        if (oldImageUrl && oldImageUrl.includes('cloudinary.com')) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldImageUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
          }
        }

        const formData = new FormData();
        formData.append('image', pendingCourtImageFile);
        const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
        const uploadRes = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.url) {
          finalImageUrl = uploadData.url;
        } else {
          setToastMessage({ type: 'error', message: uploadData.message || 'Lỗi tải ảnh lên Cloudinary!' });
          setIsUploadingImage(false);
          return;
        }
      }
      // Trường hợp 2: Có Link ảnh ngoài dán vào (chưa lên Cloudinary) -> Xóa ảnh cũ & Chuyển sang Cloudinary
      else if (finalImageUrl && !finalImageUrl.includes('cloudinary.com') && !finalImageUrl.startsWith('blob:')) {
        if (oldImageUrl && oldImageUrl.includes('cloudinary.com') && oldImageUrl !== finalImageUrl) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldImageUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
          }
        }

        const uploadRes = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: finalImageUrl })
        });
        const uploadData = await uploadRes.json();
        if (uploadData.success && uploadData.url) {
          finalImageUrl = uploadData.url;
        }
      }
      // Trường hợp 3: Người dùng đã xóa ảnh -> Xóa ảnh cũ trên Cloudinary
      else if (!finalImageUrl && oldImageUrl && oldImageUrl.includes('cloudinary.com')) {
        try {
          await fetch(`${API_BASE}/upload/delete`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: oldImageUrl })
          });
        } catch (e) {
          console.warn('Lỗi xóa ảnh cũ Cloudinary:', e);
        }
      }

      setPendingCourtImageFile(null);

      const finalAmenities = courtAmenitiesList.map((s) => s.trim()).filter(Boolean);
      const tienIchPayload = finalAmenities.length > 0 ? JSON.stringify(finalAmenities) : null;

      if (courtModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/san-bong`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_san: ten_san.trim(),
            ma_loai_san: Number(effectiveMaLoaiSan),
            don_gia_phut: Number((don_gia_phut as any) !== '' && don_gia_phut !== undefined ? don_gia_phut : 5000),
            hinh_anh: finalImageUrl,
            trang_thai: trang_thai || 'SAN_SANG',
            tien_ich: tienIchPayload,
            ...(portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? { ma_co_so: selectedOwnerCoSoId } : {})
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã thêm sân [${ten_san}] & lưu ảnh Cloudinary thành công!` });
          loadAllDataFromBackend();
          setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm sân bóng' });
          setIsUploadingImage(false);
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/san-bong/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_san: ten_san.trim(),
            ma_loai_san: Number(effectiveMaLoaiSan),
            don_gia_phut: Number((don_gia_phut as any) !== '' && don_gia_phut !== undefined ? don_gia_phut : 5000),
            hinh_anh: finalImageUrl,
            trang_thai: trang_thai || 'SAN_SANG',
            tien_ich: tienIchPayload,
            ...(portalMode === 'CHU_SAN' && selectedOwnerCoSoId ? { ma_co_so: selectedOwnerCoSoId } : {})
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật sân [${ten_san}] & đồng bộ ảnh Cloudinary thành công!` });
          loadAllDataFromBackend();
          setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật sân bóng' });
          setIsUploadingImage(false);
          return;
        }
      }
    } catch (err: any) {
      console.error('Lỗi lưu sân bóng:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi hệ thống khi lưu sân bóng!' });
    } finally {
      setIsUploadingImage(false);
    }

    const loai = categoryList.find((l) => l.id === Number(ma_loai_san));
    if (courtModal.mode === 'ADD') {
      const newId = Math.max(...courtList.map((c) => c.id), 0) + 1;
      setCourtList([...courtList, { id: newId, ma_loai_san: Number(ma_loai_san), ten_san, ten_loai: loai?.ten_loai || '', don_gia_phut: Number(don_gia_phut || 5000), hinh_anh: finalImageUrl, trang_thai: (trang_thai as any) || 'SAN_SANG' }]);
      setToastMessage({ type: 'success', message: `✅ Đã thêm sân mới [${ten_san}]!` });
    } else {
      setCourtList(courtList.map((c) => (c.id === id ? { ...c, ten_san, ma_loai_san: Number(ma_loai_san), ten_loai: loai?.ten_loai || c.ten_loai, don_gia_phut: Number(don_gia_phut || c.don_gia_phut || 5000), hinh_anh: finalImageUrl, trang_thai: trang_thai as any } : c)));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật sân [${ten_san}]!` });
    }
    setCourtModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteCourt = (courtId: number, courtName?: string) => {
    const targetName = courtName || courtList.find((c) => c.id === courtId)?.ten_san || `ID #${courtId}`;
    openDeleteConfirm(
      'Xóa Sân Bóng',
      `Bạn có chắc chắn muốn xóa sân bóng [${targetName}] khỏi hệ thống? Dữ liệu lịch đặt và doanh thu liên quan sẽ được tự động đồng bộ.`,
      `⚽ Sân bóng: ${targetName}`,
      async () => {
        // Optimistic UI: Gỡ sân bóng khỏi giao diện ngay lập tức
        setCourtList((prev) => prev.filter((c) => c.id !== courtId));
        try {
          const res = await fetch(`${API_BASE}/dat-san/san-bong/${courtId}`, { method: 'DELETE', headers: getAuthHeaders() });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: `🗑️ Đã xóa sân bóng [${targetName}] thành công!` });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa sân bóng!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          console.error('Lỗi xóa sân bóng:', err);
        }
        setToastMessage({ type: 'success', message: `🗑️ Đã xóa sân bóng [${targetName}]!` });
      }
    );
  };

  // 3. Thêm/Sửa Loại Sân (Loai_San - Chỉ Admin Sàn quản lý)
  const handleSaveLoaiSan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chỉ Quản trị viên (Admin) mới có quyền quản lý Loại Sân!' });
      return;
    }
    const { id, ten_loai, mo_ta, icon } = loaiSanModal.data;
    if (!ten_loai || !ten_loai.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên loại sân!' });
      return;
    }

    setIsUploadingLoaiSanIcon(true);
    let finalIcon = icon ? icon.trim() : '';

    try {
      const oldLoai = categoryList.find((l) => l.id === id);
      const oldIconUrl = oldLoai?.icon ? oldLoai.icon.trim() : '';

      // Tình huống 1: Dán link ảnh trên mạng (http/https không phải cloudinary) -> Đẩy lên Cloudinary & Xóa ảnh cũ
      if (finalIcon && (finalIcon.startsWith('http://') || finalIcon.startsWith('https://')) && !finalIcon.includes('cloudinary.com')) {
        // Xóa ảnh cũ nếu từng có trên Cloudinary
        if (oldIconUrl && oldIconUrl.includes('cloudinary.com') && oldIconUrl !== finalIcon) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: oldIconUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa icon cũ Cloudinary:', e);
          }
        }

        // Tải ảnh từ URL về và lưu trữ chính thức trên Cloudinary
        try {
          const uploadRes = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: finalIcon })
          });
          const uploadData = await uploadRes.json();
          if (uploadData.success && uploadData.url) {
            finalIcon = uploadData.url;
            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh từ link và lưu trữ an toàn trên Cloudinary!' });
          }
        } catch (uploadErr) {
          console.warn('Lỗi đồng bộ URL lên Cloudinary:', uploadErr);
        }
      }
      // Tình huống 2: Người dùng đổi sang icon khác (Emoji hoặc URL mới) hoặc xóa icon -> Xóa ảnh cũ trên Cloudinary
      else if (oldIconUrl && oldIconUrl.includes('cloudinary.com') && oldIconUrl !== finalIcon) {
        try {
          await fetch(`${API_BASE}/upload/delete`, {
            method: 'POST',
            headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: oldIconUrl })
          });
        } catch (e) {
          console.warn('Lỗi xóa icon cũ Cloudinary:', e);
        }
      }

      if (loaiSanModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/loai-san`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã thêm loại sân [${ten_loai.trim()}] thành công!` });
          loadAllDataFromBackend();
          setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm loại sân' });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/loai-san/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật loại sân [${ten_loai.trim()}]!` });
          loadAllDataFromBackend();
          setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật loại sân' });
          return;
        }
      }
    } catch (err) { } finally {
      setIsUploadingLoaiSanIcon(false);
    }

    if (loaiSanModal.mode === 'ADD') {
      const newId = Math.max(...categoryList.map(l => l.id), 0) + 1;
      setCategoryList([...categoryList, { id: newId, ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null }]);
      setToastMessage({ type: 'success', message: `✅ Đã thêm loại sân [${ten_loai.trim()}] thành công!` });
    } else {
      setCategoryList(categoryList.map(l => l.id === id ? { ...l, ten_loai: ten_loai.trim(), mo_ta: mo_ta?.trim() || '', icon: finalIcon || null } : l));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật loại sân [${ten_loai.trim()}]!` });
    }
    setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteLoaiSan = (id: number, tenLoai?: string) => {
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chỉ Quản trị viên (Admin) mới có quyền xóa Loại Sân!' });
      return;
    }
    const targetTenLoai = tenLoai || categoryList.find((l) => l.id === id)?.ten_loai || `ID #${id}`;
    const relatedCourts = courtList.filter((c) => Number(c.ma_loai_san) === Number(id));
    const hasCourts = relatedCourts.length > 0;

    const confirmTitle = hasCourts ? 'Xác Nhận Xóa Loại Sân & Toàn Bộ Sân Bóng Trực Thuộc' : 'Xóa Loại Sân';
    const confirmMessage = hasCourts
      ? `⚠️ CẢNH BÁO NGUY HIỂM: Loại sân [${targetTenLoai}] hiện đang có ${relatedCourts.length} sân bóng trực thuộc (${relatedCourts.map((c) => c.ten_san).join(', ')}). Khi bạn xác nhận xóa, toàn bộ ${relatedCourts.length} sân bóng này cùng tất cả lịch đặt sân liên quan sẽ bị XÓA VĨNH VIỄN khỏi hệ thống CSDL! Bạn có chắc chắn muốn xóa không?`
      : `Bạn có chắc chắn muốn xóa loại sân [${targetTenLoai}] khỏi hệ thống không?`;
    const confirmDetail = `🏟️ Loại sân: ${targetTenLoai}${hasCourts ? ` • Bao gồm ${relatedCourts.length} sân bóng liên quan` : ''}`;

    openDeleteConfirm(
      confirmTitle,
      confirmMessage,
      confirmDetail,
      async () => {
        // Optimistic UI: Gỡ bỏ loại sân và tất cả các sân trực thuộc ngay lập tức
        const targetLoai = categoryList.find((l) => l.id === id);
        const iconUrl = targetLoai?.icon ? targetLoai.icon.trim() : '';

        // Xóa ảnh icon trên Cloudinary nếu có
        if (iconUrl && iconUrl.includes('cloudinary.com')) {
          try {
            await fetch(`${API_BASE}/upload/delete`, {
              method: 'POST',
              headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: iconUrl })
            });
          } catch (e) {
            console.warn('Lỗi xóa icon trên Cloudinary:', e);
          }
        }

        setCategoryList((prev) => prev.filter((l) => l.id !== id));
        if (hasCourts) {
          setCourtList((prev) => prev.filter((c) => Number(c.ma_loai_san) !== Number(id)));
        }

        try {
          const res = await fetch(`${API_BASE}/dat-san/loai-san/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({
              type: 'success',
              message: hasCourts
                ? `🗑️ Đã xóa loại sân [${targetTenLoai}] và toàn bộ ${relatedCourts.length} sân bóng liên quan thành công!`
                : `🗑️ Đã xóa loại sân [${targetTenLoai}] thành công!`
            });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Không thể xóa loại sân này!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          console.error('Lỗi xóa loại sân:', err);
        }

        setToastMessage({
          type: 'success',
          message: hasCourts
            ? `🗑️ Đã xóa loại sân [${targetTenLoai}] và ${relatedCourts.length} sân bóng liên quan!`
            : `🗑️ Đã xóa loại sân [${targetTenLoai}]!`
        });
      }
    );
  };

  // 4. Thêm/Sửa Dịch Vụ (Dich_Vu)
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ten_dich_vu, don_gia, don_vi_tinh, tao_phieu_nhap, so_luong_nhap, gia_nhap, ngay_nhap, hinh_anh } = serviceModal.data;
    const finalDonViTinh = don_vi_tinh?.trim() || 'Chai';
    if (!ten_dich_vu || !don_gia) {
      setToastMessage({ type: 'error', message: 'Vui lòng điền đầy đủ tên dịch vụ và đơn giá bán!' });
      return;
    }

    const shouldCreatePhieuNhap = serviceModal.mode === 'ADD' && (tao_phieu_nhap ?? true) && Number(so_luong_nhap || 0) > 0;
    const finalTonKho = shouldCreatePhieuNhap ? Number(so_luong_nhap) : Number(serviceModal.data.ton_kho || 0);
    const activeOwnerId = portalMode === 'CHU_SAN'
      ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
      : null;

    try {
      if (serviceModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dich-vu`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: 0,
            hinh_anh: hinh_anh?.trim() || null,
            ma_chu_san: activeOwnerId
          })
        });
        const data = await res.json();
        if (data.success) {
          const newId = Number(data.data?.id || data.data?.ma_dich_vu || (serviceList.length ? Math.max(...serviceList.map(s => s.id)) + 1 : 1));
          const newHinhAnh = data.data?.hinh_anh !== undefined ? data.data.hinh_anh : (hinh_anh?.trim() || null);
          const newDvItem: DichVu = {
            id: newId,
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: finalTonKho,
            hinh_anh: newHinhAnh
          };
          setServiceList((prev) => {
            const exists = prev.some(s => s.id === newId);
            return exists ? prev.map(s => s.id === newId ? newDvItem : s) : [...prev, newDvItem];
          });

          if (shouldCreatePhieuNhap && newId) {
            try {
              await fetch(`${API_BASE}/dich-vu/nhap-kho`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  ma_dich_vu: Number(newId),
                  so_luong_nhap: Number(so_luong_nhap),
                  gia_nhap: Number(gia_nhap || 10000),
                  ma_chu_san: activeOwnerId
                })
              });
            } catch (errNhap) {
              console.warn('Lỗi tạo phiếu nhập kho ban đầu:', errNhap);
            }
          }
          setToastMessage({
            type: 'success',
            message: shouldCreatePhieuNhap
              ? `✅ Đã thêm dịch vụ [${ten_dich_vu}] và tạo phiếu nhập kho (${so_luong_nhap} ${finalDonViTinh})!`
              : `✅ Đã thêm dịch vụ [${ten_dich_vu}] thành công!`
          });
          setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
          loadAllDataFromBackend(false);
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dich-vu/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: finalDonViTinh,
            ton_kho: Number(serviceModal.data.ton_kho || 0),
            hinh_anh: hinh_anh?.trim() || null
          })
        });
        const data = await res.json();
        if (data.success) {
          const updatedHinhAnh = data.data?.hinh_anh !== undefined ? data.data.hinh_anh : (hinh_anh?.trim() || null);
          const updatedDonViTinh = data.data?.don_vi_tinh || finalDonViTinh;
          const updatedDvItem: DichVu = {
            id: Number(id),
            ten_dich_vu: ten_dich_vu.trim(),
            don_gia: Number(don_gia),
            don_vi_tinh: updatedDonViTinh,
            ton_kho: Number(serviceModal.data.ton_kho || 0),
            hinh_anh: updatedHinhAnh
          };
          setServiceList((prev) => prev.map((s) => (s.id === Number(id) ? { ...s, ...updatedDvItem } : s)));
          setToastMessage({ type: 'success', message: `✅ Đã cập nhật dịch vụ [${ten_dich_vu}]!` });
          setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
          loadAllDataFromBackend(false);
          return;
        }
      }
    } catch (err) { }

    // Fallback local update nếu chưa kết nối API
    if (serviceModal.mode === 'ADD') {
      const newId = Math.max(...serviceList.map((s) => s.id), 0) + 1;
      setServiceList([...serviceList, { id: newId, ten_dich_vu: ten_dich_vu.trim(), don_gia: Number(don_gia), don_vi_tinh: finalDonViTinh, ton_kho: finalTonKho, hinh_anh: hinh_anh?.trim() }]);
      if (shouldCreatePhieuNhap) {
        const newPhieu: PhieuNhapKho = {
          id: Math.max(...inventoryList.map((p) => p.id), 0) + 1,
          ma_dich_vu: newId,
          ten_dich_vu: ten_dich_vu.trim(),
          don_vi_tinh: finalDonViTinh,
          so_luong_nhap: Number(so_luong_nhap),
          gia_nhap: Number(gia_nhap || 10000),
          tong_tien_nhap: Number(so_luong_nhap) * Number(gia_nhap || 10000),
          ngay_nhap: ngay_nhap || new Date().toISOString().split('T')[0]
        };
        setInventoryList([newPhieu, ...inventoryList]);
        setToastMessage({ type: 'success', message: `✅ Đã thêm dịch vụ [${ten_dich_vu}] và tạo phiếu nhập kho (${so_luong_nhap} ${finalDonViTinh})!` });
      } else {
        setToastMessage({ type: 'success', message: `✅ Đã thêm dịch vụ [${ten_dich_vu}]!` });
      }
    } else {
      setServiceList(serviceList.map((s) => (s.id === id ? { ...s, ten_dich_vu: ten_dich_vu.trim(), don_gia: Number(don_gia), don_vi_tinh: finalDonViTinh, ton_kho: Number(serviceModal.data.ton_kho || 0), hinh_anh: hinh_anh?.trim() || null } : s)));
      setToastMessage({ type: 'success', message: `✅ Đã cập nhật dịch vụ [${ten_dich_vu}]!` });
    }
    setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } });
  };

  const handleDeleteService = (id: number, tenDichVu?: string) => {
    openDeleteConfirm(
      'Xóa Mặt Hàng Dịch Vụ',
      'Bạn có chắc chắn muốn xóa mặt hàng dịch vụ này?',
      `🥤 Dịch vụ: ${tenDichVu || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dich-vu/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa dịch vụ!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setServiceList((prev) => prev.filter(s => s.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa dịch vụ!' });
      }
    );
  };


  // 6. Nhập Kho Dịch Vụ (Phieu_Nhap_Kho)
  const handleSaveImportStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_dich_vu, so_luong_nhap, gia_nhap, ngay_nhap } = importStockModal.data;
    const dv = serviceList.find((s) => s.id === Number(ma_dich_vu || 1));

    if (importStockModal.mode === 'ADD') {
      const activeOwnerId = portalMode === 'CHU_SAN'
        ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
        : null;
      try {
        const res = await fetch(`${API_BASE}/dich-vu/nhap-kho`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_dich_vu: Number(ma_dich_vu || 1),
            so_luong_nhap: Number(so_luong_nhap || 50),
            gia_nhap: Number(gia_nhap || 12000),
            ma_chu_san: activeOwnerId
          })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `📦 Đã nhập ${so_luong_nhap} [${dv?.ten_dich_vu}] vào kho!` });
          loadAllDataFromBackend();
          setImportStockModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } catch (err) { }

      const newPhieu: PhieuNhapKho = {
        id: Math.max(...inventoryList.map((p) => p.id), 0) + 1,
        ma_dich_vu: Number(ma_dich_vu || 1),
        ten_dich_vu: dv?.ten_dich_vu || 'Nước uống',
        don_vi_tinh: dv?.don_vi_tinh || 'Chai',
        so_luong_nhap: Number(so_luong_nhap || 50),
        gia_nhap: Number(gia_nhap || 12000),
        tong_tien_nhap: Number(so_luong_nhap || 50) * Number(gia_nhap || 12000),
        ngay_nhap: ngay_nhap || new Date().toISOString().split('T')[0]
      };
      setInventoryList([newPhieu, ...inventoryList]);
      setServiceList(serviceList.map((s) => (s.id === Number(ma_dich_vu || 1) ? { ...s, ton_kho: s.ton_kho + Number(so_luong_nhap || 50) } : s)));
      setToastMessage({ type: 'success', message: `📦 Đã nhập ${so_luong_nhap} [${dv?.ten_dich_vu}] vào kho!` });
    } else {
      setInventoryList(inventoryList.map(p => p.id === id ? { ...p, so_luong_nhap: Number(so_luong_nhap), gia_nhap: Number(gia_nhap), tong_tien_nhap: Number(so_luong_nhap) * Number(gia_nhap) } : p));
      setToastMessage({ type: 'success', message: `📦 Đã cập nhật phiếu nhập kho!` });
    }
    setImportStockModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteInventory = (id: number, tenDichVu?: string) => {
    openDeleteConfirm(
      'Xóa Phiếu Nhập Kho',
      'Bạn có chắc chắn muốn xóa phiếu nhập kho này?',
      `📦 Phiếu nhập: #${id} ${tenDichVu ? `(${tenDichVu})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dich-vu/phieu-nhap/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu nhập kho!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setInventoryList((prev) => prev.filter(p => p.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu nhập kho!' });
      }
    );
  };

  // 7. Thêm/Sửa Người Dùng (Nguoi_Dung) - hỗ trợ Tên đăng nhập và/hoặc Gmail
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ho_ten, ten_dang_nhap, email, so_dien_thoai, vai_tro, mat_khau, anh_dai_dien, ma_chu_san_quan_ly } = userModal.data;
    const cleanHoTen = ho_ten ? ho_ten.trim() : '';
    const cleanUsername = ten_dang_nhap ? ten_dang_nhap.trim() : '';
    const cleanEmail = email ? email.trim() : '';

    if (userModal.mode === 'EDIT' && Number(id) === 1) {
      if (!mat_khau?.trim()) {
        setToastMessage({ type: 'error', message: 'Vui lòng nhập mật khẩu mới cho tài khoản quản trị hệ thống.' });
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/auth/users/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ mat_khau })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setToastMessage({ type: 'error', message: data.message || 'Không thể đổi mật khẩu tài khoản quản trị hệ thống.' });
          return;
        }
        setToastMessage({ type: 'success', message: 'Đã đổi mật khẩu tài khoản quản trị hệ thống.' });
        setUserModal({ isOpen: false, mode: 'ADD', data: {} });
        return;
      } catch {
        setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để đổi mật khẩu.' });
        return;
      }
    }

    if (!cleanHoTen || (!cleanUsername && !cleanEmail)) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập Họ tên và ít nhất Tên đăng nhập hoặc Gmail!' });
      return;
    }

    const defaultRole = portalMode === 'ADMIN' ? 'CHU_SAN' : 'NHAN_VIEN';
    const targetRole = vai_tro || defaultRole;
    const activeOwnerId = portalMode === 'CHU_SAN'
      ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
      : null;
    const resolvedChuSanId = targetRole === 'NHAN_VIEN'
      ? (ma_chu_san_quan_ly ? Number(ma_chu_san_quan_ly) : (activeOwnerId ? Number(activeOwnerId) : 0))
      : 0;

    try {
      if (userModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/auth/users`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ho_ten: cleanHoTen,
            ten_dang_nhap: cleanUsername || null,
            email: cleanEmail || null,
            so_dien_thoai: so_dien_thoai || '',
            mat_khau: mat_khau || '123456',
            vai_tro: targetRole,
            ma_chu_san_quan_ly: resolvedChuSanId > 0 ? resolvedChuSanId : null,
            anh_dai_dien: anh_dai_dien || ''
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setToastMessage({ type: 'success', message: `👤 Đã tạo tài khoản [${cleanHoTen}] thành công!` });
          loadAllDataFromBackend();
          setUserModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
        setToastMessage({ type: 'error', message: data.message || 'Không thể tạo tài khoản người dùng!' });
        return;
      } else {
        const res = await fetch(`${API_BASE}/auth/users/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ho_ten: cleanHoTen,
            ten_dang_nhap: cleanUsername || null,
            email: cleanEmail || null,
            so_dien_thoai: so_dien_thoai || '',
            vai_tro: targetRole,
            ma_chu_san_quan_ly: resolvedChuSanId,
            mat_khau: mat_khau || '',
            anh_dai_dien: anh_dai_dien || ''
          })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setToastMessage({ type: 'success', message: `👤 Đã cập nhật tài khoản [${cleanHoTen}]!` });
          loadAllDataFromBackend();
          setUserModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
        setToastMessage({ type: 'error', message: data.message || 'Không thể cập nhật tài khoản người dùng!' });
        return;
      }
    } catch {
      setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để lưu tài khoản.' });
    }
  };

  const handleDeleteUser = (id: number, userName?: string) => {
    openDeleteConfirm(
      'Xóa Tài Khoản Người Dùng',
      'Bạn có chắc chắn muốn xóa tài khoản này khỏi hệ thống? Hành động này không thể hoàn tác.',
      `👤 Người dùng: ${userName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/auth/users/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
          const data = await res.json();
          if (res.ok && data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa tài khoản người dùng!' });
            loadAllDataFromBackend();
            return;
          }
          setToastMessage({ type: 'error', message: data.message || 'Không thể xóa tài khoản người dùng.' });
        } catch {
          setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để xóa tài khoản.' });
        }
      }
    );
  };

  // 8. Thêm/Sửa Vai Trò (Vai_Tro)
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const { MaVaiTro, TenVaiTro, MoTa } = roleModal.data;
    if (!TenVaiTro) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên vai trò!' });
      return;
    }

    try {
      if (roleModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/auth/vai-tro`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ TenVaiTro, MoTa: MoTa || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `🛡️ Đã thêm vai trò [${TenVaiTro}] thành công!` });
          loadAllDataFromBackend();
          setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/auth/vai-tro/${MaVaiTro}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ TenVaiTro, MoTa: MoTa || '' })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `🛡️ Đã cập nhật vai trò [${TenVaiTro}]!` });
          loadAllDataFromBackend();
          setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (roleModal.mode === 'ADD') {
      const newId = Math.max(...roleList.map((r) => r.MaVaiTro), 0) + 1;
      setRoleList([...roleList, { MaVaiTro: newId, TenVaiTro, MoTa: MoTa || '' }]);
      setToastMessage({ type: 'success', message: `🛡️ Đã thêm vai trò mới [${TenVaiTro}]!` });
    } else {
      setRoleList(roleList.map((r) => (r.MaVaiTro === MaVaiTro ? { ...r, TenVaiTro, MoTa: MoTa || '' } : r)));
      setToastMessage({ type: 'success', message: `🛡️ Đã cập nhật vai trò [${TenVaiTro}]!` });
    }
    setRoleModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleToggleConfig = async (ma_cau_hinh: string, currentGiaTri: string) => {
    const newGiaTri = currentGiaTri === '1' ? '0' : '1';
    setIsUpdatingConfig(ma_cau_hinh);
    setConfigList((prev) =>
      prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: newGiaTri } : c))
    );

    try {
      const res = await fetch(`${API_BASE}/auth/cau-hinh/${ma_cau_hinh}`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders()
        },
        body: JSON.stringify({ gia_tri: newGiaTri })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({
          type: 'success',
          message: `⚙️ Đã ${newGiaTri === '1' ? 'BẬT' : 'TẮT'} thành công [${ma_cau_hinh}]!`
        });
      } else {
        setConfigList((prev) =>
          prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: currentGiaTri } : c))
        );
        setToastMessage({
          type: 'error',
          message: data.message || 'Lỗi khi cập nhật cấu hình hệ thống'
        });
      }
    } catch (err: any) {
      setConfigList((prev) =>
        prev.map((c) => (c.ma_cau_hinh === ma_cau_hinh ? { ...c, gia_tri: currentGiaTri } : c))
      );
      setToastMessage({
        type: 'error',
        message: err.message || 'Không thể kết nối máy chủ để cập nhật cấu hình!'
      });
    } finally {
      setIsUpdatingConfig(null);
    }
  };

  const handleDeleteRole = (id: number, roleName?: string) => {
    openDeleteConfirm(
      'Xóa Vai Trò Phân Quyền',
      'Bạn có chắc chắn muốn xóa vai trò này khỏi hệ thống?',
      `🛡️ Vai trò: ${roleName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/auth/vai-tro/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa vai trò!' });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Không thể xóa vai trò này!' });
            return;
          }
        } catch (err) { }

        setRoleList((prev) => prev.filter(r => r.MaVaiTro !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa vai trò!' });
      }
    );
  };

  // 9. Quản lý Banner Quảng Cáo (Banner)
  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const isStatusActive = (bannerModal.data.trang_thai as any) == 1 || (bannerModal.data.trang_thai as any) === true;
      const data = {
        ...bannerModal.data,
        trang_thai: isStatusActive ? 1 : 0
      };
      if (bannerModal.mode === 'ADD') {
        const res = await contentService.createBanner(data);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm Banner mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateBanner(data.id, data);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật Banner thành công!' });
        }
      }
      loadAllDataFromBackend();
      setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } });
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu banner' });
    }
  };

  const handleDeleteBanner = (id: number, title?: string) => {
    openDeleteConfirm(
      'Xóa Banner Quảng Cáo',
      'Bạn có chắc chắn muốn xóa banner này khỏi hệ thống?',
      title || `#${id}`,
      async () => {
        try {
          await contentService.deleteBanner(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa Banner thành công!' });
          loadAllDataFromBackend();
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa banner' });
        }
      }
    );
  };

  const handleToggleBannerStatus = async (item: BannerItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      await contentService.updateBanner(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'hiển thị trên trang chủ' : 'tạm ẩn'} banner!` });
      loadAllDataFromBackend();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái banner' });
    }
  };

  // 9.1. Quản lý Mã Giảm Giá & Voucher (Khuyen_Mai)
  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherModal.data.ma_code?.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập mã code voucher!' });
      return;
    }
    if (!voucherModal.data.tieu_de?.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tiêu đề voucher!' });
      return;
    }

    try {
      setVoucherModal(prev => ({ ...prev, isSubmitting: true }));
      const isStatusActive = (voucherModal.data.trang_thai as any) == 1 || (voucherModal.data.trang_thai as any) === true;
      const isKhachMoi = (voucherModal.data.chi_danh_cho_khach_moi as any) == 1 || (voucherModal.data.chi_danh_cho_khach_moi as any) === true;

      const activeOwnerId = portalMode === 'CHU_SAN'
        ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
        : null;

      const payload: Partial<VoucherAdminItem> = {
        ma_code: voucherModal.data.ma_code.trim().toUpperCase(),
        tieu_de: voucherModal.data.tieu_de.trim(),
        mo_ta: voucherModal.data.mo_ta?.trim() || '',
        loai_giam: voucherModal.data.loai_giam || 'PHAN_TRAM',
        gia_tri_giam: Number(voucherModal.data.gia_tri_giam) || 0,
        giam_toi_da: voucherModal.data.loai_giam === 'PHAN_TRAM' ? (voucherModal.data.giam_toi_da ? Number(voucherModal.data.giam_toi_da) : null) : null,
        don_toi_thieu: Number(voucherModal.data.don_toi_thieu) || 0,
        chi_danh_cho_khach_moi: isKhachMoi ? 1 : 0,
        gio_bat_dau: voucherModal.data.gio_bat_dau?.trim() || null,
        gio_ket_thuc: voucherModal.data.gio_ket_thuc?.trim() || null,
        thu_trong_tuan: voucherModal.data.thu_trong_tuan?.trim() || null,
        so_luong: (voucherModal.data.so_luong !== undefined && voucherModal.data.so_luong !== null && Number(voucherModal.data.so_luong) > 0) ? Number(voucherModal.data.so_luong) : null,
        ngay_bat_dau: voucherModal.data.ngay_bat_dau || null,
        ngay_ket_thuc: voucherModal.data.ngay_ket_thuc || null,
        trang_thai: isStatusActive ? 1 : 0,
        ma_chu_san: activeOwnerId,
        ma_co_so: portalMode === 'CHU_SAN'
          ? (voucherModal.data.ma_co_so || selectedOwnerCoSoId || null)
          : (voucherModal.data.ma_co_so || null)
      };

      if (voucherModal.mode === 'ADD') {
        const res = await contentService.createVoucher(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Tạo mã Voucher mới thành công!' });
        }
      } else if (voucherModal.data.id) {
        const res = await contentService.updateVoucher(voucherModal.data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật mã Voucher thành công!' });
        }
      }

      setVoucherModal(prev => ({
        ...prev,
        isOpen: false,
        isSubmitting: false,
        data: {
          ma_code: '',
          tieu_de: '',
          mo_ta: '',
          loai_giam: 'PHAN_TRAM',
          gia_tri_giam: 10,
          giam_toi_da: 50000,
          don_toi_thieu: 0,
          chi_danh_cho_khach_moi: 0,
          gio_bat_dau: '',
          gio_ket_thuc: '',
          thu_trong_tuan: '',
          so_luong: '' as any,
          trang_thai: 1
        }
      }));
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setVoucherModal(prev => ({ ...prev, isSubmitting: false }));
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu thông tin Voucher' });
    }
  };

  const handleDeleteVoucher = (id: number, maCode?: string) => {
    openDeleteConfirm(
      'Xóa Mã Ưu Đãi Voucher',
      'Bạn có chắc chắn muốn xóa mã voucher này? Nếu voucher đã từng được khách sử dụng, hệ thống sẽ tự động chuyển sang trạng thái Tắt/Ẩn an toàn.',
      maCode ? `Mã: ${maCode}` : `#${id}`,
      async () => {
        try {
          const res = await contentService.deleteVoucher(id);
          setToastMessage({ type: 'success', message: res.message || '🗑️ Đã xóa / tắt mã Voucher thành công!' });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi khi xóa voucher' });
        }
      }
    );
  };

  const handleToggleVoucherStatus = async (item: VoucherAdminItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      await contentService.updateVoucher(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'bật kích hoạt' : 'tắt / ẩn'} voucher ${item.ma_code}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái voucher' });
    }
  };

  // 10. Quản lý Phản hồi & Liên hệ (Lien_He)
  const handleUpdateLienHeStatus = async (id?: number, currentStatus?: string) => {
    if (!id) return;
    try {
      const nextStatus = (currentStatus === 'DA_XU_LY') ? 'CHUA_XU_LY' : 'DA_XU_LY';
      await contentService.updateLienHeStatus(id, nextStatus as any);
      setLienHeList(prev => prev.map(item => item.id === id ? {
        ...item,
        trang_thai_xu_ly: nextStatus,
        trang_thai: nextStatus
      } : item));
      setToastMessage({ type: 'success', message: `✅ Đã chuyển trạng thái liên hệ sang ${nextStatus === 'DA_XU_LY' ? 'Đã xử lý' : 'Chưa xử lý'}!` });
      loadAllDataFromBackend();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật liên hệ' });
    }
  };

  const handleDeleteLienHe = (id?: number, sender?: string) => {
    if (!id) return;
    openDeleteConfirm(
      'Xóa Bản Ghi Liên Hệ',
      'Bạn có chắc chắn muốn xóa phản hồi liên hệ này?',
      sender || `#${id}`,
      async () => {
        try {
          await contentService.deleteLienHe(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa liên hệ thành công!' });
          loadAllDataFromBackend();
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa liên hệ' });
        }
      }
    );
  };

  const handleReplyLienHeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const replyId = replyLienHeModal.data?.id;
    if (!replyId || !replyLienHeModal.noi_dung_tra_loi.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập nội dung phản hồi!' });
      return;
    }
    setReplyLienHeModal(prev => ({ ...prev, isSubmitting: true }));
    try {
      const res = await contentService.replyLienHe(replyId, {
        tieu_de_tra_loi: replyLienHeModal.tieu_de_tra_loi.trim(),
        noi_dung_tra_loi: replyLienHeModal.noi_dung_tra_loi.trim(),
      });
      if (res?.success) {
        setToastMessage({ type: 'success', message: res.message || '✅ Đã gửi phản hồi thành công!' });
        // Cập nhật trạng thái ngay lập tức trên UI sang Đã xử lý (DA_XU_LY)
        setLienHeList(prev => prev.map(item => item.id === replyId ? {
          ...item,
          trang_thai_xu_ly: 'DA_XU_LY',
          trang_thai: 'DA_XU_LY',
          noi_dung_tra_loi: replyLienHeModal.noi_dung_tra_loi.trim(),
          ngay_tra_loi: new Date().toISOString()
        } : item));
        setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Lỗi khi gửi phản hồi' });
      }
    } catch (err: any) {
      console.error('Lỗi trả lời liên hệ:', err);
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi gửi phản hồi' });
    } finally {
      setReplyLienHeModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  // 11. Quản lý Loại Tin Tức (Loai_Tin_Tuc)
  const handleSaveLoaiTin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = loaiTinModal.data;
      if (!data.ten_loai?.trim()) return;
      const isStatusActive = (data.trang_thai as any) == 1 || (data.trang_thai as any) === true;
      const payload = {
        ten_loai: data.ten_loai.trim(),
        trang_thai: isStatusActive ? 1 : 0
      };
      if (loaiTinModal.mode === 'ADD') {
        const res = await contentService.createLoaiTin(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm loại tin tức mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateLoaiTin(data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật loại tin tức thành công!' });
        }
      }
      loadAllDataFromBackend();
      setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } });
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu loại tin tức' });
    }
  };

  const handleToggleLoaiTinStatus = async (item: LoaiTinTuc) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      // Cập nhật Optimistic tức thì
      setLoaiTinList((prev) => prev.map((lt) => lt.id === item.id ? { ...lt, trang_thai: newStatus } : lt));
      await contentService.updateLoaiTin(item.id, { ten_loai: item.ten_loai, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'kích hoạt' : 'tạm ẩn'} danh mục [${item.ten_loai}]!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái loại tin' });
      loadAllDataFromBackend(false);
    }
  };

  const handleDeleteLoaiTin = (id: number, name?: string) => {
    const relatedNews = newsList.filter((n) => Number(n.ma_loai_tin) === Number(id));
    const relatedCount = relatedNews.length;

    const modalTitle = relatedCount > 0
      ? '⚠️ CẢNH BÁO: XÓA LOẠI TIN TỨC VÀ BÀI VIẾT LIÊN QUAN'
      : 'Xác Nhận Xóa Loại Tin Tức';

    const modalMessage = relatedCount > 0
      ? `Loại tin tức [${name || `#${id}`}] hiện đang có ${relatedCount} bài viết trực thuộc! Nếu bạn xác nhận xóa, TOÀN BỘ ${relatedCount} bài viết tin tức này sẽ bị xóa vĩnh viễn khỏi hệ thống.`
      : `Bạn có chắc chắn muốn xóa danh mục loại tin [${name || `#${id}`}] không? Hành động này không thể hoàn tác.`;

    const modalItemDesc = relatedCount > 0
      ? `Danh mục "${name || `#${id}`}" và ${relatedCount} bài viết tin tức liên quan`
      : `Danh mục "${name || `#${id}`}"`;

    openDeleteConfirm(
      modalTitle,
      modalMessage,
      modalItemDesc,
      async () => {
        // Optimistic UI: Lập tức xóa danh mục và bài viết liên quan khỏi giao diện người dùng
        setLoaiTinList((prev) => prev.filter((item) => item.id !== id));
        if (relatedCount > 0) {
          setNewsList((prev) => prev.filter((item) => Number(item.ma_loai_tin) !== Number(id)));
        }

        try {
          await contentService.deleteLoaiTin(id);
          setToastMessage({
            type: 'success',
            message: relatedCount > 0
              ? `🗑️ Đã xóa loại tin [${name || `#${id}`}] và ${relatedCount} bài viết liên quan thành công!`
              : '🗑️ Đã xóa loại tin tức thành công!'
          });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa loại tin tức' });
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 12. Quản lý Bài Viết Tin Tức (Tin_Tuc)
  const handleSaveTinTuc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = newsModal.data;
      if (!data.tieu_de?.trim() || !data.noi_dung?.trim()) {
        setToastMessage({ type: 'error', message: 'Vui lòng nhập đầy đủ Tiêu đề và Nội dung bài viết!' });
        return;
      }

      // Xác thực mã loại tin hợp lệ, nếu không có hoặc không tồn tại thì tự động lấy danh mục đầu tiên
      const validMaLoai = Number(data.ma_loai_tin) > 0 && loaiTinList.some(lt => Number(lt.id) === Number(data.ma_loai_tin))
        ? Number(data.ma_loai_tin)
        : (loaiTinList[0]?.id ?? 1);

      const isStatusActive = (data.trang_thai as any) == 1 || (data.trang_thai as any) === true;
      const payload = {
        ...data,
        tieu_de: data.tieu_de.trim(),
        tom_tat: data.tom_tat?.trim() || '',
        noi_dung: data.noi_dung,
        ma_loai_tin: validMaLoai,
        trang_thai: isStatusActive ? 1 : 0
      };

      if (newsModal.mode === 'ADD') {
        const res = await contentService.createTinTuc(payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '🎉 Thêm bài viết tin tức mới thành công!' });
        }
      } else if (data.id) {
        const res = await contentService.updateTinTuc(data.id, payload);
        if (res.success) {
          setToastMessage({ type: 'success', message: '✅ Cập nhật bài viết tin tức thành công!' });
        }
      }
      setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: loaiTinList[0]?.id || 1, trang_thai: 1 } });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi lưu tin tức' });
    }
  };

  const handleToggleTinTucStatus = async (item: TinTucItem) => {
    try {
      const isCurrentlyActive = (item.trang_thai as any) == 1 || (item.trang_thai as any) === true;
      const newStatus = isCurrentlyActive ? 0 : 1;
      // Optimistic UI
      setNewsList((prev) => prev.map((nw) => nw.id === item.id ? { ...nw, trang_thai: newStatus } : nw));
      await contentService.updateTinTuc(item.id, { ...item, trang_thai: newStatus });
      setToastMessage({ type: 'success', message: `Đã ${newStatus === 1 ? 'xuất bản bài viết' : 'chuyển bài viết về bản nháp'}!` });
      loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi cập nhật trạng thái bài viết' });
      loadAllDataFromBackend(false);
    }
  };

  const handleDeleteTinTuc = (id: number, title?: string) => {
    openDeleteConfirm(
      'Xóa Bài Viết Tin Tức',
      'Bạn có chắc chắn muốn xóa bài viết này không? Bài viết sẽ bị xóa vĩnh viễn khỏi website.',
      title || `#${id}`,
      async () => {
        // Optimistic UI
        setNewsList((prev) => prev.filter((item) => item.id !== id));
        try {
          await contentService.deleteTinTuc(id);
          setToastMessage({ type: 'success', message: '🗑️ Đã xóa bài viết tin tức thành công!' });
          loadAllDataFromBackend(false);
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi xóa tin tức' });
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 13. Quản lý Thông Tin Về Chúng Tôi (About_Us)
  const handleSaveAboutUs = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAboutUs(true);
    try {
      // Tự động bóc tách link src chuẩn nếu dán cả thẻ <iframe ...>
      let cleanMap = aboutUsData.link_map ? aboutUsData.link_map.trim() : '';
      const iframeMatch = cleanMap.match(/src=["']([^"']+)["']/i);
      if (iframeMatch && iframeMatch[1]) {
        cleanMap = iframeMatch[1];
      }

      const payload = {
        ...aboutUsData,
        link_map: cleanMap
      };

      const res = await contentService.updateAboutUs(payload);
      if (res?.success) {
        setToastMessage({ type: 'success', message: '💾 Đã lưu thông tin About Us thành công!' });
        // Tải lại dữ liệu mới nhất
        const fresh = await contentService.getAboutUs();
        if (fresh?.success && fresh.data) {
          setAboutUsData(fresh.data);
        }
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Lỗi khi lưu thông tin About Us' });
      }
    } catch (err: any) {
      console.error('Lỗi cập nhật About Us:', err);
      setToastMessage({ type: 'error', message: err.message || 'Không thể kết nối máy chủ để lưu About Us' });
    } finally {
      setIsSavingAboutUs(false);
    }
  };

  // Helper chuyển đổi giờ "HH:MM" thành số phút trong ngày
  const timeToMinutes = (t?: string): number => {
    if (!t) return 0;
    const clean = String(t).substring(0, 5);
    const [h, m] = clean.split(':').map(Number);
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
  };

  // Helper kiểm tra trạng thái khung giờ trong Modal Đặt Sân & Thanh Toán
  const getBookingModalSlotStatus = (
    timeStr: string,
    isEndTime: boolean = false,
    targetSanId?: number,
    targetDateStr?: string
  ) => {
    const selectedSanIds: number[] = targetSanId
      ? [Number(targetSanId)]
      : (Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
          ? bookingModal.data.danh_sach_ma_san.map(Number)
          : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)]);

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const selectedDateStr = targetDateStr
      ? String(targetDateStr).substring(0, 10)
      : (bookingModal.data.ngay_da
          ? String(bookingModal.data.ngay_da).substring(0, 10)
          : (selectedDate ? String(selectedDate).substring(0, 10) : todayStr));

    let curStartTime = (bookingModal.data.gio_bat_dau || '17:00').substring(0, 5);
    if (targetSanId && Array.isArray(bookingModal.data.chi_tiet_san)) {
      const match = bookingModal.data.chi_tiet_san.find((d: any) => Number(d.ma_san) === Number(targetSanId));
      if (match?.gio_bat_dau) curStartTime = match.gio_bat_dau.substring(0, 5);
    }
    const curStartMin = timeToMinutes(curStartTime);
    const tMin = timeToMinutes(timeStr);

    // 1. Kiểm tra xem thời gian này đã qua trong quá khứ chưa
    const isPastDate = selectedDateStr < todayStr;
    const isTodayPastTime = (selectedDateStr === todayStr && tMin < currentMinutes);
    const isPast = isPastDate || isTodayPastTime;

    // Giờ kết thúc nhỏ hơn hoặc bằng giờ bắt đầu
    if (isEndTime && tMin <= curStartMin) {
      return {
        disabled: true,
        isHidden: true, // Ẩn đi vì <= giờ bắt đầu
        isPast: false,
        label: `${timeStr} (<= giờ bắt đầu)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // 2. Kiểm tra trong danh sách đơn đã đặt trong CSDL (bookingList) cho TẤT CẢ các sân đang chọn
    const currentBookingId = bookingModal.mode === 'EDIT' ? Number(bookingModal.data.id) : null;

    let bookedCustomerName = '';
    const isBooked = bookingList.some((b) => {
      if (currentBookingId && Number(b.id) === currentBookingId) return false;
      if (!selectedSanIds.includes(Number(b.ma_san))) return false;
      const bDate = b.ngay_da ? String(b.ngay_da).substring(0, 10) : '';
      if (bDate !== selectedDateStr) return false;
      if (['DA_HUY', 'Da Huy', 'Đã hủy', 'DA_HUY_DON'].includes(b.trang_thai)) return false;

      const bStartMin = timeToMinutes(b.gio_bat_dau);
      const bEndMin = timeToMinutes(b.gio_ket_thuc);

      const courtName = courtList.find((c) => c.id === Number(b.ma_san))?.ten_san || `Sân #${b.ma_san}`;

      if (!isEndTime) {
        // Giờ bắt đầu trùng với khoảng thời gian đã đặt [bStart, bEnd)
        const inRange = tMin >= bStartMin && tMin < bEndMin;
        if (inRange) bookedCustomerName = `${b.ten_khach_hang || 'Khách đặt'} (${courtName})`;
        return inRange;
      } else {
        // Giờ kết thúc nằm trong khoảng (bStart, bEnd] HOẶC khoảng [curStart, tMin] bao trùm qua đơn đặt của người khác
        const inSlot = tMin > bStartMin && tMin <= bEndMin;
        const overlaps = curStartMin < bStartMin && tMin > bStartMin;
        if (inSlot || overlaps) bookedCustomerName = `${b.ten_khach_hang || 'Khách đặt'} (${courtName})`;
        return inSlot || overlaps;
      }
    });

    // 3. Kiểm tra xem có người đang giữ chỗ realtime không (lockedSlots)
    const isHolding = selectedSanIds.some((sId) => lockedSlots.includes(`${selectedDateStr}_${sId}_${timeStr}`));

    const isOccupied = isBooked || isHolding;

    // Kiểm tra xem đây có phải là giờ cũ của chính đơn đặt này đang được sửa không
    const savedTime = isEndTime
      ? (bookingModal.data.gio_ket_thuc || '').substring(0, 5)
      : (bookingModal.data.gio_bat_dau || '').substring(0, 5);
    const isCurrentBookingSavedSlot = (bookingModal.mode === 'EDIT' && savedTime === timeStr);

    // Thời gian nào qua rồi thì ẩn đi (trừ khi đang sửa chính đơn đó với giờ cũ)
    if (isPast && !isCurrentBookingSavedSlot) {
      return {
        disabled: true,
        isHidden: true, // Ẩn đi
        isPast: true,
        label: `${timeStr} (Đã qua giờ)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Thời gian nào đang có người chọn/đặt thì hiện màu cam
    if (isOccupied) {
      return {
        disabled: true,
        isHidden: false,
        isPast: false,
        label: isHolding
          ? `${timeStr} (🟠 Đang có người chọn)`
          : `${timeStr} (🟠 Đã có người đặt${bookedCustomerName ? ` - ${bookedCustomerName}` : ''})`,
        isBooked: isBooked,
        isHolding: isHolding,
        isOccupied: true
      };
    }

    return {
      disabled: false,
      isHidden: false,
      isPast: false,
      label: `${timeStr} (🟢 Trống)`,
      isBooked: false,
      isHolding: false,
      isOccupied: false
    };
  };

  // Helper tính tiền sân tự động = đơn giá phút * (giờ kết thúc - giờ bắt đầu)
  const calculateBookingPitchPrice = (maSan: number, start: string, end: string): number => {
    if (!start || !end) return 0;
    const court = courtList.find((c) => c.id === Number(maSan));
    const donGiaPhut = Number(court?.don_gia_phut || 0);
    if (!donGiaPhut) return 0;

    const [sh, sm] = (start || '').substring(0, 5).split(':').map(Number);
    const [eh, em] = (end || '').substring(0, 5).split(':').map(Number);

    if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;

    const startMinutes = sh * 60 + sm;
    const endMinutes = eh * 60 + em;
    const diffMinutes = endMinutes - startMinutes;

    if (diffMinutes <= 0) return 0;
    return Math.round(diffMinutes * donGiaPhut);
  };

  // Helper tính số tiền giảm giá của voucher
  const calculateVoucherDiscount = (voucherCode: string, subtotal: number): number => {
    if (!voucherCode || !voucherCode.trim()) return 0;
    const v = voucherList.find(
      (x) => x.ma_code.toUpperCase() === voucherCode.trim().toUpperCase()
    );
    if (!v) return 0;
    if (v.don_toi_thieu && subtotal < Number(v.don_toi_thieu)) return 0;
    let discount = 0;
    if (v.loai_giam === 'PHAN_TRAM') {
      discount = Math.round((subtotal * Number(v.gia_tri_giam)) / 100);
      if (v.giam_toi_da && discount > Number(v.giam_toi_da)) {
        discount = Number(v.giam_toi_da);
      }
    } else {
      discount = Number(v.gia_tri_giam || 0);
    }
    return Math.min(discount, subtotal);
  };

  // Helper cập nhật tổng tiền & tiền giảm giá trong bookingModal
  const updateBookingModalTotals = (prevData: any, newTienSan?: number, newDichVuList?: any[], newVoucherCode?: string) => {
    const ts = newTienSan !== undefined ? Number(newTienSan || 0) : Number(prevData.tien_san || 0);
    const dvList = newDichVuList !== undefined ? newDichVuList : (prevData.dich_vu_list || []);
    const totalDv = dvList.reduce((sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0), 0);
    const vCode = newVoucherCode !== undefined ? newVoucherCode : (prevData.ma_voucher || '');
    const subtotal = ts + totalDv;
    const discount = calculateVoucherDiscount(vCode, subtotal);
    const finalTongTien = Math.max(0, subtotal - discount);

    let nextSoTien = prevData.so_tien;
    if (prevData.trang_thai === 'DA_THANH_TOAN') {
      nextSoTien = finalTongTien;
    } else if (prevData.trang_thai === 'DA_COC') {
      nextSoTien = Math.round(finalTongTien * 0.3);
    }

    return {
      ...prevData,
      tien_san: ts,
      dich_vu_list: dvList,
      ma_voucher: vCode,
      tien_giam_gia: discount,
      tong_tien: finalTongTien,
      so_tien: nextSoTien,
    };
  };

  // Helper tính lại tiền và đồng bộ danh sách sân đã chọn trong bookingModal
  const recalculateBookingWithCourts = (newCourtIds: number[], overrideData?: any, updatedChiTiet?: any[]) => {
    const curData = overrideData ? { ...bookingModal.data, ...overrideData } : bookingModal.data;
    const ids = newCourtIds.length > 0 ? newCourtIds : [courtList[0]?.id || 1];
    const curStart = (curData.gio_bat_dau || '17:00').substring(0, 5);
    const curEnd = (curData.gio_ket_thuc || '18:30').substring(0, 5);
    const curDate = curData.ngay_da ? String(curData.ngay_da).substring(0, 10) : (selectedDate ? String(selectedDate).substring(0, 10) : new Date().toISOString().substring(0, 10));
    const modeGio = curData.che_do_gio || 'CHUNG';

    // Xây dựng hoặc duy trì chi_tiet_san cho từng sân
    const prevDetails: any[] = updatedChiTiet || curData.chi_tiet_san || [];
    const nextDetails = ids.map((cId: number) => {
      const existing = prevDetails.find((d: any) => Number(d.ma_san) === Number(cId));
      const sStart = (modeGio === 'RIENG' && existing?.gio_bat_dau) ? existing.gio_bat_dau.substring(0, 5) : curStart;
      const sEnd = (modeGio === 'RIENG' && existing?.gio_ket_thuc) ? existing.gio_ket_thuc.substring(0, 5) : curEnd;
      const sDate = (modeGio === 'RIENG' && existing?.ngay_da) ? String(existing.ngay_da).substring(0, 10) : curDate;
      const sPrice = calculateBookingPitchPrice(cId, sStart, sEnd);
      return {
        ma_san: cId,
        ngay_da: sDate,
        gio_bat_dau: sStart,
        gio_ket_thuc: sEnd,
        tien_san: sPrice
      };
    });

    const autoPrice = nextDetails.reduce((sum, item) => sum + (item.tien_san || 0), 0);
    const totalDv = (curData.dich_vu_list || []).reduce(
      (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
      0
    );
    const primaryCourt = courtList.find((c) => c.id === ids[0]);
    const finalPrice = autoPrice > 0 ? autoPrice : (curData.tien_san || 0);
    const discount = calculateVoucherDiscount(curData.ma_voucher, finalPrice + totalDv);
    const finalTongTien = Math.max(0, finalPrice + totalDv - discount);

    let nextSoTien = curData.so_tien;
    if (curData.trang_thai === 'DA_THANH_TOAN') {
      nextSoTien = finalTongTien;
    } else if (curData.trang_thai === 'DA_COC') {
      nextSoTien = Math.round(finalTongTien * 0.3);
    }

    setBookingModal((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        ...curData,
        ma_san: ids[0],
        danh_sach_ma_san: ids,
        chi_tiet_san: nextDetails,
        ten_san: primaryCourt?.ten_san,
        tien_san: finalPrice,
        tien_giam_gia: discount,
        tong_tien: finalTongTien,
        so_tien: nextSoTien
      }
    }));
  };

  const handleUpdateCourtTime = (courtId: number, field: 'ngay_da' | 'gio_bat_dau' | 'gio_ket_thuc', value: string) => {
    const curData = bookingModal.data;
    const ids = Array.isArray(curData.danh_sach_ma_san) && curData.danh_sach_ma_san.length > 0
      ? curData.danh_sach_ma_san.map(Number)
      : [Number(curData.ma_san || 1)];
    const curDetails: any[] = curData.chi_tiet_san || [];
    
    const updatedDetails = ids.map((cId: number) => {
      const existing = curDetails.find((d: any) => Number(d.ma_san) === Number(cId)) || {
        ma_san: cId,
        ngay_da: curData.ngay_da,
        gio_bat_dau: curData.gio_bat_dau || '17:00',
        gio_ket_thuc: curData.gio_ket_thuc || '18:30'
      };
      if (cId === courtId) {
        const nextStart = field === 'gio_bat_dau' ? value : existing.gio_bat_dau;
        const nextEnd = field === 'gio_ket_thuc' ? value : existing.gio_ket_thuc;
        const nextDate = field === 'ngay_da' ? value : existing.ngay_da;
        const nextPrice = calculateBookingPitchPrice(cId, nextStart, nextEnd);
        return {
          ...existing,
          [field]: value,
          tien_san: nextPrice
        };
      }
      return existing;
    });

    recalculateBookingWithCourts(ids, { che_do_gio: 'RIENG' }, updatedDetails);
  };

  const handleCopyFirstCourtTimeToAll = () => {
    const curData = bookingModal.data;
    const ids = Array.isArray(curData.danh_sach_ma_san) && curData.danh_sach_ma_san.length > 0
      ? curData.danh_sach_ma_san.map(Number)
      : [Number(curData.ma_san || 1)];
    const curDetails: any[] = curData.chi_tiet_san || [];
    const firstDetail = curDetails[0] || {
      ngay_da: curData.ngay_da,
      gio_bat_dau: curData.gio_bat_dau || '17:00',
      gio_ket_thuc: curData.gio_ket_thuc || '18:30'
    };

    recalculateBookingWithCourts(ids, {
      gio_bat_dau: firstDetail.gio_bat_dau,
      gio_ket_thuc: firstDetail.gio_ket_thuc,
      ngay_da: firstDetail.ngay_da
    });
  };

  const handleAddOrToggleCourt = (courtId: number) => {
    const current = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
      ? [...bookingModal.data.danh_sach_ma_san]
      : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)];

    let next: number[];
    if (current.includes(courtId)) {
      if (current.length > 1) {
        next = current.filter((id) => id !== courtId);
      } else {
        next = current;
      }
    } else {
      next = [...current, courtId];
    }
    recalculateBookingWithCourts(next);
  };

  const handleRemoveCourt = (courtId: number) => {
    const current = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
      ? [...bookingModal.data.danh_sach_ma_san]
      : [Number(bookingModal.data.ma_san || 1)];
    if (current.length <= 1) return;
    const next = current.filter((id) => id !== courtId);
    recalculateBookingWithCourts(next);
  };

  // 9. Thêm/Sửa Đơn Đặt Sân & Thanh Toán (Don_Dat_San & Thanh_Toan)
  const handleSaveDonDatThanhToan = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_san, danh_sach_ma_san, ma_nguoi_dung, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, dich_vu_list, ma_voucher, tien_giam_gia } = bookingModal.data;

    const selectedSanIds = Array.isArray(danh_sach_ma_san) && danh_sach_ma_san.length > 0
      ? danh_sach_ma_san.map(Number)
      : [Number(ma_san || courtList[0]?.id || 1)];

    const cleanNgayDa = ngay_da ? String(ngay_da).substring(0, 10) : new Date().toISOString().substring(0, 10);
    const cleanGioBatDau = (gio_bat_dau && gio_bat_dau.length === 5) ? `${gio_bat_dau}:00` : (gio_bat_dau || '17:00:00');
    const cleanGioKetThuc = (gio_ket_thuc && gio_ket_thuc.length === 5) ? `${gio_ket_thuc}:00` : (gio_ket_thuc || '18:30:00');

    const totalTienSan = Number(tien_san || 0);
    const totalTongTien = Number(tong_tien || totalTienSan || 0);
    const statusVal = trang_thai || 'CHO_THANH_TOAN';

    let finalLoaiTT = loai_thanh_toan;
    let finalSoTien = (so_tien !== undefined && so_tien !== null) ? Number(so_tien) : undefined;
    let finalTrangThaiGd = 'DANG_CHO';

    if (statusVal === 'DA_THANH_TOAN') {
      finalLoaiTT = 'TRA_HET';
      if (finalSoTien === undefined) finalSoTien = totalTongTien;
      finalTrangThaiGd = 'THANH_CONG';
    } else if (statusVal === 'DA_COC') {
      finalLoaiTT = 'DAT_COC';
      if (finalSoTien === undefined || finalSoTien === 0) {
        finalSoTien = Math.round(totalTongTien * 0.3);
      }
      finalTrangThaiGd = 'THANH_CONG';
    } else {
      finalLoaiTT = null as any;
      finalSoTien = 0;
      finalTrangThaiGd = (trang_thai_gd && trang_thai_gd !== 'CHO_XU_LY') ? trang_thai_gd : 'DANG_CHO';
    }

    try {
      if (bookingModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_san: selectedSanIds[0],
            danh_sach_ma_san: selectedSanIds,
            chi_tiet_san: bookingModal.data.chi_tiet_san || [],
            ma_nguoi_dung: Number(ma_nguoi_dung || 1),
            ngay_da: cleanNgayDa,
            gio_bat_dau: cleanGioBatDau,
            gio_ket_thuc: cleanGioKetThuc,
            tien_san: totalTienSan,
            tong_tien: totalTongTien,
            ghi_chu: ghi_chu || null,
            trang_thai: statusVal,
            phuong_thuc: phuong_thuc || 'TIEN_MAT',
            loai_thanh_toan: finalLoaiTT,
            so_tien: finalSoTien,
            trang_thai_gd: finalTrangThaiGd,
            dich_vu_list: dich_vu_list || [],
            ma_voucher: ma_voucher || null,
            tien_giam_gia: Number(tien_giam_gia || 0)
          })
        });
        const data = await res.json();
        if (data.success) {
          const msg = selectedSanIds.length > 1
            ? `✅ Đã tạo thành công ${selectedSanIds.length} đơn đặt sân & lưu CSDL SQL Server!`
            : '✅ Đã tạo đơn đặt sân & lưu CSDL SQL Server thành công!';
          setToastMessage({ type: 'success', message: msg });
          loadAllDataFromBackend();
          setBookingModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi thêm đơn đặt sân vào CSDL!' });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ma_san: selectedSanIds[0],
            danh_sach_ma_san: selectedSanIds,
            chi_tiet_san: bookingModal.data.chi_tiet_san || [],
            ma_nguoi_dung: ma_nguoi_dung ? Number(ma_nguoi_dung) : undefined,
            ngay_da: cleanNgayDa,
            gio_bat_dau: cleanGioBatDau,
            gio_ket_thuc: cleanGioKetThuc,
            tien_san: totalTienSan,
            tong_tien: totalTongTien,
            ghi_chu: ghi_chu || null,
            trang_thai: statusVal,
            phuong_thuc: phuong_thuc || 'TIEN_MAT',
            loai_thanh_toan: finalLoaiTT,
            so_tien: finalSoTien,
            trang_thai_gd: finalTrangThaiGd,
            dich_vu_list: dich_vu_list || [],
            ma_voucher: ma_voucher || null,
            tien_giam_gia: Number(tien_giam_gia || 0)
          })
        });
        const data = await res.json();
        if (data.success) {
          const msg = selectedSanIds.length > 1
            ? `✅ Đã cập nhật đơn #${id} và tạo thêm các sân bổ sung thành công!`
            : '✅ Đã cập nhật đơn đặt sân trong CSDL SQL Server!';
          setToastMessage({ type: 'success', message: msg });
          loadAllDataFromBackend();
          setBookingModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật đơn đặt sân trong CSDL!' });
          return;
        }
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
    }
  };

  const handleDeleteDonDatThanhToan = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Đơn Đặt Sân & Thanh Toán',
      'Bạn có chắc chắn muốn xóa đơn đặt sân này cùng toàn bộ giao dịch thanh toán liên quan?',
      `📋 Đơn đặt sân: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        // CÁCH 1: Optimistic UI - Gỡ đơn ra khỏi bảng ngay lập tức (0.05 giây)
        setBookingList((prev) => prev.filter(b => b.id !== id));
        setPaymentList((prev) => prev.filter(p => p.ma_don_dat !== id));
        setToastMessage({ type: 'success', message: `🗑️ Đã xóa đơn đặt sân #${id}!` });

        try {
          const res = await fetch(`${API_BASE}/dat-san/don-dat-thanh-toan/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            // Tải ngầm đồng bộ song song không làm đơ/chặn màn hình
            loadAllDataFromBackend(false);
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa đơn đặt sân' });
            loadAllDataFromBackend(false);
          }
        } catch (err) {
          console.error('Lỗi khi xóa đơn đặt sân:', err);
          loadAllDataFromBackend(false);
        }
      }
    );
  };

  // 10. Thêm/Sửa Hoàn Tiền (Lich_Su_Hoan_Tien)
  const handleSaveRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy } = refundModal.data;

    try {
      if (refundModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ ma_don_dat, so_tien_hoan, ty_le_hoan, ly_do_huy })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: '✅ Đã tạo phiếu hoàn tiền cọc!' });
          loadAllDataFromBackend();
          setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ so_tien_hoan, ty_le_hoan, ly_do_huy })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: '✅ Đã cập nhật phiếu hoàn tiền!' });
          loadAllDataFromBackend();
          setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (refundModal.mode === 'ADD') {
      const newRef: LichSuHoanTien = {
        id: Math.max(...refundList.map(r => r.id), 0) + 1,
        ma_don_dat: Number(ma_don_dat || 101),
        ten_khach_hang: 'Khách Hủy Sân',
        so_tien_hoan: Number(so_tien_hoan || 100000),
        ty_le_hoan: Number(ty_le_hoan || 100),
        ly_do_huy: ly_do_huy || 'Hủy theo yêu cầu khách',
        ngay_hoan: new Date().toISOString().replace('T', ' ').substring(0, 16)
      };
      setRefundList([newRef, ...refundList]);
      setToastMessage({ type: 'success', message: '✅ Đã tạo phiếu hoàn tiền cọc!' });
    } else {
      setRefundList(refundList.map(r => r.id === id ? { ...r, so_tien_hoan: Number(so_tien_hoan), ty_le_hoan: Number(ty_le_hoan), ly_do_huy: ly_do_huy || r.ly_do_huy } : r));
      setToastMessage({ type: 'success', message: '✅ Đã cập nhật phiếu hoàn tiền!' });
    }
    setRefundModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleConfirmRefundPaid = (refundItem: LichSuHoanTien) => {
    handleOpenConfirmPaidModal(refundItem);
  };

  const handleOpenConfirmPaidModal = (refundItem: LichSuHoanTien) => {
    setConfirmRefundModal({
      isOpen: true,
      data: refundItem,
      ghiChuAdmin: 'Chuyển khoản VietQR thành công qua Ngân hàng',
      isSubmitting: false
    });
  };

  const handleExecuteConfirmPaid = async () => {
    if (!confirmRefundModal.data) return;
    try {
      setConfirmRefundModal(prev => ({ ...prev, isSubmitting: true }));
      const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${confirmRefundModal.data.id}/xac-nhan`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ghi_chu_admin: confirmRefundModal.ghiChuAdmin.trim() || 'Quản trị viên đã chuyển khoản hoàn tất'
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: `✅ Đã xác nhận hoàn tiền #${confirmRefundModal.data.id} thành công! Hệ thống đã gửi email biên lai cho khách.`
        });
        setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false });
        setAdminRefundQRModal(null);
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xác nhận hoàn tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi xác nhận hoàn tiền' });
    } finally {
      setConfirmRefundModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  const handleOpenRevertModal = (refundItem: LichSuHoanTien) => {
    setRevertRefundModal({
      isOpen: true,
      data: refundItem,
      lyDoHoanTac: 'Quản trị viên chưa thực chuyển hoặc hoàn tác để kiểm tra lại',
      isSubmitting: false
    });
  };

  const handleExecuteRevertRefund = async () => {
    if (!revertRefundModal.data) return;
    try {
      setRevertRefundModal(prev => ({ ...prev, isSubmitting: true }));
      const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${revertRefundModal.data.id}/hoan-tac`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ly_do_hoan_tac: revertRefundModal.lyDoHoanTac.trim() || 'Quản trị viên hoàn tác về Chờ hoàn tiền'
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: `🔄 Đã hoàn tác phiếu #${revertRefundModal.data.id} về trạng thái "Chờ chuyển tiền"! Bạn có thể mở VietQR để chuyển lại.`
        });
        setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi hoàn tác phiếu hoàn tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi hoàn tác phiếu' });
    } finally {
      setRevertRefundModal(prev => ({ ...prev, isSubmitting: false }));
    }
  };

  const handleDeleteRefund = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Phiếu Hoàn Tiền',
      'Bạn có chắc chắn muốn xóa bản ghi lịch sử hoàn tiền này?',
      `💸 Phiếu hoàn tiền: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/thanh-toan/hoan-tien/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu hoàn tiền!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setRefundList((prev) => prev.filter(r => r.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa phiếu hoàn tiền!' });
      }
    );
  };

  // 10.1. Thêm/Sửa Lịch Sử Đổi Sân & Dời Giờ (Lich_Su_Doi_San)
  const handleSaveExchangeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = exchangeModal.data;
    try {
      if (exchangeModal.mode === 'ADD') {
        const payload = {
          ma_don_dat: Number(d.ma_don_dat),
          ma_san_cu: Number(d.ma_san_cu),
          ma_san_moi: Number(d.ma_san_moi),
          ngay_da_cu: d.ngay_da_cu,
          gio_bat_dau_cu: d.gio_bat_dau_cu,
          gio_ket_thuc_cu: d.gio_ket_thuc_cu,
          ngay_da_moi: d.ngay_da_moi,
          gio_bat_dau_moi: d.gio_bat_dau_moi,
          gio_ket_thuc_moi: d.gio_ket_thuc_moi,
          tien_san_cu: Number(d.tien_san_cu || 0),
          tien_san_moi: Number(d.tien_san_moi || 0),
          tien_chenh_lech: Number(d.tien_chenh_lech || 0),
          hinh_thuc_xu_ly: d.hinh_thuc_xu_ly || 'NHAN_TAI_QUAY',
          so_tai_khoan_nhan: d.so_tai_khoan_nhan || null,
          ten_chu_tai_khoan: d.ten_chu_tai_khoan || null,
          ngan_hang_nhan: d.ngan_hang_nhan || null,
          ly_do_doi: d.ly_do_doi || 'Khách yêu cầu đổi sân',
          nguoi_thuc_hien: currentAdminUser?.ho_ten || 'Quản Trị Viên'
        };
        const res = await fetch(`${API_BASE}/dat-san/doi-san/admin`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        const resJson = await res.json();
        if (resJson.success) {
          setToastMessage({ type: 'success', message: '✅ Đã thêm đơn đổi sân & cập nhật lịch thành công!' });
          loadAllDataFromBackend();
          setExchangeModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: resJson.message || 'Lỗi khi tạo đơn đổi sân' });
        }
      } else {
        const payload = {
          hinh_thuc_xu_ly: d.hinh_thuc_xu_ly,
          so_tai_khoan_nhan: d.so_tai_khoan_nhan,
          ten_chu_tai_khoan: d.ten_chu_tai_khoan,
          ngan_hang_nhan: d.ngan_hang_nhan,
          ly_do_doi: d.ly_do_doi,
          ghi_chu: d.ghi_chu
        };
        const res = await fetch(`${API_BASE}/dat-san/doi-san/admin/${d.id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        const resJson = await res.json();
        if (resJson.success) {
          setToastMessage({ type: 'success', message: '✅ Đã cập nhật đơn đổi sân thành công!' });
          loadAllDataFromBackend();
          setExchangeModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        } else {
          setToastMessage({ type: 'error', message: resJson.message || 'Lỗi khi cập nhật đơn đổi sân' });
        }
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối khi lưu đơn đổi sân' });
    }
  };

  const handleDeleteExchangeOrder = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Đơn Đổi Sân',
      'Bạn có chắc chắn muốn xóa bản ghi lịch sử đổi sân này?',
      `🔄 Đổi sân: #${id} ${info ? `(${info})` : ''}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/doi-san/admin/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa bản ghi đổi sân!' });
            loadAllDataFromBackend();
            return;
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: 'Lỗi kết nối khi xóa' });
        }
      }
    );
  };

  // 11. Thêm/Sửa Khung Giờ (Khung_Gio - Chỉ Admin hệ thống)
  const handleSaveKhungGio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (portalMode !== 'ADMIN') {
      setToastMessage({ type: 'error', message: 'Chủ sân quản lý giờ mở/đóng cửa tại mục Thông Tin Cơ Sở Sân!' });
      return;
    }
    const { id, gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai } = khungGioModal.data;

    try {
      if (khungGioModal.mode === 'ADD') {
        const res = await fetch(`${API_BASE}/dat-san/khung-gio`, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏰ Đã thêm khung giờ [${nhan_hien_thi}]!` });
          loadAllDataFromBackend();
          setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      } else {
        const res = await fetch(`${API_BASE}/dat-san/khung-gio/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ gio_bat_dau, gio_ket_thuc, nhan_hien_thi, thu_tu, trang_thai })
        });
        const data = await res.json();
        if (data.success) {
          setToastMessage({ type: 'success', message: `⏰ Đã cập nhật khung giờ [${nhan_hien_thi}]!` });
          loadAllDataFromBackend();
          setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
          return;
        }
      }
    } catch (err) { }

    if (khungGioModal.mode === 'ADD') {
      const newId = Math.max(...khungGioList.map(k => k.id), 0) + 1;
      const newKG: KhungGio = {
        id: newId,
        gio_bat_dau: gio_bat_dau || '19:30',
        gio_ket_thuc: gio_ket_thuc || '20:00',
        nhan_hien_thi: nhan_hien_thi || '19h30',
        thu_tu: Number(thu_tu || 28),
        trang_thai: trang_thai !== false
      };
      setKhungGioList([...khungGioList, newKG]);
      setToastMessage({ type: 'success', message: `⏰ Đã thêm khung giờ [${nhan_hien_thi}]!` });
    } else {
      setKhungGioList(khungGioList.map(k => k.id === id ? {
        ...k,
        gio_bat_dau: gio_bat_dau || k.gio_bat_dau,
        gio_ket_thuc: gio_ket_thuc || k.gio_ket_thuc,
        nhan_hien_thi: nhan_hien_thi || k.nhan_hien_thi,
        thu_tu: Number(thu_tu ?? k.thu_tu),
        trang_thai: trang_thai !== false
      } : k));
      setToastMessage({ type: 'success', message: `⏰ Đã cập nhật khung giờ [${nhan_hien_thi}]!` });
    }
    setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} });
  };

  const handleDeleteKhungGio = (id: number, slotName?: string) => {
    if (portalMode !== 'ADMIN') return;
    openDeleteConfirm(
      'Xóa Khung Giờ',
      'Bạn có chắc chắn muốn xóa khung giờ này khỏi hệ thống CSDL?',
      `⏰ Khung giờ: ${slotName || `ID #${id}`}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/khung-gio/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa khung giờ!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) { }

        setKhungGioList((prev) => prev.filter(k => k.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa khung giờ!' });
      }
    );
  };

  // Nạp lại danh sách 27 khung giờ mặc định
  const handleResetKhungGio = () => {
    if (portalMode !== 'ADMIN') return;
    openDeleteConfirm(
      'Khôi Phục Khung Giờ Mặc Định',
      'Hệ thống sẽ nạp lại toàn bộ 27 mốc thời gian chuẩn từ 6h00 đến 19h30.',
      '🔄 27 Khung giờ từ 06:00 đến 19:30',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/khung-gio/reset`, {
            method: 'POST',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🔄 Đã khôi phục 27 khung giờ mặc định!' });
            loadAllDataFromBackend();
            return;
          }
        } catch (err) {
          setToastMessage({ type: 'error', message: 'Không thể kết nối máy chủ để đặt lại khung giờ!' });
        }
      }
    );
  };

  // 11. Bán Thêm Dịch Vụ POS (Chi_Tiet_Dich_Vu)
  const handleConfirmAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!miniPosModal.booking) return;

    const orderId = miniPosModal.booking.id;
    const dv = serviceList.find((s) => s.id === Number(miniPosModal.maDichVuChon));
    if (!dv) return;

    try {
      const res = await fetch(`${API_BASE}/dich-vu/them-vao-don`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_don_dat: orderId,
          dich_vu_list: [{ ma_dich_vu: dv.id, so_luong: miniPosModal.soLuong }]
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `🥤 Đã thêm ${miniPosModal.soLuong} [${dv.ten_dich_vu}] vào đơn #${orderId}!` });
        loadAllDataFromBackend();
        setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });
        return;
      }
    } catch (err) { }

    const itemThanhTien = miniPosModal.soLuong * dv.don_gia;
    const newDetail: ChiTietDichVu = {
      id: Math.max(...serviceDetailList.map((d) => d.id), 0) + 1,
      ma_don_dat: orderId,
      ten_khach_hang: miniPosModal.booking.ten_khach_hang,
      ten_san: miniPosModal.booking.ten_san,
      ma_dich_vu: dv.id,
      ten_dich_vu: dv.ten_dich_vu,
      don_vi_tinh: dv.don_vi_tinh,
      so_luong: miniPosModal.soLuong,
      gia_luc_ban: dv.don_gia,
      thanh_tien: itemThanhTien,
      ngay_tao: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setServiceDetailList([newDetail, ...serviceDetailList]);
    setBookingList(
      bookingList.map((b) => {
        if (b.id === orderId) {
          const curServices = [...(b.dich_vu_da_dung || [])];
          const existIdx = curServices.findIndex((s) => s.ma_dich_vu === dv.id);
          if (existIdx >= 0) {
            curServices[existIdx].so_luong += miniPosModal.soLuong;
          } else {
            curServices.push({ ma_dich_vu: dv.id, ten_dich_vu: dv.ten_dich_vu, so_luong: miniPosModal.soLuong, gia_luc_ban: dv.don_gia });
          }
          return { ...b, tong_tien: b.tong_tien + itemThanhTien, dich_vu_da_dung: curServices };
        }
        return b;
      })
    );
    setServiceList(serviceList.map((s) => (s.id === dv.id ? { ...s, ton_kho: Math.max(0, s.ton_kho - miniPosModal.soLuong) } : s)));
    setToastMessage({ type: 'success', message: `🥤 Đã thêm ${miniPosModal.soLuong} [${dv.ten_dich_vu}] vào đơn #${orderId}!` });
    setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 });
  };

  const handleDeleteServiceDetail = (id: number, info?: string) => {
    openDeleteConfirm(
      'Xóa Chi Tiết Dịch Vụ',
      'Bạn có chắc chắn muốn xóa chi tiết dịch vụ này khỏi hóa đơn?',
      `🥤 Chi tiết dịch vụ #${id} ${info ? `(${info})` : ''}`,
      () => {
        setServiceDetailList((prev) => prev.filter(d => d.id !== id));
        setToastMessage({ type: 'success', message: '🗑️ Đã xóa chi tiết dịch vụ!' });
      }
    );
  };

  // 12. Trả Sân & Xuất Hóa Đơn (Thanh_Toan)
  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutModal.booking) return;

    const b = checkoutModal.booking;
    const conLai = Math.max(0, (b.tong_tien || 0) - (b.tien_coc_da_tra || 0) - (checkoutModal.discount || 0));

    try {
      const res = await fetch(`${API_BASE}/thanh-toan`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_don_dat: b.id,
          phuong_thuc: checkoutModal.paymentMethod,
          loai_thanh_toan: 'TRA_HET',
          so_tien: conLai > 0 ? conLai : 1000,
          ma_giao_dich: `GD_PAY_${Date.now()}`
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `🧾 Trả sân & xuất hóa đơn hoàn tất cho đơn #${b.id}!` });
        loadAllDataFromBackend();
        setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
        return;
      }
    } catch (err) { }

    const newPay: ThanhToan = {
      id: Math.max(...paymentList.map((p) => p.id), 0) + 1,
      ma_don_dat: b.id,
      ten_khach_hang: b.ten_khach_hang,
      so_dien_thoai: b.so_dien_thoai,
      ten_san: b.ten_san,
      ngay_da: b.ngay_da,
      so_tien: conLai,
      phuong_thuc: checkoutModal.paymentMethod,
      loai_thanh_toan: 'TRA_HET',
      ma_giao_dich: `PAY_${Date.now()}`,
      ngay_thanh_toan: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    setPaymentList([newPay, ...paymentList]);
    setBookingList(bookingList.map((item) => (item.id === b.id ? { ...item, trang_thai: 'HOAN_THANH' } : item)));
    setToastMessage({ type: 'success', message: `🧾 Trả sân & xuất hóa đơn thành công cho đơn #${b.id}!` });
    setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 });
  };

  // =====================================================================
  // CÁC HÀM XỬ LÝ LỊCH CỐ ĐỊNH (FIXED / RECURRING BOOKING HANDLERS)
  // =====================================================================

  const handleOpenAddFixedScheduleModal = () => {
    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const pad = (n: number) => String(n).padStart(2, '0');
    const tuNgay = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    const denNgay = `${nextMonth.getFullYear()}-${pad(nextMonth.getMonth() + 1)}-${pad(nextMonth.getDate())}`;

    const defaultCourtId = courtList[0]?.id || '';
    const defaultCourt = courtList[0];
    const defaultPrice = defaultCourt ? Number(defaultCourt.don_gia_phut || 5000) * 90 : 350000;
    const defaultCustomer = userList.find((u) => u.vai_tro === 'KHACH_HANG') || userList[0];

    setFixedScheduleModal({
      isOpen: true,
      data: {
        ma_nguoi_dung: defaultCustomer ? defaultCustomer.id : '',
        ma_san: defaultCourtId,
        ten_doi_bong: defaultCustomer ? defaultCustomer.ho_ten : '',
        so_dien_thoai: defaultCustomer ? defaultCustomer.so_dien_thoai || '' : '',
        cac_thu_trong_tuan: ['2', '4', '6'],
        gio_bat_dau: '18:30',
        gio_ket_thuc: '20:00',
        tu_ngay: tuNgay,
        den_ngay: denNgay,
        don_gia_moi_buoi: defaultPrice,
        tien_coc: 1000000,
        bo_qua_ngay_trung: false,
        ghi_chu: ''
      },
      checkResult: {
        checked: false,
        loading: false
      }
    });
  };

  const handleToggleWeekdayInModal = (day: string) => {
    setFixedScheduleModal((prev) => {
      const current = prev.data.cac_thu_trong_tuan || [];
      const exists = current.includes(day);
      const nextDays = exists ? current.filter((d) => d !== day) : [...current, day].sort();
      return {
        ...prev,
        data: { ...prev.data, cac_thu_trong_tuan: nextDays },
        checkResult: { checked: false, loading: false }
      };
    });
  };

  const handleCheckFixedSchedule = async () => {
    const { ma_san, cac_thu_trong_tuan, gio_bat_dau, gio_ket_thuc, tu_ngay, den_ngay, don_gia_moi_buoi } = fixedScheduleModal.data;
    if (!ma_san || cac_thu_trong_tuan.length === 0 || !gio_bat_dau || !gio_ket_thuc || !tu_ngay || !den_ngay) {
      setToastMessage({ type: 'error', message: '⚠️ Vui lòng điền đủ: Sân, thứ trong tuần, giờ đá và khoảng ngày!' });
      return;
    }

    setFixedScheduleModal((prev) => ({
      ...prev,
      checkResult: { ...prev.checkResult, loading: true, error: undefined }
    }));

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/kiem-tra`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_san: Number(ma_san),
          cac_thu_trong_tuan: cac_thu_trong_tuan.join(','),
          gio_bat_dau,
          gio_ket_thuc,
          tu_ngay,
          den_ngay,
          don_gia_moi_buoi: Number(don_gia_moi_buoi || 0)
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        const { tong_quan, chi_tiet_ngay } = data.data;
        setFixedScheduleModal((prev) => ({
          ...prev,
          checkResult: {
            checked: true,
            loading: false,
            tong_so_buoi_du_kien: tong_quan.tong_so_buoi_du_kien,
            so_buoi_hop_le: tong_quan.so_buoi_hop_le,
            so_buoi_bi_trung: tong_quan.so_buoi_bi_trung,
            tong_tien_du_kien: tong_quan.tong_tien_du_kien,
            hop_le_hoan_toan: Boolean(tong_quan.hop_le_hoan_toan),
            chi_tiet_ngay
          }
        }));
      } else {
        setFixedScheduleModal((prev) => ({
          ...prev,
          checkResult: { checked: false, loading: false, error: data.message || 'Lỗi khi kiểm tra lịch' }
        }));
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi kiểm tra lịch' });
      }
    } catch (err: any) {
      setFixedScheduleModal((prev) => ({
        ...prev,
        checkResult: { checked: false, loading: false, error: err.message || 'Lỗi kết nối máy chủ' }
      }));
      setToastMessage({ type: 'error', message: 'Lỗi kết nối máy chủ khi kiểm tra lịch' });
    }
  };

  const handleSaveFixedSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const {
      ma_nguoi_dung,
      ma_san,
      ten_doi_bong,
      so_dien_thoai,
      cac_thu_trong_tuan,
      gio_bat_dau,
      gio_ket_thuc,
      tu_ngay,
      den_ngay,
      don_gia_moi_buoi,
      tien_coc,
      bo_qua_ngay_trung,
      ghi_chu
    } = fixedScheduleModal.data;

    const customerName = (ten_doi_bong || '').trim() || userList.find((u) => u.id === Number(ma_nguoi_dung))?.ho_ten || 'Khách cố định';

    if (!ma_san || !ma_nguoi_dung || !so_dien_thoai.trim() || cac_thu_trong_tuan.length === 0 || !tu_ngay || !den_ngay) {
      setToastMessage({ type: 'error', message: '⚠️ Vui lòng chọn khách hàng và điền đầy đủ các thông tin bắt buộc!' });
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_nguoi_dung: Number(ma_nguoi_dung),
          ma_san: Number(ma_san),
          ten_doi_bong: customerName,
          so_dien_thoai: so_dien_thoai.trim(),
          cac_thu_trong_tuan: cac_thu_trong_tuan.join(','),
          gio_bat_dau,
          gio_ket_thuc,
          tu_ngay,
          den_ngay,
          don_gia_moi_buoi: Number(don_gia_moi_buoi || 0),
          tien_coc: Number(tien_coc || 0),
          bo_qua_ngay_trung: Boolean(bo_qua_ngay_trung),
          ghi_chu: ghi_chu ? ghi_chu.trim() : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã tạo hợp đồng lịch cố định thành công!' });
        setFixedScheduleModal({ isOpen: false, data: {} as any, checkResult: { checked: false, loading: false } });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: `❌ ${data.message || 'Không thể tạo hợp đồng lịch cố định'}` });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: `❌ Lỗi kết nối: ${err.message}` });
    }
  };

  const handleToggleStatusFixedSchedule = async (id: number, currentStatus: string) => {
    const nextStatus = currentStatus === 'DANG_HOAT_DONG' ? 'TAM_DUNG' : 'DANG_HOAT_DONG';
    const statusLabel = nextStatus === 'DANG_HOAT_DONG' ? 'Kích hoạt' : 'Tạm dừng';

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}/trang-thai`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: `✅ Đã chuyển trạng thái hợp đồng sang: ${statusLabel}!` });
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật trạng thái' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
    }
  };

  const handleCancelFixedSchedule = (id: number, teamName?: string) => {
    openDeleteConfirm(
      'Hủy Hợp Đồng Lịch Cố Định',
      `Bạn có chắc chắn muốn hủy hợp đồng của "${teamName || `HĐ #${id}`}"?`,
      'Hệ thống sẽ chuyển trạng thái hợp đồng sang [ĐÃ HỦY] và tự động giải phóng toàn bộ các ca thi đấu chưa diễn ra trong tương lai của đội bóng này.',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
            body: JSON.stringify({ ly_do: 'Hủy hợp đồng theo yêu cầu ban quản lý' })
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã hủy hợp đồng lịch cố định và giải phóng các ca đá tương lai!' });
            loadAllDataFromBackend();
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi hủy hợp đồng' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
        }
      }
    );
  };

  const handleViewScheduleSessions = async (schedule: any) => {
    setViewScheduleSessionsModal({
      isOpen: true,
      schedule,
      sessions: [],
      loading: true
    });

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${schedule.id}`, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (data.success && data.data) {
        setViewScheduleSessionsModal({
          isOpen: true,
          schedule: data.data.hop_dong || schedule,
          sessions: data.data.danh_sach_buoi || [],
          loading: false
        });
      } else {
        setViewScheduleSessionsModal((prev) => ({ ...prev, loading: false }));
      }
    } catch (err) {
      setViewScheduleSessionsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleOpenEditFixedSchedule = (lcd: any) => {
    let matchedUserId = lcd.ma_nguoi_dung || '';
    if (!matchedUserId && userList.length > 0) {
      const found = userList.find(
        (u) =>
          (lcd.so_dien_thoai && u.so_dien_thoai === lcd.so_dien_thoai) ||
          (lcd.ten_doi_bong && u.ho_ten?.toLowerCase() === lcd.ten_doi_bong?.toLowerCase())
      );
      if (found) matchedUserId = found.id;
    }

    setEditFixedScheduleModal({
      isOpen: true,
      submitting: false,
      data: {
        id: lcd.id,
        ma_nguoi_dung: matchedUserId,
        ten_doi_bong: lcd.ten_doi_bong || '',
        so_dien_thoai: lcd.so_dien_thoai || '',
        don_gia_moi_buoi: Number(lcd.don_gia_moi_buoi || 0),
        tien_coc: Number(lcd.tien_coc || 0),
        trang_thai: lcd.trang_thai || 'DANG_HIEU_LUC',
        ghi_chu: lcd.ghi_chu || '',
        ten_san: lcd.ten_san || `Sân #${lcd.ma_san}`,
        gio_bat_dau: lcd.gio_bat_dau,
        gio_ket_thuc: lcd.gio_ket_thuc,
        cac_thu_trong_tuan: lcd.cac_thu_trong_tuan,
        tu_ngay: lcd.tu_ngay,
        den_ngay: lcd.den_ngay,
        tong_so_buoi: lcd.tong_so_buoi
      }
    });
  };

  const handleSaveEditFixedSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const { id, ma_nguoi_dung, ten_doi_bong, so_dien_thoai, don_gia_moi_buoi, tien_coc, trang_thai, ghi_chu } = editFixedScheduleModal.data;
    if (!ten_doi_bong.trim() || !so_dien_thoai.trim()) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tên đội bóng và số điện thoại!' });
      return;
    }
    setEditFixedScheduleModal((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_nguoi_dung: ma_nguoi_dung ? Number(ma_nguoi_dung) : undefined,
          ten_doi_bong: ten_doi_bong.trim(),
          so_dien_thoai: so_dien_thoai.trim(),
          don_gia_moi_buoi: Number(don_gia_moi_buoi),
          tien_coc: Number(tien_coc),
          trang_thai,
          ghi_chu
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: '✅ Cập nhật hợp đồng lịch cố định thành công!' });
        setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false, submitting: false }));
        loadAllDataFromBackend();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi cập nhật hợp đồng' });
        setEditFixedScheduleModal((prev) => ({ ...prev, submitting: false }));
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
      setEditFixedScheduleModal((prev) => ({ ...prev, submitting: false }));
    }
  };

  const handleDeleteFixedSchedulePermanent = (id: number, teamName?: string) => {
    openDeleteConfirm(
      'Xóa Vĩnh Viễn Hợp Đồng Lịch Cố Định',
      `Bạn có chắc chắn muốn XÓA VĨNH VIỄN hợp đồng của "${teamName || `HĐ #${id}`}"?`,
      'CẢNH BÁO: Thao tác này sẽ xóa hoàn toàn hợp đồng cùng toàn bộ các buổi thi đấu liên quan khỏi hệ thống và không thể khôi phục!',
      async () => {
        try {
          const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh/${id}/vinh-vien`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (data.success) {
            setToastMessage({ type: 'success', message: '🗑️ Đã xóa vĩnh viễn hợp đồng lịch cố định thành công!' });
            loadAllDataFromBackend();
          } else {
            setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xóa hợp đồng' });
          }
        } catch (err: any) {
          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ' });
        }
      }
    );
  };

  // Handlers Quản Trị Sàn & Chủ Sân
  const handleApproveClaimOwner = async (
    id: number,
    trang_thai: 'DA_DUYET' | 'TU_CHOI',
    ma_goi_dich_vu?: number,
    so_thang: number = 1,
    credentials?: { ten_dang_nhap: string; mat_khau: string }
  ): Promise<boolean> => {
    try {
      const isTrial30 = so_thang === -30;
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          trang_thai,
          ...(trang_thai === 'DA_DUYET' && ma_goi_dich_vu
            ? isTrial30
              ? { ma_goi_dich_vu, so_thang: 0, so_ngay_dung_thu: 30 }
              : { ma_goi_dich_vu, so_thang }
            : {}),
          ...(trang_thai === 'DA_DUYET' && credentials ? credentials : {})
        })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: data.message || (trang_thai === 'DA_DUYET'
            ? '✅ Đã tạo tài khoản chủ sân và kích hoạt gói dịch vụ!'
            : 'Đã từ chối yêu cầu nhận quyền chủ sân.')
        });
        loadAllDataFromBackend(false);
        return true;
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi xử lý yêu cầu' });
        if (data.accountCreated) {
          loadAllDataFromBackend(false);
        }
        return false;
      }
    } catch (e: any) {
      setToastMessage({ type: 'error', message: e.message });
      return false;
    }
  };

  const handleApproveNewFacility = async (id: number, trang_thai: 'DA_DUYET' | 'TU_CHOI') => {
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${id}/phe-duyet-co-so`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: data.message || 'Đã xử lý yêu cầu cơ sở mới.' });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({
          type: 'error',
          message: [data.message || 'Không thể xử lý yêu cầu cơ sở mới.', data.purchaseUrl].filter(Boolean).join(' ')
        });
        if (data.facilityApproved) loadAllDataFromBackend(false);
      }
    } catch (error: any) {
      setToastMessage({ type: 'error', message: error.message || 'Lỗi kết nối máy chủ.' });
    }
  };

  const submitOwnerApproval = async () => {
    if (!ownerApprovalModal) return;
    setOwnerApprovalModal((current: any) => ({ ...current, isSaving: true }));
    const success = await handleApproveClaimOwner(
      ownerApprovalModal.claim.id,
      'DA_DUYET',
      ownerApprovalModal.ma_goi_dich_vu,
      ownerApprovalModal.so_thang,
      {
        ten_dang_nhap: ownerApprovalModal.ten_dang_nhap,
        mat_khau: ownerApprovalModal.mat_khau
      }
    );
    if (success) {
      setOwnerApprovalModal(null);
    } else {
      setOwnerApprovalModal((current: any) => current ? { ...current, isSaving: false } : null);
    }
  };

  const saveOwnerClaim = async () => {
    if (!claimEditModal) return;
    setClaimEditModal((current: any) => ({ ...current, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${claimEditModal.id}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ten_co_so: claimEditModal.ten_co_so,
          dia_chi: claimEditModal.dia_chi,
          ho_ten: claimEditModal.ho_ten,
          so_dien_thoai: claimEditModal.so_dien_thoai,
          email: claimEditModal.email,
          ghi_chu_xac_minh: claimEditModal.ghi_chu_xac_minh,
          ma_goi_dich_vu: Number(claimEditModal.ma_goi_dich_vu),
          la_dung_thu: claimEditModal.la_dung_thu ? 1 : 0
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật yêu cầu.');
      }
      setClaimEditModal(null);
      setToastMessage({ type: 'success', message: data.data?.message || 'Đã cập nhật yêu cầu và đưa về trạng thái chờ duyệt.' });
      loadAllDataFromBackend(false);
    } catch (error: any) {
      setClaimEditModal((current: any) => current ? { ...current, isSaving: false } : null);
      setToastMessage({ type: 'error', message: error.message || 'Không thể cập nhật yêu cầu.' });
    }
  };

  const deleteOwnerClaim = (claim: any) => {
    openDeleteConfirm(
      'Xóa yêu cầu Chủ sân?',
      `Yêu cầu của cơ sở "${claim.ten_co_so}" sẽ bị xóa. Thông tin cơ sở và dữ liệu liên quan không bị xóa.`,
      `Yêu cầu nhận sân: ${claim.ten_co_so}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/co-so/yeu-cau-chu-san/${claim.id}`, {
          method: 'DELETE',
          headers: getAuthHeaders()
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Không thể xóa yêu cầu.');
          }
          setAdminYeuCauChuSan((current) => current.filter((item) => Number(item.id) !== Number(claim.id)));
          setToastMessage({ type: 'success', message: data.message || data.data?.message || 'Đã xóa yêu cầu Chủ sân.' });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể xóa yêu cầu.' });
        }
      }
    );
  };

  const deleteOwnerAccount = (owner: any) => {
    openDeleteConfirm(
      'Xóa tài khoản Chủ sân?',
      `Tài khoản "${owner.ten_chu_san}" sẽ bị vô hiệu hóa và biến mất khỏi danh sách. Lịch sử giao dịch và tài khoản khách hàng vẫn được giữ.`,
      `Tài khoản Chủ sân: ${owner.ten_chu_san}`,
      async () => {
        try {
          const res = await fetch(`${API_BASE}/co-so/admin/chu-san/${owner.ma_chu_san}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Không thể vô hiệu hóa tài khoản Chủ sân.');
          }
          setAdminChuSanList((current) => current.filter((item) => Number(item.ma_chu_san) !== Number(owner.ma_chu_san)));
          setToastMessage({ type: 'success', message: data.message || data.data?.message || 'Đã xóa tài khoản Chủ sân.' });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể vô hiệu hóa tài khoản Chủ sân.' });
        }
      }
    );
  };

  const saveOwnerAccount = async () => {
    if (!ownerEditModal) return;
    setOwnerEditModal((current: any) => ({ ...current, isSaving: true }));
    try {
      const res = await fetch(`${API_BASE}/co-so/admin/chu-san/${ownerEditModal.ma_chu_san}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ho_ten: ownerEditModal.ten_chu_san,
          ten_dang_nhap: ownerEditModal.ten_dang_nhap,
          so_dien_thoai: ownerEditModal.so_dien_thoai,
          dia_chi: ownerEditModal.dia_chi,
          mat_khau: ownerEditModal.mat_khau
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Không thể cập nhật tài khoản chủ sân.');
      }
      setOwnerEditModal(null);
      setToastMessage({ type: 'success', message: data.message || 'Đã cập nhật thông tin tài khoản chủ sân.' });
      loadAllDataFromBackend(false);
    } catch (error: any) {
      setOwnerEditModal((current: any) => current ? { ...current, isSaving: false } : null);
      setToastMessage({ type: 'error', message: error.message || 'Không thể cập nhật tài khoản chủ sân.' });
    }
  };

  const handleUpdateConciergeRequest = async (id: number, trang_thai: string) => {
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({ type: 'success', message: '✅ Đã cập nhật trạng thái đặt hộ!' });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi cập nhật' });
      }
    } catch (e: any) {
      setToastMessage({ type: 'error', message: e.message });
    }
  };

  const handleSaveCoSoInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coSoEditForm) return;
    const openHour = (coSoEditForm.gio_mo_cua || '06:00').trim();
    const closeHour = (coSoEditForm.gio_dong_cua || '23:00').trim();
    const openCmp = openHour === '24:00' ? '23:59' : openHour;
    const closeCmp = closeHour === '24:00' ? '24:00' : closeHour;
    if (openCmp >= closeCmp) {
      setToastMessage({ type: 'error', message: 'Giờ mở cửa phải nhỏ hơn giờ đóng cửa trong ngày!' });
      return;
    }
    setIsSavingCoSo(true);
    try {
      const isCreate = !coSoEditForm.id;
      const url = isCreate ? `${API_BASE}/co-so` : `${API_BASE}/co-so/${coSoEditForm.id}`;
      const method = isCreate ? 'POST' : 'PUT';
      const payload = isCreate
        ? { ...coSoEditForm, ma_chu_san: currentAdminUser?.id || null }
        : coSoEditForm;

      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: isCreate ? '🎉 Đã tạo cơ sở sân mới thành công!' : '✅ Đã cập nhật thông tin cơ sở thành công!'
        });
        loadAllDataFromBackend(true, data.data?.id);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi lưu thông tin cơ sở' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsSavingCoSo(false);
    }
  };

  // Khóa / Mở khóa sân nhanh trong Danh Sách Sân
  const handleToggleCourtLock = async (court: SanBong) => {
    const isLocked = court.trang_thai !== 'SAN_SANG';
    const nextStatus = isLocked ? 'SAN_SANG' : 'KHOA_SAN';
    try {
      const res = await fetch(`${API_BASE}/dat-san/san-bong/${court.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ten_san: court.ten_san,
          ma_loai_san: court.ma_loai_san,
          hinh_anh: court.hinh_anh,
          don_gia_phut: court.don_gia_phut,
          trang_thai: nextStatus,
          tien_ich: court.tien_ich,
          ma_co_so: (court as any).ma_co_so || selectedOwnerCoSoId || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({
          type: 'success',
          message: nextStatus === 'KHOA_SAN' ? `🔒 Đã khóa [${court.ten_san}] — Khách không thể đặt online.` : `🔓 Đã mở khóa [${court.ten_san}] — Sẵn sàng nhận đặt lịch.`
        });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể đổi trạng thái sân.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    }
  };

  // Lưu tài khoản ngân hàng nhận tiền của cơ sở
  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetCoSoId = paymentConfigForm?.ma_co_so || selectedOwnerCoSoId || coSoEditForm?.id;
    if (!targetCoSoId) {
      setToastMessage({ type: 'error', message: 'Vui lòng tạo thông tin Cơ sở thể thao trước khi cấu hình thanh toán!' });
      return;
    }
    setIsSavingPaymentCfg(true);
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${targetCoSoId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          che_do_thanh_toan: 'SAN_THU_HO',
          ten_ngan_hang: paymentConfigForm.ten_ngan_hang,
          ma_bin_ngan_hang: paymentConfigForm.ma_bin_ngan_hang,
          so_tai_khoan: paymentConfigForm.so_tai_khoan,
          ten_chu_tai_khoan: paymentConfigForm.ten_chu_tai_khoan
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã lưu cấu hình thanh toán & ngân hàng!' });
        await loadPaymentAndPayoutData(targetCoSoId);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể lưu cấu hình thanh toán.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsSavingPaymentCfg(false);
    }
  };

  // Gửi yêu cầu rút tiền từ ví thu hộ Sàn về STK Chủ sân (Cách 1)
  const handleCreatePayoutRequest = async () => {
    setIsCreatingPayoutReq(true);
    try {
      const targetCoSoId = selectedOwnerCoSoId || coSoEditForm?.id || undefined;
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_co_so: targetCoSoId,
          ghi_chu_chu_san: payoutNote.trim() || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || '✅ Đã gửi yêu cầu rút tiền thành công!' });
        setPayoutNote('');
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể gửi yêu cầu rút tiền.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsCreatingPayoutReq(false);
    }
  };

  // Admin xử lý duyệt chi trả hoặc từ chối yêu cầu rút tiền (Cách 1)
  const handleAdminProcessPayout = async (trangThai: 'DA_CHUYEN_KHOAN' | 'TU_CHOI') => {
    if (!payoutProcessModal.item?.id) return;
    setIsProcessingPayout(true);
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien/${payoutProcessModal.item.id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          trang_thai: trangThai,
          ma_giao_dich_chi: payoutProcessModal.ma_giao_dich_chi.trim() || undefined,
          ghi_chu_admin: payoutProcessModal.ghi_chu_admin.trim() || undefined
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message });
        setPayoutProcessModal({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' });
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi khi xử lý yêu cầu rút tiền' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    } finally {
      setIsProcessingPayout(false);
    }
  };

  // Admin điều chỉnh % phí sàn khi thu hộ của từng cơ sở
  const handleAdminUpdateFeePercent = async (cfg: any, newFeePercent: number) => {
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/cau-hinh-co-so/${cfg.ma_co_so}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          che_do_thanh_toan: cfg.che_do_thanh_toan,
          ty_le_phi_san: newFeePercent
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: `✅ Đã cập nhật phí sàn cơ sở [${cfg.ten_co_so}] = ${newFeePercent}%` });
        await loadPaymentAndPayoutData();
      } else {
        setToastMessage({ type: 'error', message: data.message });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message });
    }
  };

  // 1. Màn hình đang kiểm tra quyền Admin hoặc chuyển hướng về Trang chủ
  if (isAuthChecking || !isAuthorized) {
    return <SoccerLoader message={portalMode === 'CHU_SAN' ? 'Đang kiểm tra quyền Chủ sân...' : 'Đang kiểm tra quyền Quản trị viên...'} fullScreen={true} />;
  }

  const activeSidebarGroups = portalMode === 'CHU_SAN' ? CHU_SAN_SIDEBAR_GROUPS : ADMIN_SIDEBAR_GROUPS;

  const activeOwnerCoSo: any = portalMode === 'CHU_SAN'
    ? (ownerCoSoList.find((c: any) => Number(c.id) === Number(selectedOwnerCoSoId)) || ownerCoSoList[0] || null)
    : null;
  const activeOwnerLostPkg: boolean = Boolean(
    portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerCoSo.ma_goi_dich_vu
  );
  const activeOwnerPkgExpired: boolean = Boolean(
    activeOwnerLostPkg ||
    (activeOwnerCoSo?.ngay_het_han_goi && new Date(activeOwnerCoSo.ngay_het_han_goi).getTime() < Date.now())
  );
  const activeOwnerMaxCourts: number | null =
    activeOwnerCoSo && activeOwnerCoSo.so_san_toi_da !== null && activeOwnerCoSo.so_san_toi_da !== undefined
      ? Number(activeOwnerCoSo.so_san_toi_da)
      : null;
  const activeOwnerHasPos: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && Number(activeOwnerCoSo.co_man_hinh_quay_pos ?? 0) === 1);
  const activeOwnerHasVoucher: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && Number(activeOwnerCoSo.co_voucher ?? 0) === 1);
  const activeOwnerCanAddCourt: boolean = portalMode !== 'CHU_SAN' || !activeOwnerCoSo
    ? true
    : (!activeOwnerPkgExpired && !activeOwnerLostPkg && (activeOwnerMaxCourts === null || courtList.length < activeOwnerMaxCourts));

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${isDarkMode ? 'dark bg-[#070d1e] text-white bg-pitch-grid' : 'bg-[#f4f7f5] text-[#0f172a]'}`}>
      <Head>
        <title>{portalMode === 'CHU_SAN' ? 'Sport 247 - Dashboard Chủ Sân' : 'Sport 247 - Dashboard Quản Trị Sàn'}</title>
        <meta name="description" content="Hệ thống điều hành và quản trị sân bóng đá chuyên nghiệp Sport 247." />
      </Head>

      {/* TOAST THÔNG BÁO NỔI */}
      {toastMessage && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-xl transition-all duration-300 animate-slide-in ${toastMessage.type === 'success'
            ? isDarkMode
              ? 'bg-[#0f2416] border-emerald-500 text-emerald-200'
              : 'bg-emerald-50 border-emerald-500 text-[#064e3b] font-black shadow-xl'
            : toastMessage.type === 'error'
              ? isDarkMode
                ? 'bg-rose-950 border-rose-500 text-rose-200'
                : 'bg-rose-50 border-rose-500 text-[#881337] font-black shadow-xl'
              : isDarkMode
                ? 'bg-[#0a1b24] border-cyan-500 text-cyan-200'
                : 'bg-blue-50 border-blue-500 text-[#1e3a8a] font-black shadow-xl'
            }`}
        >
          {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          {toastMessage.type === 'info' && <Activity className="w-5 h-5 text-cyan-600 shrink-0" />}
          <span className="text-xs sm:text-sm font-black">{toastMessage.message}</span>
          <button onClick={() => setToastMessage(null)} className={`p-1 rounded-lg transition-colors ml-1 ${isDarkMode ? 'text-slate-200 hover:bg-white/10' : 'text-slate-900 hover:bg-black/10'}`}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* HIỆU ỨNG LOADING VÒNG 12 TRÁI BANH XOAY TRÒN KHI ĐỒNG BỘ DỮ LIỆU */}
      {isLoading && <SoccerLoader message="Đang đồng bộ dữ liệu hệ thống..." fullScreen={true} />}

      <div className="flex h-screen overflow-hidden">
        {/* =====================================================================
            1. MOBILE & TABLET OVERLAY & SIDEBAR DRAWER (< 1024px)
            ===================================================================== */}
        {/* Lớp phủ nền mờ cho Mobile & Tablet: Bấm ra ngoài sẽ đóng menu */}
        <div
          className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          onClick={() => setIsMobileMenuOpen(false)}
        />

        <aside
          className={`fixed top-0 left-0 bottom-0 z-50 w-72 lg:w-[72px] lg:hover:w-64 xl:hover:w-72 shrink-0 border-r flex flex-col justify-between transition-all duration-300 ease-in-out group/sidebar overflow-hidden shadow-2xl lg:shadow-lg lg:relative lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
            }`}
        >
          <div className="flex flex-col h-full overflow-hidden">
            {/* Logo Thương Hiệu: SPORT 247 ADMIN & Nút đóng Mobile */}
            <div className={`p-3.5 flex items-center justify-between border-b shrink-0 overflow-hidden ${isDarkMode ? 'border-emerald-900/40' : 'border-slate-200'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/40 shrink-0 mx-auto lg:group-hover/sidebar:mx-0 transition-all p-1">
                  <img src="/logo-bird-transparent.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="block lg:hidden lg:group-hover/sidebar:block whitespace-nowrap overflow-hidden transition-all duration-300">
                  <h1 className="text-base font-black tracking-tight flex items-center gap-1 leading-none">
                    <span className={isDarkMode ? 'text-white' : 'text-[#0f172a]'}>SPORT247</span>
                    <span className="text-emerald-600">{portalMode === 'CHU_SAN' ? 'CHỦ SÂN' : 'ADMIN'}</span>
                  </h1>
                  <p className={`text-[9px] uppercase font-black tracking-widest mt-1 flex items-center gap-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {portalMode === 'CHU_SAN' ? 'Quản Lý Cơ Sở Sân' : 'Quản Trị Hệ Thống Sàn'}
                  </p>
                </div>
              </div>

              {/* Nút đóng Sidebar trên Mobile & Tablet */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block lg:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Đóng sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Menu Phân Cấp Dạng Cây Theo Vai Trò (ADMIN vs CHỦ SÂN) */}
            <nav className="flex-1 p-2 space-y-3 overflow-y-auto overflow-x-hidden">
              {activeSidebarGroups.map((group, gIdx) => {
                const GroupIcon = group.groupIcon;
                return (
                  <div key={gIdx} className="space-y-1">
                    {/* Tiêu đề nhóm */}
                    <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400 border-b border-slate-100 dark:border-emerald-950/60 pb-1 mb-1 justify-start lg:justify-center lg:group-hover/sidebar:justify-start">
                      <GroupIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap truncate">{group.groupTitle}</span>
                    </div>

                    {/* Danh sách mục con trong nhóm */}
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = activeTab === item.id;
                        const isTabLocked =
                          portalMode === 'CHU_SAN' &&
                          activeOwnerCoSo &&
                          ((item.id === 'NGUOI_DUNG' && !activeOwnerHasPos) ||
                            (item.id === 'VOUCHER' && !activeOwnerHasVoucher));
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id as TabType);
                              setIsMobileMenuOpen(false);
                            }}
                            title={isTabLocked ? `${item.label} (Cần nâng cấp gói dịch vụ)` : item.label}
                            className={`w-full flex items-center justify-between lg:justify-center lg:group-hover/sidebar:justify-between px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer group ${isActive
                              ? isDarkMode
                                ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-green-400 text-slate-950 shadow-md shadow-emerald-500/25 scale-[1.02]'
                                : 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                              : isDarkMode
                                ? 'text-slate-200 hover:text-white hover:bg-emerald-950/40'
                                : 'text-[#0f172a] hover:text-emerald-800 hover:bg-emerald-50'
                              }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="inline lg:hidden lg:group-hover/sidebar:inline text-slate-400 group-hover:text-emerald-500 font-mono text-[10px]">├─</span>
                              <ItemIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white lg:text-slate-950 stroke-[3]' : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} />
                              <span className="inline lg:hidden lg:group-hover/sidebar:inline truncate whitespace-nowrap">{item.label}</span>
                            </div>

                            {isTabLocked ? (
                              <Lock className="inline lg:hidden lg:group-hover/sidebar:inline w-3.5 h-3.5 text-amber-500 shrink-0" />
                            ) : item.badge && (
                              <span
                                className={`inline lg:hidden lg:group-hover/sidebar:inline text-[9px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${isActive
                                  ? 'bg-slate-950 text-white dark:bg-slate-900 dark:text-emerald-300'
                                  : item.badge === 'HOT'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Footer Nút Điều Hướng Nhanh & User Info */}
            <div className={`p-2.5 border-t shrink-0 space-y-2 overflow-hidden ${isDarkMode ? 'border-emerald-900/40 bg-[#070d1e]' : 'border-slate-200 bg-slate-50'}`}>
              {/* Chuyển đổi giữa Dashboard Sàn Admin <-> Dashboard Chủ Sân <-> Quầy POS */}
              {portalMode === 'ADMIN' ? (
                <button
                  type="button"
                  onClick={() => router.push('/chusan-dashboard')}
                  title="Mở Dashboard Chủ Sân"
                  className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                >
                  <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Dashboard Chủ Sân</span>
                </button>
              ) : !checkIsAdmin(currentAdminUser) && (!activeOwnerCoSo || !activeOwnerHasPos) ? (
                <button
                  type="button"
                  disabled
                  title={
                    activeOwnerPkgExpired
                      ? `Gói phần mềm của cơ sở "${activeOwnerCoSo?.ten_co_so}" đã hết hạn. Vui lòng gia hạn để mở Quầy POS.`
                      : `Quầy Thu Ngân POS chỉ mở từ Gói 2 - Tiêu Chuẩn trở lên (Hiện tại: ${activeOwnerCoSo?.ten_goi || 'Chưa gán gói'}).`
                  }
                  className={`w-full flex items-center justify-between lg:justify-center lg:group-hover/sidebar:justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-black cursor-not-allowed opacity-60 border ${isDarkMode
                    ? 'bg-slate-800/60 text-slate-400 border-slate-700'
                    : 'bg-slate-200/70 text-slate-500 border-slate-300'
                    }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quầy Thu Ngân POS</span>
                  </span>
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-black shrink-0">
                    Gói 2+
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/management-system')}
                  title="Mở Quầy Thu Ngân POS"
                  className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                    ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30'
                    : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300'
                    }`}
                >
                  <Zap className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quầy Thu Ngân POS</span>
                </button>
              )}

              {/* Nút Quay Về Trang Chủ */}
              <button
                type="button"
                onClick={() => router.push('/')}
                title="Quay về Trang Chủ"
                className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                  ? 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/40'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}
              >
                <ArrowLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quay Về Trang Chủ</span>
              </button>

              {/* Thông tin Admin User */}
              <div className="flex items-center justify-between gap-2 overflow-hidden">
                <div className="flex items-center gap-2.5 truncate justify-start lg:justify-center lg:group-hover/sidebar:justify-start w-full lg:w-auto">
                  {currentAdminUser?.anh_dai_dien ? (
                    <img
                      src={currentAdminUser.anh_dai_dien}
                      alt={currentAdminUser.ho_ten || 'Admin'}
                      title={currentAdminUser?.ho_ten || 'Admin'}
                      className="w-9 h-9 rounded-xl object-cover border border-emerald-500/40 shadow-sm shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const fallback = e.currentTarget.parentElement?.querySelector('.admin-avatar-fallback');
                        if (fallback) (fallback as HTMLElement).style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className={`admin-avatar-fallback w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                      currentAdminUser?.anh_dai_dien ? 'hidden' : 'flex'
                    }`}
                    title={currentAdminUser?.ho_ten || 'Admin'}
                  >
                    {currentAdminUser?.ho_ten ? currentAdminUser.ho_ten.charAt(0).toUpperCase() : 'AD'}
                  </div>
                  <div className="block lg:hidden lg:group-hover/sidebar:block truncate">
                    <div className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-[#0f172a]'}`} title={currentAdminUser?.ho_ten || 'Admin'}>
                      {currentAdminUser?.ho_ten || 'Admin Quản Trị'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleAdminLogout}
                  className={`flex lg:hidden lg:group-hover/sidebar:flex p-1.5 rounded-lg transition-all cursor-pointer shrink-0 ${isDarkMode ? 'text-rose-400 hover:bg-rose-500/20' : 'text-rose-600 hover:bg-rose-100'}`}
                  title="Đăng xuất khỏi Dashboard"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* =====================================================================
            2. KHU VỰC NỘI DUNG CHÍNH (MAIN CONTENT AREA)
            ===================================================================== */}
        <div className="flex-1 flex flex-col h-full overflow-hidden w-full max-w-full min-w-0">
          {/* TOP NAVBAR HEADER VỚI NÚT HAMBURGER MOBILE & TABLET */}
          <header className={`h-16 px-3 sm:px-4 md:px-6 border-b flex items-center justify-between shrink-0 transition-colors duration-300 z-10 w-full max-w-full min-w-0 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-300 shadow-sm'}`}>
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              {/* Nút Hamburger Menu: HIỆN TRÊN MOBILE & TABLET (block lg:hidden) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer block lg:hidden shrink-0 ${isDarkMode
                  ? 'border-emerald-800/80 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/60'
                  : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                aria-label="Toggle Mobile Sidebar Menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5 text-rose-500" /> : <Menu className="w-5 h-5 text-emerald-500" />}
              </button>

              <div className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg border text-xs font-black uppercase tracking-wider shrink-0 ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-[#064e3b]'}`}>
                <img src="/logo-bird-transparent.png" alt="Logo" className="w-4 h-4 object-contain inline-block" />
                <span className="hidden sm:inline">SPORT 247</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Bộ chọn Cơ Sở + Thời Hạn Gói dành cho Chủ Sân (/chusan-dashboard) */}
              {portalMode === 'CHU_SAN' && ownerCoSoList.length > 0 && (
                <div className="hidden md:flex items-center gap-2">
                  {activeOwnerCoSo && (() => {
                    const expStr = activeOwnerCoSo.ngay_het_han_goi ? formatVNDate(String(activeOwnerCoSo.ngay_het_han_goi)) : null;
                    const daysLeft = activeOwnerCoSo.so_ngay_con_lai !== undefined && activeOwnerCoSo.so_ngay_con_lai !== null
                      ? Number(activeOwnerCoSo.so_ngay_con_lai)
                      : (activeOwnerCoSo.ngay_het_han_goi
                          ? Math.ceil((new Date(activeOwnerCoSo.ngay_het_han_goi).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                          : null);
                    const isSoon = !activeOwnerPkgExpired && daysLeft !== null && daysLeft <= 5;
                    return (
                      <button
                        type="button"
                        onClick={() => openOwnerPackageModal()}
                        title="Nhấn để gia hạn hoặc nâng cấp gói phần mềm"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                          activeOwnerPkgExpired
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 hover:bg-rose-500/25'
                            : isSoon
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 hover:bg-amber-500/25'
                              : isDarkMode
                                ? 'bg-sky-500/15 border-sky-500/35 text-sky-300 hover:bg-sky-500/25'
                                : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {activeOwnerLostPkg ? (
                          <span>Đã hết hạn • Mất gói</span>
                        ) : activeOwnerPkgExpired ? (
                          <span>Hết hạn: {expStr || 'Đã hết hạn'}</span>
                        ) : expStr ? (
                          <span>
                            HSD: {expStr}
                            {daysLeft !== null ? ` (${daysLeft <= 0 ? 'Hôm nay' : `còn ${daysLeft} ngày`})` : ''}
                          </span>
                        ) : (
                          <span>Thời hạn: Vĩnh viễn</span>
                        )}
                      </button>
                    );
                  })()}
                  <select
                    value={selectedOwnerCoSoId ?? ''}
                    onChange={(e) => {
                      const newId = Number(e.target.value);
                      setSelectedOwnerCoSoId(newId);
                      loadAllDataFromBackend(true, newId);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-black outline-none cursor-pointer max-w-[230px] ${
                      isDarkMode
                        ? 'bg-[#101c3d] border-amber-500/40 text-amber-300'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {ownerCoSoList.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        📍 {cs.ten_co_so}
                      </option>
                    ))}
                  </select>
                  {activeOwnerCoSo && (
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal()}
                      title={
                        activeOwnerLostPkg
                          ? 'Gói đã hết hạn & bị thu hồi — Nhấn để gia hạn bằng Ví Thu Hộ hoặc QR PayOS'
                          : activeOwnerCoSo.ngay_het_han_goi
                            ? `Hết hạn gói: ${String(activeOwnerCoSo.ngay_het_han_goi).substring(0, 10)} (Nhấn để gia hạn / nâng cấp)`
                            : 'Nhấn để xem / nâng cấp gói phần mềm'
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                        activeOwnerPkgExpired
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 hover:bg-rose-500/25'
                          : isDarkMode
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      <span>{activeOwnerCoSo.ten_goi || 'Đã mất gói'}</span>
                      {activeOwnerPkgExpired ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px]">
                          {activeOwnerLostPkg ? 'MẤT GÓI • GIA HẠN NGAY' : 'HẾT HẠN'}
                        </span>
                      ) : (
                        <span className="text-[10px] opacity-80">
                          ({activeOwnerMaxCourts !== null ? `${courtList.length}/${activeOwnerMaxCourts} sân` : '∞ sân'})
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Nút OpenAPI (Chỉ hiện cho Admin sàn) */}
              {portalMode === 'ADMIN' && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'OPENAPI' ? 'OVERVIEW' : 'OPENAPI')}
                title={activeTab === 'OPENAPI' ? 'Quay lại Bảng điều khiển (Dashboard)' : 'Mở tab tài liệu OpenAPI (Swagger UI) ngay trong Dashboard'}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-black shadow-xs transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                  activeTab === 'OPENAPI'
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500/40'
                    : isDarkMode
                      ? 'bg-[#14261d] border-emerald-500/40 text-emerald-300 hover:bg-[#1b3528] hover:border-emerald-400'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${activeTab === 'OPENAPI' ? 'bg-white' : 'bg-[#49cc90]'} animate-pulse`}></span>
                <span className="font-mono tracking-tight font-extrabold">OpenAPI</span>
                <Code2 className="w-3.5 h-3.5" />
              </button>
              )}

              {/* Ô chọn & hiển thị ngày theo định dạng DD/MM/YYYY chuẩn Việt Nam */}
              <div className={`relative flex items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-xl border text-xs font-black shadow-sm transition-all hover:border-emerald-500 cursor-pointer ${isDarkMode ? 'bg-[#101c3d] border-emerald-800/60 text-emerald-200' : 'bg-white border-slate-300 text-[#0f172a]'
                }`}>
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-black tracking-wide font-mono text-xs whitespace-nowrap">
                  {(() => {
                    if (!selectedDate) return 'Chọn ngày';
                    const parts = selectedDate.split('-');
                    if (parts.length === 3) {
                      return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
                    }
                    return selectedDate;
                  })()}
                </span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedDate(e.target.value);
                    const calcs = recalculateBookingPrice(bookingForm.ma_san, e.target.value, bookingForm.gio_bat_dau, bookingForm.gio_ket_thuc);
                    setBookingForm({ ...bookingForm, ngay_da: e.target.value, ...calcs });
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
              </div>

              <button
                onClick={(e) => toggleTheme(e)}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${isDarkMode ? 'bg-[#101c3d] border-emerald-800/40 text-amber-400 hover:bg-emerald-900/40' : 'bg-white border-slate-300 text-[#0f172a] hover:bg-slate-50'}`}
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-emerald-700" />}
              </button>
            </div>
          </header>

          {/* BODY HIỂN THỊ NỘI DUNG TỪNG TAB */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 w-full max-w-full min-w-0">

            {/* =================================================================
                TAB ADMIN: QUẢN LÝ CHỦ SÂN & DUYỆT YÊU CẦU (CHU_SAN_CO_SO)
                ================================================================= */}
            {activeTab === 'CHU_SAN_CO_SO' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                {/* 1. Thống kê Sàn */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-emerald-500">Tổng Chủ Sân Đối Tác</span>
                    <div className="text-2xl font-black mt-1">{adminSanStats?.tong_chu_san ?? adminChuSanList.length}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-sky-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-sky-400">Cơ Sở Đặt Online (Nhóm 1)</span>
                    <div className="text-2xl font-black mt-1">{adminSanStats?.tong_co_so_doi_tac ?? 4}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-amber-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-amber-400">Yêu Cầu Chủ Sân Chờ Duyệt</span>
                    <div className="text-2xl font-black mt-1">{adminYeuCauChuSan.filter((y) => ['CHO_DUYET', 'CHO_DUYET_CO_SO', 'CHO_MUA_GOI', 'CHO_THANH_TOAN'].includes(y.trang_thai)).length}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-purple-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-purple-400">Yêu Cầu Đặt Hộ Chờ Xử Lý</span>
                    <div className="text-2xl font-black mt-1">{adminYeuCauDatHo.filter((y) => y.trang_thai === 'CHO_XU_LY').length}</div>
                  </div>
                </div>

                {/* 2. Bảng Yêu cầu Chủ sân (Nhóm 2 - Cách 3) */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      Yêu Cầu Đăng Ký Chủ Sân / Cơ Sở Mới
                    </h3>
                    <span className="text-xs font-bold text-slate-400">{adminYeuCauChuSan.length} yêu cầu</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Cơ sở sân</th>
                          <th className="p-3 font-black">Người đăng ký</th>
                          <th className="p-3 font-black">Liên hệ</th>
                          <th className="p-3 font-black">Gói đề xuất</th>
                          <th className="p-3 font-black">Thông tin xác minh</th>
                          <th className="p-3 font-black">Trạng thái</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminYeuCauChuSan.length === 0 ? (
                          <tr><td colSpan={7} className="p-6 text-center text-slate-400">Chưa có yêu cầu nhận quyền chủ sân nào.</td></tr>
                        ) : adminYeuCauChuSan.map((yc) => {
                          const pkg2 = goiDichVuList.find((g: any) => g.ma_goi === 'GOI_2_TIEU_CHUAN') || goiDichVuList[1] || goiDichVuList[0];
                          const isTrialRequest = Number(yc.la_dung_thu) === 1;
                          const isNewFacilityRequest = yc.loai_yeu_cau === 'CO_SO_MOI';
                          const needsFacilityApproval = yc.trang_thai === 'CHO_DUYET_CO_SO';
                          const isPurchaseRequest = Number(yc.bat_buoc_thanh_toan) === 1;
                          const defaultPkgId = Number((isTrialRequest ? pkg2?.id : yc.ma_goi_dich_vu) || pkg2?.id || 2);
                          const selectedPkg = claimSelectedPackages[yc.id] || { ma_goi_dich_vu: defaultPkgId, so_thang: isTrialRequest ? -30 : 1 };
                          const selPkg = isTrialRequest
                            ? { ma_goi_dich_vu: defaultPkgId, so_thang: -30 }
                            : selectedPkg;
                          return (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-bold">
                              {yc.ten_co_so}
                              <div className="text-[11px] text-slate-400 font-normal">{yc.dia_chi}{yc.tinh_thanh ? `, ${yc.tinh_thanh}` : ''}</div>
                              {isNewFacilityRequest && <div className="text-[10px] text-cyan-400 font-black mt-1">CƠ SỞ MỚI</div>}
                            </td>
                            <td className="p-3 font-bold">{yc.ho_ten}</td>
                            <td className="p-3">{yc.so_dien_thoai}<div className="text-[11px] text-slate-400">{yc.email}</div></td>
                            <td className="p-3">
                              {isTrialRequest ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                  <Crown className="w-3 h-3" /> Gói 2 - Dùng thử 30 ngày
                                </span>
                              ) : yc.ten_goi ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                  <Crown className="w-3 h-3" /> {yc.ten_goi}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Chưa chọn gói</span>
                              )}
                              {isPurchaseRequest && (
                                <div className={`mt-1 text-[10px] font-black ${yc.da_thanh_toan ? 'text-emerald-500' : 'text-amber-500'}`}>
                                  {yc.da_thanh_toan ? 'PayOS đã thanh toán' : 'Yêu cầu mua gói'}
                                </div>
                              )}
                            </td>
                            <td className="p-3 max-w-xs truncate">{yc.ghi_chu_xac_minh || '—'}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                yc.trang_thai === 'DA_DUYET' ? 'bg-emerald-500/20 text-emerald-400' :
                                yc.trang_thai === 'TU_CHOI' ? 'bg-rose-500/20 text-rose-400' :
                                yc.trang_thai === 'CHO_THANH_TOAN' ? 'bg-orange-500/20 text-orange-400' : 'bg-amber-500/20 text-amber-400'
                              }`}>{yc.trang_thai}</span>
                              {yc.ten_dang_nhap_chu_san && <div className="mt-1 text-[10px] text-slate-400">Tài khoản: {yc.ten_dang_nhap_chu_san}</div>}
                            </td>
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                              {needsFacilityApproval && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveNewFacility(yc.id, 'DA_DUYET')}
                                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
                                  >
                                    Duyệt cơ sở & gửi email
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveNewFacility(yc.id, 'TU_CHOI')}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                  >
                                    Từ chối
                                  </button>
                                </>
                              )}
                              {yc.trang_thai === 'CHO_DUYET' && (
                                <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                                  {!isTrialRequest && !isPurchaseRequest && goiDichVuList.length > 0 && (
                                    <select
                                      value={selPkg.ma_goi_dich_vu}
                                      onChange={(e) => setClaimSelectedPackages((p) => ({
                                        ...p,
                                        [yc.id]: { ...selPkg, ma_goi_dich_vu: Number(e.target.value) }
                                      }))}
                                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                      {goiDichVuList.map((g) => (
                                        <option key={g.id} value={g.id}>{g.ten_goi}</option>
                                      ))}
                                    </select>
                                  )}
                                  {!isTrialRequest && !isPurchaseRequest && (
                                    <select
                                      value={selPkg.so_thang}
                                      onChange={(e) => setClaimSelectedPackages((p) => ({
                                        ...p,
                                        [yc.id]: { ...selPkg, so_thang: Number(e.target.value) }
                                      }))}
                                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                      <option value={1}>1 tháng</option>
                                      <option value={3}>3 tháng</option>
                                      <option value={6}>6 tháng</option>
                                      <option value={12}>12 tháng</option>
                                      <option value={0}>Vĩnh viễn</option>
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setOwnerApprovalModal({
                                      claim: yc,
                                      ma_goi_dich_vu: selPkg.ma_goi_dich_vu,
                                      so_thang: selPkg.so_thang,
                                      ten_dang_nhap: '',
                                      mat_khau: '',
                                      isSaving: false
                                    })}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                  >
                                    {isTrialRequest ? 'Duyệt & Cấp Gói 2 (30 ngày)' : 'Duyệt & Cấp Tài Khoản'}
                                  </button>
                                  {!(isPurchaseRequest && yc.da_thanh_toan) && (
                                    <button onClick={() => handleApproveClaimOwner(yc.id, 'TU_CHOI')} className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer">Từ chối</button>
                                  )}
                                </div>
                              )}
                              {yc.trang_thai !== 'DA_DUYET' && !needsFacilityApproval && !isPurchaseRequest && (!isNewFacilityRequest || Boolean(yc.ma_co_so)) && yc.trang_thai !== 'CHO_THANH_TOAN' && yc.trang_thai !== 'CHO_MUA_GOI' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setClaimEditModal({
                                      ...yc,
                                      la_dung_thu: Number(yc.la_dung_thu) === 1,
                                      ma_goi_dich_vu: Number(yc.ma_goi_dich_vu || pkg2?.id || 0),
                                      isSaving: false
                                    })}
                                    className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-300' : 'bg-slate-100 hover:bg-slate-200 text-blue-700'}`}
                                  >
                                    <Edit2 className="w-3 h-3" /> Xem / sửa
                                  </button>
                                  {!isPurchaseRequest && <button
                                    type="button"
                                    onClick={() => deleteOwnerClaim(yc)}
                                    className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Xóa
                                  </button>}
                                </>
                              )}
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Bảng Yêu cầu Đặt Hộ (Nhóm 2 - Cách 2) */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <Send className="w-4 h-4 text-amber-400" />
                      Yêu Cầu Đặt Hộ Từ Bản Đồ (Sân Tham Khảo)
                    </h3>
                    <span className="text-xs font-bold text-slate-400">{adminYeuCauDatHo.length} yêu cầu</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Cơ sở sân</th>
                          <th className="p-3 font-black">Khách hàng</th>
                          <th className="p-3 font-black">Lịch muốn đá</th>
                          <th className="p-3 font-black">Ghi chú</th>
                          <th className="p-3 font-black">Trạng thái</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminYeuCauDatHo.length === 0 ? (
                          <tr><td colSpan={6} className="p-6 text-center text-slate-400">Chưa có yêu cầu đặt hộ nào.</td></tr>
                        ) : adminYeuCauDatHo.map((yc) => (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-bold">{yc.ten_co_so}<div className="text-[11px] text-slate-400 font-normal">{yc.tinh_thanh}</div></td>
                            <td className="p-3 font-bold">{yc.ten_khach_hang}<div className="text-[11px] text-slate-400 font-normal">{yc.sdt_khach}</div></td>
                            <td className="p-3 font-mono">{String(yc.ngay_da).substring(0, 10)} • {yc.gio_bat_dau} ({yc.thoi_luong_phut}p)</td>
                            <td className="p-3 max-w-xs truncate">{yc.ghi_chu || '—'}</td>
                            <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black">{yc.trang_thai}</span></td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1">
                              {yc.trang_thai === 'CHO_XU_LY' && (
                                <button onClick={() => handleUpdateConciergeRequest(yc.id, 'DA_DAT_THANH_CONG')} className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">Hoàn tất</button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4. Danh sách Tài Khoản Chủ Sân đang hoạt động */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Danh Sách Tài Khoản Chủ Sân
                    </h3>
                    <span className="text-[11px] text-slate-400">Xóa sẽ vô hiệu hóa cơ sở; lịch sử giao dịch và tài khoản khách vẫn được giữ.</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Chủ sân</th>
                          <th className="p-3 font-black">Email & SĐT</th>
                          <th className="p-3 font-black">Vai trò</th>
                          <th className="p-3 font-black">Số cơ sở / sân</th>
                          <th className="p-3 font-black text-right">Tổng doanh thu</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminChuSanList.map((cs) => (
                          <tr key={cs.ma_chu_san} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-black">{cs.ten_chu_san}</td>
                            <td className="p-3">
                              {cs.email || '—'}
                              <div className="text-[11px] text-slate-400">{cs.so_dien_thoai}</div>
                              <div className="text-[11px] text-slate-400">Đăng nhập: {cs.ten_dang_nhap || '—'}</div>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${cs.tai_khoan_bi_vo_hieu_hoa ? 'bg-slate-500/15 text-slate-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                                {cs.tai_khoan_bi_vo_hieu_hoa ? 'ĐÃ VÔ HIỆU HÓA' : cs.TenVaiTro}
                              </span>
                            </td>
                            <td className="p-3 font-bold">{cs.so_luong_co_so} cơ sở • {cs.so_luong_san} sân</td>
                            <td className="p-3 text-right font-black text-emerald-400">{Number(cs.tong_doanh_thu || 0).toLocaleString('vi-VN')} đ</td>
                            <td className="p-3 text-right whitespace-nowrap">
                              {!cs.tai_khoan_bi_vo_hieu_hoa && String(cs.TenVaiTro || '').toUpperCase() === 'CHU_SAN' && (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setOwnerEditModal({
                                      ...cs,
                                      mat_khau: '',
                                      isSaving: false
                                    })}
                                    className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-300' : 'bg-slate-100 hover:bg-slate-200 text-blue-700'}`}
                                  >
                                    <Edit2 className="w-3 h-3" /> Sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteOwnerAccount(cs)}
                                    className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Xóa
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {ownerApprovalModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        submitOwnerApproval();
                      }}
                      className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">Duyệt và tạo tài khoản Chủ sân</h3>
                          <p className="text-xs text-slate-400 mt-1">{ownerApprovalModal.claim.ten_co_so}</p>
                        </div>
                        <button type="button" disabled={ownerApprovalModal.isSaving} onClick={() => setOwnerApprovalModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className={`rounded-xl border p-3 text-xs ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                        Tài khoản mới độc lập với tài khoản khách. Thông tin đăng nhập sẽ được gửi đến {ownerApprovalModal.claim.email}.
                        {Number(ownerApprovalModal.claim.la_dung_thu) === 1 && <div className="mt-1 font-bold">Gói 2 dùng thử 30 ngày.</div>}
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Tên đăng nhập *</span>
                        <input
                          required
                          minLength={4}
                          maxLength={100}
                          pattern="[A-Za-z0-9._-]{4,100}"
                          autoComplete="off"
                          value={ownerApprovalModal.ten_dang_nhap}
                          onChange={(event) => setOwnerApprovalModal((current: any) => ({ ...current, ten_dang_nhap: event.target.value }))}
                          className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          placeholder="Chỉ dùng chữ, số, dấu chấm, gạch dưới hoặc gạch ngang"
                        />
                      </label>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Mật khẩu ban đầu *</span>
                        <input
                          required
                          minLength={8}
                          maxLength={72}
                          autoComplete="new-password"
                          type="password"
                          value={ownerApprovalModal.mat_khau}
                          onChange={(event) => setOwnerApprovalModal((current: any) => ({ ...current, mat_khau: event.target.value }))}
                          className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          placeholder="Tối thiểu 8 ký tự"
                        />
                      </label>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={ownerApprovalModal.isSaving} onClick={() => setOwnerApprovalModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">
                          Hủy
                        </button>
                        <button type="submit" disabled={ownerApprovalModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">
                          {ownerApprovalModal.isSaving ? 'Đang tạo tài khoản...' : 'Duyệt và gửi Gmail'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {claimEditModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveOwnerClaim();
                      }}
                      className={`w-full max-w-2xl my-auto rounded-2xl border p-5 shadow-2xl space-y-3 ${isDarkMode ? 'bg-[#0b132b] border-blue-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">Chi tiết / sửa yêu cầu Chủ sân</h3>
                          <p className="text-xs text-slate-400 mt-1">Sau khi lưu, yêu cầu sẽ trở lại trạng thái chờ duyệt.</p>
                        </div>
                        <button type="button" disabled={claimEditModal.isSaving} onClick={() => setClaimEditModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {[
                          ['ten_co_so', 'Tên cơ sở'],
                          ['dia_chi', 'Địa chỉ cơ sở'],
                          ['ho_ten', 'Họ tên người đăng ký'],
                          ['so_dien_thoai', 'Số điện thoại'],
                          ['email', 'Email nhận tài khoản']
                        ].map(([field, label]) => (
                          <label key={field} className="font-bold space-y-1.5">
                            <span>{label} *</span>
                            <input
                              required
                              type={field === 'email' ? 'email' : 'text'}
                              value={claimEditModal[field] || ''}
                              onChange={(event) => setClaimEditModal((current: any) => ({ ...current, [field]: event.target.value }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                            />
                          </label>
                        ))}
                        <label className="font-bold space-y-1.5">
                          <span>Gói dịch vụ</span>
                          <select
                            disabled={claimEditModal.la_dung_thu}
                            value={claimEditModal.ma_goi_dich_vu}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, ma_goi_dich_vu: Number(event.target.value) }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          >
                            {goiDichVuList.map((item) => <option key={item.id} value={item.id}>{item.ten_goi}</option>)}
                          </select>
                        </label>
                        <label className="sm:col-span-2 flex items-center gap-2 font-bold">
                          <input
                            type="checkbox"
                            checked={claimEditModal.la_dung_thu}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, la_dung_thu: event.target.checked }))}
                          />
                          Dùng thử Gói 2 trong 30 ngày
                        </label>
                        <label className="sm:col-span-2 font-bold space-y-1.5">
                          <span>Thông tin xác minh</span>
                          <textarea
                            rows={3}
                            maxLength={500}
                            value={claimEditModal.ghi_chu_xac_minh || ''}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, ghi_chu_xac_minh: event.target.value }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          />
                        </label>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={claimEditModal.isSaving} onClick={() => setClaimEditModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">
                          Đóng
                        </button>
                        <button type="submit" disabled={claimEditModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">
                          {claimEditModal.isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {ownerEditModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveOwnerAccount();
                      }}
                      className={`w-full max-w-lg my-auto rounded-2xl border p-5 shadow-2xl space-y-3 ${isDarkMode ? 'bg-[#0b132b] border-blue-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">Sửa tài khoản Chủ sân</h3>
                          <p className="text-xs text-slate-400 mt-1">Để trống mật khẩu mới nếu không muốn đổi.</p>
                        </div>
                        <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Họ tên *</span>
                        <input required value={ownerEditModal.ten_chu_san || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ten_chu_san: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Tên đăng nhập *</span>
                        <input required minLength={4} maxLength={100} pattern="[A-Za-z0-9._-]{4,100}" value={ownerEditModal.ten_dang_nhap || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ten_dang_nhap: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-bold space-y-1.5">
                          <span>Số điện thoại</span>
                          <input value={ownerEditModal.so_dien_thoai || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, so_dien_thoai: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                        </label>
                        <label className="block text-xs font-bold space-y-1.5">
                          <span>Địa chỉ</span>
                          <input value={ownerEditModal.dia_chi || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, dia_chi: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                        </label>
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Mật khẩu mới</span>
                        <input type="password" minLength={8} maxLength={72} autoComplete="new-password" value={ownerEditModal.mat_khau || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, mat_khau: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">Hủy</button>
                        <button type="submit" disabled={ownerEditModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">{ownerEditModal.isSaving ? 'Đang lưu...' : 'Lưu tài khoản'}</button>
                      </div>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* =================================================================
                TAB ADMIN: QUẢN LÝ GÓI PHẦN MỀM CHỦ SÂN THEO TỪNG CƠ SỞ (GOI_DICH_VU)
                ================================================================= */}
            {activeTab === 'GOI_DICH_VU' && portalMode === 'ADMIN' && (() => {
              const filteredFacilities = adminCoSoPackages.filter((cs) => {
                if (!packageSearch.trim()) return true;
                const q = packageSearch.toLowerCase();
                return (
                  (cs.ten_co_so || '').toLowerCase().includes(q) ||
                  (cs.ten_chu_san || '').toLowerCase().includes(q) ||
                  (cs.tinh_thanh || '').toLowerCase().includes(q) ||
                  (cs.ten_goi || '').toLowerCase().includes(q)
                );
              });

              return (
                <div className="space-y-6 animate-fade-in">
                  {/* Banner đầu trang */}
                  <div className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg ${isDarkMode ? 'bg-gradient-to-r from-[#0b132b] via-[#101c3d] to-[#0f2416] border-emerald-500/30' : 'bg-gradient-to-r from-emerald-50 to-amber-50 border-emerald-200'}`}>
                    <div>
                      <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                        <Crown className="w-5 h-5 text-amber-500" />
                        Quản Lý 3 Gói Phần Mềm & Gán Gói Theo Từng Cơ Sở
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-300 mt-1">
                        Giới hạn số sân, quyền mở Màn hình quầy POS & Kho Voucher được áp dụng trực tiếp cho từng Cơ sở sân đối tác.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href="/phan-mem#bang-gia"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Xem Trang Bảng Giá Công Khai
                      </a>
                    </div>
                  </div>

                  {/* 1. Cấu hình 3 Gói Dịch Vụ */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {goiDichVuList.map((g) => {
                      const isFeatured = Number(g.noi_bat) === 1;
                      return (
                        <div
                          key={g.id}
                          className={`rounded-2xl border p-5 flex flex-col justify-between shadow-lg transition-all ${
                            isFeatured
                              ? isDarkMode
                                ? 'bg-[#101c3d] border-emerald-500/50 ring-1 ring-emerald-500/30'
                                : 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-300'
                              : isDarkMode
                                ? 'bg-[#0b132b] border-emerald-900/40'
                                : 'bg-white border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500">
                                {g.ma_goi}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditGoiModal({ isOpen: true, data: { ...g } })}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
                              >
                                <Edit2 className="w-3 h-3" /> Chỉnh giá & giới hạn
                              </button>
                            </div>
                            <h4 className="text-base font-black">{g.ten_goi}</h4>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2">{g.mo_ta_ngan}</p>
                            <div className="mt-3 text-xl font-black text-emerald-500">
                              {Number(g.gia_thang || 0).toLocaleString('vi-VN')}đ
                              <span className="text-xs font-bold text-slate-400"> / tháng</span>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Số sân tối đa</span>
                                <span className="font-black">
                                  {g.so_san_toi_da ? `Tối đa ${g.so_san_toi_da} sân` : 'Không giới hạn'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Dashboard Chủ Sân & Doanh thu</span>
                                <span className={`font-black ${Number(g.co_dashboard_chu_san) === 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {Number(g.co_dashboard_chu_san) === 1 ? '✅ Có' : '❌ Không'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Màn hình quầy POS & Nhân viên</span>
                                <span className={`font-black ${Number(g.co_man_hinh_quay_pos) === 1 ? 'text-emerald-500' : 'text-slate-400'}`}>
                                  {Number(g.co_man_hinh_quay_pos) === 1 ? '✅ Đã mở' : '🔒 Khóa'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Kho Voucher & Khuyến mãi</span>
                                <span className={`font-black ${Number(g.co_voucher) === 1 ? 'text-emerald-500' : 'text-slate-400'}`}>
                                  {Number(g.co_voucher) === 1 ? '✅ Đã mở' : '🔒 Khóa'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 2. Danh sách Cơ sở đối tác và Gói phần mềm đang sử dụng */}
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 border-b border-slate-200/60 dark:border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-emerald-500" />
                          Danh Sách Cơ Sở Đối Tác & Gói Đang Áp Dụng ({filteredFacilities.length})
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Cấp gói mới, nâng cấp hoặc gia hạn thời gian sử dụng cho từng cơ sở cụ thể
                        </p>
                      </div>
                      <div className="relative w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={packageSearch}
                          onChange={(e) => setPackageSearch(e.target.value)}
                          placeholder="Tìm cơ sở, chủ sân, gói..."
                          className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs font-semibold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                        />
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                            <th className="p-3 font-black">Cơ sở sân</th>
                            <th className="p-3 font-black">Chủ sân</th>
                            <th className="p-3 font-black">Gói đang dùng</th>
                            <th className="p-3 font-black">Số sân (Dùng / Tối đa)</th>
                            <th className="p-3 font-black">Quyền POS & Voucher</th>
                            <th className="p-3 font-black">Hết hạn & Trạng thái</th>
                            <th className="p-3 font-black text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/40">
                          {filteredFacilities.length === 0 ? (
                            <tr><td colSpan={7} className="p-6 text-center text-slate-400">Không tìm thấy cơ sở đối tác nào.</td></tr>
                          ) : filteredFacilities.map((cs) => {
                            const overQuota = cs.so_san_toi_da && Number(cs.so_san_hien_tai) >= Number(cs.so_san_toi_da);
                            return (
                              <tr key={cs.ma_co_so} className="hover:bg-emerald-500/5">
                                <td className="p-3 font-black">
                                  {cs.ten_co_so}
                                  <div className="text-[11px] font-normal text-slate-400">{cs.tinh_thanh} • ID #{cs.ma_co_so}</div>
                                </td>
                                <td className="p-3">
                                  <div className="font-bold">{cs.ten_chu_san}</div>
                                  <div className="text-[11px] text-slate-400">{cs.sdt_chu_san || cs.email_chu_san || '—'}</div>
                                </td>
                                <td className="p-3">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                    <Crown className="w-3 h-3" /> {cs.ten_goi}
                                  </span>
                                </td>
                                <td className="p-3 font-bold">
                                  <span className={overQuota ? 'text-amber-500 font-black' : 'text-emerald-500 font-black'}>
                                    {cs.so_san_hien_tai}
                                  </span>
                                  <span className="text-slate-400"> / {cs.so_san_toi_da ? `${cs.so_san_toi_da} sân` : '∞ không giới hạn'}</span>
                                </td>
                                <td className="p-3 space-x-1 whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${Number(cs.co_man_hinh_quay_pos) === 1 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                                    POS: {Number(cs.co_man_hinh_quay_pos) === 1 ? 'Bật' : 'Khóa'}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${Number(cs.co_voucher) === 1 ? 'bg-purple-500/15 text-purple-400' : 'bg-slate-500/15 text-slate-400'}`}>
                                    Voucher: {Number(cs.co_voucher) === 1 ? 'Bật' : 'Khóa'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="font-mono text-[11px]">
                                    {cs.ngay_het_han_goi ? String(cs.ngay_het_han_goi).substring(0, 10) : 'Vĩnh viễn'}
                                  </div>
                                  <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                    cs.trang_thai_goi === 'HET_HAN'
                                      ? 'bg-rose-500/20 text-rose-400'
                                      : cs.trang_thai_goi === 'SAP_HET_HAN'
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : 'bg-emerald-500/20 text-emerald-400'
                                  }`}>
                                    {cs.trang_thai_goi === 'KHONG_GIOI_HAN' ? 'Không thời hạn'
                                      : cs.trang_thai_goi === 'HET_HAN' ? 'Đã hết hạn'
                                      : cs.trang_thai_goi === 'SAP_HET_HAN' ? 'Sắp hết hạn'
                                      : cs.trang_thai_goi === 'CHUA_GAN' ? 'Chưa gán gói'
                                      : 'Đang hiệu lực'}
                                  </span>
                                </td>
                                <td className="p-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => setAssignCoSoPackageModal({
                                      isOpen: true,
                                      coSo: cs,
                                      ma_goi_dich_vu: Number(cs.ma_goi_dich_vu || goiDichVuList[0]?.id || 1),
                                      so_thang: 1,
                                      gia_thuc_thu: '',
                                      ghi_chu: ''
                                    })}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] cursor-pointer shadow"
                                  >
                                    Cấp / Đổi gói
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3. Lịch sử Cấp / Gia Hạn Gói Cơ Sở */}
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 border-b border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                      <h3 className="text-sm font-black flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-cyan-400" />
                        Lịch Sử Cấp / Gia Hạn Gói Phần Mềm ({adminPackageHistory.length})
                      </h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                            <th className="p-3 font-black">Thời gian</th>
                            <th className="p-3 font-black">Cơ sở sân</th>
                            <th className="p-3 font-black">Gói áp dụng</th>
                            <th className="p-3 font-black">Thời hạn</th>
                            <th className="p-3 font-black">Số tiền thu</th>
                            <th className="p-3 font-black">Ghi chú</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/40">
                          {adminPackageHistory.length === 0 ? (
                            <tr><td colSpan={6} className="p-6 text-center text-slate-400">Chưa có giao dịch cấp / gia hạn gói nào.</td></tr>
                          ) : adminPackageHistory.map((h) => (
                            <tr key={h.id} className="hover:bg-emerald-500/5">
                              <td className="p-3 font-mono text-[11px]">{String(h.ngay_tao || '').substring(0, 16)}</td>
                              <td className="p-3 font-bold">{h.ten_co_so}</td>
                              <td className="p-3 font-black text-emerald-500">{h.ten_goi}</td>
                              <td className="p-3">
                                {Number(h.so_thang) === 0 ? 'Vĩnh viễn' : `${h.so_thang} tháng`}
                                {h.den_ngay && <div className="text-[10px] text-slate-400">Đến: {String(h.den_ngay).substring(0, 10)}</div>}
                              </td>
                              <td className="p-3 font-black text-amber-500">{Number(h.so_tien || 0).toLocaleString('vi-VN')} đ</td>
                              <td className="p-3 text-slate-400">{h.ghi_chu || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Modal Chỉnh Sửa Cấu Hình Gói Dịch Vụ */}
                  {editGoiModal.isOpen && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <form
                        onSubmit={handleSaveGoiDichVu}
                        className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                          <h4 className="text-base font-black flex items-center gap-2">
                            <Crown className="w-5 h-5 text-amber-500" /> Chỉnh Sửa {editGoiModal.data.ten_goi}
                          </h4>
                          <button type="button" onClick={() => setEditGoiModal({ isOpen: false, data: {} })} className="p-1 rounded-lg hover:bg-slate-200/20 cursor-pointer">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="font-bold block mb-1">Tên gói</label>
                            <input
                              type="text"
                              required
                              value={editGoiModal.data.ten_goi || ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, ten_goi: e.target.value } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Giá thuê / tháng (VNĐ)</label>
                            <input
                              type="number"
                              min={0}
                              required
                              value={editGoiModal.data.gia_thang ?? 0}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, gia_thang: e.target.value } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Số sân tối đa (để trống = ∞)</label>
                            <input
                              type="number"
                              min={1}
                              placeholder="Không giới hạn"
                              value={editGoiModal.data.so_san_toi_da ?? ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, so_san_toi_da: e.target.value ? Number(e.target.value) : null } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div className="flex flex-col justify-center gap-2 pt-2">
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_man_hinh_quay_pos) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_man_hinh_quay_pos: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở Màn hình quầy POS & Nhân viên
                            </label>
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_voucher) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_voucher: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở Kho Voucher & Khuyến mãi
                            </label>
                          </div>
                        </div>
                        <div className="text-xs">
                          <label className="font-bold block mb-1">Mô tả ngắn</label>
                          <textarea
                            rows={2}
                            value={editGoiModal.data.mo_ta_ngan || ''}
                            onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, mo_ta_ngan: e.target.value } }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button type="button" onClick={() => setEditGoiModal({ isOpen: false, data: {} })} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-500/20 cursor-pointer">Hủy</button>
                          <button type="submit" disabled={editGoiModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer">
                            {editGoiModal.isSaving ? 'Đang lưu...' : 'Lưu Cấu Hình Gói'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Modal Cấp / Đổi / Gia Hạn Gói Cho Cơ Sở */}
                  {assignCoSoPackageModal.isOpen && assignCoSoPackageModal.coSo && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <form
                        onSubmit={handleAssignCoSoPackage}
                        className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                          <h4 className="text-base font-black flex items-center gap-2">
                            <Crown className="w-5 h-5 text-amber-500" /> Cấp / Đổi Gói Cho Cơ Sở
                          </h4>
                          <button
                            type="button"
                            onClick={() => setAssignCoSoPackageModal((p) => ({ ...p, isOpen: false, coSo: null }))}
                            className="p-1 rounded-lg hover:bg-slate-200/20 cursor-pointer"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <div className={`p-3 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                          <div className="font-black text-sm">{assignCoSoPackageModal.coSo.ten_co_so}</div>
                          <div className="text-slate-400 mt-0.5">
                            Chủ sân: {assignCoSoPackageModal.coSo.ten_chu_san} • Đang có {assignCoSoPackageModal.coSo.so_san_hien_tai} sân
                          </div>
                        </div>
                        <div className="space-y-3 text-xs">
                          <div>
                            <label className="font-bold block mb-1">Chọn Gói Phần Mềm</label>
                            <select
                              value={assignCoSoPackageModal.ma_goi_dich_vu}
                              onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, ma_goi_dich_vu: Number(e.target.value) }))}
                              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            >
                              {goiDichVuList.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.ten_goi} ({Number(g.gia_thang || 0).toLocaleString('vi-VN')}đ/tháng)
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="font-bold block mb-1">Thời hạn gia hạn</label>
                              <select
                                value={assignCoSoPackageModal.so_thang}
                                onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, so_thang: Number(e.target.value) }))}
                                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              >
                                <option value={1}>1 tháng</option>
                                <option value={3}>3 tháng</option>
                                <option value={6}>6 tháng</option>
                                <option value={12}>12 tháng</option>
                                <option value={0}>Không giới hạn (Vĩnh viễn)</option>
                              </select>
                            </div>
                            <div>
                              <label className="font-bold block mb-1">Số tiền thực thu (VNĐ)</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="Mặc định theo giá gói"
                                value={assignCoSoPackageModal.gia_thuc_thu}
                                onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, gia_thuc_thu: e.target.value }))}
                                className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Ghi chú thanh toán / cấp gói</label>
                            <input
                              type="text"
                              placeholder="VD: Chuyển khoản gia hạn Gói 2..."
                              value={assignCoSoPackageModal.ghi_chu}
                              onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, ghi_chu: e.target.value }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setAssignCoSoPackageModal((p) => ({ ...p, isOpen: false, coSo: null }))}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-500/20 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={assignCoSoPackageModal.isSaving}
                            className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          >
                            {assignCoSoPackageModal.isSaving ? 'Đang xử lý...' : 'Xác Nhận Cấp Gói'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* =================================================================
                TAB CHỦ SÂN: THÔNG TIN CƠ SỞ SÂN CỦA TÔI (CO_SO_CUA_TOI)
                ================================================================= */}
            {activeTab === 'CO_SO_CUA_TOI' && coSoEditForm && (
              <div className="max-w-3xl space-y-6 animate-fade-in">
                {activeOwnerCoSo && (
                  <div className={`rounded-2xl border p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    activeOwnerPkgExpired
                      ? isDarkMode ? 'bg-rose-950/25 border-rose-500/40' : 'bg-rose-50 border-rose-300'
                      : isDarkMode ? 'bg-[#0b132b] border-amber-500/30' : 'bg-amber-50/70 border-amber-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span className="text-sm font-black">
                          {activeOwnerLostPkg ? 'Đã mất gói phần mềm (Hết hạn gia hạn)' : (activeOwnerCoSo.ten_goi || 'Chưa có gói')}
                        </span>
                        {activeOwnerPkgExpired && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                            CẦN GIA HẠN
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {activeOwnerCoSo.ngay_het_han_goi
                          ? `Hạn dùng: ${String(activeOwnerCoSo.ngay_het_han_goi).substring(0, 10)} • `
                          : ''}
                        Số dư Ví Thu Hộ hiện tại:{' '}
                        <strong className="text-emerald-400">{Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ</strong>
                      </div>
                      <label className="inline-flex items-center gap-2 text-[11px] font-bold pt-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Number(activeOwnerCoSo.tu_dong_gia_han ?? 1) === 1}
                          disabled={ownerPackageModal.isTogglingAutoRenew}
                          onChange={(e) => handleToggleAutoRenew(e.target.checked)}
                          className="rounded border-slate-600 accent-emerald-500"
                        />
                        <span>Tự động gia hạn bằng Số dư Thu Hộ khi tới ngày hết hạn (nếu thiếu tiền sẽ mất gói)</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal()}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg shrink-0 cursor-pointer"
                    >
                      <Crown className="w-4 h-4" />
                      <span>{activeOwnerPkgExpired ? 'Gia Hạn / Mua Lại Gói' : 'Gia Hạn / Nâng Cấp Gói'}</span>
                    </button>
                  </div>
                )}
                <form onSubmit={handleSaveCoSoInfo} className={`rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between border-b border-slate-800/40 pb-3">
                    <div>
                      <h3 className="text-base font-black">
                        {coSoEditForm.id ? 'Hồ Sơ Cơ Sở Thể Thao' : 'Đăng Ký Cơ Sở Thể Thao Đầu Tiên'}
                      </h3>
                      <p className="text-xs text-slate-400">Thông tin hiển thị trực tiếp trên Bản Đồ & Trang Đặt Sân cho khách hàng</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${
                      coSoEditForm.id ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {coSoEditForm.id ? '✅ Đối tác Đặt Online' : '🆕 Chưa có cơ sở'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-bold mb-1">Tên cơ sở sân *</label>
                      <input type="text" required value={coSoEditForm.ten_co_so || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, ten_co_so: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Hotline cơ sở *</label>
                      <input type="text" value={coSoEditForm.so_dien_thoai || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, so_dien_thoai: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-bold mb-1">Địa chỉ chi tiết *</label>
                      <input type="text" required value={coSoEditForm.dia_chi || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, dia_chi: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Quận / Huyện</label>
                      <input type="text" value={coSoEditForm.quan_huyen || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, quan_huyen: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tỉnh / Thành phố</label>
                      <input type="text" value={coSoEditForm.tinh_thanh || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, tinh_thanh: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div className="md:col-span-2 p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
                      <div>
                        <label className="block font-black text-emerald-400 text-xs uppercase">⏰ Thời Gian Cơ Sở Hoạt Động Trong Ngày</label>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Quy định khung giờ khách được phép đặt lịch tại cơ sở của bạn (ví dụ: 06:00 → 21:00 thì khách đặt 2 tiếng cuối lúc 19:00, đặt 1 tiếng cuối lúc 20:00).
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold mb-1">Giờ mở cửa *</label>
                          <select
                            value={coSoEditForm.gio_mo_cua || '06:00'}
                            onChange={(e) => setCoSoEditForm({ ...coSoEditForm, gio_mo_cua: e.target.value })}
                            className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                          >
                            {TIME_OPTIONS_24H.filter((t) => t !== '24:00').map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Giờ đóng cửa *</label>
                          <select
                            value={coSoEditForm.gio_dong_cua || '23:00'}
                            onChange={(e) => setCoSoEditForm({ ...coSoEditForm, gio_dong_cua: e.target.value })}
                            className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                          >
                            {TIME_OPTIONS_24H.filter((t) => t !== '00:00').map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {(() => {
                        const openStr = coSoEditForm.gio_mo_cua || '06:00';
                        const closeStr = coSoEditForm.gio_dong_cua || '23:00';
                        const [ch, cm] = (closeStr === '24:00' ? '24:00' : closeStr).split(':').map(Number);
                        const closeMin = ch * 60 + (cm || 0);
                        const last2hMin = Math.max(0, closeMin - 120);
                        const last1hMin = Math.max(0, closeMin - 60);
                        const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
                        return (
                          <div className="text-[11px] font-bold text-emerald-500">
                            ✓ Hoạt động {openStr} – {closeStr}: Ca 2 tiếng cuối bắt đầu lúc {fmtMin(last2hMin)} ({fmtMin(last2hMin)}→{closeStr}), ca 1 tiếng cuối bắt đầu lúc {fmtMin(last1hMin)} ({fmtMin(last1hMin)}→{closeStr}).
                          </div>
                        );
                      })()}
                    </div>
                    <LocationPickerMap
                      viDo={coSoEditForm.vi_do}
                      kinhDo={coSoEditForm.kinh_do}
                      diaChi={coSoEditForm.dia_chi}
                      quanHuyen={coSoEditForm.quan_huyen}
                      tinhThanh={coSoEditForm.tinh_thanh}
                      tenCoSo={coSoEditForm.ten_co_so}
                      isDarkMode={isDarkMode}
                      apiBase={API_BASE}
                      onChange={(lat, lng) => setCoSoEditForm((prev: any) => ({ ...prev, vi_do: lat, kinh_do: lng }))}
                    />
                    <div className="md:col-span-2">
                      <label className="block font-bold mb-1">Mô tả giới thiệu</label>
                      <textarea rows={3} value={coSoEditForm.mo_ta || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, mo_ta: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <button type="submit" disabled={isSavingCoSo} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 cursor-pointer">
                      <Save className="w-4 h-4" />
                      <span>{isSavingCoSo ? 'Đang lưu...' : (coSoEditForm.id ? 'Lưu Thông Tin Cơ Sở' : 'Tạo Cơ Sở Mới')}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =================================================================
                TAB CHỦ SÂN: KHÁCH HÀNG ĐẶT SÂN (KHACH_HANG_SAN)
                ================================================================= */}
            {activeTab === 'KHACH_HANG_SAN' && (
              <div className="space-y-4 animate-fade-in">
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black">
                        Khách Hàng Đã Đặt Sân Tại Cơ Sở
                        {selectedOwnerCoSoId && ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ten_co_so
                          ? ` — ${ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ten_co_so}`
                          : ''}
                      </h3>
                      <p className="text-xs text-slate-400">Hiển thị những khách hàng đã đặt sân ở cơ sở đang chọn (chỉ xem, quyền thêm/sửa tài khoản khách hàng thuộc Dashboard Admin)</p>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerSearchKeyword}
                        onChange={(e) => setCustomerSearchKeyword(e.target.value)}
                        placeholder="Tìm tên, SĐT, email..."
                        className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Khách hàng</th>
                          <th className="p-3 font-black">Số điện thoại</th>
                          <th className="p-3 font-black">Email</th>
                          <th className="p-3 font-black text-center">Số đơn đặt</th>
                          <th className="p-3 font-black text-right">Tổng chi tiêu</th>
                          <th className="p-3 font-black text-right">Đặt gần nhất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {chuSanCustomers
                          .filter((c) => !customerSearchKeyword.trim() ||
                            (c.ho_ten || '').toLowerCase().includes(customerSearchKeyword.toLowerCase()) ||
                            (c.so_dien_thoai || '').includes(customerSearchKeyword) ||
                            (c.email || '').toLowerCase().includes(customerSearchKeyword.toLowerCase()))
                          .map((c) => (
                            <tr key={c.id} className="hover:bg-emerald-500/5">
                              <td className="p-3 font-bold flex items-center gap-2.5">
                                {c.anh_dai_dien ? (
                                  <img src={c.anh_dai_dien} alt={c.ho_ten} className="w-7 h-7 rounded-full object-cover" />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black">
                                    {(c.ho_ten || 'K').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span>{c.ho_ten}</span>
                              </td>
                              <td className="p-3 font-mono">{c.so_dien_thoai || '—'}</td>
                              <td className="p-3 text-slate-400">{c.email || '—'}</td>
                              <td className="p-3 text-center font-black">{c.so_don_dat}</td>
                              <td className="p-3 text-right font-black text-emerald-400">{Number(c.tong_chi_tieu || 0).toLocaleString('vi-VN')} đ</td>
                              <td className="p-3 text-right font-mono text-slate-400">{c.lan_dat_gan_nhat ? String(c.lan_dat_gan_nhat).substring(0, 10) : '—'}</td>
                            </tr>
                          ))}
                        {chuSanCustomers.length === 0 && (
                          <tr><td colSpan={6} className="p-8 text-center text-slate-400">Chưa có khách hàng nào đặt sân tại cơ sở này.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB TÀI CHÍNH CHỦ SÂN: TÀI KHOẢN NGÂN HÀNG & ĐỐI SOÁT RÚT TIỀN
                ================================================================= */}
            {activeTab === 'DOI_SOAT_RUT_TIEN' && (
              <div className="space-y-6 animate-fade-in">
                {/* KPI SỐ DƯ & KÊNH THU */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-blue-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-blue-400">Tiền Về Trực Tiếp Chủ Sân</div>
                    <div className="text-xl font-black mt-1">{Number(payoutOverview.summary.doanh_thu_truc_tiep || 0).toLocaleString('vi-VN')} đ</div>
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-emerald-400">Số Dư Thu Hộ Khả Dụng</div>
                    <div className="text-xl font-black text-emerald-400 mt-1">{Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">{payoutOverview.summary.so_giao_dich_chua_rut || 0} giao dịch Sàn thu hộ chưa rút</div>
                    {portalMode === 'CHU_SAN' && activeOwnerCoSo && (
                      <button
                        type="button"
                        onClick={() => openOwnerPackageModal()}
                        className="mt-2.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Crown className="w-3 h-3" />
                        <span>Gia hạn gói bằng Số dư / QR</span>
                      </button>
                    )}
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-amber-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-amber-400">Đang Chờ Chi Trả</div>
                    <div className="text-xl font-black text-amber-400 mt-1">{Number(payoutOverview.summary.dang_cho_chi_tra || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">Yêu cầu rút đang chờ chuyển khoản</div>
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-purple-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-purple-400">Đã Chi Trả Về Ngân Hàng</div>
                    <div className="text-xl font-black mt-1">{Number(payoutOverview.summary.da_chi_tra || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">Tổng phí sàn: {Number(payoutOverview.summary.tong_phi_san || 0).toLocaleString('vi-VN')} đ</div>
                  </div>
                </div>

                {/* PHẦN DÀNH CHO CHỦ SÂN: CẤU HÌNH NGÂN HÀNG & CHẾ ĐỘ NHẬN TIỀN + TẠO LỆNH RÚT */}
                {portalMode === 'CHU_SAN' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form onSubmit={handleSavePaymentConfig} className={`lg:col-span-7 rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                      <div className="border-b border-slate-800/40 pb-3">
                        <h3 className="text-base font-black flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-emerald-500" /> Tài Khoản Ngân Hàng Nhận Tiền
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Thanh toán online được thu hộ qua Sport247; số dư có thể rút về tài khoản ngân hàng bên dưới.
                        </p>
                      </div>

                      <div className={`rounded-2xl border p-3.5 text-xs ${isDarkMode ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                        <div className="font-black text-emerald-400">🛡️ Thanh toán trực tuyến qua Sport247</div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Khách thanh toán qua cổng thu hộ của Sàn. Tiền được ghi nhận vào ví thu hộ để Chủ sân gửi yêu cầu rút.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="sm:col-span-2">
                          <label className="block font-bold mb-1">Ngân hàng nhận tiền *</label>
                          <select
                            value={paymentConfigForm.ma_bin_ngan_hang || ''}
                            onChange={(e) => {
                              const bin = e.target.value;
                              const b = bankList.find((x) => String(x.bin) === String(bin));
                              setPaymentConfigForm((p: any) => ({
                                ...p,
                                ma_bin_ngan_hang: bin,
                                ten_ngan_hang: b ? `${b.shortName} - ${b.name}` : p.ten_ngan_hang
                              }));
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          >
                            <option value="">-- Chọn ngân hàng Việt Nam (VietQR) --</option>
                            {bankList.map((b) => (
                              <option key={b.bin || b.code} value={b.bin}>
                                {b.shortName} ({b.code}) - {b.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Số tài khoản nhận tiền *</label>
                          <input
                            type="text"
                            value={paymentConfigForm.so_tai_khoan || ''}
                            onChange={(e) => setPaymentConfigForm((p: any) => ({ ...p, so_tai_khoan: e.target.value }))}
                            placeholder="VD: 0123456789"
                            className={`w-full px-3 py-2 rounded-xl border font-mono outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Tên chủ tài khoản (Không dấu) *</label>
                          <input
                            type="text"
                            value={paymentConfigForm.ten_chu_tai_khoan || ''}
                            onChange={(e) => setPaymentConfigForm((p: any) => ({ ...p, ten_chu_tai_khoan: e.target.value.toUpperCase() }))}
                            placeholder="VD: NGUYEN VAN A"
                            className={`w-full px-3 py-2 rounded-xl border uppercase outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          disabled={isSavingPaymentCfg}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>{isSavingPaymentCfg ? 'Đang lưu...' : 'Lưu Tài Khoản Ngân Hàng'}</span>
                        </button>
                      </div>
                    </form>

                    {/* Cột phải: Gửi Yêu Cầu Rút Tiền từ Ví Thu Hộ Sàn */}
                    <div className={`lg:col-span-5 rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                      <div className="border-b border-slate-800/40 pb-3">
                        <h3 className="text-base font-black flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-emerald-500" /> Rút Tiền Từ Ví Thu Hộ Sàn
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Chuyển số dư Sàn đã thu hộ về đúng tài khoản ngân hàng của cơ sở bạn.
                        </p>
                      </div>
                      <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                        <div className="text-xs text-slate-400 font-bold">Số dư có thể rút ngay:</div>
                        <div className="text-2xl font-black text-emerald-400 mt-1">
                          {Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ
                        </div>
                        <div className="text-[11px] text-slate-400 mt-2 space-y-0.5">
                          <div>Ngân hàng nhận: <b>{paymentConfigForm.ten_ngan_hang || 'Chưa cấu hình'}</b></div>
                          <div>Số TK: <b className="font-mono">{paymentConfigForm.so_tai_khoan || '—'}</b> • <b>{paymentConfigForm.ten_chu_tai_khoan || '—'}</b></div>
                        </div>
                      </div>
                      <div className="text-xs">
                        <label className="block font-bold mb-1">Ghi chú cho Admin (tùy chọn)</label>
                        <input
                          type="text"
                          value={payoutNote}
                          onChange={(e) => setPayoutNote(e.target.value)}
                          placeholder="VD: Rút doanh thu đặt sân tuần này..."
                          className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleCreatePayoutRequest}
                        disabled={isCreatingPayoutReq || Number(payoutOverview.summary.so_du_kha_dung || 0) <= 0}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>{isCreatingPayoutReq ? 'Đang gửi...' : 'Gửi Yêu Cầu Rút Tiền Về Ngân Hàng'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* BẢNG YÊU CẦU RÚT TIỀN / CHI TRẢ (CHUNG CHO CẢ CHỦ SÂN & ADMIN) */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black">
                        {portalMode === 'ADMIN' ? 'Danh Sách Yêu Cầu Rút Tiền & Chi Trả Chủ Sân' : 'Lịch Sử Yêu Cầu Rút Tiền Về Ngân Hàng'}
                      </h3>
                      <p className="text-xs text-slate-400">Theo dõi toàn bộ lệnh đối soát và chuyển khoản chi trả từ Sàn về tài khoản Chủ sân</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => loadPaymentAndPayoutData()}
                      className="px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Làm mới
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-slate-900/70 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                          <th className="p-3">Mã / Ngày</th>
                          <th className="p-3">Chủ Sân & Cơ Sở</th>
                          <th className="p-3">Tài Khoản Nhận Tiền</th>
                          <th className="p-3 text-right">Thực Nhận</th>
                          <th className="p-3 text-center">Trạng Thái</th>
                          {portalMode === 'ADMIN' && <th className="p-3 text-right">Thao Tác</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/30">
                        {payoutOverview.requests.map((yc) => (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3">
                              <div className="font-black">#YCRT-{yc.id}</div>
                              <div className="text-[11px] text-slate-400">{yc.ngay_tao ? new Date(yc.ngay_tao).toLocaleDateString('vi-VN') : ''}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold">{yc.ten_chu_san || `Chủ sân #${yc.ma_chu_san}`}</div>
                              <div className="text-[11px] text-slate-400">{yc.ten_co_so || 'Tất cả cơ sở'}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold">{yc.ten_ngan_hang}</div>
                              <div className="font-mono text-emerald-400">{yc.so_tai_khoan} • {yc.ten_chu_tai_khoan}</div>
                            </td>
                            <td className="p-3 text-right">
                              <div className="font-black text-emerald-400">{Number(yc.so_tien_rut || 0).toLocaleString('vi-VN')} đ</div>
                              {Number(yc.phi_san || 0) > 0 && (
                                <div className="text-[10px] text-slate-400">Phí sàn: {Number(yc.phi_san).toLocaleString('vi-VN')} đ</div>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                                yc.trang_thai === 'DA_CHUYEN_KHOAN'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : yc.trang_thai === 'TU_CHOI'
                                    ? 'bg-rose-500/20 text-rose-400'
                                    : 'bg-amber-500/20 text-amber-400'
                              }`}>
                                {yc.trang_thai === 'DA_CHUYEN_KHOAN' ? '✅ Đã Chuyển Khoản' : yc.trang_thai === 'TU_CHOI' ? '❌ Từ Chối' : '⏳ Chờ Chi Trả'}
                              </span>
                              {yc.ma_giao_dich_chi && (
                                <div className="text-[10px] font-mono text-slate-400 mt-1">GD: {yc.ma_giao_dich_chi}</div>
                              )}
                            </td>
                            {portalMode === 'ADMIN' && (
                              <td className="p-3 text-right">
                                {yc.trang_thai === 'CHO_DUYET' ? (
                                  <button
                                    type="button"
                                    onClick={() => setPayoutProcessModal({ isOpen: true, item: yc, ma_giao_dich_chi: '', ghi_chu_admin: '' })}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5" /> Quét QR & Chi Trả
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">{yc.ngay_xu_ly ? new Date(yc.ngay_xu_ly).toLocaleDateString('vi-VN') : 'Đã xử lý'}</span>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                        {payoutOverview.requests.length === 0 && (
                          <tr><td colSpan={portalMode === 'ADMIN' ? 6 : 5} className="p-8 text-center text-slate-400">Chưa có yêu cầu rút tiền nào.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* BẢNG CẤU HÌNH THANH TOÁN TỪNG CƠ SỞ (CHỈ ADMIN XEM & ĐIỀU CHỈNH PHÍ SÀN) */}
                {portalMode === 'ADMIN' && (
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 border-b border-slate-800/40">
                      <h3 className="text-sm font-black">Cấu Hình Kênh Nhận Tiền & Ngân Hàng Các Cơ Sở Đối Tác</h3>
                      <p className="text-xs text-slate-400">Theo dõi tài khoản ngân hàng nhận tiền và điều chỉnh % phí sàn cho từng cơ sở</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-slate-900/70 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                            <th className="p-3">Cơ Sở Thể Thao</th>
                            <th className="p-3">Chủ Sân</th>
                            <th className="p-3">Chế Độ Thu Tiền</th>
                            <th className="p-3">Tài Khoản Ngân Hàng</th>
                            <th className="p-3 text-right">Phí Sàn (%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                          {adminCoSoPayConfigs.map((cfg) => (
                            <tr key={cfg.ma_co_so} className="hover:bg-emerald-500/5">
                              <td className="p-3">
                                <div className="font-bold">{cfg.ten_co_so}</div>
                                <div className="text-[11px] text-slate-400">{cfg.tinh_thanh}</div>
                              </td>
                              <td className="p-3">{cfg.ten_chu_san || '—'}</td>
                              <td className="p-3">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                                  cfg.che_do_thanh_toan === 'PAYOS_RIENG'
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-emerald-500/20 text-emerald-400'
                                }`}>
                                  {cfg.che_do_thanh_toan === 'PAYOS_RIENG'
                                    ? '⚠️ PayOS riêng cũ (đã ngừng)'
                                    : '🛡️ Thu Hộ Sàn'}
                                </span>
                              </td>
                              <td className="p-3">
                                {cfg.so_tai_khoan ? (
                                  <div>
                                    <div className="font-bold">{cfg.ten_ngan_hang}</div>
                                    <div className="font-mono text-emerald-400">{cfg.so_tai_khoan} • {cfg.ten_chu_tai_khoan}</div>
                                  </div>
                                ) : (
                                  <span className="italic text-slate-400">Chưa khai báo STK</span>
                                )}
                              </td>
                              <td className="p-3 text-right">
                                <select
                                  value={Number(cfg.ty_le_phi_san || 0)}
                                  onChange={(e) => handleAdminUpdateFeePercent(cfg, Number(e.target.value))}
                                  className={`px-2 py-1 rounded-lg border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                                >
                                  {[0, 2, 3, 5, 8, 10].map((fee) => (
                                    <option key={fee} value={fee}>{fee}%</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* =================================================================
                TAB OPENAPI: TÀI LIỆU TOÀN BỘ API DỰ ÁN (SWAGGER UI)
                ================================================================= */}
            {activeTab === 'OPENAPI' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                <SwaggerApiDocs
                  standalone={false}
                  onBackToDashboard={() => setActiveTab('OVERVIEW')}
                  isDarkMode={isDarkMode}
                />
              </div>
            )}

            {/* =================================================================
                TAB 1: TỔNG QUAN & DASHBOARD
                ================================================================= */}
            {activeTab === 'OVERVIEW' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                {portalMode === 'CHU_SAN' && ownerCoSoList.length === 0 && (
                  <div className={`p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg ${
                    isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-100' : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}>
                    <div>
                      <div className="text-sm font-black">👋 Chào mừng Chủ Sân mới! Tài khoản của bạn chưa liên kết cơ sở sân bóng nào.</div>
                      <p className="text-xs opacity-80 mt-1">
                        Toàn bộ số liệu của bạn hiện là 0. Hãy tạo cơ sở đầu tiên tại <b>Cơ Sở Của Tôi</b> hoặc nhận quyền cơ sở có sẵn từ <b>Bản Đồ</b>.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveTab('CO_SO_CUA_TOI')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                      >
                        🏟️ Tạo Cơ Sở Ngay
                      </button>
                      <a
                        href="/ban-do"
                        className="px-4 py-2 rounded-xl border border-amber-500/40 text-xs font-bold hover:bg-amber-500/10"
                      >
                        🗺️ Nhận Quyền Sân
                      </a>
                    </div>
                  </div>
                )}

                {/* 1. 3 THẺ CHỈ SỐ TỔNG QUAN (STAT CARDS) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full mb-6">
                  <div className={`w-full p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">DOANH THU HÔM NAY</span>
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
                        <DollarSign className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <h3 className="text-2xl xl:text-3xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight mt-3">
                      {kpiStats.totalRevenue.toLocaleString('vi-VN')} <span className="text-base font-bold">đ</span>
                    </h3>
                  </div>

                  <div className={`w-full p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">TỔNG ĐƠN ĐẶT SÂN</span>
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
                        <Flame className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <h3 className="text-2xl xl:text-3xl font-black text-[#0f172a] dark:text-white tracking-tight mt-3">
                      {kpiStats.totalOrders} <span className="text-base font-bold">Đơn</span>
                    </h3>
                    <div className="mt-2 text-xs font-bold text-[#1e293b] dark:text-slate-300">
                      <span className="text-emerald-900 dark:text-emerald-300 font-black bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded mr-1">Đã cọc: {bookingList.filter(b => (b.tien_coc_da_tra || 0) > 0).length}</span> đang hoạt động
                    </div>
                  </div>

                  <div className={`w-full p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">SÂN ĐANG ĐÁ</span>
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
                        <Activity className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <h3 className="text-2xl xl:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight mt-3">
                      {kpiStats.activeCourtsCount} <span className="text-base font-bold">Sân</span>
                    </h3>
                    <div className="mt-2 text-xs font-bold text-[#1e293b] dark:text-slate-300">
                      <span className="text-emerald-900 dark:text-emerald-300 font-black bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded mr-1">
                        Sẵn sàng: {Math.max(0, courtList.filter(c => c.trang_thai === 'SAN_SANG').length - kpiStats.activeCourtsCount)} sân
                      </span>
                    </div>
                  </div>
                </div>

                {/* =================================================================
                    2. KHỐI BIỂU ĐỒ DOANH THU & TOP DỊCH VỤ BÁN CHẠY (GRID 1 CỘT MOBILE / 3 CỘT PC)
                    ================================================================= */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full mb-6 min-w-0">

                  {/* -------------------------------------------------------------
                      WIDGET 1: BIỂU ĐỒ DOANH THU (2 CỘT PC, 1 CỘT MOBILE)
                      ------------------------------------------------------------- */}
                  <div className={`lg:col-span-2 w-full min-w-0 p-4 sm:p-6 rounded-2xl border transition-all shadow-xl flex flex-col justify-between ${isDarkMode ? 'bg-[#101c3d] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                    }`}>
                    {/* Header Widget 1 */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-emerald-900/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <BarChart3 className="w-4 h-4 stroke-[2.5]" />
                          </div>
                          <h3 className="font-black text-base text-[#0f172a] dark:text-white">
                            Biểu Đồ Doanh Thu
                          </h3>
                        </div>
                      </div>

                      {/* Controls: Chọn Ngày / Tuần / Tháng & Chọn Cột / Đường */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Period Tabs */}
                        <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs font-bold">
                          {(['NGAY', 'TUAN', 'THANG'] as const).map((p) => (
                            <button
                              key={p}
                              onClick={() => setRevenuePeriod(p)}
                              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${revenuePeriod === p
                                ? 'bg-emerald-600 text-white shadow-sm font-black'
                                : 'text-slate-600 dark:text-slate-400 hover:text-emerald-500'
                                }`}
                            >
                              {p === 'NGAY' ? 'Ngày' : p === 'TUAN' ? 'Tuần' : 'Tháng'}
                            </button>
                          ))}
                        </div>

                        {/* Chart Type Toggle */}
                        <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs">
                          <button
                            onClick={() => setRevenueChartType('BAR')}
                            title="Biểu đồ cột"
                            className={`p-1.5 rounded-lg transition-all cursor-pointer ${revenueChartType === 'BAR' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-emerald-500'
                              }`}
                          >
                            <BarChart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setRevenueChartType('LINE')}
                            title="Biểu đồ đường"
                            className={`p-1.5 rounded-lg transition-all cursor-pointer ${revenueChartType === 'LINE' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-emerald-500'
                              }`}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Summary Sub-header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 my-4 p-3 rounded-xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950/60">
                      <div>
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 font-medium block uppercase">
                          Tổng doanh thu ({revenuePeriod === 'NGAY' ? '7 ngày' : revenuePeriod === 'TUAN' ? '4 tuần' : '12 tháng'}):
                        </span>
                        <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                          {revenueAnalytics.reduce((sum, item) => sum + item.tongTien, 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-bold">
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block shadow-sm"></span>
                          <span className="text-slate-700 dark:text-slate-300">Tiền sân: <strong className="font-mono text-emerald-600 dark:text-emerald-400">{revenueAnalytics.reduce((sum, item) => sum + item.tienSan, 0).toLocaleString('vi-VN')} đ</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block shadow-sm"></span>
                          <span className="text-slate-700 dark:text-slate-300">Dịch vụ: <strong className="font-mono text-amber-500">{revenueAnalytics.reduce((sum, item) => sum + item.tienDichVu, 0).toLocaleString('vi-VN')} đ</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* SVG Chart Render Area */}
                    <div className="relative w-full h-64 pt-2">
                      {(() => {
                        const maxVal = Math.max(...revenueAnalytics.map(d => d.tongTien), 100000);
                        const dataLen = revenueAnalytics.length;
                        const svgWidth = 600;
                        const svgHeight = 220;
                        const padLeft = 45;
                        const padBottom = 30;
                        const padTop = 15;
                        const padRight = 15;

                        const chartW = svgWidth - padLeft - padRight;
                        const chartH = svgHeight - padTop - padBottom;

                        // Grid steps
                        const ySteps = [0, 0.33, 0.66, 1];

                        return (
                          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full overflow-visible">
                            {/* Horizontal Grid lines */}
                            {ySteps.map((step, sIdx) => {
                              const y = padTop + chartH * (1 - step);
                              const val = Math.round(maxVal * step);
                              return (
                                <g key={sIdx}>
                                  <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={svgWidth - padRight}
                                    y2={y}
                                    stroke={isDarkMode ? '#064e3b' : '#e2e8f0'}
                                    strokeDasharray="4 4"
                                    strokeWidth="1"
                                  />
                                  <text
                                    x={padLeft - 8}
                                    y={y + 3}
                                    textAnchor="end"
                                    fontSize="9"
                                    fill={isDarkMode ? '#6ee7b7' : '#64748b'}
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                  >
                                    {val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                                  </text>
                                </g>
                              );
                            })}

                            {/* BAR CHART MODE */}
                            {revenueChartType === 'BAR' && (
                              <g>
                                {revenueAnalytics.map((item, idx) => {
                                  const colWidth = chartW / dataLen;
                                  const barWidth = Math.min(32, colWidth * 0.65);
                                  const x = padLeft + idx * colWidth + (colWidth - barWidth) / 2;

                                  const totalHeight = (item.tongTien / maxVal) * chartH;
                                  const pitchHeight = (item.tienSan / maxVal) * chartH;
                                  const serviceHeight = totalHeight - pitchHeight;

                                  const yTotal = padTop + chartH - totalHeight;
                                  const yPitch = padTop + chartH - pitchHeight;
                                  const isHovered = hoveredBarIndex === idx;

                                  return (
                                    <g
                                      key={idx}
                                      onMouseEnter={() => setHoveredBarIndex(idx)}
                                      onMouseLeave={() => setHoveredBarIndex(null)}
                                      className="cursor-pointer transition-opacity"
                                      opacity={hoveredBarIndex !== null && !isHovered ? 0.45 : 1}
                                    >
                                      {/* Background column highlight on hover */}
                                      {isHovered && (
                                        <rect
                                          x={padLeft + idx * colWidth + 2}
                                          y={padTop}
                                          width={colWidth - 4}
                                          height={chartH}
                                          fill={isDarkMode ? '#E0B341' : '#274F9D'}
                                          opacity="0.08"
                                          rx="8"
                                        />
                                      )}

                                      {/* Service Bar (Top portion) */}
                                      {serviceHeight > 0 && (
                                        <rect
                                          x={x}
                                          y={yTotal}
                                          width={barWidth}
                                          height={serviceHeight}
                                          fill="#f59e0b"
                                          rx="4"
                                        />
                                      )}

                                      {/* Pitch Bar (Bottom portion) */}
                                      <rect
                                        x={x}
                                        y={yPitch}
                                        width={barWidth}
                                        height={Math.max(2, pitchHeight)}
                                        fill="#274F9D"
                                        rx={serviceHeight <= 0 ? 4 : 2}
                                      />

                                      {/* Label on X Axis */}
                                      <text
                                        x={x + barWidth / 2}
                                        y={svgHeight - 10}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight={isHovered ? 'bold' : '600'}
                                        fill={isHovered ? (isDarkMode ? '#E0B341' : '#1D3F82') : (isDarkMode ? '#94a3b8' : '#64748b')}
                                      >
                                        {item.label}
                                      </text>
                                    </g>
                                  );
                                })}
                              </g>
                            )}

                            {/* LINE CHART MODE */}
                            {revenueChartType === 'LINE' && (
                              <g>
                                {(() => {
                                  const colWidth = chartW / dataLen;
                                  const points = revenueAnalytics.map((item, idx) => {
                                    const cx = padLeft + idx * colWidth + colWidth / 2;
                                    const cy = padTop + chartH - (item.tongTien / maxVal) * chartH;
                                    return { cx, cy, item, idx };
                                  });

                                  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx} ${p.cy}`).join(' ');
                                  const areaD = `${pathD} L ${points[points.length - 1].cx} ${padTop + chartH} L ${points[0].cx} ${padTop + chartH} Z`;

                                  return (
                                    <>
                                      <defs>
                                        <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="0%" stopColor="#274F9D" stopOpacity="0.35" />
                                          <stop offset="100%" stopColor="#274F9D" stopOpacity="0.0" />
                                        </linearGradient>
                                      </defs>
                                      <path d={areaD} fill="url(#revenueGrad)" />
                                      <path d={pathD} fill="none" stroke="#274F9D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

                                      {points.map((p) => {
                                        const isHovered = hoveredBarIndex === p.idx;
                                        return (
                                          <g
                                            key={p.idx}
                                            onMouseEnter={() => setHoveredBarIndex(p.idx)}
                                            onMouseLeave={() => setHoveredBarIndex(null)}
                                            className="cursor-pointer"
                                          >
                                            <circle
                                              cx={p.cx}
                                              cy={p.cy}
                                              r={isHovered ? 6 : 4}
                                              fill="#274F9D"
                                              stroke="#ffffff"
                                              strokeWidth="2"
                                            />
                                            <text
                                              x={p.cx}
                                              y={svgHeight - 10}
                                              textAnchor="middle"
                                              fontSize="10"
                                              fontWeight={isHovered ? 'bold' : '600'}
                                              fill={isHovered ? (isDarkMode ? '#E0B341' : '#1D3F82') : (isDarkMode ? '#94a3b8' : '#64748b')}
                                            >
                                              {p.item.label}
                                            </text>
                                          </g>
                                        );
                                      })}
                                    </>
                                  );
                                })()}
                              </g>
                            )}
                          </svg>
                        );
                      })()}

                      {/* Tooltip Overlay when Hovered */}
                      {hoveredBarIndex !== null && revenueAnalytics[hoveredBarIndex] && (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-xl bg-slate-900/95 text-white text-xs shadow-2xl border border-emerald-500/40 backdrop-blur-md animate-fade-in pointer-events-none flex items-center gap-3 font-bold">
                          <div>
                            <span className="text-emerald-400 font-black">📅 {revenueAnalytics[hoveredBarIndex].label}</span>
                            <span className="text-slate-400 ml-1.5 font-normal font-mono">({revenueAnalytics[hoveredBarIndex].soDon} đơn)</span>
                          </div>
                          <div className="h-4 w-px bg-slate-700"></div>
                          <div>Sân: <strong className="text-emerald-300 font-mono">{revenueAnalytics[hoveredBarIndex].tienSan.toLocaleString('vi-VN')} đ</strong></div>
                          <div>DV: <strong className="text-amber-400 font-mono">{revenueAnalytics[hoveredBarIndex].tienDichVu.toLocaleString('vi-VN')} đ</strong></div>
                          <div className="h-4 w-px bg-slate-700"></div>
                          <div className="text-emerald-400 font-black font-mono">Tổng: {revenueAnalytics[hoveredBarIndex].tongTien.toLocaleString('vi-VN')} đ</div>
                        </div>
                      )}
                    </div>
                  </div>


                  {/* -------------------------------------------------------------
                      WIDGET 2: TOP DỊCH VỤ BÁN CHẠY (1 CỘT PC, 1 CỘT MOBILE)
                      ------------------------------------------------------------- */}
                  <div className={`lg:col-span-1 w-full min-w-0 p-4 sm:p-6 rounded-2xl border transition-all shadow-xl flex flex-col justify-between ${isDarkMode ? 'bg-[#101c3d] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                    }`}>
                    {/* Header Widget 2 */}
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-emerald-900/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-500">
                            <Coffee className="w-4 h-4 stroke-[2.5]" />
                          </div>
                          <h3 className="font-black text-base text-[#0f172a] dark:text-white">
                            Top Dịch Vụ Bán Chạy
                          </h3>
                        </div>
                      </div>

                      {/* View Mode Toggle: List vs Donut */}
                      <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs">
                        <button
                          onClick={() => setServiceViewMode('LIST')}
                          title="Dạng danh sách"
                          className={`p-1.5 rounded-lg transition-all cursor-pointer ${serviceViewMode === 'LIST' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-amber-500'
                            }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setServiceViewMode('DONUT')}
                          title="Dạng biểu đồ tròn"
                          className={`p-1.5 rounded-lg transition-all cursor-pointer ${serviceViewMode === 'DONUT' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-amber-500'
                            }`}
                        >
                          <PieChart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Content Widget 2: LIST MODE */}
                    {serviceViewMode === 'LIST' ? (
                      <div className="space-y-3.5 my-auto py-2">
                        {topServicesAnalytics.map((item, idx) => (
                          <div key={item.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 font-black truncate max-w-[180px]">
                                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-mono ${idx === 0 ? 'bg-amber-500 text-white shadow-sm' : idx === 1 ? 'bg-slate-300 text-slate-800' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-slate-400'
                                  }`}>
                                  #{idx + 1}
                                </span>
                                <span className="truncate">{item.name}</span>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{item.revenue.toLocaleString('vi-VN')} đ</span>
                                <span className="text-[10px] text-slate-400 ml-1.5 font-bold">({item.quantity} {item.unit})</span>
                              </div>
                            </div>
                            {/* Progress bar */}
                            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#070d1e] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      /* Content Widget 2: DONUT CHART SVG MODE */
                      <div className="flex flex-col items-center justify-center py-2 my-auto">
                        <div className="relative w-40 h-40 flex items-center justify-center">
                          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                            {(() => {
                              let accumulated = 0;
                              return topServicesAnalytics.map((item, idx) => {
                                const strokeDasharray = `${item.percentage} ${100 - item.percentage}`;
                                const strokeDashoffset = -accumulated;
                                accumulated += item.percentage;

                                return (
                                  <circle
                                    key={idx}
                                    cx="50"
                                    cy="50"
                                    r="38"
                                    fill="transparent"
                                    stroke={item.color}
                                    strokeWidth="14"
                                    strokeDasharray={strokeDasharray}
                                    strokeDashoffset={strokeDashoffset}
                                    pathLength="100"
                                    className="transition-all duration-300 hover:opacity-80"
                                  />
                                );
                              });
                            })()}
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                            <span className="text-[10px] uppercase font-bold text-slate-400">Dịch Vụ</span>
                            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">
                              {topServicesAnalytics.reduce((s, i) => s + i.quantity, 0)} Món
                            </span>
                          </div>
                        </div>

                        {/* Donut Legend */}
                        <div className="flex flex-wrap justify-center gap-2.5 mt-3 text-[11px] font-bold">
                          {topServicesAnalytics.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                              <span className="truncate max-w-[100px] text-slate-600 dark:text-slate-300">{item.name}</span>
                              <span className="text-slate-400 font-mono text-[10px]">({item.percentage}%)</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Footer Widget 2 */}
                    <div className="pt-3 border-t border-slate-200 dark:border-emerald-900/30 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-bold">Tổng doanh thu dịch vụ:</span>
                      <span className="font-black text-amber-500 font-mono">
                        {topServicesAnalytics.reduce((s, i) => s + i.revenue, 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>

                </div>

                {/* =================================================================
                    3. WIDGET 3: BẢNG ĐƠN ĐẶT SÂN MỚI NHẤT (FULL WIDTH VỚI OVERFLOW-X-AUTO)
                    ================================================================= */}
                <div className={`w-full min-w-0 p-4 sm:p-6 rounded-2xl border transition-all shadow-xl flex flex-col justify-between ${isDarkMode ? 'bg-[#101c3d] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                  }`}>
                  {/* Header Widget 3 */}
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-emerald-900/30">
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          <Receipt className="w-4 h-4 stroke-[2.5]" />
                        </div>
                        <h3 className="font-black text-base text-[#0f172a] dark:text-white">
                          Bảng Đơn Đặt Sân Mới Nhất
                        </h3>
                      </div>
                    </div>

                    <button
                      onClick={() => setActiveTab('DON_DAT_THANH_TOAN')}
                      className="px-3 py-1.5 rounded-xl text-xs font-black bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <span>Xem Tất Cả</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Table Widget 3 bọc trong thẻ div hỗ trợ cuộn ngang */}
                  <div className="w-full overflow-x-auto min-w-0 rounded-xl my-2">
                    <table className="w-full text-left text-xs sm:text-sm min-w-[650px] border-collapse">
                      <thead>
                        <tr className={`border-b font-black uppercase text-xs tracking-wider ${isDarkMode ? 'text-emerald-300/80 border-emerald-900/30' : 'text-slate-800 font-black border-slate-300'}`}>
                          <th className="pb-2.5 pt-1 whitespace-nowrap">Khách Hàng</th>
                          <th className="pb-2.5 pt-1 whitespace-nowrap">Sân Bóng</th>
                          <th className="pb-2.5 pt-1 whitespace-nowrap">Ngày & Giờ</th>
                          <th className="pb-2.5 pt-1 whitespace-nowrap">Tổng Tiền</th>
                          <th className="pb-2.5 pt-1 whitespace-nowrap">Trạng Thái</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-emerald-900/20 text-xs sm:text-sm">
                        {recentBookingsAnalytics.map((b) => (
                          <tr key={b.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                            <td className="py-2.5 whitespace-nowrap">
                              <div className="font-bold text-[#0f172a] dark:text-white flex items-center gap-1.5">
                                <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-black text-[10px] flex items-center justify-center shrink-0">
                                  {(b.ten_khach_hang || 'K').charAt(0).toUpperCase()}
                                </div>
                                <span className="truncate max-w-[120px]">{b.ten_khach_hang || 'Khách Đặt'}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono pl-7.5">{b.so_dien_thoai}</div>
                            </td>
                            <td className="py-2.5 whitespace-nowrap font-bold text-[#0f172a] dark:text-slate-200">
                              {b.ten_san}
                            </td>
                            <td className="py-2.5 whitespace-nowrap">
                              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{formatVNDate(b.ngay_da)}</div>
                              <div className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">{b.gio_bat_dau} - {b.gio_ket_thuc}</div>
                            </td>
                            <td className="py-2.5 whitespace-nowrap font-black font-mono text-emerald-600 dark:text-emerald-400">
                              {Number(b.tong_tien || b.tien_san || 0).toLocaleString('vi-VN')} đ
                            </td>
                            <td className="py-2.5 whitespace-nowrap">
                              {(() => {
                                const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
                                const tongTien = Number(b.tong_tien || b.tien_san || 0);
                                const raw = String(b.trang_thai || '').toUpperCase();

                                const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
                                if (isCancelled) {
                                  return <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">Đã hủy</span>;
                                }

                                const isFullyPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                                  raw === 'DA_THANH_TOAN' ||
                                  raw === 'HOAN_THANH' ||
                                  raw.includes('DA_THANH_TOAN') ||
                                  raw.includes('ĐÃ THANH TOÁN') ||
                                  raw.includes('ĐÃ_THANH_TOÁN');

                                const isDeposit = !isFullyPaid && (
                                  (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                                  raw === 'DA_COC' ||
                                  raw.includes('COC') ||
                                  raw.includes('CỌC')
                                );

                                if (isFullyPaid) {
                                  return <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">Đã thanh toán</span>;
                                }
                                if (isDeposit) {
                                  return <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">Đã cọc</span>;
                                }
                                return <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">Chưa thanh toán</span>;
                              })()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer Widget 3 */}
                  <div className="pt-2 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Hiển thị 5 đơn mới nhất</span>
                    <span className="font-bold">Tổng đơn hệ thống: <strong className="text-emerald-500 font-mono">{bookingList.length}</strong></span>
                  </div>
                </div>

              </div>
            )}

            {/* =================================================================
                TAB 2: BẢNG 1 - SAN_BONG (CÓ ĐẦY ĐỦ THÊM - SỬA - XÓA DẠNG MODAL)
                ================================================================= */}
            {activeTab === 'SAN_BONG' && (() => {
              const filteredCourts = courtList.filter((c) => {
                if (courtCategoryFilter !== 'ALL' && Number(c.ma_loai_san) !== Number(courtCategoryFilter)) {
                  return false;
                }
                if (courtStatusFilter !== 'ALL' && c.trang_thai !== courtStatusFilter) {
                  return false;
                }
                return true;
              });
              const pagedData = getPaginatedData(filteredCourts, 'SAN_BONG', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#0f172a] dark:text-white flex items-center gap-2 flex-wrap">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      <span>Danh Sách Sân</span>
                      {portalMode === 'CHU_SAN' && activeOwnerCoSo && (
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-black ${
                          activeOwnerPkgExpired
                            ? 'bg-rose-500/20 text-rose-500'
                            : activeOwnerMaxCourts !== null && courtList.length >= activeOwnerMaxCourts
                              ? 'bg-amber-500/20 text-amber-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                        }`}>
                          {activeOwnerCoSo.ten_goi}: {courtList.length} / {activeOwnerMaxCourts ?? '∞'} sân
                        </span>
                      )}
                    </h3>
                  </div>
                  
                  {/* Thanh công cụ: Lọc Loại Sân & Trạng Thái & Nút Thêm Mới */}
                  <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                    {/* Backdrop đóng dropdown khi click ra ngoài */}
                    {(isCourtCategoryDropdownOpen || isCourtStatusDropdownOpen) && (
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => {
                          setIsCourtCategoryDropdownOpen(false);
                          setIsCourtStatusDropdownOpen(false);
                        }}
                      />
                    )}

                    {/* 1. NÚT & DROPDOWN LỌC LOẠI SÂN */}
                    <div className="relative min-w-[190px] flex-1 sm:flex-none z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCourtCategoryDropdownOpen(!isCourtCategoryDropdownOpen);
                          setIsCourtStatusDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-xs font-bold pl-3 pr-3 py-2 rounded-xl border transition-all cursor-pointer shadow-xs ${
                          isCourtCategoryDropdownOpen
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Filter className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">
                            {courtCategoryFilter === 'ALL'
                              ? `Tất cả loại sân (${courtList.length})`
                              : `${getSportIcon(categoryList.find(l => String(l.id) === courtCategoryFilter)?.ten_loai, categoryList.find(l => String(l.id) === courtCategoryFilter)?.icon)} ${categoryList.find(l => String(l.id) === courtCategoryFilter)?.ten_loai || 'Loại sân'} (${courtList.filter(c => Number(c.ma_loai_san) === Number(courtCategoryFilter)).length})`}
                          </span>
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isCourtCategoryDropdownOpen ? 'rotate-180 text-emerald-500' : ''}`} />
                      </button>

                      {/* Dropdown Menu Đổ Xuống Loại Sân */}
                      {isCourtCategoryDropdownOpen && (
                        <div className={`absolute left-0 mt-2 w-64 max-h-72 overflow-y-auto rounded-2xl border shadow-2xl p-1.5 z-30 animate-fade-in ${
                          isDarkMode
                            ? 'bg-[#0b132b] border-emerald-900/80 text-white shadow-emerald-950/60'
                            : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                        }`}>
                          <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-emerald-900/30 mb-1">
                            <span>LỌC THEO LOẠI SÂN</span>
                            <span className="font-mono text-emerald-500">{courtList.length} sân</span>
                          </div>

                          {/* Option ALL */}
                          <div
                            onClick={() => {
                              setCourtCategoryFilter('ALL');
                              setTabPage('SAN_BONG', 1);
                              setIsCourtCategoryDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              courtCategoryFilter === 'ALL'
                                ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                : isDarkMode
                                  ? 'hover:bg-emerald-950/40 text-slate-200'
                                  : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm">🏟️</span>
                              <span>Tất cả loại sân</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {courtList.length}
                              </span>
                              {courtCategoryFilter === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                            </div>
                          </div>

                          <div className="my-1 border-t border-slate-100 dark:border-emerald-900/30" />

                          {/* Danh sách từng loại sân */}
                          {categoryList.map((loai) => {
                            const isSelected = courtCategoryFilter === String(loai.id);
                            const count = courtList.filter((c) => Number(c.ma_loai_san) === Number(loai.id)).length;
                            const icon = getSportIcon(loai.ten_loai, loai.icon);

                            return (
                              <div
                                key={loai.id}
                                onClick={() => {
                                  setCourtCategoryFilter(String(loai.id));
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtCategoryDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <span className="text-sm shrink-0">{icon}</span>
                                  <span className="truncate">{loai.ten_loai}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                    {count}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 2. NÚT & DROPDOWN LỌC TRẠNG THÁI */}
                    <div className="relative min-w-[155px] flex-1 sm:flex-none z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCourtStatusDropdownOpen(!isCourtStatusDropdownOpen);
                          setIsCourtCategoryDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-xs font-bold pl-3 pr-3 py-2 rounded-xl border transition-all cursor-pointer shadow-xs ${
                          isCourtStatusDropdownOpen
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {courtStatusFilter === 'ALL' && <span className="w-2 h-2 rounded-full bg-slate-400" />}
                          {courtStatusFilter === 'SAN_SANG' && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500" />}
                          {courtStatusFilter === 'BAO_TRI' && <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500" />}
                          <span>
                            {courtStatusFilter === 'ALL' && 'Tất cả trạng thái'}
                            {courtStatusFilter === 'SAN_SANG' && 'Sẵn Sàng'}
                            {courtStatusFilter === 'BAO_TRI' && 'Bảo Trì'}
                          </span>
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isCourtStatusDropdownOpen ? 'rotate-180 text-emerald-500' : ''}`} />
                      </button>

                      {/* Dropdown Menu Đổ Xuống Trạng Thái */}
                      {isCourtStatusDropdownOpen && (
                        <div className={`absolute right-0 sm:left-0 mt-2 w-56 rounded-2xl border shadow-2xl p-1.5 z-30 animate-fade-in ${
                          isDarkMode
                            ? 'bg-[#0b132b] border-emerald-900/80 text-white shadow-emerald-950/60'
                            : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                        }`}>
                          <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-emerald-900/30 mb-1">
                            TRẠNG THÁI HOẠT ĐỘNG
                          </div>

                          {/* Option ALL */}
                          <div
                            onClick={() => {
                              setCourtStatusFilter('ALL');
                              setTabPage('SAN_BONG', 1);
                              setIsCourtStatusDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              courtStatusFilter === 'ALL'
                                ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                : isDarkMode
                                  ? 'hover:bg-emerald-950/40 text-slate-200'
                                  : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-slate-400" />
                              <span>Tất cả trạng thái</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {courtList.length}
                              </span>
                              {courtStatusFilter === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                            </div>
                          </div>

                          <div className="my-1 border-t border-slate-100 dark:border-emerald-900/30" />

                          {/* Option Sẵn Sàng */}
                          {(() => {
                            const readyCount = courtList.filter(c => c.trang_thai === 'SAN_SANG').length;
                            const isSelected = courtStatusFilter === 'SAN_SANG';
                            return (
                              <div
                                onClick={() => {
                                  setCourtStatusFilter('SAN_SANG');
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtStatusDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                  <div>
                                    <div>Sẵn Sàng</div>
                                    <div className="text-[10px] text-emerald-600/80 font-normal">Đang hoạt động tốt</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-bold">
                                    {readyCount}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Option Bảo Trì */}
                          {(() => {
                            const maintCount = courtList.filter(c => c.trang_thai === 'BAO_TRI').length;
                            const isSelected = courtStatusFilter === 'BAO_TRI';
                            return (
                              <div
                                onClick={() => {
                                  setCourtStatusFilter('BAO_TRI');
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtStatusDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-rose-500/15 text-rose-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                                  <div>
                                    <div>Bảo Trì</div>
                                    <div className="text-[10px] text-rose-500/80 font-normal">Tạm ngưng phục vụ</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/10 text-rose-500 font-bold">
                                    {maintCount}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-rose-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Nút Xóa Lọc nhanh */}
                    {(courtCategoryFilter !== 'ALL' || courtStatusFilter !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setCourtCategoryFilter('ALL');
                          setCourtStatusFilter('ALL');
                          setTabPage('SAN_BONG', 1);
                        }}
                        className="px-2.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-emerald-900/60 hover:bg-slate-100 dark:hover:bg-[#0b132b] text-slate-600 dark:text-slate-300 cursor-pointer transition-all"
                        title="Xóa bộ lọc"
                      >
                        Xóa lọc
                      </button>
                    )}

                    {/* Nút Thêm Sân Mới */}
                    <button
                      onClick={() => {
                        if (!activeOwnerCanAddCourt) {
                          setToastMessage({
                            type: 'error',
                            message: activeOwnerPkgExpired
                              ? `Gói phần mềm của cơ sở [${activeOwnerCoSo?.ten_co_so}] đã hết hạn. Vui lòng liên hệ Admin để gia hạn!`
                              : `${activeOwnerCoSo?.ten_goi} chỉ cho phép tối đa ${activeOwnerMaxCourts} sân. Vui lòng nâng cấp gói trên trang Phần mềm!`
                          });
                          return;
                        }
                        setCourtModal({ isOpen: true, mode: 'ADD', data: { ma_loai_san: categoryList[0]?.id || 1, don_gia_phut: 5000, trang_thai: 'SAN_SANG' } });
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 shrink-0 ${
                        activeOwnerCanAddCourt
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-amber-500/20 border border-amber-500/40 text-amber-500 cursor-not-allowed'
                      }`}
                    >
                      {activeOwnerCanAddCourt ? <Plus className="w-4 h-4 stroke-[3]" /> : <Lock className="w-4 h-4" />}
                      {activeOwnerCanAddCourt ? 'Thêm Sân Mới' : (activeOwnerPkgExpired ? 'Gói Hết Hạn' : `Đạt Giới Hạn ${activeOwnerMaxCourts} Sân`)}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-20">HÌNH ẢNH</th>
                        <th className="p-4">TÊN SÂN BÓNG</th>
                        <th className="p-4">LOẠI SÂN</th>
                        <th className="p-4">ĐƠN GIÁ (Đ/PHÚT)</th>
                        <th className="p-4">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center">
                            <Layers className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-500" />
                            <p className="font-bold text-slate-600 dark:text-slate-300">Không tìm thấy sân bóng nào phù hợp với bộ lọc!</p>
                            <button
                              type="button"
                              onClick={() => {
                                setCourtCategoryFilter('ALL');
                                setCourtStatusFilter('ALL');
                                setTabPage('SAN_BONG', 1);
                              }}
                              className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                            >
                              Hiển thị tất cả sân bóng
                            </button>
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((c) => (
                        <tr key={c.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-emerald-50/50'}>
                          <td className="p-4">
                            <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm group">
                              {c.hinh_anh ? (
                                <img
                                  src={c.hinh_anh}
                                  alt={c.ten_san}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900240041-dd2c1bb50c1e?w=200';
                                  }}
                                />
                              ) : (
                                <SoccerBallIcon className="w-6 h-6 opacity-30 text-slate-400" />
                              )}
                            </div>
                          </td>
                          <td className="p-4 font-black text-sm text-[#0f172a] dark:text-white">⚽ {c.ten_san}</td>
                          <td className="p-4"><span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold">{c.ten_loai || categoryList.find(l => l.id === c.ma_loai_san)?.ten_loai || 'Sân 5 người'}</span></td>
                          <td className="p-4">
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {Number(c.don_gia_phut || 5000).toLocaleString('vi-VN')} đ/phút
                            </span>
                            <div className={`text-[10px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                              ~ {(Number(c.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/giờ
                            </div>
                          </td>
                          <td className="p-4">
                            {c.trang_thai === 'SAN_SANG' ? (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black">Sẵn Sàng</span>
                            ) : c.trang_thai === 'KHOA_SAN' ? (
                              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-black">🔒 Đã Khóa</span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-black">Bảo Trì</span>
                            )}
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleCourtLock(c)}
                              className={`p-2 rounded-lg cursor-pointer font-bold inline-flex items-center gap-1 ${
                                c.trang_thai === 'SAN_SANG'
                                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                                  : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                              }`}
                              title={c.trang_thai === 'SAN_SANG' ? 'Khóa sân tạm ngừng nhận khách' : 'Mở khóa sân hoạt động lại'}
                            >
                              <Lock className="w-3.5 h-3.5" />
                              {c.trang_thai === 'SAN_SANG' ? 'Khóa sân' : 'Mở khóa'}
                            </button>
                            <button onClick={() => setCourtModal({ isOpen: true, mode: 'EDIT', data: c })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1" title="Sửa sân">
                              <Edit2 className="w-3.5 h-3.5" /> Sửa
                            </button>
                            <button onClick={() => handleDeleteCourt(c.id, c.ten_san)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1" title="Xóa sân">
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </td>
                        </tr>
                      )))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('SAN_BONG', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 4: BẢNG 2 - LOAI_SAN (DANH MỤC LOẠI SÂN - CHỈ ADMIN SÀN QUẢN LÝ)
                ================================================================= */}
            {activeTab === 'LOAI_SAN_GIA' && portalMode === 'ADMIN' && (() => {
              const pagedData = getPaginatedData(categoryList, 'LOAI_SAN_GIA', 10);
              return (
              <div className="space-y-6 animate-fade-in">
                {/* BẢNG LOAI_SAN */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                  <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <h3 className="text-base font-black flex items-center gap-2">
                        <Layers className="w-5 h-5 text-emerald-600" /> Quản Lý Loại Sân Toàn Hệ Thống (Loai_San)
                      </h3>
                      <p className={`text-[11px] mt-0.5 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Do Admin Sàn quản lý tập trung • Đồng bộ trực tiếp ra Trang Chủ, Trang Đặt Sân (/dat-san), Bản Đồ & mục chọn loại sân của Chủ Sân.
                      </p>
                    </div>
                    <button onClick={() => setLoaiSanModal({ isOpen: true, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Loại Sân
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                          <th className="p-4">LOẠI SÂN / MÔN THỂ THAO</th>
                          <th className="p-4">SỐ SÂN BÓNG</th>
                          <th className="p-4">MÔ TẢ CHI TIẾT</th>
                          <th className="p-4 text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                        {pagedData.items.map((l) => {
                          const courtCount = courtList.filter((c) => Number(c.ma_loai_san) === Number(l.id)).length;
                          return (
                            <tr key={l.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-emerald-50/50'}>
                              <td className="p-4 font-black text-sm">
                                <div className="flex items-center gap-2.5">
                                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-base border overflow-hidden shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                    {getSportIcon(l.ten_loai, l.icon)}
                                  </span>
                                  <span>{l.ten_loai}</span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black ${
                                  courtCount > 0
                                    ? (isDarkMode ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/50' : 'bg-emerald-100 text-emerald-800 border border-emerald-200')
                                    : (isDarkMode ? 'bg-slate-800/60 text-slate-400 border border-slate-700/50' : 'bg-slate-100 text-slate-600 border border-slate-200')
                                }`}>
                                  ⚽ {courtCount} sân
                                </span>
                              </td>
                              <td className={`p-4 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>{l.mo_ta || <span className="italic text-slate-400">Chưa có mô tả</span>}</td>
                              <td className="p-4 text-right space-x-2">
                                <button onClick={() => setLoaiSanModal({ isOpen: true, mode: 'EDIT', data: l })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1" title="Sửa loại sân"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                                <button onClick={() => handleDeleteLoaiSan(l.id, l.ten_loai)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1" title="Xóa loại sân"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <TablePagination
                    currentPage={pagedData.currentPage}
                    totalItems={pagedData.totalItems}
                    pageSize={10}
                    onPageChange={(p) => setTabPage('LOAI_SAN_GIA', p)}
                    isDarkMode={isDarkMode}
                  />
                </div>
              </div>
              );
            })()}

            {/* =================================================================
                TAB 7: BẢNG 6 - DICH_VU (CÓ ĐẦY ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'DICH_VU' && (() => {
              const pagedData = getPaginatedData(serviceList, 'DICH_VU', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <PackagePlus className="w-5 h-5 text-emerald-600" /> Danh Mục Dịch Vụ & Sản Phẩm
                    </h3>
                  </div>
                  <button
                    onClick={() => setServiceModal({
                      isOpen: true,
                      mode: 'ADD',
                      data: {
                        don_vi_tinh: 'Chai',
                        ton_kho: 0,
                        hinh_anh: '',
                        tao_phieu_nhap: true,
                        so_luong_nhap: 50,
                        gia_nhap: 10000,
                        ngay_nhap: new Date().toISOString().split('T')[0]
                      }
                    })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Mặt Hàng
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-20 text-center">HÌNH ẢNH</th>
                        <th className="p-4">TÊN DỊCH VỤ / SẢN PHẨM</th>
                        <th className="p-4">ĐƠN VỊ TÍNH</th>
                        <th className="p-4">ĐƠN GIÁ BÁN</th>
                        <th className="p-4">TỒN KHO</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-4 text-center">
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 mx-auto shadow-sm flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                              {s.hinh_anh ? (
                                <img
                                  src={s.hinh_anh}
                                  alt={s.ten_dich_vu}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).onerror = null;
                                    (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                                  }}
                                />
                              ) : (
                                <Coffee className="w-5 h-5 text-slate-400 opacity-60" />
                              )}
                            </div>
                          </td>
                          <td className="p-4 font-black text-sm text-slate-900 dark:text-white">{s.ten_dich_vu}</td>
                          <td className="p-4 font-bold">{s.don_vi_tinh}</td>
                          <td className="p-4 font-black text-emerald-700">{Number(s.don_gia).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4"><span className={`px-2.5 py-1 rounded-full font-black ${s.ton_kho > 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{s.ton_kho} {s.don_vi_tinh}</span></td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setServiceModal({ isOpen: true, mode: 'EDIT', data: s })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteService(s.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('DICH_VU', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 8: BẢNG 7 - PHIEU_NHAP_KHO (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'PHIEU_NHAP_KHO' && (() => {
              const pagedData = getPaginatedData(inventoryList, 'PHIEU_NHAP_KHO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Download className="w-5 h-5 text-emerald-600" /> Quản Lý Nhập Kho
                    </h3>
                  </div>
                  <button onClick={() => setImportStockModal({ isOpen: true, mode: 'ADD', data: { ma_dich_vu: serviceList[0]?.id || 1, so_luong_nhap: 50, gia_nhap: 12000, ngay_nhap: new Date().toISOString().split('T')[0] } })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4 stroke-[3]" /> Tạo Phiếu Nhập Kho
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">MẶT HÀNG NHẬP</th>
                        <th className="p-4">SỐ LƯỢNG NHẬP</th>
                        <th className="p-4">GIÁ VỐN NHẬP</th>
                        <th className="p-4">TỔNG TIỀN NHẬP</th>
                        <th className="p-4">NGÀY NHẬP</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((p) => (
                        <tr key={p.id}>
                          <td className="p-4 font-black">📦 {p.ten_dich_vu}</td>
                          <td className="p-4 font-black text-emerald-700">{p.so_luong_nhap} {p.don_vi_tinh}</td>
                          <td className="p-4">{Number(p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-black text-emerald-800">{Number(p.tong_tien_nhap || p.so_luong_nhap * p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-mono font-bold text-slate-600 dark:text-slate-300">{formatVNDate(p.ngay_nhap)}</td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setImportStockModal({ isOpen: true, mode: 'EDIT', data: p })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteInventory(p.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('PHIEU_NHAP_KHO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: DON_DAT_THANH_TOAN - ĐƠN ĐẶT SÂN & THANH TOÁN (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'DON_DAT_THANH_TOAN' && (() => {
              const pagedData = getPaginatedData(filteredBookingList, 'DON_DAT_THANH_TOAN', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-4 md:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-start gap-2 text-slate-900 dark:text-white shrink-0">
                      <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="leading-tight">
                        <span className="block whitespace-nowrap">Đơn Đặt Sân</span>
                        <span className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mt-0.5 whitespace-nowrap">& Thanh Toán</span>
                      </div>
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* LỌC 1: THEO LOẠI SÂN */}
                    <div className="relative">
                      <select
                        value={filterCourtType}
                        onChange={(e) => setFilterCourtType(e.target.value)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCourtType !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo loại sân"
                      >
                        <option value="ALL">🏟️ Loại sân: Tất cả</option>
                        {categoryList.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.ten_loai}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 2: THEO SÂN BÓNG */}
                    <div className="relative">
                      <select
                        value={filterCourtId}
                        onChange={(e) => setFilterCourtId(e.target.value)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCourtId !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo từng sân bóng"
                      >
                        <option value="ALL">⚽ Sân: Tất cả</option>
                        {courtList
                          .filter((c) => filterCourtType === 'ALL' || String(c.ma_loai_san) === String(filterCourtType))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.ten_san}
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 3: PHƯƠNG THỨC */}
                    <div className="relative">
                      <select
                        value={filterPaymentMethod}
                        onChange={(e) => setFilterPaymentMethod(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterPaymentMethod !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo phương thức thanh toán"
                      >
                        <option value="ALL">💳 Phương thức: Tất cả</option>
                        <option value="TIEN_MAT">💵 Tiền Mặt</option>
                        <option value="CHUYEN_KHOAN">📱 Chuyển Khoản</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 4: TRẠNG THÁI */}
                    <div className="relative">
                      <select
                        value={filterBookingStatus}
                        onChange={(e) => setFilterBookingStatus(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterBookingStatus !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo trạng thái đơn"
                      >
                        <option value="ALL">⚡ Trạng thái: Tất cả</option>
                        <option value="DA_THANH_TOAN">✅ Đã thanh toán</option>
                        <option value="DA_COC">🔵 Đã cọc</option>
                        <option value="CHUA_THANH_TOAN">⏳ Chưa thanh toán</option>
                        <option value="DA_HUY">❌ Đã hủy</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 5: KHÁCH LẺ QUẦY */}
                    <div className="relative">
                      <select
                        value={filterCustomerType}
                        onChange={(e) => setFilterCustomerType(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCustomerType !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo loại khách hàng"
                      >
                        <option value="ALL">👥 Khách: Tất cả</option>
                        <option value="KHACH_LE">🏪 Khách lẻ quầy</option>
                        <option value="KHACH_DAT">⚽ Khách đặt sân</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* Nút Đặt Lại Bộ Lọc */}
                    {(filterCourtType !== 'ALL' || filterCourtId !== 'ALL' || filterPaymentMethod !== 'ALL' || filterBookingStatus !== 'ALL' || filterCustomerType !== 'ALL') && (
                      <button
                        onClick={() => {
                          setFilterCourtType('ALL');
                          setFilterCourtId('ALL');
                          setFilterPaymentMethod('ALL');
                          setFilterBookingStatus('ALL');
                          setFilterCustomerType('ALL');
                        }}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Đặt lại toàn bộ bộ lọc"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Đặt lại</span>
                      </button>
                    )}

                    {/* Nút Thêm Đơn & Thanh Toán */}
                    <button
                      onClick={() => {
                        const initSan = courtList[0]?.id || 1;
                        const initStart = '17:00';
                        const initEnd = '18:30';
                        const initPrice = calculateBookingPitchPrice(initSan, initStart, initEnd) || 350000;
                        setBookingModal({
                          isOpen: true,
                          mode: 'ADD',
                          data: {
                            ma_san: initSan,
                            danh_sach_ma_san: [initSan],
                            che_do_gio: 'CHUNG',
                            chi_tiet_san: [{
                              ma_san: initSan,
                              ngay_da: selectedDate,
                              gio_bat_dau: initStart,
                              gio_ket_thuc: initEnd,
                              tien_san: initPrice
                            }],
                            ma_nguoi_dung: userList[0]?.id || 1,
                            ngay_da: selectedDate,
                            gio_bat_dau: initStart,
                            gio_ket_thuc: initEnd,
                            tien_san: initPrice,
                            tong_tien: initPrice,
                            trang_thai: 'CHO_THANH_TOAN',
                            phuong_thuc: 'TIEN_MAT',
                            loai_thanh_toan: '',
                            so_tien: 0,
                            trang_thai_gd: 'DANG_CHO',
                            ghi_chu: 'Đặt trực tiếp tại quầy',
                            dich_vu_list: [],
                            ma_voucher: '',
                            tien_giam_gia: 0
                          }
                        });
                      }}
                      className="text-xs font-bold px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Đơn & Thanh Toán
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-[10px] md:text-xs lg:text-sm min-w-[1050px] border-collapse">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[10px] md:text-xs tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4 whitespace-nowrap">KHÁCH HÀNG / SĐT</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">SÂN BÓNG</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">NGÀY & GIỜ ĐÁ</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">DỊCH VỤ ĐÃ DÙNG</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TỔNG TIỀN</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">PHƯƠNG THỨC</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">GHI CHÚ</th>
                        <th className="p-3 md:p-4 text-right whitespace-nowrap">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                      {filteredBookingList.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-slate-400 italic font-medium">
                            🔍 Không tìm thấy đơn đặt sân hoặc giao dịch nào phù hợp với bộ lọc đã chọn.
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((b) => {
                          const servicesUsed = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
                            ? b.dich_vu_da_dung
                            : (b.chi_tiet_dich_vu && b.chi_tiet_dich_vu.length > 0 ? b.chi_tiet_dich_vu : []);
                          const totalDvPrice = servicesUsed.reduce((sum: number, item: any) => sum + (Number(item.so_luong || 0) * Number(item.gia_luc_ban || item.don_gia || 0)), 0);

                          return (
                            <tr key={b.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-black text-sm text-[#0f172a] dark:text-white">{b.ten_khach_hang || 'Khách Hàng'}</div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-400 font-medium font-mono mt-0.5">{b.so_dien_thoai}</div>
                              </td>
                              <td className="p-4 whitespace-nowrap font-bold text-[#0f172a] dark:text-white">
                                {b.ten_san}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-bold text-[#0f172a] dark:text-slate-100 flex items-center gap-1.5 text-xs">
                                  <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>{formatVNDate(b.ngay_da)}</span>
                                </div>
                                <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-black flex items-center gap-1.5 mt-1 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-md w-fit border border-emerald-300 dark:border-emerald-500/20">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>{b.gio_bat_dau} - {b.gio_ket_thuc}</span>
                                </div>
                              </td>
                              <td className="p-4 min-w-[200px]">
                                {servicesUsed.length > 0 ? (
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap gap-1">
                                      {servicesUsed.map((dv: any, sIdx: number) => (
                                        <span
                                          key={sIdx}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
                                        >
                                          <span>🥤 {dv.ten_dich_vu}</span>
                                          <span className="font-black text-emerald-600 dark:text-emerald-400">x{dv.so_luong}</span>
                                        </span>
                                      ))}
                                    </div>
                                    <div className="text-[10px] font-bold text-slate-700 dark:text-slate-400 font-medium">
                                      Tiền DV: <span className="text-emerald-600 dark:text-emerald-400 font-black">{totalDvPrice.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic text-[11px]">— Chưa dùng —</span>
                                )}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                                  {Number(b.tong_tien || b.tien_san || 0).toLocaleString('vi-VN')} đ
                                </div>
                                {b.ma_voucher && (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800/60 mt-0.5">
                                    <span>🎟️ {b.ma_voucher}</span>
                                    {Number(b.tien_giam_gia || 0) > 0 && (
                                      <span className="font-mono">(-{Number(b.tien_giam_gia).toLocaleString('vi-VN')}đ)</span>
                                    )}
                                  </div>
                                )}
                                {totalDvPrice > 0 && (
                                  <div className="text-[10px] text-slate-700 dark:text-slate-400 font-medium mt-0.5">
                                    <span>Sân: {Number(b.tien_san || 0).toLocaleString('vi-VN')} đ</span>
                                  </div>
                                )}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${b.phuong_thuc === 'CHUYEN_KHOAN' ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                  }`}>
                                  {b.phuong_thuc === 'CHUYEN_KHOAN' ? 'Chuyển Khoản' : 'Tiền Mặt'}
                                </span>
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                {(() => {
                                  const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
                                  const tongTien = Number(b.tong_tien || b.tien_san || 0);
                                  const raw = String(b.trang_thai || '').toUpperCase();

                                  const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
                                  if (isCancelled) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                        Đã hủy
                                      </span>
                                    );
                                  }

                                  const isChoXacNhan = raw === 'CHO_XAC_NHAN' || raw.includes('XAC_NHAN') || (b.ghi_chu && b.ghi_chu.includes('CẢNH BÁO'));
                                  if (isChoXacNhan) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30" title={b.ghi_chu}>
                                        Chờ xác nhận (Sai ND)
                                      </span>
                                    );
                                  }

                                  const isFullyPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                                    raw === 'DA_THANH_TOAN' ||
                                    raw === 'HOAN_THANH' ||
                                    raw.includes('DA_THANH_TOAN') ||
                                    raw.includes('ĐÃ THANH TOÁN') ||
                                    raw.includes('ĐÃ_THANH_TOÁN');

                                  const isDeposit = !isFullyPaid && (
                                    (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                                    raw === 'DA_COC' ||
                                    raw.includes('COC') ||
                                    raw.includes('CỌC')
                                  );

                                  if (isFullyPaid) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                        Đã thanh toán
                                      </span>
                                    );
                                  }
                                  if (isDeposit) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                        Đã cọc
                                      </span>
                                    );
                                  }
                                  return (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                      Chưa thanh toán
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="p-4 text-slate-700 dark:text-slate-400 font-medium text-[11px] max-w-[150px] truncate">
                                {b.ghi_chu || '—'}
                              </td>
                              <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    const currentServices = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
                                      ? b.dich_vu_da_dung
                                      : (b.chi_tiet_dich_vu && b.chi_tiet_dich_vu.length > 0 ? b.chi_tiet_dich_vu : []);

                                    const rawSt = (b.trang_thai || '').toUpperCase();
                                    const isUnpaid = rawSt === 'CHO_THANH_TOAN' || rawSt === 'CHUA_THANH_TOAN' || rawSt === 'CHO_XAC_NHAN' || rawSt.includes('CHO_THANH_TOAN') || rawSt.includes('CHUA_THANH_TOAN') || rawSt.includes('CHƯA') || rawSt.includes('CHỜ');
                                    const isPaid = !isUnpaid && (rawSt === 'DA_THANH_TOAN' || rawSt === 'HOAN_THANH' || rawSt === 'DA_CHOT');
                                    const isDeposit = !isUnpaid && !isPaid && (rawSt === 'DA_COC' || rawSt.includes('COC'));

                                    const stChuan = isPaid ? 'DA_THANH_TOAN' : (isDeposit ? 'DA_COC' : 'CHO_THANH_TOAN');
                                    const loaiTT = isPaid ? 'TRA_HET' : (isDeposit ? 'DAT_COC' : '');
                                    const soTien = isPaid ? (b.tong_tien || b.tien_san || 0) : (isDeposit ? (b.so_tien_da_tra || Math.round(Number(b.tong_tien || b.tien_san || 0) * 0.3)) : 0);

                                    setBookingModal({
                                      isOpen: true,
                                      mode: 'EDIT',
                                      data: {
                                        id: b.id,
                                        ma_san: b.ma_san,
                                        danh_sach_ma_san: [Number(b.ma_san)],
                                        che_do_gio: 'CHUNG',
                                        chi_tiet_san: [{
                                          ma_san: Number(b.ma_san),
                                          ngay_da: b.ngay_da ? String(b.ngay_da).split('T')[0] : '',
                                          gio_bat_dau: (b.gio_bat_dau || '17:00').substring(0, 5),
                                          gio_ket_thuc: (b.gio_ket_thuc || '18:30').substring(0, 5),
                                          tien_san: Number(b.tien_san || 0)
                                        }],
                                        ma_nguoi_dung: b.ma_nguoi_dung,
                                        ngay_da: b.ngay_da,
                                        gio_bat_dau: b.gio_bat_dau,
                                        gio_ket_thuc: b.gio_ket_thuc,
                                        tien_san: b.tien_san,
                                        tong_tien: b.tong_tien,
                                        trang_thai: stChuan,
                                        ghi_chu: b.ghi_chu,
                                        phuong_thuc: b.phuong_thuc || 'TIEN_MAT',
                                        loai_thanh_toan: loaiTT,
                                        so_tien: soTien,
                                        dich_vu_list: currentServices.map((s: any) => ({
                                          ma_dich_vu: s.ma_dich_vu,
                                          ten_dich_vu: s.ten_dich_vu,
                                          so_luong: s.so_luong,
                                          don_gia: s.gia_luc_ban || s.don_gia || 0,
                                          don_vi_tinh: s.don_vi_tinh || 'Chai'
                                        })),
                                        ma_voucher: b.ma_voucher || '',
                                        tien_giam_gia: Number(b.tien_giam_gia || 0)
                                      }
                                    });
                                  }}
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteDonDatThanhToan(b.id)}
                                  className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('DON_DAT_THANH_TOAN', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: LICH_CO_DINH - QUẢN LÝ HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED / RECURRING)
                ================================================================= */}
            {activeTab === 'LICH_CO_DINH' && (() => {
              let rawList = fixedScheduleList || [];
              if (fixedScheduleCourtFilter && fixedScheduleCourtFilter !== 'ALL') {
                rawList = rawList.filter((item) => String(item.ma_san) === fixedScheduleCourtFilter);
              }
              if (fixedScheduleStatusFilter && fixedScheduleStatusFilter !== 'ALL') {
                rawList = rawList.filter((item) => (item.trang_thai || '').toUpperCase() === fixedScheduleStatusFilter);
              }
              if (fixedScheduleSearch.trim()) {
                const q = fixedScheduleSearch.trim().toLowerCase();
                rawList = rawList.filter((item) =>
                  (item.ten_doi_bong || '').toLowerCase().includes(q) ||
                  (item.so_dien_thoai || '').includes(q) ||
                  (item.ten_san || '').toLowerCase().includes(q) ||
                  (item.ghi_chu || '').toLowerCase().includes(q) ||
                  String(item.id).includes(q)
                );
              }

              const pagedData = getPaginatedData(rawList, 'LICH_CO_DINH', 10);

              // Thống kê KPI Lịch cố định
              const totalContracts = (fixedScheduleList || []).length;
              const activeContracts = (fixedScheduleList || []).filter((i) => i.trang_thai === 'DANG_HOAT_DONG').length;
              const totalSessions = (fixedScheduleList || []).reduce((sum, i) => sum + (Number(i.tong_so_buoi) || 0), 0);
              const totalContractValue = (fixedScheduleList || []).reduce((sum, i) => sum + (Number(i.tong_tien) || 0), 0);

              return (
                <div className="space-y-6">
                  {/* 1. KPI WIDGETS TỔNG QUAN LỊCH CỐ ĐỊNH */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng Hợp Đồng</p>
                        <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{totalContracts}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <CalendarClock className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Đang Hiệu Lực</p>
                        <p className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">{activeContracts}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng Số Buổi Đã Sinh</p>
                        <p className="text-xl sm:text-2xl font-black text-amber-500 mt-1">{totalSessions} buổi</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                        <Repeat className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Doanh Thu Dự Kiến</p>
                        <p className="text-xl sm:text-2xl font-black text-emerald-500 mt-1">{totalContractValue.toLocaleString('vi-VN')} đ</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <DollarSign className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* 2. BẢNG DỮ LIỆU HỢP ĐỒNG LỊCH CỐ ĐỊNH */}
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${
                    isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                  }`}>
                    {/* Header Bảng & Bộ Lọc Nhanh */}
                    <div className={`p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b ${
                      isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'
                    }`}>
                      <div>
                        <h3 className="text-base font-black flex items-center gap-2">
                          <CalendarClock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                          Hợp Đồng Thuê Sân Cố Định (Lịch Tháng)
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Thanh Tìm Kiếm Nhanh */}
                        <div className="relative min-w-[180px] max-w-xs">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          <input
                            type="text"
                            value={fixedScheduleSearch}
                            onChange={(e) => {
                              setFixedScheduleSearch(e.target.value);
                              setTabPage('LICH_CO_DINH', 1);
                            }}
                            placeholder="🔍 Tìm đội bóng, SĐT, sân..."
                            className={`w-full pl-8 pr-7 py-2 rounded-xl text-xs font-semibold outline-none border transition-all ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 placeholder-slate-500 focus:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-700 shadow-sm placeholder-slate-400 focus:border-emerald-500'
                            }`}
                          />
                          {fixedScheduleSearch && (
                            <button
                              type="button"
                              onClick={() => {
                                setFixedScheduleSearch('');
                                setTabPage('LICH_CO_DINH', 1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Lọc Trạng Thái Hợp Đồng */}
                        <div className="relative min-w-[140px]">
                          <select
                            value={fixedScheduleStatusFilter}
                            onChange={(e) => {
                              setFixedScheduleStatusFilter(e.target.value);
                              setTabPage('LICH_CO_DINH', 1);
                            }}
                            className={`w-full text-xs font-bold pl-3 pr-8 py-2 rounded-xl border transition-all cursor-pointer outline-none appearance-none ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500 focus:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-700 shadow-xs hover:border-emerald-500 focus:border-emerald-500'
                            }`}
                          >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="DANG_HOAT_DONG">Đang hoạt động</option>
                            <option value="TAM_DUNG">Tạm dừng</option>
                            <option value="DA_KET_THUC">Đã kết thúc</option>
                            <option value="DA_HUY">Đã hủy</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                        </div>

                        {/* Lọc Theo Sân Bóng */}
                        <div className="relative min-w-[130px]">
                          <select
                            value={fixedScheduleCourtFilter}
                            onChange={(e) => {
                              setFixedScheduleCourtFilter(e.target.value);
                              setTabPage('LICH_CO_DINH', 1);
                            }}
                            className={`w-full text-xs font-bold pl-3 pr-8 py-2 rounded-xl border transition-all cursor-pointer outline-none appearance-none ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500 focus:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-700 shadow-xs hover:border-emerald-500 focus:border-emerald-500'
                            }`}
                          >
                            <option value="ALL">Tất cả sân</option>
                            {courtList.map((c) => (
                              <option key={c.id} value={String(c.id)}>
                                {c.ten_san}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                        </div>

                        {/* Nút Thêm Lịch Cố Định Mới */}
                        <button
                          type="button"
                          onClick={handleOpenAddFixedScheduleModal}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                          <span>+ Thêm Lịch Cố Định</span>
                        </button>
                      </div>
                    </div>

                    {/* Danh Sách Hợp Đồng Cố Định */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={`border-b text-[10px] md:text-xs font-black uppercase tracking-wider ${
                            isDarkMode ? 'border-emerald-900/30 bg-[#070d1e] text-emerald-400' : 'border-slate-200 bg-slate-100 text-slate-700'
                          }`}>
                            <th className="p-3 md:p-4 whitespace-nowrap">MÃ HĐ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">ĐỘI BÓNG / LIÊN HỆ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">SÂN BÓNG</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">THỨ ĐÁ TRONG TUẦN</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">GIỜ ĐÁ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">THỜI HẠN</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TIẾN ĐỘ BUỔI</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TỔNG TIỀN / CỌC</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TRẠNG THÁI</th>
                            <th className={`p-3 md:p-4 text-center whitespace-nowrap sticky right-0 z-10 ${
                              isDarkMode ? 'bg-[#070d1e] text-emerald-400' : 'bg-slate-100 text-slate-700'
                            }`}>THAO TÁC</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                          {pagedData.items.length === 0 ? (
                            <tr>
                              <td colSpan={10} className="p-8 text-center text-slate-400 italic font-medium">
                                Không tìm thấy hợp đồng lịch cố định nào phù hợp với bộ lọc!
                              </td>
                            </tr>
                          ) : (
                            pagedData.items.map((lcd: any) => {
                              const daysList = (lcd.cac_thu_trong_tuan || '').split(',').map((d: string) => d.trim());
                              const isPaused = lcd.trang_thai === 'TAM_DUNG';
                              const isCancelled = lcd.trang_thai === 'DA_HUY';
                              const isCompleted = lcd.trang_thai === 'DA_KET_THUC';

                              const daDa = Number(lcd.so_buoi_da_da || 0);
                              const tongBuoi = Number(lcd.tong_so_buoi || 1);
                              const progressPercent = Math.min(100, Math.round((daDa / tongBuoi) * 100));

                              return (
                                <tr key={lcd.id} className={isDarkMode ? 'hover:bg-slate-800/30 transition-colors' : 'hover:bg-slate-50 transition-colors'}>
                                  <td className="p-3 md:p-4 font-mono font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                    #LCD{lcd.id}
                                  </td>
                                  <td className="p-3 md:p-4">
                                    <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                                      {lcd.ten_doi_bong}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                                      <Phone className="w-3 h-3 text-emerald-500" />
                                      {lcd.so_dien_thoai}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="font-bold text-slate-900 dark:text-emerald-300">
                                      {lcd.ten_san || `Sân #${lcd.ma_san}`}
                                    </div>
                                    {lcd.ten_loai_san && (
                                      <span className="text-[10px] text-slate-400 font-semibold">
                                        {lcd.ten_loai_san}
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 md:p-4">
                                    <div className="flex items-center gap-1 flex-wrap max-w-[160px]">
                                      {daysList.map((d: string) => {
                                        const label = d === 'CN' || d === '8' || d === '1' ? 'CN' : `T${d}`;
                                        return (
                                          <span
                                            key={d}
                                            className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30"
                                          >
                                            {label}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 font-mono font-bold whitespace-nowrap">
                                    {lcd.gio_bat_dau} - {lcd.gio_ket_thuc}
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap text-[11px]">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {lcd.tu_ngay ? new Date(lcd.tu_ngay).toLocaleDateString('vi-VN') : '—'}
                                    </div>
                                    <div className="text-slate-400 font-medium">
                                      đến {lcd.den_ngay ? new Date(lcd.den_ngay).toLocaleDateString('vi-VN') : '—'}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                      <span>Đã đá {daDa}/{tongBuoi}</span>
                                      <span className="text-slate-400">{progressPercent}%</span>
                                    </div>
                                    <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                        style={{ width: `${progressPercent}%` }}
                                      />
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="font-black text-emerald-600 dark:text-emerald-400">
                                      {Number(lcd.tong_tien || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                    <div className="text-[10px] font-semibold text-slate-400">
                                      Cọc: {Number(lcd.tien_coc || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    {isCancelled ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                        Đã hủy
                                      </span>
                                    ) : isCompleted ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30">
                                        Đã kết thúc
                                      </span>
                                    ) : isPaused ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                        Tạm dừng
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                        Đang hiệu lực
                                      </span>
                                    )}
                                  </td>
                                  <td className={`p-3 md:p-4 text-center space-x-1.5 whitespace-nowrap sticky right-0 z-10 ${
                                    isDarkMode ? 'bg-[#0b132b]/95' : 'bg-white/95'
                                  } backdrop-blur-xs shadow-[-6px_0_12px_-4px_rgba(0,0,0,0.15)]`}>
                                    {/* Xem danh sách buổi đá */}
                                    <button
                                      type="button"
                                      onClick={() => handleViewScheduleSessions(lcd)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Xem danh sách các buổi thi đấu đã sinh"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Buổi Đá</span>
                                    </button>

                                    {/* Sửa hợp đồng */}
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditFixedSchedule(lcd)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/60 dark:hover:bg-sky-900 text-sky-700 dark:text-sky-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Chỉnh sửa thông tin hợp đồng"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Sửa</span>
                                    </button>

                                    {/* Bật / Tắt trạng thái */}
                                    {!isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleStatusFixedSchedule(lcd.id, lcd.trang_thai)}
                                        className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                          isPaused
                                            ? 'bg-teal-100 hover:bg-teal-200 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300'
                                            : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900 text-amber-700 dark:text-amber-300'
                                        }`}
                                        title={isPaused ? 'Kích hoạt lại hợp đồng' : 'Tạm dừng hợp đồng'}
                                      >
                                        <Repeat className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">{isPaused ? 'Kích Hoạt' : 'Tạm Dừng'}</span>
                                      </button>
                                    )}

                                    {/* Hủy hợp đồng */}
                                    {!isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleCancelFixedSchedule(lcd.id, lcd.ten_doi_bong)}
                                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900 text-amber-700 dark:text-amber-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                        title="Hủy hợp đồng và giải phóng các ca đá tương lai"
                                      >
                                        <XCircle className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Hủy HĐ</span>
                                      </button>
                                    )}

                                    {/* Xóa vĩnh viễn */}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFixedSchedulePermanent(lcd.id, lcd.ten_doi_bong)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Xóa vĩnh viễn hợp đồng khỏi hệ thống"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Xóa</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Phân Trang Cho Bảng Lịch Cố Định */}
                    <TablePagination
                      currentPage={pagedData.currentPage}
                      totalItems={pagedData.totalItems}
                      pageSize={10}
                      onPageChange={(p) => setTabPage('LICH_CO_DINH', p)}
                      isDarkMode={isDarkMode}
                    />
                  </div>
                </div>
              );
            })()}

            {/* =================================================================
                TAB: HOAN_TIEN - HỦY SÂN VÀ ĐỔI SÂN (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'HOAN_TIEN' && (() => {
              const pagedData = getPaginatedData(refundList, 'HOAN_TIEN', 10);
              const filteredExchanges = exchangeList.filter((e) => {
                if (!exchangeSearch.trim()) return true;
                const q = exchangeSearch.toLowerCase();
                return (
                  (e.ten_khach_hang && e.ten_khach_hang.toLowerCase().includes(q)) ||
                  (e.so_dien_thoai && e.so_dien_thoai.includes(q)) ||
                  (e.ma_don_dat && String(e.ma_don_dat).includes(q)) ||
                  (e.ten_san_cu && e.ten_san_cu.toLowerCase().includes(q)) ||
                  (e.ten_san_moi && e.ten_san_moi.toLowerCase().includes(q)) ||
                  (e.ly_do_doi && e.ly_do_doi.toLowerCase().includes(q))
                );
              });
              const pagedExchange = getPaginatedData(filteredExchanges, 'DOI_SAN', 10);

              return (
                <div className="space-y-4">
                  {/* Thanh Chuyển Đổi Tab Con: Đơn Hủy Sân vs Lịch Sử Đổi Sân */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setCancelExchangeSubTab('HUY_SAN')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        cancelExchangeSubTab === 'HUY_SAN'
                          ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 ring-2 ring-rose-500/50'
                          : isDarkMode
                          ? 'bg-[#101c3d] text-slate-400 hover:text-white border border-emerald-900/40'
                          : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                      }`}
                    >
                      <RefreshCw className="w-4 h-4 text-rose-300" />
                      <span>Đơn Hủy Sân & Hoàn Tiền</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/20 font-mono font-bold">
                        {refundList.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setCancelExchangeSubTab('DOI_SAN')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        cancelExchangeSubTab === 'DOI_SAN'
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-500/50'
                          : isDarkMode
                          ? 'bg-[#101c3d] text-slate-400 hover:text-white border border-emerald-900/40'
                          : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                      }`}
                    >
                      <ArrowLeftRight className="w-4 h-4 text-emerald-300" />
                      <span>Lịch Sử Đổi Sân & Dời Giờ</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/20 font-mono font-bold">
                        {exchangeList.length}
                      </span>
                    </button>
                  </div>

                  {/* SUBTAB 1: ĐƠN HỦY SÂN & HOÀN TIỀN */}
                  {cancelExchangeSubTab === 'HUY_SAN' && (
                    <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                      <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                        <div>
                          <h3 className="text-base font-black flex items-center gap-2">
                            <RefreshCw className="w-5 h-5 text-rose-500" /> Bảng Lịch Sử Hoàn Tiền Khi Hủy Sân
                          </h3>
                        </div>
                        <button
                          onClick={() => {
                            setRefundSelectedCustomerPhone('');
                            setRefundIsChoosingCustomer(true);
                            setRefundIsChoosingOrder(false);
                            setRefundCustomerSearch('');
                            setRefundModal({
                              isOpen: true,
                              mode: 'ADD',
                              data: { ty_le_hoan: 100, ly_do_huy: 'Báo hủy trước 24h theo quy định' }
                            });
                          }}
                          className="px-4 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" /> Thêm Phiếu Hoàn
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[750px]">
                          <thead>
                            <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                              <th className="p-4">ĐƠN / KHÁCH HÀNG</th>
                              <th className="p-4">TIỀN HOÀN</th>
                              <th className="p-4">TỶ LỆ</th>
                              <th className="p-4">THÔNG TIN NHẬN TIỀN</th>
                              <th className="p-4">TRẠNG THÁI</th>
                              <th className="p-4">LÝ DO HỦY</th>
                              <th className="p-4">NGÀY TẠO</th>
                              <th className="p-4 text-right">THAO TÁC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                            {pagedData.items.map((h) => (
                              <tr key={h.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                                <td className="p-4 font-black">
                                  <div>{h.ten_khach_hang || 'Khách Đặt'}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    Đơn #{h.ma_don_dat} {h.ten_san ? `• ${h.ten_san}` : ''}
                                  </div>
                                  {h.so_dien_thoai && (
                                    <div className="text-[10px] text-slate-400 font-mono">{h.so_dien_thoai}</div>
                                  )}
                                </td>
                                <td className="p-4 font-black text-rose-600 dark:text-rose-400 text-sm">
                                  {Number(h.so_tien_hoan).toLocaleString('vi-VN')} đ
                                </td>
                                <td className="p-4 font-black">
                                  <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500">{h.ty_le_hoan}%</span>
                                </td>
                                <td className="p-4">
                                  {h.so_tai_khoan ? (
                                    <div className="space-y-0.5">
                                      <div className="font-mono font-bold text-cyan-500">{h.so_tai_khoan}</div>
                                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">{h.ten_ngan_hang}</div>
                                      {h.ten_chu_tai_khoan && (
                                        <div className="text-[10px] text-slate-400 uppercase font-bold">{h.ten_chu_tai_khoan}</div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic">Chưa có STK</span>
                                  )}
                                </td>
                                <td className="p-4">
                                  {h.trang_thai_hoan === 'DA_HOAN' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                      <Check className="w-3 h-3" /> Đã hoàn tiền
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 animate-pulse">
                                      <Clock className="w-3 h-3" /> Chờ chuyển tiền
                                    </span>
                                  )}
                                </td>
                                <td className="p-4 text-slate-600 dark:text-slate-300">{h.ly_do_huy}</td>
                                <td className="p-4 font-mono text-slate-600 dark:text-slate-300 font-bold">{formatVNDate(h.ngay_hoan)}</td>
                                <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                  {h.trang_thai_hoan !== 'DA_HOAN' && Number(h.so_tien_hoan) > 0 && h.so_tai_khoan && h.so_tai_khoan !== 'TIEN_MAT' && (
                                    <button
                                      onClick={() => setAdminRefundQRModal(h)}
                                      className="p-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-400 border border-cyan-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Mở mã VietQR chuyển khoản nhanh cho khách"
                                    >
                                      <QrCode className="w-3.5 h-3.5" /> VietQR
                                    </button>
                                  )}
                                  {h.trang_thai_hoan !== 'DA_HOAN' && (
                                    <button
                                      onClick={() => handleConfirmRefundPaid(h)}
                                      className="p-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Xác nhận đã chuyển khoản hoàn tất"
                                    >
                                      <Check className="w-3.5 h-3.5" /> Đã chuyển
                                    </button>
                                  )}
                                  {h.trang_thai_hoan === 'DA_HOAN' && (
                                    <button
                                      onClick={() => handleOpenRevertModal(h)}
                                      className="p-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Hoàn tác về trạng thái Chờ chuyển tiền nếu Quản lý bấm nhầm hoặc chưa thực chuyển"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" /> Hoàn tác
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setRefundModal({ isOpen: true, mode: 'EDIT', data: h })}
                                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" /> Sửa
                                  </button>
                                  <button
                                    onClick={() => handleDeleteRefund(h.id)}
                                    className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <TablePagination
                        currentPage={pagedData.currentPage}
                        totalItems={pagedData.totalItems}
                        pageSize={10}
                        onPageChange={(p) => setTabPage('HOAN_TIEN', p)}
                        isDarkMode={isDarkMode}
                      />
                    </div>
                  )}

                  {/* SUBTAB 2: LỊCH SỬ ĐỔI SÂN & DỜI GIỜ (CÓ ĐỦ THÊM SỬA XÓA) */}
                  {cancelExchangeSubTab === 'DOI_SAN' && (
                    <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                      <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                        <div>
                          <h3 className="text-base font-black flex items-center gap-2">
                            <ArrowLeftRight className="w-5 h-5 text-emerald-500" /> Bảng Lịch Sử Đổi Sân & Dời Giờ Thi Đấu
                          </h3>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={exchangeSearch}
                              onChange={(e) => setExchangeSearch(e.target.value)}
                              placeholder="Tìm khách, sân, đơn..."
                              className={`pl-8 pr-3 py-2 rounded-xl text-xs font-medium border ${
                                isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                              }`}
                            />
                          </div>
                          <button
                            onClick={() => {
                              const firstBooking = bookingList[0];
                              setExchangeModal({
                                isOpen: true,
                                mode: 'ADD',
                                data: {
                                  ma_don_dat: firstBooking?.id || 101,
                                  ma_san_cu: firstBooking?.ma_san || 1,
                                  ma_san_moi: courtList[0]?.id || 1,
                                  ngay_da_cu: firstBooking?.ngay_da ? String(firstBooking.ngay_da).split('T')[0] : '',
                                  gio_bat_dau_cu: firstBooking?.gio_bat_dau ? String(firstBooking.gio_bat_dau).substring(0, 5) : '17:00',
                                  gio_ket_thuc_cu: firstBooking?.gio_ket_thuc ? String(firstBooking.gio_ket_thuc).substring(0, 5) : '18:30',
                                  ngay_da_moi: new Date().toISOString().split('T')[0],
                                  gio_bat_dau_moi: '17:00',
                                  gio_ket_thuc_moi: '18:30',
                                  tien_san_cu: Number(firstBooking?.tien_san || firstBooking?.tong_tien || 0),
                                  tien_san_moi: Number(courtList[0]?.don_gia_phut ? courtList[0].don_gia_phut * 60 : 0),
                                  tien_chenh_lech: 0,
                                  hinh_thuc_xu_ly: 'NHAN_TAI_QUAY',
                                  ly_do_doi: 'Khách yêu cầu đổi sân / dời giờ'
                                }
                              });
                            }}
                            className="px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Plus className="w-4 h-4 stroke-[3]" /> Thêm Đơn Đổi Sân
                          </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[900px]">
                          <thead>
                            <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                              <th className="p-4">ĐƠN / KHÁCH HÀNG</th>
                              <th className="p-4">SÂN CŨ ➔ SÂN MỚI</th>
                              <th className="p-4">NGÀY & THỜI GIAN SỬ DỤNG</th>
                              <th className="p-4">TIỀN SÂN & CHÊNH LỆCH</th>
                              <th className="p-4">XỬ LÝ CHÊNH LỆCH</th>
                              <th className="p-4">LÝ DO ĐỔI</th>
                              <th className="p-4">NGÀY ĐỔI</th>
                              <th className="p-4 text-right">THAO TÁC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                            {pagedExchange.items.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                                  Chưa có bản ghi đổi sân nào. Bấm nút "+ Thêm Đơn Đổi Sân" để tạo mới.
                                </td>
                              </tr>
                            ) : (
                              pagedExchange.items.map((ex) => (
                                <tr key={ex.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                                  <td className="p-4 font-black">
                                    <div className="text-sm">{ex.ten_khach_hang || 'Khách đặt'}</div>
                                    <div className="text-[11px] text-slate-500 font-mono">
                                      Đơn #{ex.ma_don_dat} • Ghi nhận #{ex.id}
                                    </div>
                                    {ex.so_dien_thoai && (
                                      <div className="text-[10px] text-slate-400 font-mono">{ex.so_dien_thoai}</div>
                                    )}
                                  </td>
                                  <td className="p-4">
                                    <div className="flex items-center gap-1.5 font-bold">
                                      <span className="text-slate-400 line-through">{ex.ten_san_cu || `Sân ${ex.ma_san_cu}`}</span>
                                      <span className="text-emerald-500">➔</span>
                                      <span className="text-emerald-400">{ex.ten_san_moi || `Sân ${ex.ma_san_moi}`}</span>
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div className="text-[11px] text-slate-400 line-through">
                                      {formatVNDate(ex.ngay_da_cu)} ({formatTimeSlot(ex.gio_bat_dau_cu)} - {formatTimeSlot(ex.gio_ket_thuc_cu)})
                                    </div>
                                    <div className="text-xs font-bold text-emerald-400 mt-0.5">
                                      {formatVNDate(ex.ngay_da_moi)} ({formatTimeSlot(ex.gio_bat_dau_moi)} - {formatTimeSlot(ex.gio_ket_thuc_moi)})
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div className="text-[11px] text-slate-400">
                                      Cũ: {Number(ex.tien_san_cu || 0).toLocaleString('vi-VN')} đ ➔ Mới: {Number(ex.tien_san_moi || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                    <div className="mt-1">
                                      {Number(ex.tien_chenh_lech) > 0 ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                          +{Number(ex.tien_chenh_lech).toLocaleString('vi-VN')} đ (Bù thêm)
                                        </span>
                                      ) : Number(ex.tien_chenh_lech) < 0 ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                                          -{Number(Math.abs(ex.tien_chenh_lech || 0)).toLocaleString('vi-VN')} đ (Hoàn thừa)
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-500/15 text-slate-400 border border-slate-500/30">
                                          0 đ (Cùng giá)
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div>
                                      {ex.hinh_thuc_xu_ly === 'HOAN_TIEN_NGAN_HANG' ? (
                                        <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 font-bold text-[11px]">
                                          🏦 Chuyển khoản ngân hàng
                                        </span>
                                      ) : ex.hinh_thuc_xu_ly === 'THANH_TOAN_BU' ? (
                                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold text-[11px]">
                                          💳 Thanh toán bù trên web
                                        </span>
                                      ) : ex.hinh_thuc_xu_ly === 'KHONG_DOI_TIEN' ? (
                                        <span className="px-2 py-0.5 rounded bg-slate-500/15 text-slate-400 font-bold text-[11px]">
                                          ⚖️ Bằng giá không đổi tiền
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold text-[11px]">
                                          💵 Tại quầy
                                        </span>
                                      )}
                                    </div>
                                    {ex.so_tai_khoan_nhan && (
                                      <div className="mt-1 space-y-0.5 text-[11px]">
                                        <div className="font-mono font-bold text-cyan-400">{ex.so_tai_khoan_nhan}</div>
                                        <div className="text-slate-400">{ex.ngan_hang_nhan} {ex.ten_chu_tai_khoan ? `• ${ex.ten_chu_tai_khoan}` : ''}</div>
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-4 text-slate-600 dark:text-slate-300 max-w-[200px]">
                                    <div className="line-clamp-2" title={ex.ly_do_doi}>{ex.ly_do_doi || '---'}</div>
                                    {ex.ghi_chu && <div className="text-[10px] text-slate-500 italic mt-0.5">{ex.ghi_chu}</div>}
                                  </td>
                                  <td className="p-4">
                                    <div className="font-mono font-bold text-slate-600 dark:text-slate-300">
                                      {formatVNDate(ex.ngay_doi)}
                                    </div>
                                  </td>
                                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                    <button
                                      onClick={() => setExchangeModal({ isOpen: true, mode: 'EDIT', data: ex })}
                                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" /> Sửa
                                    </button>
                                    <button
                                      onClick={() => handleDeleteExchangeOrder(ex.id, `Đơn #${ex.ma_don_dat}`)}
                                      className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Xóa
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      <TablePagination
                        currentPage={pagedExchange.currentPage}
                        totalItems={pagedExchange.totalItems}
                        pageSize={10}
                        onPageChange={(p) => setTabPage('DOI_SAN', p)}
                        isDarkMode={isDarkMode}
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* =================================================================
                TAB: KHUNG_GIO - BẢNG KHUNG GIỜ (CHỈ ADMIN SÀN QUẢN LÝ)
                ================================================================= */}
            {activeTab === 'KHUNG_GIO' && portalMode === 'ADMIN' && (() => {
              const pagedData = getPaginatedData(khungGioList, 'KHUNG_GIO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      Bảng Khung Giờ Hoạt Động
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetKhungGio}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-black bg-slate-700 hover:bg-slate-600 text-slate-100 shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Nạp Mặc Định (27 Mốc)
                    </button>
                    <button
                      type="button"
                      onClick={() => setKhungGioModal({
                        isOpen: true,
                        mode: 'ADD',
                        data: {
                          gio_bat_dau: '19:30',
                          gio_ket_thuc: '20:00',
                          nhan_hien_thi: '19h30',
                          thu_tu: (khungGioList.length || 27) + 1,
                          trang_thai: true
                        }
                      })}
                      className="px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Khung Giờ
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">NHÃN HIỂN THỊ</th>
                        <th className="p-4">GIỜ BẮT ĐẦU</th>
                        <th className="p-4">GIỜ KẾT THÚC</th>
                        <th className="p-4">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((k, index) => (
                        <tr key={k.id || index} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                          <td className="p-4">
                            <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                              {k.nhan_hien_thi}
                            </span>
                          </td>
                          <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">{k.gio_bat_dau}</td>
                          <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">{k.gio_ket_thuc}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${k.trang_thai !== false ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-500/20 text-gray-400'
                              }`}>
                              {k.trang_thai !== false ? '● Đang Sử Dụng' : '○ Tạm Khóa'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => setKhungGioModal({ isOpen: true, mode: 'EDIT', data: k })}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteKhungGio(k.id)}
                              className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('KHUNG_GIO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 11: BẢNG 10 - NGUOI_DUNG (CÓ ĐỦ THÊM SỬA XÓA, ẢNH, MẬT KHẨU, LỌC VAI TRÒ)
                ================================================================= */}
            {activeTab === 'NGUOI_DUNG' && (() => {
              if (portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerHasPos) {
                return (
                  <div className={`rounded-2xl border p-8 text-center shadow-xl max-w-2xl mx-auto my-6 ${isDarkMode ? 'bg-[#0b132b] border-amber-500/30 text-white' : 'bg-white border-amber-200 text-slate-900'}`}>
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black mb-2">
                      {activeOwnerPkgExpired
                        ? `Gói phần mềm của cơ sở "${activeOwnerCoSo.ten_co_so}" đã hết hạn`
                        : 'Quản Lý Nhân Viên & Màn Hình Quầy POS Cần Gói 2 - Tiêu Chuẩn Trở Lên'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-5">
                      Cơ sở <strong>{activeOwnerCoSo.ten_co_so}</strong> hiện đang sử dụng{' '}
                      <strong className="text-amber-500">{activeOwnerCoSo.ten_goi || 'Gói 1 - Cơ Bản'}</strong>.{' '}
                      {activeOwnerPkgExpired
                        ? 'Vui lòng gia hạn gói với Quản trị viên để tiếp tục sử dụng tính năng nhân viên & màn hình quầy.'
                        : 'Tính năng tạo tài khoản Nhân viên và Màn hình quầy thu ngân POS chỉ được mở từ Gói 2 - Tiêu Chuẩn hoặc Gói 3 - Toàn Diện.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal(2)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-300" /> Gia Hạn / Nâng Cấp Gói (Ví / QR PayOS)
                    </button>
                  </div>
                );
              }
              const resolveRoleKey = (u: NguoiDung): 'ADMIN' | 'CHU_SAN' | 'NHAN_VIEN' | 'KHACH_HANG' => {
                const roleNorm = (u.vai_tro || u.TenVaiTro || '').toUpperCase().replace(/\s+/g, '_');
                if (roleNorm === 'ADMIN' || u.MaVaiTro === 1) return 'ADMIN';
                if (roleNorm === 'CHU_SAN' || roleNorm === 'CHUSAN' || u.MaVaiTro === 4) return 'CHU_SAN';
                if (roleNorm === 'NHAN_VIEN' || roleNorm === 'NHANVIEN' || roleNorm === 'STAFF' || u.MaVaiTro === 2) return 'NHAN_VIEN';
                return 'KHACH_HANG';
              };

              // Portal Admin quản lý ADMIN, CHU_SAN, KHACH_HANG (không có Nhân Viên); Portal Chủ Sân chỉ quản lý NHAN_VIEN
              const scopedUsers = userList.filter((u) => {
                const r = resolveRoleKey(u);
                return portalMode === 'ADMIN'
                  ? (r === 'ADMIN' || r === 'CHU_SAN' || r === 'KHACH_HANG')
                  : (r === 'NHAN_VIEN');
              });

              const roleFilterTabs = portalMode === 'ADMIN'
                ? ([
                    { key: 'ALL', label: 'Tất cả' },
                    { key: 'ADMIN', label: '🛡️ Admin' },
                    { key: 'CHU_SAN', label: '🏟️ Chủ sân' },
                    { key: 'KHACH_HANG', label: '⚽ Khách hàng' },
                  ] as const)
                : ([
                    { key: 'ALL', label: '💼 Nhân viên sân' },
                  ] as const);

              const activeFilterKey = roleFilterTabs.some((t) => t.key === userRoleFilter) ? userRoleFilter : 'ALL';
              const filteredUsers = scopedUsers.filter((u) => activeFilterKey === 'ALL' || resolveRoleKey(u) === activeFilterKey);
              const pagedData = getPaginatedData(filteredUsers, 'NGUOI_DUNG', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <User className="w-5 h-5 text-emerald-600" />
                      {portalMode === 'CHU_SAN' ? 'Quản Lý Nhân Viên Sân' : 'Danh Sách Tài Khoản Người Dùng'}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Bộ lọc vai trò theo portal */}
                    {portalMode === 'ADMIN' && (
                      <div className="flex flex-wrap items-center bg-slate-200/70 dark:bg-[#070d1e] p-1 rounded-xl gap-1 text-xs">
                        {roleFilterTabs.map((tab) => (
                          <button
                            key={tab.key}
                            onClick={() => setUserRoleFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg font-black transition-all cursor-pointer ${activeFilterKey === tab.key
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-emerald-900/40'
                              }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        const defaultRole = portalMode === 'ADMIN' ? 'KHACH_HANG' : 'NHAN_VIEN';
                        const ownerId = portalMode === 'CHU_SAN'
                          ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
                          : null;
                        setUserModal({
                          isOpen: true,
                          mode: 'ADD',
                          data: {
                            vai_tro: defaultRole,
                            mat_khau: '123456',
                            ma_chu_san_quan_ly: ownerId ? Number(ownerId) : null
                          }
                        });
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> {portalMode === 'CHU_SAN' ? 'Thêm Nhân Viên' : 'Thêm Tài Khoản'}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[11px] tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">ẢNH & HỌ TÊN</th>
                        <th className="p-4">TÊN ĐĂNG NHẬP / GMAIL</th>
                        <th className="p-4">SỐ ĐIỆN THOẠI</th>
                        <th className="p-4">MẬT KHẨU</th>
                        <th className="p-4">VAI TRÒ</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 transition-colors">
                            <td className="p-4 font-black text-sm whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                {u.anh_dai_dien ? (
                                  <img
                                    src={u.anh_dai_dien}
                                    alt={u.ho_ten}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-md ring-2 ring-emerald-500/20"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.ho_ten || 'User') + '&background=059669&color=fff';
                                    }}
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-emerald-600/15 border-2 border-emerald-500/60 text-emerald-600 dark:text-emerald-300 font-black flex items-center justify-center text-sm shadow-inner">
                                    {(u.ho_ten || 'U').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="font-black text-slate-900 dark:text-white text-sm">{u.ho_ten}</div>
                                  <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                                    <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-[#070d1e] rounded border border-slate-200 dark:border-emerald-900/50">ID #{u.id}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                              <div className="space-y-1">
                                {u.ten_dang_nhap && (
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-[11px] font-black">
                                    @{u.ten_dang_nhap}
                                  </div>
                                )}
                                <div className="text-xs">
                                  {u.email ? u.email : <span className="italic text-amber-500/90 text-[11px]">Chưa có Gmail (điền sau)</span>}
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{u.so_dien_thoai || '—'}</td>
                            <td className="p-4 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 px-2.5 py-1 rounded-lg text-xs font-black shadow-inner">
                                <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                ••••••••
                              </span>
                            </td>
                            <td className="p-4 whitespace-nowrap">
                              {(() => {
                                const roleNorm = (u.vai_tro || u.TenVaiTro || '').toUpperCase().replace(/\s+/g, '_');
                                const ownerMatch = u.ma_chu_san_quan_ly
                                  ? userList.find((cs) => cs.id === Number(u.ma_chu_san_quan_ly))
                                  : null;
                                if (roleNorm === 'ADMIN' || u.MaVaiTro === 1) {
                                  return (
                                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-400/40">
                                      <span>🛡️</span>
                                      <span>ADMIN</span>
                                    </span>
                                  );
                                }
                                if (roleNorm === 'CHU_SAN' || roleNorm === 'CHUSAN' || u.MaVaiTro === 4) {
                                  return (
                                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/40">
                                      <span>🏟️</span>
                                      <span>CHỦ SÂN</span>
                                    </span>
                                  );
                                }
                                if (roleNorm === 'NHAN_VIEN' || roleNorm === 'NHANVIEN' || roleNorm === 'STAFF' || u.MaVaiTro === 2) {
                                  return (
                                    <div className="inline-flex flex-col gap-1">
                                      <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-400/40">
                                        <span>💼</span>
                                        <span>NHÂN VIÊN</span>
                                      </span>
                                      {ownerMatch && (
                                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1">
                                          🏟️ Thuộc: {ownerMatch.ho_ten}
                                        </span>
                                      )}
                                    </div>
                                  );
                                }
                                return (
                                  <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/40">
                                    <span>⚽</span>
                                    <span>KHÁCH HÀNG</span>
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right whitespace-nowrap space-x-2">
                              <button
                                onClick={() => setUserModal({ isOpen: true, mode: 'EDIT', data: { ...u, mat_khau: '' } })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#101c3d] dark:hover:bg-emerald-900/50 dark:text-emerald-200 border border-slate-200 dark:border-emerald-900/40 cursor-pointer shadow-sm transition-all"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              {Number(u.id) !== 1 && <button
                                onClick={() => handleDeleteUser(u.id, u.ho_ten)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 cursor-pointer shadow-sm transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {filteredUsers.length === 0 && (
                    <div className="p-8 text-center text-slate-400 font-bold">
                      Không có người dùng nào thuộc vai trò này.
                    </div>
                  )}
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('NGUOI_DUNG', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 12: BẢNG 11 - VAI_TRO (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'VAI_TRO' && (() => {
              const pagedData = getPaginatedData(roleList, 'VAI_TRO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" /> Phân Quyền & Vai Trò
                    </h3>
                  </div>
                  <button onClick={() => setRoleModal({ isOpen: true, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Vai Trò
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">TÊN VAI TRÒ</th>
                        <th className="p-4">MÔ TẢ QUYỀN HẠN</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((r) => (
                        <tr key={r.MaVaiTro}>
                          <td className="p-4 font-black text-sm text-purple-700 dark:text-purple-300">🛡️ {r.TenVaiTro}</td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">{r.MoTa}</td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setRoleModal({ isOpen: true, mode: 'EDIT', data: r })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteRole(r.MaVaiTro)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('VAI_TRO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            

            {/* =================================================================
                TAB: CHUC_NANG - QUẢN LÝ BẬT / TẮT CHỨC NĂNG HỆ THỐNG
                ================================================================= */}
            {activeTab === 'CHUC_NANG' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                  <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <h3 className="text-base font-black flex items-center gap-2">
                        <SlidersHorizontal className="w-5 h-5 text-emerald-600" /> Quản Lý Chức Năng Hệ Thống (Feature Flags)
                      </h3>
                    </div>
                    <button
                      onClick={() => loadAllDataFromBackend(true)}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <RefreshCw className="w-4 h-4 stroke-[2.5]" /> Làm Mới Cấu Hình
                    </button>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Banner hướng dẫn an toàn */}
                    <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs leading-relaxed ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                      <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Cơ chế bảo vệ & điều khiển thông minh:</strong>
                        <p className="mt-1">
                          Khi bạn <strong className="text-rose-700 dark:text-rose-400">TẮT</strong> chức năng gửi Gmail, toàn bộ kết nối tới Google SMTP sẽ bị ngắt 100% để bảo vệ an toàn khỏi spam và bot. Hệ thống tự động chuyển sang chế độ <strong className="text-emerald-700 dark:text-emerald-400">Giả lập OTP thử nghiệm</strong> (mã OTP được hiển thị trực tiếp cho người dùng), giúp bạn thoải mái chấm thi và thuyết trình đồ án mà không bao giờ bị lỗi hoặc bị Google khóa hòm thư!
                        </p>
                      </div>
                    </div>

                    {/* Danh sách các card cấu hình chức năng */}
                    <div className="grid grid-cols-1 gap-4">
                      {configList.map((cfg) => {
                        const isEnabled = cfg.gia_tri === '1' || cfg.gia_tri === 'true';
                        const isUpdating = isUpdatingConfig === cfg.ma_cau_hinh;

                        return (
                          <div
                            key={cfg.ma_cau_hinh}
                            className={`p-5 rounded-2xl border transition-all ${
                              isDarkMode
                                ? 'bg-[#101c3d]/80 border-emerald-900/50 hover:border-emerald-600/60'
                                : 'bg-slate-50/80 border-slate-200 hover:border-emerald-300'
                            } flex flex-col md:flex-row md:items-center justify-between gap-5`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                  isEnabled
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                                }`}>
                                  <Mail className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-black flex items-center gap-2">
                                    {cfg.ten_cau_hinh}
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      isEnabled
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 ring-1 ring-rose-500/30'
                                    }`}>
                                      {isEnabled ? '● ĐANG BẬT' : '○ ĐANG TẮT'}
                                    </span>
                                  </h4>
                                  <p className="text-xs text-slate-700 dark:text-slate-400 font-medium">
                                    {cfg.mo_ta || 'Cấu hình hệ thống'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                                <span className="font-mono bg-slate-200/60 dark:bg-black/30 px-2 py-0.5 rounded font-bold">
                                  Key: {cfg.ma_cau_hinh}
                                </span>
                                <span>• Bảng: <strong className="text-emerald-700 dark:text-emerald-400">Cau_Hinh_He_Thong</strong></span>
                                <span>• Cập nhật: {cfg.ngay_cap_nhat ? new Date(cfg.ngay_cap_nhat).toLocaleTimeString('vi-VN') + ' ' + new Date(cfg.ngay_cap_nhat).toLocaleDateString('vi-VN') : 'Mặc định'}</span>
                              </div>
                            </div>

                            {/* NÚT GẠT BẬT / TẮT (TOGGLE SWITCH) */}
                            <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleToggleConfig(cfg.ma_cau_hinh, cfg.gia_tri)}
                                className={`relative inline-flex h-9 w-20 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  isEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-700'
                                } ${isUpdating ? 'opacity-60 cursor-wait' : ''}`}
                              >
                                <span className="sr-only">Bật tắt cấu hình</span>
                                <span
                                  className={`pointer-events-none inline-flex items-center justify-center h-8 w-8 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                                    isEnabled ? 'translate-x-11' : 'translate-x-0'
                                  }`}
                                >
                                  {isUpdating ? (
                                    <RefreshCw className="w-4 h-4 text-slate-500 animate-spin" />
                                  ) : isEnabled ? (
                                    <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                                  ) : (
                                    <X className="w-4 h-4 text-rose-500 stroke-[3]" />
                                  )}
                                </span>
                              </button>

                              <span className={`text-xs font-black min-w-[65px] ${
                                isEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                              }`}>
                                {isEnabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Bảng chi tiết trạng thái nghiệp vụ khi Bật / Tắt */}
                    <div className={`p-4 rounded-xl border text-xs space-y-2 ${isDarkMode ? 'bg-[#070d1e] border-emerald-900/40 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" /> Bảng đối chiếu trạng thái hoạt động:
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                        <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
                          <strong className="text-emerald-700 dark:text-emerald-400 font-bold block mb-1">🟢 KHI BẬT GMAIL SMTP (Giá trị: 1):</strong>
                          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-400">
                            <li>Gửi mã OTP thật tới hộp thư Gmail của khách hàng.</li>
                            <li>Gửi thông báo liên hệ mới tới hòm thư của Admin.</li>
                            <li>Gửi phản hồi thư giải đáp thắc mắc tới email khách.</li>
                          </ul>
                        </div>
                        <div className="p-3 rounded-lg border border-rose-500/20 bg-rose-500/5">
                          <strong className="text-rose-700 dark:text-rose-400 font-bold block mb-1">🛡️ KHI TẮT GMAIL SMTP (Giá trị: 0):</strong>
                          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-400">
                            <li>Ngắt kết nối SMTP Google, chống spam và bot 100%.</li>
                            <li>Mã OTP thử nghiệm hiển thị trực tiếp cho khách / dev test.</li>
                            <li>Các chức năng Đặt sân, VietQR PayOS, Real-time chạy bình thường.</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB: ABOUT_US - QUẢN LÝ THÔNG TIN VỀ CHÚNG TÔI
                ================================================================= */}
            {activeTab === 'ABOUT_US' && (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-500" /> Quản Lý Thông Tin Về Chúng Tôi (About Us)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="/about-us"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-200 shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Xem Trang Thực Tế
                    </a>
                    <button
                      type="submit"
                      form="form-about-us-manage"
                      disabled={isSavingAboutUs}
                      className="px-5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02] disabled:opacity-60"
                    >
                      {isSavingAboutUs ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>{isSavingAboutUs ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
                    </button>
                  </div>
                </div>

                <form id="form-about-us-manage" onSubmit={handleSaveAboutUs} className="p-6 space-y-6 text-xs">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* CỘT TRÁI: THÔNG TIN CƠ BẢN & LIÊN HỆ */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b pb-2 border-slate-200 dark:border-emerald-900/40">
                        <MapPin className="w-4 h-4" /> Thông Tin Cơ Bản & Kênh Liên Hệ
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Tên Trung Tâm Thể Thao <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutUsData.ten_trung_tam || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, ten_trung_tam: e.target.value })}
                          placeholder="Ví dụ: Trung Tâm Thể Thao Sport247"
                          className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Hotline Đặt Sân <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={aboutUsData.hotline || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, hotline: e.target.value })}
                            placeholder="0816344504"
                            className={`w-full p-2.5 rounded-xl border font-bold font-mono ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Email Hỗ Trợ
                          </label>
                          <input
                            type="email"
                            value={aboutUsData.email || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, email: e.target.value })}
                            placeholder="sinhvienxoan@gmail.com"
                            className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Địa Chỉ Cụm Sân <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutUsData.dia_chi || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, dia_chi: e.target.value })}
                          placeholder="Biên Hòa - Đồng Nai"
                          className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Link Facebook Fanpage
                          </label>
                          <input
                            type="text"
                            value={aboutUsData.link_facebook || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, link_facebook: e.target.value })}
                            placeholder="https://facebook.com/sport247"
                            className={`w-full p-2.5 rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Link Zalo Tư Vấn
                          </label>
                          <input
                            type="text"
                            value={aboutUsData.link_zalo || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, link_zalo: e.target.value })}
                            placeholder="https://zalo.me/0816344504"
                            className={`w-full p-2.5 rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300 flex items-center justify-between">
                          <span>Đường Dẫn / Mã Nhúng Google Maps (iframe hoặc URL)</span>
                          <span className="text-[10px] lowercase text-emerald-500 font-normal">Tự động nhận diện thẻ &lt;iframe&gt;</span>
                        </label>
                        <input
                          type="text"
                          value={aboutUsData.link_map || ''}
                          onChange={(e) => {
                            let val = e.target.value;
                            const match = val.match(/src=["']([^"']+)["']/i);
                            if (match && match[1]) {
                              val = match[1];
                            }
                            setAboutUsData({ ...aboutUsData, link_map: val });
                          }}
                          placeholder="Dán mã <iframe src=...> hoặc link embed Google Maps..."
                          className={`w-full p-2.5 rounded-xl border font-mono text-[11px] ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                        {aboutUsData.link_map && (
                          <div className="mt-2 rounded-xl overflow-hidden border border-slate-700 h-32 bg-slate-900">
                            <iframe
                              title="Xem trước bản đồ"
                              src={aboutUsData.link_map}
                              width="100%"
                              height="100%"
                              style={{ border: 0 }}
                              allowFullScreen={false}
                              loading="lazy"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* CỘT PHẢI: NỘI DUNG GIỚI THIỆU CHI TIẾT */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b pb-2 border-slate-200 dark:border-emerald-900/40">
                        <FileText className="w-4 h-4" /> Nội Dung Giới Thiệu & Bài Viết
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Lời Giới Thiệu Ngắn (Summary)
                        </label>
                        <textarea
                          rows={3}
                          value={aboutUsData.gioi_thieu_ngan || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, gioi_thieu_ngan: e.target.value })}
                          placeholder="Mô tả tóm tắt ngắn gọn về trung tâm thể thao..."
                          className={`w-full p-2.5 rounded-xl border font-medium resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Bài Viết Giới Thiệu Chi Tiết (About Us Main Content)
                        </label>
                        <textarea
                          rows={7}
                          value={aboutUsData.bai_viet_about_us || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, bai_viet_about_us: e.target.value })}
                          placeholder="Nhập toàn bộ nội dung giới thiệu cơ sở vật chất, mặt sân cỏ, giàn đèn, dịch vụ tiện ích của Sport247..."
                          className={`w-full p-2.5 rounded-xl border font-medium resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-800/40' : 'bg-slate-50 border-slate-200'} space-y-2`}>
                        <div className="font-bold text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Đồng bộ thời gian thực
                        </div>
                        <p className="text-[11px] text-slate-700 dark:text-slate-400 font-medium leading-relaxed">
                          Khi bạn bấm <strong className="text-emerald-600 dark:text-emerald-400">&quot;Lưu Thay Đổi&quot;</strong>, toàn bộ thông tin này sẽ được cập nhật tức thì vào CSDL qua Stored Procedure và tự động hiển thị ra trang <strong>About Us</strong> và <strong>Chân trang (Footer)</strong> của website.
                        </p>
                      </div>
                    </div>

                  </div>

                  {/* NÚT LƯU CUỐI TRANG */}
                  <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                    <button
                      type="submit"
                      disabled={isSavingAboutUs}
                      className="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02] disabled:opacity-60"
                    >
                      {isSavingAboutUs ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{isSavingAboutUs ? 'Đang lưu...' : 'Lưu Thông Tin About Us'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =================================================================
                TAB 13: BANNER QUẢNG CÁO (BANNER)
                ================================================================= */}
            {activeTab === 'BANNER' && (() => {
              const pagedData = getPaginatedData(bannerList, 'BANNER', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-emerald-600" /> Quản Lý Banner Quảng Cáo Trang Chủ
                    </h3>
                  </div>
                  <button
                    onClick={() => setBannerModal({ isOpen: true, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: bannerList.length + 1, trang_thai: 1 } })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Banner Mới
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-28">HÌNH ẢNH / VIDEO</th>
                        <th className="p-4">TIÊU ĐỀ & LIÊN KẾT</th>
                        <th className="p-4 text-center">LOẠI</th>
                        <th className="p-4 text-center">THỨ TỰ</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {bannerList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">Chưa có banner nào. Hãy bấm &quot;Thêm Banner Mới&quot; để tạo.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-4">
                              {b.hinh_anh ? (
                                <img src={b.hinh_anh} alt={b.tieu_de || 'Banner'} className="w-24 h-14 object-cover rounded-lg border border-slate-200 dark:border-emerald-800 shadow-sm" />
                              ) : b.video_url ? (
                                <video src={b.video_url} className="w-24 h-14 object-cover rounded-lg border border-purple-500/40 bg-black" muted />
                              ) : (
                                <div className="w-24 h-14 rounded-lg bg-slate-200 dark:bg-emerald-950 flex items-center justify-center text-slate-400 font-bold text-[10px]">No Media</div>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="font-black text-sm text-slate-900 dark:text-white">{b.tieu_de || '(Không có tiêu đề)'}</div>
                              {(b.link_dieu_huong || b.lien_ket) && (
                                <a href={b.link_dieu_huong || b.lien_ket} target="_blank" rel="noreferrer" className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-0.5">
                                  🔗 {b.link_dieu_huong || b.lien_ket}
                                </a>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${b.loai_banner === 'VIDEO' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                }`}>
                                {b.loai_banner === 'VIDEO' ? '🎥 Video' : '🖼️ Hình Ảnh'}
                              </span>
                            </td>
                            <td className="p-4 text-center font-bold text-slate-700 dark:text-slate-200">
                              #{b.thu_tu ?? 1}
                            </td>
                            <td className="p-4 text-center">
                              {(() => {
                                const isBannerActive = (b.trang_thai as any) == 1 || (b.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleBannerStatus(b)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isBannerActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                      }`}
                                    title="Bấm để bật/tắt hiển thị trên trang chủ"
                                  >
                                    {isBannerActive ? '● Đang hiển thị' : '○ Tạm ẩn'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button
                                onClick={() => setBannerModal({
                                  isOpen: true,
                                  mode: 'EDIT',
                                  data: {
                                    ...b,
                                    link_dieu_huong: b.link_dieu_huong || b.lien_ket || '',
                                    trang_thai: ((b.trang_thai as any) == 1 || (b.trang_thai as any) === true) ? 1 : 0
                                  }
                                })}
                                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button onClick={() => handleDeleteBanner(b.id, b.tieu_de)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('BANNER', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 14: LIÊN HỆ & PHẢN HỒI (LIEN_HE)
                ================================================================= */}
            {activeTab === 'LIEN_HE' && (() => {
              const pagedData = getPaginatedData(lienHeList, 'LIEN_HE', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Mail className="w-5 h-5 text-emerald-600" /> Quản Lý Phản Hồi & Thắc Mắc Từ Khách Hàng
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      Chưa xử lý: {lienHeList.filter(l => (l.trang_thai_xu_ly || l.trang_thai) !== 'DA_XU_LY').length}
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      Tổng: {lienHeList.length}
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-[10px] md:text-xs lg:text-sm min-w-[700px] border-collapse">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[10px] md:text-xs tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4 whitespace-nowrap">NGƯỜI GỬI</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">THÔNG TIN LIÊN HỆ</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TIÊU ĐỀ & NỘI DUNG</th>
                        <th className="p-3 md:p-4 text-center whitespace-nowrap">NGÀY GỬI</th>
                        <th className="p-3 md:p-4 text-center whitespace-nowrap">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 text-right whitespace-nowrap">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                      {lienHeList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">Chưa có phản hồi liên hệ nào từ khách hàng.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((lh) => (
                          <tr key={lh.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-3 md:p-4 whitespace-nowrap">
                              <div className="font-black text-xs md:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate max-w-[120px] md:max-w-[160px]">{lh.ho_ten}</span>
                              </div>
                            </td>
                            <td className="p-3 md:p-4 whitespace-nowrap space-y-0.5">
                              {lh.email && (
                                <div className="text-slate-600 dark:text-slate-300 font-mono text-[10px] md:text-xs max-w-[140px] md:max-w-[180px] lg:max-w-[220px] truncate" title={lh.email}>
                                  ✉️ {lh.email}
                                </div>
                              )}
                              {lh.so_dien_thoai && (
                                <div className="font-mono text-emerald-700 dark:text-emerald-400 font-bold text-[10px] md:text-xs">
                                  📞 {lh.so_dien_thoai}
                                </div>
                              )}
                            </td>
                            <td className="p-3 md:p-4 whitespace-nowrap max-w-[160px] md:max-w-[240px] lg:max-w-xs">
                              <div className="font-black text-slate-900 dark:text-white truncate" title={lh.tieu_de || ''}>
                                {lh.tieu_de || '(Không có tiêu đề)'}
                              </div>
                              <div className="text-slate-700 dark:text-slate-400 font-medium truncate text-[10px] md:text-[11px] mt-0.5" title={lh.noi_dung}>
                                {lh.noi_dung}
                              </div>
                            </td>
                            <td className={`p-3 md:p-4 text-center font-mono whitespace-nowrap text-[10px] md:text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                              {lh.ngay_gui ? formatVNDate(lh.ngay_gui) : '---'}
                            </td>
                            <td className="p-3 md:p-4 text-center whitespace-nowrap">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-black select-none ${(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY')
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse'
                                  }`}
                              >
                                {(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY') ? '✓ Đã xử lý' : '⏳ Chưa xử lý'}
                              </span>
                            </td>
                            <td className="p-3 md:p-4 text-right space-x-1.5 whitespace-nowrap">
                              {!(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY' || lh.noi_dung_tra_loi) && (
                                <button
                                  onClick={() => setReplyLienHeModal({
                                    isOpen: true,
                                    data: lh,
                                    tieu_de_tra_loi: `Phản hồi yêu cầu: ${lh.tieu_de || 'Đặt sân / Dịch vụ Sport247'}`,
                                    noi_dung_tra_loi: '',
                                    isSubmitting: false,
                                  })}
                                  className="p-1.5 md:p-2 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-950/70 dark:hover:bg-blue-900 text-blue-800 dark:text-blue-200 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm text-[10px] md:text-xs"
                                  title="Soạn thư trả lời khách hàng"
                                >
                                  <MessageSquareReply className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Trả lời
                                </button>
                              )}
                              <button onClick={() => setLienHeDetailModal({ isOpen: true, data: lh })} className="p-1.5 md:p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs">
                                <Eye className="w-3.5 h-3.5" /> Xem
                              </button>
                              <button onClick={() => handleDeleteLienHe(lh.id, lh.ho_ten)} className="p-1.5 md:p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs">
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('LIEN_HE', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: QUẢN LÝ VOUCHER & KHUYẾN MÃI (VOUCHER)
                ================================================================= */}
            {activeTab === 'VOUCHER' && (() => {
              if (portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerHasVoucher) {
                return (
                  <div className={`rounded-2xl border p-8 text-center shadow-xl max-w-2xl mx-auto my-6 ${isDarkMode ? 'bg-[#0b132b] border-purple-500/30 text-white' : 'bg-white border-purple-200 text-slate-900'}`}>
                    <div className="w-16 h-16 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                      <Ticket className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black mb-2">
                      {activeOwnerPkgExpired
                        ? `Gói phần mềm của cơ sở "${activeOwnerCoSo.ten_co_so}" đã hết hạn`
                        : 'Kho Voucher & Khuyến Mãi Dành Riêng Cho Gói 3 - Toàn Diện'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-5">
                      Cơ sở <strong>{activeOwnerCoSo.ten_co_so}</strong> hiện đang sử dụng{' '}
                      <strong className="text-amber-500">{activeOwnerCoSo.ten_goi || 'gói chưa hỗ trợ Voucher'}</strong>.{' '}
                      {activeOwnerPkgExpired
                        ? 'Vui lòng liên hệ Quản trị viên gia hạn gói để tiếp tục phát hành mã giảm giá.'
                        : 'Hãy nâng cấp cơ sở lên Gói 3 - Toàn Diện để tạo mã giảm giá theo %, tiền mặt và mở khóa không giới hạn sân.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal(3)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-300" /> Nâng Cấp Gói 3 (Ví Thu Hộ / QR PayOS)
                    </button>
                  </div>
                );
              }
              const filteredVouchers = voucherList.filter((v) => {
                const matchSearch = !voucherSearch.trim() ||
                  v.ma_code.toLowerCase().includes(voucherSearch.toLowerCase()) ||
                  v.tieu_de.toLowerCase().includes(voucherSearch.toLowerCase()) ||
                  (v.mo_ta && v.mo_ta.toLowerCase().includes(voucherSearch.toLowerCase()));
                const isActive = (v.trang_thai as any) == 1 || (v.trang_thai as any) === true;
                const matchStatus = voucherFilterStatus === 'ALL' ||
                  (voucherFilterStatus === 'ACTIVE' && isActive) ||
                  (voucherFilterStatus === 'INACTIVE' && !isActive);
                return matchSearch && matchStatus;
              });
              const pagedData = getPaginatedData(filteredVouchers, 'VOUCHER', 10);

              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                {/* Header Toolbar */}
                <div className={`p-4 md:p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Ticket className="w-5 h-5 text-emerald-600" /> Quản Lý Mã Giảm Giá & Kho Voucher
                    </h3>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                      Tạo mã khuyến mãi bạn mới, ưu đãi giờ vàng, giảm giá theo % hoặc tiền mặt
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={voucherSearch}
                        onChange={(e) => {
                          setVoucherSearch(e.target.value);
                          setTabPage('VOUCHER', 1);
                        }}
                        placeholder="Tìm mã hoặc tên..."
                        className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs font-bold ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>
                    {/* Filter Status */}
                    <select
                      value={voucherFilterStatus}
                      onChange={(e) => {
                        setVoucherFilterStatus(e.target.value);
                        setTabPage('VOUCHER', 1);
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="ALL">Tất Cả Trạng Thái</option>
                      <option value="ACTIVE">Đang Kích Hoạt</option>
                      <option value="INACTIVE">Đã Tắt / Tạm Dừng</option>
                    </select>

                    <button
                      onClick={() => setVoucherModal({
                        isOpen: true,
                        mode: 'ADD',
                        data: {
                          ma_code: '',
                          tieu_de: '',
                          mo_ta: '',
                          loai_giam: 'PHAN_TRAM',
                          gia_tri_giam: 10,
                          giam_toi_da: 50000,
                          don_toi_thieu: 0,
                          chi_danh_cho_khach_moi: 0,
                          gio_bat_dau: '',
                          gio_ket_thuc: '',
                          thu_trong_tuan: '',
                          so_luong: '' as any,
                          trang_thai: 1,
                          ma_co_so: portalMode === 'CHU_SAN' ? (selectedOwnerCoSoId || null) : null
                        }
                      })}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Voucher
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4">MÃ CODE & TIÊU ĐỀ</th>
                        <th className="p-3 md:p-4">MỨC GIẢM</th>
                        <th className="p-3 md:p-4">ĐIỀU KIỆN ÁP DỤNG</th>
                        <th className="p-3 md:p-4 text-center">SỐ LƯỢNG / ĐÃ DÙNG</th>
                        <th className="p-3 md:p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {filteredVouchers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                            Chưa có voucher nào phù hợp. Hãy bấm &quot;Thêm Voucher&quot; để tạo mới.
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((v) => {
                          const isActive = (v.trang_thai as any) == 1 || (v.trang_thai as any) === true;
                          const isKhachMoi = (v.chi_danh_cho_khach_moi as any) == 1 || (v.chi_danh_cho_khach_moi as any) === true;

                          return (
                            <tr key={v.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                              {/* Cột 1: Mã code & Tiêu đề */}
                              <td className="p-3 md:p-4">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-mono font-black text-xs px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 tracking-wider">
                                    {v.ma_code}
                                  </span>
                                  {isKhachMoi && (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-black bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                      Bạn Mới
                                    </span>
                                  )}
                                  {v.thu_trong_tuan && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                                      T{v.thu_trong_tuan.split(',').join('-T')}
                                    </span>
                                  )}
                                  {v.ten_co_so ? (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 truncate max-w-[180px]" title={v.ten_co_so}>
                                      {v.ten_co_so}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30">
                                      Toàn hệ thống
                                    </span>
                                  )}
                                </div>
                                <div className="font-black text-sm text-slate-900 dark:text-white">{v.tieu_de}</div>
                                {v.mo_ta && (
                                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5 max-w-sm truncate" title={v.mo_ta}>
                                    {v.mo_ta}
                                  </div>
                                )}
                              </td>

                              {/* Cột 2: Mức giảm */}
                              <td className="p-3 md:p-4">
                                <div className="font-black text-emerald-600 dark:text-emerald-400 text-sm font-mono">
                                  {v.loai_giam === 'PHAN_TRAM' ? `${v.gia_tri_giam}%` : `${Number(v.gia_tri_giam).toLocaleString('vi-VN')} đ`}
                                </div>
                                {v.loai_giam === 'PHAN_TRAM' && v.giam_toi_da ? (
                                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                                    Tối đa: <span className="font-mono text-emerald-700 dark:text-emerald-400 font-black">{Number(v.giam_toi_da).toLocaleString('vi-VN')} đ</span>
                                  </div>
                                ) : (
                                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                                    {v.loai_giam === 'PHAN_TRAM' ? 'Không giới hạn tối đa' : 'Giảm trực tiếp'}
                                  </div>
                                )}
                              </td>

                              {/* Cột 3: Điều kiện áp dụng */}
                              <td className="p-3 md:p-4 space-y-1">
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                  {Number(v.don_toi_thieu) > 0 ? (
                                    <span>Đơn từ: <strong className="font-mono text-emerald-700 dark:text-emerald-400 font-black">{Number(v.don_toi_thieu).toLocaleString('vi-VN')} đ</strong></span>
                                  ) : (
                                    <span className="text-slate-700 dark:text-slate-300 font-semibold">Không yêu cầu đơn tối thiểu</span>
                                  )}
                                </div>
                                {v.gio_bat_dau && v.gio_ket_thuc && (
                                  <div className="text-xs font-black text-amber-700 dark:text-amber-400 font-mono flex items-center gap-1 mt-0.5 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-500/30 w-fit">
                                    <span>⏰ Khung giờ: {v.gio_bat_dau} - {v.gio_ket_thuc}</span>
                                  </div>
                                )}
                              </td>

                              {/* Cột 4: Số lượng & Đã dùng */}
                              <td className="p-3 md:p-4 text-center">
                                <div className="font-mono font-bold text-xs flex items-center justify-center gap-1">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-black">{v.so_luong_da_dung || 0}</span>
                                  {v.so_luong && Number(v.so_luong) > 0 ? (
                                    <span className="text-slate-700 dark:text-slate-300 font-bold"> / {v.so_luong}</span>
                                  ) : (
                                    <span className="text-amber-600 dark:text-amber-400 font-sans font-black text-[10px] ml-1 bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/30">
                                      ∞ Vô hạn
                                    </span>
                                  )}
                                </div>
                                {v.so_luong && Number(v.so_luong) > 0 ? (
                                  <div className="w-20 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mx-auto mt-1 overflow-hidden">
                                    <div
                                      className="bg-emerald-500 h-full rounded-full"
                                      style={{ width: `${Math.min(100, Math.round(((v.so_luong_da_dung || 0) / Number(v.so_luong)) * 100))}%` }}
                                    />
                                  </div>
                                ) : (
                                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">Không giới hạn</div>
                                )}
                              </td>

                              {/* Cột 5: Trạng thái */}
                              <td className="p-3 md:p-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleVoucherStatus(v)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all hover:scale-105 ${
                                    isActive
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                  }`}
                                  title="Bấm để Đổi Trạng Thái Bật/Tắt"
                                >
                                  {isActive ? '✓ Đang Bật' : '✕ Đã Tắt'}
                                </button>
                              </td>

                              {/* Cột 6: Thao tác */}
                              <td className="p-3 md:p-4 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => setVoucherModal({
                                    isOpen: true,
                                    mode: 'EDIT',
                                    data: {
                                      ...v,
                                      chi_danh_cho_khach_moi: isKhachMoi ? 1 : 0,
                                      trang_thai: isActive ? 1 : 0
                                    }
                                  })}
                                  className="p-1.5 md:p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs"
                                  title="Chỉnh sửa voucher"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteVoucher(v.id, v.ma_code)}
                                  className="p-1.5 md:p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs"
                                  title="Xóa voucher"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('VOUCHER', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 15: LOẠI TIN TỨC (LOAI_TIN_TUC)
                ================================================================= */}
            {activeTab === 'LOAI_TIN_TUC' && (() => {
              const pagedData = getPaginatedData(loaiTinList, 'LOAI_TIN_TUC', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <FolderTree className="w-5 h-5 text-emerald-600" /> Quản Lý Loại / Danh Mục Tin Tức
                    </h3>
                  </div>
                  <button
                    onClick={() => setLoaiTinModal({ isOpen: true, mode: 'ADD', data: { ten_loai: '', trang_thai: 1 } })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Loại Tin
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-24">MÃ LOẠI</th>
                        <th className="p-4">TÊN LOẠI TIN TỨC</th>
                        <th className="p-4 text-center">SỐ BÀI VIẾT</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {loaiTinList.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">Chưa có loại tin tức nào.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((lt) => {
                          const articleCount = newsList.filter((n) => Number(n.ma_loai_tin) === Number(lt.id)).length;
                          return (
                          <tr key={lt.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className={`p-4 font-mono font-black ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>#{lt.id}</td>
                            <td className="p-4 font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                              📁 {lt.ten_loai}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border ${
                                articleCount > 0
                                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/40'
                                  : 'bg-slate-50 dark:bg-[#070d1e] text-slate-400 border-slate-200 dark:border-slate-800'
                              }`}>
                                📄 {articleCount} bài viết
                              </span>
                            </td>
                            <td className="p-4 text-center">`;
                              {(() => {
                                const isLoaiActive = (lt.trang_thai as any) == 1 || (lt.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleLoaiTinStatus(lt)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isLoaiActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                      }`}
                                    title="Bấm để kích hoạt hoặc tạm ẩn"
                                  >
                                    {isLoaiActive ? '● Hoạt động' : '○ Tạm ẩn'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button onClick={() => setLoaiTinModal({
                                isOpen: true,
                                mode: 'EDIT',
                                data: {
                                  ...lt,
                                  trang_thai: ((lt.trang_thai as any) == 1 || (lt.trang_thai as any) === true) ? 1 : 0
                                }
                              })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button onClick={() => handleDeleteLoaiTin(lt.id, lt.ten_loai)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </td>
                          </tr>
                        );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('LOAI_TIN_TUC', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 16: TIN TỨC & BÀI VIẾT (TIN_TUC)
                ================================================================= */}
            {activeTab === 'TIN_TUC' && (() => {
              const pagedData = getPaginatedData(newsList, 'TIN_TUC', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-600" /> Quản Lý Tin Tức & Bài Viết
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      if (loaiTinList.length === 0) {
                        setToastMessage({ type: 'error', message: '⚠️ Vui lòng tạo ít nhất 1 Loại tin tức trước khi viết bài!' });
                        return;
                      }
                      setNewsModal({
                        isOpen: true,
                        mode: 'ADD',
                        data: {
                          ma_loai_tin: loaiTinList[0]?.id,
                          tieu_de: '',
                          tom_tat: '',
                          noi_dung: '',
                          hinh_anh: '',
                          trang_thai: 1
                        }
                      });
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Viết Tin Tức Mới
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-28">HÌNH ẢNH</th>
                        <th className="p-4">TIÊU ĐỀ & TÓM TẮT</th>
                        <th className="p-4">DANH MỤC</th>
                        <th className="p-4 text-center">LƯỢT XEM</th>
                        <th className="p-4 text-center">NGÀY ĐĂNG</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {newsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">Chưa có bài viết tin tức nào. Hãy bấm &quot;Viết Tin Tức Mới&quot; để tạo bài viết đầu tiên.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((nw) => (
                          <tr key={nw.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-4">
                              {nw.hinh_anh ? (
                                <img src={nw.hinh_anh} alt={nw.tieu_de} className="w-24 h-16 object-cover rounded-xl border border-slate-200 dark:border-emerald-800 shadow-sm" />
                              ) : (
                                <div className="w-24 h-16 rounded-xl bg-slate-200 dark:bg-emerald-950 flex items-center justify-center text-slate-400 font-bold text-[10px]">No Image</div>
                              )}
                            </td>
                            <td className="p-4 max-w-sm">
                              <div className="font-black text-sm text-slate-900 dark:text-white line-clamp-1">{nw.tieu_de}</div>
                              <div className="text-slate-700 dark:text-slate-400 font-medium line-clamp-2 text-[11px] mt-0.5">{nw.tom_tat}</div>
                            </td>
                            <td className="p-4 font-bold text-emerald-700 dark:text-emerald-400">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/40 text-[11px]">
                                {nw.ten_loai || 'Chung'}
                              </span>
                            </td>
                            <td className="p-4 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                              👁️ {nw.luot_xem ?? 0}
                            </td>
                            <td className={`p-4 text-center font-mono font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                              {nw.ngay_dang ? formatVNDate(nw.ngay_dang) : '---'}
                            </td>
                            <td className="p-4 text-center">
                              {(() => {
                                const isNewsActive = (nw.trang_thai as any) == 1 || (nw.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleTinTucStatus(nw)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isNewsActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                      }`}
                                    title="Bấm để xuất bản hoặc chuyển về bản nháp"
                                  >
                                    {isNewsActive ? '● Đã xuất bản' : '○ Bản nháp'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <a
                                href={`/tin-tuc?id=${nw.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="p-2 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-950 dark:hover:bg-blue-900 text-blue-800 dark:text-blue-200 cursor-pointer font-bold inline-flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> Xem
                              </a>
                              <button onClick={() => setNewsModal({
                                isOpen: true,
                                mode: 'EDIT',
                                data: {
                                  ...nw,
                                  trang_thai: ((nw.trang_thai as any) == 1 || (nw.trang_thai as any) === true) ? 1 : 0
                                }
                              })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button onClick={() => handleDeleteTinTuc(nw.id, nw.tieu_de)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('TIN_TUC', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

          </div>
        </div>
      </div>

      {/* =====================================================================
          CÁC MODAL THÊM / SỬA CHO 11 BẢNG
          ===================================================================== */}

      {/* 1. Modal Sân Bóng (San_Bong) - Giao diện hình chữ nhật ngang nhỏ gọn */}
      {courtModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl lg:max-w-5xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <span>{courtModal.mode === 'ADD' ? '⚽ Thêm Sân Bóng Mới' : '✏️ Cập Nhật Sân Bóng'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setCourtModal({ isOpen: false, mode: 'ADD', data: {} })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourt} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

                {/* CỘT TRÁI (COL-SPAN-6): THÔNG TIN CƠ BẢN VÀ HÌNH ẢNH SÂN */}
                <div className="lg:col-span-6 space-y-3">
                  {/* Hàng 1: Tên Sân Bóng & Loại Sân */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Tên Sân Bóng *</label>
                      <input
                        type="text"
                        required
                        value={courtModal.data.ten_san || ''}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, ten_san: e.target.value } })}
                        placeholder="Ví dụ: Sân 5D Sân VIP"
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Loại Sân *</label>
                      <select
                        value={courtModal.data.ma_loai_san || categoryList[0]?.id || 1}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, ma_loai_san: Number(e.target.value) } })}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      >
                        {categoryList.map((l) => (
                          <option key={l.id} value={l.id}>{l.ten_loai}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Hàng 2: Đơn Giá Theo Phút & Trạng Thái Vận Hành */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Đơn Giá (VNĐ/phút) *</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        required
                        value={courtModal.data.don_gia_phut !== undefined && courtModal.data.don_gia_phut !== null ? courtModal.data.don_gia_phut : ''}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, don_gia_phut: parseCleanNumberInput(e.target.value, true) } })}
                        placeholder="Ví dụ: 5000"
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                      <div className="text-[10px] text-slate-500 mt-1 font-medium">
                        💡 {Number(courtModal.data.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút = {(Number(courtModal.data.don_gia_phut || 0) * 60).toLocaleString('vi-VN')} đ/giờ
                      </div>
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Trạng Thái Vận Hành</label>
                      <select
                        value={courtModal.data.trang_thai || 'SAN_SANG'}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, trang_thai: e.target.value as any } })}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      >
                        <option value="SAN_SANG">Sẵn Sàng Vận Hành</option>
                        <option value="KHOA_SAN">🔒 Khóa Sân (Tạm Ngưng Đặt Online)</option>
                        <option value="BAO_TRI">Bảo Trì / Sửa Chữa</option>
                      </select>
                    </div>
                  </div>

                  {/* Hàng 3: Hình Ảnh Sân Bóng (Cloudinary) */}
                  <div className={`p-3 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <label className="block font-black uppercase mb-1.5 text-slate-400 text-[11px]">Hình Ảnh Sân Bóng (Cloudinary)</label>

                    {/* Xem trước ảnh */}
                    {courtModal.data.hinh_anh ? (
                      <div className="relative w-full h-24 sm:h-28 rounded-xl overflow-hidden border border-emerald-500/40 bg-slate-900 group shadow-sm mb-2">
                        <img
                          src={courtModal.data.hinh_anh}
                          alt="Ảnh sân bóng"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900240041-dd2c1bb50c1e?w=300';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setPendingCourtImageFile(null);
                            setCourtModal({ ...courtModal, data: { ...courtModal.data, hinh_anh: '' } });
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white shadow-md cursor-pointer transition-colors"
                          title="Xóa ảnh này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-1 left-1.5 text-[9px] text-emerald-300 bg-black/85 px-2 py-0.5 rounded font-mono truncate max-w-[85%] border border-emerald-500/30">
                          {pendingCourtImageFile
                            ? '📁 File máy tính (Lưu để Up)'
                            : (courtModal.data.hinh_anh.includes('cloudinary.com')
                              ? '☁️ Cloudinary'
                              : '🔗 Link chờ Lưu & Up')}
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-20 sm:h-24 rounded-xl border border-dashed border-slate-700 bg-slate-950/40 flex flex-col items-center justify-center text-slate-500 gap-1 mb-2">
                        <Upload className="w-5 h-5 text-slate-600" />
                        <span className="text-[10px]">Chưa có hình ảnh sân bóng</span>
                      </div>
                    )}

                    {/* Dán link & Nút chọn file */}
                    <div className="space-y-1">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={pendingCourtImageFile ? `[File máy tính]: ${pendingCourtImageFile.name}` : (courtModal.data.hinh_anh || '')}
                          onChange={(e) => {
                            setPendingCourtImageFile(null);
                            setCourtModal({ ...courtModal, data: { ...courtModal.data, hinh_anh: e.target.value } });
                          }}
                          placeholder="Dán link ảnh hoặc chọn file..."
                          className={`flex-1 px-2.5 py-1.5 text-xs rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />

                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs cursor-pointer transition-all shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{pendingCourtImageFile ? 'Đổi file' : 'Chọn file'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setPendingCourtImageFile(file);
                                const previewUrl = URL.createObjectURL(file);
                                setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: previewUrl } }));
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* CỘT PHẢI (COL-SPAN-6): TIỆN ÍCH & ĐẶC QUYỀN SÂN (DYNAMIC LIST ADD/EDIT/DELETE) */}
                <div className={`lg:col-span-6 p-4 rounded-2xl border flex flex-col justify-between ${
                  isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/50' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800/60 dark:border-emerald-900/40">
                      <div>
                        <label className="block font-black uppercase text-emerald-400 text-xs">
                          Tiện Ích & Đặc Quyền Sân
                        </label>
                        <span className="text-[10px] text-slate-400">
                          Tùy chỉnh danh sách hiển thị ({courtAmenitiesList.length} mục)
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddAmenityRow}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-sm flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        <span>Thêm Tiện Ích</span>
                      </button>
                    </div>

                    {/* Danh sách các dòng tiện ích */}
                    {courtAmenitiesList.length === 0 ? (
                      <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-700/60 space-y-2">
                        <Sparkles className="w-6 h-6 mx-auto text-emerald-400 opacity-70" />
                        <p className="text-xs text-slate-400">Chưa có tiện ích nào cho sân này.</p>
                        <button
                          type="button"
                          onClick={handleAddAmenityRow}
                          className="text-xs font-bold text-emerald-400 hover:text-emerald-300 underline cursor-pointer"
                        >
                          + Bấm vào đây để thêm dòng tiện ích đầu tiên
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {courtAmenitiesList.map((item, index) => (
                          <div key={index} className="flex items-center gap-2 group animate-in fade-in duration-150">
                            <span className="w-6 text-center text-[10px] font-bold text-slate-500 shrink-0">
                              #{index + 1}
                            </span>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => handleUpdateAmenityRow(index, e.target.value)}
                              placeholder={`Tiện ích #${index + 1} (Ví dụ: Mặt cỏ FIFA 2 sao, Đèn LED...)`}
                              className={`flex-1 px-3 py-1.5 rounded-xl border font-medium text-xs transition-colors ${
                                isDarkMode 
                                  ? 'bg-slate-900 border-slate-700/80 text-white focus:border-emerald-500' 
                                  : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-500'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteAmenityRow(index)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                              title="Xóa dòng tiện ích này"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Gợi ý thêm nhanh tiện ích phổ biến */}
                  <div className="pt-2.5 mt-2.5 border-t border-slate-800/60 dark:border-emerald-900/40">
                    <p className="text-[10px] font-bold text-slate-400 mb-1.5">⚡ Gợi ý thêm nhanh:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Mặt cỏ nhân tạo FIFA 2 sao',
                        'Hệ thống đèn LED cao áp',
                        'Khán đài & Bãi xe ô tô',
                        'Bóng thi đấu & Nước uống',
                        'Thảm sàn Taraflex chống trượt',
                        'Bàn bóng bàn thi đấu ITTF'
                      ].map((suggest, sIdx) => (
                        <button
                          key={sIdx}
                          type="button"
                          onClick={() => handleAddTemplateAmenity(suggest)}
                          className="text-[10px] px-2 py-0.5 rounded-lg border border-slate-700 hover:border-emerald-500/60 text-slate-300 hover:text-emerald-400 bg-slate-900/60 cursor-pointer transition-all active:scale-95"
                        >
                          + {suggest}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

              {/* Footer Modal: Nút Hủy & Lưu Sân Bóng */}
              <div className="flex justify-end items-center gap-2.5 pt-3 border-t border-slate-800/60 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setCourtModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-4 py-2 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer text-xs transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer disabled:opacity-50 text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                >
                  {isUploadingImage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{isUploadingImage ? 'Đang tải ảnh...' : 'Lưu Sân Bóng'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Admin Quét VietQR Chi Trả Rút Tiền Chủ Sân (Cách 1) */}
      {payoutProcessModal.isOpen && payoutProcessModal.item && (() => {
        const yc = payoutProcessModal.item;
        const binCode = yc.ma_bin_ngan_hang || '970422';
        const qrUrl = `https://img.vietqr.io/image/${binCode}-${yc.so_tai_khoan}-compact2.png?amount=${Math.round(Number(yc.so_tien_rut || 0))}&addInfo=${encodeURIComponent(`CHITRA_YCRT${yc.id}`)}&accountName=${encodeURIComponent(yc.ten_chu_tai_khoan || '')}`;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-4 text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/40">
                <h3 className="font-black text-base">💸 Chi Trả Rút Tiền #YCRT-{yc.id}</h3>
                <button type="button" onClick={() => setPayoutProcessModal({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' })}><X className="w-5 h-5" /></button>
              </div>
              <div className="text-center space-y-2">
                <div className="p-2.5 bg-white rounded-2xl inline-block border-2 border-emerald-500/40">
                  <img src={qrUrl} alt="VietQR Chi Trả Chủ Sân" className="w-52 h-52 object-contain" />
                </div>
                <div className="text-base font-black text-emerald-400">{Number(yc.so_tien_rut || 0).toLocaleString('vi-VN')} đ</div>
                <div className="text-slate-400">
                  {yc.ten_ngan_hang} • <b className="font-mono text-white">{yc.so_tai_khoan}</b> • {yc.ten_chu_tai_khoan}
                </div>
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="block font-bold mb-1">Mã giao dịch ngân hàng (tùy chọn)</label>
                  <input
                    type="text"
                    value={payoutProcessModal.ma_giao_dich_chi}
                    onChange={(e) => setPayoutProcessModal((p) => ({ ...p, ma_giao_dich_chi: e.target.value }))}
                    placeholder="VD: FT26336123456"
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Ghi chú Admin</label>
                  <input
                    type="text"
                    value={payoutProcessModal.ghi_chu_admin}
                    onChange={(e) => setPayoutProcessModal((p) => ({ ...p, ghi_chu_admin: e.target.value }))}
                    placeholder="VD: Đã chuyển khoản đối soát"
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  disabled={isProcessingPayout}
                  onClick={() => handleAdminProcessPayout('TU_CHOI')}
                  className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 font-black cursor-pointer"
                >
                  Từ Chối
                </button>
                <button
                  type="button"
                  disabled={isProcessingPayout}
                  onClick={() => handleAdminProcessPayout('DA_CHUYEN_KHOAN')}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer"
                >
                  {isProcessingPayout ? 'Đang xử lý...' : '✅ Xác Nhận Đã Chuyển Khoản'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Modal Loại Sân (Loai_San - Chỉ Admin Sàn) */}
      {loaiSanModal.isOpen && portalMode === 'ADMIN' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{loaiSanModal.mode === 'ADD' ? '🏟️ Thêm Loại Sân' : '✏️ Cập Nhật Loại Sân'}</h3>
              <button onClick={() => setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveLoaiSan} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Loại Sân *</label>
                <input
                  type="text"
                  required
                  value={loaiSanModal.data.ten_loai || ''}
                  onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, ten_loai: e.target.value } })}
                  placeholder="Ví dụ: Sân 5 người, Sân 7 người, Sân 11..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-black uppercase text-[11px]">Icon / Biểu Tượng Môn Thể Thao</label>
                  <label className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                    isUploadingLoaiSanIcon ? 'opacity-50 pointer-events-none' : 'hover:scale-105 active:scale-95'
                  } ${isDarkMode ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-900/60' : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'}`}>
                    <span>{isUploadingLoaiSanIcon ? '⏳ Đang tải lên Cloudinary...' : '☁️ Tải ảnh / SVG'}</span>
                    <input
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg"
                      className="hidden"
                      disabled={isUploadingLoaiSanIcon}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setToastMessage({ type: 'error', message: 'Kích thước file tối đa là 5MB!' });
                          return;
                        }
                        setIsUploadingLoaiSanIcon(true);
                        try {
                          const formData = new FormData();
                          formData.append('image', file);
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                            body: formData,
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setLoaiSanModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, icon: data.url },
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh icon lên Cloudinary thành công!' });
                          } else {
                            setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
                          }
                        } catch (err: any) {
                          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối upload Cloudinary' });
                        } finally {
                          setIsUploadingLoaiSanIcon(false);
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={loaiSanModal.data.icon || ''}
                    onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: e.target.value } })}
                    onBlur={async (e) => {
                      const url = e.target.value.trim();
                      if (url && (url.startsWith('http://') || url.startsWith('https://')) && !url.includes('cloudinary.com')) {
                        setIsUploadingLoaiSanIcon(true);
                        try {
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ url })
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setLoaiSanModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, icon: data.url }
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh từ link và lưu lên Cloudinary!' });
                          }
                        } catch (err) {
                          console.warn('Lỗi auto upload link sang Cloudinary:', err);
                        } finally {
                          setIsUploadingLoaiSanIcon(false);
                        }
                      }
                    }}
                    placeholder="Dán link ảnh (https://...) hoặc chọn Emoji..."
                    className={`flex-1 p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl border overflow-hidden shrink-0 shadow-inner ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'}`}>
                    <span>{getSportIcon(loaiSanModal.data.ten_loai, loaiSanModal.data.icon)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className={`text-[10px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Gợi ý nhanh:</span>
                  <div className="flex flex-wrap gap-1">
                    {['⚽', '🎾', '🏸', '🏀', '🏓', '🏐', '🟡', '🏟️'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: emoji } })}
                        className="px-2 py-1 rounded-lg text-sm bg-slate-800/60 hover:bg-slate-700 border border-slate-700/80 cursor-pointer transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                    {loaiSanModal.data.icon && (
                      <button
                        type="button"
                        onClick={() => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: '' } })}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-rose-400 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 cursor-pointer transition-all"
                        title="Xóa icon để dùng tự động theo tên sân"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Mô Tả Chi Tiết</label>
                <textarea
                  rows={3}
                  value={loaiSanModal.data.mo_ta || ''}
                  onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, mo_ta: e.target.value } })}
                  placeholder="Mô tả chất liệu mặt cỏ, tiêu chuẩn thi đấu..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Loại Sân</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal Dịch Vụ (Dich_Vu) */}
      {serviceModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{serviceModal.mode === 'ADD' ? '🥤 Thêm Dịch Vụ Mới' : '✏️ Cập Nhật Dịch Vụ'}</h3>
              <button onClick={() => setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveService} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Dịch Vụ / Nước Uống *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nước khoáng Lavie 500ml"
                  value={serviceModal.data.ten_dich_vu || ''}
                  onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, ten_dich_vu: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* HÌNH ẢNH DỊCH VỤ / SẢN PHẨM */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-black uppercase text-[11px]">Hình Ảnh Sản Phẩm / Dịch Vụ</label>
                  <label className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                    isUploadingServiceImage ? 'opacity-50 pointer-events-none' : 'hover:scale-105 active:scale-95'
                  } ${isDarkMode ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-900/60' : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'}`}>
                    <span>{isUploadingServiceImage ? '⏳ Đang tải lên Cloudinary...' : '☁️ Tải ảnh lên'}</span>
                    <input
                      type="file"
                      accept=".png,.webp,.jpg,.jpeg,.svg"
                      className="hidden"
                      disabled={isUploadingServiceImage}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setToastMessage({ type: 'error', message: 'Kích thước file tối đa là 5MB!' });
                          return;
                        }
                        setIsUploadingServiceImage(true);
                        try {
                          const formData = new FormData();
                          formData.append('image', file);
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                            body: formData,
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setServiceModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, hinh_anh: data.url },
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh lên Cloudinary thành công!' });
                          } else {
                            setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
                          }
                        } catch (err: any) {
                          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối upload Cloudinary' });
                        } finally {
                          setIsUploadingServiceImage(false);
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={serviceModal.data.hinh_anh || ''}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, hinh_anh: e.target.value } })}
                    onBlur={async (e) => {
                      const url = e.target.value.trim();
                      if (url && (url.startsWith('http://') || url.startsWith('https://')) && !url.includes('cloudinary.com')) {
                        setIsUploadingServiceImage(true);
                        try {
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ url })
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setServiceModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, hinh_anh: data.url }
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã lưu ảnh từ link lên Cloudinary thành công!' });
                          }
                        } catch (err) {
                          console.warn('Lỗi auto upload link sang Cloudinary:', err);
                        } finally {
                          setIsUploadingServiceImage(false);
                        }
                      }
                    }}
                    placeholder="Dán link ảnh (https://...) hoặc tải ảnh từ máy tính"
                    className={`flex-1 p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  {serviceModal.data.hinh_anh ? (
                    <div className="relative group shrink-0">
                      <img
                        src={serviceModal.data.hinh_anh}
                        alt="Preview"
                        className="w-10 h-10 object-cover rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).onerror = null;
                          (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, hinh_anh: '' } })}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-black cursor-pointer shadow hover:bg-rose-600"
                        title="Xóa ảnh"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 opacity-40 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'}`}>
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Đơn Giá Bán (VNĐ) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="Ví dụ: 15000"
                    value={serviceModal.data.don_gia !== undefined && serviceModal.data.don_gia !== null ? serviceModal.data.don_gia : ''}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_gia: parseCleanNumberInput(e.target.value) } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-black uppercase text-[11px]">Đơn Vị Tính *</label>
                    <div className="flex items-center gap-1">
                      {['Chai', 'Lon', 'Bộ', 'Đôi', 'Gói'].map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_vi_tinh: unit } })}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                            serviceModal.data.don_vi_tinh === unit
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Chai, Lon, Gói, Bộ..."
                    value={serviceModal.data.don_vi_tinh !== undefined ? serviceModal.data.don_vi_tinh : 'Chai'}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_vi_tinh: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              {/* TÙY CHỌN TẠO PHIẾU NHẬP KHO BAN ĐẦU KHI THÊM DỊCH VỤ MỚI */}
              {serviceModal.mode === 'ADD' && (
                <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40' : 'bg-emerald-50/60 border-emerald-200'} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-black text-xs cursor-pointer select-none text-emerald-700 dark:text-emerald-400">
                      <input
                        type="checkbox"
                        checked={serviceModal.data.tao_phieu_nhap ?? true}
                        onChange={(e) => setServiceModal({
                          ...serviceModal,
                          data: { ...serviceModal.data, tao_phieu_nhap: e.target.checked }
                        })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1.5 font-black">
                        📦 Nhập kho ban đầu (Tạo phiếu nhập)
                      </span>
                    </label>
                    {(serviceModal.data.tao_phieu_nhap ?? true) && (
                      <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                        Tổng vốn: {Number((serviceModal.data.so_luong_nhap ?? 50) * (serviceModal.data.gia_nhap ?? 10000)).toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>

                  {(serviceModal.data.tao_phieu_nhap ?? true) && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Số Lượng Nhập Ban Đầu *</label>
                          <input
                            type="number"
                            min="1"
                            value={serviceModal.data.so_luong_nhap !== undefined && serviceModal.data.so_luong_nhap !== null ? serviceModal.data.so_luong_nhap : ''}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, so_luong_nhap: parseCleanNumberInput(e.target.value) }
                            })}
                            className={`w-full p-2 rounded-xl border font-bold ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Đơn Giá Vốn Nhập (VNĐ) *</label>
                          <input
                            type="number"
                            min="0"
                            value={serviceModal.data.gia_nhap !== undefined && serviceModal.data.gia_nhap !== null ? serviceModal.data.gia_nhap : ''}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, gia_nhap: parseCleanNumberInput(e.target.value) }
                            })}
                            className={`w-full p-2 rounded-xl border font-bold ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Ngày Nhập Kho *</label>
                        <div className={`relative flex items-center justify-between p-2 rounded-xl border font-bold cursor-pointer transition-colors ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white hover:border-emerald-500' : 'bg-white border-slate-300 text-[#0f172a] hover:border-emerald-600'}`}>
                          <span className="font-bold text-xs tracking-wide">
                            {formatVNDate(serviceModal.data.ngay_nhap || new Date().toISOString().split('T')[0])}
                          </span>
                          <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 pointer-events-none" />
                          <input
                            type="date"
                            value={serviceModal.data.ngay_nhap || new Date().toISOString().split('T')[0]}
                            onClick={(e) => {
                              try {
                                (e.target as any).showPicker?.();
                              } catch (_) { }
                            }}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, ngay_nhap: e.target.value }
                            })}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Dịch Vụ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal Nhập Kho (Phieu_Nhap_Kho) */}
      {importStockModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{importStockModal.mode === 'ADD' ? '📦 Tạo Phiếu Nhập Kho' : '✏️ Cập Nhật Phiếu Nhập'}</h3>
              <button onClick={() => setImportStockModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveImportStock} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Mặt Hàng Dịch Vụ *</label>
                <select
                  value={importStockModal.data.ma_dich_vu || 1}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, ma_dich_vu: Number(e.target.value) } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  {serviceList.map((s) => (
                    <option key={s.id} value={s.id}>{s.ten_dich_vu} ({s.don_vi_tinh})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Số Lượng Nhập *</label>
                <input
                  type="number"
                  min="1"
                  value={importStockModal.data.so_luong_nhap !== undefined && importStockModal.data.so_luong_nhap !== null ? importStockModal.data.so_luong_nhap : ''}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, so_luong_nhap: parseCleanNumberInput(e.target.value) } })}
                  placeholder="Ví dụ: 50"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Đơn Giá Vốn Nhập (VNĐ) *</label>
                <input
                  type="number"
                  min="0"
                  value={importStockModal.data.gia_nhap !== undefined && importStockModal.data.gia_nhap !== null ? importStockModal.data.gia_nhap : ''}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, gia_nhap: parseCleanNumberInput(e.target.value) } })}
                  placeholder="Ví dụ: 12000"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setImportStockModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Phiếu Nhập</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal Đơn Đặt Sân & Thanh Toán (Don_Dat_San & Thanh_Toan) - Thiết kế giao diện ngang rộng rãi & hiện đại */}
      {bookingModal.isOpen && (() => {
        const selectedCourtIds: number[] = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
          ? bookingModal.data.danh_sach_ma_san.map(Number)
          : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)];
        const curStart = (bookingModal.data.gio_bat_dau || '17:00').substring(0, 5);
        const curEnd = (bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-fade-in">
          <div
            className={`w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden animate-zoom-in ${
              isDarkMode
                ? 'bg-[#0b132b] border-emerald-900/60 text-white shadow-black/80'
                : 'bg-white border-slate-200 text-[#0f172a] shadow-2xl'
            }`}
          >
            {/* HEADER MODAL CỐ ĐỊNH */}
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
                isDarkMode ? 'bg-[#070d1e]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/20 shrink-0">
                  <Receipt className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base sm:text-lg leading-tight truncate">
                      {bookingModal.mode === 'ADD'
                        ? '📋 Thêm Đơn Đặt Sân & Thanh Toán'
                        : `✏️ Cập Nhật Đơn Đặt Sân #${bookingModal.data.id || ''}`}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                        bookingModal.mode === 'ADD'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500 dark:text-emerald-400'
                          : 'bg-sky-500/15 border-sky-500/30 text-sky-500 dark:text-sky-400'
                      }`}
                    >
                      {bookingModal.mode === 'ADD' ? 'Tạo mới' : 'Chỉnh sửa'}
                    </span>
                  </div>
                  <p className={`text-xs truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Cấu hình sân bóng, thời gian thi đấu 24h, dịch vụ nước giải khát và kiểm soát hóa đơn
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBookingModal({ isOpen: false, mode: 'ADD', data: {} })}
                className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  isDarkMode
                    ? 'hover:bg-slate-800 text-slate-400 hover:text-white'
                    : 'hover:bg-slate-200 text-slate-500 hover:text-slate-900'
                }`}
                title="Đóng modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* FORM NỘI DUNG CHÍNH (GIAO DIỆN HÌNH NGANG 2 CỘT RỘNG RÃI) */}
            <form onSubmit={handleSaveDonDatThanhToan} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
                  {/* ================= CỘT TRÁI (7 PHẦN): THÔNG TIN SÂN & THỜI GIAN ================= */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* KHỐI 1: SÂN BÓNG VÀ NGƯỜI ĐẶT (HỖ TRỢ ĐẶT NHIỀU SÂN CÙNG LÚC) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-emerald-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            1. Thông Tin Sân Bóng & Khách Hàng
                          </h4>
                        </div>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                          {selectedCourtIds.length > 1 ? `Đã chọn: ${selectedCourtIds.length} sân` : '1 sân'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block font-black uppercase">Chọn Sân Bóng *</label>
                            <span className="text-[10px] text-slate-400 font-medium">
                              (Có thể đặt nhiều sân)
                            </span>
                          </div>

                          {/* Dropdown để chọn thêm sân khác */}
                          <select
                            value=""
                            onChange={(e) => {
                              const ms = Number(e.target.value);
                              if (ms) {
                                handleAddOrToggleCourt(ms);
                              }
                            }}
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer mb-2.5 ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="">➕ Bấm để chọn thêm sân khác...</option>
                            {courtList
                              .filter((c) => !selectedCourtIds.includes(c.id))
                              .map((c) => (
                                <option key={c.id} value={c.id}>
                                  + {c.ten_san} ({Number(c.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút)
                                </option>
                              ))}
                          </select>

                          {/* Danh sách các sân đang được chọn */}
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCourtIds.map((cId) => {
                              const s = courtList.find((c) => c.id === cId);
                              const singlePrice = calculateBookingPitchPrice(cId, curStart, curEnd);
                              return (
                                <span
                                  key={cId}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-xs"
                                >
                                  <span>{s?.ten_san || `Sân #${cId}`}</span>
                                  {singlePrice > 0 && (
                                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                                      ({singlePrice.toLocaleString('vi-VN')} đ)
                                    </span>
                                  )}
                                  {selectedCourtIds.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCourt(cId)}
                                      className="p-0.5 rounded-md hover:bg-rose-500 hover:text-white transition-colors cursor-pointer text-slate-400 ml-0.5"
                                      title={`Bỏ chọn ${s?.ten_san || 'sân này'}`}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1">Người Đặt (Tài Khoản) *</label>
                          <select
                            value={bookingModal.data.ma_nguoi_dung || 1}
                            onChange={(e) =>
                              setBookingModal({
                                ...bookingModal,
                                data: { ...bookingModal.data, ma_nguoi_dung: Number(e.target.value) },
                              })
                            }
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            {userList.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.ho_ten} ({u.so_dien_thoai || u.email})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Thanh chọn nhanh tất cả sân bóng */}
                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-500" />
                            <span>Bấm nhanh để chọn / bỏ sân:</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {courtList.map((c) => {
                            const isSelected = selectedCourtIds.includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => handleAddOrToggleCourt(c.id)}
                                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
                                  isSelected
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black border-emerald-400 shadow-sm'
                                    : isDarkMode
                                    ? 'bg-[#0b132b] border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-white'
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-500 hover:text-emerald-700 shadow-xs'
                                }`}
                              >
                                {isSelected ? (
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5 opacity-60" />
                                )}
                                <span>{c.ten_san}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* KHỐI 2: THỜI GIAN ĐÁ & KHUNG GIỜ 24H (HỖ TRỢ CÙNG GIỜ HOẶC GIỜ RIÊNG TỪNG SÂN) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <CalendarClock className="w-4 h-4 text-emerald-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            2. Lịch Đá & Khung Giờ Hoạt Động (24h)
                          </h4>
                        </div>

                        {selectedCourtIds.length > 1 ? (
                          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'CHUNG' })}
                              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                                (bookingModal.data.che_do_gio || 'CHUNG') === 'CHUNG'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Zap className="w-3 h-3" />
                              <span>Cùng khung giờ ({selectedCourtIds.length} sân)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'RIENG' })}
                              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                                bookingModal.data.che_do_gio === 'RIENG'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              <span>Giờ riêng từng sân</span>
                            </button>
                          </div>
                        ) : (
                          bookingModal.data.gio_bat_dau && bookingModal.data.gio_ket_thuc && (
                            <span className="font-mono text-[11px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              {(bookingModal.data.gio_bat_dau || '').substring(0, 5)} - {(bookingModal.data.gio_ket_thuc || '').substring(0, 5)}
                            </span>
                          )
                        )}
                      </div>

                      {/* NẾU CHỌN NHIỀU SÂN VÀ ĐANG BẬT CHẾ ĐỘ GIỜ RIÊNG TỪNG SÂN */}
                      {selectedCourtIds.length > 1 && bookingModal.data.che_do_gio === 'RIENG' ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Tuỳ chỉnh ngày đá và giờ thi đấu độc lập cho từng sân:</span>
                            <button
                              type="button"
                              onClick={handleCopyFirstCourtTimeToAll}
                              className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                              title="Áp dụng ngày & giờ của sân đầu tiên cho tất cả sân còn lại"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Đồng bộ theo sân đầu tiên</span>
                            </button>
                          </div>

                          <div className="space-y-3">
                            {selectedCourtIds.map((cId, idx) => {
                              const court = courtList.find((c) => c.id === cId);
                              const courtDetail = (bookingModal.data.chi_tiet_san || []).find((d: any) => Number(d.ma_san) === Number(cId)) || {
                                ma_san: cId,
                                ngay_da: bookingModal.data.ngay_da,
                                gio_bat_dau: bookingModal.data.gio_bat_dau || '17:00',
                                gio_ket_thuc: bookingModal.data.gio_ket_thuc || '18:30',
                                tien_san: calculateBookingPitchPrice(cId, bookingModal.data.gio_bat_dau || '17:00', bookingModal.data.gio_ket_thuc || '18:30')
                              };
                              const itemStart = (courtDetail.gio_bat_dau || '17:00').substring(0, 5);
                              const itemEnd = (courtDetail.gio_ket_thuc || '18:30').substring(0, 5);
                              const itemDate = courtDetail.ngay_da
                                ? String(courtDetail.ngay_da).substring(0, 10)
                                : (bookingModal.data.ngay_da ? String(bookingModal.data.ngay_da).substring(0, 10) : new Date().toISOString().substring(0, 10));
                              const itemPrice = calculateBookingPitchPrice(cId, itemStart, itemEnd);

                              const startM = timeToMinutes(itemStart);
                              const endM = timeToMinutes(itemEnd);
                              const diffM = Math.max(0, endM - startM);

                              return (
                                <div
                                  key={`court_slot_${cId}`}
                                  className={`p-3 rounded-2xl border transition-all ${
                                    isDarkMode
                                      ? 'bg-[#0b132b]/80 border-emerald-950/80 hover:border-emerald-700/60'
                                      : 'bg-white border-slate-200 hover:border-emerald-400 shadow-xs'
                                  }`}
                                >
                                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
                                        {idx + 1}
                                      </span>
                                      <span className="font-black text-xs text-slate-900 dark:text-white">
                                        {court?.ten_san || `Sân #${cId}`}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        ({Number(court?.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút)
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                        {diffM} phút
                                      </span>
                                      <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                        {itemPrice.toLocaleString('vi-VN')} đ
                                      </span>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {/* NGÀY ĐÁ CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400">
                                        Ngày đá *
                                      </label>
                                      <div
                                        className={`relative flex items-center justify-between p-2 rounded-xl border font-bold cursor-pointer transition-colors ${
                                          isDarkMode
                                            ? 'bg-[#070d1e] border-emerald-900/40 text-white hover:border-emerald-500'
                                            : 'bg-slate-50 border-slate-300 text-[#0f172a] hover:border-emerald-600'
                                        }`}
                                      >
                                        <span className="font-bold tracking-wide text-xs">
                                          {formatVNDate(itemDate)}
                                        </span>
                                        <Calendar className="w-3.5 h-3.5 text-emerald-500 pointer-events-none" />
                                        <input
                                          type="date"
                                          required
                                          value={itemDate}
                                          onClick={(e) => {
                                            try {
                                              (e.target as any).showPicker?.();
                                            } catch (_) {}
                                          }}
                                          onChange={(e) => handleUpdateCourtTime(cId, 'ngay_da', e.target.value)}
                                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                        />
                                      </div>
                                    </div>

                                    {/* GIỜ BẮT ĐẦU CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-emerald-400" />
                                        <span>Bắt đầu *</span>
                                      </label>
                                      <select
                                        required
                                        value={itemStart}
                                        onChange={(e) => handleUpdateCourtTime(cId, 'gio_bat_dau', e.target.value)}
                                        className={`w-full p-2 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                          isDarkMode
                                            ? 'bg-[#070d1e] border-emerald-900/40 text-white'
                                            : 'bg-slate-50 border-slate-300 text-[#0f172a]'
                                        }`}
                                      >
                                        {!TIME_OPTIONS_24H.includes(itemStart) && (
                                          <option value={itemStart}>{itemStart} (Tùy chỉnh)</option>
                                        )}
                                        {TIME_OPTIONS_24H.map((t) => {
                                          const status = getBookingModalSlotStatus(t, false, cId, itemDate);
                                          if (status.isHidden) return null;
                                          return (
                                            <option
                                              key={`item_start_${cId}_${t}`}
                                              value={t}
                                              disabled={status.disabled}
                                              className={status.isOccupied ? 'text-amber-600 font-bold' : ''}
                                            >
                                              {status.label}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    </div>

                                    {/* GIỜ KẾT THÚC CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-emerald-400" />
                                        <span>Kết thúc *</span>
                                      </label>
                                      <select
                                        required
                                        value={itemEnd}
                                        onChange={(e) => handleUpdateCourtTime(cId, 'gio_ket_thuc', e.target.value)}
                                        className={`w-full p-2 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                          isDarkMode
                                            ? 'bg-[#070d1e] border-emerald-900/40 text-white'
                                            : 'bg-slate-50 border-slate-300 text-[#0f172a]'
                                        }`}
                                      >
                                        {!TIME_OPTIONS_24H.includes(itemEnd) && (
                                          <option value={itemEnd}>{itemEnd} (Tùy chỉnh)</option>
                                        )}
                                        {TIME_OPTIONS_24H.map((t) => {
                                          const status = getBookingModalSlotStatus(t, true, cId, itemDate);
                                          if (status.isHidden) return null;
                                          return (
                                            <option
                                              key={`item_end_${cId}_${t}`}
                                              value={t}
                                              disabled={status.disabled}
                                              className={status.isOccupied ? 'text-amber-600 font-bold' : ''}
                                            >
                                              {status.label}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        /* GIAO DIỆN CHUNG 1 KHUNG GIỜ (MẶC ĐỊNH HOẶC KHI CHỌN 1 SÂN) */
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* NGÀY ĐÁ */}
                            <div>
                              <label className="block font-black uppercase mb-1">Ngày Đá *</label>
                              <div
                                className={`relative flex items-center justify-between p-2.5 rounded-xl border font-bold cursor-pointer transition-colors ${
                                  isDarkMode
                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white hover:border-emerald-500'
                                    : 'bg-white border-slate-300 text-[#0f172a] hover:border-emerald-600'
                                }`}
                              >
                                <span className="font-bold tracking-wide">
                                  {formatVNDate(
                                    bookingModal.data.ngay_da
                                      ? String(bookingModal.data.ngay_da).split('T')[0]
                                      : new Date().toISOString().split('T')[0]
                                  )}
                                </span>
                                <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 pointer-events-none" />
                                <input
                                  type="date"
                                  required
                                  value={
                                    bookingModal.data.ngay_da
                                      ? String(bookingModal.data.ngay_da).split('T')[0]
                                      : new Date().toISOString().split('T')[0]
                                  }
                                  onClick={(e) => {
                                    try {
                                      (e.target as any).showPicker?.();
                                    } catch (_) {}
                                  }}
                                  onChange={(e) => {
                                    const nextDate = e.target.value;
                                    recalculateBookingWithCourts(selectedCourtIds, { ngay_da: nextDate });
                                  }}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                />
                              </div>
                            </div>

                            {/* GIỜ BẮT ĐẦU */}
                            <div>
                              <label className="block font-black uppercase mb-1 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Giờ Bắt Đầu (24h) *</span>
                              </label>
                              <select
                                id="modal_gio_bat_dau"
                                required
                                value={(bookingModal.data.gio_bat_dau || '17:00').substring(0, 5)}
                                onChange={(e) => {
                                  const newStart = e.target.value;
                                  recalculateBookingWithCourts(selectedCourtIds, {
                                    gio_bat_dau: newStart,
                                  });
                                }}
                                className={`w-full p-2.5 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                  isDarkMode
                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                    : 'bg-white border-slate-300 text-[#0f172a]'
                                }`}
                              >
                                {!TIME_OPTIONS_24H.includes((bookingModal.data.gio_bat_dau || '').substring(0, 5)) &&
                                  bookingModal.data.gio_bat_dau &&
                                  (() => {
                                    const customTime = (bookingModal.data.gio_bat_dau || '').substring(0, 5);
                                    const status = getBookingModalSlotStatus(customTime, false);
                                    return (
                                      <option
                                        value={customTime}
                                        disabled={status.disabled}
                                        className={
                                          status.isOccupied
                                            ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                            : ''
                                        }
                                        style={
                                          status.isOccupied
                                            ? {
                                                color: '#d97706',
                                                backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                                fontWeight: 'bold',
                                              }
                                            : undefined
                                        }
                                      >
                                        {status.disabled ? status.label : `${customTime} (Tùy chỉnh)`}
                                      </option>
                                    );
                                  })()}
                                {TIME_OPTIONS_24H.map((t) => {
                                  const status = getBookingModalSlotStatus(t, false);
                                  if (status.isHidden) return null;
                                  return (
                                    <option
                                      key={`start_${t}`}
                                      value={t}
                                      disabled={status.disabled}
                                      className={
                                        status.isOccupied
                                          ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                          : ''
                                      }
                                      style={
                                        status.isOccupied
                                          ? {
                                              color: '#d97706',
                                              backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                              fontWeight: 'bold',
                                            }
                                          : undefined
                                      }
                                    >
                                      {status.label}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>

                            {/* GIỜ KẾT THÚC */}
                            <div>
                              <label className="block font-black uppercase mb-1 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Giờ Kết Thúc (24h) *</span>
                              </label>
                              <select
                                id="modal_gio_ket_thuc"
                                required
                                value={(bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5)}
                                onChange={(e) => {
                                  const newEnd = e.target.value;
                                  recalculateBookingWithCourts(selectedCourtIds, {
                                    gio_ket_thuc: newEnd,
                                  });
                                }}
                                className={`w-full p-2.5 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                  isDarkMode
                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                    : 'bg-white border-slate-300 text-[#0f172a]'
                                }`}
                              >
                                {!TIME_OPTIONS_24H.includes((bookingModal.data.gio_ket_thuc || '').substring(0, 5)) &&
                                  bookingModal.data.gio_ket_thuc &&
                                  (() => {
                                    const customTime = (bookingModal.data.gio_ket_thuc || '').substring(0, 5);
                                    const status = getBookingModalSlotStatus(customTime, true);
                                    return (
                                      <option
                                        value={customTime}
                                        disabled={status.disabled}
                                        className={
                                          status.isOccupied
                                            ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                            : ''
                                        }
                                        style={
                                          status.isOccupied
                                            ? {
                                                color: '#d97706',
                                                backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                                fontWeight: 'bold',
                                              }
                                            : undefined
                                        }
                                      >
                                        {status.disabled ? status.label : `${customTime} (Tùy chỉnh)`}
                                      </option>
                                    );
                                  })()}
                                {TIME_OPTIONS_24H.map((t) => {
                                  const status = getBookingModalSlotStatus(t, true);
                                  if (status.isHidden) return null;
                                  return (
                                    <option
                                      key={`end_${t}`}
                                      value={t}
                                      disabled={status.disabled}
                                      className={
                                        status.isOccupied
                                          ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                          : ''
                                      }
                                      style={
                                        status.isOccupied
                                          ? {
                                              color: '#d97706',
                                              backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                              fontWeight: 'bold',
                                            }
                                          : undefined
                                      }
                                    >
                                      {status.label}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          </div>

                          {selectedCourtIds.length > 1 && (
                            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between flex-wrap gap-2">
                              <span>
                                ⚡ Khung giờ trên đang áp dụng đồng loạt cho cả <b>{selectedCourtIds.length} sân thi đấu</b>.
                              </span>
                              <button
                                type="button"
                                onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'RIENG' })}
                                className="font-bold underline hover:text-emerald-500 cursor-pointer"
                              >
                                Đổi sang chọn giờ riêng từng sân →
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {/* CHÚ THÍCH TRẠNG THÁI KHUNG GIỜ */}
                      <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-xl bg-white dark:bg-[#0b132b] border border-slate-200 dark:border-emerald-950/60 text-[11px] font-bold">
                        <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shadow-sm"></span>
                          <span>🟢 Trống</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-black">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block shadow-sm animate-pulse"></span>
                          <span>🟠 Đang có người chọn / Đã đặt</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                          <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700 inline-block"></span>
                          <span>⚪ Đã qua giờ (Tự ẩn)</span>
                        </span>
                      </div>
                    </div>

                    {/* KHỐI 3: TIỀN SÂN VÀ GHI CHÚ */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block font-black uppercase">Tiền Sân (VNĐ) *</label>
                            {bookingModal.data.ma_san && (
                              <span className="text-[10px] text-emerald-500 font-mono font-bold flex items-center gap-1">
                                <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span>{selectedCourtIds.length > 1 ? `Tự động tính (${selectedCourtIds.length} sân)` : 'Tự động tính'}</span>
                              </span>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={bookingModal.data.tien_san !== undefined && bookingModal.data.tien_san !== null ? bookingModal.data.tien_san : ''}
                              onChange={(e) => {
                                const tsVal = parseCleanNumberInput(e.target.value, true);
                                const ts = tsVal === '' ? 0 : tsVal;
                                const updated = updateBookingModalTotals(bookingModal.data, ts, undefined, undefined);
                                setBookingModal({
                                  ...bookingModal,
                                  data: { ...updated, tien_san: tsVal },
                                });
                              }}
                              className={`w-full p-2.5 rounded-xl border font-black font-mono text-sm ${
                                isDarkMode
                                  ? 'bg-[#0b132b] border-emerald-800/40 text-emerald-400'
                                  : 'bg-white border-slate-300 text-emerald-600'
                              }`}
                            />
                            <span className="absolute right-3 top-2.5 text-xs font-bold text-slate-400 pointer-events-none">
                              đ
                            </span>
                          </div>

                          {selectedCourtIds.length > 1 && (
                            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-1.5">
                              {selectedCourtIds.map((cId) => {
                                const court = courtList.find((c) => c.id === cId);
                                const courtPrice = calculateBookingPitchPrice(cId, curStart, curEnd);
                                return (
                                  <span
                                    key={cId}
                                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#101c3d] border border-slate-200 dark:border-slate-800 font-mono text-[10px]"
                                  >
                                    {court?.ten_san || `Sân #${cId}`}: <b className="text-emerald-600 dark:text-emerald-400">{courtPrice.toLocaleString('vi-VN')} đ</b>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1">Ghi Chú Đơn</label>
                          <input
                            type="text"
                            placeholder="Ghi chú thêm cho đơn..."
                            value={bookingModal.data.ghi_chu || ''}
                            onChange={(e) =>
                              setBookingModal({
                                ...bookingModal,
                                data: { ...bookingModal.data, ghi_chu: e.target.value },
                              })
                            }
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white placeholder-slate-500'
                                : 'bg-white border-slate-300 text-[#0f172a] placeholder-slate-400'
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ================= CỘT PHẢI (5 PHẦN): DỊCH VỤ & HÓA ĐƠN THANH TOÁN ================= */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* KHỐI 4: DỊCH VỤ & NƯỚC UỐNG */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <label className="font-black uppercase flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs">
                          <ShoppingCart className="w-4 h-4 text-emerald-500" />
                          <span>3. Dịch Vụ / Nước Uống</span>
                        </label>
                        <span className="text-[11px] font-black font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          +{' '}
                          {(
                            (bookingModal.data.dich_vu_list || []).reduce(
                              (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
                              0
                            )
                          ).toLocaleString('vi-VN')}{' '}
                          đ
                        </span>
                      </div>

                      {/* Dropdown chọn thêm dịch vụ */}
                      <div>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const sId = Number(e.target.value);
                            if (!sId) return;
                            const s = serviceList.find((item) => item.id === sId);
                            if (!s) return;
                            const currentList = [...(bookingModal.data.dich_vu_list || [])];
                            const existIdx = currentList.findIndex((item: any) => Number(item.ma_dich_vu) === sId);
                            if (existIdx >= 0) {
                              currentList[existIdx].so_luong += 1;
                            } else {
                              currentList.push({
                                ma_dich_vu: s.id,
                                ten_dich_vu: s.ten_dich_vu,
                                so_luong: 1,
                                don_gia: s.don_gia,
                                don_vi_tinh: s.don_vi_tinh,
                              });
                            }
                            const updated = updateBookingModalTotals(bookingModal.data, undefined, currentList, undefined);
                            setBookingModal({
                              ...bookingModal,
                              data: updated,
                            });
                            e.target.value = '';
                          }}
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                            isDarkMode
                              ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                              : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value="">+ Thêm dịch vụ / nước uống...</option>
                          {serviceList.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.ten_dich_vu} — {Number(s.don_gia).toLocaleString('vi-VN')} đ (Còn: {s.ton_kho}{' '}
                              {s.don_vi_tinh})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Danh sách dịch vụ đã chọn trong đơn */}
                      {Array.isArray(bookingModal.data.dich_vu_list) && bookingModal.data.dich_vu_list.length > 0 ? (
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {bookingModal.data.dich_vu_list.map((it: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-[#0b132b] border border-slate-200 dark:border-emerald-800/30 text-xs shadow-sm"
                            >
                              <div className="flex-1 min-w-0 mr-2">
                                <div className="font-bold truncate text-[#0f172a] dark:text-slate-100">
                                  🥤 {it.ten_dich_vu}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {Number(it.don_gia).toLocaleString('vi-VN')} đ / {it.don_vi_tinh || 'Chai'}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="flex items-center border border-slate-300 dark:border-emerald-800/50 rounded-lg overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = [...(bookingModal.data.dich_vu_list || [])];
                                      if (list[idx].so_luong > 1) {
                                        list[idx].so_luong -= 1;
                                      } else {
                                        list.splice(idx, 1);
                                      }
                                      const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                      setBookingModal({
                                        ...bookingModal,
                                        data: updated,
                                      });
                                    }}
                                    className="px-2 py-0.5 hover:bg-slate-200 dark:hover:bg-emerald-950 font-bold transition-colors cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className="px-2 font-mono font-black">{it.so_luong}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = [...(bookingModal.data.dich_vu_list || [])];
                                      list[idx].so_luong += 1;
                                      const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                      setBookingModal({
                                        ...bookingModal,
                                        data: updated,
                                      });
                                    }}
                                    className="px-2 py-0.5 hover:bg-slate-200 dark:hover:bg-emerald-950 font-bold transition-colors cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                                <div className="font-black text-emerald-600 dark:text-emerald-400 w-16 text-right font-mono text-[11px]">
                                  {(Number(it.so_luong) * Number(it.don_gia)).toLocaleString('vi-VN')} đ
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const list = bookingModal.data.dich_vu_list.filter((_: any, i: number) => i !== idx);
                                    const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                    setBookingModal({
                                      ...bookingModal,
                                      data: updated,
                                    });
                                  }}
                                  className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer transition-colors"
                                  title="Xóa dịch vụ"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic py-1 text-center">
                          Chưa thêm dịch vụ nào vào đơn đặt sân này.
                        </p>
                      )}
                    </div>

                    {/* KHỐI 5: PHƯƠNG THỨC & TRẠNG THÁI THANH TOÁN */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <CreditCard className="w-4 h-4 text-emerald-500" />
                        <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          4. Thiết Lập Thanh Toán
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1">Phương Thức</label>
                          <select
                            value={bookingModal.data.phuong_thuc || 'CHUYEN_KHOAN'}
                            onChange={(e) =>
                              setBookingModal({
                                ...bookingModal,
                                data: { ...bookingModal.data, phuong_thuc: e.target.value },
                              })
                            }
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="CHUYEN_KHOAN">💳 Chuyển Khoản</option>
                            <option value="TIEN_MAT">💵 Tiền Mặt</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1">Trạng Thái Đơn</label>
                          <select
                            value={bookingModal.data.trang_thai || 'CHO_THANH_TOAN'}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              const curTotal = Number(
                                bookingModal.data.tong_tien || bookingModal.data.tien_san || 0
                              );
                              let nextLoaiTT = '';
                              let nextSoTien = 0;
                              let nextTrangThaiGd = 'DANG_CHO';
                              if (nextStatus === 'DA_THANH_TOAN') {
                                nextLoaiTT = 'TRA_HET';
                                nextSoTien = curTotal;
                                nextTrangThaiGd = 'THANH_CONG';
                              } else if (nextStatus === 'DA_COC') {
                                nextLoaiTT = 'DAT_COC';
                                nextSoTien = Math.round(curTotal * 0.3);
                                nextTrangThaiGd = 'THANH_CONG';
                              } else {
                                nextLoaiTT = '';
                                nextSoTien = 0;
                                nextTrangThaiGd = 'DANG_CHO';
                              }
                              setBookingModal({
                                ...bookingModal,
                                data: {
                                  ...bookingModal.data,
                                  trang_thai: nextStatus,
                                  loai_thanh_toan: nextLoaiTT,
                                  so_tien: nextSoTien,
                                  trang_thai_gd: nextTrangThaiGd,
                                },
                              });
                            }}
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="CHO_THANH_TOAN">Chưa Thanh Toán</option>
                            <option value="DA_COC">Đã Cọc (30%)</option>
                            <option value="DA_THANH_TOAN">Đã Thanh Toán (100%)</option>
                          </select>
                        </div>
                      </div>

                      {/* Hint trạng thái thanh toán */}
                      {bookingModal.data.trang_thai === 'DA_COC' && (
                        <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-600 dark:text-sky-400 font-medium text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-500" />
                          <span>
                            Số tiền cọc cần thu:{' '}
                            <strong className="font-mono text-xs">
                              {(
                                Number(
                                  bookingModal.data.so_tien ||
                                    Math.round(
                                      Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0) * 0.3
                                    )
                                )
                              ).toLocaleString('vi-VN')}{' '}
                              đ
                            </strong>{' '}
                            (30% tổng hóa đơn)
                          </span>
                        </div>
                      )}
                      {bookingModal.data.trang_thai === 'DA_THANH_TOAN' && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-medium text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                          <span>
                            Đã thu toàn bộ:{' '}
                            <strong className="font-mono text-xs">
                              {Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0).toLocaleString(
                                'vi-VN'
                              )}{' '}
                              đ
                            </strong>{' '}
                            (100% hoàn tất)
                          </span>
                        </div>
                      )}
                      {(bookingModal.data.trang_thai === 'CHO_THANH_TOAN' || !bookingModal.data.trang_thai) && (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-medium text-[11px] flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                          <span>Đơn chờ thanh toán (Số tiền đã thu hiện tại: 0 đ)</span>
                        </div>
                      )}
                    </div>

                    {/* KHỐI 5: MÃ GIẢM GIÁ / VOUCHER */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-amber-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            5. Áp Dụng Mã Ưu Đãi / Voucher
                          </h4>
                        </div>
                        {bookingModal.data.ma_voucher && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = updateBookingModalTotals(bookingModal.data, undefined, undefined, '');
                              setBookingModal({ ...bookingModal, data: updated });
                            }}
                            className="text-[11px] font-bold text-rose-500 hover:text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Gỡ mã
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="block font-black uppercase text-[11px] text-slate-500 dark:text-slate-400">
                          Chọn Voucher Khả Dụng
                        </label>
                        <select
                          value={bookingModal.data.ma_voucher || ''}
                          onChange={(e) => {
                            const vCode = e.target.value;
                            const updated = updateBookingModalTotals(bookingModal.data, undefined, undefined, vCode);
                            setBookingModal({ ...bookingModal, data: updated });
                          }}
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                            isDarkMode
                              ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                              : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value="">-- Không áp dụng voucher --</option>
                          {voucherList
                            .filter((v) => (v.trang_thai as any) == 1 || (v.trang_thai as any) === true)
                            .map((v) => {
                              const discountLabel =
                                v.loai_giam === 'PHAN_TRAM'
                                  ? `Giảm ${v.gia_tri_giam}%${v.giam_toi_da ? ` (tối đa ${Number(v.giam_toi_da).toLocaleString('vi-VN')}đ)` : ''}`
                                  : `Giảm ${Number(v.gia_tri_giam).toLocaleString('vi-VN')}đ`;
                              return (
                                <option key={v.id} value={v.ma_code}>
                                  🎟️ {v.ma_code} - {v.tieu_de} ({discountLabel})
                                </option>
                              );
                            })}
                        </select>
                      </div>

                      {/* Card hiển thị chi tiết mã đang áp dụng */}
                      {bookingModal.data.ma_voucher && (
                        <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent border border-emerald-500/30 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <div>
                              <span className="font-mono font-black text-xs text-emerald-600 dark:text-emerald-400">
                                {bookingModal.data.ma_voucher}
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Đã áp dụng giảm trực tiếp vào hóa đơn
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs">
                            -{Number(bookingModal.data.tien_giam_gia || 0).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}
                    </div>

                    {/* KHỐI 6: TỔNG KẾT HÓA ĐƠN (INVOICE SUMMARY CARD) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isDarkMode
                          ? 'bg-gradient-to-br from-emerald-950/40 to-slate-900 border-emerald-800/40'
                          : 'bg-gradient-to-br from-emerald-50/70 to-slate-50 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Tiền thuê sân:</span>
                        <span className="font-mono font-bold">
                          {Number(bookingModal.data.tien_san || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Dịch vụ đi kèm:</span>
                        <span className="font-mono font-bold">
                          {(
                            (bookingModal.data.dich_vu_list || []).reduce(
                              (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
                              0
                            )
                          ).toLocaleString('vi-VN')}{' '}
                          đ
                        </span>
                      </div>
                      {Number(bookingModal.data.tien_giam_gia || 0) > 0 && (
                        <div className="flex items-center justify-between text-xs text-rose-500 font-bold">
                          <span>Giảm giá Voucher ({bookingModal.data.ma_voucher}):</span>
                          <span className="font-mono">
                            -{Number(bookingModal.data.tien_giam_gia).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}
                      <div className="border-t border-dashed border-slate-300 dark:border-emerald-800/50 pt-2 flex items-center justify-between">
                        <span className="font-black text-xs uppercase tracking-wider text-slate-800 dark:text-white">
                          Tổng Thanh Toán:
                        </span>
                        <span className="font-black text-lg sm:text-xl font-mono text-emerald-600 dark:text-emerald-400">
                          {Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0).toLocaleString(
                            'vi-VN'
                          )}{' '}
                          đ
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER MODAL CỐ ĐỊNH */}
              <div
                className={`px-5 py-3.5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 ${
                  isDarkMode ? 'bg-[#070d1e] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">
                    {selectedCourtIds.map((id) => courtList.find((c) => c.id === id)?.ten_san || `Sân #${id}`).join(', ')} •{' '}
                    {(bookingModal.data.gio_bat_dau || '17:00').substring(0, 5)} -{' '}
                    {(bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5)} •{' '}
                    {formatVNDate(
                      bookingModal.data.ngay_da
                        ? String(bookingModal.data.ngay_da).split('T')[0]
                        : new Date().toISOString().split('T')[0]
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setBookingModal({ isOpen: false, mode: 'ADD', data: {} })}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    Hủy bỏ
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    <span>
                      {bookingModal.mode === 'ADD'
                        ? selectedCourtIds.length > 1
                          ? `Lưu ${selectedCourtIds.length} Đơn Đặt Sân`
                          : 'Lưu Đơn Đặt Sân'
                        : selectedCourtIds.length > 1
                          ? `Cập Nhật & Thêm (${selectedCourtIds.length} Sân)`
                          : 'Cập Nhật Đơn Đặt'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      );
    })()}

      {/* 6b. Modal Khung Giờ (Khung_Gio - Chỉ Admin Sàn) */}
      {khungGioModal.isOpen && portalMode === 'ADMIN' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{khungGioModal.mode === 'ADD' ? '⏰ Thêm Khung Giờ Mới' : '✏️ Cập Nhật Khung Giờ'}</h3>
              <button onClick={() => setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveKhungGio} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Nhãn Hiển Thị (Ví dụ: 6h, 6h30, 19h30...) *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 19h30"
                  value={khungGioModal.data.nhan_hien_thi || ''}
                  onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, nhan_hien_thi: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Giờ Bắt Đầu (HH:mm) *</label>
                  <input
                    type="text"
                    required
                    placeholder="19:30"
                    value={khungGioModal.data.gio_bat_dau || ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, gio_bat_dau: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Giờ Kết Thúc (HH:mm) *</label>
                  <input
                    type="text"
                    required
                    placeholder="20:00"
                    value={khungGioModal.data.gio_ket_thuc || ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, gio_ket_thuc: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Thứ Tự Sắp Xếp</label>
                  <input
                    type="number"
                    min="1"
                    value={khungGioModal.data.thu_tu !== undefined && khungGioModal.data.thu_tu !== null ? khungGioModal.data.thu_tu : ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, thu_tu: parseCleanNumberInput(e.target.value) } })}
                    placeholder="Ví dụ: 1"
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Trạng Thái</label>
                  <select
                    value={khungGioModal.data.trang_thai === false ? '0' : '1'}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, trang_thai: e.target.value === '1' } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="1">🟢 Hoạt động (Hiển thị)</option>
                    <option value="0">🔴 Tạm tắt (Ẩn)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button type="button" onClick={() => setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer hover:bg-emerald-500">Lưu Khung Giờ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal Hoàn Tiền (Lich_Su_Hoan_Tien) - GIAO DIỆN NGANG GỌN GÀNG CHO CẢ THÊM VÀ SỬA */}
      {refundModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl lg:max-w-5xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto max-h-[92vh] overflow-y-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            {/* HEADER MODAL */}
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500 text-lg">💸</span>
                <div>
                  <h3 className="font-black text-base">{refundModal.mode === 'ADD' ? 'Tạo Phiếu Hoàn Tiền' : 'Cập Nhật Phiếu Hoàn'}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {refundModal.mode === 'ADD' ? 'Tìm khách hàng, chọn hóa đơn tương ứng và xác nhận số tiền hoàn cọc' : 'Điều chỉnh thông tin phiếu hoàn tiền cọc'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRefundModal({ isOpen: false, mode: 'ADD', data: {} })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRefund} className="space-y-4 text-xs">
              {/* BỐ CỤC DÀN HÀNG NGANG 2 CỘT */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {/* CỘT TRÁI: 1. KHÁCH HÀNG & 2. CHỌN HÓA ĐƠN TƯƠNG ỨNG */}
                <div className="space-y-3.5">
                  {/* 1. KHÁCH HÀNG */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                        <User className="w-3.5 h-3.5" /> 1. Khách Hàng Cần Hoàn Tiền
                      </label>
                      {refundSelectedCustomer && !refundIsChoosingCustomer && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundIsChoosingCustomer(true);
                            setRefundCustomerSearch('');
                          }}
                          className="text-[11px] font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Search className="w-3 h-3" /> Tìm/Đổi khách khác
                        </button>
                      )}
                    </div>

                    {/* Nếu chưa chọn khách hàng HOẶC đang bấm đổi khách hàng */}
                    {(!refundSelectedCustomer || refundIsChoosingCustomer) ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={refundCustomerSearch}
                              onChange={(e) => setRefundCustomerSearch(e.target.value)}
                              placeholder="Tìm theo Tên, SĐT, Email..."
                              className={`w-full pl-8 pr-7 py-2 rounded-xl border text-xs font-bold ${
                                isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-[#0f172a] placeholder-slate-400'
                              }`}
                            />
                            {refundCustomerSearch && (
                              <button
                                type="button"
                                onClick={() => setRefundCustomerSearch('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            className="px-3 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shrink-0 cursor-pointer shadow-sm text-xs"
                          >
                            <Filter className="w-3 h-3" /> Lọc
                          </button>
                          {refundSelectedCustomer && (
                            <button
                              type="button"
                              onClick={() => setRefundIsChoosingCustomer(false)}
                              className="px-2.5 py-2 rounded-xl font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer text-xs"
                            >
                              Đóng
                            </button>
                          )}
                        </div>

                        {/* Danh sách kết quả tìm kiếm/lọc khách hàng */}
                        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                          {refundFilteredCustomers.length === 0 ? (
                            <div className="p-3 text-center text-slate-400 italic bg-white/50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-[11px]">
                              Không tìm thấy khách hàng nào khớp với từ khóa "{refundCustomerSearch}"
                            </div>
                          ) : (
                            refundFilteredCustomers.slice(0, 15).map((cust) => (
                              <div
                                key={cust.key}
                                onClick={() => handleSelectCustomerForRefund(cust)}
                                className={`p-2 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                                  refundSelectedCustomer?.key === cust.key
                                    ? 'bg-emerald-500/15 border-emerald-500 shadow-sm'
                                    : isDarkMode
                                      ? 'bg-[#0b132b] hover:bg-emerald-950/40 border-slate-800'
                                      : 'bg-white hover:bg-emerald-50/50 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 rounded-lg bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-[11px] shrink-0">
                                    {cust.ten_khach_hang.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="truncate">
                                    <div className="font-black text-xs text-slate-800 dark:text-white truncate">
                                      {cust.ten_khach_hang}
                                    </div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{cust.so_dien_thoai}</span>
                                      {cust.email && <span className="truncate">({cust.email})</span>}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {cust.totalBookings} đơn
                                  </span>
                                  <button
                                    type="button"
                                    className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                  >
                                    Chọn
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Thẻ hiển thị khách hàng đã chọn */
                      <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                        isDarkMode ? 'bg-emerald-950/30 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'
                      }`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow shrink-0">
                            {refundSelectedCustomer.ten_khach_hang.charAt(0).toUpperCase()}
                          </div>
                          <div className="truncate">
                            <div className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-2 truncate">
                              <span className="truncate">{refundSelectedCustomer.ten_khach_hang}</span>
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                                {refundCustomerInvoices.length} đơn
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-300 flex items-center gap-2 mt-0.5 truncate">
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">📞 {refundSelectedCustomer.so_dien_thoai}</span>
                              {refundSelectedCustomer.email && <span className="truncate">✉️ {refundSelectedCustomer.email}</span>}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRefundIsChoosingCustomer(true);
                            setRefundCustomerSearch('');
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer shrink-0 ml-2"
                        >
                          Đổi khách
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. CHỌN HÓA ĐƠN TƯƠNG ỨNG */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-sky-600 dark:text-sky-400">
                        <Receipt className="w-3.5 h-3.5" /> 2. Chọn Hóa Đơn Tương Ứng
                      </label>
                      {refundSelectedBooking && !refundIsChoosingOrder && (
                        <button
                          type="button"
                          onClick={() => setRefundIsChoosingOrder(true)}
                          className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Đổi hóa đơn
                        </button>
                      )}
                    </div>

                    {!refundSelectedCustomer ? (
                      <div className="p-4 text-center text-slate-400 italic bg-white/40 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-[11px]">
                        👆 Vui lòng chọn khách hàng ở trên để hiển thị danh sách hóa đơn
                      </div>
                    ) : (!refundModal.data.ma_don_dat || refundIsChoosingOrder) ? (
                      <div className="space-y-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>Hóa đơn của <b className="text-emerald-600 dark:text-emerald-400">{refundSelectedCustomer.ten_khach_hang}</b>:</span>
                          <span className="font-bold text-[10px]">{refundCustomerInvoices.length} đơn</span>
                        </div>

                        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                          {refundCustomerInvoices.length === 0 ? (
                            <div className="p-3 text-center text-slate-400 italic bg-white/50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-[11px]">
                              Khách hàng này chưa có đơn đặt sân nào trên hệ thống.
                            </div>
                          ) : (
                            refundCustomerInvoices.map((inv) => {
                              const isCurrentSelected = Number(refundModal.data.ma_don_dat) === inv.id;
                              const tienCoc = inv.tien_coc_da_tra !== undefined && inv.tien_coc_da_tra !== null
                                ? Number(inv.tien_coc_da_tra)
                                : (inv.so_tien_da_tra !== undefined && inv.so_tien_da_tra !== null
                                  ? Number(inv.so_tien_da_tra)
                                  : (inv.trang_thai === 'DA_COC' ? Math.round((inv.tong_tien || 0) * 0.3) : Number(inv.tong_tien || 0)));

                              return (
                                <div
                                  key={inv.id}
                                  onClick={() => handleSelectBookingForRefund(inv)}
                                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                                    isCurrentSelected
                                      ? 'bg-sky-500/15 border-sky-500 shadow-sm'
                                      : isDarkMode
                                        ? 'bg-[#0b132b] hover:bg-sky-950/30 border-slate-800'
                                        : 'bg-white hover:bg-sky-50/50 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono font-black text-xs text-sky-600 dark:text-sky-400">
                                        #{inv.id}
                                      </span>
                                      <span className="font-black text-xs text-slate-800 dark:text-white">
                                        {inv.ten_san || `Sân ${inv.ma_san}`}
                                      </span>
                                    </div>
                                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                                      inv.trang_thai === 'DA_HUY'
                                        ? 'bg-rose-500/20 text-rose-500'
                                        : inv.trang_thai === 'DA_THANH_TOAN'
                                          ? 'bg-emerald-500/20 text-emerald-500'
                                          : 'bg-amber-500/20 text-amber-500'
                                    }`}>
                                      {inv.trang_thai || 'ĐÃ ĐẶT'}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                                    <div>
                                      📅 {formatBookingDateDMY(inv.ngay_da)} {formatBookingTimeRange(inv.gio_bat_dau, inv.gio_ket_thuc)}
                                    </div>
                                    <div className="font-bold text-slate-800 dark:text-slate-200">
                                      Đã cọc/trả: <span className="text-rose-500 font-mono">{tienCoc.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {refundSelectedBooking && (
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => setRefundIsChoosingOrder(false)}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Đóng danh sách
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Thẻ hiển thị hóa đơn đã chọn */
                      <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                        isDarkMode ? 'bg-sky-950/30 border-sky-800/40' : 'bg-sky-50 border-sky-200'
                      }`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-1.5 py-0.5 rounded-md font-mono font-black text-[11px] bg-sky-600 text-white">
                              #{refundModal.data.ma_don_dat}
                            </span>
                            <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                              {refundSelectedBooking?.ten_san || `Sân #${refundSelectedBooking?.ma_san || ''}`}
                            </span>
                            {refundSelectedBooking?.trang_thai && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/20 text-rose-500">
                                {refundSelectedBooking.trang_thai}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span>📅 {formatBookingDateDMY(refundSelectedBooking?.ngay_da)} {formatBookingTimeRange(refundSelectedBooking?.gio_bat_dau, refundSelectedBooking?.gio_ket_thuc)}</span>
                            <span>Tổng: <b className="font-mono">{Number(refundSelectedBooking?.tong_tien || 0).toLocaleString('vi-VN')} đ</b></span>
                            <span className="text-rose-500">Đã cọc: <b className="font-mono">{(refundSelectedBooking?.tien_coc_da_tra || refundSelectedBooking?.so_tien_da_tra || 0).toLocaleString('vi-VN')} đ</b></span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRefundIsChoosingOrder(true)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer shrink-0 ml-2"
                        >
                          Đổi đơn
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* CỘT PHẢI: 3. THÔNG TIN PHIẾU HOÀN TIỀN */}
                <div className="space-y-3.5">
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 mb-2">
                      <DollarSign className="w-3.5 h-3.5" /> 3. Thông Tin Hoàn Tiền Cọc
                    </label>

                    <div className="space-y-3">
                      {/* MÃ ĐƠN ĐẶT SÂN */}
                      <div>
                        <label className="block font-black uppercase mb-1 flex items-center justify-between text-[11px]">
                          <span>Mã Đơn Đặt Sân *</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            (Chọn ở bên trái hoặc gõ trực tiếp)
                          </span>
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            required
                            value={refundModal.data.ma_don_dat !== undefined && refundModal.data.ma_don_dat !== null ? refundModal.data.ma_don_dat : ''}
                            onChange={(e) => {
                              const val = parseCleanNumberInput(e.target.value);
                              setRefundModal(prev => ({ ...prev, data: { ...prev.data, ma_don_dat: val } }));
                              if (val) {
                                const b = bookingList.find(item => item.id === Number(val));
                                if (b) {
                                  const phone = (b.so_dien_thoai || '').trim();
                                  const name = (b.ten_khach_hang || '').trim();
                                  const key = phone || name || `user_${b.ma_nguoi_dung}`;
                                  setRefundSelectedCustomerPhone(key);
                                }
                              }
                            }}
                            placeholder="Ví dụ: 181"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                          {refundSelectedBooking && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                              <Check className="w-3 h-3 stroke-[3]" /> Khớp đơn
                            </span>
                          )}
                        </div>
                      </div>

                      {/* SỐ TIỀN HOÀN & TỶ LỆ HOÀN */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-black uppercase mb-1 text-[11px]">Số Tiền Hoàn (VNĐ) *</label>
                          <input
                            type="number"
                            required
                            value={refundModal.data.so_tien_hoan !== undefined && refundModal.data.so_tien_hoan !== null ? refundModal.data.so_tien_hoan : ''}
                            onChange={(e) => setRefundModal({ ...refundModal, data: { ...refundModal.data, so_tien_hoan: parseCleanNumberInput(e.target.value) } })}
                            placeholder="Ví dụ: 100000"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs text-rose-500 ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-rose-400' : 'bg-white border-slate-300 text-rose-600'}`}
                          />
                          {refundIsExchangeRefund ? (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-bold leading-tight">
                              💡 Đổi sang sân giá thấp: Đã trả {Number(refundSelectedBooking?.tien_coc_da_tra || refundSelectedBooking?.so_tien_da_tra || 27000).toLocaleString('vi-VN')} đ - Sân mới {Number(refundSelectedBooking?.tong_tien || 18000).toLocaleString('vi-VN')} đ → Tiền thừa 100%: <b className="text-rose-600 dark:text-rose-400 font-mono">{refundBaseAmount.toLocaleString('vi-VN')} đ</b>
                            </div>
                          ) : refundSelectedBooking ? (
                            <div className="text-[10px] text-slate-400 mt-1 truncate">
                              Tiền cọc/đã trả: <b className="text-slate-600 dark:text-slate-300 font-mono">{refundBaseAmount.toLocaleString('vi-VN')} đ</b>
                            </div>
                          ) : null}
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1 text-[11px]">Tỷ Lệ Hoàn (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={refundModal.data.ty_le_hoan !== undefined && refundModal.data.ty_le_hoan !== null ? refundModal.data.ty_le_hoan : ''}
                            onChange={(e) => {
                              const ratio = parseCleanNumberInput(e.target.value);
                              setRefundModal(prev => {
                                let nextRefund = prev.data.so_tien_hoan;
                                if (refundBaseAmount > 0 && ratio !== '') {
                                  nextRefund = Math.round(refundBaseAmount * (Number(ratio) / 100));
                                }
                                return {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    ty_le_hoan: ratio,
                                    so_tien_hoan: nextRefund
                                  }
                                };
                              });
                            }}
                            placeholder="100"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                          {/* Nút chọn nhanh % */}
                          <div className="flex gap-1 mt-1">
                            {[100, 80, 50, 30].map((pct) => (
                              <button
                                type="button"
                                key={pct}
                                onClick={() => {
                                  setRefundModal(prev => {
                                    let nextRefund = prev.data.so_tien_hoan;
                                    if (refundBaseAmount > 0) {
                                      nextRefund = Math.round(refundBaseAmount * (pct / 100));
                                    }
                                    return {
                                      ...prev,
                                      data: {
                                        ...prev.data,
                                        ty_le_hoan: pct,
                                        so_tien_hoan: nextRefund
                                      }
                                    };
                                  });
                                }}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition-colors cursor-pointer ${
                                  Number(refundModal.data.ty_le_hoan) === pct
                                    ? 'bg-rose-500 text-white border-rose-500'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-500 hover:border-rose-400'
                                }`}
                              >
                                {pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* LÝ DO HỦY SÂN */}
                      <div>
                        <label className="block font-black uppercase mb-1 text-[11px]">Lý Do Hủy Sân</label>
                        <input
                          type="text"
                          value={refundModal.data.ly_do_huy || ''}
                          onChange={(e) => setRefundModal({ ...refundModal, data: { ...refundModal.data, ly_do_huy: e.target.value } })}
                          placeholder="Khách báo hủy trước 24h theo quy định"
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {['Báo hủy trước 24h', 'Khách bận đột xuất', 'Thời tiết mưa lớn', 'Đổi lịch sang ngày khác'].map((reason) => (
                            <button
                              type="button"
                              key={reason}
                              onClick={() => setRefundModal(prev => ({ ...prev, data: { ...prev.data, ly_do_huy: reason } }))}
                              className="px-2 py-0.5 rounded text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              + {reason}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER ACTIONS - DÀN HÀNG NGANG GỌN GÀNG */}
              <div className="flex justify-end items-center gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setRefundModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-5 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-black bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 cursor-pointer flex items-center gap-2 transition-all hover:scale-[1.02] text-xs"
                >
                  <RefreshCw className="w-4 h-4" /> {refundModal.mode === 'ADD' ? 'Lưu Phiếu Hoàn' : 'Cập Nhật Phiếu Hoàn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Quản Lý Đổi Sân (Thêm / Sửa) */}
      {exchangeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl my-8 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-emerald-500">
                <ArrowLeftRight className="w-5 h-5" />
                {exchangeModal.mode === 'ADD' ? 'Tạo Đơn Đổi Sân & Dời Giờ' : 'Cập Nhật Đơn Đổi Sân'}
              </h3>
              <button onClick={() => setExchangeModal({ isOpen: false, mode: 'ADD', data: {} })}>
                <X className="w-5 h-5 hover:text-rose-500 transition-colors" />
              </button>
            </div>
            <form onSubmit={handleSaveExchangeOrder} className="space-y-4 text-xs">
              {exchangeModal.mode === 'ADD' ? (
                <>
                  {/* Chọn Đơn Đặt Sân */}
                  <div>
                    <label className="block font-black uppercase mb-1">Chọn Đơn Đặt Sân Muốn Đổi *</label>
                    <select
                      value={exchangeModal.data.ma_don_dat || ''}
                      onChange={(e) => {
                        const donId = Number(e.target.value);
                        const selBooking = bookingList.find((b) => b.id === donId);
                        if (selBooking) {
                          const oldPrice = Number(selBooking.tien_san || selBooking.tong_tien || 0);
                          const newSanId = exchangeModal.data.ma_san_moi || selBooking.ma_san;
                          const newCourt = courtList.find((c) => c.id === Number(newSanId));
                          const newPrice = Number(newCourt?.don_gia_phut ? newCourt.don_gia_phut * 60 : oldPrice);
                          const diff = newPrice - oldPrice;

                          setExchangeModal({
                            ...exchangeModal,
                            data: {
                              ...exchangeModal.data,
                              ma_don_dat: donId,
                              ma_san_cu: selBooking.ma_san,
                              ngay_da_cu: selBooking.ngay_da ? String(selBooking.ngay_da).split('T')[0] : '',
                              gio_bat_dau_cu: selBooking.gio_bat_dau ? String(selBooking.gio_bat_dau).substring(0, 5) : '17:00',
                              gio_ket_thuc_cu: selBooking.gio_ket_thuc ? String(selBooking.gio_ket_thuc).substring(0, 5) : '18:30',
                              tien_san_cu: oldPrice,
                              ma_san_moi: newSanId,
                              ngay_da_moi: exchangeModal.data.ngay_da_moi || (selBooking.ngay_da ? String(selBooking.ngay_da).split('T')[0] : ''),
                              gio_bat_dau_moi: exchangeModal.data.gio_bat_dau_moi || (selBooking.gio_bat_dau ? String(selBooking.gio_bat_dau).substring(0, 5) : '17:00'),
                              gio_ket_thuc_moi: exchangeModal.data.gio_ket_thuc_moi || (selBooking.gio_ket_thuc ? String(selBooking.gio_ket_thuc).substring(0, 5) : '18:30'),
                              tien_san_moi: newPrice,
                              tien_chenh_lech: diff
                            }
                          });
                        }
                      }}
                      className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      required
                    >
                      <option value="">-- Chọn đơn đặt sân --</option>
                      {bookingList.map((b) => (
                        <option key={b.id} value={b.id}>
                          #{b.id} - {b.ten_khach_hang || 'Khách'} ({b.ten_san || `Sân ${b.ma_san}`} | {b.ngay_da ? String(b.ngay_da).split('T')[0] : ''} {b.gio_bat_dau})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Thông tin Sân Cũ (Readonly) */}
                  <div className={`p-3 rounded-xl border text-[11px] grid grid-cols-2 gap-2 ${isDarkMode ? 'bg-slate-900/50 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <span className="text-slate-400">Sân cũ: </span>
                      <span className="font-bold">{courtList.find((c) => c.id === Number(exchangeModal.data.ma_san_cu))?.ten_san || exchangeModal.data.ma_san_cu || 'Chưa chọn'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Tiền sân cũ: </span>
                      <span className="font-bold text-rose-500">{Number(exchangeModal.data.tien_san_cu || 0).toLocaleString('vi-VN')} đ</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400">Lịch cũ: </span>
                      <span className="font-bold">{exchangeModal.data.ngay_da_cu || '---'} ({exchangeModal.data.gio_bat_dau_cu || '--:--'} - {exchangeModal.data.gio_ket_thuc_cu || '--:--'})</span>
                    </div>
                  </div>

                  {/* Chọn Sân Mới & Thời Gian Mới */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1">Sân Mới Muốn Đổi *</label>
                      <select
                        value={exchangeModal.data.ma_san_moi || ''}
                        onChange={(e) => {
                          const newSanId = Number(e.target.value);
                          const court = courtList.find((c) => c.id === newSanId);
                          const newPrice = Number(court?.don_gia_phut ? court.don_gia_phut * 60 : exchangeModal.data.tien_san_moi || 0);
                          const diff = newPrice - Number(exchangeModal.data.tien_san_cu || 0);
                          setExchangeModal({
                            ...exchangeModal,
                            data: {
                              ...exchangeModal.data,
                              ma_san_moi: newSanId,
                              tien_san_moi: newPrice,
                              tien_chenh_lech: diff
                            }
                          });
                        }}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      >
                        <option value="">-- Chọn sân mới --</option>
                        {courtList.map((c) => (
                          <option key={c.id} value={c.id}>{c.ten_san} ({c.ten_loai || 'Sân bóng'} - {Number(c.don_gia_phut * 60).toLocaleString('vi-VN')} đ/h)</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Ngày Đá Mới *</label>
                      <input
                        type="date"
                        value={exchangeModal.data.ngay_da_moi || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ngay_da_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Giờ Bắt Đầu Mới *</label>
                      <input
                        type="time"
                        value={exchangeModal.data.gio_bat_dau_moi || '17:00'}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, gio_bat_dau_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Giờ Kết Thúc Mới *</label>
                      <input
                        type="time"
                        value={exchangeModal.data.gio_ket_thuc_moi || '18:30'}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, gio_ket_thuc_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>
                  </div>

                  {/* Tiền sân mới & Chênh lệch */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1">Tiền Sân Mới (VNĐ)</label>
                      <input
                        type="number"
                        min="0"
                        value={exchangeModal.data.tien_san_moi !== undefined && exchangeModal.data.tien_san_moi !== null ? exchangeModal.data.tien_san_moi : ''}
                        onChange={(e) => {
                          const pVal = parseCleanNumberInput(e.target.value, true);
                          const p = pVal === '' ? 0 : pVal;
                          const diff = p - Number(exchangeModal.data.tien_san_cu || 0);
                          setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, tien_san_moi: pVal, tien_chenh_lech: diff } });
                        }}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-black uppercase mb-1">Chênh Lệch (VNĐ)</label>
                      <div className={`p-2.5 rounded-xl border font-black text-sm flex items-center justify-between ${
                        Number(exchangeModal.data.tien_chenh_lech || 0) > 0
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                          : Number(exchangeModal.data.tien_chenh_lech || 0) < 0
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          : isDarkMode ? 'bg-[#070d1e] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}>
                        <span>{Number(exchangeModal.data.tien_chenh_lech || 0).toLocaleString('vi-VN')} đ</span>
                        <span className="text-[10px]">
                          {Number(exchangeModal.data.tien_chenh_lech || 0) > 0 ? '(Bù thêm)' : Number(exchangeModal.data.tien_chenh_lech || 0) < 0 ? '(Hoàn thừa)' : '(Cùng giá)'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* Chế độ Sửa (EDIT) */
                <div className={`p-3 rounded-xl border text-[11px] space-y-1 mb-2 ${isDarkMode ? 'bg-slate-900/50 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="font-bold text-emerald-400">Đơn #{exchangeModal.data.ma_don_dat} • {exchangeModal.data.ten_khach_hang || 'Khách đặt'}</div>
                  <div className="text-slate-400">
                    Đổi từ <span className="font-semibold text-white">{exchangeModal.data.ten_san_cu}</span> sang <span className="font-semibold text-emerald-400">{exchangeModal.data.ten_san_moi}</span>
                  </div>
                  <div>Chênh lệch: <span className="font-bold">{Number(exchangeModal.data.tien_chenh_lech || 0).toLocaleString('vi-VN')} đ</span></div>
                </div>
              )}

              {/* Hình Thức Xử Lý */}
              <div>
                <label className="block font-black uppercase mb-1">Hình Thức Xử Lý Tiền Chênh Lệch</label>
                <select
                  value={exchangeModal.data.hinh_thuc_xu_ly || 'NHAN_TAI_QUAY'}
                  onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, hinh_thuc_xu_ly: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  <option value="NHAN_TAI_QUAY">💵 Nhận / Thanh toán tại quầy</option>
                  <option value="HOAN_TIEN_NGAN_HANG">🏦 Chuyển khoản ngân hàng (Hoàn tiền thừa)</option>
                  <option value="THANH_TOAN_BU">💳 Thanh toán bù trực tuyến trên Web</option>
                  <option value="KHONG_DOI_TIEN">⚖️ Không đổi tiền (Đồng giá hoặc giữ nguyên)</option>
                </select>
              </div>

              {/* Nếu là hoàn tiền qua ngân hàng thì hiển thị thông tin ngân hàng */}
              {exchangeModal.data.hinh_thuc_xu_ly === 'HOAN_TIEN_NGAN_HANG' && (
                <div className="space-y-3 p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5">
                  <div className="font-bold text-[11px] text-cyan-400">Thông tin Ngân hàng nhận hoàn thừa:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-[10px] uppercase mb-1">Tên Ngân Hàng</label>
                      <input
                        type="text"
                        placeholder="MBBank, Vietcombank..."
                        value={exchangeModal.data.ngan_hang_nhan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ngan_hang_nhan: e.target.value } })}
                        className={`w-full p-2 rounded-lg border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[10px] uppercase mb-1">Số Tài Khoản</label>
                      <input
                        type="text"
                        placeholder="0123456789..."
                        value={exchangeModal.data.so_tai_khoan_nhan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, so_tai_khoan_nhan: e.target.value } })}
                        className={`w-full p-2 rounded-lg border font-bold font-mono ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                    <div className="col-span-full">
                      <label className="block font-bold text-[10px] uppercase mb-1">Tên Chủ Tài Khoản</label>
                      <input
                        type="text"
                        placeholder="NGUYEN VAN A..."
                        value={exchangeModal.data.ten_chu_tai_khoan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ten_chu_tai_khoan: e.target.value.toUpperCase() } })}
                        className={`w-full p-2 rounded-lg border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Lý Do Đổi Sân */}
              <div>
                <label className="block font-black uppercase mb-1">Lý Do Đổi Sân</label>
                <input
                  type="text"
                  value={exchangeModal.data.ly_do_doi || ''}
                  onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ly_do_doi: e.target.value } })}
                  placeholder="Khách bận việc xin dời giờ / Đổi sang sân lớn hơn..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {exchangeModal.mode === 'EDIT' && (
                <div>
                  <label className="block font-black uppercase mb-1">Ghi Chú Admin</label>
                  <input
                    type="text"
                    value={exchangeModal.data.ghi_chu || ''}
                    onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ghi_chu: e.target.value } })}
                    placeholder="Ghi chú thêm..."
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExchangeModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 hover:bg-slate-300 cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer transition-colors shadow-md"
                >
                  {exchangeModal.mode === 'ADD' ? 'Tạo Đơn Đổi Sân' : 'Lưu Thay Đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal VietQR Hoàn Tiền Nhanh Cho Admin */}
      {adminRefundQRModal && (() => {
        const getBankBin = (name?: string): string => {
          if (!name) return 'MB';
          const n = name.toUpperCase();
          if (n.includes('MB')) return 'MB';
          if (n.includes('VIETCOMBANK') || n.includes('VCB')) return 'VCB';
          if (n.includes('TECHCOMBANK') || n.includes('TCB')) return 'TCB';
          if (n.includes('VIETINBANK') || n.includes('CTG') || n.includes('ICB')) return 'ICB';
          if (n.includes('BIDV')) return 'BIDV';
          if (n.includes('ACB')) return 'ACB';
          if (n.includes('AGRIBANK') || n.includes('VBA')) return 'VBA';
          if (n.includes('VPBANK') || n.includes('VPB')) return 'VPB';
          if (n.includes('TPBANK') || n.includes('TPB')) return 'TPB';
          if (n.includes('SACOMBANK') || n.includes('STB')) return 'STB';
          if (n.includes('HDBANK') || n.includes('HDB')) return 'HDB';
          if (n.includes('VIB')) return 'VIB';
          if (n.includes('SHB')) return 'SHB';
          if (n.includes('MSB')) return 'MSB';
          if (n.includes('SEABANK') || n.includes('SSB')) return 'SSB';
          if (n.includes('OCB')) return 'OCB';
          if (n.includes('EXIMBANK') || n.includes('EIB')) return 'EIB';
          if (n.includes('LPBANK') || n.includes('LPB')) return 'LPB';
          if (n.includes('NAM A') || n.includes('NAB')) return 'NAB';
          if (n.includes('BAC A') || n.includes('BAB')) return 'BAB';
          return 'MB';
        };

        const bankBin = getBankBin(adminRefundQRModal.ten_ngan_hang);
        const qrUrl = `https://img.vietqr.io/image/${bankBin}-${adminRefundQRModal.so_tai_khoan}-compact2.png?amount=${adminRefundQRModal.so_tien_hoan}&addInfo=HOAN%20TIEN%20DON%20${adminRefundQRModal.ma_don_dat}&accountName=${encodeURIComponent(adminRefundQRModal.ten_chu_tai_khoan || '')}`;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className={`border rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6 text-center ${
              isDarkMode ? 'bg-[#0f172a] border-emerald-900/60 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-black text-sm flex items-center gap-1.5 text-cyan-400">
                  <QrCode className="w-4 h-4" /> VietQR Hoàn Tiền 1 Chạm
                </h4>
                <button
                  onClick={() => setAdminRefundQRModal(null)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-400 mb-3">
                Mở ứng dụng ngân hàng quét mã để chuyển khoản chính xác tới khách hàng:
              </p>

              <div className="p-3 bg-white rounded-xl inline-block shadow-lg mx-auto">
                <img
                  src={qrUrl}
                  alt="VietQR Refund"
                  className="w-56 h-auto mx-auto rounded"
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch(qrUrl);
                      const blob = await res.blob();
                      const u = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = u;
                      a.download = `VietQR_HoanTien_Don${adminRefundQRModal.ma_don_dat}.png`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(u);
                    } catch {
                      window.open(qrUrl, '_blank');
                    }
                  }}
                  className="mt-2.5 px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 cursor-pointer active:scale-95 transition-all"
                  title="Tải ảnh mã QR hoàn tiền về máy"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải ảnh mã QR</span>
                </button>
              </div>

              <div className="mt-3 text-xs space-y-1 text-left bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div><strong>Khách hàng:</strong> {adminRefundQRModal.ten_khach_hang || adminRefundQRModal.ten_chu_tai_khoan}</div>
                <div><strong>Số tiền:</strong> <span className="text-rose-400 font-bold">{Number(adminRefundQRModal.so_tien_hoan).toLocaleString('vi-VN')} đ</span></div>
                <div><strong>STK:</strong> <span className="font-mono text-cyan-400 font-bold">{adminRefundQRModal.so_tai_khoan}</span> ({adminRefundQRModal.ten_ngan_hang})</div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setAdminRefundQRModal(null)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Đóng
                </button>
                <button
                  onClick={() => handleConfirmRefundPaid(adminRefundQRModal)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Đã chuyển xong
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Xác Nhận Đã Chuyển Tiền Hoàn Cho Khách (Thay thế window.confirm) */}
      {confirmRefundModal.isOpen && confirmRefundModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
            isDarkMode ? 'bg-[#0f172a] border-emerald-500/40 text-white' : 'bg-white border-slate-300 text-slate-900'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Xác Nhận Đã Hoàn Tiền
              </h3>
              <button
                onClick={() => setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false })}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center py-2 mb-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 mb-2 border border-emerald-500/30">
                <Landmark className="w-7 h-7" />
              </div>
              <p className="text-xs text-slate-400">Số tiền xác nhận hoàn lại</p>
              <div className="text-2xl font-black text-emerald-400 tracking-tight mt-1">
                {Number(confirmRefundModal.data.so_tien_hoan).toLocaleString('vi-VN')} đ
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl mb-4 text-xs space-y-2 border ${
              isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex justify-between">
                <span className="text-slate-400">Khách hàng nhận:</span>
                <span className="font-bold text-right">{confirmRefundModal.data.ten_khach_hang || confirmRefundModal.data.ten_chu_tai_khoan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ngân hàng:</span>
                <span className="font-bold text-cyan-400">{confirmRefundModal.data.ten_ngan_hang || 'Chuyển khoản'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Số tài khoản:</span>
                <span className="font-mono font-bold text-amber-400">{confirmRefundModal.data.so_tai_khoan || 'TIEN_MAT'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mã đơn đặt sân:</span>
                <span className="font-mono font-bold">#{confirmRefundModal.data.ma_don_dat}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 mb-1.5">
                Mã giao dịch / Ghi chú đối soát (tùy chọn):
              </label>
              <input
                type="text"
                value={confirmRefundModal.ghiChuAdmin}
                onChange={(e) => setConfirmRefundModal(prev => ({ ...prev, ghiChuAdmin: e.target.value }))}
                placeholder="VD: FT2411..., Chuyển qua MB Bank..."
                className={`w-full px-3 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] mb-4 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Lưu ý:</strong> Sau khi bấm xác nhận, hệ thống sẽ đổi trạng thái thành <strong>Đã hoàn tiền</strong> và tự động gửi email thông báo kèm biên lai tới khách hàng.
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false })}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={confirmRefundModal.isSubmitting}
                onClick={handleExecuteConfirmPaid}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 transition disabled:opacity-50"
              >
                {confirmRefundModal.isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Xác Nhận Đã Chuyển
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Hoàn Tác Trạng Thái Hoàn Tiền (Khi Quản lý lỡ bấm nhầm chưa chuyển) */}
      {revertRefundModal.isOpen && revertRefundModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
            isDarkMode ? 'bg-[#0f172a] border-amber-500/40 text-white' : 'bg-white border-slate-300 text-slate-900'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-amber-400">
                <RotateCcw className="w-5 h-5 text-amber-400" />
                Hoàn Tác Về "Chờ Chuyển Tiền"
              </h3>
              <button
                onClick={() => setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false })}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl mb-4 text-xs space-y-2 border bg-amber-500/10 border-amber-500/20 text-amber-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Bạn đang chuẩn bị hoàn tác phiếu hoàn tiền <strong>#{revertRefundModal.data.id}</strong> (Đơn <strong>#{revertRefundModal.data.ma_don_dat}</strong> - Số tiền: <strong>{Number(revertRefundModal.data.so_tien_hoan).toLocaleString('vi-VN')} đ</strong>).
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Thao tác này dùng khi Quản trị viên lỡ bấm nhầm <em>"Đã chuyển"</em> mà thực tế chưa chuyển tiền, hoặc giao dịch ngân hàng bị lỗi. Trạng thái sẽ trở về <strong>"Chờ chuyển tiền"</strong> và nút quét VietQR sẽ xuất hiện lại để bạn thực hiện lại.
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 mb-1.5">
                Lý do hoàn tác:
              </label>
              <input
                type="text"
                value={revertRefundModal.lyDoHoanTac}
                onChange={(e) => setRevertRefundModal(prev => ({ ...prev, lyDoHoanTac: e.target.value }))}
                placeholder="VD: Quản lý lỡ bấm nhầm / Chưa thực chuyển..."
                className={`w-full px-3 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false })}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={revertRefundModal.isSubmitting}
                onClick={handleExecuteRevertRefund}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center gap-1.5 shadow-lg shadow-amber-600/30 transition disabled:opacity-50"
              >
                {revertRefundModal.isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Xác Nhận Hoàn Tác
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Modal Người Dùng (Nguoi_Dung) */}
      {userModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-600" />
                {userModal.mode === 'ADD'
                  ? 'Thêm Tài Khoản Mới'
                  : Number(userModal.data.id) === 1
                    ? 'Đổi Mật Khẩu Quản Trị Hệ Thống'
                    : 'Cập Nhật Tài Khoản Người Dùng'}
              </h3>
              <button onClick={() => setUserModal({ isOpen: false, mode: 'ADD', data: {} })} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              {Number(userModal.data.id) !== 1 && (<>
              {/* Preview & Avatar URL */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-4">
                <div className="shrink-0">
                  {userModal.data.anh_dai_dien ? (
                    <img
                      src={userModal.data.anh_dai_dien}
                      alt="Preview"
                      className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500 shadow-md"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userModal.data.ho_ten || 'User') + '&background=059669&color=fff';
                      }}
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-600/20 border-2 border-emerald-500 text-emerald-600 dark:text-emerald-300 font-black flex items-center justify-center text-lg shadow-inner">
                      {(userModal.data.ho_ten || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="block font-black uppercase mb-1">Đường Dẫn Ảnh Đại Diện (Avatar URL)</label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... hoặc link ảnh"
                    value={userModal.data.anh_dai_dien || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, anh_dai_dien: e.target.value } })}
                    className={`w-full p-2 rounded-xl border font-mono text-[11px] ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <span className="text-[10px] text-slate-400">Có thể dán link ảnh từ Unsplash, Imgur hoặc Google</span>
                </div>
              </div>

              <div>
                <label className="block font-black uppercase mb-1">Họ Và Tên *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={userModal.data.ho_ten || ''}
                  onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, ho_ten: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Tên Đăng Nhập (Hoặc dùng Gmail)</label>
                  <input
                    type="text"
                    placeholder="VD: chusan_longbinh"
                    value={userModal.data.ten_dang_nhap || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, ten_dang_nhap: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Gmail / Email (Điền sau nếu chưa có)</label>
                  <input
                    type="email"
                    placeholder="user@gmail.com (không bắt buộc nếu có tên ĐN)"
                    value={userModal.data.email || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, email: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Số Điện Thoại</label>
                  <input
                    type="text"
                    placeholder="0987654321"
                    value={userModal.data.so_dien_thoai || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, so_dien_thoai: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Vai Trò Hệ Thống</label>
                  <select
                    value={userModal.data.vai_tro || (portalMode === 'ADMIN' ? 'CHU_SAN' : 'NHAN_VIEN')}
                    onChange={(e) => setUserModal({
                      ...userModal,
                      data: {
                        ...userModal.data,
                        vai_tro: e.target.value as any,
                        ma_chu_san_quan_ly: e.target.value === 'NHAN_VIEN' ? userModal.data.ma_chu_san_quan_ly : null
                      }
                    })}
                    className={`w-full p-2.5 rounded-xl border font-black ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    {portalMode === 'ADMIN' ? (
                      <>
                        <option value="ADMIN">🛡️ ADMIN (Toàn quyền)</option>
                        <option value="CHU_SAN">🏟️ CHỦ SÂN (Đối tác quản lý sân)</option>
                        <option value="KHACH_HANG">⚽ KHÁCH HÀNG</option>
                      </>
                    ) : (
                      <option value="NHAN_VIEN">💼 NHÂN VIÊN (Quản lý sân)</option>
                    )}
                  </select>
                </div>
              </div>

              {portalMode === 'ADMIN' && userModal.data.vai_tro === 'NHAN_VIEN' && (
                <div>
                  <label className="block font-black uppercase mb-1">Thuộc Chủ Sân Quản Lý (Tùy chọn)</label>
                  <select
                    value={userModal.data.ma_chu_san_quan_ly ? String(userModal.data.ma_chu_san_quan_ly) : ''}
                    onChange={(e) => setUserModal({
                      ...userModal,
                      data: {
                        ...userModal.data,
                        ma_chu_san_quan_ly: e.target.value ? Number(e.target.value) : null
                      }
                    })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="">— Không gán / Nhân viên trực thuộc Sàn —</option>
                    {userList
                      .filter((cs) => cs.vai_tro === 'CHU_SAN' || cs.MaVaiTro === 4)
                      .map((cs) => (
                        <option key={cs.id} value={cs.id}>
                          🏟️ {cs.ho_ten} ({cs.email})
                        </option>
                      ))}
                  </select>
                </div>
              )}
              </>)}

              <div>
                <label className="block font-black uppercase mb-1">
                  {Number(userModal.data.id) === 1
                    ? 'Mật khẩu mới của tài khoản quản trị hệ thống *'
                    : `Mật Khẩu ${userModal.mode === 'EDIT' ? '(Để trống nếu giữ nguyên)' : '* (Mặc định: 123456)'}`}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder={Number(userModal.data.id) === 1
                      ? 'Nhập mật khẩu mới...'
                      : userModal.mode === 'EDIT' ? 'Nhập mật khẩu mới nếu muốn đổi...' : 'Nhập mật khẩu...'}
                    value={userModal.data.mat_khau !== undefined ? userModal.data.mat_khau : ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, mat_khau: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button type="button" onClick={() => setUserModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg">
                  {Number(userModal.data.id) === 1 ? 'Đổi Mật Khẩu' : 'Lưu Tài Khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. Modal Vai Trò (Vai_Tro) */}
      {roleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{roleModal.mode === 'ADD' ? '🛡️ Thêm Vai Trò Mới' : '✏️ Cập Nhật Vai Trò'}</h3>
              <button onClick={() => setRoleModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveRole} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Vai Trò (Ví dụ: QUAN_LY, KE_TOAN) *</label>
                <input
                  type="text"
                  value={roleModal.data.TenVaiTro || ''}
                  onChange={(e) => setRoleModal({ ...roleModal, data: { ...roleModal.data, TenVaiTro: e.target.value } })}
                  placeholder="QUAN_LY"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Mô Tả Quyền Hạn</label>
                <input
                  type="text"
                  value={roleModal.data.MoTa || ''}
                  onChange={(e) => setRoleModal({ ...roleModal, data: { ...roleModal.data, MoTa: e.target.value } })}
                  placeholder="Quản lý sân bóng và nhân sự quầy"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRoleModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Vai Trò</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 10. Mini POS Bán Nước Modal */}
      {miniPosModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">🥤 Bán Thêm Nước / Dịch Vụ Cho Đơn #{miniPosModal.booking?.id}</h3>
              <button onClick={() => setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleConfirmAddService} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Chọn Dịch Vụ</label>
                <select
                  value={miniPosModal.maDichVuChon}
                  onChange={(e) => setMiniPosModal({ ...miniPosModal, maDichVuChon: Number(e.target.value) })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  {serviceList.map((s) => (
                    <option key={s.id} value={s.id}>{s.ten_dich_vu} - {Number(s.don_gia).toLocaleString('vi-VN')} đ (Còn {s.ton_kho})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Số Lượng Bán</label>
                <input
                  type="number"
                  min="1"
                  value={miniPosModal.soLuong !== undefined && miniPosModal.soLuong !== null ? miniPosModal.soLuong : ''}
                  onChange={(e) => setMiniPosModal({ ...miniPosModal, soLuong: parseCleanNumberInput(e.target.value) as any })}
                  placeholder="Ví dụ: 1"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Xác Nhận Bán</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 11. Modal Checkout Trả Sân */}
      {checkoutModal.isOpen && checkoutModal.booking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">🧾 Trả Sân & Xuất Hóa Đơn #{checkoutModal.booking.id}</h3>
              <button onClick={() => setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleConfirmCheckout} className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-[#070d1e] space-y-2">
                <div className="flex justify-between"><span>Khách hàng:</span><strong className="font-black">{checkoutModal.booking.ten_khach_hang}</strong></div>
                <div className="flex justify-between"><span>Sân bóng:</span><strong>{checkoutModal.booking.ten_san}</strong></div>
                <div className="flex justify-between"><span>Tiền sân:</span><strong>{Number(checkoutModal.booking.tien_san).toLocaleString('vi-VN')} đ</strong></div>
                <div className="flex justify-between"><span>Đã cọc:</span><strong className="text-emerald-600">-{Number(checkoutModal.booking.tien_coc_da_tra).toLocaleString('vi-VN')} đ</strong></div>
                <div className="flex justify-between pt-2 border-t text-sm font-black text-rose-600">
                  <span>CÒN LẠI CẦN THU:</span>
                  <span>{Math.max(0, (checkoutModal.booking.tong_tien || 0) - (checkoutModal.booking.tien_coc_da_tra || 0)).toLocaleString('vi-VN')} đ</span>
                </div>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Phương Thức Thanh Toán</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['TIEN_MAT', 'CHUYEN_KHOAN'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCheckoutModal({ ...checkoutModal, paymentMethod: m })}
                      className={`p-2.5 rounded-xl border font-black text-xs cursor-pointer ${checkoutModal.paymentMethod === m ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-100 text-slate-800'
                        }`}
                    >
                      {m === 'TIEN_MAT' ? '💵 Tiền Mặt' : '🏦 Chuyển Khoản'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-rose-600 text-white cursor-pointer">Xác Nhận Thu Tiền & Trả Sân</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 12. Modal Xác Nhận Xóa Chung (Universal Delete Confirmation Modal) */}
      {deleteConfirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl transition-all scale-100 ${isDarkMode ? 'bg-[#0b132b] border-rose-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="flex-1">
                <h3 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                  {deleteConfirmModal.title || 'Xác nhận xóa'}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                  {deleteConfirmModal.message}
                </p>
              </div>
            </div>

            {deleteConfirmModal.itemDescription && (
              <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 mb-5">
                <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Dữ liệu bị xóa: <strong className="underline decoration-rose-400 underline-offset-2">{deleteConfirmModal.itemDescription}</strong></span>
                </div>
                <div className="text-[10px] text-slate-700 dark:text-slate-400 font-medium mt-1 pl-5">
                  Hành động này không thể hoàn tác sau khi thực hiện.
                </div>
              </div>
            )}

            <div className="flex justify-end items-center gap-2 pt-2 border-t border-slate-100 dark:border-emerald-950">
              <button
                type="button"
                onClick={() => setDeleteConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-[#070d1e] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={async () => {
                  const onConfirm = deleteConfirmModal.onConfirm;
                  setDeleteConfirmModal((prev) => ({ ...prev, isOpen: false }));
                  if (onConfirm) await onConfirm();
                }}
                className="px-5 py-2.5 rounded-xl font-black text-xs bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-lg shadow-rose-600/30 flex items-center gap-1.5 transition-all"
              >
                <Trash2 className="w-4 h-4 stroke-[2.5]" /> Xác Nhận Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Modal Banner Quảng Cáo (Banner) */}
      {bannerModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-emerald-600" />
                <span>{bannerModal.mode === 'ADD' ? '🖼️ Thêm Banner Quảng Cáo' : '✏️ Cập Nhật Banner'}</span>
              </h3>
              <button
                onClick={() => setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tiêu Đề Banner</label>
                <input
                  type="text"
                  value={bannerModal.data.tieu_de || ''}
                  onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, tieu_de: e.target.value } })}
                  placeholder="Ví dụ: Siêu Khuyến Mãi Giờ Vàng Mùa Hè"
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Loại Banner *</label>
                  <select
                    value={bannerModal.data.loai_banner || 'IMAGE'}
                    onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, loai_banner: e.target.value as any } })}
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="IMAGE">🖼️ Hình Ảnh (Image)</option>
                    <option value="VIDEO">🎥 Video MP4 / WebM</option>
                  </select>
                </div>
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Thứ Tự Hiển Thị</label>
                  <input
                    type="number"
                    min="1"
                    value={bannerModal.data.thu_tu !== undefined && bannerModal.data.thu_tu !== null ? bannerModal.data.thu_tu : ''}
                    onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, thu_tu: parseCleanNumberInput(e.target.value) } })}
                    placeholder="Ví dụ: 1"
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              {/* 1. TẢI FILE ẢNH BANNER HOẶC DÁN LINK URL (CHỈ HIỂN THỊ KHI CHỌN LOẠI HÌNH ẢNH) */}
              {bannerModal.data.loai_banner !== 'VIDEO' && (
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Hình Ảnh Banner (Tải File từ máy hoặc Nhập URL) *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={bannerModal.data.hinh_anh || ''}
                      onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, hinh_anh: e.target.value } })}
                      placeholder="https://... hoặc bấm nút Tải File Ảnh"
                      className={`flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingImage}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadBannerFile(file, 'IMAGE');
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                  {bannerModal.data.hinh_anh && (
                    <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                      <img src={bannerModal.data.hinh_anh} alt="Preview" className="w-24 h-14 object-cover rounded-lg border border-slate-200 shadow-sm" />
                      <span className="text-[11px] text-slate-400 font-bold">✓ Ảnh xem trước hợp lệ</span>
                    </div>
                  )}
                </div>
              )}

              {/* 2. TẢI FILE VIDEO BANNER HOẶC DÁN LINK URL (CHỈ HIỂN THỊ KHI CHỌN LOẠI VIDEO) */}
              {bannerModal.data.loai_banner === 'VIDEO' && (
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">File Video Banner (Tải File Video hoặc Nhập URL) *</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={bannerModal.data.video_url || ''}
                      onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, video_url: e.target.value } })}
                      placeholder="https://... hoặc bấm nút Tải File Video (.mp4, .webm, .mov)"
                      className={`flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Video'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo,video/*"
                        disabled={isUploadingImage}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadBannerFile(file, 'VIDEO');
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                  {bannerModal.data.video_url && (
                    <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                      <video src={bannerModal.data.video_url} className="w-24 h-14 object-cover rounded-lg bg-black" muted autoPlay loop />
                      <span className="text-[11px] text-purple-400 font-bold">✓ Video xem trước hợp lệ</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Link Điều Hướng (Khi khách bấm vào)</label>
                <input
                  type="text"
                  value={bannerModal.data.link_dieu_huong || ''}
                  onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, link_dieu_huong: e.target.value } })}
                  placeholder="/dat-san hoặc /tin-tuc hoặc https://..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="banner_status"
                      checked={(bannerModal.data.trang_thai as any) == 1 || (bannerModal.data.trang_thai as any) === true}
                      onChange={() => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Hiển Thị Trên Trang Chủ</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="banner_status"
                      checked={(bannerModal.data.trang_thai as any) == 0 || (bannerModal.data.trang_thai as any) === false}
                      onChange={() => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Tạm Ẩn</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 14. Modal Chi Tiết Liên Hệ (Lien_He - Bố cục Ngang Gọn Gàng) */}
      {lienHeDetailModal.isOpen && lienHeDetailModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4 shrink-0">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <Mail className="w-5 h-5 text-emerald-600" />
                <span>Chi Tiết Phản Hồi Từ #{lienHeDetailModal.data.ho_ten}</span>
              </h3>
              <button
                onClick={() => setLienHeDetailModal({ isOpen: false, data: null })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* CỘT 1: THÔNG TIN VÀ NỘI DUNG YÊU CẦU CỦA KHÁCH */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-900/40 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Họ & tên:</span>
                      <span className="font-black text-sm text-slate-900 dark:text-white">{lienHeDetailModal.data.ho_ten}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Email:</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400 truncate max-w-[200px]">{lienHeDetailModal.data.email || '(Không có)'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Số điện thoại:</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{lienHeDetailModal.data.so_dien_thoai || '(Không có)'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Ngày gửi:</span>
                      <span className="font-mono">{lienHeDetailModal.data.ngay_gui ? formatVNDate(lienHeDetailModal.data.ngay_gui) : '---'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-emerald-900/30">
                      <span className="text-slate-400 font-bold">Trạng thái:</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${(lienHeDetailModal.data.trang_thai === 'DA_XU_LY' || (lienHeDetailModal.data as any).trang_thai_xu_ly === 'DA_XU_LY')
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                        {(lienHeDetailModal.data.trang_thai === 'DA_XU_LY' || (lienHeDetailModal.data as any).trang_thai_xu_ly === 'DA_XU_LY') ? '✓ Đã xử lý' : '⏳ Chưa xử lý'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-black uppercase text-[11px] text-slate-400 mb-1">Tiêu Đề Thư</label>
                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#070d1e] font-black text-slate-900 dark:text-white text-xs">
                      {lienHeDetailModal.data.tieu_de || '(Không có tiêu đề)'}
                    </div>
                  </div>

                  <div>
                    <label className="block font-black uppercase text-[11px] text-slate-400 mb-1">Nội Dung Tin Nhắn</label>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#070d1e] text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                      {lienHeDetailModal.data.noi_dung}
                    </div>
                  </div>
                </div>

                {/* CỘT 2: NỘI DUNG ĐÃ PHẢN HỒI (NẾU CÓ) */}
                <div className="flex flex-col">
                  {lienHeDetailModal.data.noi_dung_tra_loi ? (
                    <div className="h-full flex flex-col">
                      <label className="block font-black uppercase text-[11px] text-emerald-600 dark:text-emerald-400 mb-1 flex items-center justify-between">
                        <span>✉️ Nội Dung Đã Phản Hồi Khách Hàng</span>
                        <span className="font-mono text-[10px] text-slate-500 font-normal">
                          {lienHeDetailModal.data.ngay_tra_loi ? formatVNDate(lienHeDetailModal.data.ngay_tra_loi) : ''}
                        </span>
                      </label>
                      <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 whitespace-pre-wrap leading-relaxed flex-1 overflow-y-auto max-h-[300px]">
                        {lienHeDetailModal.data.noi_dung_tra_loi}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-center">
                      <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div className="font-bold text-slate-700 dark:text-slate-300 text-xs">Yêu cầu này chưa được phản hồi</div>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                        Bạn có thể đóng cửa sổ này và bấm nút <strong>[Trả lời]</strong> ở danh sách ngoài để gửi email phản hồi trực tiếp tới khách hàng.
                      </p>
                    </div>
                  )}
                </div>

              </div>
            </div>

            <div className="flex justify-end items-center pt-3 border-t border-slate-200 dark:border-emerald-900/40 mt-4 shrink-0">
              <button
                type="button"
                onClick={() => setLienHeDetailModal({ isOpen: false, data: null })}
                className="px-6 py-2 rounded-xl font-black bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14.1. Modal Soạn Thư Trả Lời Liên Hệ (Gửi Gmail cho Khách hoặc Fallback về Admin) */}
      {replyLienHeModal.isOpen && replyLienHeModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-7 rounded-3xl border shadow-2xl my-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2 text-blue-600 dark:text-blue-400">
                  <MessageSquareReply className="w-5 h-5" />
                  <span>Soạn Thư Phản Hồi Khách Hàng</span>
                </h3>
              </div>
              <button
                onClick={() => setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReplyLienHeSubmit} className="space-y-4 text-xs">
              {/* Thông tin người nhận */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-[#070d1e] border border-blue-200/80 dark:border-blue-900/40 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Người nhận:</span>
                  <span className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    {replyLienHeModal.data.ho_ten}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Địa chỉ Email:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 truncate block mt-0.5">
                    {replyLienHeModal.data.email ? `✉️ ${replyLienHeModal.data.email}` : '⚠️ (Khách không có email)'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Số điện thoại:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    📞 {replyLienHeModal.data.so_dien_thoai || '---'}
                  </span>
                </div>
              </div>

              {/* Tóm tắt nội dung câu hỏi ban đầu */}
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-bold text-slate-700 dark:text-slate-400 font-medium">📌 Yêu cầu ban đầu:</span>
                  <span className="font-black text-slate-700 dark:text-slate-300">{replyLienHeModal.data.tieu_de || 'Đặt sân / Dịch vụ'}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 italic line-clamp-2">
                  "{replyLienHeModal.data.noi_dung}"
                </p>
              </div>

              {/* Mẫu trả lời nhanh */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-700 dark:text-slate-400 font-medium mb-1.5">
                  💡 Chọn Mẫu Trả Lời Nhanh (Gợi ý)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nSport247 đã tiếp nhận yêu cầu đặt sân sự kiện của bạn. Chúng tôi hiện còn các khung giờ thi đấu phù hợp. Bạn vui lòng chuẩn bị số lượng đội tham gia và liên hệ Hotline 0816344504 để ban quản lý giữ sân nhé!\n\nTrân trọng,\nBan Quản Lý Sport247.`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-emerald-100 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    ⚽ Đặt sân sự kiện / Giải đấu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nCảm ơn bạn đã quan tâm. Về bảng giá thuê sân theo tháng và các ưu đãi giờ vàng, Sport247 đang có chính sách giảm 20% cho hợp đồng định kỳ. Bạn có thể kiểm tra lịch trống trực tiếp trên trang chủ hoặc liên hệ Hotline để làm hợp đồng giữ sân nhé!\n\nTrân trọng,\nBan Quản Lý Sport247.`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    💰 Bảng giá thuê sân tháng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nSport247 chân thành cảm ơn ý kiến đóng góp quý báu của bạn để nâng cao chất lượng dịch vụ cụm sân. Ban quản lý đã ghi nhận và sẽ kiểm tra, cải thiện ngay trong tuần này.\n\nChúc bạn có những phút giây thi đấu tuyệt vời cùng Sport247!`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-purple-100 dark:bg-slate-800 dark:hover:bg-purple-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    🤝 Tiếp thu góp ý dịch vụ
                  </button>
                </div>
              </div>

              {/* Tiêu đề phản hồi */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Tiêu Đề Email Phản Hồi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={replyLienHeModal.tieu_de_tra_loi}
                  onChange={(e) => setReplyLienHeModal({ ...replyLienHeModal, tieu_de_tra_loi: e.target.value })}
                  placeholder="Nhập tiêu đề thư..."
                  className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* Nội dung phản hồi */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Nội Dung Thư Trả Lời <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={6}
                  value={replyLienHeModal.noi_dung_tra_loi}
                  onChange={(e) => setReplyLienHeModal({ ...replyLienHeModal, noi_dung_tra_loi: e.target.value })}
                  placeholder="Kính gửi quý khách... (Nhập chi tiết thông tin phản hồi, hướng dẫn hoặc giải đáp yêu cầu của khách hàng)"
                  className={`w-full p-3 rounded-xl border font-medium text-xs leading-relaxed resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* Chú thích thông minh */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>Cơ chế tự động:</strong> Thư sẽ được gửi đến hòm thư của khách hàng. Nếu Gmail khách hàng không tồn tại hoặc lỗi, hệ thống sẽ tự động chuyển tiếp bản sao về Gmail của bạn (<strong>xoancao2.0@gmail.com</strong>) kèm số điện thoại để bạn gọi điện trực tiếp cho khách!
                </span>
              </div>

              {/* Nút hành động */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  disabled={replyLienHeModal.isSubmitting}
                  onClick={() => setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={replyLienHeModal.isSubmitting}
                  className="px-6 py-2.5 rounded-xl font-black bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white cursor-pointer shadow-lg shadow-blue-600/20 flex items-center gap-2 disabled:opacity-60"
                >
                  {replyLienHeModal.isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang Gửi Email...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Gửi Phản Hồi Ngay</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 15. Modal Loại Tin Tức (Loai_Tin_Tuc) */}
      {loaiTinModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-5 sm:p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-emerald-600" />
                <span>{loaiTinModal.mode === 'ADD' ? '📁 Thêm Loại Tin Tức Mới' : '✏️ Cập Nhật Loại Tin Tức'}</span>
              </h3>
              <button
                onClick={() => setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoaiTin} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tên Loại Tin Tức *</label>
                <input
                  type="text"
                  required
                  value={loaiTinModal.data.ten_loai || ''}
                  onChange={(e) => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, ten_loai: e.target.value } })}
                  placeholder="Ví dụ: Tin Giải Đấu, Khuyến Mãi Sân, Cẩm Nang..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="loaitin_status"
                      checked={(loaiTinModal.data.trang_thai as any) == 1 || (loaiTinModal.data.trang_thai as any) === true}
                      onChange={() => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Hoạt Động</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="loaitin_status"
                      checked={(loaiTinModal.data.trang_thai as any) == 0 || (loaiTinModal.data.trang_thai as any) === false}
                      onChange={() => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Tạm Ẩn</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Loại Tin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 16. Modal Soạn Thảo Tin Tức & Bài Viết (Tin_Tuc) */}
      {newsModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-3xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <span>{newsModal.mode === 'ADD' ? '📝 Soạn Thảo Bài Viết Tin Tức Mới' : '✏️ Cập Nhật Bài Viết Tin Tức'}</span>
              </h3>
              <button
                onClick={() => setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: 1, trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTinTuc} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-black uppercase mb-1 text-slate-400">Tiêu Đề Bài Viết *</label>
                  <input
                    type="text"
                    required
                    value={newsModal.data.tieu_de || ''}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, tieu_de: e.target.value } })}
                    placeholder="Nhập tiêu đề hấp dẫn cho bài viết..."
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Danh Mục Loại Tin *</label>
                  <select
                    value={newsModal.data.ma_loai_tin || (loaiTinList[0]?.id ?? 1)}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, ma_loai_tin: parseInt(e.target.value) } })}
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    {loaiTinList.map((lt) => (
                      <option key={lt.id} value={lt.id}>📁 {lt.ten_loai}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* TẢI ẢNH ĐẠI DIỆN TIN TỨC HOẶC DÁN LINK */}
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Ảnh Đại Diện (Tải File từ máy hoặc Nhập URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newsModal.data.hinh_anh || ''}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, hinh_anh: e.target.value } })}
                    placeholder="https://... hoặc bấm nút Tải File Ảnh"
                    className={`flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Ảnh'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingImage}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadNewsImageFile(file);
                      }}
                    />
                  </label>
                </div>
                {newsModal.data.hinh_anh && (
                  <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                    <img src={newsModal.data.hinh_anh} alt="Preview" className="w-24 h-14 object-cover rounded-lg border border-slate-200 shadow-sm" />
                    <span className="text-[11px] text-slate-400 font-bold">✓ Ảnh đại diện hợp lệ</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tóm Tắt Ngắn Gọn</label>
                <textarea
                  rows={2}
                  value={newsModal.data.tom_tat || ''}
                  onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, tom_tat: e.target.value } })}
                  placeholder="Đoạn mô tả ngắn gọn nội dung hiển thị ở danh sách bài viết..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Nội Dung Chi Tiết Bài Viết *</label>
                <textarea
                  rows={8}
                  required
                  value={newsModal.data.noi_dung || ''}
                  onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, noi_dung: e.target.value } })}
                  placeholder="Nhập toàn bộ nội dung bài viết tin tức tại đây..."
                  className={`w-full p-3 rounded-xl border text-xs font-normal leading-relaxed ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái Bài Viết</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="news_status"
                      checked={(newsModal.data.trang_thai as any) == 1 || (newsModal.data.trang_thai as any) === true}
                      onChange={() => setNewsModal({ ...newsModal, data: { ...newsModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Đăng Xuất Bản Ngay</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="news_status"
                      checked={(newsModal.data.trang_thai as any) == 0 || (newsModal.data.trang_thai as any) === false}
                      onChange={() => setNewsModal({ ...newsModal, data: { ...newsModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Lưu Bản Nháp</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: 1, trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Bài Viết
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          17. MODAL TẠO HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED RECURRING CONTRACT MODAL)
          ===================================================================== */}
      {fixedScheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Tạo Hợp Đồng Thuê Sân Cố Định (Lịch Tháng)</span>
              </h3>
              <button
                type="button"
                onClick={() => setFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFixedSchedule} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Chọn Sân Bóng */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Sân bóng <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fixedScheduleModal.data.ma_san}
                    onChange={(e) => {
                      const courtId = Number(e.target.value);
                      const court = courtList.find((c) => c.id === courtId);
                      const price = court ? Number(court.don_gia_phut || 5000) * 90 : 350000;
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, ma_san: courtId, don_gia_moi_buoi: price },
                        checkResult: { checked: false, loading: false }
                      }));
                    }}
                    required
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    <option value="">-- Chọn Sân Bóng --</option>
                    {courtList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ten_san} {c.ten_loai ? `(${c.ten_loai})` : ''} - {((Number(c.don_gia_phut) || 5000) * 60).toLocaleString('vi-VN')} đ/h
                      </option>
                    ))}
                  </select>
                </div>

                {/* Khách Hàng Đã Có Tài Khoản */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Khách Hàng (Đã Có Tài Khoản) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fixedScheduleModal.data.ma_nguoi_dung || ''}
                    onChange={(e) => {
                      const uId = Number(e.target.value);
                      const selectedUser = userList.find((u) => u.id === uId);
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          ma_nguoi_dung: uId || '',
                          ten_doi_bong: selectedUser ? selectedUser.ho_ten : prev.data.ten_doi_bong,
                          so_dien_thoai: selectedUser?.so_dien_thoai || prev.data.so_dien_thoai
                        }
                      }));
                    }}
                    required
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none cursor-pointer ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                    }`}
                  >
                    <option value="">-- Chọn khách hàng đã có tài khoản --</option>
                    {userList
                      .slice()
                      .sort((a, b) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi'))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.ho_ten} {u.so_dien_thoai ? `• ${u.so_dien_thoai}` : ''} {u.email ? `(${u.email})` : ''}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Số Điện Thoại */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Số Điện Thoại Liên Hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={fixedScheduleModal.data.so_dien_thoai}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, so_dien_thoai: e.target.value }
                      }))
                    }
                    placeholder="0912345678"
                    required
                    className={`w-full p-2.5 rounded-xl border font-mono font-semibold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                {/* Đơn Giá Mỗi Buổi */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Đơn Giá Thuê / Buổi (VNĐ) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={fixedScheduleModal.data.don_gia_moi_buoi !== undefined && fixedScheduleModal.data.don_gia_moi_buoi !== null ? fixedScheduleModal.data.don_gia_moi_buoi : ''}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, don_gia_moi_buoi: parseCleanNumberInput(e.target.value) as any },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    step={10000}
                    required
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* BỘ CHỌN THỨ TRONG TUẦN (1 CHẠM) */}
              <div>
                <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  Chọn các thứ đá cố định trong tuần <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {[
                    { code: '2', label: 'Thứ 2' },
                    { code: '3', label: 'Thứ 3' },
                    { code: '4', label: 'Thứ 4' },
                    { code: '5', label: 'Thứ 5' },
                    { code: '6', label: 'Thứ 6' },
                    { code: '7', label: 'Thứ 7' },
                    { code: 'CN', label: 'Chủ Nhật' },
                  ].map((d) => {
                    const isSelected = (fixedScheduleModal.data.cac_thu_trong_tuan || []).includes(d.code);
                    return (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => handleToggleWeekdayInModal(d.code)}
                        className={`py-2 px-1 rounded-xl text-center font-black text-xs transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30 ring-2 ring-emerald-400 scale-[1.02]'
                            : isDarkMode
                            ? 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            : 'bg-slate-100 border border-slate-300 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* KHUNG GIỜ ĐÁ */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Giờ Bắt Đầu <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fixedScheduleModal.data.gio_bat_dau}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, gio_bat_dau: e.target.value },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    {TIME_OPTIONS_24H.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Giờ Kết Thúc <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fixedScheduleModal.data.gio_ket_thuc}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, gio_ket_thuc: e.target.value },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    {TIME_OPTIONS_24H.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* THỜI HẠN HIỆU LỰC HỢP ĐỒNG */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Từ Ngày <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={fixedScheduleModal.data.tu_ngay}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tu_ngay: e.target.value },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    required
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Đến Ngày <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={fixedScheduleModal.data.den_ngay}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, den_ngay: e.target.value },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    required
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* TIỀN CỌC & GHI CHÚ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Tiền Cọc Hợp Đồng (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={fixedScheduleModal.data.tien_coc !== undefined && fixedScheduleModal.data.tien_coc !== null ? fixedScheduleModal.data.tien_coc : ''}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tien_coc: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    step={50000}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Ghi Chú Hợp Đồng
                  </label>
                  <input
                    type="text"
                    value={fixedScheduleModal.data.ghi_chu}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, ghi_chu: e.target.value }
                      }))
                    }
                    placeholder="VD: Hợp đồng đá cố định tối T2-T4..."
                    className={`w-full p-2.5 rounded-xl border font-semibold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* CHECKBOX BỎ QUA NGÀY TRÙNG */}
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300 pt-1">
                <input
                  type="checkbox"
                  checked={fixedScheduleModal.data.bo_qua_ngay_trung}
                  onChange={(e) =>
                    setFixedScheduleModal((prev) => ({
                      ...prev,
                      data: { ...prev.data, bo_qua_ngay_trung: e.target.checked }
                    }))
                  }
                  className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                />
                <span>Cho phép bỏ qua các ngày bị trùng lịch với khách khác để vẫn tạo hợp đồng cho các ngày còn lại</span>
              </label>

              {/* KHUNG KIỂM TRA LỊCH & DỰ TOÁN TỔNG BUỔI */}
              <div className={`p-3.5 rounded-2xl border transition-all ${
                fixedScheduleModal.checkResult.checked
                  ? fixedScheduleModal.checkResult.hop_le_hoan_toan
                    ? isDarkMode ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-emerald-50 border-emerald-300'
                    : isDarkMode ? 'bg-amber-950/40 border-amber-500/50' : 'bg-amber-50 border-amber-300'
                  : isDarkMode ? 'bg-[#070d1e] border-emerald-900/40' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-emerald-500" />
                    Dự toán buổi thi đấu & Kiểm tra xung đột:
                  </span>
                  <button
                    type="button"
                    onClick={handleCheckFixedSchedule}
                    disabled={fixedScheduleModal.checkResult.loading}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {fixedScheduleModal.checkResult.loading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Kiểm tra lịch & Dự toán</span>
                  </button>
                </div>

                {fixedScheduleModal.checkResult.checked && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-200/60 dark:border-emerald-900/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>Tổng số buổi dự kiến:</span>
                      <strong className="text-emerald-500">{fixedScheduleModal.checkResult.tong_so_buoi_du_kien} buổi</strong>
                    </div>
                    <div className="flex items-center justify-between font-bold">
                      <span>Số buổi hợp lệ:</span>
                      <strong className="text-teal-500">{fixedScheduleModal.checkResult.so_buoi_hop_le} buổi</strong>
                    </div>
                    {Number(fixedScheduleModal.checkResult.so_buoi_bi_trung || 0) > 0 && (
                      <div className="flex items-center justify-between font-bold text-rose-500">
                        <span>Số buổi bị trùng ca:</span>
                        <strong>{fixedScheduleModal.checkResult.so_buoi_bi_trung} buổi</strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between font-extrabold text-sm border-t border-dashed pt-1.5">
                      <span>Dự toán tổng tiền:</span>
                      <span className="text-emerald-500 font-mono">
                        {Number(fixedScheduleModal.checkResult.tong_tien_du_kien || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>

                    {Number(fixedScheduleModal.checkResult.so_buoi_bi_trung || 0) > 0 && (
                      <div className="mt-2 p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px]">
                        ⚠️ Phát hiện các buổi sau bị kẹt lịch:
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          {fixedScheduleModal.checkResult.chi_tiet_ngay
                            ?.filter((n: any) => n.bi_trung)
                            .slice(0, 3)
                            .map((n: any, idx: number) => (
                              <li key={idx}>
                                {new Date(n.ngay_da).toLocaleDateString('vi-VN')} ({n.thu_tieng_viet}): {n.ly_do_trung}
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* FOOTER BUTTONS */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-black bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 cursor-pointer shadow-lg shadow-emerald-500/30 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                  <span>Xác Nhận Tạo Hợp Đồng & Sinh Lịch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          18. MODAL XEM CHI TIẾT CÁC BUỔI THI ĐẤU ĐÃ SINH CHO HỢP ĐỒNG CỐ ĐỊNH
          ===================================================================== */}
      {viewScheduleSessionsModal.isOpen && viewScheduleSessionsModal.schedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div>
                <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-emerald-500" />
                  <span>Các Buổi Thi Đấu: {viewScheduleSessionsModal.schedule.ten_doi_bong}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sân: <strong className="text-emerald-400">{viewScheduleSessionsModal.schedule.ten_san}</strong> | Khung giờ: <strong className="font-mono text-emerald-400">{viewScheduleSessionsModal.schedule.gio_bat_dau} - {viewScheduleSessionsModal.schedule.gio_ket_thuc}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewScheduleSessionsModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewScheduleSessionsModal.loading ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
                <span className="text-xs font-semibold">Đang tải danh sách buổi thi đấu...</span>
              </div>
            ) : viewScheduleSessionsModal.sessions.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs italic">
                Chưa có buổi thi đấu nào được sinh ra cho hợp đồng này.
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto rounded-2xl border border-slate-200 dark:border-emerald-900/30">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={isDarkMode ? 'bg-[#070d1e] text-emerald-400' : 'bg-slate-100 text-slate-700'}>
                    <tr className="border-b dark:border-emerald-900/30">
                      <th className="p-3">STT</th>
                      <th className="p-3">MÃ ĐƠN</th>
                      <th className="p-3">NGÀY ĐÁ</th>
                      <th className="p-3">GIỜ ĐÁ</th>
                      <th className="p-3">TIỀN SÂN</th>
                      <th className="p-3 text-right">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                    {viewScheduleSessionsModal.sessions.map((s: any, idx: number) => {
                      const isPast = new Date(s.ngay_da) < new Date(new Date().toISOString().split('T')[0]);
                      const isCancelled = s.trang_thai === 'DA_HUY';
                      return (
                        <tr key={s.id} className={isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'}>
                          <td className="p-3 text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-3 font-mono font-bold text-emerald-500">#{s.id}</td>
                          <td className="p-3 font-semibold">
                            {new Date(s.ngay_da).toLocaleDateString('vi-VN')}
                          </td>
                          <td className="p-3 font-mono">
                            {s.gio_bat_dau} - {s.gio_ket_thuc}
                          </td>
                          <td className="p-3 font-mono font-bold">
                            {Number(s.tien_san || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="p-3 text-right">
                            {isCancelled ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                Đã hủy
                              </span>
                            ) : s.trang_thai === 'HOAN_THANH' || s.trang_thai === 'DA_THANH_TOAN' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                Hoàn thành
                              </span>
                            ) : isPast ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-500/20 text-slate-400 border border-slate-500/30">
                                Đã đá
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-teal-500/20 text-teal-400 border border-teal-500/30">
                                Đã chốt ca
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-emerald-900/40 mt-4">
              <button
                type="button"
                onClick={() => setViewScheduleSessionsModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          19. MODAL CHỈNH SỬA HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED / RECURRING)
          ===================================================================== */}
      {/* 15. Modal Thêm / Chỉnh Sửa Voucher & Khuyến Mãi (Bố cục nằm ngang chuẩn gọn gàng) */}
      {voucherModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-3.5">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <Ticket className="w-5 h-5" />
                  <span>{voucherModal.mode === 'ADD' ? 'Thêm Mã Giảm Giá & Voucher Mới' : 'Cập Nhật Thông Tin Voucher'}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cấu hình chiết khấu, đối tượng khách hàng và điều kiện sử dụng mã ưu đãi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVoucherModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVoucher} className="space-y-3.5 text-xs">
              {/* Lưới 2 cột nằm ngang cân đối (Landscape 2-Column Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* CỘT TRÁI: THÔNG TIN VOUCHER & MỨC CHIẾT KHẤU */}
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-900/40' : 'bg-slate-50/80 border-slate-200'}`}>
                  <div className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pb-1 border-b border-slate-200 dark:border-emerald-900/30">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Thông tin Voucher & Mức giảm</span>
                  </div>

                  {portalMode === 'CHU_SAN' && ownerCoSoList.length > 0 && (
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">CƠ SỞ ÁP DỤNG *</label>
                      <select
                        value={voucherModal.data.ma_co_so || selectedOwnerCoSoId || ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, ma_co_so: e.target.value ? Number(e.target.value) : null }
                        }))}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      >
                        {ownerCoSoList.map((cs: any) => (
                          <option key={cs.id} value={cs.id}>
                            {cs.ten_co_so}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Mã code & Hình thức giảm */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">MÃ CODE VOUCHER *</label>
                      <input
                        type="text"
                        required
                        value={voucherModal.data.ma_code || ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, ma_code: e.target.value.toUpperCase() }
                        }))}
                        placeholder="VD: SOCCER247NEW"
                        className={`w-full px-3 py-2 rounded-xl border font-mono font-black uppercase text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-400' : 'bg-white border-slate-300 text-emerald-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">HÌNH THỨC GIẢM *</label>
                      <select
                        value={voucherModal.data.loai_giam || 'PHAN_TRAM'}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, loai_giam: e.target.value as any }
                        }))}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      >
                        <option value="PHAN_TRAM">Phần trăm (%)</option>
                        <option value="SO_TIEN">Số tiền cố định (VNĐ)</option>
                      </select>
                    </div>
                  </div>

                  {/* Tiêu đề voucher */}
                  <div>
                    <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">TIÊU ĐỀ VOUCHER *</label>
                    <input
                      type="text"
                      required
                      value={voucherModal.data.tieu_de || ''}
                      onChange={(e) => setVoucherModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tieu_de: e.target.value }
                      }))}
                      placeholder="VD: Giảm 50% cho bạn mới đặt sân lần đầu"
                      className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                      }`}
                    />
                  </div>

                  {/* Mô tả chi tiết */}
                  <div>
                    <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">MÔ TẢ CHI TIẾT</label>
                    <textarea
                      rows={2}
                      value={voucherModal.data.mo_ta || ''}
                      onChange={(e) => setVoucherModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, mo_ta: e.target.value }
                      }))}
                      placeholder="Mô tả quyền lợi hoặc ghi chú hướng dẫn khách áp dụng mã..."
                      className={`w-full px-3 py-1.5 rounded-xl border font-medium text-xs resize-none ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                      }`}
                    />
                  </div>

                  {/* Mức giảm & Giảm tối đa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">
                        {voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'MỨC GIẢM (%) *' : 'SỐ TIỀN GIẢM (VNĐ) *'}
                      </label>
                      <input
                        type="number"
                        min={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 1 : 0}
                        max={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 100 : undefined}
                        step="any"
                        required
                        value={voucherModal.data.gia_tri_giam !== undefined && voucherModal.data.gia_tri_giam !== null ? voucherModal.data.gia_tri_giam : ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, gia_tri_giam: parseCleanNumberInput(e.target.value) as any }
                        }))}
                        placeholder={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'VD: 20' : 'VD: 50000'}
                        className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-400' : 'bg-white border-slate-300 text-emerald-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">
                        GIẢM TỐI ĐA (VNĐ)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={voucherModal.data.loai_giam !== 'PHAN_TRAM'}
                        value={voucherModal.data.giam_toi_da !== undefined && voucherModal.data.giam_toi_da !== null ? voucherModal.data.giam_toi_da : ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, giam_toi_da: e.target.value ? parseCleanNumberInput(e.target.value) as any : null }
                        }))}
                        placeholder={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'VD: 150000 (Trống: Ko GH)' : 'Không áp dụng'}
                        className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs disabled:opacity-40 disabled:cursor-not-allowed ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* CỘT PHẢI: ĐIỀU KIỆN ÁP DỤNG & SỐ LƯỢNG */}
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 flex flex-col justify-between ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-900/40' : 'bg-slate-50/80 border-slate-200'}`}>
                  <div className="space-y-3">
                    <div className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pb-1 border-b border-slate-200 dark:border-emerald-900/30">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Điều kiện áp dụng & Số lượng</span>
                    </div>

                    {/* Đơn tối thiểu & Tổng số lượng (Để trống = vô hạn) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">ĐƠN TỐI THIỂU (VNĐ)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={voucherModal.data.don_toi_thieu !== undefined && voucherModal.data.don_toi_thieu !== null ? voucherModal.data.don_toi_thieu : ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, don_toi_thieu: parseCleanNumberInput(e.target.value) as any }
                          }))}
                          placeholder="0 = Không yêu cầu"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-black uppercase text-slate-400 text-[11px]">TỔNG SỐ LƯỢNG</label>
                          <span className="text-[10px] text-amber-500 dark:text-amber-400 font-bold">Trống = Vô hạn</span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={voucherModal.data.so_luong !== undefined && voucherModal.data.so_luong !== null ? voucherModal.data.so_luong : ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, so_luong: e.target.value !== '' ? parseCleanNumberInput(e.target.value) as any : '' }
                          }))}
                          placeholder="Để trống = Không giới hạn"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Khung giờ & Các thứ áp dụng */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">GIỜ BẮT ĐẦU</label>
                        <input
                          type="text"
                          value={voucherModal.data.gio_bat_dau || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, gio_bat_dau: e.target.value }
                          }))}
                          placeholder="11:00"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">GIỜ KẾT THÚC</label>
                        <input
                          type="text"
                          value={voucherModal.data.gio_ket_thuc || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, gio_ket_thuc: e.target.value }
                          }))}
                          placeholder="14:00"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">CÁC THỨ ÁP DỤNG</label>
                        <input
                          type="text"
                          value={voucherModal.data.thu_trong_tuan || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, thu_trong_tuan: e.target.value }
                          }))}
                          placeholder="2,3,4,5,6 (Trống: Cả tuần)"
                          className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tùy chọn Bạn Mới & Trạng Thái */}
                  <div className={`p-2.5 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 mt-2 ${
                    isDarkMode ? 'bg-[#070d1e] border-emerald-900/40' : 'bg-white border-slate-200'
                  }`}>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(voucherModal.data.chi_danh_cho_khach_moi)}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, chi_danh_cho_khach_moi: e.target.checked ? 1 : 0 }
                        }))}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <div>
                        <span className="font-bold text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
                          ⭐ Dành riêng cho Bạn Mới
                        </span>
                        <p className="text-[10px] text-slate-400">Chỉ áp dụng cho đơn đầu tiên của tài khoản mới</p>
                      </div>
                    </label>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] font-bold text-slate-400">Trạng thái:</span>
                      <select
                        value={(voucherModal.data.trang_thai as any) == 1 || (voucherModal.data.trang_thai as any) === true ? 1 : 0}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, trang_thai: Number(e.target.value) }
                        }))}
                        className={`px-3 py-1.5 rounded-xl border font-bold text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      >
                        <option value={1}>Bật Kích Hoạt</option>
                        <option value={0}>Tạm Ẩn / Tắt</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setVoucherModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={voucherModal.isSubmitting}
                  className="px-5 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer shadow-lg shadow-emerald-500/20 inline-flex items-center gap-1.5 disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-95"
                >
                  {voucherModal.isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{voucherModal.mode === 'ADD' ? 'Tạo Mã Voucher' : 'Lưu Cập Nhật'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editFixedScheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base">Chỉnh Sửa Hợp Đồng Lịch Cố Định</h3>
                  <p className="text-xs text-slate-400">
                    Mã hợp đồng: <span className="font-mono font-bold text-emerald-400">#LCD{editFixedScheduleModal.data.id}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Readonly info bar */}
            <div className="p-3 mb-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex flex-wrap gap-x-4 gap-y-1 text-slate-300">
              <div>Sân: <strong className="text-emerald-400">{editFixedScheduleModal.data.ten_san}</strong></div>
              <div>Giờ: <strong className="font-mono text-emerald-400">{editFixedScheduleModal.data.gio_bat_dau} - {editFixedScheduleModal.data.gio_ket_thuc}</strong></div>
              <div>Thứ: <strong className="text-emerald-400">{editFixedScheduleModal.data.cac_thu_trong_tuan}</strong></div>
              {editFixedScheduleModal.data.tong_so_buoi && (
                <div>Tổng: <strong className="text-emerald-400">{editFixedScheduleModal.data.tong_so_buoi} buổi</strong></div>
              )}
            </div>

            {/* Form */}
            <form onSubmit={handleSaveEditFixedSchedule} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Khách Hàng (Đã Có Tài Khoản) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editFixedScheduleModal.data.ma_nguoi_dung || ''}
                    onChange={(e) => {
                      const uId = Number(e.target.value);
                      const selectedUser = userList.find((u) => u.id === uId);
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          ma_nguoi_dung: uId || '',
                          ten_doi_bong: selectedUser ? selectedUser.ho_ten : prev.data.ten_doi_bong,
                          so_dien_thoai: selectedUser?.so_dien_thoai || prev.data.so_dien_thoai
                        }
                      }));
                    }}
                    required
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-bold cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                  >
                    <option value="">-- Chọn khách hàng đã có tài khoản --</option>
                    {userList
                      .slice()
                      .sort((a, b) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi'))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.ho_ten} {u.so_dien_thoai ? `• ${u.so_dien_thoai}` : ''} {u.email ? `(${u.email})` : ''}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Số Điện Thoại Liên Hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editFixedScheduleModal.data.so_dien_thoai}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, so_dien_thoai: e.target.value }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                    placeholder="VD: 0912345678"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Đơn Giá Mỗi Buổi (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={editFixedScheduleModal.data.don_gia_moi_buoi !== undefined && editFixedScheduleModal.data.don_gia_moi_buoi !== null ? editFixedScheduleModal.data.don_gia_moi_buoi : ''}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, don_gia_moi_buoi: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono font-bold ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-emerald-400 focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-emerald-600 focus:border-emerald-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Tiền Cọc (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={editFixedScheduleModal.data.tien_coc !== undefined && editFixedScheduleModal.data.tien_coc !== null ? editFixedScheduleModal.data.tien_coc : ''}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tien_coc: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono font-bold ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-amber-400 focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-amber-600 focus:border-emerald-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Trạng Thái Hợp Đồng
                  </label>
                  <select
                    value={editFixedScheduleModal.data.trang_thai}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, trang_thai: e.target.value }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-bold ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                  >
                    <option value="DANG_HIEU_LUC">Đang hiệu lực</option>
                    <option value="TAM_DUNG">Tạm dừng</option>
                    <option value="DA_KET_THUC">Đã kết thúc</option>
                    <option value="DA_HUY">Đã hủy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-400">
                  Ghi Chú Hợp Đồng
                </label>
                <textarea
                  rows={2}
                  value={editFixedScheduleModal.data.ghi_chu}
                  onChange={(e) =>
                    setEditFixedScheduleModal((prev) => ({
                      ...prev,
                      data: { ...prev.data, ghi_chu: e.target.value }
                    }))
                  }
                  className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden resize-none ${
                    isDarkMode
                      ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                  }`}
                  placeholder="Ghi chú thêm về yêu cầu của đội bóng..."
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={editFixedScheduleModal.submitting}
                  className="px-5 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 text-white cursor-pointer shadow-lg shadow-sky-500/20 inline-flex items-center gap-1.5"
                >
                  {editFixedScheduleModal.submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu Cập Nhật</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CHỦ SÂN: GIA HẠN / NÂNG CẤP GÓI BẰNG VÍ THU HỘ (CÁCH 3) HOẶC MÃ QR PAYOS (CÁCH 1) — BỐ CỤC NẰM NGANG TINH GỌN */}
      {portalMode === 'CHU_SAN' && ownerPackageModal.isOpen && activeOwnerCoSo && (() => {
        const selectedGoi = goiDichVuList.find((g: any) => Number(g.id) === Number(ownerPackageModal.ma_goi_dich_vu)) || goiDichVuList[0];
        const unitPrice = Number(selectedGoi?.gia_thang || 0);
        const totalCost = unitPrice * Number(ownerPackageModal.so_thang || 1);
        const walletBalance = Number(payoutOverview.summary.so_du_kha_dung || 0);
        const isWalletEnough = totalCost > 0 && walletBalance >= totalCost;
        const shortfall = Math.max(0, totalCost - walletBalance);

        return (
          <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className={`w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
              {/* Header tinh gọn */}
              <div className="px-5 py-3 border-b border-slate-800/40 flex items-center justify-between bg-gradient-to-r from-amber-500/10 to-emerald-500/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-black truncate">Gia Hạn & Thanh Toán Gói Phần Mềm</h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      {activeOwnerCoSo.ten_co_so} •{' '}
                      {activeOwnerLostPkg ? <span className="text-rose-400 font-bold">Đã mất gói</span> : (activeOwnerCoSo.ten_goi || 'Chưa có gói')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }))}
                  className="p-1.5 rounded-xl hover:bg-slate-800/40 text-slate-400 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Nội dung chia 2 cột nằm ngang */}
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs items-stretch">
                {/* Cột trái: Ví Thu Hộ + Chọn Gói + Thời hạn + Nút */}
                <div className="md:col-span-7 flex flex-col justify-between gap-3">
                  {/* Số dư ví & Auto-renew */}
                  <div className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'bg-slate-900/70 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                    <div>
                      <span className="text-[10px] font-black uppercase text-emerald-500 block">Số dư Ví Thu Hộ</span>
                      <span className="text-base font-black text-emerald-500">{walletBalance.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Number(activeOwnerCoSo.tu_dong_gia_han ?? 1) === 1}
                        disabled={ownerPackageModal.isTogglingAutoRenew}
                        onChange={(e) => handleToggleAutoRenew(e.target.checked)}
                        className="rounded accent-emerald-500"
                      />
                      <span>Tự gia hạn khi hết hạn</span>
                    </label>
                  </div>

                  {/* Chọn gói 3 cột gọn */}
                  <div className="grid grid-cols-3 gap-2">
                    {goiDichVuList.map((g: any) => {
                      const active = Number(ownerPackageModal.ma_goi_dich_vu) === Number(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setOwnerPackageModal((p) => ({ ...p, ma_goi_dich_vu: Number(g.id), qrData: null }))}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/30'
                              : isDarkMode ? 'border-slate-700 bg-slate-900/40 hover:border-slate-600' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                          }`}
                        >
                          <div className="font-black text-[11px] leading-tight">{g.ten_goi}</div>
                          <div className="text-xs font-black text-amber-500 mt-1">{Number(g.gia_thang || 0).toLocaleString('vi-VN')} đ/th</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            {g.so_san_toi_da ? `Tối đa ${g.so_san_toi_da} sân` : 'Không GH sân'}
                            {Number(g.co_man_hinh_quay_pos || 0) === 1 ? ' • POS' : ''}
                            {Number(g.co_voucher || 0) === 1 ? ' • Voucher' : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Thời hạn & Tổng tiền */}
                  <div className={`px-3 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'border-slate-700/60 bg-slate-900/30' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex items-center gap-1.5">
                      {[1, 3, 6, 12].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setOwnerPackageModal((p) => ({ ...p, so_thang: m, qrData: null }))}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            ownerPackageModal.so_thang === m
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {m} tháng
                        </button>
                      ))}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 mr-1.5">Tổng:</span>
                      <span className="text-sm font-black text-amber-500">{totalCost.toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>

                  {!isWalletEnough && totalCost > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 text-[11px] font-bold">
                      ⚠️ Ví Thu Hộ thiếu <strong>{shortfall.toLocaleString('vi-VN')} đ</strong> — vui lòng tạo & quét mã QR PayOS bên cạnh.
                    </div>
                  )}

                  {/* 2 nút thanh toán song song */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={!isWalletEnough || ownerPackageModal.isSubmittingWallet}
                      onClick={handleOwnerRenewByWallet}
                      className={`py-2.5 px-3 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 transition-all ${
                        isWalletEnough
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer'
                          : 'bg-slate-700/30 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {ownerPackageModal.isSubmittingWallet
                          ? 'Đang trừ ví...'
                          : isWalletEnough
                            ? `Trả Bằng Ví (${totalCost.toLocaleString('vi-VN')} đ)`
                            : 'Ví Không Đủ'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={ownerPackageModal.isCreatingQR || totalCost <= 0}
                      onClick={handleOwnerCreatePackageQR}
                      className="py-2.5 px-3 rounded-xl font-black text-[11px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span>{ownerPackageModal.isCreatingQR ? 'Đang tạo QR...' : 'Tạo Mã QR PayOS'}</span>
                    </button>
                  </div>
                </div>

                {/* Cột phải: Khung QR PayOS nằm ngang tinh gọn */}
                <div className={`md:col-span-5 rounded-2xl border p-3.5 flex flex-col items-center justify-center text-center ${
                  ownerPackageModal.qrData
                    ? isDarkMode ? 'bg-slate-950/90 border-blue-500/40' : 'bg-blue-50/70 border-blue-200'
                    : isDarkMode ? 'bg-slate-900/40 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  {ownerPackageModal.qrData ? (
                    <div className="space-y-2 w-full flex flex-col items-center">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 text-[10px] font-black">
                        <RefreshCw className="w-3 h-3 animate-spin" /> CHỜ QUÉT QR • TỰ KÍCH HOẠT
                      </div>
                      <div className="bg-white p-2 rounded-xl shadow-sm inline-block">
                        {ownerPackageModal.qrData.qrCode ? (
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(ownerPackageModal.qrData.qrCode)}`}
                            alt="QR Thanh Toán PayOS"
                            className="w-36 h-36 object-contain"
                          />
                        ) : (
                          <img
                            src={`https://img.vietqr.io/image/${ownerPackageModal.qrData.bin || '970422'}-${ownerPackageModal.qrData.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${ownerPackageModal.qrData.amount}&addInfo=${encodeURIComponent(ownerPackageModal.qrData.description || '')}&accountName=${encodeURIComponent(ownerPackageModal.qrData.accountName || '')}`}
                            alt="VietQR PayOS"
                            className="w-36 h-36 object-contain"
                          />
                        )}
                      </div>
                      <div className="w-full text-left space-y-0.5 text-[11px] font-mono bg-white/60 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                        <div className="font-sans font-black text-xs text-slate-800 dark:text-white">
                          {ownerPackageModal.qrData.ten_goi} ({ownerPackageModal.qrData.so_thang} tháng)
                        </div>
                        <div>NH: <strong>{ownerPackageModal.qrData.bankName}</strong></div>
                        <div className="truncate">STK: <strong>{ownerPackageModal.qrData.accountNumber}</strong></div>
                        <div>Chủ TK: <strong>{ownerPackageModal.qrData.accountName}</strong></div>
                        <div>Số tiền: <strong className="text-emerald-500">{Number(ownerPackageModal.qrData.amount || 0).toLocaleString('vi-VN')} đ</strong></div>
                        <div>Nội dung: <strong className="text-amber-500">{ownerPackageModal.qrData.description}</strong></div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 px-2 py-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center mx-auto">
                        <QrCode className="w-6 h-6" />
                      </div>
                      <div className="font-black text-xs">Thanh Toán QR PayOS</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Chọn gói & thời hạn bên trái rồi nhấn <strong>Tạo Mã QR PayOS</strong> để hiển thị mã chuyển khoản tức thì tại đây.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}

export default function AdminDashboard() {
  return <DashboardWorkspace portalMode="ADMIN" />;
}
