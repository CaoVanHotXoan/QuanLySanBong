import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  LayoutDashboard, Calendar, CalendarClock, CalendarDays, Repeat, Layers, Clock,
  Coffee, Users, BarChart3, CreditCard, Tag, DollarSign, Activity, PackagePlus,
  Receipt, QrCode, ShieldCheck, ArrowLeftRight, Trophy, Sparkles, MapPin, Phone,
  Mail, FileText, Shield, ShoppingCart, Percent, FolderTree, MessageSquare,
  Code2, Landmark, Ticket, Building2, Crown, Wallet, ChevronDown, Check, Send, ImageIcon, User, Download, HelpCircle
} from 'lucide-react';

// =====================================================================
// 1. ĐỊNH NGHĨA KIỂU DỮ LIỆU & TABS (ÁNH XẠ 11 BẢNG CSDL)
// =====================================================================

export type TabType =
  // 1. Tổng Quan
  | 'OVERVIEW'
  // 2. Vận Hành & Đối Tác
  | 'YEU_CAU_DAT_HO'
  | 'CHU_SAN_CO_SO'
  | 'QUAN_LY_CO_SO'
  | 'GOI_DICH_VU'
  | 'DOI_SOAT_RUT_TIEN'
  // 3. Cấu hình Nghiệp vụ Sân
  | 'LOAI_SAN_GIA'
  | 'KHUNG_GIO'
  // 4. Nội dung & Truyền thông
  | 'TIN_TUC'
  | 'LOAI_TIN_TUC'
  | 'BANNER'
  | 'ABOUT_US'
  | 'LIEN_HE'
  | 'CAU_HOI'
  // Các tab riêng của Chủ Sân
  | 'CO_SO_CUA_TOI'
  | 'KHACH_HANG_SAN'
  | 'VOUCHER'
  // 3. Quản Lý Sân (San_Bong, Loai_San, Khung_Gio_Gia, Khoa_Khung_Gio)
  | 'SAN_BONG'
  | 'QUAN_LY_KHUNG_GIO'
  // 4. Dịch Vụ & Kho (Dich_Vu, Phieu_Nhap_Kho)
  | 'DICH_VU'
  | 'PHIEU_NHAP_KHO'
  // 5. Tài Chính & Giao Dịch (Don_Dat_San & Thanh_Toan, Lich_Su_Hoan_Tien, Khung_Gio, Lich_Co_Dinh)
  | 'DON_DAT_THANH_TOAN'
  | 'LICH_CO_DINH'
  | 'HOAN_TIEN'
  // 6. Hệ Thống & Phân Quyền (Nguoi_Dung, Vai_Tro, OpenAPI)
  | 'NGUOI_DUNG'
  | 'VAI_TRO'
  | 'CHUC_NANG'
  | 'OPENAPI';

export interface ConciergeRequest {
  id: number;
  ma_co_so: number;
  ten_co_so: string;
  tinh_thanh?: string | null;
  ten_khach_hang: string;
  sdt_khach: string;
  ngay_da: string;
  gio_bat_dau: string;
  thoi_luong_phut: number;
  ghi_chu?: string | null;
  trang_thai: string;
}

export interface AdminFacilityLocation {
  id: number;
  ten_co_so: string;
  dia_chi?: string | null;
  quan_huyen?: string | null;
  tinh_thanh?: string | null;
  ten_chu_san?: string | null;
  ten_goi?: string | null;
  so_dien_thoai?: string | null;
  hinh_anh?: string | null;
  gio_mo_cua?: string | null;
  gio_dong_cua?: string | null;
  tien_ich?: string | null;
  mo_ta?: string | null;
  loai_san_chinh?: string | null;
  ma_chu_san?: number | null;
  da_lien_ket?: boolean | number;
  trang_thai?: boolean | number;
  vi_do?: number | string | null;
  kinh_do?: number | string | null;
}

export interface FacilityFilterDropdownOption {
  value: string;
  label: string;
}

export interface FacilityFilterDropdownProps {
  label: string;
  value: string;
  options: FacilityFilterDropdownOption[];
  icon: React.ReactNode;
  isDarkMode: boolean;
  onChange: (value: string) => void;
}

