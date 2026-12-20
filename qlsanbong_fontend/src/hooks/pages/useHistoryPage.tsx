"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAppTheme } from '@/hooks/useAppTheme';
import { io, Socket } from 'socket.io-client';
import { downloadOrderInvoicePdf } from '@/utils/exportInvoicePdf';
import {
  History as HistoryIcon,
  Calendar,
  Clock,
  ArrowLeft,
  Receipt,
  CheckCircle2,
  Clock3,
  TrendingUp,
  CreditCard,
  Coffee,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  Plus,
  Minus,
  X,
  QrCode,
  Copy,
  Download,
  Check,
  ChevronRight,
  Sparkles,
  ExternalLink,
  DollarSign,
  Eye,
  FileText,
  Sun,
  Moon,
  Lock,
  XCircle,
  Landmark,
  CalendarClock,
  RotateCcw,
  Filter,
  ArrowLeftRight,
  ArrowRight,
  Search,
  ChevronDown,
  Ban,
  Menu,
  Building2,
  MapPin,
  Star
} from 'lucide-react';

// 1. Định nghĩa Interface đơn đặt sân lấy từ CSDL SQL Server
export interface IDonDatSan {
  id: number;
  ma_don: string;
  ma_san: number;
  ma_co_so?: number;
  ten_co_so?: string;
  dia_chi_co_so?: string;
  ten_san: string;
  ten_loai?: string;
  ngay_da: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  tien_san: number;
  tong_tien: number;
  phuong_thuc: string;
  ghi_chu?: string;
  trang_thai: string;
  ngay_tao?: string;
  ten_khach_hang?: string;
  sdt_khach_hang?: string;
  tien_coc?: number;
  tien_da_nhan?: number;
  tien_thieu?: number;
  trang_thai_hoan?: string;
  so_tien_hoan?: number;
  ty_le_hoan?: number;
  ten_ngan_hang?: string;
  so_tai_khoan?: string;
  ten_chu_tai_khoan?: string;
  ngay_chuyen_khoan?: string;
  da_doi_san?: number;
  so_lan_doi?: number;
  ten_san_cu?: string;
  ngay_da_cu?: string;
  ngay_da_cu_dmy?: string;
  gio_bat_dau_cu?: string;
  gio_ket_thuc_cu?: string;
  tien_san_cu?: number;
  chenh_lech_doi_san?: number;
  ngay_doi_san?: string;
  ly_do_doi_san?: string;
  da_danh_gia?: number | boolean;
  danh_gia_id?: number | null;
  danh_gia_so_sao?: number | null;
  danh_gia_noi_dung?: string | null;
  chi_tiet_dich_vu?: Array<{
    ma_dich_vu: number;
    ten_dich_vu: string;
    don_vi_tinh?: string;
    so_luong: number;
    don_gia?: number;
    tongtien_dichvu: number;
  }>;
}

// Interface Mặt hàng Dịch vụ
export interface IDichVuItem {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
}

// Interface Dữ liệu trả về từ Cổng thanh toán PayOS (MB Bank VietQR)
export interface PayOSData {
  orderCode: number;
  ma_don_dat?: number;
  amount: number;
  description: string;
  accountNumber: string;
  accountName: string;
  bin: string;
  bankName: string;
  checkoutUrl?: string;
  qrCode?: string;
  paymentLinkId?: string;
  status?: string;
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
// Cấu hình URL Socket.io Real-time (Tự động suy ra từ API_BASE_URL nếu không cấu hình riêng)
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://localhost:5000');

// Hàm chuẩn hóa chuỗi sang IN HOA KHÔNG DẤU theo chuẩn thông tin chuyển khoản ngân hàng
export const toUpperCaseNoAccents = (str: string): string => {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase();
};

// Helper theme icon & phụ đề cho từng loại sân
export const getSportTheme = (name: string, moTa?: string | null, customIcon?: string | null) => {
  const c = (customIcon || '').trim().toLowerCase();
  let resolvedIcon: string | null = null;
  if (c === 'pickleball') resolvedIcon = '🏓';
  else if (c === 'bong-da' || c === 'soccer' || c === 'football') resolvedIcon = '⚽';
  else if (c === 'quan-vot' || c === 'tennis') resolvedIcon = '🎾';
  else if (c === 'cau-long' || c === 'badminton') resolvedIcon = '🏸';
  else if (c === 'bong-ro' || c === 'basketball') resolvedIcon = '🏀';
  else if (c === 'bong-ban' || c === 'table-tennis' || c === 'ping-pong') resolvedIcon = '🏓';
  else if (c === 'bong-chuyen' || c === 'volleyball') resolvedIcon = '🏐';
  else if (customIcon && customIcon.trim() && !customIcon.includes('?') && !customIcon.includes('đŸ') && !customIcon.includes('â')) {
    resolvedIcon = customIcon.trim();
  }

  if (resolvedIcon) {
    return { icon: resolvedIcon, subtitle: moTa || '' };
  }

  const n = (name || '')
    .toLowerCase()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (n.includes('bong da') || n.includes('san 5') || n.includes('san 7') || n.includes('san 11') || n.includes('mini') || n.includes('futsal')) {
    return { icon: '⚽', subtitle: moTa || '' };
  }
  if (n.includes('cau long') || n.includes('badminton')) {
    return { icon: '🏸', subtitle: moTa || '' };
  }
  if (n.includes('pickleball')) {
    return { icon: '🏓', subtitle: moTa || '' };
  }
  if (n.includes('quan vot') || n.includes('tennis')) {
    return { icon: '🎾', subtitle: moTa || '' };
  }
  if (n.includes('bong ro') || n.includes('basketball')) {
    return { icon: '🏀', subtitle: moTa || '' };
  }
  if (n.includes('bong chuyen') || n.includes('volleyball')) {
    return { icon: '🏐', subtitle: moTa || '' };
  }
  if (n.includes('bong ban') || n.includes('table tennis') || n.includes('ping pong')) {
    return { icon: '🏓', subtitle: moTa || '' };
  }
  return { icon: '🏟️', subtitle: moTa || '' };
};

// Helper cộng thêm phút vào chuỗi giờ (HH:mm)
export const addMinutesToTime = (timeStr: string, minutes: number): string => {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const total = (h || 0) * 60 + (m || 0) + minutes;
  const newH = Math.floor(total / 60) % 24;
  const newM = total % 60;
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
};

// Helper tính số phút giữa 2 mốc giờ
export const calculateMinutesBetween = (start: string, end: string): number => {
  if (!start || !end) return 60;
  const [h1, m1] = start.split(':').map(Number);
  const [h2, m2] = end.split(':').map(Number);
  const total1 = (h1 || 0) * 60 + (m1 || 0);
  const total2 = (h2 || 0) * 60 + (m2 || 0);
  return Math.max(30, total2 - total1);
};

// Helper lấy chuỗi YYYY-MM-DD từ đối tượng Date theo giờ địa phương
export const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Format ngày DD/MM/YYYY
export const formatDateDMY = (dateStr: string) => {
  if (!dateStr) return '';
  const cleanStr = String(dateStr).split('T')[0].split(' ')[0];
  const parts = cleanStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
};

// Format tiền tệ VNĐ
export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount || 0);
};

// =========================================================================
// COMPONENT DROPDOWN CHỌN NGÂN HÀNG THƯƠNG MẠI (SẮP XẾP CHỮ CÁI A - Z & TÌM KIẾM)
// =========================================================================
export interface BankItem {
  id?: number;
  code: string;
  shortName: string;
  name: string;
  logo?: string;
}

export interface BankSelectDropdownProps {
  value: string;
  onChange: (value: string) => void;
  banks: BankItem[];
  isDarkMode: boolean;
  cashLabel?: string;
  placeholder?: string;
  showCashOption?: boolean;
}

