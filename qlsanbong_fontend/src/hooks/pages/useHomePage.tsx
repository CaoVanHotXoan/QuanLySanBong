"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useRealtimeCms } from '@/hooks/useRealtimeAndLazy';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Search,
  User,
  LogOut,
  History,
  Coffee,
  Shirt,
  Award,
  Zap,
  ChevronRight,
  Info,
  X,
  DollarSign,
  Activity,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Globe,
  ArrowLeft,
  ArrowRight,
  QrCode,
  RefreshCw,
  Flame,
  Check,
  Lock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Building2,
  Sparkles,
  LandPlot,
  Play,
  Pause,
  ImageIcon,
  Menu,
  Smartphone,
  Table,
  Sunrise,
  Sunset,
  LayoutGrid,
  ShoppingCart,
  Trash2,
  Plus,
  Layers,
  Ticket,
  Tag,
  Percent,
  Gift,
  FileText
} from 'lucide-react';
import Login, { AuthUser } from '../../pages/Login/login';
import Profile from '../../pages/profile';
import FacilityDetailModal from '../../components/FacilityDetailModal';
import SoccerLoader from '../../components/SoccerLoader';
import DateNavigationBar from '../../components/DateNavigationBar';
import Footer from '../../components/Footer';
import { useBookingSync } from '../useBookingSync';
import { contentService, BannerItem } from '@/services/contentService';

/**
 * Interface Dữ liệu trả về từ Cổng thanh toán PayOS (MB Bank VietQR)
 */
export interface PayOSData {
  orderCode: number;
  ma_don_dat?: number | null;
  amount: number;
  description: string;
  accountNumber: string;
  accountName: string;
  bin: string;
  bankName: string;
  checkoutUrl: string;
  qrCode: string;
  paymentLinkId?: string;
  status: string;
  kenh_thu?: string;
}


// =====================================================================
// 1. ĐỊNH NGHĨA INTERFACES & KIỂU DỮ LIỆU (MAPPING TỪ CSDL SQL SERVER)
// =====================================================================

/**
 * Interface Loại Sân - Tương ứng bảng Loai_San trong CSDL SQL Server
 */
export interface LoaiSan {
  id: number;
  ten_loai: string;
  mo_ta: string | null;
  icon?: string | null;
  trang_thai?: boolean;
}

/**
 * Interface Sân Bóng - Tương ứng bảng San_Bong & thủ tục sp_LayDanhSachSan
 */
export interface SanBong {
  id: number;
  ma_co_so?: number | null;
  ma_loai_san: number;
  ten_san: string;
  ten_loai: string;
  don_gia_phut: number;
  hinh_anh?: string;
  mo_ta?: string;
  trang_thai: 'SAN_SANG' | 'BAO_TRI';
  tien_ich?: string | null;
}

/**
 * Trạng thái slot giờ đá (Mapping từ Don_Dat_San và sp_LayLichSan trong SQL Server):
 * - TRONG: Sân còn trống trong CSDL, khách có thể click đặt sân ngay
 * - CHO_XAC_NHAN: Đang có khách giữ chỗ cọc trong CSDL
 * - DA_CHOT: Đã chốt đơn trong CSDL (Màu đỏ)
 */
export type TrangThaiSlot = 'TRONG' | 'CHO_XAC_NHAN' | 'DA_CHOT';

export interface SlotLichSan {
  ma_san: number;
  gio_bat_dau: string; // VD: '06:00'
  gio_ket_thuc: string; // VD: '06:30'
  trang_thai: TrangThaiSlot;
  ma_don_dat?: number;
  ten_khach_hang?: string;
  gio_bat_dau_don?: string;
  gio_ket_thuc_don?: string;
  gia_ap_dung: number;
}

/**
 * Interface Dịch Vụ Đi Kèm - Tương ứng bảng Dich_Vu trong CSDL SQL Server
 */
export interface DichVu {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
  hinh_anh?: string | null;
}

/**
 * Interface Mã Khuyến Mãi / Voucher Ưu Đãi (Khuyen_Mai trong CSDL SQL Server)
 */
export interface Voucher {
  id: number;
  ma_code: string;
  tieu_de: string;
  mo_ta: string | null;
  loai_giam: 'PHAN_TRAM' | 'SO_TIEN';
  gia_tri_giam: number;
  giam_toi_da: number | null;
  don_toi_thieu: number;
  chi_danh_cho_khach_moi: boolean;
  gio_bat_dau: string | null;
  gio_ket_thuc: string | null;
  thu_trong_tuan: string | null;
  so_luong: number;
  so_luong_da_dung: number;
  hop_le_khach_hang?: number | boolean;
  da_tung_dat_san?: number;
}

// Cấu hình URL Backend API Express kết nối trực tiếp CSDL SQL Server
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
// Cấu hình URL Socket.io Real-time (Tự động suy ra từ API_BASE_URL nếu không cấu hình riêng)
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://localhost:5000');

// Interface Khung giờ đá mapping từ bảng Khung_Gio trong CSDL SQL Server
export interface KhungGioItem {
  start: string; // VD: '06:00'
  end: string;   // VD: '06:30'
  label: string; // VD: '6h'
}

// Danh sách các khung giờ đá chuẩn theo giờ từ 06:00 đến 20:00 (6h, 7h, 8h .. 19h, mỗi ca 60 phút)
export const DEFAULT_TIME_SLOTS: KhungGioItem[] = [];
for (let h = 6; h <= 19; h++) {
  const start0 = `${String(h).padStart(2, '0')}:00`;
  const end0 = `${String(h + 1).padStart(2, '0')}:00`;
  DEFAULT_TIME_SLOTS.push({
    start: start0,
    end: end0,
    label: `${h}h`,
  });
}

export const TIME_SLOTS = DEFAULT_TIME_SLOTS;

// Helper cộng số phút vào giờ dạng "HH:mm"
export function addMinutesToTime(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const newH = Math.floor(total / 60);
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
}

// Helper kiểm tra 2 khoảng thời gian có giao nhau không
export function isTimeOverlapping(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

// Helper định dạng ngày YYYY-MM-DD sang DD/MM/YYYY (Ngày/Tháng/Năm)
export function formatDateDMY(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// Helper định dạng ngày YYYY-MM-DD sang dạng đầy đủ chữ "Ngày DD tháng MM năm YYYY"
export function formatDateVietnamese(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `Ngày ${parts[2]} tháng ${parts[1]} năm ${parts[0]}`;
  }
  return dateStr;
}

// Icon quả bóng Pickleball đục lỗ (Perforated Wiffle Ball) - Biểu tượng độc nhất vô nhị của môn Pickleball
export function PickleballIcon({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        {/* Màu vàng chanh neon 3D đặc trưng của bóng thi đấu Pickleball chuẩn quốc tế */}
        <radialGradient id="pickleballBallGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="40%" stopColor="#EAB308" />
          <stop offset="75%" stopColor="#CA8A04" />
          <stop offset="100%" stopColor="#854D0E" />
        </radialGradient>
      </defs>

      {/* Thân quả bóng tròn chuẩn */}
      <circle cx="18" cy="18" r="15" fill="url(#pickleballBallGrad)" stroke="#A16207" strokeWidth="1.2" />

      {/* Các lỗ đục đặc trưng của bóng Pickleball với độ sâu 3D */}
      {/* Lỗ trung tâm */}
      <circle cx="18" cy="18" r="2.2" fill="#451A03" stroke="#78350F" strokeWidth="0.8" />
      <circle cx="17.6" cy="17.6" r="1.3" fill="#260F02" />

      {/* Vòng lỗ bên trong */}
      <circle cx="18" cy="9.8" r="2" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />
      <circle cx="24.8" cy="13.2" r="1.9" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />
      <circle cx="24.8" cy="22.8" r="1.9" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />
      <circle cx="18" cy="26.2" r="2" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />
      <circle cx="11.2" cy="22.8" r="1.9" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />
      <circle cx="11.2" cy="13.2" r="1.9" fill="#451A03" stroke="#78350F" strokeWidth="0.7" />

      {/* Vòng lỗ viền xung quanh (co lại theo phối cảnh hình cầu) */}
      <ellipse cx="18" cy="4.8" rx="1.6" ry="0.9" fill="#451A03" />
      <ellipse cx="29" cy="9.2" rx="1.2" ry="1.6" fill="#451A03" />
      <ellipse cx="31.2" cy="18" rx="0.9" ry="1.7" fill="#451A03" />
      <ellipse cx="29" cy="26.8" rx="1.2" ry="1.6" fill="#451A03" />
      <ellipse cx="18" cy="31.2" rx="1.6" ry="0.9" fill="#451A03" />
      <ellipse cx="7" cy="26.8" rx="1.2" ry="1.6" fill="#451A03" />
      <ellipse cx="4.8" cy="18" rx="0.9" ry="1.7" fill="#451A03" />
      <ellipse cx="7" cy="9.2" rx="1.2" ry="1.6" fill="#451A03" />

      {/* Ánh sáng phản chiếu bóng nhựa (Gloss Highlight) */}
      <ellipse cx="13" cy="9.5" rx="3.5" ry="1.8" transform="rotate(-30 13 9.5)" fill="#FFFFFF" fillOpacity="0.45" />
    </svg>
  );
}

// Cấu hình thông tin hiển thị môn thể thao (Icon, mô tả đặc điểm)
export interface SportTheme {
  icon: React.ReactNode;
  subtitle: string;
  badge?: string;
  gradient: string;
  iconBg: string;
  accentColor: string;
}

// Hàm resolve icon môn thể thao an toàn tuyệt đối (hỗ trợ slug, emoji chuẩn và tự động nhận diện theo tên)
export const resolveSportIcon = (name: string, customIcon?: string | null): React.ReactNode => {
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

  // Nếu customIcon là emoji hợp lệ (không phải chuỗi lỗi mã hóa / mojibake '?' hoặc 'đŸ' hoặc 'â')
  if (raw && !raw.includes('?') && !raw.includes('đŸ') && !raw.includes('â')) {
    return raw;
  }

  // Tự động nhận diện chuẩn theo tên môn thể thao
  const n = (name || '')
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (n.includes('pickleball')) return '🏓';
  if (n.includes('bong da') || n.includes('san 5') || n.includes('san 7') || n.includes('san 11') || n.includes('mini') || n.includes('futsal')) return '⚽';
  if (n.includes('cau long') || n.includes('badminton')) return '🏸';
  if (n.includes('quan vot') || n.includes('tennis')) return '🎾';
  if (n.includes('bong ro') || n.includes('basketball')) return '🏀';
  if (n.includes('bong chuyen') || n.includes('volleyball')) return '🏐';
  if (n.includes('bong ban') || n.includes('table tennis') || n.includes('ping pong')) return '🏓';

  return '🏟️';
};

export const getSportTheme = (name: string, moTa?: string | null, customIcon?: string | null): SportTheme => {
  const n = (name || '')
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  
  const icon = resolveSportIcon(name, customIcon);

  if (n.includes('bong da') || n.includes('san 5') || n.includes('san 7') || n.includes('san 11') || n.includes('mini') || n.includes('futsal')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-blue-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-blue-500/15 border-blue-500/30 text-blue-400',
      accentColor: 'text-blue-400',
    };
  }
  if (n.includes('cau long') || n.includes('badminton')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-indigo-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400',
      accentColor: 'text-indigo-400',
    };
  }
  if (n.includes('pickleball')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-emerald-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
      accentColor: 'text-emerald-400',
    };
  }
  if (n.includes('quan vot') || n.includes('tennis')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-amber-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
      accentColor: 'text-amber-400',
    };
  }
  if (n.includes('bong ro') || n.includes('basketball')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-orange-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-orange-500/15 border-orange-500/30 text-orange-400',
      accentColor: 'text-orange-400',
    };
  }
  if (n.includes('bong chuyen') || n.includes('volleyball')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-purple-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-purple-500/15 border-purple-500/30 text-purple-400',
      accentColor: 'text-purple-400',
    };
  }
  if (n.includes('bong ban') || n.includes('table tennis') || n.includes('ping pong')) {
    return {
      icon,
      subtitle: moTa || '',
      gradient: 'from-rose-950/40 via-slate-900/60 to-slate-900/90',
      iconBg: 'bg-rose-500/15 border-rose-500/30 text-rose-400',
      accentColor: 'text-rose-400',
    };
  }
  return {
    icon,
    subtitle: moTa || '',
    gradient: 'from-slate-950/40 via-slate-900/60 to-slate-900/90',
    iconBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400',
    accentColor: 'text-emerald-400',
  };
};

// Helper kiểm tra sân hoặc loại sân có phải là "Dự bị" hay không để ẩn trên trang chủ Khách hàng
export function isDuBiPitch(item?: { ten_loai?: string; ten_san?: string; mo_ta?: string | null } | null): boolean {
  if (!item) return false;
  const str = `${item.ten_loai || ''} ${item.ten_san || ''} ${item.mo_ta || ''}`
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return str.includes('du bi') || str.includes('du phong');
}

// Logo hình con chim (Đại học Lạc Hồng) đồng bộ toàn bộ trang web
export function SoccerBallIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <img
      src="/logo-bird-transparent.png"
      alt="Logo"
      className={`${className} object-contain`}
    />
  );
}

// =====================================================================
// 2. COMPONENT TRANG CHỦ CHÍNH (HOMEPAGE COMPONENT)
// =====================================================================