export function FacilityFilterDropdown({
  label,
  value,
  options,
  icon,
  isDarkMode,
  onChange
}: FacilityFilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const selectedOption = options.find((option) => option.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const width = Math.min(Math.max(rect.width, 220), Math.max(160, window.innerWidth - 16));
      const maxLeft = Math.max(8, window.innerWidth - width - 8);
      setMenuPosition({
        top: rect.bottom + 4,
        left: Math.min(Math.max(rect.left, 8), maxLeft),
        width,
        maxHeight: Math.max(120, window.innerHeight - rect.bottom - 16)
      });
    };
    updatePosition();
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        event.target instanceof Node &&
        !triggerRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
          isOpen || value !== 'ALL'
            ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300'
            : isDarkMode
              ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
        }`}
      >
        {icon}
        <span>{selectedOption?.label || label}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && menuPosition && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false);
              triggerRef.current?.focus();
            }
          }}
          style={{
            position: 'fixed',
            top: menuPosition.top,
            left: menuPosition.left,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight
          }}
          className={`z-[10000] overflow-y-auto rounded-xl border p-1 shadow-2xl ${
            isDarkMode ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          {options.map((option) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : isDarkMode
                      ? 'hover:bg-slate-800'
                      : 'hover:bg-slate-100'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
}

export interface AdminFacilityForm {
  id?: number;
  ten_co_so: string;
  dia_chi: string;
  quan_huyen: string;
  tinh_thanh: string;
  so_dien_thoai: string;
  hinh_anh: string;
  gio_mo_cua: string;
  gio_dong_cua: string;
  tien_ich: string;
  mo_ta: string;
  loai_san_chinh: string;
  ma_chu_san: string;
  da_lien_ket: boolean;
  trang_thai: boolean;
  vi_do: string;
  kinh_do: string;
}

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
  ma_co_so?: number | null;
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
  kenh_thu?: string;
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

export const API_BASE = (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && (!process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_URL.includes('localhost')))
  ? 'https://qlsbbackend.vercel.app/api'
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api');

export const getAuthHeaders = () => {
  const token = typeof window !== 'undefined'
    ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
    : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const formatVNDate = (dateStr?: string) => {
  if (!dateStr) return '';
  const raw = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = raw.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return raw;
};

export const formatTimeSlot = (timeVal?: any) => {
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


export interface SidebarItem {
  id: TabType;
  label: string;
  icon: any;
  badge?: string;
  tableHint?: string;
}

export interface SidebarGroup {
  groupTitle: string;
  groupIcon: any;
  items: SidebarItem[];
}

// Cấu trúc cây Menu Sidebar dành cho ADMIN SÀN (/Dashboard)
export const ADMIN_SIDEBAR_GROUPS: SidebarGroup[] = [
  {
    groupTitle: 'TỔNG QUAN',
    groupIcon: BarChart3,
    items: [
      { id: 'OVERVIEW', label: 'Dashboard Tổng Quan Sàn', icon: LayoutDashboard, badge: 'KPI' }
    ]
  },
  {
    groupTitle: 'VẬN HÀNH & ĐỐI TÁC',
    groupIcon: Building2,
    items: [
      { id: 'YEU_CAU_DAT_HO', label: 'Yêu Cầu Đặt Hộ', icon: Send },
      { id: 'QUAN_LY_CO_SO', label: 'Quản Lý Cơ Sở & Bản Đồ', icon: MapPin, tableHint: 'Co_So' },
      { id: 'DOI_SOAT_RUT_TIEN', label: 'Chi Trả & Đối Soát Chủ Sân', icon: DollarSign, badge: 'Mới' },
      { id: 'GOI_DICH_VU', label: 'QL Chủ Sân & Gói', icon: Crown, tableHint: 'Goi_Dich_Vu' }
    ]
  },
  {
    groupTitle: 'CẤU HÌNH NGHIỆP VỤ SÂN',
    groupIcon: Layers,
    items: [
      { id: 'LOAI_SAN_GIA', label: 'Quản Lý Loại Sân', icon: Layers, tableHint: 'Loai_San' },
      { id: 'KHUNG_GIO', label: 'Bảng Khung Giờ Hệ Thống', icon: Clock, tableHint: 'Khung_Gio' }
    ]
  },
  {
    groupTitle: 'NỘI DUNG & TRUYỀN THÔNG',
    groupIcon: FileText,
    items: [
      { id: 'TIN_TUC', label: 'Tin Tức & Bài Viết', icon: FileText, tableHint: 'Tin_Tuc' },
      { id: 'LOAI_TIN_TUC', label: 'Loại Tin Tức', icon: FolderTree, tableHint: 'Loai_Tin_Tuc' },
      { id: 'BANNER', label: 'Quản Lý Banner', icon: ImageIcon, tableHint: 'Banner' },
      { id: 'ABOUT_US', label: 'Quản Lý About Us', icon: Sparkles, tableHint: 'About_Us' },
      { id: 'LIEN_HE', label: 'Quản Lý Liên Hệ', icon: Mail, tableHint: 'Lien_He' },
      { id: 'CAU_HOI', label: 'Quản Lý Câu Hỏi', icon: HelpCircle, tableHint: 'Cau_Hoi_Thuong_Gap' }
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
export const CHU_SAN_SIDEBAR_GROUPS: SidebarGroup[] = [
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
    groupTitle: 'QUẢN LÝ SÂN',
    groupIcon: Trophy,
    items: [
      { id: 'SAN_BONG', label: 'Danh Sách Sân', icon: Layers, tableHint: 'San' },
      { id: 'QUAN_LY_KHUNG_GIO', label: 'Quản Lý Khung Giờ', icon: Clock, tableHint: 'Khoa_Khung_Gio' }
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
      { id: 'LICH_CO_DINH', label: 'Thuê Sân Cố Định', icon: CalendarClock, tableHint: 'Lich_Co_Dinh' },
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