export const BankSelectDropdown: React.FC<BankSelectDropdownProps> = ({
  value,
  onChange,
  banks,
  isDarkMode,
  cashLabel = 'Nhận tiền mặt tại quầy',
  placeholder = 'Chọn phương thức nhận tiền...',
  showCashOption = true
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sắp xếp danh sách ngân hàng theo thứ tự bảng chữ cái A - Z theo tên viết tắt (shortName)
  const sortedBanks = useMemo(() => {
    return [...banks].sort((a, b) => {
      const nameA = (a.shortName || a.name || '').trim();
      const nameB = (b.shortName || b.name || '').trim();
      return nameA.localeCompare(nameB, 'vi', { sensitivity: 'base' });
    });
  }, [banks]);

  // Lọc theo từ khóa tìm kiếm nhanh
  const filteredBanks = useMemo(() => {
    if (!searchTerm.trim()) return sortedBanks;
    const q = searchTerm.trim().toLowerCase();
    return sortedBanks.filter((b) => {
      const sName = (b.shortName || '').toLowerCase();
      const fName = (b.name || '').toLowerCase();
      const code = (b.code || '').toLowerCase();
      return sName.includes(q) || fName.includes(q) || code.includes(q);
    });
  }, [sortedBanks, searchTerm]);

  // Đóng dropdown khi click ra ngoài hoặc bấm Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isCashSelected = showCashOption && (value === cashLabel || value.includes('quầy') || value.includes('tiền mặt'));

  const selectedBank = useMemo(() => {
    if (isCashSelected) return null;
    return banks.find((b) => b.shortName === value || b.name === value || b.code === value);
  }, [banks, value, isCashSelected]);

  return (
    <div ref={dropdownRef} className="relative w-full">
      {/* Nút trigger dropdown */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer shadow-sm text-left ${
          isOpen
            ? isDarkMode
              ? 'border-indigo-500 bg-slate-900 ring-2 ring-indigo-500/30 text-white'
              : 'border-indigo-500 bg-white ring-2 ring-indigo-500/30 text-slate-950'
            : isDarkMode
            ? 'border-slate-700 bg-slate-900 hover:border-slate-600 text-white'
            : 'border-slate-300 bg-white hover:border-slate-400 text-slate-950'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isCashSelected ? (
            <div className="flex items-center gap-2 truncate">
              <span className="text-base shrink-0">💵</span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                Nhận tiền mặt trực tiếp tại quầy lễ tân
              </span>
            </div>
          ) : selectedBank ? (
            <div className="flex items-center gap-2 truncate">
              {selectedBank.logo ? (
                <img
                  src={selectedBank.logo}
                  alt={selectedBank.shortName}
                  className="w-5 h-5 object-contain rounded bg-white p-0.5 border border-slate-200/60 shrink-0"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              ) : null}
              <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-extrabold shrink-0 ${
                isDarkMode ? 'bg-indigo-950/80 text-cyan-300 border border-indigo-700/50' : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              }`}>
                {selectedBank.shortName}
              </span>
              <span className="truncate font-bold text-slate-900 dark:text-slate-100">
                {selectedBank.name}
              </span>
            </div>
          ) : (
            <span className="truncate font-bold text-slate-900 dark:text-slate-100">
              {value || placeholder}
            </span>
          )}
        </div>

        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-indigo-500' : ''}`} />
      </button>

      {/* Menu dropdown popup */}
      {isOpen && (
        <div className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border shadow-2xl overflow-hidden flex flex-col animate-fade-in ${
          isDarkMode
            ? 'bg-slate-900 border-slate-700 shadow-black/80'
            : 'bg-white border-slate-300 shadow-slate-300/60'
        }`}>
          {/* Ô tìm kiếm nhanh */}
          <div className={`p-2.5 border-b flex items-center gap-2 shrink-0 ${
            isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
          }`}>
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm nhanh tên ngân hàng (VD: MB, VCB, ACB, Techcom...)..."
              className={`w-full bg-transparent text-xs outline-none font-medium ${
                isDarkMode ? 'text-white placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'
              }`}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="p-1 rounded-md text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Danh sách các lựa chọn cuộn mượt mà */}
          <div className="max-h-60 sm:max-h-64 overflow-y-auto p-1.5 space-y-1 text-xs">
            {/* Lựa chọn Tiền mặt (Chỉ hiển thị khi showCashOption=true) */}
            {showCashOption && (!searchTerm || 'nhận tiền mặt tại quầy lễ tân'.includes(searchTerm.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange(cashLabel);
                  setIsOpen(false);
                  setSearchTerm('');
                }}
                className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  isCashSelected
                    ? isDarkMode
                      ? 'bg-emerald-950/50 text-emerald-300 border border-emerald-500/40'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                    : isDarkMode
                    ? 'hover:bg-slate-800 text-slate-200'
                    : 'hover:bg-slate-100 text-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-base shrink-0">💵</span>
                  <div className="min-w-0">
                    <div className="font-extrabold text-xs">Nhận tiền mặt trực tiếp tại quầy</div>
                    <div className="text-[10px] opacity-75">Thu ngân gửi lại tiền mặt khi bạn đến nhận sân</div>
                  </div>
                </div>
                {isCashSelected && <Check className="w-4 h-4 text-emerald-500 shrink-0" />}
              </button>
            )}

            {/* Tiêu đề nhóm Ngân hàng theo bảng chữ cái A - Z */}
            <div className={`px-2.5 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider flex items-center justify-between ${
              showCashOption
                ? isDarkMode ? 'text-slate-400 border-t border-slate-800/80' : 'text-slate-500 border-t border-slate-200'
                : isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}>
              <span>Danh sách {banks.length} ngân hàng (Thứ tự A - Z)</span>
              <span className="font-mono font-bold text-indigo-500">{filteredBanks.length} ngân hàng</span>
            </div>

            {/* Danh sách ngân hàng sắp xếp A - Z */}
            {filteredBanks.map((b) => {
              const isSelected = value === b.shortName;
              return (
                <button
                  key={`${b.code}-${b.shortName}`}
                  type="button"
                  onClick={() => {
                    onChange(b.shortName);
                    setIsOpen(false);
                    setSearchTerm('');
                  }}
                  className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                    isSelected
                      ? isDarkMode
                        ? 'bg-indigo-950/70 text-cyan-300 border border-indigo-500/50 shadow-inner'
                        : 'bg-indigo-50 text-indigo-950 border border-indigo-300 font-bold shadow-inner'
                      : isDarkMode
                      ? 'hover:bg-slate-800/80 text-slate-200'
                      : 'hover:bg-slate-100/90 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {b.logo ? (
                      <img
                        src={b.logo}
                        alt={b.shortName}
                        className="w-6 h-6 object-contain rounded-md bg-white p-0.5 border border-slate-200/80 shrink-0 shadow-xs"
                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      />
                    ) : null}
                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-extrabold shrink-0 ${
                      isSelected
                        ? isDarkMode
                          ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-500/40'
                          : 'bg-indigo-200 text-indigo-900 border border-indigo-300'
                        : isDarkMode
                        ? 'bg-slate-800 text-slate-300 border border-slate-700'
                        : 'bg-slate-200 text-slate-700 border border-slate-300'
                    }`}>
                      {b.shortName}
                    </span>
                    <span className="truncate text-xs font-semibold">
                      {b.name}
                    </span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-indigo-500 shrink-0" />}
                </button>
              );
            })}

            {filteredBanks.length === 0 && (
              <div className="p-4 text-center text-slate-400 text-xs font-medium">
                Không tìm thấy ngân hàng nào với từ khóa "{searchTerm}"
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export function useHistoryPage() {
  const router = useRouter();
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);

  // State danh sách đơn đặt nạp trực tiếp từ CSDL SQL Server
  const [danhSachDon, setDanhSachDon] = useState<IDonDatSan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(null);

  // State Toast thông báo nổi
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // State Dịch vụ (Modal Thêm Dịch Vụ)
  const [availableServices, setAvailableServices] = useState<IDichVuItem[]>([]);
  const [selectedOrderForService, setSelectedOrderForService] = useState<IDonDatSan | null>(null);
  const [serviceCart, setServiceCart] = useState<{ [key: number]: number }>({});
  const [isAddingService, setIsAddingService] = useState<boolean>(false);

  // State PayOS VietQR MB Bank Modal
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<IDonDatSan | null>(null);
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<IDonDatSan | null>(null);
  const [payOSData, setPayOSData] = useState<PayOSData | null>(null);
  const [isCreatingPayOS, setIsCreatingPayOS] = useState<boolean>(false);
  const [isCheckingPayOS, setIsCheckingPayOS] = useState<boolean>(false);
  const [isPaymentSuccess, setIsPaymentSuccess] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [payOSAlertMessage, setPayOSAlertMessage] = useState<string>('');

  // State Modal Hủy Sân & Hoàn Tiền
  const [cancelModalOrder, setCancelModalOrder] = useState<IDonDatSan | null>(null);
  const [cancelBankName, setCancelBankName] = useState<string>('Nhận tiền mặt tại quầy');
  const [cancelBankAccount, setCancelBankAccount] = useState<string>('');
  const [cancelAccountHolder, setCancelAccountHolder] = useState<string>('');
  const [cancelReason, setCancelReason] = useState<string>('Bận việc đột xuất');
  const [isSubmittingCancel, setIsSubmittingCancel] = useState<boolean>(false);
  const [cancelModalError, setCancelModalError] = useState<string | null>(null);

  // Danh sách ngân hàng thương mại thật (VietQR Open Banking API)
  const [realBankList, setRealBankList] = useState<BankItem[]>([
    { code: 'MB', shortName: 'MBBank', name: 'Ngân hàng TMCP Quân đội' },
    { code: 'VCB', shortName: 'Vietcombank', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam' },
    { code: 'CTG', shortName: 'VietinBank', name: 'Ngân hàng TMCP Công thương Việt Nam' },
    { code: 'BIDV', shortName: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
    { code: 'TCB', shortName: 'Techcombank', name: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
    { code: 'VPB', shortName: 'VPBank', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
    { code: 'ACB', shortName: 'ACB', name: 'Ngân hàng TMCP Á Châu' },
    { code: 'VBA', shortName: 'Agribank', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam' },
    { code: 'TPB', shortName: 'TPBank', name: 'Ngân hàng TMCP Tiên Phong' },
    { code: 'STB', shortName: 'Sacombank', name: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
    { code: 'HDB', shortName: 'HDBank', name: 'Ngân hàng TMCP Phát triển TP.HCM' },
    { code: 'VIB', shortName: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam' },
    { code: 'SHB', shortName: 'SHB', name: 'Ngân hàng TMCP Sài Gòn - Hà Nội' },
    { code: 'MSB', shortName: 'MSB', name: 'Ngân hàng TMCP Hàng Hải' },
    { code: 'SSB', shortName: 'SeABank', name: 'Ngân hàng TMCP Đông Nam Á' },
    { code: 'OCB', shortName: 'OCB', name: 'Ngân hàng TMCP Phương Đông' },
    { code: 'EIB', shortName: 'Eximbank', name: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
    { code: 'LPB', shortName: 'LPBank', name: 'Ngân hàng TMCP Lộc Phát Việt Nam' },
    { code: 'NAB', shortName: 'Nam A Bank', name: 'Ngân hàng TMCP Nam Á' },
    { code: 'BAB', shortName: 'Bac A Bank', name: 'Ngân hàng TMCP Bắc Á' }
  ]);

  // State Bộ lọc thời gian (Tất cả, Hôm nay, Ngày mai, Tuần này, Tháng này, Sắp tới, Đã qua, Tùy chọn)
  const [filterType, setFilterType] = useState<'ALL' | 'TODAY' | 'TOMORROW' | 'THIS_WEEK' | 'THIS_MONTH' | 'UPCOMING' | 'PAST' | 'CUSTOM'>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [isTimeFilterModalOpen, setIsTimeFilterModalOpen] = useState<boolean>(false);

  // State Bộ lọc trạng thái đơn: Tất cả, Đơn đã hủy, Đơn đổi sân
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CANCELLED' | 'EXCHANGED'>('ALL');

  // State menu 3 gạch ngang rút gọn ở cột Thao tác (Desktop)
  const [openActionMenuId, setOpenActionMenuId] = useState<number | string | null>(null);

  // Lắng nghe click bên ngoài để đóng menu thao tác 3 gạch
  useEffect(() => {
    const handleDocumentClick = () => {
      setOpenActionMenuId(null);
    };
    document.addEventListener('click', handleDocumentClick);
    return () => {
      document.removeEventListener('click', handleDocumentClick);
    };
  }, []);

  // =========================================================================
  // STATE MODAL ĐỔI SÂN CHO KHÁCH HÀNG (Tối thiểu trước giờ đá 30 phút)
  // =========================================================================
  const [exchangeModalOrder, setExchangeModalOrder] = useState<IDonDatSan | null>(null);
  const [exchangePitchList, setExchangePitchList] = useState<any[]>([]);
  const [exchangeSlotList, setExchangeSlotList] = useState<any[]>([]);
  const [exchangeBookedList, setExchangeBookedList] = useState<any[]>([]);
  const [exchangeSelectedDate, setExchangeSelectedDate] = useState<string>('');
  const [exchangeSelectedPitchId, setExchangeSelectedPitchId] = useState<number | null>(null);
  const [exchangeSelectedSlot, setExchangeSelectedSlot] = useState<{ gio_bat_dau: string; gio_ket_thuc: string; nhan_hien_thi?: string } | null>(null);
  const [exchangeReason, setExchangeReason] = useState<string>('Thay đổi lịch thi đấu');
  const [exchangePreviewData, setExchangePreviewData] = useState<any | null>(null);
  const [exchangeLoadingPreview, setExchangeLoadingPreview] = useState<boolean>(false);
  const [exchangeSubmitting, setExchangeSubmitting] = useState<boolean>(false);
  const [exchangeModalError, setExchangeModalError] = useState<string | null>(null);

  // State Socket.io Real-time & Khóa giữ chỗ ô thời gian đổi sân
  const socketRef = useRef<Socket | null>(null);
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);
  const [myLockedExchangeSlots, setMyLockedExchangeSlots] = useState<string[]>([]);

  const exchangeModalOrderRef = useRef<IDonDatSan | null>(null);
  const exchangeSelectedDateRef = useRef<string>('');
  const myLockedExchangeSlotsRef = useRef<string[]>([]);

  useEffect(() => {
    exchangeModalOrderRef.current = exchangeModalOrder;
  }, [exchangeModalOrder]);

  useEffect(() => {
    exchangeSelectedDateRef.current = exchangeSelectedDate;
  }, [exchangeSelectedDate]);

  useEffect(() => {
    myLockedExchangeSlotsRef.current = myLockedExchangeSlots;
  }, [myLockedExchangeSlots]);

  // Danh sách loại sân & Modal Lịch Sân Trực Tuyến trong quy trình Đổi Sân
  const [exchangeCategoryList, setExchangeCategoryList] = useState<any[]>([]);
  const [exchangeSelectedCategory, setExchangeSelectedCategory] = useState<any | null>(null);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState<boolean>(false);
  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const [isScheduleMatrixModalOpen, setIsScheduleMatrixModalOpen] = useState<boolean>(false);
  const [isExchangeAccountModalOpen, setIsExchangeAccountModalOpen] = useState<boolean>(false);

  // State bên trong Modal Lịch Sân Trực Tuyến
  const [matrixFilterPitchId, setMatrixFilterPitchId] = useState<string>('ALL');
  const [matrixOnlyAvailable, setMatrixOnlyAvailable] = useState<boolean>(false);
  const [matrixPickedPitch, setMatrixPickedPitch] = useState<any | null>(null);
  const [matrixPickedStartSlot, setMatrixPickedStartSlot] = useState<any | null>(null);
  const [matrixPickedDuration, setMatrixPickedDuration] = useState<number>(60);

  // Lắng nghe click ngoài để đóng dropdown loại sân
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(e.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    if (isCategoryDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isCategoryDropdownOpen]);

  // Danh sách sân thuộc loại sân đang chọn trong modal ma trận
  const currentCategoryPitches = useMemo(() => {
    if (!exchangeSelectedCategory) return exchangePitchList;
    return exchangePitchList.filter((p) => p.ma_loai_san === exchangeSelectedCategory.id);
  }, [exchangePitchList, exchangeSelectedCategory]);

  const displayedPitchesInMatrix = useMemo(() => {
    if (matrixFilterPitchId === 'ALL') return currentCategoryPitches;
    return currentCategoryPitches.filter((p) => String(p.id) === String(matrixFilterPitchId));
  }, [currentCategoryPitches, matrixFilterPitchId]);

  // Danh sách các khung giờ hiển thị trong bảng Ma Trận:
  // Khi bật "Chỉ hiện ca trống": Khung giờ nào KHÔNG có bất kỳ sân nào trống thì phải biến mất hoàn toàn
  const displayedSlotsInMatrix = useMemo(() => {
    if (!matrixOnlyAvailable) return exchangeSlotList;

    const todayStr = getLocalDateString(new Date());
    const now = new Date();

    return exchangeSlotList.filter((slot) => {
      const slotStart = (slot.gio_bat_dau || '').slice(0, 5);
      const slotEnd = (slot.gio_ket_thuc || '').slice(0, 5);

      // Kiểm tra quá giờ hôm nay
      if (exchangeSelectedDate && exchangeSelectedDate < todayStr) {
        return false;
      }
      if (exchangeSelectedDate === todayStr) {
        const [h, m] = slotStart.split(':').map(Number);
        if (h < now.getHours() || (h === now.getHours() && (m || 0) <= now.getMinutes())) {
          return false;
        }
      }

      // Kiểm tra xem khung giờ này có ít nhất 1 sân khả dụng/trống hay không
      return displayedPitchesInMatrix.some((pitch) => {
        const slotKey = `${exchangeSelectedDate}_${pitch.id}_${slotStart}`;

        // 1. Kiểm tra đã đặt
        const isBooked = exchangeBookedList.some((b: any) => {
          if (exchangeModalOrder && b.id === exchangeModalOrder.id) return false;
          if (b.trang_thai === 'DA_HUY') return false;
          if (b.ma_san !== pitch.id) return false;
          const bStart = (b.gio_bat_dau || '').slice(0, 5);
          const bEnd = (b.gio_ket_thuc || '').slice(0, 5);
          return slotStart < bEnd && slotEnd > bStart;
        });
        if (isBooked) return false;

        // 2. Ô của chính mình đang chọn (vẫn giữ để hiển thị)
        const isHeldByMe = myLockedExchangeSlots.includes(slotKey) || (matrixPickedPitch?.id === pitch.id && matrixPickedStartSlot?.gio_bat_dau.slice(0, 5) === slotStart);
        if (isHeldByMe) return true;

        // 3. Người khác đang chọn
        const isLockedByOther = lockedSlots.includes(slotKey);
        if (isLockedByOther) return false;

        return true; // Sân này trống và khả dụng!
      });
    });
  }, [
    exchangeSlotList,
    matrixOnlyAvailable,
    exchangeSelectedDate,
    displayedPitchesInMatrix,
    exchangeBookedList,
    exchangeModalOrder,
    myLockedExchangeSlots,
    matrixPickedPitch,
    matrixPickedStartSlot,
    lockedSlots
  ]);

  // Thông tin nhận lại tiền thừa (nếu sân mới rẻ hơn)
  const [exchangeRefundBankName, setExchangeRefundBankName] = useState<string>('Nhận tiền mặt tại quầy');
  const [exchangeRefundBankAccount, setExchangeRefundBankAccount] = useState<string>('');
  const [exchangeRefundAccountHolder, setExchangeRefundAccountHolder] = useState<string>('');

  // Helper tính toán tỷ lệ và số tiền hoàn khi hủy đơn
  const calculateCancelRefund = useCallback((order: IDonDatSan | null) => {
    if (!order || !order.ngay_da) return { hoursLeft: 0, refundRate: 0, refundAmount: 0, totalPaid: 0 };
    
    let matchDateTime: Date;
    const timeParts = (order.gio_bat_dau || '00:00').split(':');
    const h = parseInt(timeParts[0] || '0', 10);
    const m = parseInt(timeParts[1] || '0', 10);

    if (order.ngay_da.includes('-')) {
      const parts = order.ngay_da.split('-');
      if (parts[0].length === 4) {
        matchDateTime = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), h, m);
      } else {
        matchDateTime = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), h, m);
      }
    } else {
      matchDateTime = new Date(order.ngay_da);
      matchDateTime.setHours(h, m, 0, 0);
    }

    const now = new Date();
    const hoursLeft = Math.max(0, (matchDateTime.getTime() - now.getTime()) / (1000 * 60 * 60));

    // Thể lệ hủy sân & hoàn tiền chuẩn:
    // 1. Từ 5 tiếng trở lên (>= 5h): hoàn 100% (tiền cọc và tiền thanh toán nếu có)
    // 2. Từ 1 đến dưới 5 tiếng (từ 1h đến < 5h, tức từ 60 phút trở lên): hoàn 50% số tiền (tiền cọc và tiền thanh toán nếu có)
    // 3. Dưới 1 tiếng (< 1h / < 60 phút): hủy sân không hoàn tiền (0%)
    let refundRate = 0;
    if (hoursLeft >= 5) {
      refundRate = 100;
    } else if (hoursLeft >= 1) {
      refundRate = 50;
    } else {
      refundRate = 0;
    }

    const isFullyPaid = (order.trang_thai === 'DA_THANH_TOAN' || order.trang_thai === 'HOAN_THANH' || order.trang_thai === 'KET_THUC');
    const tienCoc = order.tien_coc !== undefined && order.tien_coc !== null ? Number(order.tien_coc) : Math.round((order.tong_tien || 0) * 0.3);
    const totalPaid = isFullyPaid
      ? Number(order.tong_tien || 0)
      : (order.tien_da_nhan !== undefined && order.tien_da_nhan !== null && Number(order.tien_da_nhan) > 0
        ? Number(order.tien_da_nhan)
        : (order.trang_thai === 'DA_COC' ? tienCoc : Number(order.tien_da_nhan || 0)));

    const refundAmount = Math.round((totalPaid * refundRate) / 100);

    return { hoursLeft, refundRate, refundAmount, totalPaid };
  }, []);

  const handleOpenCancelModal = (order: IDonDatSan) => {
    setCancelModalOrder(order);
    setCancelModalError(null);
    setToastMessage(null);
    setCancelBankName('Nhận tiền mặt tại quầy');
    setCancelBankAccount('');
    setCancelAccountHolder('');
    setCancelReason('Bận việc đột xuất');
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelModalOrder) return;
    setCancelModalError(null);
    const { refundRate } = calculateCancelRefund(cancelModalOrder);

    if (refundRate > 0 && cancelBankName !== 'Nhận tiền mặt tại quầy') {
      if (!cancelBankAccount.trim()) {
        const msg = 'Vui lòng nhập số tài khoản ngân hàng để nhận tiền hoàn!';
        setCancelModalError(msg);
        return;
      }
      if (!cancelAccountHolder.trim()) {
        const msg = 'Vui lòng nhập tên chủ tài khoản ngân hàng (in hoa không dấu)!';
        setCancelModalError(msg);
        return;
      }
    }

    try {
      setIsSubmittingCancel(true);
      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token')) : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/dat-san/huy-don`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ma_don_dat: cancelModalOrder.id,
          ma_nguoi_dung: currentUser?.id || currentUser?.ma_nguoi_dung || (cancelModalOrder as any).ma_nguoi_dung,
          ly_do_huy: cancelReason,
          ten_ngan_hang: cancelBankName,
          so_tai_khoan: cancelBankName === 'Nhận tiền mặt tại quầy' ? 'TIEN_MAT' : cancelBankAccount.trim(),
          ten_chu_tai_khoan: toUpperCaseNoAccents(cancelAccountHolder).trim()
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({
          type: 'success',
          text: `✅ Đã hủy sân #${cancelModalOrder.id} thành công! Đang chờ Ban Quản Lý hoàn tiền.`
        });
        setCancelModalOrder(null);
        setCancelModalError(null);
        fetchBookingHistory(currentUser);
      } else {
        const msg = data.message || 'Không thể hủy đơn đặt sân, vui lòng thử lại!';
        setCancelModalError(msg);
      }
    } catch (err: any) {
      const msg = err.message || 'Lỗi kết nối khi hủy đơn đặt sân!';
      setCancelModalError(msg);
    } finally {
      setIsSubmittingCancel(false);
    }
  };

  // =========================================================================
  // XỬ LÝ NGHIỆP VỤ ĐỔI SÂN CHO KHÁCH HÀNG (TỐI THIỂU TRƯỚC 30 PHÚT)
  // =========================================================================

  // Helper kiểm tra điều kiện được phép đổi sân (tối thiểu trước 30 phút, chưa hủy, chưa hoàn thành, chưa đổi sân lần nào)
  const canExchangeOrder = useCallback((order: IDonDatSan | null) => {
    if (!order || !order.ngay_da) return { allowed: false, minutesLeft: 0, reason: 'Không có thông tin lịch đá' };
    if (order.trang_thai === 'DA_HUY' || (order as any).trang_thai_hoan) return { allowed: false, minutesLeft: 0, reason: 'Đơn đã hủy' };
    if (order.trang_thai === 'HOAN_THANH') return { allowed: false, minutesLeft: 0, reason: 'Đơn đã hoàn thành' };
    if (order.trang_thai === 'DANG_DA') return { allowed: false, minutesLeft: 0, reason: 'Trận đấu đang diễn ra' };

    // Quy định: Mỗi đơn đặt sân chỉ được phép đổi sân 1 lần duy nhất
    if (order.da_doi_san === 1 || Number(order.so_lan_doi) >= 1) {
      return { allowed: false, minutesLeft: 0, reason: 'Mỗi đơn đặt sân chỉ được phép đổi sân tối đa 1 lần duy nhất' };
    }

    let matchDateTime: Date;
    const timeParts = (order.gio_bat_dau || '00:00').split(':');
    const h = parseInt(timeParts[0] || '0', 10);
    const m = parseInt(timeParts[1] || '0', 10);

    if (order.ngay_da.includes('-')) {
      const parts = order.ngay_da.split('-');
      if (parts[0].length === 4) {
        matchDateTime = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10), h, m);
      } else {
        matchDateTime = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10), h, m);
      }
    } else {
      matchDateTime = new Date(order.ngay_da);
      matchDateTime.setHours(h, m, 0, 0);
    }

    const now = new Date();
    const minutesLeft = Math.floor((matchDateTime.getTime() - now.getTime()) / (1000 * 60));

    // Thời gian tối thiểu cho phép đổi là 30 phút
    if (minutesLeft < 30) {
      return {
        allowed: false,
        minutesLeft,
        reason: `Theo quy định, chỉ được đổi sân trước giờ đá tối thiểu 30 phút (hiện còn ${minutesLeft > 0 ? minutesLeft + ' phút' : 'đã qua giờ đá'})`
      };
    }
    return { allowed: true, minutesLeft, reason: '' };
  }, []);

  // Đóng modal đổi sân & tự động nhả ô giữ chỗ Real-time
  const handleCloseExchangeModal = useCallback(() => {
    if (myLockedExchangeSlotsRef.current.length > 0) {
      socketRef.current?.emit('unlock_slots', myLockedExchangeSlotsRef.current);
    }
    socketRef.current?.emit('unlock_all');
    setMyLockedExchangeSlots([]);
    setExchangeModalOrder(null);
    setExchangeModalError(null);
    setExchangePreviewData(null);
    setExchangeSelectedSlot(null);
    setExchangeSelectedPitchId(null);
    setIsCategoryDropdownOpen(false);
    setIsScheduleMatrixModalOpen(false);
    setIsExchangeAccountModalOpen(false);
    setMatrixPickedPitch(null);
    setMatrixPickedStartSlot(null);
  }, []);

  // Chuyển sang Modal điền thông tin tài khoản / thanh toán
  const handleProceedToAccountStep = () => {
    if (!exchangeSelectedPitchId || !exchangeSelectedSlot || !exchangePreviewData) {
      setToastMessage({
        type: 'info',
        text: 'Vui lòng chọn sân và khung giờ mới trước khi tiếp tục!'
      });
      return;
    }
    setExchangeModalError(null);
    setIsExchangeAccountModalOpen(true);
  };

  // Tải lại lịch sân để hiển thị realtime các ca đã đặt
  const refetchExchangeBookedList = useCallback(async (date: string) => {
    if (!date) return;
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${date}&ngay=${date}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setExchangeBookedList(data.data);
      }
    } catch (e: any) {
      console.warn('Lỗi tải lịch sân realtime:', e.message);
    }
  }, []);

  // Mở modal đổi sân
  const handleOpenExchangeModal = async (order: IDonDatSan) => {
    setExchangeModalOrder(order);
    setExchangeModalError(null);
    setExchangePreviewData(null);
    setExchangeSelectedSlot(null);
    setExchangeRefundBankName('Nhận tiền mặt tại quầy');
    setExchangeRefundBankAccount('');
    setExchangeRefundAccountHolder('');
    setExchangeReason('Thay đổi lịch thi đấu');
    setIsCategoryDropdownOpen(false);
    setIsScheduleMatrixModalOpen(false);
    setIsExchangeAccountModalOpen(false);
    setMatrixPickedPitch(null);
    setMatrixPickedStartSlot(null);

    // Tính thời lượng đơn cũ để làm mặc định cho lần chọn mới
    const oldDur = calculateMinutesBetween(order.gio_bat_dau, order.gio_ket_thuc);
    setMatrixPickedDuration(oldDur || 60);

    // Nhả ô khóa cũ nếu có trước khi mở modal mới
    if (myLockedExchangeSlotsRef.current.length > 0) {
      socketRef.current?.emit('unlock_slots', myLockedExchangeSlotsRef.current);
      setMyLockedExchangeSlots([]);
    }

    let defaultDate = '';
    const todayStr = getLocalDateString(new Date());
    if (order.ngay_da) {
      const rawDate = order.ngay_da.split('T')[0];
      defaultDate = rawDate >= todayStr ? rawDate : todayStr;
    } else {
      defaultDate = todayStr;
    }
    setExchangeSelectedDate(defaultDate);

    try {
      const [pitchRes, slotRes, bookedRes, catRes] = await Promise.all([
        fetch(`${API_BASE_URL}/dat-san/danh-sach-san`).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/dat-san/khung-gio`).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${defaultDate}&ngay=${defaultDate}`).then(r => r.json()).catch(() => ({ success: false })),
        fetch(`${API_BASE_URL}/dat-san/loai-san`).then(r => r.json()).catch(() => ({ success: false }))
      ]);

      if (!pitchRes.success || !Array.isArray(pitchRes.data)) {
        setExchangePitchList([]);
        setExchangeCategoryList([]);
        setExchangeSelectedCategory(null);
        setExchangeSelectedPitchId(null);
        setExchangeModalError('Không tải được danh sách sân để xác định cơ sở của đơn đặt sân.');
        return;
      }

      const allPitches: any[] = pitchRes.data;
      const originalPitch = allPitches.find((p: any) => Number(p.id) === Number(order.ma_san));
      const orderFacilityId = Number(order.ma_co_so);
      const originalPitchFacilityId = Number(originalPitch?.ma_co_so);
      const sourceFacilityId = Number.isInteger(originalPitchFacilityId) && originalPitchFacilityId > 0
        ? originalPitchFacilityId
        : orderFacilityId;

      if (!Number.isInteger(sourceFacilityId) || sourceFacilityId <= 0) {
        setExchangePitchList([]);
        setExchangeCategoryList([]);
        setExchangeSelectedCategory(null);
        setExchangeSelectedPitchId(null);
        setExchangeModalError('Không xác định được cơ sở của đơn đặt sân nên không thể đổi sân.');
        return;
      }

      const facilityPitches = allPitches.filter((p: any) => Number(p.ma_co_so) === sourceFacilityId);
      const loadedPitches = facilityPitches.filter((p: any) => p.trang_thai === 'SAN_SANG');
      setExchangePitchList(loadedPitches);
      const matchOld = loadedPitches.find((p: any) => Number(p.id) === Number(order.ma_san));
      setExchangeSelectedPitchId(matchOld ? matchOld.id : (loadedPitches[0]?.id || null));

      if (slotRes.success && Array.isArray(slotRes.data)) {
        setExchangeSlotList(slotRes.data.filter((s: any) => s.trang_thai !== false && s.trang_thai !== 0));
      }

      if (bookedRes.success && Array.isArray(bookedRes.data)) {
        setExchangeBookedList(bookedRes.data);
      }

      const facilityCategoryIds = new Set(facilityPitches.map((p: any) => String(p.ma_loai_san)));
      let loadedCats: any[] = [];
      if (catRes.success && Array.isArray(catRes.data) && catRes.data.length > 0) {
        loadedCats = catRes.data.filter((category: any) => facilityCategoryIds.has(String(category.id)));
      } else if (facilityPitches.length > 0) {
        const catMap = new Map();
        facilityPitches.forEach((p: any) => {
          if (p.ma_loai_san && !catMap.has(p.ma_loai_san)) {
            catMap.set(p.ma_loai_san, {
              id: p.ma_loai_san,
              ten_loai: p.ten_loai || 'Sân thể thao',
              mo_ta: ''
            });
          }
        });
        loadedCats = Array.from(catMap.values());
      }
      setExchangeCategoryList(loadedCats);

      const oldPitch = facilityPitches.find((p: any) => Number(p.id) === Number(order.ma_san));
      const matchCat = loadedCats.find((c: any) => c.id === oldPitch?.ma_loai_san) || loadedCats[0] || null;
      setExchangeSelectedCategory(matchCat);
      if (loadedPitches.length === 0) {
        setExchangeModalError('Cơ sở của đơn đặt sân hiện không có sân sẵn sàng để đổi.');
      }
    } catch (err: any) {
      console.warn('Lỗi khi mở modal đổi sân:', err.message);
    }
  };

  // Đổi ngày trong modal đổi sân
  const handleDateChangeExchange = async (newDate: string) => {
    setExchangeSelectedDate(newDate);
    if (myLockedExchangeSlotsRef.current.length > 0) {
      socketRef.current?.emit('unlock_slots', myLockedExchangeSlotsRef.current);
      setMyLockedExchangeSlots([]);
    }
    setExchangeSelectedSlot(null);
    setExchangePreviewData(null);
    setExchangeModalError(null);
    refetchExchangeBookedList(newDate);
  };

  // Helper kiểm tra xem ca giờ tiếp theo có khả dụng (tồn tại và không bị đặt/quá giờ/đang chọn)
  const isNextSlotAvailable = (pitchId: number, nextSlotStart: string) => {
    if (!pitchId || !nextSlotStart) return false;
    const nextEnd = addMinutesToTime(nextSlotStart, 60);

    const slotExists = exchangeSlotList.some(s => (s.gio_bat_dau || '').slice(0, 5) === nextSlotStart);
    if (!slotExists) return false;

    const todayStr = getLocalDateString(new Date());
    if (exchangeSelectedDate === todayStr) {
      const now = new Date();
      const [h, m] = nextSlotStart.split(':').map(Number);
      if (h < now.getHours() || (h === now.getHours() && (m || 0) <= now.getMinutes())) {
        return false;
      }
    }

    const isBooked = exchangeBookedList.some((b: any) => {
      if (exchangeModalOrder && b.id === exchangeModalOrder.id) return false;
      if (b.trang_thai === 'DA_HUY') return false;
      if (b.ma_san !== pitchId) return false;
      const bStart = (b.gio_bat_dau || '').slice(0, 5);
      const bEnd = (b.gio_ket_thuc || '').slice(0, 5);
      return nextSlotStart < bEnd && nextEnd > bStart;
    });
    if (isBooked) return false;

    const nextKey = `${exchangeSelectedDate}_${pitchId}_${nextSlotStart}`;
    if (lockedSlots.includes(nextKey) && !myLockedExchangeSlots.includes(nextKey)) {
      return false;
    }

    return true;
  };

  // Helper lấy danh sách slotKey bị khóa trên ma trận theo quy định:
  // - Nếu ca tiếp theo đang trống (không có người đặt & không có người chọn) -> Khóa 2 ô (dù chọn 1 tiếng hay 1 tiếng 30p hay 2 tiếng)
  // - Nếu ca tiếp theo không trống -> Chỉ khóa 1 ô bắt đầu
  const getCoveredSlotKeysForExchange = (pitchId: number, startStr: string, dateStr: string) => {
    if (!startStr || !pitchId || !dateStr) return [];
    const keys: string[] = [`${dateStr}_${pitchId}_${startStr}`];
    const nextStart = addMinutesToTime(startStr, 60);
    if (isNextSlotAvailable(pitchId, nextStart)) {
      keys.push(`${dateStr}_${pitchId}_${nextStart}`);
    }
    return keys;
  };

  // Helper kiểm tra khả dụng của thời gian đặt
  const isDurationValidForPickedSlot = (pitchId: number, startStr: string, durationMin: number) => {
    if (!pitchId || !startStr) return true;
    if (durationMin >= 120) {
      const nextStart = addMinutesToTime(startStr, 60);
      return isNextSlotAvailable(pitchId, nextStart);
    }
    return true;
  };

  // Chọn ca giờ và tự động xem trước tính giá với khóa ô thời gian Real-time
  const handleSelectSlotExchange = async (
    pitchId: number,
    startTime: string,
    endTime: string,
    durationMinutes?: number
  ) => {
    if (!exchangeModalOrder || !pitchId) return;

    const slotStart = (startTime || '').slice(0, 5);
    const slotEnd = (endTime || '').slice(0, 5);
    const targetKeys = getCoveredSlotKeysForExchange(pitchId, slotStart, exchangeSelectedDate);

    // Kiểm tra ô đang bị người khác chọn Real-time
    const isAnyLockedByOther = targetKeys.some(k => lockedSlots.includes(k) && !myLockedExchangeSlots.includes(k));
    if (isAnyLockedByOther) {
      setToastMessage({
        type: 'info',
        text: `Khung giờ ${slotStart} của sân này đang có người khác chọn. Vui lòng chọn khung giờ khác!`
      });
      return;
    }

    // Nhả các ô cũ và khóa các ô mới Real-time
    if (myLockedExchangeSlots.length > 0) {
      socketRef.current?.emit('unlock_slots', myLockedExchangeSlots);
    }
    socketRef.current?.emit('lock_slots', targetKeys);
    setMyLockedExchangeSlots(targetKeys);

    setExchangeSelectedPitchId(pitchId);
    setExchangeSelectedSlot({
      gio_bat_dau: slotStart,
      gio_ket_thuc: slotEnd,
      nhan_hien_thi: `${slotStart} - ${slotEnd}`
    });
    setExchangeLoadingPreview(true);
    setExchangeModalError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/kiem-tra-doi-san`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_don_dat: exchangeModalOrder.id,
          ma_san_moi: pitchId,
          ngay_da_moi: exchangeSelectedDate,
          gio_bat_dau_moi: slotStart,
          gio_ket_thuc_moi: slotEnd,
          ma_nguoi_dung: currentUser?.id
        })
      });

      const data = await res.json();
      if (data.success && data.data) {
        setExchangePreviewData(data.data);
      } else {
        setExchangePreviewData(null);
        setExchangeModalError(data.message || 'Ca này không khả dụng để đổi!');
        if (targetKeys.length > 0) {
          socketRef.current?.emit('unlock_slots', targetKeys);
        }
        setMyLockedExchangeSlots([]);
        setExchangeSelectedSlot(null);
      }
    } catch (err: any) {
      setExchangeModalError(err.message || 'Lỗi kiểm tra tính toán đổi sân');
      setExchangePreviewData(null);
      if (targetKeys.length > 0) {
        socketRef.current?.emit('unlock_slots', targetKeys);
      }
      setMyLockedExchangeSlots([]);
      setExchangeSelectedSlot(null);
    } finally {
      setExchangeLoadingPreview(false);
    }
  };

  // Click vào ô trong Modal Ma Trận Lịch Sân Trực Tuyến
  const handleSlotClickInMatrix = (pitch: any, slot: any) => {
    const slotStart = (slot.gio_bat_dau || '').slice(0, 5);
    const targetKeys = getCoveredSlotKeysForExchange(pitch.id, slotStart, exchangeSelectedDate);

    if (targetKeys.some(k => lockedSlots.includes(k) && !myLockedExchangeSlots.includes(k))) {
      setToastMessage({
        type: 'info',
        text: `Khung giờ ${slot.nhan_hien_thi || slotStart} của ${pitch.ten_san} đang có người khác chọn!`
      });
      return;
    }

    if (myLockedExchangeSlots.length > 0) {
      socketRef.current?.emit('unlock_slots', myLockedExchangeSlots);
    }
    socketRef.current?.emit('lock_slots', targetKeys);
    setMyLockedExchangeSlots(targetKeys);

    // Không ép mặc định 2 tiếng, giữ nguyên thời gian đặt người dùng đang chọn
    // Nhưng nếu đang chọn 120p mà ca tiếp theo không trống, tự chuyển về 90p
    const nextStart = addMinutesToTime(slotStart, 60);
    const isNextAvailable = isNextSlotAvailable(pitch.id, nextStart);
    if (matrixPickedDuration >= 120 && !isNextAvailable) {
      setMatrixPickedDuration(90);
    }

    setMatrixPickedPitch(pitch);
    setMatrixPickedStartSlot(slot);
  };

  // Chọn thời gian đặt (60p, 90p, 120p) trong Modal Ma Trận Lịch Sân
  const handleSelectDurationInMatrix = (durationMin: number) => {
    if (!matrixPickedPitch || !matrixPickedStartSlot) {
      setMatrixPickedDuration(durationMin);
      return;
    }

    const start = matrixPickedStartSlot.gio_bat_dau.slice(0, 5);
    const end = addMinutesToTime(start, durationMin);

    if (durationMin >= 120) {
      const nextStart = addMinutesToTime(start, 60);
      if (!isNextSlotAvailable(matrixPickedPitch.id, nextStart)) {
        setToastMessage({
          type: 'error',
          text: `Thời gian đặt 2 tiếng (${start} - ${end}) không khả dụng do ca tiếp theo đã có người đặt hoặc đang chọn!`
        });
        return;
      }
    }

    setMatrixPickedDuration(durationMin);
  };

  // Đóng Modal Ma Trận Lịch Sân Trực Tuyến & Tự động nhả các ô tạm chọn nếu chưa xác nhận
  const handleCloseScheduleMatrixModal = () => {
    setIsScheduleMatrixModalOpen(false);
    // Nếu khách hàng chưa bấm "Xác Nhận Chọn Ca Này" (chưa chốt ca vào exchangeSelectedSlot)
    if (!exchangeSelectedSlot || !exchangeSelectedPitchId) {
      if (myLockedExchangeSlotsRef.current.length > 0) {
        socketRef.current?.emit('unlock_slots', myLockedExchangeSlotsRef.current);
      }
      socketRef.current?.emit('unlock_all');
      setMyLockedExchangeSlots([]);
      setMatrixPickedPitch(null);
      setMatrixPickedStartSlot(null);
    } else {
      // Khôi phục lại đúng ca đã chốt trước đó
      const slotStart = exchangeSelectedSlot.gio_bat_dau.slice(0, 5);
      const originalKeys = getCoveredSlotKeysForExchange(
        exchangeSelectedPitchId,
        slotStart,
        exchangeSelectedDate
      );
      if (JSON.stringify(originalKeys) !== JSON.stringify(myLockedExchangeSlotsRef.current)) {
        socketRef.current?.emit('lock_slots', originalKeys);
        setMyLockedExchangeSlots(originalKeys);
      }
      const matchPitch = exchangePitchList.find((p) => p.id === exchangeSelectedPitchId);
      setMatrixPickedPitch(matchPitch || null);
      setMatrixPickedStartSlot({ gio_bat_dau: exchangeSelectedSlot.gio_bat_dau });
      if ((exchangeSelectedSlot as any).durationMinutes) {
        setMatrixPickedDuration((exchangeSelectedSlot as any).durationMinutes);
      }
    }
  };

  // Xác nhận chọn ca từ Modal Ma Trận Lịch Sân Trực Tuyến
  const handleConfirmMatrixSelection = () => {
    if (!matrixPickedPitch || !matrixPickedStartSlot) return;
    const start = matrixPickedStartSlot.gio_bat_dau.slice(0, 5);
    const end = addMinutesToTime(start, matrixPickedDuration);
    handleSelectSlotExchange(matrixPickedPitch.id, start, end, matrixPickedDuration);
    setIsScheduleMatrixModalOpen(false);
  };

  // Kiểm tra ca giờ có bị trùng lịch hoặc quá giờ hôm nay không
  const isSlotBookedForExchange = (pitchId: number, slotStart: string, slotEnd: string) => {
    const sStart = (slotStart || '').slice(0, 5);
    const sEnd = (slotEnd || '').slice(0, 5);

    // Kiểm tra giờ đã qua hôm nay hoặc ngày trong quá khứ
    const todayStr = getLocalDateString(new Date());
    if (exchangeSelectedDate && exchangeSelectedDate < todayStr) {
      return true;
    }
    if (exchangeSelectedDate === todayStr) {
      const now = new Date();
      const [h, m] = sStart.split(':').map(Number);
      if (h < now.getHours() || (h === now.getHours() && (m || 0) <= now.getMinutes())) {
        return true;
      }
    }

    return exchangeBookedList.some((b: any) => {
      if (exchangeModalOrder && b.id === exchangeModalOrder.id) return false;
      if (b.trang_thai === 'DA_HUY') return false;
      if (b.ma_san !== pitchId) return false;

      const bStart = (b.gio_bat_dau || '').slice(0, 5);
      const bEnd = (b.gio_ket_thuc || '').slice(0, 5);
      return sStart < bEnd && sEnd > bStart;
    });
  };

  // Xác nhận đổi sân trực tiếp
  const handleConfirmExchangeOrder = async (isPayOSRedirect: boolean = false) => {
    if (!exchangeModalOrder || !exchangeSelectedPitchId || !exchangeSelectedSlot || !exchangePreviewData) {
      setExchangeModalError('Vui lòng chọn ngày, sân và ca giờ mới hợp lệ!');
      return;
    }

    setExchangeModalError(null);

    // Kiểm tra thông tin hoàn tiền thừa nếu sân mới rẻ hơn
    if (exchangePreviewData.tien_thua > 0 && exchangeRefundBankName !== 'Nhận tiền mặt tại quầy') {
      if (!exchangeRefundBankAccount.trim()) {
        setExchangeModalError('Vui lòng nhập số tài khoản ngân hàng để nhận lại tiền thừa!');
        return;
      }
      if (!exchangeRefundAccountHolder.trim()) {
        setExchangeModalError('Vui lòng nhập tên chủ tài khoản (in hoa không dấu) để nhận lại tiền thừa!');
        return;
      }
    }

    // Nếu cần bù tiền và khách chọn thanh toán qua VietQR PayOS
    if (isPayOSRedirect) {
      const amountToPay = exchangePreviewData.duoc_doi_ngay
        ? exchangePreviewData.tien_con_thieu
        : exchangePreviewData.can_bu_coc;
      
      const orderForPayment = exchangeModalOrder;
      setExchangeModalOrder(null);
      setIsExchangeAccountModalOpen(false);
      handleOpenVietQRPayment(orderForPayment, amountToPay);
      return;
    }

    // Nếu không đủ cọc thì chặn không cho đổi trực tiếp
    if (!exchangePreviewData.duoc_doi_ngay && exchangePreviewData.can_bu_coc > 0) {
      setExchangeModalError(`Tiền cọc chưa đủ 30% sân mới! Bạn cần thanh toán bù thêm ${formatCurrency(exchangePreviewData.can_bu_coc)} tiền cọc để đổi sân.`);
      return;
    }

    setExchangeSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/xac-nhan-doi-san`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_don_dat: exchangeModalOrder.id,
          ma_san_moi: exchangeSelectedPitchId,
          ngay_da_moi: exchangeSelectedDate,
          gio_bat_dau_moi: exchangeSelectedSlot.gio_bat_dau,
          gio_ket_thuc_moi: exchangeSelectedSlot.gio_ket_thuc,
          ly_do_doi: exchangeReason || 'Khách hàng đổi sân',
          hinh_thuc_nhan_tien_thua: exchangePreviewData.tien_thua > 0 ? exchangeRefundBankName : null,
          ten_ngan_hang: exchangeRefundBankName !== 'Nhận tiền mặt tại quầy' ? exchangeRefundBankName : null,
          so_tai_khoan: exchangeRefundBankAccount || null,
          ten_chu_tai_khoan: exchangeRefundAccountHolder ? toUpperCaseNoAccents(exchangeRefundAccountHolder) : null,
          tien_bu_da_tra: 0
        })
      });

      const data = await res.json();
      if (data.success) {
        if (myLockedExchangeSlotsRef.current.length > 0) {
          socketRef.current?.emit('unlock_slots', myLockedExchangeSlotsRef.current);
          setMyLockedExchangeSlots([]);
        }
        socketRef.current?.emit('booking_updated');
        setToastMessage({
          type: 'success',
          text: `✅ Đổi sang ${data.data?.ten_san || 'sân mới'} (${formatDateDMY(exchangeSelectedDate)} ${exchangeSelectedSlot.gio_bat_dau.slice(0, 5)} - ${exchangeSelectedSlot.gio_ket_thuc.slice(0, 5)}) thành công!`
        });
        setExchangeModalOrder(null);
        setIsExchangeAccountModalOpen(false);
        setExchangePreviewData(null);
        fetchBookingHistory(currentUser);
      } else {
        setExchangeModalError(data.message || 'Không thể đổi sân, vui lòng kiểm tra lại!');
      }
    } catch (err: any) {
      setExchangeModalError(err.message || 'Lỗi kết nối khi đổi sân!');
    } finally {
      setExchangeSubmitting(false);
    }
  };

  // Helper kiểm tra đơn đặt đã qua ngày/giờ thi đấu hay chưa
  const isOrderPastTime = useCallback((item: IDonDatSan) => {
    if ((item as any).da_qua_gio === 1 || (item as any).da_qua_gio === true) return true;
    if (!item.ngay_da) return false;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
    const currentDate = String(now.getDate()).padStart(2, '0');
    const todayStr = `${currentYear}-${currentMonth}-${currentDate}`;

    if (item.ngay_da < todayStr) return true;
    if (item.ngay_da > todayStr) return false;

    const timeToCheck = item.gio_ket_thuc || item.gio_bat_dau;
    if (!timeToCheck) return false;

    const [h, m] = timeToCheck.split(':').map(Number);
    const currentH = now.getHours();
    const currentM = now.getMinutes();

    if (h < currentH) return true;
    if (h === currentH && (m !== undefined ? m : 0) <= currentM) return true;

    return false;
  }, []);

  // Helper trigger Toast thông báo
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Helper chuẩn hóa ngày đá của đơn về định dạng YYYY-MM-DD để so sánh chính xác
  const normalizeOrderDateStr = (dateStr?: string): string => {
    if (!dateStr) return '';
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else if (parts[2]?.length === 4) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts[2]?.length === 4) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    return dateStr;
  };

  // Hàm đặt lại bộ lọc về mặc định
  const resetFilter = () => {
    setFilterType('ALL');
    setCustomStartDate('');
    setCustomEndDate('');
  };

  // Label hiển thị trên nút Lọc thời gian
  const getFilterLabel = () => {
    switch (filterType) {
      case 'TODAY':
        return 'Hôm nay';
      case 'TOMORROW':
        return 'Ngày mai';
      case 'THIS_WEEK':
        return 'Tuần này';
      case 'THIS_MONTH':
        return 'Tháng này';
      case 'UPCOMING':
        return 'Sắp diễn ra';
      case 'PAST':
        return 'Đã qua giờ';
      case 'CUSTOM':
        if (customStartDate && customEndDate) {
          return `${formatDateDMY(customStartDate)} - ${formatDateDMY(customEndDate)}`;
        }
        if (customStartDate) return `Từ ${formatDateDMY(customStartDate)}`;
        if (customEndDate) return `Đến ${formatDateDMY(customEndDate)}`;
        return 'Tùy chọn';
      default:
        return 'Lọc thời gian';
    }
  };

  // Tính số lượng đơn đã hủy và đơn đổi sân
  const cancelledOrdersCount = useMemo(() => {
    return danhSachDon.filter((item) => item.trang_thai === 'DA_HUY' || Boolean(item.trang_thai_hoan)).length;
  }, [danhSachDon]);

  const exchangedOrdersCount = useMemo(() => {
    return danhSachDon.filter((item) => item.da_doi_san === 1 || Number(item.so_lan_doi) > 0).length;
  }, [danhSachDon]);

  // Danh sách đơn đặt sân đã được lọc theo mốc thời gian và trạng thái
  const danhSachDonFiltered = useMemo(() => {
    let list = danhSachDon;

    if (filterType === 'TODAY') {
      const todayStr = getLocalDateString(new Date());
      list = list.filter((item) => normalizeOrderDateStr(item.ngay_da) === todayStr);
    } else if (filterType === 'TOMORROW') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = getLocalDateString(tomorrow);
      list = list.filter((item) => normalizeOrderDateStr(item.ngay_da) === tomorrowStr);
    } else if (filterType === 'THIS_WEEK') {
      const now = new Date();
      const day = now.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const mondayStr = getLocalDateString(monday);
      const sundayStr = getLocalDateString(sunday);

      list = list.filter((item) => {
        const dStr = normalizeOrderDateStr(item.ngay_da);
        return dStr >= mondayStr && dStr <= sundayStr;
      });
    } else if (filterType === 'THIS_MONTH') {
      const now = new Date();
      const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      list = list.filter((item) => normalizeOrderDateStr(item.ngay_da).startsWith(yearMonth));
    } else if (filterType === 'UPCOMING') {
      list = list.filter((item) => !isOrderPastTime(item) && item.trang_thai !== 'DA_HUY');
    } else if (filterType === 'PAST') {
      list = list.filter((item) => isOrderPastTime(item));
    } else if (filterType === 'CUSTOM') {
      list = list.filter((item) => {
        const dStr = normalizeOrderDateStr(item.ngay_da);
        if (customStartDate && dStr < customStartDate) return false;
        if (customEndDate && dStr > customEndDate) return false;
        return true;
      });
    }

    // Lọc theo nút Đơn đã hủy hoặc Đơn đổi sân
    if (statusFilter === 'CANCELLED') {
      list = list.filter((item) => item.trang_thai === 'DA_HUY' || Boolean(item.trang_thai_hoan));
    } else if (statusFilter === 'EXCHANGED') {
      list = list.filter((item) => item.da_doi_san === 1 || Number(item.so_lan_doi) > 0);
    }

    return list;
  }, [danhSachDon, filterType, statusFilter, customStartDate, customEndDate, isOrderPastTime]);

  // Hàm copy văn bản
  const handleCopyText = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    showToast(`Đã sao chép ${fieldName} vào clipboard!`, 'info');
    setTimeout(() => setCopiedField(null), 2500);
  };

  // Hàm tải ảnh mã QR VietQR về máy (không mở tab mới, chống chặn CORS)
  const handleDownloadQRCode = async (qrUrl: string, fileName: string = 'Sport247_VietQR_MBBank.png') => {
    if (!qrUrl) return;
    try {
      showToast('Đang tải ảnh mã QR về máy...', 'info');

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

      showToast('Đã tải ảnh mã QR thành công về máy!', 'success');
    } catch (error) {
      console.warn('Lỗi tải trực tiếp blob qua proxy, chuyển sang kích hoạt tải bằng liên kết proxy:', error);
      try {
        const targetFileName = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
        const normalizedQrUrl = qrUrl.replace(/\.svg(\?|$)/i, '.png$1');
        const proxyUrl = `${API_BASE_URL}/thanh-toan/tai-qr?url=${encodeURIComponent(normalizedQrUrl)}&fileName=${encodeURIComponent(targetFileName)}`;

        const downloadLink = document.createElement('a');
        downloadLink.href = proxyUrl;
        downloadLink.download = targetFileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        showToast('Đang bắt đầu tải ảnh mã QR về máy!', 'success');
      } catch (fallbackErr) {
        showToast('Không thể tải ảnh tự động. Quý khách vui lòng chụp màn hình để quét mã!', 'error');
      }
    }
  };

  // Tải danh mục dịch vụ có sẵn
  const fetchAvailableServices = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dich-vu`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setAvailableServices(data.data);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách dịch vụ:', err);
    }
  };

  // Hàm tải dữ liệu lịch sử đặt sân thực tế từ CSDL SQL Server
  const fetchBookingHistory = useCallback(async (user: any) => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      let queryParams = new URLSearchParams();
      if (user?.id) queryParams.append('ma_nguoi_dung', String(user.id));
      if (user?.so_dien_thoai || user?.soDienThoai) queryParams.append('so_dien_thoai', user.so_dien_thoai || user.soDienThoai);
      if (user?.email) queryParams.append('email', user.email);

      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token')) : null;
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch(`${API_BASE_URL}/dat-san/lich-su-khach-hang?${queryParams.toString()}`, { headers });
      const data = await res.json();

      if (data.success && Array.isArray(data.data)) {
        setDanhSachDon(data.data);
      } else {
        setDanhSachDon([]);
        if (!data.success) {
          setErrorMessage(data.message || 'Không thể tải lịch sử đặt sân.');
        }
      }
    } catch (err: any) {
      console.error('Lỗi khi tải lịch sử đặt sân:', err);
      setErrorMessage('Không thể kết nối đến máy chủ Backend SQL Server.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Tải danh mục ngân hàng thật từ API VietQR / Napas
  const fetchRealBankList = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/thanh-toan/danh-sach-ngan-hang`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        setRealBankList(data.data);
        return;
      }
    } catch (e) {
      console.warn('Lỗi gọi API ngân hàng nội bộ:', e);
    }

    try {
      const resDirect = await fetch('https://api.vietqr.io/v2/banks');
      const dataDirect = await resDirect.json();
      if (dataDirect && dataDirect.code === '00' && Array.isArray(dataDirect.data)) {
        setRealBankList(dataDirect.data.map((b: any) => ({
          id: b.id,
          code: b.code,
          shortName: b.shortName || b.short_name,
          name: b.name,
          logo: b.logo
        })));
      }
    } catch (err) {
      console.error('Lỗi tải danh mục ngân hàng VietQR:', err);
    }
  };

  // Tự động đóng Toast thông báo sau 3.5 giây
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Đọc thông tin người dùng từ localStorage khi tải trang
  useEffect(() => {
    fetchAvailableServices();
    fetchRealBankList();
    try {
      const savedAuth = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        setCurrentUser(parsed);
        fetchBookingHistory(parsed);
      } else {
        setCurrentUser(null);
        setDanhSachDon([]);
      }
    } catch (e) {
      console.error('Lỗi đọc localStorage:', e);
      setCurrentUser(null);
      setDanhSachDon([]);
    }
  }, [fetchBookingHistory]);

  // Kết nối Real-time Socket.io đồng bộ trạng thái khóa ô thời gian và cập nhật đơn đặt
  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('⚡ [History] Real-time Socket connected:', socket.id);
    });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('booking_updated', () => {
      try {
        const savedAuth = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (savedAuth) {
          const parsed = JSON.parse(savedAuth);
          fetchBookingHistory(parsed);
        }
      } catch (e) {
        console.warn('Lỗi đọc currentUser khi sync socket:', e);
      }
      if (exchangeModalOrderRef.current && exchangeSelectedDateRef.current) {
        refetchExchangeBookedList(exchangeSelectedDateRef.current);
      }
    });

    return () => {
      if (myLockedExchangeSlotsRef.current.length > 0) {
        socket.emit('unlock_slots', myLockedExchangeSlotsRef.current);
      }
      socket.emit('unlock_all');
      socket.disconnect();
    };
  }, [fetchBookingHistory, refetchExchangeBookedList]);

  // =========================================================================
  // XỬ LÝ THÊM / CHỈNH SỬA DỊCH VỤ VÀO HÓA ĐƠN
  // =========================================================================
  const handleOpenAddServiceModal = (order: IDonDatSan) => {
    setSelectedOrderForService(order);
    const initialCart: { [key: number]: number } = {};
    
    // Nếu đơn hàng còn tiền thiếu (chưa thanh toán đủ), load dịch vụ hiện có để khách có thể thêm hoặc xóa
    if (order.tien_thieu && order.tien_thieu > 0 && Array.isArray(order.chi_tiet_dich_vu)) {
      order.chi_tiet_dich_vu.forEach((dv: any) => {
        if (dv.ma_dich_vu && dv.so_luong) {
          initialCart[dv.ma_dich_vu] = Number(dv.so_luong);
        }
      });
    }
    // Nếu đơn đã thanh toán xong hoàn toàn -> cart khởi tạo trống để chỉ thêm dịch vụ mới
    setServiceCart(initialCart);
  };

  const handleUpdateServiceQuantity = (serviceId: number, delta: number) => {
    setServiceCart((prev) => {
      const current = prev[serviceId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const updated = { ...prev };
        delete updated[serviceId];
        return updated;
      }
      return { ...prev, [serviceId]: next };
    });
  };

  const calculateAddedServicesTotal = () => {
    let total = 0;
    Object.entries(serviceCart).forEach(([sId, qty]) => {
      const item = availableServices.find((s) => s.id === Number(sId));
      if (item && qty > 0) {
        total += item.don_gia * qty;
      }
    });
    return total;
  };

  // Khi nhấn Xác nhận thêm vào đơn -> Lưu trực tiếp vào CSDL qua Stored Procedure sp_CapNhatDichVuDonDat, tăng tiền còn thiếu, không hiện VietQR
  const handleConfirmAddServices = async () => {
    if (!selectedOrderForService) return;
    setIsAddingService(true);

    try {
      const currentOrder = selectedOrderForService;
      
      // Lấy toàn bộ ID dịch vụ ban đầu và dịch vụ trong giỏ
      const allServiceIds = new Set<number>();
      if (currentOrder.tien_thieu && currentOrder.tien_thieu > 0 && Array.isArray(currentOrder.chi_tiet_dich_vu)) {
        currentOrder.chi_tiet_dich_vu.forEach((dv: any) => {
          if (dv.ma_dich_vu) allServiceIds.add(Number(dv.ma_dich_vu));
        });
      }
      Object.keys(serviceCart).forEach((id) => allServiceIds.add(Number(id)));

      // Gọi Stored Procedure cập nhật từng dịch vụ (thêm, sửa số lượng, hoặc xóa hoàn kho)
      for (const sId of Array.from(allServiceIds)) {
        const newQty = serviceCart[sId] || 0;
        await fetch(`${API_BASE_URL}/dich-vu/cap-nhat-don`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ma_don_dat: currentOrder.id,
            ma_dich_vu: sId,
            so_luong: newQty
          })
        });
      }

      // Không hiển thị toast nổi khi xác nhận thêm dịch vụ theo yêu cầu
      setSelectedOrderForService(null);
      setServiceCart({});
      await fetchBookingHistory(currentUser);
    } catch (err: any) {
      console.error('Lỗi khi lưu dịch vụ vào đơn:', err);
      showToast('Lỗi khi cập nhật dịch vụ vào CSDL!', 'error');
    } finally {
      setIsAddingService(false);
    }
  };

  // =========================================================================
  // XỬ LÝ THANH TOÁN VIETQR PAYOS (MB BANK) CHO KHOẢN TIỀN CÒN THIẾU
  // =========================================================================
  const handleOpenVietQRPayment = async (order: IDonDatSan, customAmount?: number) => {
    setSelectedOrderForPayment(order);
    setIsPaymentSuccess(false);
    setPayOSAlertMessage('');
    setIsCreatingPayOS(true);

    const amountToPay = customAmount && customAmount > 0 
      ? customAmount 
      : (order.tien_thieu && order.tien_thieu > 0 ? order.tien_thieu : (order.tong_tien || 10000));

    try {
      const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/tao-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ma_don_dat: order.id,
          so_tien: amountToPay,
          loai_thanh_toan: 'TRA_HET',
          ho_ten: order.ten_khach_hang || currentUser?.ho_ten || 'Khách Hàng',
          so_dien_thoai: order.sdt_khach_hang || currentUser?.so_dien_thoai || '0900000000'
        })
      });

      const data = await res.json();
      if (data.success && data.data) {
        setPayOSData(data.data);
      } else {
        showToast(data.message || 'Không thể tạo mã VietQR PayOS MB Bank!', 'error');
        setSelectedOrderForPayment(null);
      }
    } catch (err) {
      console.error('Lỗi khi tạo mã VietQR PayOS:', err);
      showToast('Lỗi kết nối đến cổng thanh toán VietQR PayOS!', 'error');
      setSelectedOrderForPayment(null);
    } finally {
      setIsCreatingPayOS(false);
    }
  };

  // Polling kiểm tra trạng thái thanh toán PayOS định kỳ mỗi 2.5 giây khi mở QR Modal
  useEffect(() => {
    if (!payOSData?.orderCode || isPaymentSuccess || !selectedOrderForPayment) {
      return;
    }

    const interval = setInterval(() => {
      checkPayOSStatus(payOSData.orderCode, false);
    }, 2500);

    return () => clearInterval(interval);
  }, [payOSData?.orderCode, isPaymentSuccess, selectedOrderForPayment]);

  // Kiểm tra trạng thái giao dịch PayOS
  const checkPayOSStatus = async (orderCode: number, manual: boolean = false) => {
    if (!orderCode) return;
    if (manual) {
      setIsCheckingPayOS(true);
      setPayOSAlertMessage('');
    }

    try {
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/trang-thai/${orderCode}`);
      const data = await res.json();

      if (data.success && data.isPaid) {
        setIsPaymentSuccess(true);
        setPayOSAlertMessage('');
        showToast('🎉 MB Bank đã ghi nhận thanh toán thành công! Đơn hàng đã được thanh toán hoàn tất.', 'success');
        await fetchBookingHistory(currentUser);
      } else if (manual) {
        setPayOSAlertMessage('Sport 247 chưa nhận được tiền chuyển khoản! Quý khách vui lòng quét mã chuyển tiền hoặc thử lại sau vài giây.');
      }
    } catch (err) {
      console.error('Lỗi khi kiểm tra PayOS status:', err);
      if (manual) {
        setPayOSAlertMessage('Không thể kiểm tra giao dịch PayOS lúc này. Vui lòng thử lại sau.');
      }
    } finally {
      if (manual) setIsCheckingPayOS(false);
    }
  };

  const handleCloseQRModal = () => {
    setSelectedOrderForPayment(null);
    setPayOSData(null);
    setIsPaymentSuccess(false);
    setPayOSAlertMessage('');
    fetchBookingHistory(currentUser);
  };

  // =========================================================================
  // TÍNH TOÁN THỐNG KÊ NHANH (CHUẨN HÓA ĐỒNG BỘ CSDL)
  // =========================================================================
  const totalBookings = danhSachDon.length;

  // Số lượng đơn Đã đặt cọc (chưa trả đủ và có tiền cọc/đã nhận > 0)
  const daCocCount = danhSachDon.filter((don) => {
    const st = (don.trang_thai || '').toUpperCase();
    if (st.includes('HUY')) return false;
    const isOrderPaid = st === 'DA_THANH_TOAN' || st === 'HOAN_THANH' || st === 'KET_THUC';
    if (isOrderPaid) return false;
    const tongTien = Number(don.tong_tien) || 0;
    const tienCoc = don.tien_coc !== undefined && don.tien_coc !== null ? Number(don.tien_coc) : Math.round(tongTien * 0.3);
    const tienDaNhan = don.tien_da_nhan !== undefined && don.tien_da_nhan !== null ? Number(don.tien_da_nhan) : (st === 'DA_COC' ? tienCoc : 0);
    const tienThieu = don.tien_thieu !== undefined && don.tien_thieu !== null ? Number(don.tien_thieu) : Math.max(0, tongTien - tienDaNhan);
    return !isOrderPaid && (st === 'DA_COC' || (tienDaNhan > 0 && tienThieu > 0));
  }).length;

  // Số lượng đơn Đã thanh toán (100% hoặc hoàn thành)
  const daThanhToanCount = danhSachDon.filter((don) => {
    const st = (don.trang_thai || '').toUpperCase();
    if (st.includes('HUY')) return false;
    const isOrderPaid = st === 'DA_THANH_TOAN' || st === 'HOAN_THANH' || st === 'KET_THUC';
    if (isOrderPaid) return true;
    const tongTien = Number(don.tong_tien) || 0;
    const tienDaNhan = don.tien_da_nhan !== undefined && don.tien_da_nhan !== null ? Number(don.tien_da_nhan) : 0;
    const tienThieu = don.tien_thieu !== undefined && don.tien_thieu !== null ? Number(don.tien_thieu) : Math.max(0, tongTien - tienDaNhan);
    return (tongTien > 0 && tienDaNhan >= tongTien) || (tienThieu <= 0 && tienDaNhan > 0);
  }).length;

  const totalSpent = danhSachDon
    .filter((don) => !(don.trang_thai || '').toUpperCase().includes('HUY'))
    .reduce((sum, don) => sum + (Number(don.tong_tien) || 0), 0);

  // Helper hiển thị badge trạng thái chuẩn hóa đồng bộ toàn hệ thống
  const renderStatusBadge = (status: string, tienThieu: number = 0, tienDaNhan: number = 0, tongTien: number = 0, item?: IDonDatSan) => {
    const s = (status || '').toUpperCase();
    if (s.includes('HUY')) {
      if (item?.trang_thai_hoan === 'CHO_HOAN') {
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-sm animate-pulse" title="Đơn đã hủy - Đang chờ BQL chuyển khoản hoàn tiền">
            <Clock className="w-3 h-3 text-amber-400" />
            Chờ hoàn tiền {item.so_tien_hoan ? `(${formatCurrency(item.so_tien_hoan)})` : ''}
          </span>
        );
      }
      if (item?.trang_thai_hoan === 'DA_HOAN') {
        if (item.so_tien_hoan && item.so_tien_hoan > 0) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm" title="Đã hoàn tiền thành công">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              Đã hoàn tiền ({formatCurrency(item.so_tien_hoan)})
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-500/20 text-slate-400 border border-slate-500/30" title="Đã hủy đơn (Hủy sát giờ hoặc không hoàn)">
            <AlertCircle className="w-3 h-3 text-slate-400" />
            Đã hủy (0đ hoàn)
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
          <AlertCircle className="w-3 h-3 text-rose-400" />
          Đã hủy
        </span>
      );
    }
    if (s === 'CHO_XAC_NHAN' || s.includes('XAC_NHAN')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 shadow-sm" title="Chuyển khoản sai nội dung - Đang chờ quản lý xác nhận">
          <AlertCircle className="w-3 h-3 text-amber-400" />
          Chờ xác nhận (Sai ND)
        </span>
      );
    }
    const isPaid = (tongTien > 0 && tienDaNhan >= tongTien) || (tienThieu <= 0 && tienDaNhan > 0) || s === 'DA_THANH_TOAN' || s === 'HOAN_THANH';
    if (isPaid) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm">
          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
          Đã thanh toán
        </span>
      );
    }
    const isDeposit = s === 'DA_COC' || (tienDaNhan > 0 && tienThieu > 0);
    if (isDeposit) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm">
          <CheckCircle2 className="w-3 h-3 text-teal-400" />
          Đã cọc
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-sm">
        <Clock3 className="w-3 h-3 text-amber-400" />
        Chưa thanh toán
      </span>
    );
  };


  return {
    toastMessage,
    errorMessage,
    isLoading,
    danhSachDon,
    currentUser,
    selectedOrderForService,
    setSelectedOrderForService,
    availableServices,
    serviceCart,
    setToastMessage,
    isAddingService,
    setIsAddingService,
    selectedOrderForPayment,
    setSelectedOrderForPayment,
    selectedOrderForDetail,
    setSelectedOrderForDetail,
    payOSData,
    setPayOSData,
    isCreatingPayOS,
    setIsCreatingPayOS,
    isCheckingPayOS,
    setIsCheckingPayOS,
    isPaymentSuccess,
    setIsPaymentSuccess,
    copiedField,
    setCopiedField,
    payOSAlertMessage,
    setPayOSAlertMessage,
    cancelModalOrder,
    setCancelModalOrder,
    cancelBankName,
    setCancelBankName,
    cancelBankAccount,
    setCancelBankAccount,
    cancelAccountHolder,
    setCancelAccountHolder,
    cancelReason,
    setCancelReason,
    isSubmittingCancel,
    setIsSubmittingCancel,
    cancelModalError,
    setCancelModalError,
    realBankList,
    setRealBankList,
    filterType,
    setFilterType,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    isTimeFilterModalOpen,
    setIsTimeFilterModalOpen,
    statusFilter,
    setStatusFilter,
    openActionMenuId,
    setOpenActionMenuId,
    exchangeModalOrder,
    setExchangeModalOrder,
    exchangePitchList,
    setExchangePitchList,
    exchangeSlotList,
    setExchangeSlotList,
    exchangeBookedList,
    setExchangeBookedList,
    exchangeSelectedDate,
    setExchangeSelectedDate,
    exchangeSelectedPitchId,
    setExchangeSelectedPitchId,
    exchangeSelectedSlot,
    setExchangeSelectedSlot,
    exchangeReason,
    setExchangeReason,
    exchangePreviewData,
    setExchangePreviewData,
    exchangeLoadingPreview,
    setExchangeLoadingPreview,
    exchangeSubmitting,
    setExchangeSubmitting,
    exchangeModalError,
    setExchangeModalError,
    socketRef,
    lockedSlots,
    setLockedSlots,
    myLockedExchangeSlots,
    setMyLockedExchangeSlots,
    exchangeModalOrderRef,
    exchangeSelectedDateRef,
    myLockedExchangeSlotsRef,
    exchangeCategoryList,
    setExchangeCategoryList,
    exchangeSelectedCategory,
    setExchangeSelectedCategory,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    categoryDropdownRef,
    isScheduleMatrixModalOpen,
    setIsScheduleMatrixModalOpen,
    isExchangeAccountModalOpen,
    setIsExchangeAccountModalOpen,
    matrixFilterPitchId,
    setMatrixFilterPitchId,
    matrixOnlyAvailable,
    setMatrixOnlyAvailable,
    matrixPickedPitch,
    setMatrixPickedPitch,
    matrixPickedStartSlot,
    setMatrixPickedStartSlot,
    matrixPickedDuration,
    setMatrixPickedDuration,
    currentCategoryPitches,
    displayedPitchesInMatrix,
    displayedSlotsInMatrix,
    exchangeRefundBankName,
    setExchangeRefundBankName,
    exchangeRefundBankAccount,
    setExchangeRefundBankAccount,
    exchangeRefundAccountHolder,
    setExchangeRefundAccountHolder,
    calculateCancelRefund,
    handleOpenCancelModal,
    handleConfirmCancelOrder,
    canExchangeOrder,
    handleCloseExchangeModal,
    handleProceedToAccountStep,
    refetchExchangeBookedList,
    handleOpenExchangeModal,
    handleDateChangeExchange,
    isNextSlotAvailable,
    getCoveredSlotKeysForExchange,
    isDurationValidForPickedSlot,
    handleSelectSlotExchange,
    handleSlotClickInMatrix,
    handleSelectDurationInMatrix,
    handleCloseScheduleMatrixModal,
    handleConfirmMatrixSelection,
    isSlotBookedForExchange,
    handleConfirmExchangeOrder,
    isOrderPastTime,
    showToast,
    normalizeOrderDateStr,
    resetFilter,
    getFilterLabel,
    cancelledOrdersCount,
    exchangedOrdersCount,
    danhSachDonFiltered,
    handleCopyText,
    handleDownloadQRCode,
    fetchAvailableServices,
    fetchBookingHistory,
    fetchRealBankList,
    handleOpenAddServiceModal,
    handleUpdateServiceQuantity,
    calculateAddedServicesTotal,
    handleConfirmAddServices,
    handleOpenVietQRPayment,
    checkPayOSStatus,
    handleCloseQRModal,
    totalBookings,
    daCocCount,
    daThanhToanCount,
    totalSpent,
    renderStatusBadge,
    router,
    isDarkMode,
    setIsDarkMode,
    toggleTheme
  };
}

export type HistoryPageCtx = ReturnType<typeof useHistoryPage>;