export function useHomePage() {
  const router = useRouter();

  // Hook đồng bộ Real-time với Management System (qua localStorage SYSTEM_ORDERS)
  const { orders: syncOrders } = useBookingSync();

  // -------------------------------------------------------------
  // A. CÁC STATE QUẢN LÝ DỮ LIỆU THỰC TỪ SQL SERVER
  // -------------------------------------------------------------

  // Ref kết nối Socket.io Real-time
  const socketRef = useRef<Socket | null>(null);
  const userDropdownRef = useRef<HTMLDivElement>(null);
  const courtFilterDropdownRef = useRef<HTMLDivElement>(null);
  const [isCourtFilterOpen, setIsCourtFilterOpen] = useState<boolean>(false);

  // Danh sách các ID slot đang bị khóa trên hệ thống Real-time (toàn bộ các khách hàng đang chọn)
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);

  // Danh sách các SlotId do CHÍNH khách hàng hiện tại đang giữ chỗ khi chọn mốc thời gian trong Modal
  const [myLockedSlotIds, setMyLockedSlotIds] = useState<string[]>([]);
  const myLockedSlotId = myLockedSlotIds[0] || null;

  // Trạng thái thu gọn thanh giỏ hàng nổi để xem trọn vẹn màn hình lịch sân không bị che (mặc định thu gọn)
  const [isCartBarCollapsed, setIsCartBarCollapsed] = useState(true);

  // Chuyển đổi Giao diện Sáng / Tối (Đồng bộ thời gian thực toàn hệ thống)
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);

  // Danh sách dữ liệu nạp trực tiếp từ SQL Server
  const [loaiSanList, setLoaiSanList] = useState<LoaiSan[]>([]);
  const [sanBongList, setSanBongList] = useState<SanBong[]>([]);
  const [dichVuList, setDichVuList] = useState<DichVu[]>([]);

  // Danh sách đơn đặt sân thô nạp từ SQL Server
  const [rawBookings, setRawBookings] = useState<any[]>([]);

  // Lưới ma trận slot lịch sân (Được tổng hợp từ San_Bong + sp_LayLichSan SQL Server)
  const [gridSlots, setGridSlots] = useState<Record<string, SlotLichSan>>({});

  // Trạng thái tải dữ liệu từ SQL Server
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

  // State Banner Slider (Nếu là hình ảnh thì 9s chuyển, video thì hết video chuyển)
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [currentBannerIndex, setCurrentBannerIndex] = useState<number>(0);
  const [isBannerMuted, setIsBannerMuted] = useState<boolean>(true);
  const [bannerProgress, setBannerProgress] = useState<number>(0);
  const bannerVideoRef = useRef<HTMLVideoElement | null>(null);

  // State xác thực người dùng đã đăng nhập (Lưu từ SQL Server)
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userDropdownOpen, setUserDropdownOpen] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [loginInitialRegister, setLoginInitialRegister] = useState<boolean>(false);

  const [selectedFacilityDetailId, setSelectedFacilityDetailId] = useState<number | null>(null);
  const [isFacilityDetailModalOpen, setIsFacilityDetailModalOpen] = useState<boolean>(false);

  // State tìm kiếm nhanh tên sân tại Navbar
  const [searchCourtName, setSearchCourtName] = useState<string>('');

  // Kiểm tra quyền Admin cho người dùng hiện tại (Chuẩn hóa dựa trên vai trò CSDL)
  const isUserAdmin = Boolean(
    currentUser && (
      (currentUser.vai_tro || '').trim().toUpperCase() === 'ADMIN' ||
      (currentUser.vai_tro || '').trim().toUpperCase() === 'QUAN_TRI_VIEN' ||
      (currentUser as any).MaVaiTro === 1
    )
  );

  // Kiểm tra quyền Chủ sân
  const isUserChuSan = Boolean(
    currentUser && (
      (currentUser.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_') === 'CHU_SAN' ||
      (currentUser.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_') === 'CHUSAN' ||
      (currentUser as any).MaVaiTro === 4
    )
  );

  const isUserChuSanOrAdmin = Boolean(isUserAdmin || isUserChuSan);

  // Kiểm tra quyền Chủ sân, Nhân viên & Admin cho Management System (POS)
  const isUserStaffOrAdmin = Boolean(
    currentUser && (
      isUserAdmin ||
      isUserChuSan ||
      (currentUser.vai_tro || '').trim().toUpperCase() === 'NHAN_VIEN' ||
      (currentUser.vai_tro || '').trim().toUpperCase() === 'NHANVIEN' ||
      (currentUser.vai_tro || '').trim().toUpperCase() === 'STAFF' ||
      (currentUser as any).MaVaiTro === 2
    )
  );
  const isPosLockedByPkg = Boolean(
    !isUserAdmin &&
    isUserStaffOrAdmin &&
    Number((currentUser as any)?.so_co_so_so_huu || 0) > 0 &&
    Number((currentUser as any)?.co_man_hinh_quay_pos ?? 0) === 0
  );

  // State quản lý Mobile Hamburger Menu Drawer
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [aboutSocial, setAboutSocial] = useState<{ link_zalo?: string; link_facebook?: string; hotline?: string }>({});
  const [isZaloModalOpen, setIsZaloModalOpen] = useState<boolean>(false);
  const [copiedZaloPhone, setCopiedZaloPhone] = useState<boolean>(false);

  const loadAboutSocial = useCallback(() => {
    contentService.getAboutUs()
      .then((res) => {
        if (res?.success && res.data) {
          setAboutSocial({
            link_zalo: res.data.link_zalo || '',
            link_facebook: res.data.link_facebook || '',
            hotline: res.data.hotline || '0816344504',
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAboutSocial();
  }, [loadAboutSocial]);

  useRealtimeCms(['about'], loadAboutSocial, true);

  // State Bộ lọc Đặt sân nhanh (Loại sân, Sân cụ thể, Cơ sở từ Bản đồ & Ngày đá)
  const [selectedCoSoFilter, setSelectedCoSoFilter] = useState<{ id: number; ten_co_so: string; dia_chi?: string } | null>(null);
  const [filterLoaiSan, setFilterLoaiSan] = useState<string>('ALL');
  const [filterSanId, setFilterSanId] = useState<string>('ALL');
  const [filterNgayDa, setFilterNgayDa] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [filterKhungGio, setFilterKhungGio] = useState<string>('ALL');

  // Loại sân được chọn để xem danh sách sân & đặt khung giờ (null: hiển thị tất cả thẻ loại sân giống layout mẫu)
  const [selectedCategory, setSelectedCategory] = useState<LoaiSan | null>(null);

  // Bộ lọc buổi trong ngày: 'ALL' (Cả ngày) | 'MORNING' (Sáng) | 'AFTERNOON' (Chiều) | 'EVENING' (Tối)
  const [filterBuoi, setFilterBuoi] = useState<'ALL' | 'MORNING' | 'AFTERNOON' | 'EVENING'>('ALL');

  // Chế độ hiển thị khung giờ đặt sân: 'CALENDAR' (Google Calendar view) | 'GRID' (Lưới nút)
  const [bookingViewMode, setBookingViewMode] = useState<'CALENDAR' | 'GRID'>('CALENDAR');

  // Chế độ hiển thị con trong Google Calendar: 'ONE_SCREEN' (Trọn 1 màn hình) | 'TIMELINE' (Dòng thời gian dọc)
  const [calendarSubMode, setCalendarSubMode] = useState<'ONE_SCREEN' | 'TIMELINE'>('TIMELINE');

  // Sân được chọn trong chế độ Google Calendar (mặc định 'FIRST' = sân đầu tiên để vừa trọn 1 màn hình)
  const [calendarSelectedCourtId, setCalendarSelectedCourtId] = useState<number | 'ALL' | 'FIRST'>('FIRST');

  // Bật/tắt hiển thị khung giờ đêm (00:00 - 06:00)
  const [showNightSlots, setShowNightSlots] = useState<boolean>(false);

  // Bộ lọc chỉ hiện ca trống & tìm ca trống sớm nhất (Lựa chọn 3 / B)
  const [onlyShowEmptySlots, setOnlyShowEmptySlots] = useState<boolean>(false);
  const [isSearchingNextSlot, setIsSearchingNextSlot] = useState<boolean>(false);

  // Ref container cuộn của Google Calendar
  const calendarScrollRef = useRef<HTMLDivElement>(null);

  // Phút hiện tại trong ngày để tính vị trí vạch đỏ Google Calendar
  const [currentTimeMinutes, setCurrentTimeMinutes] = useState<number>(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTimeMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const handleSelectCategory = (loai: LoaiSan) => {
    setSelectedCategory(loai);
    setFilterLoaiSan(String(loai.id));
    setFilterSanId('ALL');
    setCalendarSelectedCourtId('FIRST');
    setIsCourtFilterOpen(false);
  };

  const handleCloseCategoryModal = () => {
    setSelectedCategory(null);
    setFilterLoaiSan('ALL');
    setFilterSanId('ALL');
    setCalendarSelectedCourtId('FIRST');
    setIsCourtFilterOpen(false);
  };

  // Danh sách Khung giờ tải động từ CSDL SQL Server (Mặc định 6h - 19h)
  const [timeSlotsList, setTimeSlotsList] = useState<KhungGioItem[]>(DEFAULT_TIME_SLOTS);

  // =====================================================================
  // STATE CHO CHỨC NĂNG ĐẶT NHIỀU SÂN CÙNG LÚC (MULTI-COURT BOOKING)
  // =====================================================================
  interface CartCourtItem {
    id: string; // `${san.id}_${slot.start}_${filterNgayDa}`
    san: SanBong;
    slot: KhungGioItem;
    ngay_da: string;
    durationMin: number;
    gioKetThuc: string;
    giaTien: number;
    holdSlotKeys: string[];
  }

  const [isMultiBookingMode, setIsMultiBookingMode] = useState<boolean>(false);
  const [cartCourts, setCartCourts] = useState<CartCourtItem[]>([]);
  const [isMultiBookingModalOpen, setIsMultiBookingModalOpen] = useState<boolean>(false);
  const [multiBookingStep, setMultiBookingStep] = useState<'CART' | 'SERVICES' | 'CONFIRM' | 'QR'>('CART');
  const [multiPayOSData, setMultiPayOSData] = useState<any>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(600); // 10 phút giữ sân (600 giây)

  // State Quản lý Modal Đặt Sân
  const [selectedSlot, setSelectedSlot] = useState<{
    san: SanBong;
    slot: { start: string; end: string; label: string };
    durationMin: number; // 60 | 90 | 120
    gioKetThuc: string; // VD: '08:30'
    giaTien: number;
    holdSlotKeys?: string[];
  } | null>(null);

  // Modal Step: 'DURATION' (chọn giờ kết thúc) -> 'INFO' (thông tin & dịch vụ) -> 'QR' (thanh toán VietQR)
  const [bookingStep, setBookingStep] = useState<'DURATION' | 'INFO' | 'QR'>('DURATION');

  // Form thông tin khách đặt sân trong Modal
  const [bookingForm, setBookingForm] = useState({
    ho_ten: '',
    so_dien_thoai: '',
    ghi_chu: '',
    loai_thanh_toan: 'DAT_COC', // 'DAT_COC' (30%) | 'TRA_HET' (100%)
    dich_vu_chon: {} as Record<number, number>, // ma_dich_vu -> so_luong
  });

  // State thông báo Toast & Trạng thái gửi đơn
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string; shortMessage?: string } | null>(null);

  // State Quản lý Mã Giảm Giá & Voucher Ưu Đãi (Shopee / Grab style)
  const [voucherList, setVoucherList] = useState<Voucher[]>([]);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState<boolean>(false);
  const [voucherInput, setVoucherInput] = useState<string>('');
  const [appliedVoucher, setAppliedVoucher] = useState<Voucher | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [isValidatingVoucher, setIsValidatingVoucher] = useState<boolean>(false);

  // State Cổng thanh toán PayOS VietQR MB Bank
  const [payOSData, setPayOSData] = useState<PayOSData | null>(null);
  const [isCreatingPayOS, setIsCreatingPayOS] = useState<boolean>(false);
  const [isPaymentSuccess, setIsPaymentSuccess] = useState<boolean>(false);
  const [successCountdown, setSuccessCountdown] = useState<number>(15);
  const successTimerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isCheckingPayOS, setIsCheckingPayOS] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [qrModalAlert, setQrModalAlert] = useState<{ type: 'error' | 'warning' | 'info'; title: string; message: string } | null>(null);


  // Hàm hiển thị Toast thông báo trạng thái
  const triggerToast = (toast: { type: 'success' | 'error' | 'info'; message: string; shortMessage?: string }) => {
    setToastMessage(toast);
  };

  // Tự động đóng Toast sau 4 giây
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Tự động đóng thông báo trong Modal VietQR sau 6 giây
  useEffect(() => {
    if (qrModalAlert) {
      const timer = setTimeout(() => {
        setQrModalAlert(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [qrModalAlert]);

  // Đếm ngược 10 phút giữ sân (600 giây) khi có sân trong giỏ hàng
  useEffect(() => {
    if (cartCourts.length === 0) {
      setHoldSecondsLeft(600);
      return;
    }

    const timer = setInterval(() => {
      setHoldSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          // Hết 10 phút giữ sân: Tự động giải phóng các ô giữ chỗ và làm mới giỏ
          socketRef.current?.emit('unlock_all');
          setMyLockedSlotIds([]);
          setCartCourts([]);
          setIsMultiBookingModalOpen(false);
          setMultiBookingStep('CART');
          setBookingForm((p) => ({ ...p, dich_vu_chon: {}, ghi_chu: '' }));
          setAppliedVoucher(null);
          setVoucherInput('');
          setVoucherError(null);
          triggerToast({
            type: 'info',
            message: '⏱️ Thời gian giữ sân 10 phút đã hết! Các sân đã được giải phóng để khách hàng khác có thể đặt.',
          });
          return 600;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cartCourts.length]);

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Khôi phục và đồng bộ thông tin người dùng từ localStorage khi tải trang hoặc khi có cập nhật
  const syncCurrentUser = async () => {
    try {
      const savedAuthUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
      const token = typeof window !== 'undefined'
        ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '')
        : '';
      if (savedAuthUser) {
        const parsed: any = JSON.parse(savedAuthUser);
        const normalized: AuthUser = {
          ...parsed,
          ho_ten: parsed.ho_ten || parsed.hoTen || '',
          email: parsed.email || '',
          so_dien_thoai: parsed.so_dien_thoai || parsed.soDienThoai || '',
          dia_chi: parsed.dia_chi || parsed.diaChi || '',
          anh_dai_dien: parsed.anh_dai_dien || parsed.avatarUrl || ''
        };
        setCurrentUser(normalized);

        // Luôn đồng bộ vai trò & thông tin mới nhất từ server (cập nhật ngay quyền CHU_SAN sau khi Admin duyệt)
        if (token) {
          try {
            const res = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const data = await res.json();
            if (!localStorage.getItem('auth_user')) return;
            if (data.success && data.data) {
              const updated = {
                ...normalized,
                ...data.data,
                anh_dai_dien: data.data.anh_dai_dien || normalized.anh_dai_dien,
                ho_ten: data.data.ho_ten || normalized.ho_ten,
                vai_tro: data.data.vai_tro || data.data.TenVaiTro || normalized.vai_tro,
                MaVaiTro: data.data.MaVaiTro ?? (normalized as any).MaVaiTro
              };
              const nextStr = JSON.stringify(updated);
              if (nextStr !== savedAuthUser) {
                localStorage.setItem('auth_user', nextStr);
                try {
                  localStorage.setItem('soccer_current_user', nextStr);
                } catch (_e) {}
              }
              setCurrentUser(updated);
            }
          } catch (e) {}
        }
      } else {
        setCurrentUser(null);
      }
    } catch (e) {
      console.error('Lỗi khi đọc auth_user:', e);
    }
  };

  useEffect(() => {
    syncCurrentUser();

    const authKeys = new Set(['auth_user', 'auth_token', 'token', 'soccer_current_user']);
    const handleUserUpdated = (e?: Event) => {
      if (e && e.type === 'storage') {
        const key = (e as StorageEvent).key;
        if (key !== null && !authKeys.has(key)) return;
      }
      syncCurrentUser();
    };
    const handleFocus = () => {
      syncCurrentUser();
    };

    window.addEventListener('app:user-updated', handleUserUpdated);
    window.addEventListener('storage', handleUserUpdated);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('app:user-updated', handleUserUpdated);
      window.removeEventListener('storage', handleUserUpdated);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  // Mở modal đăng nhập nếu được chuyển hướng từ trang yêu cầu quyền Admin hoặc trang khác
  useEffect(() => {
    if (!router.isReady) return;
    if (router.query.login === 'true' || router.query.requireAdmin === 'true') {
      setIsLoginModalOpen(true);
      if (router.query.requireAdmin === 'true') {
        triggerToast({
          type: 'error',
          message: '🛡️ Vui lòng đăng nhập với tài khoản Quản trị viên (ADMIN) để truy cập Dashboard!'
        });
      }
    }
    if (router.query.co_so_id) {
      const csId = Number(router.query.co_so_id);
      if (csId > 0) {
        fetch(`${API_BASE_URL}/co-so/${csId}`)
          .then((r) => r.json())
          .then((res) => {
            const cs = res.data?.co_so || (res.data?.id ? res.data : null);
            if (res?.success && cs) {
              setSelectedCoSoFilter({
                id: Number(cs.id),
                ten_co_so: cs.ten_co_so,
                dia_chi: cs.dia_chi
              });
            } else {
              setSelectedCoSoFilter({ id: csId, ten_co_so: `Cơ sở #${csId}` });
            }
          })
          .catch(() => setSelectedCoSoFilter({ id: csId, ten_co_so: `Cơ sở #${csId}` }));
        setTimeout(() => {
          document.getElementById('ma-tran-lich-san')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 350);
      }
    }
  }, [router.isReady, router.query]);

  // Lắng nghe sự kiện click ra ngoài để tự động thu gọn Dropdown menu tài khoản
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };

    if (userDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userDropdownOpen]);

  // Lắng nghe sự kiện click ra ngoài để tự động đóng Dropdown menu lọc sân
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (courtFilterDropdownRef.current && !courtFilterDropdownRef.current.contains(event.target as Node)) {
        setIsCourtFilterOpen(false);
      }
    };

    if (isCourtFilterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCourtFilterOpen]);

  // Cập nhật form khách hàng khi currentUser thay đổi
  useEffect(() => {
    if (currentUser) {
      setBookingForm((prev) => ({
        ...prev,
        ho_ten: currentUser.ho_ten || '',
        so_dien_thoai: currentUser.so_dien_thoai || '',
      }));
    }
  }, [currentUser]);

  // Lắng nghe sự kiện đăng xuất từ các thành phần khác hoặc tab khác để giải phóng giỏ sân
  useEffect(() => {
    const clearCartOnLogout = () => {
      try {
        socketRef.current?.emit('unlock_all');
      } catch (e) {
        console.warn('Lỗi khi unlock socket:', e);
      }
      setCartCourts([]);
      setMyLockedSlotIds([]);
      setHoldSecondsLeft(600);
      setIsCartBarCollapsed(true);
      setIsMultiBookingModalOpen(false);
      setMultiBookingStep('CART');
      setMultiPayOSData(null);
      setSelectedSlot(null);
      setBookingStep('DURATION');
      setPayOSData(null);
      setIsPaymentSuccess(false);
      setBookingForm({
        ho_ten: '',
        so_dien_thoai: '',
        ghi_chu: '',
        loai_thanh_toan: 'DAT_COC',
        dich_vu_chon: {},
      });
      setCurrentUser(null);
    };

    const handleStorageChange = (e: StorageEvent) => {
      if ((e.key === 'auth_user' || e.key === 'soccer_current_user') && !e.newValue) {
        clearCartOnLogout();
      }
    };

    window.addEventListener('app:logout', clearCartOnLogout);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('app:logout', clearCartOnLogout);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // -------------------------------------------------------------
  // B. HÀM TẢI DỮ LIỆU THỰC TỪ CSDL SQL SERVER QUA BACKEND API
  // -------------------------------------------------------------

  // 1. Tải danh mục Loại sân (sp_LayDanhSachLoaiSan)
  const fetchLoaiSan = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/loai-san`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Lọc bỏ hoàn toàn loại sân Dự bị
        const validLoaiSan = data.data.filter((l: LoaiSan) => !isDuBiPitch(l));
        setLoaiSanList(validLoaiSan);
      }
    } catch (err: any) {
      if (err?.name === 'TypeError' || err?.message?.includes('fetch')) {
        console.warn('[Sport247 Offline Mode] Chưa thể kết nối máy chủ backend để tải loại sân.');
      } else {
        console.error('Lỗi fetch loại sân từ SQL Server:', err);
      }
    }
  };

  // 2. Tải danh sách Sân bóng (sp_LayDanhSachSan)
  const fetchSanBong = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/danh-sach-san`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Lọc bỏ hoàn toàn các sân thuộc loại Dự bị hoặc có tên/mô tả Dự bị
        const validSanBong = data.data.filter((s: SanBong) => !isDuBiPitch(s));
        setSanBongList(validSanBong);
      }
    } catch (err: any) {
      if (err?.name === 'TypeError' || err?.message?.includes('fetch')) {
        console.warn('[Sport247 Offline Mode] Chưa thể kết nối máy chủ backend để tải danh sách sân.');
      } else {
        console.error('Lỗi fetch danh sách sân từ SQL Server:', err);
      }
    }
  };

  // 3. Tải danh mục Khung giờ đá từ CSDL SQL Server (Bảng Khung_Gio)
  const fetchKhungGio = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/khung-gio`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const mapped: KhungGioItem[] = data.data.map((kg: any) => ({
          start: (kg.gio_bat_dau || '').substring(0, 5),
          end: (kg.gio_ket_thuc || '').substring(0, 5),
          label: kg.nhan_hien_thi || `${parseInt(kg.gio_bat_dau.split(':')[0])}h${kg.gio_bat_dau.includes(':30') ? '30' : ''}`,
        }));
        setTimeSlotsList(mapped);
      }
    } catch (err: any) {
      if (err?.name === 'TypeError' || err?.message?.includes('fetch')) {
        console.warn('[Sport247 Offline Mode] Chưa thể kết nối máy chủ backend để tải khung giờ.');
      } else {
        console.error('Lỗi fetch khung giờ từ SQL Server:', err);
      }
    }
  };

  // 4. Tải danh sách Dịch vụ đi kèm (sp_LayDanhSachDichVu)
  const fetchDichVu = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dich-vu`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setDichVuList(data.data);
      }
    } catch (err: any) {
      if (err?.name === 'TypeError' || err?.message?.includes('fetch')) {
        console.warn('[Sport247 Offline Mode] Chưa thể kết nối máy chủ backend để tải dịch vụ.');
      } else {
        console.error('Lỗi fetch dịch vụ từ SQL Server:', err);
      }
    }
  };

  // 5. Tải ma trận Lịch đặt sân theo ngày thực từ SQL Server (sp_LayLichSan)
  const fetchLichSan = useCallback(async (ngay: string, currentSanList: SanBong[]) => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${ngay}`);
      if (!res.ok) return;
      const data = await res.json();
      const bookings = data.success && Array.isArray(data.data) ? data.data : [];
      setRawBookings(bookings);

      // Tạo ma trận grid kết hợp danh sách sân thật và đơn đặt thật trong SQL Server
      const newGrid: Record<string, SlotLichSan> = {};
      const activeSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;

      currentSanList.forEach((san) => {
        activeSlots.forEach((slot) => {
          const key = `${san.id}_${slot.start}`;

          // Kiểm tra xem slot 30 phút này có nằm trong khoảng thời gian [gio_bat_dau, gio_ket_thuc) của đơn đặt nào không
          const matchedBooking = bookings.find((b: { ma_san: number; gio_bat_dau: string; gio_ket_thuc: string; trang_thai: string; ten_khach_hang?: string; id?: number; ma_don_dat?: number }) => {
            if (b.ma_san !== san.id) return false;
            const validStatus = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT'];
            if (!validStatus.includes(b.trang_thai)) return false;
            const bStart = (b.gio_bat_dau || '').substring(0, 5);
            const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
            return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
          });

          let trangThai: TrangThaiSlot = 'TRONG';
          let khachHang = '';
          let maDon: number | undefined = undefined;
          let bStartDon: string | undefined = undefined;
          let bEndDon: string | undefined = undefined;

          if (matchedBooking) {
            // Đơn đã có trên CSDL -> Chuyển thành ĐÃ CHỐT / ĐÃ ĐẶT (Màu đỏ)
            trangThai = 'DA_CHOT';
            khachHang = matchedBooking.ten_khach_hang || 'Đã có khách đặt';
            maDon = matchedBooking.id || matchedBooking.ma_don_dat;
            bStartDon = (matchedBooking.gio_bat_dau || '').substring(0, 5);
            bEndDon = (matchedBooking.gio_ket_thuc || '').substring(0, 5);
          }

          // Đơn giá 30 phút tham khảo
          const donGiaPhut = Number(san.don_gia_phut) || 5000;
          const giaApDung = 30 * donGiaPhut;

          newGrid[key] = {
            ma_san: san.id,
            gio_bat_dau: slot.start,
            gio_ket_thuc: slot.end,
            trang_thai: trangThai,
            ten_khach_hang: khachHang,
            ma_don_dat: maDon,
            gio_bat_dau_don: bStartDon,
            gio_ket_thuc_don: bEndDon,
            gia_ap_dung: giaApDung,
          };
        });
      });

      setGridSlots(newGrid);
    } catch (err: any) {
      if (err?.name === 'TypeError' || err?.message?.includes('fetch')) {
        console.warn('[Sport247 Offline Mode] Chưa thể kết nối máy chủ backend để tải lịch đặt sân.');
      } else {
        console.error('Lỗi khi tải lịch đặt sân từ SQL Server:', err);
      }
    }
  }, [timeSlotsList]);

  // 6. Tải danh sách Banner quảng cáo (sp_LayDanhSachBanner)
  const fetchBanners = useCallback(async () => {
    try {
      const res = await contentService.getBanners();
      if (res?.success && Array.isArray(res.data)) {
        setBanners(res.data);
      }
    } catch (err: any) {
      console.warn('[Sport247 Offline Mode] Chưa thể tải danh sách banner từ máy chủ backend:', err?.message || err);
    }
  }, []);

  useRealtimeCms(['banner'], fetchBanners, true);

  // 6. Tải danh sách mã khuyến mãi / voucher khả dụng (sp_LayDanhSachVoucherKhaDung)
  const fetchVouchers = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const url = currentUser?.id
        ? `${API_BASE_URL}/khuyen-mai?ma_nguoi_dung=${currentUser.id}`
        : `${API_BASE_URL}/khuyen-mai`;
      const res = await fetch(url, { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setVoucherList(data.data);
      }
    } catch (err: any) {
      console.warn('Lỗi khi tải danh sách voucher:', err.message);
    }
  };

  // Kiểm tra điều kiện áp dụng voucher cho đơn đặt hiện tại (UX Shopee/Grab)
  const getVoucherStatus = (v: Voucher) => {
    let currentTotal = 0;
    let matchDate = filterNgayDa || new Date().toISOString().split('T')[0];
    let startTime = '06:00';

    if (cartCourts.length > 0) {
      const cartSan = cartCourts.reduce((sum, item) => sum + item.giaTien, 0);
      const cartDv = Object.entries(bookingForm.dich_vu_chon).reduce((sum, [dvId, qty]) => {
        const dv = dichVuList.find((d) => d.id === Number(dvId));
        return sum + (dv ? dv.don_gia * qty : 0);
      }, 0);
      currentTotal = cartSan + cartDv;
      matchDate = cartCourts[0].ngay_da || matchDate;
      startTime = cartCourts[0].slot.start || startTime;
    } else if (selectedSlot) {
      currentTotal = selectedSlot.giaTien + tongTienDichVu;
      matchDate = filterNgayDa || matchDate;
      startTime = selectedSlot.slot.start || startTime;
    }

    const minOrder = v.don_toi_thieu || 0;
    const shortage = minOrder > currentTotal ? minOrder - currentTotal : 0;
    const progressPercent = minOrder > 0 ? Math.min(100, Math.max(8, Math.round((currentTotal / minOrder) * 100))) : 100;

    // 1. Kiểm tra bạn mới
    if (v.chi_danh_cho_khach_moi) {
      if ((v.da_tung_dat_san && v.da_tung_dat_san > 0) || v.hop_le_khach_hang === 0 || v.hop_le_khach_hang === false) {
        return {
          eligible: false,
          reason: 'Chỉ dành cho đơn đặt sân đầu tiên của bạn mới',
          calculatedDiscount: 0,
          currentTotal,
          minOrder,
          shortage,
          progressPercent,
          conditionType: 'NEW_USER' as const,
        };
      }
    }

    // 2. Kiểm tra thứ trong tuần (Thứ 2 - Thứ 6 = 2,3,4,5,6)
    if (v.thu_trong_tuan && matchDate) {
      const d = new Date(matchDate);
      const day = d.getDay(); // 0: CN, 1: T2, ..., 6: T7
      const vnDay = day === 0 ? 8 : (day + 1); // 2: T2, 3: T3, 4: T4, 5: T5, 6: T6, 7: T7, 8: CN
      const allowedDays = v.thu_trong_tuan.split(',').map((s) => s.trim());
      if (!allowedDays.includes(String(vnDay))) {
        return {
          eligible: false,
          reason: 'Chỉ áp dụng các ngày Thứ 2 đến Thứ 6',
          calculatedDiscount: 0,
          currentTotal,
          minOrder,
          shortage,
          progressPercent,
          conditionType: 'DAY_OF_WEEK' as const,
        };
      }
    }

    // 3. Kiểm tra khung giờ
    if (v.gio_bat_dau && v.gio_ket_thuc && startTime) {
      const startClean = startTime.slice(0, 5);
      const vStartClean = v.gio_bat_dau.slice(0, 5);
      const vEndClean = v.gio_ket_thuc.slice(0, 5);
      if (startClean < vStartClean || startClean > vEndClean) {
        return {
          eligible: false,
          reason: `Chỉ áp dụng trong khung giờ ${vStartClean} – ${vEndClean}`,
          calculatedDiscount: 0,
          currentTotal,
          minOrder,
          shortage,
          progressPercent,
          conditionType: 'TIME_SLOT' as const,
        };
      }
    }

    // 4. Kiểm tra đơn tối thiểu
    if (minOrder > 0 && currentTotal < minOrder) {
      return {
        eligible: false,
        reason: `Đặt thêm ${shortage.toLocaleString('vi-VN')} đ để sử dụng mã này`,
        calculatedDiscount: 0,
        currentTotal,
        minOrder,
        shortage,
        progressPercent,
        conditionType: 'MIN_ORDER' as const,
      };
    }

    // Đủ điều kiện -> tính mức giảm
    let discount = 0;
    if (v.loai_giam === 'PHAN_TRAM') {
      discount = Math.round(currentTotal * (v.gia_tri_giam / 100));
      if (v.giam_toi_da && discount > v.giam_toi_da) {
        discount = v.giam_toi_da;
      }
    } else {
      discount = Math.min(currentTotal, v.gia_tri_giam);
    }

    return {
      eligible: true,
      reason: 'Đủ điều kiện áp dụng',
      calculatedDiscount: discount,
      currentTotal,
      minOrder,
      shortage: 0,
      progressPercent: 100,
      conditionType: 'ELIGIBLE' as const,
    };
  };

  // Áp dụng voucher từ danh sách
  const handleSelectVoucher = (v: Voucher) => {
    const status = getVoucherStatus(v);
    if (!status.eligible) {
      triggerToast({
        type: 'error',
        message: status.reason,
      });
      return;
    }
    setAppliedVoucher(v);
    setVoucherInput(v.ma_code);
    setVoucherError(null);
    setIsVoucherModalOpen(false);
    triggerToast({
      type: 'success',
      message: `🎉 Đã áp dụng mã ưu đãi ${v.ma_code} (-${status.calculatedDiscount.toLocaleString('vi-VN')} đ)!`,
    });
  };

  // Áp dụng voucher khi nhập tay
  const handleApplyVoucherInput = async () => {
    const code = voucherInput.trim().toUpperCase();
    if (!code) return;

    let currentTotal = 0;
    let matchDate = filterNgayDa;
    let startTime = selectedSlot?.slot.start;

    if (cartCourts.length > 0) {
      const cartSan = cartCourts.reduce((sum, item) => sum + item.giaTien, 0);
      const cartDv = Object.entries(bookingForm.dich_vu_chon).reduce((sum, [dvId, qty]) => {
        const dv = dichVuList.find((d) => d.id === Number(dvId));
        return sum + (dv ? dv.don_gia * qty : 0);
      }, 0);
      currentTotal = cartSan + cartDv;
      matchDate = cartCourts[0].ngay_da;
      startTime = cartCourts[0].slot.start;
    } else if (selectedSlot) {
      currentTotal = selectedSlot.giaTien + tongTienDichVu;
    }

    setIsValidatingVoucher(true);
    setVoucherError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_code: code,
          tong_tien: currentTotal,
          ngay_da: matchDate,
          gio_bat_dau: startTime,
          ma_nguoi_dung: currentUser?.id || undefined,
        }),
      });
      const result = await res.json();
      if (result.success && result.data && result.data.hop_le === 1) {
        const match = voucherList.find((v) => v.ma_code.toUpperCase() === code) || {
          id: 0,
          ma_code: result.data.ma_code,
          tieu_de: result.data.tieu_de,
          mo_ta: result.data.mo_ta,
          loai_giam: 'SO_TIEN' as const,
          gia_tri_giam: result.data.tien_giam,
          giam_toi_da: null,
          don_toi_thieu: 0,
          chi_danh_cho_khach_moi: false,
          gio_bat_dau: null,
          gio_ket_thuc: null,
          thu_trong_tuan: null,
          so_luong: 100,
          so_luong_da_dung: 0,
        };
        setAppliedVoucher(match);
        triggerToast({
          type: 'success',
          message: `🎉 Áp dụng mã ưu đãi ${code} thành công (-${Number(result.data.tien_giam).toLocaleString('vi-VN')} đ)!`,
        });
      } else {
        const errMsg = result.data?.ly_do || result.message || 'Mã ưu đãi không hợp lệ!';
        setVoucherError(errMsg);
        triggerToast({
          type: 'error',
          message: errMsg,
        });
      }
    } catch {
      setVoucherError('Lỗi kết nối khi kiểm tra mã ưu đãi');
    } finally {
      setIsValidatingVoucher(false);
    }
  };

  // Gỡ voucher đã áp dụng
  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError(null);
    triggerToast({
      type: 'info',
      message: 'Đã hủy áp dụng mã ưu đãi.',
    });
  };

  const handleNextBanner = useCallback(() => {
    setCurrentBannerIndex((prev) => {
      if (!banners || banners.length <= 1) return 0;
      return (prev + 1) % banners.length;
    });
  }, [banners]);

  const handlePrevBanner = useCallback(() => {
    setCurrentBannerIndex((prev) => {
      if (!banners || banners.length <= 1) return 0;
      return (prev - 1 + banners.length) % banners.length;
    });
  }, [banners]);

  // Tự động chuyển Banner: Hình ảnh = 9 giây, Video = Hết video (onEnded)
  useEffect(() => {
    if (!banners || banners.length <= 1) return;

    const current = banners[currentBannerIndex];
    if (!current) return;

    setBannerProgress(0);

    if (current.loai_banner === 'VIDEO') {
      // Đối với Video: Tự động phát video
      if (bannerVideoRef.current) {
        bannerVideoRef.current.currentTime = 0;
        bannerVideoRef.current.play().catch(() => {});
      }
      // Fallback an toàn phòng khi video quá dài hoặc không bắt được onEnded
      const fallbackTimer = setTimeout(() => {
        handleNextBanner();
      }, 90000);

      return () => clearTimeout(fallbackTimer);
    } else {
      // Đối với Hình ảnh: 9 giây thì chuyển (9000ms)
      const duration = 9000;
      const step = 100;
      let elapsed = 0;

      const progressInterval = setInterval(() => {
        elapsed += step;
        setBannerProgress(Math.min(100, (elapsed / duration) * 100));
      }, step);

      const slideTimer = setTimeout(() => {
        handleNextBanner();
      }, duration);

      return () => {
        clearInterval(progressInterval);
        clearTimeout(slideTimer);
      };
    }
  }, [banners, currentBannerIndex, handleNextBanner]);

  // Tải toàn bộ dữ liệu ban đầu từ Backend SQL Server khi Component khởi tạo
  useEffect(() => {
    const loadAllInitialData = async () => {
      setIsLoadingData(true);
      await Promise.all([
        fetchLoaiSan(),
        fetchSanBong(),
        fetchKhungGio(),
        fetchDichVu(),
        fetchBanners(),
        fetchVouchers()
      ]);
      setIsLoadingData(false);
    };

    loadAllInitialData();
  }, []);

  // Cập nhật lại voucher khi người dùng đăng nhập hoặc đổi tài khoản
  useEffect(() => {
    fetchVouchers();
  }, [currentUser]);

  // Cập nhật lại voucher khi mở modal kho voucher
  useEffect(() => {
    if (isVoucherModalOpen) {
      fetchVouchers();
    }
  }, [isVoucherModalOpen]);

  // Khởi tạo kết nối Real-time Socket.io Client + Cơ chế Đồng bộ kép (Dual-Engine Realtime)
  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('⚡ Đã kết nối Real-time Socket server:', socket.id);
      fetchLichSan(filterNgayDa, sanBongList);
    });

    // Lắng nghe danh sách slot đang bị khóa trên toàn hệ thống
    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    // Lắng nghe sự kiện thanh toán thành công Real-time từ PayOS Webhook (MB Bank)
    socket.on('payment_success', (data: any) => {
      console.log('⚡ [Socket Realtime MB Bank]: Nhận thông báo thanh toán thành công:', data);
      handlePaymentSuccessAction(data);
    });

    // Lắng nghe sự kiện cập nhật đơn đặt từ POS hoặc các client khác
    socket.on('booking_updated', () => {
      fetchLichSan(filterNgayDa, sanBongList);
      fetchDichVu();
    });

    // Lắng nghe cập nhật dịch vụ từ Admin Dashboard theo thời gian thực (Real-time)
    socket.on('service_updated', () => {
      console.log('⚡ [Real-time] Dịch vụ đã được cập nhật từ Admin');
      fetchDichVu();
    });

    socket.on('data_updated', () => {
      fetchLichSan(filterNgayDa, sanBongList);
      fetchDichVu();
    });

    // CƠ CHẾ DỰ PHÒNG THÔNG MINH CHO MÔI TRƯỜNG VERCEL / SERVERLESS:
    // Tự động đồng bộ mỗi 5 giây và khi người dùng quay lại tab (Window Focus)
    const syncInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible' && sanBongList.length > 0) {
        fetchLichSan(filterNgayDa, sanBongList);
      }
    }, 5000);

    const handleWindowFocus = () => {
      if (sanBongList.length > 0) {
        fetchLichSan(filterNgayDa, sanBongList);
        fetchDichVu();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleWindowFocus);
      document.addEventListener('visibilitychange', handleWindowFocus);
    }

    return () => {
      socket.disconnect();
      clearInterval(syncInterval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleWindowFocus);
        document.removeEventListener('visibilitychange', handleWindowFocus);
      }
    };
  }, [filterNgayDa, sanBongList]);

  // Polling kiểm tra trạng thái thanh toán PayOS định kỳ mỗi 2.5 giây khi đang mở màn hình QR
  useEffect(() => {
    const isQrScreen = (bookingStep === 'QR' && selectedSlot) || (isMultiBookingModalOpen && multiBookingStep === 'QR');
    if (!isQrScreen || !payOSData?.orderCode || isPaymentSuccess) {
      return;
    }

    const intervalId = setInterval(() => {
      checkPayOSStatus(payOSData.orderCode, false);
    }, 2500);

    return () => clearInterval(intervalId);
  }, [bookingStep, multiBookingStep, isMultiBookingModalOpen, selectedSlot, payOSData?.orderCode, isPaymentSuccess]);

  // Tự động giải phóng và hủy đơn tạm thời nếu người dùng tải lại trang (reload) hoặc đóng tab/rời đi khi chưa thanh toán
  useEffect(() => {
    const handleUnloadOrReload = () => {
      // Tự động giải phóng các ô giữ chỗ realtime nếu đang giữ chỗ mà reload hoặc rời trang
      if (myLockedSlotIds.length > 0 && !isPaymentSuccess) {
        socketRef.current?.emit('unlock_all');
      }

      const isQrScreen = (bookingStep === 'QR' && selectedSlot) || (isMultiBookingModalOpen && multiBookingStep === 'QR');
      if (isQrScreen && (payOSData?.ma_don_dat || payOSData?.orderCode) && !isPaymentSuccess) {
        try {
          const payload = JSON.stringify({
            ma_don_dat: payOSData.ma_don_dat,
            orderCode: payOSData.orderCode,
          });
          if (navigator.sendBeacon) {
            const blob = new Blob([payload], { type: 'application/json' });
            navigator.sendBeacon(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, blob);
          }
          if (typeof fetch === 'function') {
            fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: payload,
              keepalive: true,
            }).catch(() => {});
          }
        } catch (_e) {}
      }
    };
    window.addEventListener('beforeunload', handleUnloadOrReload);
    window.addEventListener('pagehide', handleUnloadOrReload);
    return () => {
      window.removeEventListener('beforeunload', handleUnloadOrReload);
      window.removeEventListener('pagehide', handleUnloadOrReload);
    };
  }, [bookingStep, multiBookingStep, isMultiBookingModalOpen, selectedSlot, payOSData, isPaymentSuccess, myLockedSlotIds]);

  // Khóa cuộn trang nền khi đang mở Modal đặt sân, Modal Profile hoặc Modal chọn môn thể thao
  useEffect(() => {
    if (selectedSlot || isMultiBookingModalOpen || isProfileModalOpen || selectedCategory) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [selectedSlot, isMultiBookingModalOpen, isProfileModalOpen, selectedCategory]);

  // Đóng modal chọn môn thể thao khi nhấn phím Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!selectedSlot && selectedCategory) {
          handleCloseCategoryModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedSlot, selectedCategory]);

  // Cập nhật ma trận lịch sân khi danh sách sân bóng hoặc ngày đá thay đổi
  useEffect(() => {
    if (sanBongList.length > 0) {
      fetchLichSan(filterNgayDa, sanBongList);
    }
  }, [filterNgayDa, sanBongList, fetchLichSan]);

  // -------------------------------------------------------------
  // C. CÁC HÀM XỬ LÝ SỰ KIỆN TƯƠNG TÁC GIAO DIỆN
  // -------------------------------------------------------------

  // Hàm sao chép thông tin tài khoản / nội dung
  const handleCopyText = (text: string, fieldName: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    triggerToast({
      type: 'info',
      message: `Đã sao chép ${fieldName} vào bộ nhớ tạm!`,
    });
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Hàm tải ảnh mã QR VietQR MB Bank về máy (không mở tab mới, chống chặn CORS)
  const handleDownloadQRCode = async (qrUrl: string, fileName: string = 'Sport247_VietQR_MBBank.png') => {
    if (!qrUrl) return;
    try {
      triggerToast({
        type: 'info',
        message: 'Đang tải ảnh mã QR về máy...',
      });

      // 1. Chuẩn hóa tên file và URL: Luôn đảm bảo định dạng file .png
      const targetFileName = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
      const normalizedQrUrl = qrUrl.replace(/\.svg(\?|$)/i, '.png$1');

      // 2. Tải qua Backend Proxy để vượt qua chính sách CORS của trình duyệt
      const proxyUrl = `${API_BASE_URL}/thanh-toan/tai-qr?url=${encodeURIComponent(normalizedQrUrl)}&fileName=${encodeURIComponent(targetFileName)}`;
      const response = await fetch(proxyUrl);

      if (!response.ok) {
        throw new Error(`Proxy status: ${response.status}`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = targetFileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);

      triggerToast({
        type: 'success',
        message: 'Đã tải ảnh mã QR thành công về máy!',
      });
    } catch (error) {
      console.warn('Lỗi tải trực tiếp blob qua proxy, chuyển sang kích hoạt tải bằng liên kết proxy:', error);
      try {
        // Fallback: Tải trực tiếp thông qua endpoint proxy (có header Content-Disposition: attachment)
        // Tuyệt đối KHÔNG dùng target="_blank" để không mở tab mới
        const targetFileName = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
        const normalizedQrUrl = qrUrl.replace(/\.svg(\?|$)/i, '.png$1');
        const proxyUrl = `${API_BASE_URL}/thanh-toan/tai-qr?url=${encodeURIComponent(normalizedQrUrl)}&fileName=${encodeURIComponent(targetFileName)}`;

        const downloadLink = document.createElement('a');
        downloadLink.href = proxyUrl;
        downloadLink.download = targetFileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        triggerToast({
          type: 'success',
          message: 'Đang bắt đầu tải ảnh mã QR về máy!',
        });
      } catch (fallbackErr) {
        triggerToast({
          type: 'error',
          message: 'Không thể tải ảnh tự động. Quý khách vui lòng chụp màn hình để quét mã!',
        });
      }
    }
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 6A]: XỬ LÝ KHI THANH TOÁN THÀNH CÔNG (MB BANK -> PAYOS)
  // - Kích hoạt khi Socket.io nhận sự kiện 'payment_success' từ Webhook Backend
  //   hoặc khi Polling checkPayOSStatus phát hiện trạng thái 'PAID'
  // - Cập nhật giao diện: Tải lại ma trận lịch sân (chuyển sang màu VÀNG/ĐỎ cho toàn bộ người dùng)
  // - Phát sự kiện 'unlock_all' giải phóng cờ giữ chỗ tạm thời trên RAM
  // - Bật màn hình thông báo Đặt sân & Thanh toán thành công, đếm ngược 10 giây tự đóng
  // ===================================================================================
  const handlePaymentSuccessAction = (info?: any) => {
    setIsPaymentSuccess(true);
    setSuccessCountdown(10);
    triggerToast({
      type: 'success',
      message: `🎉 Đã nhận thanh toán từ MB Bank qua PayOS! Đơn đặt sân đã được xác nhận thành công!`,
    });

    // Tải lại lịch sân và dịch vụ từ SQL Server
    fetchLichSan(filterNgayDa, sanBongList);
    fetchDichVu();

    // Giải phóng toàn bộ các ô giữ chỗ của khách hàng này khi thanh toán thành công
    socketRef.current?.emit('unlock_all');
    setMyLockedSlotIds([]);

    // Đếm ngược 10 giây
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      setSuccessCountdown((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Tự động đóng modal sau 10 giây (hoặc bấm nút Đóng/X để tắt ngay)
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => {
      handleCloseSuccessModal();
    }, 10000);
  };

  // Hàm đóng Modal khi đã thanh toán thành công
  const handleCloseSuccessModal = () => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    setSelectedSlot(null);
    setBookingStep('DURATION');
    setIsMultiBookingModalOpen(false);
    setCartCourts([]);
    setMultiBookingStep('CART');
    setPayOSData(null);
    setQrModalAlert(null);
    setIsPaymentSuccess(false);
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError(null);
    setIsVoucherModalOpen(false);
    setBookingForm((p) => ({
      ...p,
      ghi_chu: '',
      dich_vu_chon: {},
    }));
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 6B]: POLLING KIỂM TRA ĐỐI SOÁT TRẠNG THÁI PAYOS (DỰ PHÒNG)
  // - Định kỳ gọi GET /api/thanh-toan/payos/trang-thai/:orderCode
  // - Backend kiểm tra với PayOS API, đối soát nội dung sao kê (DS<ma_don>),
  //   gọi Stored Procedure sp_ThanhToanDon và bắn tín hiệu Socket.io
  // ===================================================================================
  const checkPayOSStatus = async (orderCode: number, manual: boolean = false) => {
    if (!orderCode) return;
    if (manual) {
      setIsCheckingPayOS(true);
    }
    try {
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/trang-thai/${orderCode}${manual ? '?manual=1' : ''}`);
      const data = await res.json();
      if (data.success && (data.isPaid || data.status === 'PAID')) {
        setQrModalAlert(null);
        handlePaymentSuccessAction(data.data);
      } else if (data.invalidDescription) {
        const cleanActual = (data.actualDescription || '')
          .replace(/\b(Qam|VQR)[a-zA-Z0-9]+\b/gi, '')
          .replace(/\bCASSO\w*(\s+\d+)?\b/gi, '')
          .replace(/\b(SNL|FT|REF|TRX)[a-zA-Z0-9]+\b/gi, '')
          .replace(/\bi[a-zA-Z0-9]{5,}\b/gi, '')
          .replace(/\b\d+VND\b/gi, '')
          .replace(/\b[a-zA-Z0-9]{12,}\b/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        const displayDesc = cleanActual || data.actualDescription || '(trống)';

        if (manual) {
          triggerToast({
            type: 'error',
            message: `⚠️ Sai nội dung chuyển khoản! Nội dung nhận: "${displayDesc}". Vui lòng liên hệ ban quản lý để được hỗ trợ!`,
            shortMessage: `Sai nội dung: "${displayDesc}"`,
          });
        }
      } else if (manual) {
        triggerToast({
          type: 'error',
          message: 'Chưa nhận được tiền chuyển khoản! Vui lòng thử lại sau vài giây.',
          shortMessage: 'Chưa nhận được tiền! Vui lòng thử lại sau.',
        });
      }
    } catch (err) {
      console.error('Lỗi khi kiểm tra PayOS status:', err);
      if (manual) {
        triggerToast({
          type: 'error',
          message: 'Không thể kết nối đến hệ thống thanh toán. Vui lòng thử lại sau vài giây!',
          shortMessage: 'Lỗi kết nối máy chủ thanh toán!',
        });
      }
    } finally {
      if (manual) setIsCheckingPayOS(false);
    }
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 7]: KHÁCH HÀNG ĐÓNG MODAL / HỦY ĐẶT SÂN
  // - Phát tín hiệu Socket.io 'unlock_all' để nhả ngay các ô slot bị giữ trên RAM cho khách khác
  // - Gửi POST /api/thanh-toan/payos/huy-don-tam để xóa/hủy đơn tạm thời trong CSDL SQL Server
  // - Reset các state liên quan để màn hình sẵn sàng cho lần đặt kế tiếp
  // ===================================================================================
  const handleCloseBookingModal = () => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    
    // Bắn sự kiện socket giải phóng tất cả ô mà khách hàng này đang giữ
    socketRef.current?.emit('unlock_all');
    setMyLockedSlotIds([]);

    if (payOSData?.ma_don_dat || payOSData?.orderCode) {
      fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_don_dat: payOSData.ma_don_dat,
          orderCode: payOSData.orderCode,
        }),
      }).catch((e) => console.warn('Lỗi hủy đơn tạm:', e));
    }
    setSelectedSlot(null);
    setBookingStep('DURATION');
    setPayOSData(null);
    setQrModalAlert(null);
    setIsPaymentSuccess(false);
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError(null);
    setIsVoucherModalOpen(false);
    setBookingForm((p) => ({
      ...p,
      ghi_chu: '',
      dich_vu_chon: {},
    }));
  };


  // Danh sách các sân thuộc loại sân & cơ sở đã chọn (loại bỏ hoàn toàn sân dự bị)
  const availableSanOptions = useMemo(() => {
    let list = sanBongList.filter((s) => !isDuBiPitch(s));
    if (selectedCoSoFilter) {
      list = list.filter((s: any) => Number(s.ma_co_so) === selectedCoSoFilter.id);
    }
    if (filterLoaiSan !== 'ALL') {
      list = list.filter((s) => s.ma_loai_san === Number(filterLoaiSan));
    }
    return list;
  }, [sanBongList, selectedCoSoFilter, filterLoaiSan]);

  // Xử lý khi thay đổi Loại Sân: tự động kiểm tra và reset Lọc Sân nếu sân đang chọn không thuộc loại mới
  const handleLoaiSanChange = (newLoaiSan: string) => {
    setFilterLoaiSan(newLoaiSan);
    if (newLoaiSan !== 'ALL' && filterSanId !== 'ALL') {
      const isSanValidInNewLoai = sanBongList.some(
        (s) => s.id === Number(filterSanId) && s.ma_loai_san === Number(newLoaiSan) && !isDuBiPitch(s)
      );
      if (!isSanValidInNewLoai) {
        setFilterSanId('ALL');
      }
    }
  };

  // Lọc danh sách sân theo cơ sở, loại sân, sân cụ thể và từ khóa tìm kiếm (Loại bỏ hoàn toàn sân Dự bị)
  const filteredSanList = useMemo(() => {
    let list = sanBongList.filter((s) => !isDuBiPitch(s));
    if (selectedCoSoFilter) {
      list = list.filter((s: any) => Number(s.ma_co_so) === selectedCoSoFilter.id);
    }
    if (filterLoaiSan !== 'ALL') {
      list = list.filter((s) => s.ma_loai_san === Number(filterLoaiSan));
    }
    if (filterSanId !== 'ALL') {
      list = list.filter((s) => s.id === Number(filterSanId));
    }
    if (searchCourtName.trim()) {
      const q = searchCourtName.toLowerCase().trim();
      list = list.filter((s) => s.ten_san.toLowerCase().includes(q) || (s.ten_loai && s.ten_loai.toLowerCase().includes(q)));
    }
    return list;
  }, [sanBongList, selectedCoSoFilter, filterLoaiSan, filterSanId, searchCourtName]);

  // Kiểm tra khung giờ đã trôi qua so với thời gian hiện tại
  const isSlotInThePast = useCallback((slotStart: string) => {
    if (!filterNgayDa) return false;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const currentDate = String(now.getDate()).padStart(2, '0');
    const todayStr = `${currentYear}-${currentMonth}-${currentDate}`;

    // 1. Ngày đã chọn trước ngày hôm nay -> Tất cả các giờ đều đã qua
    if (filterNgayDa < todayStr) {
      return true;
    }

    // 2. Ngày đã chọn sau ngày hôm nay -> Chưa qua giờ nào
    if (filterNgayDa > todayStr) {
      return false;
    }

    // 3. Ngày đã chọn là HÔM NAY -> So sánh giờ bắt đầu với giờ hiện tại
    const [slotH, slotM] = slotStart.split(':').map(Number);
    const currentH = now.getHours();
    const currentM = now.getMinutes();

    if (slotH < currentH) return true;
    if (slotH === currentH && (slotM !== undefined ? slotM : 0) <= currentM) return true;

    return false;
  }, [filterNgayDa]);

  // Lọc danh sách khung giờ hiển thị trên ma trận (Hiển thị đầy đủ tất cả khung giờ chuẩn Google Calendar)
  const filteredTimeSlots = useMemo(() => {
    const rawSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;
    if (filterKhungGio === 'ALL') return rawSlots;
    return rawSlots.filter((s) => s.start === filterKhungGio);
  }, [filterKhungGio, timeSlotsList]);

  // Lọc theo buổi trong ngày (Sáng: 06h-12h, Chiều: 12h-17h, Tối: 17h-24h, Đêm: 00h-06h)
  const displayTimeSlots = useMemo(() => {
    if (filterBuoi === 'ALL') return filteredTimeSlots;
    return filteredTimeSlots.filter((slot) => {
      const hour = parseInt(slot.start.split(':')[0], 10);
      if (filterBuoi === 'MORNING') return hour >= 6 && hour < 12;
      if (filterBuoi === 'AFTERNOON') return hour >= 12 && hour < 17;
      if (filterBuoi === 'EVENING') return hour >= 17;
      return true;
    });
  }, [filteredTimeSlots, filterBuoi]);

  // Chiều cao mỗi hàng 30 phút trong giao diện Google Calendar (pixel)
  const CALENDAR_ROW_HEIGHT = 35;

  // Kiểm tra ngày đang chọn có phải là hôm nay
  const isViewingToday = useMemo(() => {
    if (!filterNgayDa) return false;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const currentDate = String(now.getDate()).padStart(2, '0');
    const todayStr = `${currentYear}-${currentMonth}-${currentDate}`;
    return filterNgayDa === todayStr;
  }, [filterNgayDa]);

  // Danh sách khung giờ cho Google Calendar (áp dụng bộ lọc Buổi Sáng/Chiều/Tối & Chỉ hiện ca trống)
  const calendarDisplaySlots = useMemo(() => {
    let rawSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;
    if (filterKhungGio !== 'ALL') {
      rawSlots = rawSlots.filter((s) => s.start === filterKhungGio);
    }

    // Lọc theo buổi trong ngày (Sáng: 06h-12h, Chiều: 12h-17h, Tối: 17h-24h)
    if (filterBuoi === 'MORNING') {
      rawSlots = rawSlots.filter((slot) => {
        const hour = parseInt(slot.start.split(':')[0], 10);
        return hour >= 6 && hour < 12;
      });
    } else if (filterBuoi === 'AFTERNOON') {
      rawSlots = rawSlots.filter((slot) => {
        const hour = parseInt(slot.start.split(':')[0], 10);
        return hour >= 12 && hour < 17;
      });
    } else if (filterBuoi === 'EVENING') {
      rawSlots = rawSlots.filter((slot) => {
        const hour = parseInt(slot.start.split(':')[0], 10);
        return hour >= 17;
      });
    }

    // Lọc "Chỉ hiện ca trống": Chỉ giữ lại các khung giờ có ít nhất 1 sân chưa đặt & chưa qua giờ
    if (onlyShowEmptySlots) {
      rawSlots = rawSlots.filter((slot) => {
        const isPast = isSlotInThePast(slot.start);
        if (isPast) return false;

        return filteredSanList.some((san) => {
          const slotKey = `${san.id}_${slot.start}`;
          const slotData = gridSlots[slotKey];
          const matchedSyncOrder = syncOrders.find((order) => {
            if ((order.ngay_da || '').substring(0, 10) !== filterNgayDa) return false;
            if (order.trang_thai === 'Đã hủy') return false;
            const matchSan = (order.ma_san && order.ma_san === san.id) ||
              (order.ten_san && (order.ten_san.includes(san.ten_san) || san.ten_san.includes(order.ten_san)));
            if (!matchSan) return false;
            return isTimeOverlapping(slot.start, slot.end,
              (order.gio_bat_dau || '').substring(0, 5),
              (order.gio_ket_thuc || '').substring(0, 5));
          });
          const isBooked = (slotData && slotData.trang_thai !== 'TRONG') || !!matchedSyncOrder;
          return !isBooked;
        });
      });
    }

    return rawSlots;
  }, [timeSlotsList, filterKhungGio, filterBuoi, onlyShowEmptySlots, isSlotInThePast, filteredSanList, gridSlots, syncOrders, filterNgayDa]);

  // Kiểm tra khung giờ có phải là giờ hiện tại không
  const isCurrentTimeSlot = useCallback((slotStart: string, slotEnd: string) => {
    if (!isViewingToday) return false;
    const now = new Date();
    const currentTotal = now.getHours() * 60 + now.getMinutes();

    const [startH, startM] = slotStart.split(':').map(Number);
    const startTotal = startH * 60 + startM;

    const endStr = slotEnd === '23:59' ? '24:00' : slotEnd;
    const [endH, endM] = endStr.split(':').map(Number);
    const endTotal = endH * 60 + endM;

    return currentTotal >= startTotal && currentTotal < endTotal;
  }, [isViewingToday]);

  // Danh sách các sân sẽ render trong chế độ Google Calendar (hỗ trợ chọn sân cụ thể để vừa trọn 1 màn hình)
  const courtsToRenderInCalendar = useMemo(() => {
    if (filteredSanList.length === 0) return [];
    if (calendarSelectedCourtId === 'ALL') return filteredSanList;
    if (calendarSelectedCourtId === 'FIRST') return [filteredSanList[0]];
    const matched = filteredSanList.find((s) => typeof calendarSelectedCourtId === 'number' && s.id === calendarSelectedCourtId);
    return matched ? [matched] : [filteredSanList[0]];
  }, [filteredSanList, calendarSelectedCourtId]);

  // Vị trí pixel chính xác của vạch đỏ thời gian thực (Google Calendar current-time line)
  const calendarLineTopPx = useMemo(() => {
    if (!isViewingToday || calendarDisplaySlots.length === 0) return null;
    const [startH, startM] = calendarDisplaySlots[0].start.split(':').map(Number);
    const [endH, endM] = calendarDisplaySlots[calendarDisplaySlots.length - 1].end.split(':').map(Number);
    const dayStartMin = startH * 60 + startM;
    const dayEndMin = endH * 60 + endM;

    if (currentTimeMinutes < dayStartMin || currentTimeMinutes > dayEndMin) return null;

    return ((currentTimeMinutes - dayStartMin) / 60) * CALENDAR_ROW_HEIGHT;
  }, [isViewingToday, calendarDisplaySlots, currentTimeMinutes]);

  // Cuộn mượt đến vạch thời gian hiện tại trong Google Calendar
  const scrollToCurrentTime = useCallback(() => {
    if (calendarScrollRef.current && calendarLineTopPx !== null) {
      calendarScrollRef.current.scrollTo({
        top: Math.max(0, calendarLineTopPx - 100),
        behavior: 'smooth',
      });
    }
  }, [calendarLineTopPx]);

  // Tìm kiếm ca trống sớm nhất cho khách hàng (Lựa chọn 3 / Option B)
  const handleFindNextAvailableSlot = async () => {
    try {
      setIsSearchingNextSlot(true);
      const params = new URLSearchParams();
      if (filterSanId && filterSanId !== 'ALL') {
        params.append('ma_san', filterSanId);
      }
      if (selectedCategory?.id) {
        params.append('ma_loai_san', String(selectedCategory.id));
      }
      params.append('so_ngay', '14');
      if (filterBuoi === 'MORNING') params.append('buoi', 'SANG');
      else if (filterBuoi === 'AFTERNOON') params.append('buoi', 'CHIEU');
      else if (filterBuoi === 'EVENING') params.append('buoi', 'TOI');

      const res = await fetch(`${API_BASE_URL}/dat-san/tim-ca-trong?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const nextSlot = json.data[0];
        const targetDate = nextSlot.ngay;
        setFilterNgayDa(targetDate);
        if (filterSanId === 'ALL' && nextSlot.ma_san) {
          setFilterSanId(String(nextSlot.ma_san));
          setCalendarSelectedCourtId(nextSlot.ma_san);
        }
        triggerToast({
          type: 'success',
          message: `⚡ Đã tìm thấy ca trống sớm nhất: ${nextSlot.nhan_hien_thi || nextSlot.gio_bat_dau?.substring(0, 5)} ngày ${formatDateDMY(targetDate)} (${nextSlot.ten_san})!`,
        });
      } else {
        triggerToast({
          type: 'info',
          message: 'Hiện tại không còn ca trống nào trong 14 ngày tới phù hợp bộ lọc.',
        });
      }
    } catch (err: any) {
      triggerToast({
        type: 'error',
        message: 'Lỗi khi tìm ca trống: ' + (err.message || 'Không thể kết nối máy chủ'),
      });
    } finally {
      setIsSearchingNextSlot(false);
    }
  };

  // Tự động cuộn đến giờ hiện tại khi mở modal ở chế độ Google Calendar
  useEffect(() => {
    if (selectedCategory && bookingViewMode === 'CALENDAR' && calendarLineTopPx !== null) {
      const t = setTimeout(() => {
        scrollToCurrentTime();
      }, 300);
      return () => clearTimeout(t);
    }
  }, [selectedCategory, bookingViewMode, calendarLineTopPx, scrollToCurrentTime]);

  // Kiểm tra xung đột thời lượng đặt (30p, 60p, 90p, 120p) với các đơn đặt đã có trong CSDL và các ô đang GIỮ CHỖ Real-time
  const checkConflictForSan = useCallback((sanId: number, start: string, durationMin: number) => {
    const end = addMinutesToTime(start, durationMin);

    // 1. Kiểm tra từng slot 60 phút trong khoảng [start, end)
    const totalSlots = Math.ceil(durationMin / 60);
    for (let i = 0; i < totalSlots; i++) {
      const curStart = addMinutesToTime(start, i * 60);
      const slotKeyRealtime = `${filterNgayDa}_${sanId}_${curStart}`;
      const gridKey = `${sanId}_${curStart}`;

      // a. Khách hàng khác đang GIỮ CHỖ thời gian thực (Socket.IO lockedSlots)
      if (lockedSlots.includes(slotKeyRealtime) && !myLockedSlotIds.includes(slotKeyRealtime)) {
        return true;
      }

      // b. Ô trên ma trận gridSlots không trống (đã chốt hoặc đang có đơn)
      const slotData = gridSlots[gridKey];
      if (slotData && slotData.trang_thai !== 'TRONG') {
        return true;
      }
    }

    // 2. Kiểm tra xung đột với toàn bộ các đơn đặt đã có trong CSDL (rawBookings)
    const hasDbConflict = rawBookings.some((b) => {
      if (b.ma_san !== sanId) return false;
      const st = (b.trang_thai || '').toUpperCase();
      if (st === 'DA_HUY' || st === 'HUY' || st === 'ĐÃ HỦY') return false;
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
      return isTimeOverlapping(start, end, bStart, bEnd);
    });
    if (hasDbConflict) return true;

    // 3. Kiểm tra xung đột với các đơn đồng bộ từ Management System (syncOrders)
    const hasSyncConflict = syncOrders.some((order) => {
      if ((order.ngay_da || '').substring(0, 10) !== filterNgayDa) return false;
      const st = (order.trang_thai || '').toUpperCase();
      if (st === 'ĐÃ HỦY' || st === 'DA_HUY' || st === 'HUY') return false;
      const matchSan = (order.ma_san && order.ma_san === sanId) ||
        (order.ten_san && sanBongList.some(s => s.id === sanId && (order.ten_san.includes(s.ten_san) || s.ten_san.includes(order.ten_san))));
      if (!matchSan) return false;
      const oStart = (order.gio_bat_dau || '').substring(0, 5);
      const oEnd = (order.gio_ket_thuc || '').substring(0, 5);
      return isTimeOverlapping(start, end, oStart, oEnd);
    });
    if (hasSyncConflict) return true;

    return false;
  }, [filterNgayDa, lockedSlots, myLockedSlotIds, gridSlots, rawBookings, syncOrders, sanBongList]);

  // Xử lý khi bấm nút "🔍 TÌM SÂN TRỐNG" tại Hero Section
  const handleSearchAvailableSlots = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLichSan(filterNgayDa, sanBongList);
    triggerToast({
      type: 'info',
      message: `Đang cập nhật lịch sân thực tế từ CSDL cho ngày ${formatDateDMY(filterNgayDa)}...`,
    });

    const matrixElement = document.getElementById('ma-tran-lich-san');
    if (matrixElement) {
      matrixElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // =====================================================================
  // CÁC HÀM XỬ LÝ CHO CHỨC NĂNG ĐẶT NHIỀU SÂN CÙNG LÚC (MULTI-BOOKING)
  // =====================================================================
  // Xóa toàn bộ giỏ sân
  const handleClearCart = () => {
    socketRef.current?.emit('unlock_all');
    setMyLockedSlotIds([]);
    setCartCourts([]);
    setHoldSecondsLeft(600);
    setIsCartBarCollapsed(true);
    setMultiBookingStep('CART');
    setBookingForm((p) => ({ ...p, dich_vu_chon: {}, ghi_chu: '' }));
    setAppliedVoucher(null);
    setVoucherInput('');
    setVoucherError(null);
    triggerToast({
      type: 'info',
      message: 'Đã xóa toàn bộ sân trong danh sách chọn!',
    });
  };

  // Đổi thời lượng thi đấu cho từng sân trong giỏ (30, 60, 90, 120 phút)
  const handleChangeCartCourtDuration = (cartId: string, durationMin: number) => {
    setCartCourts((prev) => {
      const updated = prev.map((item) => {
        if (item.id !== cartId) return item;
        const endTime = addMinutesToTime(item.slot.start, durationMin);
        const donGia = Number(item.san.don_gia_phut) || 5000;
        const giaTien = durationMin * donGia;

        return {
          ...item,
          durationMin,
          gioKetThuc: endTime,
          giaTien,
          // Giữ nguyên holdSlotKeys (tối đa 2 tiếng đã khóa) để không bị nhả các ô còn lại khi khách thử chọn 30p hoặc 60p
          holdSlotKeys: item.holdSlotKeys,
        };
      });

      return updated;
    });
  };

  // Xóa 1 sân khỏi giỏ
  const handleRemoveCartCourt = (cartId: string) => {
    const updated = cartCourts.filter((item) => item.id !== cartId);
    setCartCourts(updated);
    const remainingHoldKeys = updated.flatMap((item) => item.holdSlotKeys);

    if (updated.length === 0 || remainingHoldKeys.length === 0) {
      socketRef.current?.emit('unlock_all');
      setMyLockedSlotIds([]);
      setHoldSecondsLeft(600);
      setIsMultiBookingModalOpen(false);
      setBookingForm((p) => ({ ...p, dich_vu_chon: {}, ghi_chu: '' }));
      setAppliedVoucher(null);
      setVoucherInput('');
      setVoucherError(null);
    } else {
      socketRef.current?.emit('lock_slots', remainingHoldKeys);
      setMyLockedSlotIds(remainingHoldKeys);
    }
  };

  // Tổng tiền sân trong giỏ
  const tongTienSanCart = useMemo(() => {
    return cartCourts.reduce((sum, item) => sum + item.giaTien, 0);
  }, [cartCourts]);

  // Tiền dịch vụ chọn kèm
  const tongTienDichVuCart = useMemo(() => {
    return Object.entries(bookingForm.dich_vu_chon).reduce((sum, [dvId, qty]) => {
      const dv = dichVuList.find((d) => d.id === Number(dvId));
      return sum + (dv ? dv.don_gia * qty : 0);
    }, 0);
  }, [bookingForm.dich_vu_chon, dichVuList]);

  // Tổng tiền đơn nhiều sân và tiền cọc 30%
  const tongTienDonCartGoc = tongTienSanCart + tongTienDichVuCart;
  const tienGiamVoucherCart = useMemo(() => {
    if (!appliedVoucher) return 0;
    if (appliedVoucher.loai_giam === 'PHAN_TRAM') {
      let giam = Math.round(tongTienDonCartGoc * (appliedVoucher.gia_tri_giam / 100));
      if (appliedVoucher.giam_toi_da && giam > appliedVoucher.giam_toi_da) {
        giam = appliedVoucher.giam_toi_da;
      }
      return giam;
    } else {
      return Math.min(tongTienDonCartGoc, appliedVoucher.gia_tri_giam);
    }
  }, [appliedVoucher, tongTienDonCartGoc]);

  const tongTienDonCart = Math.max(0, tongTienDonCartGoc - tienGiamVoucherCart);
  const tienCocCart = Math.round(tongTienDonCart * 0.3);

  // Tạo thanh toán PayOS cho giỏ sân (1 sân hoặc nhiều sân)
  const handleCreateMultiPayOSPayment = async () => {
    if (cartCourts.length === 0) return;

    const hoTenKhach = bookingForm.ho_ten || currentUser?.ho_ten || 'Khách hàng Sport247';
    const sdtKhach = bookingForm.so_dien_thoai || currentUser?.so_dien_thoai || '0816344504';

    setIsCreatingPayOS(true);
    try {
      const isDeposit = bookingForm.loai_thanh_toan === 'DAT_COC';
      const thanhToanAmount = isDeposit ? tienCocCart : tongTienDonCart;

      const danhSachSanPayload = cartCourts.map((item) => ({
        ma_san: item.san.id,
        ngay_da: item.ngay_da,
        gio_bat_dau: item.slot.start,
        gio_ket_thuc: item.gioKetThuc,
        tien_san: item.giaTien,
      }));

      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/tao-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ma_nguoi_dung: currentUser?.id || null,
          ho_ten: hoTenKhach,
          so_dien_thoai: sdtKhach,
          amount: thanhToanAmount,
          tong_tien: tongTienDonCart,
          loai_thanh_toan: isDeposit ? 'DAT_COC' : 'TRA_HET',
          ghi_chu: bookingForm.ghi_chu || null,
          danh_sach_san: danhSachSanPayload,
          dich_vu_chon: bookingForm.dich_vu_chon,
          ma_voucher: appliedVoucher?.ma_code || undefined,
          tien_giam_gia: tienGiamVoucherCart || 0,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        triggerToast({
          type: 'error',
          message: data.message || 'Lỗi khi khởi tạo đơn thanh toán VietQR!',
        });
        setIsCreatingPayOS(false);
        return;
      }

      setPayOSData({
        ...data.data,
        ma_don_dat: data.data.ma_don_dat,
        ten_san: cartCourts.length > 1 ? `Nhiều sân (${cartCourts.length} sân)` : cartCourts[0].san.ten_san,
        loai_thanh_toan: isDeposit ? 'DAT_COC' : 'TRA_HET',
      });
      setBookingStep('QR');
      setMultiBookingStep('QR');
      setIsMultiBookingModalOpen(true);
      setSelectedSlot(null);
    } catch (err) {
      console.error('Lỗi khi tạo thanh toán PayOS nhiều sân:', err);
      triggerToast({
        type: 'error',
        message: 'Lỗi kết nối đến máy chủ thanh toán!',
      });
    } finally {
      setIsCreatingPayOS(false);
    }
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 1]: KHÁCH HÀNG CHỌN Ô SLOT TRÊN MA TRẬN LỊCH SÂN
  // - Kiểm tra đăng nhập, kiểm tra slot quá khứ, kiểm tra xung đột với đơn đã đặt
  // - Phát sự kiện Socket.io 'lock_slots' để khóa ô thời gian thực, chống xung đột (race condition)
  // - Mở Modal Đặt Sân ở bước chọn thời lượng ('DURATION')
  // ===================================================================================
  const handleSlotClick = (san: SanBong, slot: { start: string; end: string; label: string }) => {
    // 0. Kiểm tra nếu khung giờ đã trôi qua -> Không cho chọn
    if (isSlotInThePast(slot.start)) {
      triggerToast({
        type: 'error',
        message: `Khung giờ ${slot.label} ngày hôm nay đã trôi qua. Vui lòng chọn khung giờ khác!`,
      });
      return;
    }

    // 0.1 Kiểm tra nếu người dùng chưa đăng nhập -> Tự động bật Modal Đăng Nhập
    if (!currentUser) {
      triggerToast({
        type: 'info',
        message: 'Vui lòng đăng nhập tài khoản để thực hiện đặt sân bóng!',
      });
      setLoginInitialRegister(false);
      setIsLoginModalOpen(true);
      return;
    }

    // QUY TRÌNH ĐẶT SÂN ĐỒNG NHẤT: ĐẶT 1 SÂN HOẶC NHIỀU SÂN ĐỀU DÙNG CHUNG GIAO DIỆN GIỎ HÀNG
    // Hỗ trợ chọn cùng 1 sân ở nhiều ngày khác nhau.
    // Trong cùng một ngày thi đấu: Mỗi sân chọn 1 ca và tùy chỉnh thời lượng (60p, 90p, 120p) trong giỏ hàng.
    const existingCourtOnSameDay = cartCourts.find(
      (item) => item.san.id === san.id && item.ngay_da === filterNgayDa
    );
    if (existingCourtOnSameDay) {
      const isClickingHeldSlot = existingCourtOnSameDay.holdSlotKeys.includes(`${filterNgayDa}_${san.id}_${slot.start}`);
      if (isClickingHeldSlot) {
        // Bấm vào chính ô đang giữ chỗ của ngày này -> Mở lại giỏ sân
        setMultiBookingStep('CART');
        setIsMultiBookingModalOpen(true);
        return;
      }
      // Bấm vào ô khác của cùng sân trong cùng ngày -> Thông báo rõ ràng cho khách
      triggerToast({
        type: 'info',
        message: `Sân "${san.ten_san}" đã có ca đặt (${existingCourtOnSameDay.slot.start} - ${existingCourtOnSameDay.gioKetThuc}) trong ngày ${formatDateDMY(filterNgayDa)}. Quý khách có thể đổi sang ngày khác để đặt tiếp sân này!`,
      });
      return;
    }

    const cartItemId = `${san.id}_${slot.start}_${filterNgayDa}`;

    // Tìm các ô liên tiếp trống tối đa 2 tiếng (2 ca x 60p = 120 phút)
    // Nếu trống không có người nào đang chọn và đã đặt
    const holdSlotKeys: string[] = [];
    for (let i = 0; i < 2; i++) {
      const curTime = addMinutesToTime(slot.start, i * 60);
      const [h] = curTime.split(':').map(Number);
      if (h >= 24) break;

      // Kiểm tra ô trong quá khứ
      if (isSlotInThePast(curTime)) {
        if (i === 0) {
          triggerToast({
            type: 'error',
            message: `Khung giờ ${slot.label} (${slot.start}) ngày hôm nay đã trôi qua. Vui lòng chọn khung giờ khác!`,
          });
          return;
        }
        break;
      }

      // Kiểm tra xung đột với đơn đã đặt trong CSDL
      const slotData = gridSlots[`${san.id}_${curTime}`];
      if (slotData && slotData.trang_thai !== 'TRONG') {
        if (i === 0) {
          triggerToast({
            type: 'error',
            message: `Khung giờ ${slot.label} (${slot.start}) của ${san.ten_san} đã được đặt!`,
          });
          return;
        }
        break;
      }

      // Kiểm tra khách khác đang giữ chỗ Real-time
      const curSlotKey = `${filterNgayDa}_${san.id}_${curTime}`;
      if (lockedSlots.includes(curSlotKey) && !myLockedSlotIds.includes(curSlotKey)) {
        if (i === 0) {
          triggerToast({
            type: 'info',
            message: `Khung giờ ${slot.label} (${slot.start}) của ${san.ten_san} đang có người khác chọn!`,
          });
          return;
        }
        break;
      }

      holdSlotKeys.push(curSlotKey);
    }

    if (holdSlotKeys.length === 0) {
      triggerToast({
        type: 'error',
        message: `Khung giờ ${slot.label} (${slot.start}) không khả dụng!`,
      });
      return;
    }

    const initialDuration = 60; // Mặc định 60 phút (1 ca trọn vẹn)
    const initialEndTime = addMinutesToTime(slot.start, initialDuration);
    const donGiaPhut = Number(san.don_gia_phut) || 5000;
    const giaTien = initialDuration * donGiaPhut;

    const newItem: CartCourtItem = {
      id: cartItemId,
      san,
      slot,
      ngay_da: filterNgayDa,
      durationMin: initialDuration,
      gioKetThuc: initialEndTime,
      giaTien,
      holdSlotKeys,
    };

    const newCart = [...cartCourts, newItem];
    if (cartCourts.length === 0) {
      setHoldSecondsLeft(600);
      setAppliedVoucher(null);
      setVoucherInput('');
      setVoucherError(null);
    }
    setCartCourts(newCart);

    const allHoldKeys = newCart.flatMap((item) => item.holdSlotKeys);
    socketRef.current?.emit('lock_slots', allHoldKeys);
    setMyLockedSlotIds(allHoldKeys);

    // Điền sẵn thông tin người đặt từ currentUser; nếu bắt đầu đơn mới thì reset dịch vụ & ghi chú cũ
    setBookingForm((p) => ({
      ...p,
      ho_ten: currentUser?.ho_ten || p.ho_ten || 'Khách hàng Sport247',
      so_dien_thoai: currentUser?.so_dien_thoai || p.so_dien_thoai || '0816344504',
      ...(cartCourts.length === 0 ? { dich_vu_chon: {}, ghi_chu: '' } : {}),
    }));

    // Bật ngay giao diện giỏ hàng xác nhận đặt sân (dù đặt 1 sân hay nhiều sân)
    setMultiBookingStep('CART');
    setIsMultiBookingModalOpen(true);
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 2]: CHỌN THỜI LƯỢNG ĐÁ (30p, 60p, 90p, 120p,...)
  // - Khi khách 2 chọn bất kỳ ô thời gian nào trong mục lựa chọn:
  // - VẪN TIẾP TỤC KHÓA TẤT CẢ NHỮNG Ô THỜI GIAN MÀ KHÁCH 2 CÓ THỂ MUA TRONG MỤC LỰA CHỌN
  //   trên giao diện khách 1 (không rút gọn danh sách làm nhả các ô còn lại ra ma trận)
  // ===================================================================================
  const handleSelectDuration = (durationMin: number) => {
    if (!selectedSlot) return;
    if (checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, durationMin)) {
      triggerToast({
        type: 'error',
        message: `Khung giờ ${selectedSlot.slot.start} với thời lượng ${durationMin} phút bị trùng với lịch đã đặt hoặc khung giờ đang có khách giữ chỗ! Vui lòng chọn thời lượng khác.`,
      });
      return;
    }
    const newEndTime = addMinutesToTime(selectedSlot.slot.start, durationMin);
    const donGiaPhut = Number(selectedSlot.san.don_gia_phut) || 5000;
    const newGiaTien = durationMin * donGiaPhut;

    // QUAN TRỌNG: Dù khách 2 chọn ô thời gian nào (30p, 60p, 90p, 120p),
    // bên giao diện khách 1 VẪN PHẢI KHÓA TẤT CẢ những ô thời gian mà khách 2 có thể mua trong mục lựa chọn.
    // Không được rút gọn danh sách khóa chỉ còn ô của thời lượng đang chọn để tránh khách khác cướp slot!
    const activeHoldKeys = (selectedSlot.holdSlotKeys && selectedSlot.holdSlotKeys.length > 0)
      ? selectedSlot.holdSlotKeys
      : myLockedSlotIds;

    socketRef.current?.emit('lock_slots', activeHoldKeys);
    setMyLockedSlotIds(activeHoldKeys);

    setSelectedSlot({
      ...selectedSlot,
      durationMin,
      gioKetThuc: newEndTime,
      giaTien: newGiaTien,
    });
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 3]: CHỌN DỊCH VỤ ĐI KÈM & TỰ ĐỘNG TÍNH TIỀN
  // - Cho phép chọn nước uống, áo bib, trọng tài, bóng thi đấu
  // - Tự động tính: Tổng tiền = Tiền sân + Tiền dịch vụ; Tiền thanh toán = 30% (Cọc) hoặc 100%
  // ===================================================================================
  const handleQuantityChange = (dichVuId: number, delta: number) => {
    setBookingForm((prev) => {
      const current = prev.dich_vu_chon[dichVuId] || 0;
      const next = Math.max(0, current + delta);
      const updated = { ...prev.dich_vu_chon };
      if (next === 0) {
        delete updated[dichVuId];
      } else {
        updated[dichVuId] = next;
      }
      return { ...prev, dich_vu_chon: updated };
    });
  };

  // Tính toán tổng tiền: Tiền sân + Tiền dịch vụ - Giảm giá Voucher
  const { tongTienDichVu, tongTienDonGoc, tienGiamVoucher, tongTienDon, soTienThanhToan } = useMemo(() => {
    if (!selectedSlot) return { tongTienDichVu: 0, tongTienDonGoc: 0, tienGiamVoucher: 0, tongTienDon: 0, soTienThanhToan: 0 };

    let tienDv = 0;
    Object.entries(bookingForm.dich_vu_chon).forEach(([dvId, qty]) => {
      const dv = dichVuList.find((d) => d.id === Number(dvId));
      if (dv) {
        tienDv += dv.don_gia * qty;
      }
    });

    const tienSan = selectedSlot.giaTien;
    const tongGoc = tienSan + tienDv;

    let giam = 0;
    if (appliedVoucher) {
      if (appliedVoucher.loai_giam === 'PHAN_TRAM') {
        giam = Math.round(tongGoc * (appliedVoucher.gia_tri_giam / 100));
        if (appliedVoucher.giam_toi_da && giam > appliedVoucher.giam_toi_da) {
          giam = appliedVoucher.giam_toi_da;
        }
      } else {
        giam = Math.min(tongGoc, appliedVoucher.gia_tri_giam);
      }
    }

    const tongSauGiam = Math.max(0, tongGoc - giam);
    const thanhToan = bookingForm.loai_thanh_toan === 'DAT_COC' ? Math.round(tongSauGiam * 0.3) : tongSauGiam;

    return {
      tongTienDichVu: tienDv,
      tongTienDonGoc: tongGoc,
      tienGiamVoucher: giam,
      tongTienDon: tongSauGiam,
      soTienThanhToan: thanhToan,
    };
  }, [selectedSlot, bookingForm.dich_vu_chon, bookingForm.loai_thanh_toan, dichVuList, appliedVoucher]);

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 4]: XÁC NHẬN THỜI LƯỢNG & CHUYỂN SANG NHẬP THÔNG TIN KHÁCH
  // - Kiểm tra lại xung đột khung giờ đá với các đơn khác trong ngày
  // - Tiếp tục duy trì khóa toàn bộ các ô thời gian mà khách 2 có thể mua trong suốt phiên đặt
  //   để đảm bảo an toàn tuyệt đối, chống xung đột cướp slot
  // ===================================================================================
  const handleProceedToInfo = () => {
    if (!selectedSlot) return;
    if (checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, selectedSlot.durationMin)) {
      triggerToast({
        type: 'error',
        message: 'Khung giờ bạn chọn bị trùng với lịch đã đặt hoặc có khách giữ chỗ. Vui lòng chọn thời lượng khác!',
      });
      return;
    }

    // Duy trì khóa toàn bộ các ô thời gian khả dụng trong suốt phiên đặt
    const activeHoldKeys = (selectedSlot.holdSlotKeys && selectedSlot.holdSlotKeys.length > 0)
      ? selectedSlot.holdSlotKeys
      : myLockedSlotIds;
    socketRef.current?.emit('lock_slots', activeHoldKeys);
    setMyLockedSlotIds(activeHoldKeys);

    setBookingStep('INFO');
  };

  // ===================================================================================
  // [LUỒNG ĐẶT LỊCH ONLINE - BƯỚC 5]: TẠO ĐƠN TẠM THỜI VÀ SINH MÃ THANH TOÁN VIETQR PAYOS (MB BANK)
  // - Gửi POST /api/thanh-toan/payos/tao-link kèm dữ liệu đặt sân và số tiền thanh toán (cọc 30% hoặc 100%)
  // - Backend chạy Stored Procedure sp_DatSan lưu đơn tạm trạng thái 'CHO_THANH_TOAN'
  // - Backend gọi PayOS SDK sinh mã VietQR động chứa số tài khoản MB Bank + số tiền chuẩn xác
  // - Frontend chuyển sang Bước 3 ('QR') hiển thị mã VietQR kèm đếm ngược 10 phút
  // ===================================================================================
  const handleProceedToQR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;

    const hoTen = (bookingForm.ho_ten || currentUser?.ho_ten || '').trim();
    if (!hoTen) {
      triggerToast({
        type: 'error',
        message: 'Không tìm thấy Họ tên người đặt! Vui lòng đăng nhập lại.',
      });
      return;
    }
    const soDienThoai = (bookingForm.so_dien_thoai || currentUser?.so_dien_thoai || '').trim();

    setIsCreatingPayOS(true);
    setIsPaymentSuccess(false);

    try {
      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/tao-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          bookingData: {
            ma_san: selectedSlot.san.id,
            ngay_da: filterNgayDa,
            gio_bat_dau: selectedSlot.slot.start,
            gio_ket_thuc: selectedSlot.gioKetThuc,
            tien_san: selectedSlot.giaTien,
            tong_tien: tongTienDon,
            ghi_chu: bookingForm.ghi_chu || null,
            dich_vu_chon: bookingForm.dich_vu_chon || {},
            ho_ten: hoTen,
            so_dien_thoai: soDienThoai,
            ma_nguoi_dung: currentUser?.id || undefined,
            email: currentUser?.email || undefined,
            ma_voucher: appliedVoucher?.ma_code || undefined,
            tien_giam_gia: tienGiamVoucher || 0,
          },
          so_tien: soTienThanhToan,
          loai_thanh_toan: bookingForm.loai_thanh_toan,
          ma_voucher: appliedVoucher?.ma_code || undefined,
          tien_giam_gia: tienGiamVoucher || 0,
          ho_ten: hoTen,
          so_dien_thoai: soDienThoai,
          ma_nguoi_dung: currentUser?.id || undefined,
          email: currentUser?.email || undefined,
        }),
      });

      const data = await res.json();

      if (data.success && data.data) {
        setPayOSData(data.data);
        setBookingStep('QR');
      } else {
        triggerToast({
          type: 'error',
          message: data.message || 'Không thể tạo mã VietQR PayOS MB Bank!',
        });
      }
    } catch (err) {
      console.error('Lỗi khi tạo thanh toán PayOS:', err);
      triggerToast({
        type: 'error',
        message: 'Lỗi kết nối đến máy chủ thanh toán PayOS!',
      });
    } finally {
      setIsCreatingPayOS(false);
    }
  };


  // Xử lý gửi đơn đặt sân LƯU TRỰC TIẾP VÀO SQL SERVER (Stored Procedure sp_DatSan)
  const handleConfirmPayment = async () => {
    if (!selectedSlot) return;

    setIsSubmitting(true);

    try {
      // Gửi yêu cầu POST lên API Backend Express -> Thực thi lưu vào SQL Server
      const res = await fetch(`${API_BASE_URL}/dat-san`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ma_nguoi_dung: currentUser?.id || null,
          ho_ten: bookingForm.ho_ten,
          so_dien_thoai: bookingForm.so_dien_thoai,
          ma_san: selectedSlot.san.id,
          ngay_da: filterNgayDa,
          gio_bat_dau: selectedSlot.slot.start,
          gio_ket_thuc: selectedSlot.gioKetThuc,
          tien_san: selectedSlot.giaTien,
          tong_tien: tongTienDon,
          phuong_thuc: 'CHUYEN_KHOAN',
          loai_thanh_toan: bookingForm.loai_thanh_toan,
          trang_thai: bookingForm.loai_thanh_toan === 'DAT_COC' ? 'DA_COC' : 'DA_THANH_TOAN',
          ghi_chu: bookingForm.ghi_chu || null,
          dich_vu_chon: bookingForm.dich_vu_chon || {},
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        triggerToast({
          type: 'error',
          message: data.message || '⚠️ Lỗi khi lưu đơn đặt sân vào CSDL!',
        });
        setIsSubmitting(false);
        return;
      }

      // Đặt sân thành công -> Tải lại lịch sân & tồn kho dịch vụ trực tiếp từ CSDL SQL Server
      await Promise.all([
        fetchLichSan(filterNgayDa, sanBongList),
        fetchDichVu()
      ]);

      // Giải phóng toàn bộ các ô giữ chỗ Real-time trên Socket và thông báo tới POS / Management System
      socketRef.current?.emit('unlock_all');
      socketRef.current?.emit('booking_updated', {
        ma_don_dat: data.data?.id,
        ten_khach_hang: bookingForm.ho_ten,
        ngay_da: filterNgayDa
      });
      setMyLockedSlotIds([]);

      setIsSubmitting(false);
      setSelectedSlot(null);
      setBookingStep('DURATION');

      triggerToast({
        type: 'success',
        message: `🎉 Đặt sân ${selectedSlot.san.ten_san} (${selectedSlot.slot.start} - ${selectedSlot.gioKetThuc}) thành công cho khách ${bookingForm.ho_ten}! Các ô giờ đã chuyển sang màu đỏ.`,
      });
    } catch (err) {
      console.error('Lỗi khi gửi đơn đặt sân lên SQL Server:', err);
      triggerToast({
        type: 'error',
        message: '❌ Không thể kết nối đến máy chủ Backend SQL Server để lưu đơn đặt!',
      });
      setIsSubmitting(false);
    }
  };

  // Xử lý Đăng xuất
  const handleLogout = () => {
    // 1. Giải phóng toàn bộ các ô giữ chỗ trên Real-time Socket Server
    try {
      socketRef.current?.emit('unlock_all');
    } catch (e) {
      console.warn('Lỗi khi unlock socket:', e);
    }

    // 2. Xóa sạch giỏ sân và trạng thái giữ chỗ
    setCartCourts([]);
    setMyLockedSlotIds([]);
    setHoldSecondsLeft(600);
    setIsCartBarCollapsed(true);

    // 3. Đóng và reset toàn bộ các Modal đặt sân & thanh toán
    setIsMultiBookingModalOpen(false);
    setMultiBookingStep('CART');
    setMultiPayOSData(null);
    setSelectedSlot(null);
    setBookingStep('DURATION');
    setPayOSData(null);
    setIsPaymentSuccess(false);

    // 4. Xóa thông tin form đặt sân
    setBookingForm({
      ho_ten: '',
      so_dien_thoai: '',
      ghi_chu: '',
      loai_thanh_toan: 'DAT_COC',
      dich_vu_chon: {},
    });

    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
    // 5. Xóa thông tin phiên đăng nhập
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('token');
    localStorage.removeItem('soccer_current_user');
    setCurrentUser(null);
    setUserDropdownOpen(false);
    setIsProfileModalOpen(false);
    setIsLogoutConfirmOpen(false);

    // 6. Phát sự kiện đăng xuất cho toàn bộ ứng dụng
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('app:logout'));
    }

    triggerToast({ type: 'info', message: 'Đã đăng xuất tài khoản và giải phóng giỏ sân thành công.' });
  };


  return {
    syncOrders,
    tienGiamVoucher,
    tongTienDonGoc,
    tongTienDon,
    soTienThanhToan,
    tongTienDichVu,
    router,
    socketRef,
    userDropdownRef,
    courtFilterDropdownRef,
    isCourtFilterOpen,
    setIsCourtFilterOpen,
    lockedSlots,
    setLockedSlots,
    myLockedSlotIds,
    setMyLockedSlotIds,
    myLockedSlotId,
    isCartBarCollapsed,
    setIsCartBarCollapsed,
    loaiSanList,
    setLoaiSanList,
    sanBongList,
    setSanBongList,
    dichVuList,
    setDichVuList,
    rawBookings,
    setRawBookings,
    gridSlots,
    setGridSlots,
    isLoadingData,
    setIsLoadingData,
    banners,
    setBanners,
    currentBannerIndex,
    setCurrentBannerIndex,
    isBannerMuted,
    setIsBannerMuted,
    bannerProgress,
    setBannerProgress,
    bannerVideoRef,
    currentUser,
    setCurrentUser,
    userDropdownOpen,
    setUserDropdownOpen,
    isProfileModalOpen,
    setIsProfileModalOpen,
    isLogoutConfirmOpen,
    setIsLogoutConfirmOpen,
    isLoginModalOpen,
    setIsLoginModalOpen,
    loginInitialRegister,
    setLoginInitialRegister,
    selectedFacilityDetailId,
    setSelectedFacilityDetailId,
    isFacilityDetailModalOpen,
    setIsFacilityDetailModalOpen,
    searchCourtName,
    setSearchCourtName,
    isUserAdmin,
    isUserChuSan,
    isUserChuSanOrAdmin,
    isUserStaffOrAdmin,
    isPosLockedByPkg,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    aboutSocial,
    setAboutSocial,
    isZaloModalOpen,
    setIsZaloModalOpen,
    copiedZaloPhone,
    setCopiedZaloPhone,
    loadAboutSocial,
    selectedCoSoFilter,
    setSelectedCoSoFilter,
    filterLoaiSan,
    setFilterLoaiSan,
    filterSanId,
    setFilterSanId,
    filterNgayDa,
    setFilterNgayDa,
    filterKhungGio,
    setFilterKhungGio,
    selectedCategory,
    setSelectedCategory,
    filterBuoi,
    setFilterBuoi,
    bookingViewMode,
    setBookingViewMode,
    calendarSubMode,
    setCalendarSubMode,
    calendarSelectedCourtId,
    setCalendarSelectedCourtId,
    showNightSlots,
    setShowNightSlots,
    onlyShowEmptySlots,
    setOnlyShowEmptySlots,
    isSearchingNextSlot,
    setIsSearchingNextSlot,
    calendarScrollRef,
    currentTimeMinutes,
    setCurrentTimeMinutes,
    handleSelectCategory,
    handleCloseCategoryModal,
    timeSlotsList,
    setTimeSlotsList,
    isMultiBookingMode,
    setIsMultiBookingMode,
    cartCourts,
    setCartCourts,
    isMultiBookingModalOpen,
    setIsMultiBookingModalOpen,
    multiBookingStep,
    setMultiBookingStep,
    multiPayOSData,
    setMultiPayOSData,
    holdSecondsLeft,
    setHoldSecondsLeft,
    selectedSlot,
    setSelectedSlot,
    bookingStep,
    setBookingStep,
    bookingForm,
    setBookingForm,
    isSubmitting,
    setIsSubmitting,
    toastMessage,
    setToastMessage,
    voucherList,
    setVoucherList,
    isVoucherModalOpen,
    setIsVoucherModalOpen,
    voucherInput,
    setVoucherInput,
    appliedVoucher,
    setAppliedVoucher,
    voucherError,
    setVoucherError,
    isValidatingVoucher,
    setIsValidatingVoucher,
    payOSData,
    setPayOSData,
    isCreatingPayOS,
    setIsCreatingPayOS,
    isPaymentSuccess,
    setIsPaymentSuccess,
    successCountdown,
    setSuccessCountdown,
    successTimerRef,
    countdownIntervalRef,
    isCheckingPayOS,
    setIsCheckingPayOS,
    copiedField,
    setCopiedField,
    qrModalAlert,
    setQrModalAlert,
    triggerToast,
    formatCountdown,
    syncCurrentUser,
    fetchLoaiSan,
    fetchSanBong,
    fetchKhungGio,
    fetchDichVu,
    fetchLichSan,
    fetchBanners,
    fetchVouchers,
    getVoucherStatus,
    handleSelectVoucher,
    handleApplyVoucherInput,
    handleRemoveVoucher,
    handleNextBanner,
    handlePrevBanner,
    handleCopyText,
    handleDownloadQRCode,
    handlePaymentSuccessAction,
    handleCloseSuccessModal,
    checkPayOSStatus,
    handleCloseBookingModal,
    availableSanOptions,
    handleLoaiSanChange,
    filteredSanList,
    isSlotInThePast,
    filteredTimeSlots,
    displayTimeSlots,
    CALENDAR_ROW_HEIGHT,
    isViewingToday,
    calendarDisplaySlots,
    isCurrentTimeSlot,
    courtsToRenderInCalendar,
    calendarLineTopPx,
    scrollToCurrentTime,
    handleFindNextAvailableSlot,
    checkConflictForSan,
    handleSearchAvailableSlots,
    handleClearCart,
    handleChangeCartCourtDuration,
    handleRemoveCartCourt,
    tongTienSanCart,
    tongTienDichVuCart,
    tongTienDonCartGoc,
    tienGiamVoucherCart,
    tongTienDonCart,
    tienCocCart,
    handleCreateMultiPayOSPayment,
    handleSlotClick,
    handleSelectDuration,
    handleQuantityChange,
    handleProceedToInfo,
    handleProceedToQR,
    handleConfirmPayment,
    handleLogout,
    isDarkMode,
    setIsDarkMode,
    toggleTheme
  };
}

export type HomePageCtx = ReturnType<typeof useHomePage>;
