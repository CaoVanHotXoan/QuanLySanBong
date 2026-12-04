import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { VietQR } from 'vietqr';
import {
  List,
  LayoutGrid,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar as CalendarIcon,
  Settings,
  Home,
  Receipt,
  Book,
  LandPlot,
  Shirt,
  LogIn,
  LogOut,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock as LockIcon,
  CalendarCheck,
  User as UserIcon,
  ArrowRight,
  Search,
  Filter,
  Users,
  Activity,
  Sparkles,
  TrendingUp,
  CircleDot,
  RefreshCw,
  AlertCircle,
  XCircle,
  Zap,
  Phone,
  SlidersHorizontal,
  DollarSign,
  Globe,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  User,
  Save,
  CreditCard,
  PlusCircle,
  FileText,
  Check,
  Bell,
  QrCode,
  Copy,
  Download,
  Banknote,
  Smartphone,
  ArrowRightLeft,
  AlertTriangle,
  Tag,
  Ticket,
  Percent,
  Crown,
} from 'lucide-react';
import Login, { AuthUser } from './Login/login';
import { useBookingSync } from '../hooks/useBookingSync';
import { useAppTheme } from '../hooks/useAppTheme';

// =====================================================================
// 1. INTERFACES & API CONFIG (ĐỒNG BỘ CSDL SQL SERVER & REALTIME)
// =====================================================================

interface LoaiSan {
  id: number;
  ten_loai: string;
  mo_ta: string;
  icon?: string | null;
  trang_thai?: boolean;
}

interface SanBong {
  id: number;
  ma_co_so?: number;
  ma_loai_san: number;
  ten_san: string;
  ten_loai: string;
  don_gia_phut: number;
  gia_mac_dinh?: number;
  hinh_anh?: string;
  mo_ta?: string;
  trang_thai: 'SAN_SANG' | 'BAO_TRI';
  tien_ich?: string | null;
}

type TrangThaiSlot = 'TRONG' | 'CHO_XAC_NHAN' | 'DA_CHOT';

interface SlotLichSan {
  ma_san: number;
  gio_bat_dau: string; // VD: '06:00'
  gio_ket_thuc: string; // VD: '06:30'
  trang_thai: TrangThaiSlot;
  ma_don_dat?: number;
  ten_khach_hang?: string;
  so_dien_thoai?: string;
  gio_bat_dau_don?: string;
  gio_ket_thuc_don?: string;
  gia_ap_dung: number;
}

interface KhungGioItem {
  start: string;
  end: string;
  label: string;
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

// POS Interfaces
export interface SelectedSlotItem {
  id: string; // VD: 'pitch_1_06:00'
  ten_san: string;
  gio_da: string;
  gia_tien: number;
}

export interface SelectedPitchOrder {
  pitch: SanBong;
  startTime: string;
  endTime: string;
  durationMin: number;
  price: number;
}

export interface SelectedServiceItem {
  id: number;
  ten_dich_vu: string;
  so_luong: number;
  don_gia: number;
  don_vi: string;
  so_luong_da_tra?: number;
}

export interface ServiceItemOrder {
  id: number;
  ten_dich_vu: string;
  so_luong: number;
  don_gia: number;
  thanh_tien: number;
}

export interface DonDatSanPOS {
  id: number | string;
  ma_don_dat: string; // VD: 'HD-2026-001'
  ten_khach_hang: string;
  so_dien_thoai: string;
  ten_san: string;
  ma_san?: number;
  ma_co_so?: number;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  ngay_da: string;
  ngay_da_dmy?: string;
  tien_san: number;
  dich_vu: ServiceItemOrder[];
  tong_tien: number;
  so_tien_da_tra?: number;
  trang_thai: 'Chờ thanh toán' | 'Đã thanh toán' | 'Đã hủy' | string;
  nguon_dat?: 'pos' | 'web' | string;
  trang_thai_vao_san?: string;
  da_vao_san?: boolean;
  gio_vao_san?: string;
  ngay_tao: string;
}

export interface POSNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  amount?: number;
  type: 'payment' | 'booking';
}

// Danh sách khung giờ chuẩn theo giờ từ 06:00 đến 20:00 (6h, 7h, 8h .. 19h)
const DEFAULT_TIME_SLOTS: KhungGioItem[] = [];
for (let h = 6; h <= 19; h++) {
  DEFAULT_TIME_SLOTS.push({
    start: `${String(h).padStart(2, '0')}:00`,
    end: `${String(h + 1).padStart(2, '0')}:00`,
    label: `${h}h`,
  });
}

export interface DichVuCSDL {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh?: string;
  ton_kho?: number;
  hinh_anh?: string | null;
}

// Cấu hình URL Backend & Socket.IO
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://localhost:5000');

function isTimeOverlapping(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

function formatDateToISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseBookingDateISO(rawDate: any): string {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[1].padStart(2, '0')}`;
  }
  return str.substring(0, 10);
}

// Helper định dạng ngày YYYY-MM-DD sang DD/MM/YYYY (Ngày/Tháng/Năm chuẩn Việt Nam)
function formatDateDMY(dateVal?: string | Date | null): string {
  if (!dateVal) return '';
  const dateStr = typeof dateVal === 'string' ? dateVal.trim() : (dateVal instanceof Date ? dateVal.toISOString() : String(dateVal).trim());
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) return dateStr;
  const raw = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const parts = raw.split('-');
  if (parts.length === 3 && parts[0].length === 4) {
    return `${parts[2].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[0]}`;
  }
  return raw.substring(0, 10);
}

function isWaitingBookingExpired(order: any, now: Date = new Date()): boolean {
  if (!order || order.da_vao_san === true || order.da_vao_san === 1 || String(order.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA') {
    return false;
  }

  const status = String(order.trang_thai || '').toLowerCase();
  if (status === 'da_huy' || status === 'đã hủy' || status === 'ket_thuc' || status === 'hoan_thanh') {
    return false;
  }

  const today = formatDateToISO(now);
  const orderDate = parseBookingDateISO(order.ngay_da);
  if (orderDate && orderDate > today) return false;
  if (orderDate && orderDate < today) return true;

  const endTime = String(order.khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
    String(order.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
  if (!endTime) return false;

  const [endHour, endMinute] = endTime.split(':').map(Number);
  return Number.isInteger(endHour) && Number.isInteger(endMinute) &&
    now.getHours() * 60 + now.getMinutes() >= endHour * 60 + endMinute;
}

// Helper kiểm tra đơn đặt/hóa đơn đã qua ngày hoặc qua thời gian kết thúc chưa
function isBookingExpired(item: any): boolean {
  if (!item) return false;
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
  const currentDay = String(now.getDate()).padStart(2, '0');
  const todayISO = `${currentYear}-${currentMonth}-${currentDay}`;

  const bDate = item.ngay_da ? String(item.ngay_da).substring(0, 10) : todayISO;

  // 1. Nếu ngày đá trước hôm nay -> Đã qua ngày
  if (bDate < todayISO) {
    return true;
  }

  // 2. Nếu ngày đá sau hôm nay -> Vẫn còn hạn trong tương lai
  if (bDate > todayISO) {
    return false;
  }

  // 3. Nếu ngày đá là hôm nay -> So sánh mốc giờ kết thúc
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const timeEnd = (item.gio_ket_thuc || item.gio_bat_dau || '').substring(0, 5);
  if (!timeEnd) return false;

  const [hStr, mStr] = timeEnd.split(':');
  const endMinutes = parseInt(hStr, 10) * 60 + parseInt(mStr || '0', 10);

  return endMinutes <= currentMinutes;
}

// Âm thanh thông báo khi có giao dịch chuyển khoản thành công
function playNotificationChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const audioCtx = new AudioContextClass();
    const now = audioCtx.currentTime;

    // Nốt thứ 1 (Tone cao 1)
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Nốt thứ 2 (Tone cao 2 - Ting!)
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12); // A5
    gain2.gain.setValueAtTime(0.25, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.6);
  } catch (e) {
    console.warn('Audio notification unavailable:', e);
  }
}

interface PitchTimeInputsProps {
  item: SelectedPitchOrder;
  isMainLoadedPitch: boolean;
  maxAvail: string;
  isDarkMode: boolean;
  onUpdatePitchTime: (pitchId: number, newStart: string, newEnd: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning', title?: string) => void;
  calculateMinutesDiff: (start: string, end: string) => number;
  addMinutesToTimeStr: (timeStr: string, minutes: number) => string;
}

function PitchTimeInputs({
  item,
  isMainLoadedPitch,
  maxAvail,
  isDarkMode,
  onUpdatePitchTime,
  showToast,
  calculateMinutesDiff,
  addMinutesToTimeStr,
}: PitchTimeInputsProps) {
  const [startInput, setStartInput] = useState<string>(item.startTime || '10:30');
  const [endInput, setEndInput] = useState<string>(item.endTime || '11:00');

  useEffect(() => {
    setStartInput(item.startTime || '');
  }, [item.startTime]);

  useEffect(() => {
    setEndInput(item.endTime || '');
  }, [item.endTime]);

  const handleCurrentTime = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hh}:${mm}`;
    const duration = calculateMinutesDiff(item.startTime, item.endTime) || 60;
    let nextEndTime = item.endTime;
    if (!nextEndTime || nextEndTime <= currentTimeStr) {
      nextEndTime = addMinutesToTimeStr(currentTimeStr, duration);
    }
    setStartInput(currentTimeStr);
    setEndInput(nextEndTime);
    onUpdatePitchTime(item.pitch.id, currentTimeStr, nextEndTime);
  };

  const handleStartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^0-9:]/g, '');
    if (val.length === 2 && !val.includes(':') && startInput.length < 2) {
      val = val + ':';
    }
    setStartInput(val);

    if (val.length === 5) {
      const parts = val.split(':');
      const hh = Number(parts[0]);
      const mm = Number(parts[1]);
      if (isNaN(hh) || isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
        showToast(`Giờ bắt đầu (${val}) không hợp lệ (00:00 - 23:59)!`, 'warning', 'Giờ Không Hợp Lệ');
        return;
      }
      let nextEnd = endInput;
      if (!nextEnd || nextEnd <= val) {
        const prevDuration = calculateMinutesDiff(item.startTime, item.endTime) || 60;
        nextEnd = addMinutesToTimeStr(val, prevDuration);
        setEndInput(nextEnd);
      }
      onUpdatePitchTime(item.pitch.id, val, nextEnd);
    }
  };

  const handleStartBlur = () => {
    if (startInput.length < 5) {
      if (startInput.length >= 1 && startInput.length <= 2) {
        const hh = Number(startInput);
        if (hh >= 0 && hh <= 23) {
          const formatted = `${String(hh).padStart(2, '0')}:00`;
          setStartInput(formatted);
          let nextEnd = endInput;
          if (!nextEnd || nextEnd <= formatted) {
            nextEnd = addMinutesToTimeStr(formatted, 60);
            setEndInput(nextEnd);
          }
          onUpdatePitchTime(item.pitch.id, formatted, nextEnd);
          return;
        }
      }
      setStartInput(item.startTime || '10:30');
    }
  };

  const handleEndChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/[^0-9:]/g, '');
    if (val.length === 2 && !val.includes(':') && endInput.length < 2) {
      val = val + ':';
    }
    setEndInput(val);

    if (val.length === 5) {
      const parts = val.split(':');
      const hh = Number(parts[0]);
      const mm = Number(parts[1]);
      if (isNaN(hh) || isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
        showToast(`Giờ kết thúc (${val}) không hợp lệ (00:00 - 23:59)!`, 'warning', 'Giờ Không Hợp Lệ');
        return;
      }
      if (val <= startInput) {
        showToast(`Giờ kết thúc (${val}) phải sau giờ bắt đầu (${startInput})!`, 'warning', 'Giờ Không Hợp Lệ');
        return;
      }
      if (isMainLoadedPitch && val > maxAvail) {
        showToast(`⚠️ Sân chỉ trống đến ${maxAvail} (có ca đặt lúc ${maxAvail}). Vui lòng chọn sân khác để đá tiếp!`, 'warning', 'Trùng Lịch Sân');
        return;
      }
      onUpdatePitchTime(item.pitch.id, startInput, val);
    }
  };

  const handleEndBlur = () => {
    if (endInput.length < 5) {
      if (endInput.length >= 1 && endInput.length <= 2) {
        const hh = Number(endInput);
        if (hh >= 0 && hh <= 23) {
          const formatted = `${String(hh).padStart(2, '0')}:00`;
          if (formatted > startInput) {
            setEndInput(formatted);
            onUpdatePitchTime(item.pitch.id, startInput, formatted);
            return;
          }
        }
      }
      setEndInput(item.endTime || '11:00');
    } else if (endInput <= startInput) {
      setEndInput(item.endTime || '11:00');
    }
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <div>
        <div className="flex items-center justify-between h-6 mb-1 px-0.5">
          <span className={`text-[10.5px] font-extrabold flex items-center gap-1 whitespace-nowrap ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
            <Clock className="w-3 h-3 text-emerald-500 shrink-0" /> Bắt đầu
          </span>
          {!isMainLoadedPitch && (
            <button
              type="button"
              onClick={handleCurrentTime}
              className={`text-[9px] px-2 py-0.5 rounded-full font-black flex items-center gap-1 transition-all cursor-pointer border active:scale-95 shadow-xs ${isDarkMode
                ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-400'
                }`}
              title="Điền thời gian hiện tại vào ô bắt đầu"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Hiện tại</span>
            </button>
          )}
        </div>
        <input
          type="text"
          list={`pos_time_list_start_${item.pitch.id}`}
          maxLength={5}
          placeholder="13:30"
          disabled={isMainLoadedPitch}
          value={startInput}
          onChange={handleStartChange}
          onBlur={handleStartBlur}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          className={`w-full px-2.5 py-1.5 rounded-xl border font-mono font-bold text-xs focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all ${isMainLoadedPitch
            ? (isDarkMode ? 'opacity-80 bg-slate-900 border-slate-700 cursor-not-allowed text-slate-300' : 'opacity-80 bg-slate-100 border-slate-300 cursor-not-allowed text-slate-600')
            : isDarkMode
              ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-600'
              : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-sm'
            }`}
        />
        <datalist id={`pos_time_list_start_${item.pitch.id}`}>
          {TIME_OPTIONS_24H.map((t) => (
            <option key={`opt_s_${t}`} value={t} />
          ))}
        </datalist>
      </div>

      <div>
        <div className="flex items-center justify-between h-6 mb-1 px-0.5">
          <span className={`text-[10.5px] font-extrabold flex items-center gap-1 whitespace-nowrap ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
            <Clock className="w-3 h-3 text-amber-500 shrink-0" /> Kết thúc
          </span>
          <span className={`text-[9.5px] font-semibold tracking-tight ${isDarkMode ? 'text-slate-500' : 'text-slate-600'}`}>
            24h
          </span>
        </div>
        <input
          type="text"
          list={`pos_time_list_end_${item.pitch.id}`}
          maxLength={5}
          placeholder="14:00"
          value={endInput}
          onChange={handleEndChange}
          onBlur={handleEndBlur}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          className={`w-full px-2.5 py-1.5 rounded-xl border font-mono font-bold text-xs focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all ${isDarkMode
            ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-600'
            : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 shadow-sm'
            }`}
        />
        <datalist id={`pos_time_list_end_${item.pitch.id}`}>
          {TIME_OPTIONS_24H.filter((t) => !isMainLoadedPitch || t <= maxAvail).map((t) => (
            <option key={`opt_e_${t}`} value={t} />
          ))}
        </datalist>
      </div>
    </div>
  );
}

export default function ManagementSystem() {
  const router = useRouter();

  // -------------------------------------------------------------
  // REAL-TIME SYNC HOOK (localStorage + CustomEvent cross-tab)
  // -------------------------------------------------------------
  const {
    orders: syncOrders,
    addOrder: addSyncOrder,
    updateOrderStatus: updateSyncOrderStatus,
  } = useBookingSync();

  // -------------------------------------------------------------
  // STATE GIAO DIỆN & THEME (ĐỒNG BỘ THỜI GIAN THỰC TOÀN HỆ THỐNG)
  // -------------------------------------------------------------
  const { isDarkMode, setIsDarkMode, toggleTheme } = useAppTheme(true);
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [isCalendarOpen, setIsCalendarOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('home');
  const [calendarViewDate, setCalendarViewDate] = useState<Date>(() => new Date());

  // -------------------------------------------------------------
  // STATE DỮ LIỆU SÂN BÓNG & LỊCH ĐẶT SÂN TỪ SQL SERVER CŨ
  // -------------------------------------------------------------
  const [sanBongList, setSanBongList] = useState<SanBong[]>([]);
  const [loaiSanList, setLoaiSanList] = useState<LoaiSan[]>([]);
  const [dichVuList, setDichVuList] = useState<DichVuCSDL[]>([]);
  const [timeSlotsList, setTimeSlotsList] = useState<KhungGioItem[]>(DEFAULT_TIME_SLOTS);
  const [gridSlots, setGridSlots] = useState<Record<string, SlotLichSan>>({});
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);
  const [rawBookings, setRawBookings] = useState<any[]>([]);
  const isLoadedFromStorageRef = useRef<boolean>(false);

  // Dọn dẹp các đơn rác/test cũ trong localStorage khi mount để đồng bộ 100% với CSDL SQL Server
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('POS_ORDERS_DATA');
        localStorage.removeItem('SYSTEM_ORDERS');
      } catch (error) {
        console.warn('Lỗi dọn dẹp localStorage:', error);
      }
    }
  }, []);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Bộ lọc lịch đặt sân & Dropdown tùy chỉnh đẹp mắt
  const [coSoList, setCoSoList] = useState<any[]>([]);
  const [isCoSoLoaded, setIsCoSoLoaded] = useState<boolean>(false);
  const [serverPosAccess, setServerPosAccess] = useState<{
    checked: boolean;
    allowed: boolean;
    allowVoucher?: boolean;
    reason?: string;
    packageName?: string;
  }>({ checked: false, allowed: true, allowVoucher: true });
  const [selectedCoSoId, setSelectedCoSoId] = useState<number | 'ALL'>(1);
  const [isFilterCoSoOpen, setIsFilterCoSoOpen] = useState<boolean>(false);
  const filterCoSoRef = useRef<HTMLDivElement>(null);
  const [filterLoaiSan, setFilterLoaiSan] = useState<string>('ALL');
  const [filterSanId, setFilterSanId] = useState<string>('ALL');
  const [isFilterLoaiSanOpen, setIsFilterLoaiSanOpen] = useState<boolean>(false);
  const [isFilterSanOpen, setIsFilterSanOpen] = useState<boolean>(false);
  const filterLoaiSanRef = useRef<HTMLDivElement>(null);
  const filterSanRef = useRef<HTMLDivElement>(null);
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // -------------------------------------------------------------
  // STATE LỊCH SỬ (TAB HISTORY) CŨ
  // -------------------------------------------------------------
  const [historyBookings, setHistoryBookings] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [historyFilterStatus, setHistoryFilterStatus] = useState<string>('ALL');
  const [historySearchKeyword, setHistorySearchKeyword] = useState<string>('');
  const [historyFilterDate, setHistoryFilterDate] = useState<string>('');

  // Modal Chi Tiết Slot Đặt Sân Cũ
  const [selectedSlotDetail, setSelectedSlotDetail] = useState<{
    san: SanBong;
    slot: KhungGioItem;
    slotData?: SlotLichSan;
  } | null>(null);

  // -------------------------------------------------------------
  // STATE XÁC THỰC & PHÂN QUYỀN (RBAC) CŨ
  // -------------------------------------------------------------
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);

  // -------------------------------------------------------------
  // STATE POS GIỎ HÀNG & HÓA ĐƠN MỚI
  // -------------------------------------------------------------
  const [selectedSlots, setSelectedSlots] = useState<SelectedSlotItem[]>([]);
  const [selectedPitches, setSelectedPitches] = useState<SelectedPitchOrder[]>([]);
  const [selectedServices, setSelectedServices] = useState<SelectedServiceItem[]>([]);
  const [playingViewMode, setPlayingViewMode] = useState<'list' | 'grid'>('list');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');

  // State tìm kiếm khách hàng theo Tên / Số điện thoại ở Header
  const [userList, setUserList] = useState<Array<{
    id: number;
    ho_ten: string;
    so_dien_thoai?: string;
    email?: string;
    vai_tro?: string;
    anh_dai_dien?: string;
  }>>([]);
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');
  const [isCustomerSearchOpen, setIsCustomerSearchOpen] = useState<boolean>(false);
  const [customerSearchAlert, setCustomerSearchAlert] = useState<string | null>(null);

  // State quản lý Modal Lịch Sử Đặt Sân của Khách Hàng khi tìm kiếm & chọn
  const [selectedCustomerForHistory, setSelectedCustomerForHistory] = useState<{
    id?: number;
    ho_ten: string;
    so_dien_thoai: string;
    email?: string;
    vai_tro?: string;
    source?: string;
    anh_dai_dien?: string;
  } | null>(null);
  const [isCustomerHistoryModalOpen, setIsCustomerHistoryModalOpen] = useState<boolean>(false);

  // State Quản lý Voucher & Giảm giá cho Order POS (Mục Giảm giá)
  const [appliedVoucher, setAppliedVoucher] = useState<{
    ma_code: string;
    tieu_de: string;
    loai_giam: 'PHAN_TRAM' | 'SO_TIEN';
    gia_tri_giam: number;
    giam_toi_da?: number | null;
  } | null>(null);
  const [voucherList, setVoucherList] = useState<any[]>([]);
  const [customVoucherInput, setCustomVoucherInput] = useState<string>('');
  const [isCheckingVoucher, setIsCheckingVoucher] = useState<boolean>(false);

  // State theo dõi đơn đặt sân đã nạp vào POS (trạng thái thanh toán, dịch vụ gốc)
  const [loadedBookingState, setLoadedBookingState] = useState<{
    id: string | number;
    ma_don_dat?: string;
    trang_thai: string;
    isPaid: boolean;
    da_vao_san?: boolean;
    initialServices: SelectedServiceItem[];
    ten_san?: string;
    gio_da?: string;
    ngay_da?: string;
    so_tien_da_tra?: number;
    tong_tien?: number;
  } | null>(null);

  // State Khung Giờ Đá Tùy Chọn Bất Kì & Hình Thức Thanh Toán
  const [customStartTime, setCustomStartTime] = useState<string>('17:00');
  const [customEndTime, setCustomEndTime] = useState<string>('18:30');
  const [isCustomTimeActive, setIsCustomTimeActive] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('TIEN_MAT');


  // State Modal Tính Tiền Mặt & Tiền Thừa (Cash Calculator)
  const [isCashCalculatorModalOpen, setIsCashCalculatorModalOpen] = useState<boolean>(false);
  const [cashAmountDue, setCashAmountDue] = useState<number>(0);
  const [cashReceivedInput, setCashReceivedInput] = useState<string>('');
  const [pendingCashPaymentInvoice, setPendingCashPaymentInvoice] = useState<DonDatSanPOS | undefined>(undefined);

  // State Modal Mã QR chuyển khoản theo tài khoản của cơ sở
  const [isQRPaymentModalOpen, setIsQRPaymentModalOpen] = useState<boolean>(false);
  const [qrAmountDue, setQrAmountDue] = useState<number>(0);
  const [qrTransferContent, setQrTransferContent] = useState<string>('');
  const [qrImageData, setQrImageData] = useState<string>('');
  const [qrBankInfo, setQrBankInfo] = useState<{
    ma_co_so: number;
    ten_co_so: string;
    ten_ngan_hang: string;
    ma_bin_ngan_hang: string;
    so_tai_khoan: string;
    ten_chu_tai_khoan: string;
  } | null>(null);
  const [pendingQRPaymentInvoice, setPendingQRPaymentInvoice] = useState<DonDatSanPOS | undefined>(undefined);
  const [pendingQRPaymentAction, setPendingQRPaymentAction] = useState<(() => Promise<boolean>) | null>(null);
  const [qrOrderDetails, setQrOrderDetails] = useState<{
    customerName: string;
    customerPhone: string;
    pitchName: string;
    timeSlot: string;
    date: string;
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // State Chuông Thông Báo (Bell notifications - Tiền vào / Đặt sân)
  const [notifications, setNotifications] = useState<POSNotification[]>([
    {
      id: 'init-1',
      title: 'Hệ thống sẵn sàng',
      message: 'Hệ thống POS & Quản lý đã kết nối CSDL và Real-time Socket.',
      time: 'Vừa xong',
      isRead: false,
      type: 'payment',
    },
  ]);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  // Bộ lọc phương thức thanh toán trong Tab Hóa đơn & Lịch sử
  const [historyFilterPaymentMethod, setHistoryFilterPaymentMethod] = useState<string>('ALL');
  const [invoicesFilterPaymentMethod, setInvoicesFilterPaymentMethod] = useState<string>('ALL');

  // Đếm số thông báo chưa đọc
  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  // State lưu ID hóa đơn đang được chỉnh sửa thêm dịch vụ
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | number | null>(null);
  const [selectedInvoiceDetail, setSelectedInvoiceDetail] = useState<DonDatSanPOS | null>(null);
  // State lưu đơn hàng lịch sử đang xem chi tiết (Modal Read-only)
  const [selectedHistoryOrder, setSelectedHistoryOrder] = useState<any | null>(null);

  // State Gia hạn thời gian sân đang đá & Chuyển sân đá tiếp (Đá thêm giờ)
  const [isExtendingModalOpen, setIsExtendingModalOpen] = useState<boolean>(false);
  const [extendingBooking, setExtendingBooking] = useState<any | null>(null);
  const [extendMinutes, setExtendMinutes] = useState<number>(30);
  const [extendCheckResult, setExtendCheckResult] = useState<any | null>(null);
  const [isCheckingExtend, setIsCheckingExtend] = useState<boolean>(false);
  const [selectedAlternativePitch, setSelectedAlternativePitch] = useState<any | null>(null);
  const [extendPayNow, setExtendPayNow] = useState<boolean>(false);
  const [extendPaymentMethod, setExtendPaymentMethod] = useState<'TIEN_MAT' | 'CHUYEN_KHOAN'>('TIEN_MAT');

  // State Kết Thúc Trận Đấu & Giải Phóng Sân
  const [isFinishMatchModalOpen, setIsFinishMatchModalOpen] = useState<boolean>(false);
  const [matchToFinish, setMatchToFinish] = useState<any | null>(null);
  const [isFinishingMatch, setIsFinishingMatch] = useState<boolean>(false);

  // State Modal Xác Nhận Cho Khách Vào Sân Đang Đá
  const [isConfirmVaoSanModalOpen, setIsConfirmVaoSanModalOpen] = useState<boolean>(false);
  const [bookingToVaoSan, setBookingToVaoSan] = useState<any | null>(null);
  const [isProcessingVaoSan, setIsProcessingVaoSan] = useState<boolean>(false);

  // State kéo giãn và thu gọn Cột Order bên phải (Mặc định chiếm 25% màn hình)
  const [orderSidebarWidth, setOrderSidebarWidth] = useState<number>(260);
  const [isOrderSidebarCollapsed, setIsOrderSidebarCollapsed] = useState<boolean>(false);
  const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);
  const isCustomResizedRef = useRef<boolean>(false);

  // State đồng bộ thời gian thực để tự động ẩn các ca giờ đã bắt đầu / trôi qua trong quá khứ
  const [currentMinutesTick, setCurrentMinutesTick] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      setCurrentMinutesTick(d.getHours() * 60 + d.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Tự động căn chỉnh chiều rộng Cột Order là 25% màn hình khi khởi chạy và khi thay đổi kích thước màn hình
  useEffect(() => {
    const updateDefaultWidth = () => {
      if (typeof window !== 'undefined' && !isCustomResizedRef.current) {
        const w25 = Math.max(240, Math.min(380, Math.round(window.innerWidth * 0.25)));
        setOrderSidebarWidth(w25);
      }
    };
    updateDefaultWidth();
    window.addEventListener('resize', updateDefaultWidth);
    return () => window.removeEventListener('resize', updateDefaultWidth);
  }, []);

  // Xử lý kéo thả chuột để co giãn chiều rộng Cột Order
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizingSidebar) return;
      isCustomResizedRef.current = true;
      const newWidth = window.innerWidth - e.clientX;
      const minW = 200; // Kích thước tối thiểu để không bị tràn vỡ giao diện
      const maxW = Math.min(750, window.innerWidth * 0.5); // Tối đa 50% chiều ngang màn hình

      if (newWidth >= minW && newWidth <= maxW) {
        setOrderSidebarWidth(newWidth);
        setIsOrderSidebarCollapsed(false);
      } else if (newWidth < minW - 50) {
        setIsOrderSidebarCollapsed(true);
      }
    };

    const handleMouseUp = () => {
      if (isResizingSidebar) {
        setIsResizingSidebar(false);
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };

    if (isResizingSidebar) {
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizingSidebar]);

  // State thông báo Toast nổi trên màn hình
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'info' | 'warning';
    title?: string;
    message: string;
  } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success', title?: string) => {
    setToastMessage({ type, message, title });
  }, []);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4500);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Refs
  const socketRef = useRef<Socket | null>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const customerSearchRef = useRef<HTMLDivElement>(null);

  const formattedDateISO = useMemo(() => formatDateToISO(currentDate), [currentDate]);

  // Kiểm tra quyền Admin / Nhân viên cũ
  // Kiểm tra quyền Admin / Nhân viên (Chỉ chấp nhận vai trò thực tế từ CSDL)
  const checkIsAuthorizedRole = (user?: AuthUser | string | null): boolean => {
    if (!user) return false; // Chưa đăng nhập -> Tuyệt đối không cho phép truy cập hệ thống quản trị POS
    const role = typeof user === 'string'
      ? user.trim().toUpperCase().replace(/\s+/g, '_')
      : (user.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const maVaiTro = typeof user === 'object' && user ? (user as any).MaVaiTro : undefined;
    return (
      role === 'ADMIN' ||
      role === 'NHAN_VIEN' ||
      role === 'NHANVIEN' ||
      role === 'STAFF' ||
      role === 'CHU_SAN' ||
      role === 'CHUSAN' ||
      role === 'QUAN_TRI_VIEN' ||
      maVaiTro === 1 ||
      maVaiTro === 2 ||
      maVaiTro === 4
    );
  };

  // Lấy vai trò hiển thị chuẩn và thân thiện
  const getDisplayRole = (user?: AuthUser | null): string => {
    if (!user) return 'Khách Hàng';
    const role = (user.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const maVaiTro = (user as any)?.MaVaiTro;

    if (
      role === 'ADMIN' ||
      role === 'QUAN_TRI_VIEN' ||
      maVaiTro === 1
    ) {
      return 'Quản Trị Viên';
    }
    if (role === 'CHU_SAN' || role === 'CHUSAN' || maVaiTro === 4) {
      return 'Chủ Sân';
    }
    if (
      role === 'NHAN_VIEN' ||
      role === 'NHANVIEN' ||
      role === 'STAFF' ||
      maVaiTro === 2
    ) {
      return 'Nhân Viên';
    }
    return 'Khách Hàng';
  };

  // Nạp thông tin đăng nhập từ localStorage & tự động đồng bộ vai trò
  const loadUserFromStorage = () => {
    try {
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (storedUser) {
          const parsedUser: AuthUser = JSON.parse(storedUser);
          if (checkIsAuthorizedRole(parsedUser)) {
            setCurrentUser(parsedUser);
          } else {
            setCurrentUser(null);
            router.replace('/?login=true&requireAdmin=true');
          }
        } else {
          setCurrentUser(null);
          router.replace('/?login=true&requireAdmin=true');
        }
      }
    } catch (error) {
      console.error('Lỗi khi đọc thông tin xác thực:', error);
      setCurrentUser(null);
      router.replace('/?login=true&requireAdmin=true');
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    loadUserFromStorage();
  }, []);

  // Xử lý click ngoài dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setIsCalendarOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
      if (customerSearchRef.current && !customerSearchRef.current.contains(event.target as Node)) {
        setIsCustomerSearchOpen(false);
      }
      if (filterCoSoRef.current && !filterCoSoRef.current.contains(event.target as Node)) {
        setIsFilterCoSoOpen(false);
      }
      if (filterLoaiSanRef.current && !filterLoaiSanRef.current.contains(event.target as Node)) {
        setIsFilterLoaiSanOpen(false);
      }
      if (filterSanRef.current && !filterSanRef.current.contains(event.target as Node)) {
        setIsFilterSanOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setCalendarViewDate(new Date(currentDate.getFullYear(), currentDate.getMonth(), 1));
  }, [currentDate]);

  // Format ngày tiếng Việt: "Thứ Năm, 01/10/2026"
  const formatVietnameseDate = (date: Date): string => {
    const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const dayOfWeek = days[date.getDay()];
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${dayOfWeek}, ${day}/${month}/${year}`;
  };

  // Điều hướng ngày: Không cho phép lùi về ngày quá khứ
  const handlePrevDay = () => {
    handleClearOrder();
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const checkDate = new Date(newDate.getFullYear(), newDate.getMonth(), newDate.getDate());
      if (checkDate < today) return prev;
      return newDate;
    });
  };

  const handleNextDay = () => {
    handleClearOrder();
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  };

  // -------------------------------------------------------------
  // API FETCH DỮ LIỆU CSDL SQL SERVER
  // -------------------------------------------------------------
  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
      const res = await fetch(`${API_BASE_URL}/auth/users`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setUserList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách người dùng:', err);
    }
  };

  const fetchLoaiSan = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/loai-san`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setLoaiSanList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải loại sân:', err);
    }
  };

  const getChuSanFilterUser = (): { isChuSanOnly: boolean; userId: number | null } => {
    try {
      let activeUser: AuthUser | null = currentUser;
      if (!activeUser && typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (storedUser) activeUser = JSON.parse(storedUser);
      }
      const roleStr = (activeUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
      const maVaiTroVal = (activeUser as any)?.MaVaiTro;
      const isAdminUser =
        roleStr === 'ADMIN' ||
        roleStr === 'QUAN_TRI_VIEN' ||
        maVaiTroVal === 1;
      const isChuSanOnly = !isAdminUser && (roleStr === 'CHU_SAN' || roleStr === 'CHUSAN' || maVaiTroVal === 4);
      const isNhanVien = !isAdminUser && (roleStr === 'NHAN_VIEN' || roleStr === 'NHANVIEN' || roleStr === 'STAFF' || maVaiTroVal === 2);
      const ownerId = isChuSanOnly
        ? (activeUser?.id ? Number(activeUser.id) : null)
        : isNhanVien
          ? ((activeUser as any)?.ma_chu_san_quan_ly ? Number((activeUser as any).ma_chu_san_quan_ly) : null)
          : null;
      return { isChuSanOnly: Boolean((isChuSanOnly || isNhanVien) && ownerId), userId: ownerId };
    } catch (_e) {
      return { isChuSanOnly: false, userId: null };
    }
  };

  const fetchCoSo = async () => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/co-so?ma_chu_san=${userId}`
        : `${API_BASE_URL}/co-so`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCoSoList(data.data);
        if (isChuSanOnly && data.data.length > 0) {
          setSelectedCoSoId((prev) =>
            prev === 'ALL' || !data.data.some((c: any) => Number(c.id) === Number(prev))
              ? data.data[0].id
              : prev
          );
        }
      }
    } catch (err) {
      console.error('Lỗi tải danh sách cơ sở:', err);
    } finally {
      setIsCoSoLoaded(true);
    }
  };

  const fetchSanBong = async (): Promise<number> => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/dat-san/danh-sach-san?ma_chu_san=${userId}`
        : `${API_BASE_URL}/dat-san/danh-sach-san`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setSanBongList(data.data);
        return data.data.length;
      }
      return 0;
    } catch (err) {
      console.error('Lỗi tải danh sách sân từ SQL Server:', err);
      return 0;
    }
  };

  const fetchDichVu = async () => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/dich-vu?ma_chu_san=${userId}`
        : `${API_BASE_URL}/dich-vu`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setDichVuList(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách dịch vụ từ SQL Server:', err);
    }
  };

  const fetchVouchers = async () => {
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/khuyen-mai?ma_chu_san=${userId}`
        : `${API_BASE_URL}/khuyen-mai`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setVoucherList(data.data);
      }
    } catch (err: any) {
      console.warn('Lỗi tải danh sách voucher:', err?.message);
    }
  };

  const fetchKhungGio = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/khung-gio`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const mapped: KhungGioItem[] = data.data.map((kg: any) => ({
          start: (kg.gio_bat_dau || '').substring(0, 5),
          end: (kg.gio_ket_thuc || '').substring(0, 5),
          label: kg.nhan_hien_thi || `${parseInt(kg.gio_bat_dau.split(':')[0])}h${kg.gio_bat_dau.includes(':30') ? '30' : ''}`,
        }));
        setTimeSlotsList(mapped);
      }
    } catch (err) {
      console.error('Lỗi tải khung giờ:', err);
    }
  };

  // Tải tất cả đơn đặt sân (tab Lịch sử) từ backend
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const { isChuSanOnly, userId } = getChuSanFilterUser();
      const url = isChuSanOnly && userId
        ? `${API_BASE_URL}/dat-san/tat-ca-don?ma_chu_san=${userId}`
        : `${API_BASE_URL}/dat-san/tat-ca-don`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setHistoryBookings(data.data);
      }
    } catch (err) {
      console.error('Lỗi tải lịch sử đặt sân:', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  // Tổng hợp danh sách khách hàng từ Bảng Nguoi_Dung & Lịch sử Đơn Đặt Sân CSDL
  const allKnownCustomers = useMemo(() => {
    const map = new Map<string, { id?: number; ho_ten: string; so_dien_thoai: string; email?: string; vai_tro?: string; source: string; anh_dai_dien?: string }>();

    // 1. Thêm từ CSDL Nguoi_Dung
    userList.forEach((u) => {
      if (u.ho_ten || u.so_dien_thoai) {
        const key = (u.so_dien_thoai || u.ho_ten || '').trim().toLowerCase();
        if (key) {
          map.set(key, {
            id: u.id,
            ho_ten: u.ho_ten || 'Khách hàng',
            so_dien_thoai: u.so_dien_thoai || '',
            email: u.email,
            vai_tro: u.vai_tro || 'Khách hàng',
            source: '',
            anh_dai_dien: u.anh_dai_dien || '',
          });
        }
      }
    });

    // 2. Thêm từ Lịch sử Đơn Đặt Sân POS & CSDL
    const combinedBookings = [...rawBookings, ...historyBookings];
    combinedBookings.forEach((b: any) => {
      const ten = b.ten_khach_hang;
      const sdt = b.so_dien_thoai;
      if (ten || sdt) {
        const key = (sdt || ten || '').trim().toLowerCase();
        if (key && !map.has(key)) {
          map.set(key, {
            ho_ten: ten || 'Khách vãng lai',
            so_dien_thoai: sdt || '',
            vai_tro: 'Khách đặt sân',
            source: '',
            anh_dai_dien: b.anh_dai_dien || '',
          });
        }
      }
    });

    return Array.from(map.values());
  }, [userList, rawBookings, historyBookings]);

  // Bộ lọc kết quả tìm kiếm khách hàng
  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase();
    if (!q) {
      return allKnownCustomers.slice(0, 6);
    }
    return allKnownCustomers.filter((c) => {
      const matchName = c.ho_ten.toLowerCase().includes(q);
      const matchPhone = c.so_dien_thoai ? c.so_dien_thoai.includes(q) : false;
      const matchEmail = c.email ? c.email.toLowerCase().includes(q) : false;
      return matchName || matchPhone || matchEmail;
    }).slice(0, 10);
  }, [allKnownCustomers, customerSearchQuery]);

  // Chọn khách hàng từ gợi ý -> Chuyển sang Home và Mở Modal Lịch Sử Đặt Sân của khách
  const handleSelectCustomer = (customer: { id?: number; ho_ten: string; so_dien_thoai: string; email?: string; vai_tro?: string; source?: string; anh_dai_dien?: string }) => {
    setSelectedCustomerForHistory(customer);
    setIsCustomerHistoryModalOpen(true);
    setIsCustomerSearchOpen(false);
    setActiveTab('home');
  };

  // Áp dụng giá trị nhập tự do vào tìm kiếm & mở Modal Lịch Sử Đặt Sân
  const handleApplyCustomSearch = () => {
    const q = customerSearchQuery.trim();
    if (!q) return;
    const isDigitsOnly = /^[0-9+() -]+$/.test(q);

    // Tìm trong danh sách khách hàng đã biết
    const matched = allKnownCustomers.find((c) => {
      const matchName = c.ho_ten.toLowerCase() === q.toLowerCase();
      const matchPhone = c.so_dien_thoai ? c.so_dien_thoai.includes(q) : false;
      return matchName || matchPhone;
    });

    if (matched) {
      handleSelectCustomer(matched);
    } else {
      const tempCustomer = {
        ho_ten: isDigitsOnly ? 'Khách hàng' : q,
        so_dien_thoai: isDigitsOnly ? q : '',
        vai_tro: 'Khách tìm kiếm',
        source: 'Tìm kiếm thủ công',
      };
      setSelectedCustomerForHistory(tempCustomer);
      setIsCustomerHistoryModalOpen(true);
      setIsCustomerSearchOpen(false);
      setActiveTab('home');
    }
  };

  // Danh sách lịch sử đặt sân của riêng khách hàng đang xem modal
  const customerHistoryList = useMemo(() => {
    if (!selectedCustomerForHistory) return [];
    const targetPhone = (selectedCustomerForHistory.so_dien_thoai || '').trim().toLowerCase();
    const targetName = (selectedCustomerForHistory.ho_ten || '').trim().toLowerCase();

    const allSources = [...historyBookings, ...rawBookings];
    const seenMap = new Map<string, any>();

    allSources.forEach((b: any) => {
      if (b.trang_thai === 'DA_HUY' || b.trang_thai === 'Đã hủy') return;
      const bPhone = (b.so_dien_thoai || '').trim().toLowerCase();
      const bName = (b.ten_khach_hang || '').trim().toLowerCase();

      const matchPhone = Boolean(targetPhone && bPhone && (bPhone.includes(targetPhone) || targetPhone.includes(bPhone)));
      const matchName = Boolean(targetName && bName && (bName.includes(targetName) || targetName.includes(bName)));

      if (matchPhone || matchName) {
        const uniqueKey = `${b.ma_don_dat || b.id || ''}_${b.ngay_da || ''}_${b.gio_bat_dau || ''}_${b.ma_san || b.ten_san || ''}`;
        if (!seenMap.has(uniqueKey)) {
          seenMap.set(uniqueKey, b);
        }
      }
    });

    return Array.from(seenMap.values());
  }, [selectedCustomerForHistory, historyBookings, rawBookings]);

  // Xử lý khi nhấn vào một đơn trong Modal Lịch sử để nạp thông tin vào Order POS
  const handleSelectCustomerHistoryBookingToOrder = (booking: any) => {
    if (!booking) return;

    // 1. Điền Tên và SĐT vào form Order
    const custName = booking.ten_khach_hang || selectedCustomerForHistory?.ho_ten || '';
    const custPhone = booking.so_dien_thoai || selectedCustomerForHistory?.so_dien_thoai || '';
    setCustomerName(custName);
    setCustomerPhone(custPhone);

    // 2. Điền thông tin sân bóng vào selectedPitches và selectedSlots
    const startT = (booking.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (booking.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === booking.ma_san || s.ten_san === booking.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(booking.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(booking.ma_san || booking.id || 1),
      ma_loai_san: 1,
      ten_san: booking.ten_san || 'Sân bóng',
      ten_loai: booking.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    const newPitchOrder: SelectedPitchOrder = {
      pitch: targetPitch,
      startTime: startT,
      endTime: endT,
      durationMin: durMin,
      price: pitchPrice,
    };

    setSelectedPitches([newPitchOrder]);

    setSelectedSlots([
      {
        id: `pitch_${targetPitch.id}_${startT}`,
        ten_san: targetPitch.ten_san,
        gio_da: `${startT} - ${endT}`,
        gia_tien: pitchPrice,
      },
    ]);

    // 3. Điền thông tin dịch vụ vào giỏ hàng
    const rawServices = booking.chi_tiet_dich_vu || booking.dich_vu_da_dung || booking.dich_vu || [];
    const loadedServices: SelectedServiceItem[] = [];
    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any, idx: number) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || idx + 1);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        loadedServices.push({
          id: svcId,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: Number(dv.so_luong) || 1,
          don_gia: Number(dv.don_gia || dv.gia_luc_ban || matched?.don_gia || 0),
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: Number(dv.so_luong_da_tra || 0),
        });
      });
    }
    setSelectedServices(loadedServices);

    // 4. Xác định trạng thái đã thanh toán đủ hay chưa
    const soTienDaTra = Number(booking.so_tien_da_tra || 0);
    const tongTien = Number(booking.tong_tien || pitchPrice);
    const rawStatus = (booking.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (
      booking.trang_thai === 'Đã thanh toán' ||
      booking.trang_thai === 'DA_CHOT' ||
      booking.trang_thai === 'Đã chốt' ||
      rawStatus.includes('DA_THANH_TOAN') ||
      rawStatus.includes('THANH_TOAN') ||
      rawStatus === 'HOAN_THANH' ||
      (soTienDaTra > 0 && soTienDaTra >= tongTien)
    );
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    const bookingId = booking.id || booking.ma_don_dat;
    const isPlaying = Boolean(
      booking.da_vao_san === 1 ||
      booking.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      rawStatus === 'dang_da' ||
      String(booking.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: booking.ma_don_dat || String(bookingId),
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: JSON.parse(JSON.stringify(loadedServices)),
      ten_san: targetPitch.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: booking.ngay_da || formattedDateISO,
    });

    setEditingInvoiceId(bookingId);

    // 5. Đóng modal & chuyển về Home
    setIsCustomerHistoryModalOpen(false);
    setActiveTab('home');
    showToast(`⚡ Đã điền thông tin đơn #${booking.ma_don_dat || booking.id} vào Thông tin Order!`, 'success', 'Điền Vào Order Thành Công');
  };

  // Helper kiểm tra một đơn đặt đã thanh toán đủ 100% hay chưa
  const isBookingPaid = (b: any) => {
    if (!b) return false;
    const bId = String(b.id || b.ma_don_dat || '');
    const latestFromState = bId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bId && rId !== '';
      })
      : null;
    const source = latestFromState || b;
    const soTienDaTra = Number(source.so_tien_da_tra || source.tien_coc_da_tra || 0);
    const tongTien = Number(source.tong_tien || source.tien_san || 0);
    if (tongTien > 0 && soTienDaTra >= tongTien) return true;
    const st = (source.trang_thai || source.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    if (st.includes('CHO') || st.includes('CHUA') || st.includes('TAM')) return false;
    if (st.includes('DA_HUY') || st.includes('HUY')) return false;
    if (st.includes('COC') || st.includes('CỌC')) return false;
    if (st === 'DANG_DA' || st === 'DA_DAT') {
      return (tongTien > 0 && soTienDaTra >= tongTien);
    }
    return st.includes('DA_THANH_TOAN') || st === 'HOAN_THANH';
  };

  // Danh sách các sân đang sử dụng / đang đá trong thời gian hiện tại (Hỗ trợ nhiều đơn cùng lúc)
  const currentlyPlayingPitches = useMemo(() => {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const todayISO = formatDateToISO(now);
    const viewingDateISO = formattedDateISO;

    // Gộp tất cả đơn đặt từ CSDL SQL Server (rawBookings & historyBookings)
    const playingBookings = [...rawBookings, ...historyBookings].filter((b) => {
      if (!b) return false;
      // Không đưa đơn bán lẻ dịch vụ (không có sân bóng) vào danh sách sân đang đá
      if (!b.ma_san || b.ma_san === 0 || String(b.ghi_chu || '').toLowerCase().includes('bán lẻ') || String(b.ghi_chu || '').toLowerCase().includes('ban le') || String(b.ten_san || '').toLowerCase().includes('quầy') || String(b.ten_loai || '').toLowerCase().includes('bán lẻ')) {
        return false;
      }
      if (b.trang_thai === 'DA_HUY' || b.trang_thai === 'Đã hủy' || b.trang_thai === 'da_huy') return false;
      const statusNorm = String(b.trang_thai || '').toLowerCase();
      // Loại bỏ các đơn đã kết thúc (tự động dọn sân sau khi hết giờ)
      if (statusNorm === 'ket_thuc' || statusNorm === 'da_hoan_thanh' || statusNorm === 'hoan_thanh') return false;
      const isDangDa = statusNorm === 'dang_da' || b.trang_thai === 'DANG_DA' || b.da_vao_san === 1 || b.da_vao_san === true || b.trang_thai_vao_san === 'DANG_DA';
      const bDate = parseBookingDateISO(b.ngay_da);
      const isDateMatch = bDate === viewingDateISO || bDate === todayISO || !b.ngay_da;
      const endTime = String(b.khung_gio || '').match(/\d{1,2}:\d{2}\s*-\s*(\d{1,2}:\d{2})/)?.[1] ||
        String(b.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
      let isExpired = false;
      if (bDate && bDate < todayISO) {
        isExpired = true;
      } else if (bDate === todayISO && endTime) {
        const [endHour, endMinute] = endTime.split(':').map(Number);
        if (Number.isInteger(endHour) && Number.isInteger(endMinute)) {
          isExpired = currentHours * 60 + currentMinutes >= endHour * 60 + endMinute;
        }
      }
      return isDateMatch && isDangDa && !isExpired;
    });

    // Ưu tiên mã đơn/ID để không gộp nhầm nhiều hóa đơn hợp lệ cùng sân và khung giờ.
    // Chỉ dùng khóa sân + ngày + khung giờ cho bản ghi không có định danh.
    const uniqueBookingsMap = new Map<string, any>();
    playingBookings.forEach((b) => {
      const bookingId = b.ma_don_dat || b.id;
      const bookingKey = bookingId
        ? `id_${String(bookingId)}`
        : `slot_${b.ma_san || b.ten_san || 'san'}_${String(b.ngay_da || todayISO).substring(0, 10)}_${String(b.gio_bat_dau || '').substring(0, 5)}_${String(b.gio_ket_thuc || '').substring(0, 5)}`;
      const existing = uniqueBookingsMap.get(bookingKey);
      if (!existing) {
        uniqueBookingsMap.set(bookingKey, b);
        return;
      }

      const existingCreatedAt = Date.parse(String(existing.ngay_tao || '')) || 0;
      const currentCreatedAt = Date.parse(String(b.ngay_tao || '')) || 0;
      if (currentCreatedAt >= existingCreatedAt) uniqueBookingsMap.set(bookingKey, b);
    });

    const activeList: Array<{
      san: SanBong;
      booking: any;
      gio_bat_dau: string;
      gio_ket_thuc: string;
      ten_khach_hang: string;
      so_dien_thoai: string;
      tong_tien: number;
      ma_don_dat: string | number;
      phut_da_da: number;
      phut_con_lai: number;
      phan_tram_tien_do: number;
      trang_thai_da: 'DANG_DA' | 'SAP_DA';
    }> = [];

    Array.from(uniqueBookingsMap.values()).forEach((matched) => {
      const matchedSan = sanBongList.find((s) => s.id === matched.ma_san || s.ten_san === matched.ten_san) || {
        id: matched.ma_san || 1,
        ten_san: matched.ten_san || 'Sân bóng',
        ten_loai: matched.ten_loai || 'Sân bóng',
        ma_loai_san: 1,
        don_gia_phut: 5000,
        trang_thai: 'SAN_SANG' as const,
      };

      const bStart = (matched.gio_bat_dau || '').substring(0, 5) || '17:00';
      const bEnd = (matched.gio_ket_thuc || '').substring(0, 5) || '18:30';
      const [sh, sm] = bStart.split(':').map(Number);
      const [eh, em] = bEnd.split(':').map(Number);
      const startTotalMin = (sh || 0) * 60 + (sm || 0);
      const endTotalMin = (eh || 0) * 60 + (em || 0);
      const curTotalMin = currentHours * 60 + currentMinutes;
      const totalDuration = Math.max(1, endTotalMin - startTotalMin);

      const phut_da_da = Math.min(totalDuration, Math.max(0, curTotalMin - startTotalMin));
      const phut_con_lai = Math.max(0, endTotalMin - curTotalMin);
      const phan_tram_tien_do = Math.min(100, Math.round((phut_da_da / totalDuration) * 100));

      activeList.push({
        san: matchedSan,
        booking: matched,
        gio_bat_dau: bStart,
        gio_ket_thuc: bEnd,
        ten_khach_hang: matched.ten_khach_hang || 'Khách đang đá',
        so_dien_thoai: matched.so_dien_thoai || '',
        tong_tien: Number(matched.tong_tien || matched.tien_san || (matchedSan.don_gia_phut * totalDuration)),
        ma_don_dat: matched.ma_don_dat || matched.id || `POS-${matchedSan.id}`,
        phut_da_da,
        phut_con_lai,
        phan_tram_tien_do,
        trang_thai_da: 'DANG_DA',
      });
    });
    // Sắp xếp: Đơn chưa thanh toán lên đầu, đơn mới nhất lên trước
    activeList.sort((a, b) => {
      // Ưu tiên 1: Đơn chưa thanh toán luôn đứng trước đơn đã thanh toán.
      const aStatus = String(a.booking?.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      const bStatus = String(b.booking?.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      const aIsPaid = a.booking?.da_thanh_toan === true ||
        aStatus.includes('da_thanh_toan') ||
        aStatus.includes('đã_thanh_toán') ||
        aStatus.includes('da_chot') ||
        aStatus.includes('đã_chốt') ||
        aStatus === 'hoan_thanh' ||
        aStatus === 'hoàn_thành';
      const bIsPaid = b.booking?.da_thanh_toan === true ||
        bStatus.includes('da_thanh_toan') ||
        bStatus.includes('đã_thanh_toán') ||
        bStatus.includes('da_chot') ||
        bStatus.includes('đã_chốt') ||
        bStatus === 'hoan_thanh' ||
        bStatus === 'hoàn_thành';
      if (aIsPaid !== bIsPaid) return aIsPaid ? 1 : -1;

      // Ưu tiên 2: Thời gian tạo mới nhất lên trước.
      const aCreatedAt = Date.parse(String(a.booking?.ngay_tao || '')) || 0;
      const bCreatedAt = Date.parse(String(b.booking?.ngay_tao || '')) || 0;
      if (aCreatedAt !== bCreatedAt) return bCreatedAt - aCreatedAt;

      // Fallback: ID lớn hơn lên trước nếu thiếu ngày tạo.
      const aId = Number(a.booking?.id || 0);
      const bId = Number(b.booking?.id || 0);
      return bId - aId;
    });

    return activeList;
  }, [sanBongList, rawBookings, historyBookings, formattedDateISO]);

  // Tất cả các ca đá có lịch trong ngày hôm nay (chưa vào sân thi đấu)
  const allTodayBookings = useMemo(() => {
    const viewingDateISO = formattedDateISO;
    const playingBookingIds = new Set(
      currentlyPlayingPitches.map((p) => String(p.ma_don_dat || p.booking?.id || p.booking?.ma_don_dat || ''))
    );

    const allSources = [...rawBookings, ...historyBookings];

    const list = allSources.filter((b) => {
      if (!b) return false;
      // Không đưa đơn bán lẻ dịch vụ (không có sân bóng) vào danh sách ca đặt chờ vào sân
      if (!b.ma_san || b.ma_san === 0 || String(b.ghi_chu || '').toLowerCase().includes('bán lẻ') || String(b.ghi_chu || '').toLowerCase().includes('ban le') || String(b.ten_san || '').toLowerCase().includes('quầy') || String(b.ten_loai || '').toLowerCase().includes('bán lẻ')) {
        return false;
      }
      const statusNorm = String(b.trang_thai || '').toLowerCase().replace(/\s+/g, '_');
      if (
        statusNorm === 'da_huy' ||
        statusNorm === 'đã_hủy' ||
        statusNorm === 'huy' ||
        statusNorm === 'hoan_thanh' ||
        statusNorm === 'ket_thuc'
      ) {
        return false;
      }

      // Loại bỏ đơn tạm PayOS đang chờ thanh toán (khách chưa chuyển khoản thành công)
      if (
        (b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN' || statusNorm === 'cho_thanh_toan' || statusNorm === 'chua_thanh_toan') &&
        String(b.ghi_chu || '').includes('PayOS')
      ) {
        return false;
      }

      // Khớp ngày xem (hỗ trợ cả YYYY-MM-DD, DD/MM/YYYY, ISO timestamp)
      const bDate = parseBookingDateISO(b.ngay_da);
      if (bDate && bDate !== viewingDateISO) return false;

      // Khi đã vào sân hoặc đang thi đấu: sẽ hiển thị ở danh sách Sân đang đá phía trên
      const bId = String(b.ma_don_dat || b.id || '');
      const isAlreadyInPitch =
        b.da_vao_san === 1 ||
        b.da_vao_san === true ||
        statusNorm === 'dang_da' ||
        String(b.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA' ||
        (bId && playingBookingIds.has(bId));

      if (isAlreadyInPitch) return false;

      return true;
    });

    // Lọc trùng ID hoặc cùng sân + khung giờ
    const uniqueMap = new Map<string, any>();
    list.forEach((b) => {
      const bId = b.ma_don_dat || b.id;
      const key = bId
        ? `id_${bId}`
        : `slot_${b.ma_san || b.ten_san}_${b.gio_bat_dau}_${parseBookingDateISO(b.ngay_da)}`;
      if (!uniqueMap.has(key)) {
        const matchedSan = sanBongList.find((s) => s.id === b.ma_san || s.ten_san === b.ten_san);
        uniqueMap.set(key, {
          ...b,
          ten_san: b.ten_san || matchedSan?.ten_san || 'Sân bóng',
          ten_loai: b.ten_loai || matchedSan?.ten_loai || 'Sân bóng',
        });
      }
    });

    return Array.from(uniqueMap.values()).sort((a, b) => {
      const aStart = (a.gio_bat_dau || '').substring(0, 5);
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      return aStart.localeCompare(bStart);
    });
  }, [rawBookings, historyBookings, formattedDateISO, currentlyPlayingPitches, sanBongList]);

  // Danh sách lịch sử gộp & lọc theo điều kiện từ SQL Server & POS
  const filteredHistoryList = useMemo(() => {
    const combined: any[] = [];
    const seenIds = new Set<string | number>();

    historyBookings.forEach((item) => {
      const idKey = item.ma_don_dat || item.id;
      if (idKey && !seenIds.has(idKey)) {
        seenIds.add(idKey);
        combined.push(item);
      }
    });

    return combined.filter((item) => {
      // 1. Lọc theo trạng thái
      if (historyFilterStatus !== 'ALL') {
        const soTienDaTra = Number(item.so_tien_da_tra || item.tien_coc_da_tra || 0);
        const tongTien = Number(item.tong_tien || item.tien_san || 0);
        const rawStatus = (item.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
        const isCancelled = rawStatus.includes('HUY');
        const isPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
          rawStatus.includes('DA_THANH_TOAN') ||
          rawStatus === 'HOAN_THANH' ||
          rawStatus.includes('ĐÃ_THANH_TOÁN');
        const isDeposit = !isPaid && (
          (soTienDaTra > 0 && soTienDaTra < tongTien) ||
          rawStatus.includes('COC') ||
          rawStatus.includes('CỌC')
        );
        const isUnpaid = !isPaid && !isDeposit && !isCancelled;

        if (historyFilterStatus === 'DA_THANH_TOAN' && !isPaid) return false;
        if (historyFilterStatus === 'DA_COC' && !isDeposit) return false;
        if (historyFilterStatus === 'CHUA_THANH_TOAN' && !isUnpaid) return false;
        if (historyFilterStatus === 'DA_HUY' && !isCancelled) return false;
      }

      // 2. Lọc theo ngày
      if (historyFilterDate) {
        const itemDate = (item.ngay_da || '').substring(0, 10);
        if (itemDate && itemDate !== historyFilterDate) {
          return false;
        }
      }

      // 3. Lọc theo từ khóa tìm kiếm
      if (historySearchKeyword.trim()) {
        const kw = historySearchKeyword.trim().toLowerCase();
        const tenKhach = (item.ten_khach_hang || '').toLowerCase();
        const sdt = (item.so_dien_thoai || '').toLowerCase();
        const tenSan = (item.ten_san || '').toLowerCase();
        const maDon = String(item.ma_don_dat || item.id || '').toLowerCase();
        if (!tenKhach.includes(kw) && !sdt.includes(kw) && !tenSan.includes(kw) && !maDon.includes(kw)) {
          return false;
        }
      }

      // 4. Lọc theo phương thức thanh toán (Tiền mặt / Chuyển khoản VietQR)
      if (historyFilterPaymentMethod !== 'ALL') {
        const pt = (item.phuong_thuc || item.hinh_thuc_thanh_toan || '').toUpperCase();
        if (historyFilterPaymentMethod === 'TIEN_MAT') {
          if (pt.includes('CHUYEN_KHOAN') || pt.includes('QR') || pt.includes('BANK') || pt.includes('VIETQR')) {
            return false;
          }
        } else if (historyFilterPaymentMethod === 'CHUYEN_KHOAN') {
          if (!pt.includes('CHUYEN_KHOAN') && !pt.includes('QR') && !pt.includes('BANK') && !pt.includes('VIETQR')) {
            return false;
          }
        }
      }

      return true;
    });
  }, [historyBookings, historyFilterStatus, historyFilterDate, historySearchKeyword, historyFilterPaymentMethod]);

  // Danh sách hóa đơn chờ thanh toán (CSDL SQL Server & POS)
  const pendingInvoices = useMemo(() => {
    const list: any[] = [];
    const seenIds = new Set<string | number>();

    // Lấy từ CSDL tất cả các đơn có trạng thái Chờ thanh toán / Chưa thanh toán / CHO_XAC_NHAN
    historyBookings.forEach((b: any) => {
      const st = (b.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
      if (st.includes('CHO') || st.includes('CHUA') || b.trang_thai === 'Chờ thanh toán') {
        const idKey = b.ma_don_dat || b.id;
        if (idKey && !seenIds.has(idKey)) {
          seenIds.add(idKey);
          list.push(b);
        }
      }
    });

    // Chỉ lấy từ CSDL SQL Server

    // Lọc theo phương thức thanh toán nếu có
    if (invoicesFilterPaymentMethod !== 'ALL') {
      return list.filter((item) => {
        const pt = (item.phuong_thuc || item.hinh_thuc_thanh_toan || '').toUpperCase();
        if (invoicesFilterPaymentMethod === 'TIEN_MAT') {
          return !pt.includes('CHUYEN_KHOAN') && !pt.includes('QR') && !pt.includes('BANK') && !pt.includes('VIETQR');
        } else if (invoicesFilterPaymentMethod === 'CHUYEN_KHOAN') {
          return pt.includes('CHUYEN_KHOAN') || pt.includes('QR') || pt.includes('BANK') || pt.includes('VIETQR');
        }
        return true;
      });
    }

    return list;
  }, [historyBookings, invoicesFilterPaymentMethod]);

  // Tải ma trận lịch đặt sân thực tế theo ngày
  const fetchLichSan = useCallback(async (ngayISO: string, currentSanList: SanBong[]) => {
    if (!currentSanList || currentSanList.length === 0) return;
    setIsRefreshing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${ngayISO}`);
      const data = await res.json();
      const bookings = data.success && Array.isArray(data.data) ? data.data : [];
      setRawBookings(bookings);

      const newGrid: Record<string, SlotLichSan> = {};
      const activeSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;

      currentSanList.forEach((san) => {
        activeSlots.forEach((slot) => {
          const key = `${san.id}_${slot.start}`;

          const matchedBooking = bookings.find((b: any) => {
            if (!b || b.ma_san !== san.id) return false;
            const validStatus = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT', 'Đã thanh toán', 'Đã cọc', 'Đang đá', 'Đã chốt', 'Đã đặt'];
            if (!validStatus.includes(b.trang_thai)) return false;
            const bStart = (b.gio_bat_dau || '').substring(0, 5);
            const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
            return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
          });

          let trangThai: TrangThaiSlot = 'TRONG';
          let khachHang = '';
          let phone = '';
          let maDon: number | undefined = undefined;
          let bStartDon: string | undefined = undefined;
          let bEndDon: string | undefined = undefined;

          if (matchedBooking) {
            trangThai = 'DA_CHOT';
            khachHang = matchedBooking.ten_khach_hang || 'Khách đã đặt';
            phone = matchedBooking.so_dien_thoai || '';
            maDon = matchedBooking.id || matchedBooking.ma_don_dat;
            bStartDon = (matchedBooking.gio_bat_dau || '').substring(0, 5);
            bEndDon = (matchedBooking.gio_ket_thuc || '').substring(0, 5);
          }

          const donGiaPhut = Number(san.don_gia_phut) || 5000;
          const giaApDung = 30 * donGiaPhut;

          newGrid[key] = {
            ma_san: san.id,
            gio_bat_dau: slot.start,
            gio_ket_thuc: slot.end,
            trang_thai: trangThai,
            ten_khach_hang: khachHang,
            so_dien_thoai: phone,
            ma_don_dat: maDon,
            gio_bat_dau_don: bStartDon,
            gio_ket_thuc_don: bEndDon,
            gia_ap_dung: giaApDung,
          };
        });
      });

      setGridSlots(newGrid);
    } catch (err) {
      console.error('Lỗi khi tải lịch sân:', err);
    } finally {
      setIsRefreshing(false);
      setIsLoadingData(false);
    }
  }, [timeSlotsList]);

  // Nạp toàn bộ dữ liệu ban đầu từ CSDL SQL Server
  useEffect(() => {
    const initData = async () => {
      setIsLoadingData(true);
      const [, , , sanCount] = await Promise.all([
        fetchUsers(),
        fetchCoSo(),
        fetchLoaiSan(),
        fetchSanBong(),
        fetchKhungGio(),
        fetchDichVu(),
        fetchVouchers(),
        fetchHistory(),
      ]);
      if (!sanCount) {
        setIsLoadingData(false);
      }
    };
    initData();
  }, [fetchHistory]);

  // Kiểm tra quyền POS theo gói cơ sở từ SQL Server Procedure (dbo.sp_KiemTraQuyenPOS)
  useEffect(() => {
    if (isAuthChecking || !currentUser || !isCoSoLoaded) return;
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    if (isAdmin) {
      setServerPosAccess({ checked: true, allowed: true, allowVoucher: true });
      return;
    }

    let cancelled = false;
    const coSoParam = selectedCoSoId !== 'ALL' && coSoList.some((c) => Number(c.id) === Number(selectedCoSoId))
      ? `&ma_co_so=${selectedCoSoId}`
      : '';
    fetch(`${API_BASE_URL}/co-so/kiem-tra-pos?ma_nguoi_dung=${currentUser.id}${coSoParam}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.success && json?.data) {
          setServerPosAccess({
            checked: true,
            allowed: Boolean(json.data.duoc_truy_cap),
            allowVoucher: json.data.duoc_dung_voucher !== undefined ? Boolean(json.data.duoc_dung_voucher) : true,
            reason: json.data.ly_do || '',
            packageName: json.data.ten_goi || ''
          });
        } else {
          setServerPosAccess({ checked: true, allowed: false, allowVoucher: false, reason: json?.message || 'Không đủ điều kiện truy cập POS.' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerPosAccess({ checked: true, allowed: true, allowVoucher: true });
        }
      });

    return () => { cancelled = true; };
  }, [isAuthChecking, currentUser?.id, isCoSoLoaded, selectedCoSoId, coSoList.length]);

  // Cập nhật ma trận lịch khi danh sách sân hoặc ngày thay đổi
  useEffect(() => {
    if (sanBongList.length > 0) {
      fetchLichSan(formattedDateISO, sanBongList);
    }
  }, [formattedDateISO, sanBongList, fetchLichSan]);

  // Tải lịch sử khi chuyển sang tab history
  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  // Tải danh sách voucher khi mở tab Giảm giá (chỉ khi cơ sở đạt Gói 3 hoặc Admin)
  useEffect(() => {
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    const curCoSo = selectedCoSoId !== 'ALL' ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] : coSoList[0];
    const expired = Boolean(curCoSo?.ngay_het_han_goi && new Date(curCoSo.ngay_het_han_goi).getTime() < Date.now());
    const locked = !isAdmin && (
      (serverPosAccess.checked && serverPosAccess.allowVoucher === false) ||
      (Boolean(curCoSo) && (Number(curCoSo.co_voucher ?? 0) === 0 || expired))
    );
    if (locked) {
      if (appliedVoucher) setAppliedVoucher(null);
      if (activeTab === 'discounts') setActiveTab('home');
      return;
    }
    if (activeTab === 'discounts') {
      fetchVouchers();
    }
  }, [activeTab, serverPosAccess, selectedCoSoId, coSoList]);

  // -------------------------------------------------------------
  // KẾT NỐI REAL-TIME SOCKET.IO ĐỒNG BỘ 100% VỚI WEB VÀ APP
  // -------------------------------------------------------------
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
      console.log('⚡ [Management System]: Đã kết nối Real-time Socket server:', socket.id);
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
    });

    socket.on('slots_updated', (updatedSlots: string[]) => {
      setLockedSlots(updatedSlots || []);
    });

    socket.on('service_updated', () => {
      fetchDichVu();
    });

    socket.on('data_updated', () => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      fetchDichVu();
    });

    socket.on('booking_updated', (data?: any) => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      if (data?.ten_khach_hang || data?.ma_don_dat) {
        const notif: POSNotification = {
          id: `book_${Date.now()}_${Math.random()}`,
          title: '⚡ Cập Nhật Lịch Đặt Sân',
          message: `Đơn đặt sân #${data.ma_don_dat || 'POS'} của ${data.ten_khach_hang || 'khách hàng'} vừa được cập nhật.`,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
          isRead: false,
          type: 'booking',
        };
        setNotifications((prev) => [notif, ...prev.slice(0, 29)]);
      }
    });

    socket.on('payment_success', (data?: any) => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();

      const amount = data?.so_tien || data?.tong_tien || data?.amount || 0;
      const customer = data?.ten_khach_hang || data?.customerName || 'Khách hàng';
      const orderCode = data?.ma_don_dat || data?.id || data?.orderId || 'HD';

      const notif: POSNotification = {
        id: `pay_${Date.now()}_${Math.random()}`,
        title: '💰 Nhận Chuyển Khoản Thành Công!',
        message: `Khách hàng ${customer} vừa chuyển khoản ${amount ? Number(amount).toLocaleString('vi-VN') + 'đ' : ''
          } cho đơn #${orderCode}.`,
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        isRead: false,
        amount: Number(amount),
        type: 'payment',
      };

      setNotifications((prev) => [notif, ...prev.slice(0, 29)]);
      playNotificationChime();
      setCustomerSearchAlert(`💰 ${customer} đã chuyển khoản ${amount ? Number(amount).toLocaleString('vi-VN') + 'đ' : ''} thành công!`);
      setTimeout(() => setCustomerSearchAlert(null), 5000);
    });

    // CƠ CHẾ DỰ PHÒNG THÔNG MINH CHO MÔI TRƯỜNG VERCEL / SERVERLESS:
    // Tự động đồng bộ mỗi 5 giây và khi người dùng quay lại tab (Window Focus)
    const syncInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchLichSan(formattedDateISO, sanBongList);
      }
    }, 5000);

    const handleWindowFocus = () => {
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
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
  }, [formattedDateISO, sanBongList, fetchLichSan, fetchHistory]);

  // Giữ ref cho các danh sách để tránh re-render lặp vô tận trong timer
  const rawBookingsRef = useRef<any[]>([]);
  rawBookingsRef.current = rawBookings;
  const historyBookingsRef = useRef<any[]>([]);
  historyBookingsRef.current = historyBookings;
  const syncOrdersRef = useRef<any[]>([]);
  syncOrdersRef.current = syncOrders;
  const updateSyncOrderStatusRef = useRef(updateSyncOrderStatus);
  updateSyncOrderStatusRef.current = updateSyncOrderStatus;

  // -------------------------------------------------------------
  // AUTO-CLEANUP: Tự động đánh dấu trận đấu kết thúc khi hết giờ (KHÔNG XÓA HÓA ĐƠN TRONG CSDL)
  // -------------------------------------------------------------
  const cleanupExpiredOrders = useCallback(async () => {
    const now = new Date();

    const isExpiredPlayingOrder = (order: any) => {
      const status = String(order.trang_thai || '').toLowerCase();
      const isPlaying =
        status === 'dang_da' ||
        order.da_vao_san === true ||
        order.da_vao_san === 1 ||
        String(order.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA';

      if (
        !isPlaying ||
        status === 'ket_thuc' ||
        status === 'hoan_thanh' ||
        status === 'da_huy' ||
        status === 'đã hủy'
      ) {
        return false;
      }

      const timeRange = String(order.khung_gio || '').match(
        /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/
      );
      const endTime = timeRange?.[2] || String(order.gio_ket_thuc || '').match(/\d{1,2}:\d{2}/)?.[0];
      if (!endTime) return false;

      const [endHour, endMinute] = endTime.split(':').map(Number);
      if (!Number.isInteger(endHour) || !Number.isInteger(endMinute) || endHour > 23 || endMinute > 59) {
        return false;
      }

      const todayDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const rawOrderDate = String(order.ngay_da || '').trim();
      const slashDate = rawOrderDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      const orderDate = slashDate
        ? `${slashDate[3]}-${slashDate[2].padStart(2, '0')}-${slashDate[1].padStart(2, '0')}`
        : rawOrderDate.substring(0, 10);
      if (orderDate && orderDate > todayDate) return false;
      if (orderDate && orderDate < todayDate) return true;

      const endDate = new Date(now);
      endDate.setHours(endHour, endMinute, 0, 0);
      return now >= endDate;
    };

    setRawBookings((prevOrders) => {
      let changed = false;
      const updated = prevOrders.map((order) => {
        if (isExpiredPlayingOrder(order)) {
          changed = true;
          return { ...order, trang_thai: 'hoan_thanh' };
        }
        return order;
      });
      return changed ? updated : prevOrders;
    });

    setHistoryBookings((prevOrders) => {
      let changed = false;
      const updated = prevOrders.map((order) => {
        if (isExpiredPlayingOrder(order)) {
          changed = true;
          return { ...order, trang_thai: 'hoan_thanh' };
        }
        return order;
      });
      return changed ? updated : prevOrders;
    });

    syncOrdersRef.current.forEach((order) => {
      if (isExpiredPlayingOrder(order)) {
        updateSyncOrderStatusRef.current(order.id || order.ma_don_dat, 'hoan_thanh');
      }
    });
  }, []);

  useEffect(() => {
    const autoCleanupInterval = setInterval(() => {
      void cleanupExpiredOrders();
    }, 60000);

    const initialTimer = setTimeout(() => {
      void cleanupExpiredOrders();
    }, 1000);

    return () => {
      clearInterval(autoCleanupInterval);
      clearTimeout(initialTimer);
    };
  }, [cleanupExpiredOrders]);

  // Đăng nhập thành công từ modal
  const handleLoginSuccess = (userData: AuthUser) => {
    setCurrentUser(userData);
    setIsLoginModalOpen(false);
    setIsSettingsOpen(false);
  };

  // Đăng xuất và chuyển hướng ra trang chủ
  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('auth_user');
      localStorage.removeItem('soccer_current_user');
      window.dispatchEvent(new Event('app:logout'));
    }
    setCurrentUser(null);
    setIsSettingsOpen(false);
    router.push('/');
  };

  const isAuthorized = Boolean(currentUser && checkIsAuthorizedRole(currentUser));

  // Tên cơ sở đang chọn
  const currentCoSoName = useMemo(() => {
    if (selectedCoSoId === 'ALL') return 'Tất cả cơ sở';
    const found = coSoList.find((c) => c.id === selectedCoSoId);
    return found ? found.ten_co_so : 'Cơ sở Lạc Hồng';
  }, [selectedCoSoId, coSoList]);

  // Danh sách sân sau lọc
  const filteredSanList = useMemo(() => {
    return sanBongList.filter((san) => {
      const matchCoSo = selectedCoSoId === 'ALL' || san.ma_co_so === selectedCoSoId;
      const matchLoai = filterLoaiSan === 'ALL' || san.ten_loai === filterLoaiSan;
      const matchSan = filterSanId === 'ALL' || String(san.id) === filterSanId;
      const matchSearch = !searchKeyword.trim() ||
        san.ten_san.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        san.ten_loai.toLowerCase().includes(searchKeyword.toLowerCase());
      return matchCoSo && matchLoai && matchSan && matchSearch;
    });
  }, [sanBongList, selectedCoSoId, filterLoaiSan, filterSanId, searchKeyword]);

  // Lọc danh sách khung giờ theo ngày đang xem (currentDate): Không hiển thị các khung giờ đã qua trong quá khứ
  const availableTimeSlots = useMemo(() => {
    const rawSlots = timeSlotsList.length > 0 ? timeSlotsList : DEFAULT_TIME_SLOTS;
    if (!currentDate) return [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const selectedDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime();

    // 1. Nếu ngày đang xem là ngày trong quá khứ -> Không hiển thị khung giờ
    if (selectedDay < today) {
      return [];
    }

    // 2. Nếu ngày đang xem là HÔM NAY -> Tự động ẩn hoàn toàn toàn bộ các ca giờ đã bắt đầu hoặc trôi qua trong quá khứ
    if (selectedDay === today) {
      return rawSlots.filter((slot) => {
        const [startHourStr, startMinStr] = slot.start.split(':');
        const slotStartMinutes = parseInt(startHourStr, 10) * 60 + parseInt(startMinStr || '0', 10);
        return slotStartMinutes >= currentMinutesTick;
      });
    }

    // 3. Nếu là ngày tương lai -> Hiển thị đầy đủ tất cả khung giờ trong ngày
    return rawSlots;
  }, [currentDate, timeSlotsList, currentMinutesTick]);

  // Thống kê nhanh hôm nay
  const statsSummary = useMemo(() => {
    const totalPitches = sanBongList.length;
    let bookedSlotsCount = 0;
    let totalSlotsCount = 0;

    Object.values(gridSlots).forEach((slot) => {
      totalSlotsCount++;
      if (slot.trang_thai === 'DA_CHOT') {
        bookedSlotsCount++;
      }
    });

    const bookedPitchesSet = new Set(rawBookings.map((b) => b.ma_san));
    const activePitchesCount = bookedPitchesSet.size;
    const availablePitchesCount = Math.max(0, totalPitches - activePitchesCount);

    return {
      totalPitches,
      activePitchesCount,
      availablePitchesCount,
      bookedSlotsCount,
      totalSlotsCount,
    };
  }, [sanBongList, gridSlots, rawBookings]);

  // Render lịch popup
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => {
    const d = new Date(year, month, 1).getDay();
    return d === 0 ? 6 : d - 1;
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    setCalendarViewDate((prev) => {
      const newDate = new Date(prev);
      newDate.setMonth(newDate.getMonth() + (direction === 'prev' ? -1 : 1));
      const now = new Date();
      // Không cho phép lùi về tháng trước tháng hiện tại
      if (direction === 'prev') {
        const isPastMonth = newDate.getFullYear() < now.getFullYear() ||
          (newDate.getFullYear() === now.getFullYear() && newDate.getMonth() < now.getMonth());
        if (isPastMonth) return prev;
      }
      return newDate;
    });
  };

  const handleSelectCalendarDate = (day: number) => {
    const selected = new Date(calendarViewDate.getFullYear(), calendarViewDate.getMonth(), day);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
    if (target < today) return; // Chặn ngày quá khứ
    handleClearOrder();
    setCurrentDate(selected);
    setIsCalendarOpen(false);
  };

  const renderCalendarDays = () => {
    const year = calendarViewDate.getFullYear();
    const month = calendarViewDate.getMonth();
    const totalDays = getDaysInMonth(year, month);
    const startOffset = getFirstDayOfMonth(year, month);
    const daysArray = [];

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    for (let i = 0; i < startOffset; i++) {
      daysArray.push(<div key={`empty-${i}`} className="h-8 w-8 flex items-center justify-center text-xs opacity-20">-</div>);
    }

    for (let d = 1; d <= totalDays; d++) {
      const cellDate = new Date(year, month, d);
      const isPast = cellDate < today;
      const isSelected = currentDate.getDate() === d && currentDate.getMonth() === month && currentDate.getFullYear() === year;
      const isToday = now.getDate() === d && now.getMonth() === month && now.getFullYear() === year;

      daysArray.push(
        <button
          key={`day-${d}`}
          type="button"
          disabled={isPast}
          onClick={() => !isPast && handleSelectCalendarDate(d)}
          className={`h-8 w-8 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${isPast
            ? 'opacity-25 cursor-not-allowed text-slate-600 pointer-events-none'
            : isSelected
              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30 scale-105'
              : isToday
                ? 'border border-emerald-500 text-emerald-500 font-bold hover:bg-emerald-500/10 cursor-pointer'
                : isDarkMode
                  ? 'text-slate-200 hover:bg-slate-800 cursor-pointer'
                  : 'text-slate-700 hover:bg-slate-100 cursor-pointer'
            }`}
        >
          {d}
        </button>
      );
    }
    return daysArray;
  };

  // -------------------------------------------------------------
  // POS LOGIC: CHỌN NHIỀU SÂN & DỊCH VỤ VÀO GIỎ HÀNG 25%
  // -------------------------------------------------------------

  // Chuyển đổi slotId nội bộ POS sang định dạng key của backend: {ngay}_{sanId}_{gio}
  const toSocketSlotKey = (sanId: number, gioStart: string) =>
    `${formattedDateISO}_${sanId}_${gioStart}`;

  // Tính khoảng cách phút giữa 2 mốc giờ "HH:mm"
  const calculateMinutesDiff = (start: string, end: string): number => {
    if (!start || !end) return 0;
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);
    const diff = (h2 * 60 + (m2 || 0)) - (h1 * 60 + (m1 || 0));
    return diff > 0 ? diff : 0;
  };

  // Tính toán cộng thêm phút vào mốc giờ "HH:mm" (24h)
  const addMinutesToTimeStr = (timeStr: string, minutes: number): string => {
    if (!timeStr) return '17:00';
    const [h, m] = timeStr.split(':').map(Number);
    const total = (h || 0) * 60 + (m || 0) + minutes;
    const clamped = Math.min(23 * 60 + 59, Math.max(0, total));
    const newH = Math.floor(clamped / 60);
    const newM = clamped % 60;
    return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
  };

  // Tìm mốc giờ bắt đầu của ca đặt tiếp theo trên cùng sân (sau một mốc giờ hiện tại)
  const getNextBookingStartTime = (pitchId: number, afterTime: string, excludeId?: any): string => {
    const targetSanId = Number(pitchId);
    const excludeStr = String(excludeId || editingInvoiceId || loadedBookingState?.id || '');

    let earliest = '23:59';
    rawBookings.forEach((b: any) => {
      if (Number(b.ma_san) !== targetSanId) return;
      const bId = String(b.id || b.ma_don_dat || '');
      if (excludeStr && bId === excludeStr) return;
      const st = String(b.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
      if (st === 'DA_HUY' || st === 'HOAN_THANH' || st === 'KET_THUC' || st === 'HUY') return;
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      if (bStart >= afterTime && bStart < earliest) {
        earliest = bStart;
      }
    });
    return earliest;
  };

  // Kiểm tra trùng lịch của một sân trong khoảng thời gian [start, end]
  const checkPitchTimeConflict = (pitchId: number, start: string, end: string, excludeId?: any): { hasConflict: boolean; conflictingBooking?: any } => {
    const targetId = Number(pitchId);
    const excludeStr = String(excludeId || editingInvoiceId || loadedBookingState?.id || '');

    for (const b of rawBookings) {
      if (Number(b.ma_san) !== targetId) continue;
      const bId = String(b.id || b.ma_don_dat || '');
      if (excludeStr && bId === excludeStr) continue;
      const validStatus = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT', 'Đã thanh toán', 'Đã cọc', 'Đang đá', 'Đã chốt', 'Đã đặt'];
      if (!validStatus.includes(b.trang_thai)) continue;
      const bStart = (b.gio_bat_dau || '').substring(0, 5);
      const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
      if (isTimeOverlapping(start, end, bStart, bEnd)) {
        return { hasConflict: true, conflictingBooking: b };
      }
    }
    return { hasConflict: false };
  };

  // Tìm danh sách các sân còn trống hoàn toàn trong khung giờ [startTime, endTime]
  const getAvailablePitchesAtTime = (startTime: string, endTime: string, currentSanId?: number): SanBong[] => {
    return sanBongList.filter((s) => {
      if (currentSanId && s.id === currentSanId) return false;
      const conflict = checkPitchTimeConflict(s.id, startTime, endTime);
      return !conflict.hasConflict;
    });
  };

  // Đồng bộ danh sách các sân đã chọn với các slot 30m và phát tín hiệu khóa Real-time (Màu cam)
  const syncPitchesAndSlots = useCallback((pitches: SelectedPitchOrder[]) => {
    setSelectedPitches(pitches);

    if (pitches.length === 0) {
      setSelectedSlots([]);
      if (socketRef.current?.connected) {
        socketRef.current.emit('unlock_all');
      }
      return;
    }

    const allSlots: SelectedSlotItem[] = [];
    const socketKeys: string[] = [];

    pitches.forEach((p) => {
      const overlapping = availableTimeSlots.filter((s) =>
        isTimeOverlapping(s.start, s.end, p.startTime, p.endTime)
      );
      const pricePerSlot = (Number(p.pitch.don_gia_phut) || 3000) * 30;
      overlapping.forEach((s) => {
        allSlots.push({
          id: `pitch_${p.pitch.id}_${s.start}`,
          ten_san: p.pitch.ten_san,
          gio_da: `${s.start} - ${s.end}`,
          gia_tien: pricePerSlot,
        });
        socketKeys.push(`${formattedDateISO}_${p.pitch.id}_${s.start}`);
      });
    });

    setSelectedSlots(allSlots);

    // Emit lock_slots to Socket.IO để tất cả màn hình POS và Trang chủ đổi sang TẠM KHÓA (MÀU CAM)
    if (socketRef.current?.connected) {
      socketRef.current.emit('lock_slots', socketKeys);
    }
  }, [availableTimeSlots, formattedDateISO]);

  const handleToggleSlotFromMatrix = (san: SanBong, slot: KhungGioItem, slotData?: SlotLichSan) => {
    const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
    const slotId = `pitch_${san.id}_${slot.start}`;

    // Kiểm tra xem ô này có đang được chọn trong giỏ hàng POS của chính mình hay không
    const existingIdx = selectedPitches.findIndex((p) => p.pitch.id === san.id);
    const curr = existingIdx !== -1 ? selectedPitches[existingIdx] : null;
    const isThisSlotSelected =
      selectedSlots.some((s) => s.id === slotId) ||
      (curr ? isTimeOverlapping(slot.start, slot.end, curr.startTime, curr.endTime) : false);

    // Chỉ chặn nếu ô này đang bị giữ chỗ bởi người khác (không phải ô trong giỏ của chính mình)
    if (lockedSlots.includes(slotKeyRealtime) && !isThisSlotSelected) {
      showToast(`⚠️ Ô giờ ${slot.start} - ${slot.end} của ${san.ten_san} đang được giữ chỗ, không thể chọn!`, 'warning', 'Đang Giữ Chỗ');
      return;
    }

    if (slotData && slotData.trang_thai === 'DA_CHOT') {
      setSelectedSlotDetail({ san, slot, slotData });
      return;
    }

    if (existingIdx === -1) {
      // -------------------------------------------------------------
      // NHẤN LẦN 1 THÌ CHỌN: SÂN NÀY CHƯA CÓ TRONG ĐƠN -> CHỌN Ô NÀY (30 PHÚT)
      // -------------------------------------------------------------
      const defaultStart = slot.start;
      const defaultEnd = slot.end;

      // KIỂM TRA TRÙNG LỊCH TRÊN SÂN MỚI ĐƯỢC CHỌN
      const conflict = checkPitchTimeConflict(san.id, defaultStart, defaultEnd);
      if (conflict.hasConflict) {
        const confBooking = conflict.conflictingBooking;
        const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
        const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
        const khach = confBooking?.ten_khach_hang || 'Khách khác';

        // Tìm danh sách các sân khác thực sự còn trống trong khung giờ này
        const freePitches = getAvailablePitchesAtTime(defaultStart, defaultEnd, san.id);
        const freeNames = freePitches.map((p) => p.ten_san).join(', ');

        if (freePitches.length > 0) {
          showToast(
            `⚠️ Sân ${san.ten_san} đã có ca đặt (${bStart} - ${bEnd} • ${khach}). Gợi ý sân còn trống từ ${defaultStart}: ${freeNames}`,
            'warning',
            'Sân Bị Trùng Lịch'
          );
        } else {
          showToast(
            `⚠️ Sân ${san.ten_san} đã kín lịch lúc ${defaultStart} (${bStart} - ${bEnd}). Hiện tất cả sân đều đã kín trong khung giờ này!`,
            'error',
            'Tất Cả Sân Đều Kín Lịch'
          );
        }
        return;
      }

      const durationMin = calculateMinutesDiff(defaultStart, defaultEnd) || 30;
      const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
      const newPitchItem: SelectedPitchOrder = {
        pitch: san,
        startTime: defaultStart,
        endTime: defaultEnd,
        durationMin,
        price,
      };
      const newPitches = [...selectedPitches, newPitchItem];
      syncPitchesAndSlots(newPitches);
      return;
    }

    if (!curr) return;

    if (isThisSlotSelected) {
      // -------------------------------------------------------------
      // NHẤN LẦN 2 THÌ GỠ RA:
      // CHỈ GỠ ĐƯỢC Ở ĐẦU THỜI GIAN VỚI CUỐI THỜI GIAN
      // NHỮNG Ô Ở GIỮA THÌ KHÔNG GỠ ĐƯỢC
      // -------------------------------------------------------------
      // Tìm danh sách tất cả các ô slot đang giao thoa với khung giờ của sân này
      const pitchSlots = availableTimeSlots.filter((s) =>
        isTimeOverlapping(s.start, s.end, curr.startTime, curr.endTime)
      );
      const isStartSlot = slot.start === curr.startTime || (pitchSlots.length > 0 && pitchSlots[0].start === slot.start);
      const isEndSlot = slot.end === curr.endTime || (pitchSlots.length > 0 && pitchSlots[pitchSlots.length - 1].start === slot.start);

      // Nếu không phải ô đầu cũng không phải ô cuối -> Ô Ở GIỮA -> KHÔNG GỠ ĐƯỢC
      if (!isStartSlot && !isEndSlot) {
        showToast(
          `⚠️ Không thể gỡ ô ở giữa (${slot.start} - ${slot.end})! Khung giờ đặt sân phải liên tục, chỉ có thể gỡ ô ở đầu (${curr.startTime}) hoặc cuối (${curr.endTime}).`,
          'warning',
          'Không Thể Gỡ Ô Ở Giữa'
        );
        return;
      }

      // Nếu ô này vừa là đầu vừa là cuối (khoảng chỉ có đúng 1 ô 30 phút) -> Hủy chọn sân này
      if (isStartSlot && isEndSlot) {
        const newPitches = selectedPitches.filter((p) => p.pitch.id !== san.id);
        syncPitchesAndSlots(newPitches);
        showToast(`Đã bỏ chọn sân ${san.ten_san}!`, 'info', 'Đã Bỏ Chọn Sân');
        return;
      }

      let newStart = curr.startTime;
      let newEnd = curr.endTime;

      if (isStartSlot) {
        // Gỡ ô đầu thời gian: dịch giờ bắt đầu tới kết thúc của ô này
        newStart = slot.end;
      } else if (isEndSlot) {
        // Gỡ ô cuối thời gian: dịch giờ kết thúc về bắt đầu của ô này
        newEnd = slot.start;
      }

      if (newStart >= newEnd) {
        // Không còn khung giờ -> Hủy chọn sân này
        const newPitches = selectedPitches.filter((p) => p.pitch.id !== san.id);
        syncPitchesAndSlots(newPitches);
        showToast(`Đã bỏ chọn sân ${san.ten_san}!`, 'info', 'Đã Bỏ Chọn Sân');
      } else {
        const durationMin = calculateMinutesDiff(newStart, newEnd);
        const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
        const newPitches = selectedPitches.map((p, idx) =>
          idx === existingIdx
            ? { ...p, startTime: newStart, endTime: newEnd, durationMin, price }
            : p
        );
        syncPitchesAndSlots(newPitches);
      }
      return;
    }

    // -------------------------------------------------------------
    // NHẤN LẦN 1 THÌ CHỌN: Ô NÀY CHƯA ĐƯỢC CHỌN -> MỞ RỘNG KHUNG GIỜ
    // -------------------------------------------------------------
    let newStart = curr.startTime;
    let newEnd = curr.endTime;

    if (slot.end <= curr.startTime) {
      newStart = slot.start;
    } else if (slot.start >= curr.endTime) {
      newEnd = slot.end;
    } else {
      if (slot.start < newStart) newStart = slot.start;
      if (slot.end > newEnd) newEnd = slot.end;
    }

    // KIỂM TRA TRÙNG LỊCH TRÊN SÂN KHI MỞ RỘNG
    const conflict = checkPitchTimeConflict(san.id, newStart, newEnd, editingInvoiceId);
    if (conflict.hasConflict) {
      const confBooking = conflict.conflictingBooking;
      const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
      const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
      const khach = confBooking?.ten_khach_hang || 'Khách khác';
      showToast(
        `⚠️ Không thể mở rộng giờ vì khoảng ${newStart} - ${newEnd} bị trùng lịch với ca của ${khach} (${bStart} - ${bEnd})!`,
        'warning',
        'Trùng Lịch Sân'
      );
      return;
    }

    const durationMin = calculateMinutesDiff(newStart, newEnd);
    const price = Math.round(durationMin * (Number(san.don_gia_phut) || 3000));
    const newPitches = selectedPitches.map((p, idx) =>
      idx === existingIdx
        ? { ...p, startTime: newStart, endTime: newEnd, durationMin, price }
        : p
    );
    syncPitchesAndSlots(newPitches);
  };

  const handleUpdatePitchTime = (pitchId: number, newStart: string, newEnd: string) => {
    // Tự động bảo đảm giờ kết thúc phải sau giờ bắt đầu
    let resolvedEnd = newEnd;
    if (newStart && resolvedEnd && resolvedEnd <= newStart) {
      const prevP = selectedPitches.find((x) => x.pitch.id === pitchId);
      const duration = prevP?.durationMin || 60;
      resolvedEnd = addMinutesToTimeStr(newStart, duration);
    }

    // Ràng buộc 2: Kiểm tra trùng lịch với ca đặt khác trên cùng sân
    if (newStart && resolvedEnd && newStart.length === 5 && resolvedEnd.length === 5) {
      const conflict = checkPitchTimeConflict(pitchId, newStart, resolvedEnd, editingInvoiceId);
      if (conflict.hasConflict) {
        const confBooking = conflict.conflictingBooking;
        const bStart = (confBooking?.gio_bat_dau || '').substring(0, 5);
        const bEnd = (confBooking?.gio_ket_thuc || '').substring(0, 5);
        const khach = confBooking?.ten_khach_hang || 'Khách khác';
        showToast(`⚠️ Khung giờ ${newStart} - ${resolvedEnd} bị trùng lịch với ca đặt của ${khach} (${bStart} - ${bEnd}). Vui lòng chọn mốc giờ hoặc sân khác!`, 'warning', 'Trùng Lịch Sân');
        return;
      }
    }

    const newPitches = selectedPitches.map((p) => {
      if (p.pitch.id === pitchId) {
        const durationMin = calculateMinutesDiff(newStart, resolvedEnd);
        const price = Math.round(durationMin * (Number(p.pitch.don_gia_phut) || 3000));
        return { ...p, startTime: newStart, endTime: resolvedEnd, durationMin, price };
      }
      return p;
    });
    syncPitchesAndSlots(newPitches);
  };

  const handleQuickExtendPitch = (pitchId: number, extraMinutes: number) => {
    const p = selectedPitches.find((x) => x.pitch.id === pitchId);
    if (!p) return;
    const newEnd = addMinutesToTimeStr(p.endTime, extraMinutes);

    // Kiểm tra lịch trống phía sau của sân này
    const maxAvailableTime = getNextBookingStartTime(pitchId, p.startTime, editingInvoiceId);

    if (newEnd > maxAvailableTime) {
      if (p.endTime >= maxAvailableTime) {
        showToast(`⚠️ Sân ${p.pitch.ten_san} đã kín lịch từ ${maxAvailableTime} (có ca đặt sau đó). Vui lòng chọn sân khác trên bảng lịch để đá tiếp!`, 'warning', 'Sân Kín Lịch');
      } else {
        const diffMins = calculateMinutesDiff(p.endTime, maxAvailableTime);
        showToast(`⚠️ Sân ${p.pitch.ten_san} chỉ còn trống ${diffMins} phút (đến ${maxAvailableTime}). Đã điều chỉnh đến ${maxAvailableTime}. Bạn có thể chọn sân khác để đá tiếp!`, 'warning', 'Giới Hạn Lịch Trống');
        handleUpdatePitchTime(pitchId, p.startTime, maxAvailableTime);
      }
      return;
    }

    handleUpdatePitchTime(pitchId, p.startTime, newEnd);
    showToast(`⏱️ Đã gia hạn +${extraMinutes} phút cho ${p.pitch.ten_san} (Kết thúc mới: ${newEnd})!`, 'info', 'Thêm Giờ Đá');
  };

  const handleRemovePitch = (pitchId: number) => {
    const newPitches = selectedPitches.filter((p) => p.pitch.id !== pitchId);
    syncPitchesAndSlots(newPitches);
  };

  const handleRemoveSlot = (slotId: string) => {
    const parts = slotId.replace('pitch_', '').split('_');
    const pitchId = Number(parts[0]);
    if (pitchId) {
      handleRemovePitch(pitchId);
    }
  };

  const handleAddServiceToCart = (item: DichVuCSDL | { id: number; ten_dich_vu?: string; name?: string; don_gia?: number; price?: number; don_vi_tinh?: string; unit?: string }) => {
    const id = item.id;
    const name = (item as any).ten_dich_vu || (item as any).name || 'Dịch vụ';
    const price = Number((item as any).don_gia ?? (item as any).price ?? 0);
    const unit = (item as any).don_vi_tinh || (item as any).unit || 'Phần';

    setSelectedServices((prev) => {
      const existing = prev.find((s) => s.id === id);
      if (existing) {
        return prev.map((s) => (s.id === id ? { ...s, so_luong: s.so_luong + 1 } : s));
      }
      return [
        ...prev,
        {
          id,
          ten_dich_vu: name,
          don_gia: price,
          so_luong: 1,
          don_vi: unit,
        },
      ];
    });
  };

  const handleUpdateServiceQuantity = (id: number, delta: number) => {
    setSelectedServices((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === id);
            const minQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
            const nextQty = item.so_luong + delta;
            if (nextQty < minQty) {
              showToast(`Dịch vụ này đã được thanh toán trước đó (${minQty} ${item.don_vi || 'phần'}), không thể giảm tiếp!`, 'warning');
              return item;
            }
            return nextQty > 0 ? { ...item, so_luong: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as SelectedServiceItem[]
    );
  };

  const handleRemoveService = (id: number) => {
    const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === id);
    const paidQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
    if (paidQty > 0) {
      showToast(`Dịch vụ này đã được thanh toán trước đó (${paidQty} phần), không thể xóa khỏi đơn!`, 'warning');
      return;
    }
    setSelectedServices((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearOrder = () => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
    }
    setSelectedPitches([]);
    setSelectedSlots([]);
    setSelectedServices([]);
    setCustomerName('');
    setCustomerPhone('');
    setEditingInvoiceId(null);
    setLoadedBookingState(null);
    setIsCustomTimeActive(false);
    setCustomStartTime('');
    setCustomEndTime('');
    setPaymentMethod('TIEN_MAT');
    setAppliedVoucher(null);
    setCustomVoucherInput('');
  };

  const totalPitchPrice = useMemo(() => {
    return selectedPitches.reduce((sum, p) => sum + p.price, 0);
  }, [selectedPitches]);

  const totalServicePrice = useMemo(() => {
    return selectedServices.reduce((sum, item) => sum + item.don_gia * item.so_luong, 0);
  }, [selectedServices]);

  // Tính số tiền giảm giá thực tế (Voucher / Chiết khấu)
  const discountAmount = useMemo(() => {
    if (!appliedVoucher) return 0;
    const rawTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);
    if (rawTotal <= 0) return 0;
    let discount = 0;
    if (appliedVoucher.loai_giam === 'PHAN_TRAM') {
      discount = Math.round((rawTotal * appliedVoucher.gia_tri_giam) / 100);
      if (appliedVoucher.giam_toi_da && appliedVoucher.giam_toi_da > 0) {
        discount = Math.min(discount, appliedVoucher.giam_toi_da);
      }
    } else {
      discount = appliedVoucher.gia_tri_giam;
    }
    return Math.min(discount, rawTotal);
  }, [appliedVoucher, selectedPitches.length, loadedBookingState, totalPitchPrice, totalServicePrice]);

  const grandTotal = useMemo(() => {
    const raw = totalPitchPrice + totalServicePrice;
    return Math.max(0, raw - discountAmount);
  }, [totalPitchPrice, totalServicePrice, discountAmount]);

  // Kiểm tra đơn đã thanh toán đủ hay chưa
  const isOrderFullyPaid = useMemo(() => {
    if (!loadedBookingState) return false;
    if (loadedBookingState.isPaid) return true;
    const soTienDaTra = Number(loadedBookingState.so_tien_da_tra || 0);
    const tongTien = Number(loadedBookingState.tong_tien || grandTotal || 0);
    if (soTienDaTra > 0 && soTienDaTra >= tongTien) return true;
    const rawSt = (loadedBookingState.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    if (rawSt.includes('DA_THANH_TOAN') || rawSt.includes('THANH_TOAN') || rawSt === 'HOAN_THANH') return true;
    return false;
  }, [loadedBookingState, grandTotal]);

  // Số tiền thực tế cần thanh toán:
  // - Nếu đơn bán lẻ (không sân): totalServicePrice - discountAmount
  // - Nếu đơn có sân hoặc dịch vụ: Số tiền còn lại = grandTotal - soTienDaTra
  const amountDueToPay = useMemo(() => {
    if (selectedPitches.length === 0 && !loadedBookingState) {
      return Math.max(0, totalServicePrice - discountAmount);
    }

    const soTienDaTra = Number(loadedBookingState?.so_tien_da_tra || 0);
    return Math.max(0, grandTotal - soTienDaTra);
  }, [grandTotal, loadedBookingState, selectedPitches.length, totalServicePrice, discountAmount]);

  const checkVoucherAllowedForCoSo = (): boolean => {
    const r = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
    const mv = (currentUser as any)?.MaVaiTro;
    const isAdmin = r === 'ADMIN' || r === 'QUAN_TRI_VIEN' || mv === 1;
    if (isAdmin) return true;
    const cs = selectedCoSoId !== 'ALL' ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] : coSoList[0];
    if (!cs) return true;
    if (cs.ngay_het_han_goi && new Date(cs.ngay_het_han_goi).getTime() < Date.now()) {
      showToast(`Gói phần mềm của cơ sở "${cs.ten_co_so}" đã hết hạn.`, 'warning', 'Hết Hạn Gói');
      return false;
    }
    if (Number(cs.co_voucher ?? 1) === 0) {
      showToast(`Tính năng Voucher chỉ mở ở Gói 3 - Toàn Diện (cơ sở đang dùng ${cs.ten_goi || 'Gói thấp hơn'}).`, 'warning', 'Cần Nâng Cấp Gói 3');
      return false;
    }
    return true;
  };

  // Xử lý áp dụng voucher trực tiếp từ danh sách CSDL
  const handleApplyVoucherFromList = async (v: any) => {
    if (!checkVoucherAllowedForCoSo()) return;
    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng voucher!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const code = v.ma_code || v.ma_voucher;
    setIsCheckingVoucher(true);
    try {
      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_code: code,
          tong_tien: rawOrderTotal,
          ma_nguoi_dung: currentUser?.id || null,
          ngay_da: formattedDateISO,
          gio_bat_dau: selectedPitches[0]?.startTime || '17:00',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.hop_le) {
        const tienGiam = Number(data.data.tien_giam || 0);
        setAppliedVoucher({
          ma_code: code,
          tieu_de: data.data.tieu_de || v.tieu_de || code,
          loai_giam: 'SO_TIEN',
          gia_tri_giam: tienGiam,
          giam_toi_da: null,
        });
        showToast(`🎉 Đã áp dụng mã ${code}: Giảm ${tienGiam.toLocaleString('vi-VN')} VNĐ!`, 'success', 'Áp Dụng Thành Công');
      } else {
        const lyDo = data.data?.ly_do || data.message || 'Mã ưu đãi không đủ điều kiện áp dụng!';
        showToast(lyDo, 'error', 'Không Áp Dụng Được');
      }
    } catch (err: any) {
      console.error('Lỗi kiểm tra voucher:', err);
      const loaiGiam = v.loai_giam || (v.phan_tram_giam ? 'PHAN_TRAM' : 'SO_TIEN');
      const giaTri = Number(v.gia_tri_giam || v.phan_tram_giam || v.so_tien_giam || 0);
      setAppliedVoucher({
        ma_code: code,
        tieu_de: v.tieu_de || code,
        loai_giam: loaiGiam,
        gia_tri_giam: giaTri,
        giam_toi_da: v.giam_toi_da || null,
      });
      showToast(`🎉 Đã chọn mã giảm giá ${code}!`, 'success', 'Áp Dụng Thành Công');
    } finally {
      setIsCheckingVoucher(false);
    }
  };

  // Xử lý áp dụng mã tự nhập
  const handleApplyCustomCode = async () => {
    if (!checkVoucherAllowedForCoSo()) return;
    const code = customVoucherInput.trim().toUpperCase();
    if (!code) {
      showToast('Vui lòng nhập mã giảm giá!', 'warning', 'Chưa Nhập Mã');
      return;
    }

    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng voucher!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    setIsCheckingVoucher(true);
    try {
      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_code: code,
          tong_tien: rawOrderTotal,
          ma_nguoi_dung: currentUser?.id || null,
          ngay_da: formattedDateISO,
          gio_bat_dau: selectedPitches[0]?.startTime || '17:00',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.hop_le) {
        const tienGiam = Number(data.data.tien_giam || 0);
        setAppliedVoucher({
          ma_code: code,
          tieu_de: data.data.tieu_de || code,
          loai_giam: 'SO_TIEN',
          gia_tri_giam: tienGiam,
          giam_toi_da: null,
        });
        showToast(`🎉 Đã áp dụng mã ${code}: Giảm ${tienGiam.toLocaleString('vi-VN')} VNĐ!`, 'success', 'Áp Dụng Thành Công');
      } else {
        const lyDo = data.data?.ly_do || data.message || 'Mã ưu đãi không hợp lệ hoặc đã hết lượt!';
        showToast(lyDo, 'error', 'Mã Không Hợp Lệ');
      }
    } catch (err: any) {
      showToast('Lỗi máy chủ khi kiểm tra mã voucher!', 'error', 'Lỗi Kết Nối');
    } finally {
      setIsCheckingVoucher(false);
    }
  };

  // Áp dụng chiết khấu nhanh theo % hoặc số tiền cố định tại quầy
  const handleApplyQuickDiscount = (val: number, isPercent: boolean) => {
    if (!checkVoucherAllowedForCoSo()) return;
    const rawOrderTotal = (selectedPitches.length === 0 && !loadedBookingState)
      ? totalServicePrice
      : (totalPitchPrice + totalServicePrice);

    if (rawOrderTotal <= 0) {
      showToast('Vui lòng chọn ít nhất 1 sân bóng hoặc dịch vụ trước khi áp dụng giảm giá!', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const code = isPercent ? `GIAM_${val}%` : `GIAM_${val / 1000}K`;
    const title = isPercent ? `Giảm trực tiếp ${val}%` : `Giảm ngay ${val.toLocaleString('vi-VN')}đ`;
    setAppliedVoucher({
      ma_code: code,
      tieu_de: title,
      loai_giam: isPercent ? 'PHAN_TRAM' : 'SO_TIEN',
      gia_tri_giam: val,
      giam_toi_da: null,
    });
    showToast(`✅ Đã áp dụng ${title} cho đơn hàng!`, 'success', 'Giảm Giá Quầy');
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setCustomVoucherInput('');
    showToast('Đã xóa mã giảm giá khỏi đơn!', 'info', 'Đã Hủy');
  };

  // Kiểm tra khách hàng có mua thêm dịch vụ mới hay không
  const hasAddedExtraServices = useMemo(() => {
    if (!loadedBookingState) return false;
    const initial = loadedBookingState.initialServices || [];
    for (const cur of selectedServices) {
      const match = initial.find((s) => s.id === cur.id || s.ten_dich_vu === cur.ten_dich_vu);
      const paidQty = Number(match?.so_luong_da_tra ?? (isOrderFullyPaid ? match?.so_luong : 0) ?? 0);
      if (!match || cur.so_luong > paidQty) {
        return true;
      }
    }
    return false;
  }, [loadedBookingState, isOrderFullyPaid, selectedServices]);

  // Xử lý khi bấm nút "VÀO SÂN" (khi khách đã thanh toán đủ)
  // Xử lý khi bấm nút "VÀO SÂN" (khi khách đã thanh toán đủ hoặc muốn vào sân trực tiếp)
  const handleCheckInPitch = async () => {
    if (!customerName && selectedPitches.length === 0 && !loadedBookingState) {
      showToast('Vui lòng chọn hoặc nạp thông tin sân bóng trước khi vào sân!', 'warning', 'Chưa có thông tin sân');
      return;
    }

    const firstP = selectedPitches[0];
    const start = firstP ? firstP.startTime : (loadedBookingState?.gio_da?.split(' - ')[0] || '17:00');
    const end = firstP ? firstP.endTime : (loadedBookingState?.gio_da?.split(' - ')[1] || '18:30');

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    const numEditCheck = Number(editingInvoiceId);
    if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_') && Number.isInteger(numEditCheck) && numEditCheck > 0 && numEditCheck <= 2147483647) {
      try {
        if (selectedServices.length > 0 || hasAddedExtraServices) {
          const firstP = selectedPitches[0];
          await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan/${numEditCheck}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ma_nguoi_dung: currentUser?.id || 1,
              ten_khach_hang: customerName.trim(),
              so_dien_thoai: customerPhone.trim(),
              ma_san: firstP?.pitch?.id || null,
              ngay_da: formattedDateISO,
              gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
              gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
              tien_san: totalPitchPrice,
              tong_tien: grandTotal,
              ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách sân đang đá',
              trang_thai: 'DANG_DA',
              phuong_thuc: paymentMethod,
              loai_thanh_toan: Number(loadedBookingState?.so_tien_da_tra || 0) >= grandTotal ? 'TRA_HET' : (Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? 'DAT_COC' : null),
              so_tien: Number(loadedBookingState?.so_tien_da_tra || 0),
              trang_thai_gd: 'THANH_CONG',
              dich_vu_list: dichVuListPayload,
            }),
          });
        }
        await fetch(`${API_BASE_URL}/dat-san/vao-san/${numEditCheck}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trang_thai: 'DANG_DA' }),
        });
      } catch (err) {
        console.warn('Lỗi gọi API vao-san:', err);
      }
    } else if (selectedPitches.length > 0) {
      // Đơn mới tạo trực tiếp từ POS -> Lưu vào CSDL SQL Server với trạng thái DANG_DA
      try {
        const pitchToUse = selectedPitches[0];
        const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim() || 'Khách vào sân',
            so_dien_thoai: customerPhone.trim() || '',
            ma_san: pitchToUse.pitch.id,
            ngay_da: formattedDateISO,
            gio_bat_dau: pitchToUse.startTime.length === 5 ? `${pitchToUse.startTime}:00` : pitchToUse.startTime,
            gio_ket_thuc: pitchToUse.endTime.length === 5 ? `${pitchToUse.endTime}:00` : pitchToUse.endTime,
            tien_san: pitchToUse.price,
            tong_tien: grandTotal,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách vào sân trực tiếp POS',
            trang_thai: 'DANG_DA',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: isOrderFullyPaid ? 'TRA_HET' : 'DAT_COC',
            so_tien: isOrderFullyPaid ? grandTotal : 0,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        const createdId = data.data?.id;
        if (createdId && Number.isInteger(Number(createdId))) {
          try {
            await fetch(`${API_BASE_URL}/dat-san/vao-san/${createdId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ trang_thai: 'DANG_DA' }),
            });
          } catch (vErr) {
            console.warn('Lỗi gọi API vao-san đơn mới:', vErr);
          }
        }
      } catch (saveErr) {
        console.error('Lỗi lưu đơn vào sân mới:', saveErr);
      }
    }

    // 3. Tải lại dữ liệu mới nhất từ CSDL SQL Server
    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
      socketRef.current.emit('booking_updated', {
        ten_khach_hang: customerName || 'Khách vào sân',
        ngay_da: formattedDateISO,
      });
    }

    showToast(`⚽ Khách hàng ${customerName || 'Khách'} đã vào sân thi đấu thành công! Đơn đã chuyển vào Sân đang đá.`, 'success', 'Vào Sân Thành Công');
    handleClearOrder();
    setActiveTab('pitch');
  };

  // Cho khách vào sân trực tiếp từ danh sách đơn đặt hôm nay
  const handleVaoSan = async (maDon: string | number, databaseId?: string | number) => {
    if (!maDon) return;
    const targetId = String(maDon);
    const gioVaoSan = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const markAsPlaying = (order: any) => {
      const currentId = String(order.ma_don_dat || order.id);
      return currentId === targetId
        ? {
          ...order,
          trang_thai: 'dang_da',
          da_vao_san: true,
          trang_thai_vao_san: 'DANG_DA',
          gio_vao_san: gioVaoSan,
        }
        : order;
    };

    // 1. Immutable update state ngay lập tức
    setRawBookings((prev) => prev.map(markAsPlaying));
    setHistoryBookings((prev) => prev.map(markAsPlaying));

    // 2. Đồng bộ xuống Backend API SQL Server
    const apiId = String(databaseId ?? maDon);
    const numApiId = Number(apiId);
    if (!apiId.startsWith('temp_') && Number.isInteger(numApiId) && numApiId > 0 && numApiId <= 2147483647) {
      try {
        await fetch(`${API_BASE_URL}/dat-san/vao-san/${numApiId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trang_thai: 'DANG_DA' }),
        });
      } catch (err) {
        console.warn('Lỗi gọi API vao-san:', err);
      }
    }

    // 3. Tải lại dữ liệu để đồng bộ 100% CSDL
    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('booking_updated', { ma_don_dat: maDon, ngay_da: formattedDateISO });
    }

    showToast(`⚽ Đơn #${maDon} đã vào sân thi đấu thành công!`, 'success', 'Vào Sân Thành Công');
    setActiveTab('pitch');
  };

  // Mở modal xác nhận trước khi cho khách vào sân đang đá
  const handleOpenVaoSanModal = (booking: any) => {
    setBookingToVaoSan(booking);
    setIsConfirmVaoSanModalOpen(true);
  };

  // Thực hiện cho khách vào sân sau khi xác nhận trong Modal
  const handleConfirmVaoSan = async () => {
    if (!bookingToVaoSan) return;
    setIsProcessingVaoSan(true);
    try {
      const bId = bookingToVaoSan.ma_don_dat || bookingToVaoSan.id;
      await handleVaoSan(bId, bookingToVaoSan.id || bookingToVaoSan.ma_don_dat);
      setIsConfirmVaoSanModalOpen(false);
      setBookingToVaoSan(null);
    } catch (err) {
      console.error('Lỗi xác nhận vào sân:', err);
    } finally {
      setIsProcessingVaoSan(false);
    }
  };

  // Mở Modal Drawer Xác Nhận & Chi Tiết Thanh Toán cho đơn đang đá
  const handleOpenPaymentModal = (item: any) => {
    const b = item.booking || item;
    const inv: DonDatSanPOS = {
      id: b.id || item.ma_don_dat || b.ma_don_dat,
      ma_don_dat: String(b.ma_don_dat || item.ma_don_dat || b.id),
      ten_khach_hang: b.ten_khach_hang || item.ten_khach_hang || 'Khách đang đá',
      so_dien_thoai: b.so_dien_thoai || item.so_dien_thoai || '',
      ten_san: item.san?.ten_san || b.ten_san || 'Sân bóng',
      ma_san: item.san?.id || b.ma_san,
      gio_bat_dau: (b.gio_bat_dau || item.gio_bat_dau || '17:00').substring(0, 5),
      gio_ket_thuc: (b.gio_ket_thuc || item.gio_ket_thuc || '18:30').substring(0, 5),
      ngay_da: b.ngay_da || formattedDateISO,
      tien_san: Number(b.tien_san || item.tong_tien || 0),
      dich_vu: b.dich_vu || b.chi_tiet_dich_vu || [],
      tong_tien: Number(b.tong_tien || item.tong_tien || b.tien_san || 0),
      so_tien_da_tra: Number(b.so_tien_da_tra || 0),
      trang_thai: b.trang_thai || 'DANG_DA',
      ngay_tao: b.ngay_tao || new Date().toISOString(),
    };
    setSelectedInvoiceDetail(inv);
  };

  const handleDirectCheckIn = async (b: any, status: 'DANG_DA' = 'DANG_DA') => {
    const bookingId = b.ma_don_dat || b.id;
    await handleVaoSan(bookingId);
  };

  // -------------------------------------------------------------
  // POS ACTIONS: LƯU & THANH TOÁN GỘP NHIỀU SÂN (CSDL SQL SERVER - sp_ThemDonDatVaThanhToan)
  // -------------------------------------------------------------
  const handleSaveOrder = async () => {
    if (selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn ít nhất 1 sân hoặc dịch vụ trước khi lưu.', 'warning', 'Giỏ Hàng Trống');
      return;
    }

    const serviceItems: ServiceItemOrder[] = selectedServices.map((item, idx) => ({
      id: item.id || idx + 1,
      ten_dich_vu: item.ten_dich_vu,
      so_luong: item.so_luong,
      don_gia: item.don_gia,
      thanh_tien: item.don_gia * item.so_luong,
    }));

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    // TRƯỜNG HỢP 1: BÁN LẺ DỊCH VỤ / NƯỚC UỐNG (KHÔNG ĐẶT SÂN) - LƯU CHỜ THANH TOÁN
    if (selectedPitches.length === 0 && selectedServices.length > 0 && !editingInvoiceId) {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/ban-le-dich-vu`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ten_khach_hang: customerName.trim() || 'Khách lẻ quầy',
            so_dien_thoai: customerPhone.trim() || null,
            phuong_thuc: paymentMethod,
            ghi_chu: 'Bán lẻ dịch vụ / nước uống (Chờ thanh toán sau)',
            da_thanh_toan: false,
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (data.success) {
          showToast(`💾 Đã lưu đơn bán lẻ #${data.data?.id || ''} thành công! Khách sẽ thanh toán sau.`, 'success', 'Lưu Đơn Bán Lẻ');
        } else {
          showToast(data.message || 'Lỗi lưu đơn bán lẻ', 'error');
        }
      } catch (e: any) {
        console.error('Lỗi lưu đơn bán lẻ:', e);
      }
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      return;
    }

    try {
      if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_')) {
        // CẬP NHẬT HÓA ĐƠN ĐANG SỬA TRÊN CSDL SQL SERVER (sp_SuaDonDatVaThanhToan)
        const firstP = selectedPitches[0];
        const isAlreadyPlaying = Boolean(
          loadedBookingState?.da_vao_san === true ||
          loadedBookingState?.trang_thai === 'Đang đá' ||
          loadedBookingState?.trang_thai === 'DANG_DA'
        );
        const preservedPaid = Number(loadedBookingState?.so_tien_da_tra || (isOrderFullyPaid ? totalPitchPrice : 0));

        // NẾU ĐƠN ĐÃ VÀO SÂN THI ĐẤU RỒI: Duy trì DANG_DA hoặc DA_THANH_TOAN
        // NẾU ĐƠN CHƯA VÀO SÂN (Ở danh sách Chờ vào sân): TUYỆT ĐỐI KHÔNG gán DANG_DA, chỉ cập nhật trạng thái thanh toán
        let targetStatus = 'CHO_THANH_TOAN';
        if (isAlreadyPlaying) {
          targetStatus = (isOrderFullyPaid && !hasAddedExtraServices) ? 'DA_THANH_TOAN' : 'DANG_DA';
        } else {
          if (preservedPaid >= grandTotal && grandTotal > 0) {
            targetStatus = 'DA_THANH_TOAN';
          } else if (preservedPaid > 0) {
            targetStatus = 'DA_COC';
          } else {
            targetStatus = 'CHO_THANH_TOAN';
          }
        }

        const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan/${editingInvoiceId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: firstP?.pitch?.id || null,
            ngay_da: formattedDateISO,
            gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
            gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
            tien_san: totalPitchPrice,
            tong_tien: grandTotal,
            ma_voucher: appliedVoucher?.ma_code || null,
            tien_giam_gia: discountAmount || 0,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : (isAlreadyPlaying ? 'Khách sân đang đá' : 'Khách đặt sân'),
            trang_thai: targetStatus,
            phuong_thuc: paymentMethod,
            loai_thanh_toan: preservedPaid >= grandTotal ? 'TRA_HET' : (preservedPaid > 0 ? 'DAT_COC' : null),
            so_tien: preservedPaid,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (!data.success) {
          console.warn('Lỗi khi cập nhật CSDL SQL Server:', data.message);
        }

        // CHỈ gọi API vao-san nếu đơn này THỰC SỰ ĐÃ VÀO SÂN từ trước đó
        if (isAlreadyPlaying) {
          try {
            await fetch(`${API_BASE_URL}/dat-san/vao-san/${editingInvoiceId}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ trang_thai: targetStatus }),
            });
          } catch (e: any) {
            console.warn('Lỗi vao-san:', e.message);
          }
        }

        // Cập nhật state đồng bộ
        updateSyncOrderStatus(editingInvoiceId, (preservedPaid >= grandTotal && grandTotal > 0) ? 'Đã thanh toán' : (preservedPaid > 0 ? 'Đã cọc' : 'Chờ thanh toán'), {
          ten_khach_hang: customerName.trim() || 'Khách vãng lai',
          so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
          ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : 'Quầy nước / Dịch vụ',
          gio_bat_dau: firstP?.startTime || '17:00',
          gio_ket_thuc: firstP?.endTime || '18:30',
          ngay_da: formattedDateISO,
          tien_san: totalPitchPrice,
          dich_vu: serviceItems,
          tong_tien: grandTotal,
          so_tien_da_tra: preservedPaid,
          da_thanh_toan: preservedPaid >= grandTotal,
          trang_thai_vao_san: isAlreadyPlaying ? 'DANG_DA' : undefined,
          da_vao_san: isAlreadyPlaying,
        });

        const updateLocal = (orders: any[]) => orders.map((o) => {
          if (String(o.id || o.ma_don_dat) === String(editingInvoiceId)) {
            return {
              ...o,
              tien_san: totalPitchPrice,
              tong_tien: grandTotal,
              so_tien_da_tra: preservedPaid,
              chi_tiet_dich_vu: serviceItems,
              dich_vu_da_dung: serviceItems,
              dich_vu: serviceItems,
              trang_thai: targetStatus,
              da_vao_san: isAlreadyPlaying,
              da_thanh_toan: preservedPaid >= grandTotal,
            };
          }
          return o;
        });
        setRawBookings(updateLocal);
        setHistoryBookings(updateLocal);

        if (loadedBookingState) {
          setLoadedBookingState((prev) => prev ? {
            ...prev,
            so_tien_da_tra: preservedPaid,
            tong_tien: grandTotal,
            da_vao_san: isAlreadyPlaying,
            initialServices: JSON.parse(JSON.stringify(selectedServices)),
          } : null);
        }

        await fetchLichSan(formattedDateISO, sanBongList);
        await fetchHistory();
        if (socketRef.current?.connected) {
          socketRef.current.emit('unlock_all');
          socketRef.current.emit('booking_updated', { ngay_da: formattedDateISO });
        }

        if (isAlreadyPlaying) {
          showToast('💾 Đã lưu thay đổi cho sân đang đá!', 'success', 'Lưu Thành Công');
        } else {
          showToast('💾 Đã lưu thông tin dịch vụ thành công! Ca đặt vẫn ở danh sách Chờ vào sân.', 'success', 'Lưu Dịch Vụ Thành Công');
        }
      } else {
        // TẠO CÁC ĐƠN ĐẶT SÂN MỚI TRÊN CSDL SQL SERVER (sp_ThemDonDatVaThanhToan)
        const pitchesToSave = selectedPitches.length > 0
          ? selectedPitches
          : [{
            pitch: sanBongList[0],
            startTime: '17:00',
            endTime: '18:30',
            durationMin: 90,
            price: 0,
          }];

        let lastCreatedId: any = null;
        for (let i = 0; i < pitchesToSave.length; i++) {
          const p = pitchesToSave[i];
          const isFirst = i === 0;
          const pitchDichVu = isFirst ? dichVuListPayload : [];
          const pitchDiscount = isFirst ? (discountAmount || 0) : 0;
          const pitchGrandTotal = Math.max(0, p.price + (isFirst ? totalServicePrice : 0) - pitchDiscount);

          try {
            const res = await fetch(`${API_BASE_URL}/dat-san/don-dat-thanh-toan`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ma_nguoi_dung: currentUser?.id || 1,
                ten_khach_hang: customerName.trim(),
                so_dien_thoai: customerPhone.trim(),
                ma_san: p.pitch.id,
                ngay_da: formattedDateISO,
                gio_bat_dau: p.startTime.length === 5 ? `${p.startTime}:00` : p.startTime,
                gio_ket_thuc: p.endTime.length === 5 ? `${p.endTime}:00` : p.endTime,
                tien_san: p.price,
                tong_tien: pitchGrandTotal,
                ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách đặt sân POS',
                trang_thai: 'DA_DAT',
                phuong_thuc: paymentMethod,
                loai_thanh_toan: null,
                so_tien: 0,
                trang_thai_gd: 'THANH_CONG',
                dich_vu_list: pitchDichVu,
                ma_voucher: isFirst ? (appliedVoucher?.ma_code || null) : null,
                tien_giam_gia: pitchDiscount,
              }),
            });
            const resData = await res.json();
            if (resData.success && resData.data?.id) {
              lastCreatedId = resData.data.id;
            }
          } catch (itemErr: any) {
            console.error('Lỗi khi gọi API đặt sân:', itemErr);
          }
        }

        const generatedId = lastCreatedId || Date.now();
        const newBookingRecord = {
          id: generatedId,
          ma_don_dat: generatedId,
          ma_san: pitchesToSave[0]?.pitch?.id,
          ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : (pitchesToSave[0]?.pitch?.ten_san || 'Sân bóng'),
          ten_loai: pitchesToSave[0]?.pitch?.ten_loai || 'Sân bóng',
          ten_khach_hang: customerName.trim() || 'Khách vãng lai',
          so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
          gio_bat_dau: selectedPitches[0]?.startTime || pitchesToSave[0]?.startTime || '17:00',
          gio_ket_thuc: selectedPitches[0]?.endTime || pitchesToSave[0]?.endTime || '18:30',
          ngay_da: formattedDateISO,
          tien_san: totalPitchPrice,
          dich_vu: serviceItems,
          chi_tiet_dich_vu: serviceItems,
          tong_tien: grandTotal,
          so_tien_da_tra: 0,
          trang_thai: 'DA_DAT',
          trang_thai_vao_san: 'CHO_VAO_SAN',
          da_vao_san: false,
          nguon_dat: 'pos',
          ngay_tao: new Date().toISOString(),
        };

        // Cập nhật ngay vào state để danh sách hiển thị lập tức
        setRawBookings((prev) => [newBookingRecord, ...prev.filter((x) => String(x.id || x.ma_don_dat) !== String(generatedId))]);
        setHistoryBookings((prev) => [newBookingRecord, ...prev.filter((x) => String(x.id || x.ma_don_dat) !== String(generatedId))]);

        addSyncOrder(newBookingRecord as any);
        showToast(`💾 Đã lưu đơn đặt sân #${generatedId} vào danh sách đã đặt!`, 'success', 'Lưu Đơn Thành Công');
      }
    } catch (apiErr) {
      console.error('Lỗi kết nối API đặt sân:', apiErr);
    }

    await fetchLichSan(formattedDateISO, sanBongList);
    await fetchHistory();
    handleClearOrder();
  };

  const handleNumpadPress = (val: string) => {
    if (val === 'C') {
      setCashReceivedInput('');
    } else if (val === 'BACK') {
      setCashReceivedInput((prev) => (prev ? prev.slice(0, -1) : ''));
    } else if (val === 'EXACT') {
      setCashReceivedInput(String(cashAmountDue));
    } else if (val === '+10K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 10000));
    } else if (val === '+20K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 20000));
    } else if (val === '+50K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 50000));
    } else if (val === '+100K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 100000));
    } else if (val === '+200K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 200000));
    } else if (val === '+500K') {
      const cur = Number(cashReceivedInput || 0);
      setCashReceivedInput(String(cur + 500000));
    } else if (val === '00' || val === '000') {
      if (!cashReceivedInput || cashReceivedInput === '0') return;
      setCashReceivedInput((prev) => prev + val);
    } else {
      // Digit 0-9
      if (cashReceivedInput === '0' || !cashReceivedInput) {
        setCashReceivedInput(val);
      } else {
        setCashReceivedInput((prev) => prev + val);
      }
    }
  };

  const handleConfirmCashPayment = async () => {
    const received = Number(cashReceivedInput || 0);
    if (received < cashAmountDue) {
      showToast(`Tiền đã nhận (${received.toLocaleString('vi-VN')}đ) chưa đủ so với tiền cần trả (${cashAmountDue.toLocaleString('vi-VN')}đ)!`, 'error', 'Chưa Đủ Tiền');
      return;
    }

    const change = received - cashAmountDue;
    setIsCashCalculatorModalOpen(false);

    const paymentResult = await handlePayOrder(pendingCashPaymentInvoice, true, true);
    if (paymentResult === false) return;

    if (change > 0) {
      showToast(`💵 Tiền khách đưa: ${received.toLocaleString('vi-VN')}đ • Thối lại khách: ${change.toLocaleString('vi-VN')}đ`, 'info', 'Tiền Thừa Trả Khách');
    }
  };

  const handleCopyText = (text: string, label: string) => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      showToast(`Đã sao chép ${label} vào clipboard!`, 'info', 'Đã Sao Chép');
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

  const getPOSAuthHeaders = () => {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const getPOSRequestErrorMessage = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

  const resolvePOSFacilityId = (invoice?: Partial<DonDatSanPOS>): number | null => {
    const invoiceFacilityId = Number(invoice?.ma_co_so);
    if (Number.isInteger(invoiceFacilityId) && invoiceFacilityId > 0) return invoiceFacilityId;
    const pitchId = Number(invoice?.ma_san || selectedPitches[0]?.pitch?.id);
    const pitch = Number.isFinite(pitchId) && pitchId > 0
      ? sanBongList.find((item) => Number(item.id) === pitchId)
      : null;
    const pitchFacilityId = Number(pitch?.ma_co_so);
    if (Number.isInteger(pitchFacilityId) && pitchFacilityId > 0) return pitchFacilityId;

    if (selectedCoSoId !== 'ALL') {
      const selected = coSoList.find((item) => Number(item.id) === Number(selectedCoSoId));
      const selectedId = Number(selected?.id);
      if (Number.isInteger(selectedId) && selectedId > 0) return selectedId;
    }
    return null;
  };

  const loadPOSBankInfo = async (coSoId: number) => {
    const response = await fetch(`${API_BASE_URL}/thanh-toan/cau-hinh-co-so/${coSoId}`, {
      headers: getPOSAuthHeaders(),
    });
    const result = await response.json();
    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.message || 'Không thể tải thông tin nhận tiền của cơ sở.');
    }

    const bank = result.data;
    if (!bank.ma_bin_ngan_hang || !bank.so_tai_khoan || !bank.ten_chu_tai_khoan) {
      throw new Error('Cơ sở chưa cập nhật đủ ngân hàng, số tài khoản và tên chủ tài khoản trong Dashboard Chủ sân.');
    }
    return {
      ma_co_so: coSoId,
      ten_co_so: String(bank.ten_co_so || ''),
      ten_ngan_hang: String(bank.ten_ngan_hang || bank.ma_bin_ngan_hang),
      ma_bin_ngan_hang: String(bank.ma_bin_ngan_hang),
      so_tai_khoan: String(bank.so_tai_khoan),
      ten_chu_tai_khoan: String(bank.ten_chu_tai_khoan),
    };
  };

  const generatePOSQRCode = async (
    bankInfo: Awaited<ReturnType<typeof loadPOSBankInfo>>,
    amount: number,
    memo: string
  ): Promise<string> => {
    const result = await new VietQR().genQRCodeBase64({
      bank: bankInfo.ma_bin_ngan_hang,
      accountNumber: bankInfo.so_tai_khoan,
      accountName: bankInfo.ten_chu_tai_khoan,
      amount: String(Math.round(amount)),
      memo,
      media: 'png',
    });
    const imageData = result.data.data?.qrDataURL;
    if (result.data.code !== '00' || !imageData) {
      throw new Error(result.data.desc || 'Không thể tạo mã QR chuyển khoản.');
    }
    return imageData;
  };

  const handleDownloadQRCode = async (qrUrl: string, fileName: string = 'Sport247_VietQR_POS.png') => {
    if (!qrUrl) return;
    try {
      showToast('Đang tải ảnh mã QR VietQR...', 'info');
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      showToast('Tải mã QR thành công!', 'success');
    } catch (_e) {
      window.open(qrUrl, '_blank');
    }
  };

  const handleConfirmQRPayment = async () => {
    if (pendingQRPaymentAction) {
      const completed = await pendingQRPaymentAction();
      if (completed) {
        setPendingQRPaymentAction(null);
        setIsQRPaymentModalOpen(false);
      }
      return;
    }
    const paymentResult = await handlePayOrder(pendingQRPaymentInvoice, true, true);
    if (paymentResult !== false) setIsQRPaymentModalOpen(false);
  };

  const handlePayOrder = async (invoiceToPay?: DonDatSanPOS, skipQRCheck: boolean = false, skipCashCheck: boolean = false) => {
    if (!invoiceToPay && selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn sân hoặc dịch vụ trước khi thanh toán.', 'warning', 'Giỏ Hàng Trống');
      return false;
    }

    if (paymentMethod === 'TIEN_MAT' && !skipCashCheck) {
      const orderTotal = invoiceToPay
        ? Math.max(0, Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0) - Number(invoiceToPay.so_tien_da_tra || 0))
        : (amountDueToPay > 0 ? amountDueToPay : grandTotal);

      if (orderTotal <= 0) {
        showToast('Đơn đặt sân này đã thanh toán đủ 100%!', 'info', 'Đã Thanh Toán Đủ');
        return false;
      }
      setPendingCashPaymentInvoice(invoiceToPay);
      setCashAmountDue(orderTotal);
      setCashReceivedInput(String(orderTotal));
      setIsCashCalculatorModalOpen(true);
      return;
    }

    if (paymentMethod === 'CHUYEN_KHOAN' && !skipQRCheck) {
      const orderTotal = invoiceToPay
        ? Math.max(0, Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0) - Number(invoiceToPay.so_tien_da_tra || 0))
        : (amountDueToPay > 0 ? amountDueToPay : grandTotal);

      if (orderTotal <= 0) {
        showToast('Đơn đặt sân này đã thanh toán đủ 100%!', 'info', 'Đã Thanh Toán Đủ');
        return false;
      }

      const rawMaDon = invoiceToPay
        ? (invoiceToPay.ma_don_dat || `HD${invoiceToPay.id}`)
        : (editingInvoiceId ? `HD${editingInvoiceId}` : `POS${Date.now().toString().slice(-6)}`);
      
      const cleanMaDon = String(rawMaDon).replace(/[^a-zA-Z0-9]/g, '');
      const transferContent = `TT POS ${cleanMaDon}`;
      const coSoId = resolvePOSFacilityId(invoiceToPay);
      if (!coSoId) {
        showToast('Hãy chọn một cơ sở hoặc sân thuộc cơ sở cụ thể trước khi tạo mã chuyển khoản.', 'warning', 'Chưa Chọn Cơ Sở');
        return false;
      }

      const khach = customerName.trim() || invoiceToPay?.ten_khach_hang || 'Khách vãng lai';
      const sdt = customerPhone.trim() || invoiceToPay?.so_dien_thoai || '';
      const san = selectedPitches.length > 0
        ? selectedPitches.map((s) => s.pitch.ten_san).join(', ')
        : (invoiceToPay?.ten_san || 'Dịch vụ tại quầy');
      const timeStr = selectedPitches.length > 0
        ? selectedPitches.map((s) => `${s.startTime}-${s.endTime}`).join(', ')
        : (invoiceToPay ? `${invoiceToPay.gio_bat_dau || ''} - ${invoiceToPay.gio_ket_thuc || ''}` : '');

      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const qrImage = await generatePOSQRCode(bankInfo, orderTotal, transferContent);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentAction(null);
        setPendingQRPaymentInvoice(invoiceToPay);
        setQrAmountDue(orderTotal);
        setQrTransferContent(transferContent);
        setQrOrderDetails({
          customerName: khach,
          customerPhone: sdt,
          pitchName: san,
          timeSlot: timeStr,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
        return true;
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
        return false;
      }
    }

    const getPaymentSuccessMsg = (extraText = '') => {
      if (paymentMethod === 'CHUYEN_KHOAN') {
        return `✅ Khách đã chuyển khoản thành công!${extraText ? ` (${extraText})` : ''}`;
      }
      return `💵 Đã thanh toán tiền mặt thành công!${extraText ? ` (${extraText})` : ''}`;
    };

    if (invoiceToPay) {
      // Chuẩn bị tất cả các dạng ID có thể (số nguyên DB, chuỗi mã đơn IHD-...)
      const targetNumId = String(invoiceToPay.id || '');
      const targetMaDon = String(invoiceToPay.ma_don_dat || invoiceToPay.id || '');
      const orderTotal = Number(invoiceToPay.tong_tien || invoiceToPay.tien_san || 0);

      if (invoiceToPay.id && !String(invoiceToPay.id).startsWith('temp_')) {
        const coSoId = resolvePOSFacilityId(invoiceToPay);
        const amountDue = Math.max(0, orderTotal - Number(invoiceToPay.so_tien_da_tra || 0));
        if (!coSoId || amountDue <= 0) {
          showToast(!coSoId ? 'Không xác định được cơ sở nhận khoản thu.' : 'Đơn đặt sân này đã thanh toán đủ 100%.', 'error');
          return false;
        }
        try {
          const response = await fetch(`${API_BASE_URL}/thanh-toan/pos`, {
            method: 'POST',
            headers: getPOSAuthHeaders(),
            body: JSON.stringify({
              ma_don_dat: Number(invoiceToPay.id),
              ma_co_so: coSoId,
              phuong_thuc: paymentMethod,
              so_tien: amountDue,
            }),
          });
          const result = await response.json();
          if (!response.ok || !result.success) {
            showToast(result.message || 'Không thể ghi nhận khoản thu POS.', 'error', 'Thanh Toán Thất Bại');
            return false;
          }
        } catch (error: unknown) {
          showToast(getPOSRequestErrorMessage(error, 'Không thể kết nối để ghi nhận khoản thu POS.'), 'error', 'Thanh Toán Thất Bại');
          return false;
        }
      }

      // Hàm kiểm tra ID khớp theo cả 2 dạng (số nguyên DB và mã đơn hiển thị)
      const isMatchingId = (order: any): boolean => {
        const maDon = String(order.ma_don_dat || '');
        const numId = String(order.id || '');
        return (
          maDon === targetMaDon || maDon === targetNumId ||
          numId === targetNumId || numId === targetMaDon
        );
      };

      // Cập nhật functional update cho rawBookings & historyBookings
      setRawBookings((prevOrders) =>
        prevOrders.map((order) => {
          if (isMatchingId(order)) {
            return {
              ...order,
              trang_thai: 'da_thanh_toan',
              trang_thai_vao_san: 'DA_THANH_TOAN',
              so_tien_da_tra: orderTotal,
              da_thanh_toan: true,
            };
          }
          return order;
        })
      );

      setHistoryBookings((prevOrders) =>
        prevOrders.map((order) => {
          if (isMatchingId(order)) {
            return {
              ...order,
              trang_thai: 'da_thanh_toan',
              trang_thai_vao_san: 'DA_THANH_TOAN',
              so_tien_da_tra: orderTotal,
              da_thanh_toan: true,
            };
          }
          return order;
        })
      );

      updateSyncOrderStatus(targetMaDon, 'Đã thanh toán', {
        trang_thai: 'da_thanh_toan',
        trang_thai_vao_san: 'DA_THANH_TOAN',
        so_tien_da_tra: orderTotal,
        da_thanh_toan: true,
      });

      setSelectedInvoiceDetail(null);

      playNotificationChime();
      showToast(getPaymentSuccessMsg(`Đơn #${invoiceToPay.id}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');

      // Ghi trạng thái thanh toán vào localStorage NGAY LẬP TỨC trước fetchLichSan
      // (tránh race condition: fetchLichSan đọc localStorage cũ rồi ghi đè state vừa update)
      try {
        const storedOrders = JSON.parse(localStorage.getItem('POS_ORDERS_DATA') || '[]');
        const updatedStored = (Array.isArray(storedOrders) ? storedOrders : []).map((o: any) => {
          if (isMatchingId(o)) {
            return { ...o, trang_thai: 'da_thanh_toan', trang_thai_vao_san: 'DA_THANH_TOAN', da_thanh_toan: true, so_tien_da_tra: orderTotal };
          }
          return o;
        });
        localStorage.setItem('POS_ORDERS_DATA', JSON.stringify(updatedStored));
      } catch (_e) { /* bở qua nếu localStorage không hỗ trợ */ }

      // Refresh bảng sân đang đá (ẩn nút Thanh Toán) & đưa hóa đơn vào Lịch Sử
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      return true;
    }

    if (selectedPitches.length === 0 && selectedServices.length === 0) {
      showToast('Giỏ hàng đang trống! Vui lòng chọn sân hoặc dịch vụ trước khi thanh toán.', 'warning', 'Giỏ Hàng Trống');
      return false;
    }

    const serviceItems: ServiceItemOrder[] = selectedServices.map((item, idx) => ({
      id: item.id || idx + 1,
      ten_dich_vu: item.ten_dich_vu,
      so_luong: item.so_luong,
      don_gia: item.don_gia,
      thanh_tien: item.don_gia * item.so_luong,
    }));

    const dichVuListPayload = selectedServices.map((s) => ({
      ma_dich_vu: s.id,
      so_luong: s.so_luong,
    }));

    // TRƯỜNG HỢP 1: BÁN LẺ DỊCH VỤ / NƯỚC UỐNG TẠI QUẦY (KHÔNG ĐẶT SÂN) - THANH TOÁN NGAY
    if (selectedPitches.length === 0 && selectedServices.length > 0 && !editingInvoiceId) {
      try {
        const coSoId = resolvePOSFacilityId();
        if (!coSoId) {
          showToast('Hãy chọn cơ sở bán hàng trước khi thanh toán dịch vụ.', 'warning');
          return false;
        }
        const res = await fetch(`${API_BASE_URL}/dat-san/pos/ban-le-dich-vu`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            ten_khach_hang: customerName.trim() || 'Khách lẻ quầy',
            so_dien_thoai: customerPhone.trim() || null,
            phuong_thuc: paymentMethod,
            ghi_chu: 'Bán lẻ dịch vụ / nước uống tại quầy (Đã thanh toán)',
            da_thanh_toan: true,
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          playNotificationChime();
          showToast(getPaymentSuccessMsg(`Đơn bán lẻ #${data.data?.id || ''}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Bán Lẻ');
        } else {
          showToast(data.message || 'Lỗi thanh toán bán lẻ', 'error');
          return false;
        }
      } catch (err: unknown) {
        console.error('Lỗi thanh toán bán lẻ:', err);
        showToast(getPOSRequestErrorMessage(err, 'Không thể ghi nhận thanh toán bán lẻ.'), 'error');
        return false;
      }
      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      return true;
    }

    // TRƯỜNG HỢP 2: CẬP NHẬT & THANH TOÁN CHO ĐƠN HIỆN CÓ / SÂN ĐANG ĐÁ (editingInvoiceId)
    if (editingInvoiceId && !String(editingInvoiceId).startsWith('temp_')) {
      try {
        const firstP = selectedPitches[0];
        const coSoId = resolvePOSFacilityId(invoiceToPay);
        const alreadyPaid = Number(loadedBookingState?.so_tien_da_tra || 0);
        if (!coSoId || !firstP?.pitch?.id) {
          showToast('Không xác định được sân và cơ sở để ghi nhận khoản thu.', 'error');
          return false;
        }
        const amountDue = Math.max(0, grandTotal - alreadyPaid);
        const res = await fetch(`${API_BASE_URL}/dat-san/pos/don-dat-thanh-toan/${editingInvoiceId}`, {
          method: 'PUT',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            kenh_thu: 'TAI_SAN',
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: firstP?.pitch.id || null,
            ngay_da: formattedDateISO,
            gio_bat_dau: (firstP?.startTime || '17:00').length === 5 ? `${firstP?.startTime}:00` : firstP?.startTime,
            gio_ket_thuc: (firstP?.endTime || '18:30').length === 5 ? `${firstP?.endTime}:00` : firstP?.endTime,
            tien_san: totalPitchPrice,
            tong_tien: grandTotal,
            ma_voucher: appliedVoucher?.ma_code || null,
            tien_giam_gia: discountAmount || 0,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách sân đang đá',
            trang_thai: 'DA_THANH_TOAN',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: 'TRA_HET',
            so_tien: amountDue,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: dichVuListPayload,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          playNotificationChime();
          showToast(getPaymentSuccessMsg(`Đơn #${editingInvoiceId}`), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');
        } else {
          showToast(data.message || 'Lỗi thanh toán đơn', 'error');
          return false;
        }
      } catch (err: unknown) {
        console.error('Lỗi khi thanh toán đơn đang sửa:', err);
        showToast(getPOSRequestErrorMessage(err, 'Không thể ghi nhận thanh toán đơn.'), 'error');
        return false;
      }

      updateSyncOrderStatus(editingInvoiceId, 'Đã thanh toán', {
        ten_khach_hang: customerName.trim() || 'Khách vãng lai',
        so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
        dich_vu: serviceItems,
        tong_tien: grandTotal,
        trang_thai: 'Đã thanh toán',
      });

      fetchLichSan(formattedDateISO, sanBongList);
      fetchHistory();
      handleClearOrder();
      setActiveTab('pitch');
      return true;
    }

    // TRƯỜNG HỢP 3: TẠO ĐƠN ĐẶT SÂN MỚI VÀ THANH TOÁN (Từ Tab Home)
    try {
      const pitchesToPay = selectedPitches.length > 0
        ? selectedPitches
        : [{
          pitch: sanBongList[0],
          startTime: '17:00',
          endTime: '18:30',
          durationMin: 90,
          price: 0,
        }];

      for (let i = 0; i < pitchesToPay.length; i++) {
        const p = pitchesToPay[i];
        const isFirst = i === 0;
        const pitchDichVu = isFirst ? dichVuListPayload : [];
        const pitchDiscount = isFirst ? (discountAmount || 0) : 0;
        const pitchGrandTotal = Math.max(0, p.price + (isFirst ? totalServicePrice : 0) - pitchDiscount);
        const pitchAmountToCharge = (isOrderFullyPaid && isFirst) ? totalServicePrice : pitchGrandTotal;

        const coSoId = resolvePOSFacilityId({ ma_san: p.pitch.id });
        if (!coSoId) {
          throw new Error('Không xác định được cơ sở của sân đang thanh toán.');
        }
        const response = await fetch(`${API_BASE_URL}/dat-san/pos/don-dat-thanh-toan`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_co_so: coSoId,
            ma_nguoi_dung: currentUser?.id || 1,
            ten_khach_hang: customerName.trim(),
            so_dien_thoai: customerPhone.trim(),
            ma_san: p.pitch.id,
            ngay_da: formattedDateISO,
            gio_bat_dau: p.startTime.length === 5 ? `${p.startTime}:00` : p.startTime,
            gio_ket_thuc: p.endTime.length === 5 ? `${p.endTime}:00` : p.endTime,
            tien_san: p.price,
            tong_tien: pitchGrandTotal,
            ghi_chu: customerName ? `Khách: ${customerName} - ${customerPhone}` : 'Khách thanh toán trực tiếp POS',
            trang_thai: 'DA_THANH_TOAN',
            phuong_thuc: paymentMethod,
            loai_thanh_toan: 'TRA_HET',
            so_tien: pitchAmountToCharge,
            trang_thai_gd: 'THANH_CONG',
            dich_vu_list: pitchDichVu,
            ma_voucher: isFirst ? (appliedVoucher?.ma_code || null) : null,
            tien_giam_gia: pitchDiscount,
          }),
        });
        const responseData = await response.json();
        if (!response.ok || !responseData.success) {
          throw new Error(responseData.message || 'Không thể ghi nhận đơn POS.');
        }
      }
    } catch (apiErr) {
      console.error('Lỗi khi thanh toán đơn qua API:', apiErr);
      showToast((apiErr as Error).message || 'Không thể ghi nhận thanh toán POS.', 'error');
      return false;
    }

    const firstPayPitch = selectedPitches[0];
    const payStart = firstPayPitch ? firstPayPitch.startTime : '17:00';
    const payEnd = firstPayPitch ? firstPayPitch.endTime : '18:30';

    const newId = Date.now();
    const paidOrder: DonDatSanPOS = {
      id: newId,
      ma_don_dat: `HD-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      ten_khach_hang: customerName.trim() || 'Khách vãng lai',
      so_dien_thoai: customerPhone.trim() || 'Chưa có SĐT',
      ten_san: selectedPitches.length > 0 ? selectedPitches.map((s) => s.pitch.ten_san).join(', ') : 'Quầy nước / Dịch vụ',
      gio_bat_dau: payStart,
      gio_ket_thuc: payEnd,
      ngay_da: formattedDateISO,
      tien_san: totalPitchPrice,
      dich_vu: serviceItems,
      tong_tien: grandTotal,
      trang_thai: 'dang_da',
      trang_thai_vao_san: 'DANG_DA',
      da_vao_san: true,
      nguon_dat: 'pos',
      ngay_tao: new Date().toISOString(),
    };
    addSyncOrder(paidOrder);
    playNotificationChime();
    showToast(getPaymentSuccessMsg(), 'success', paymentMethod === 'CHUYEN_KHOAN' ? 'Chuyển Khoản Thành Công' : 'Thanh Toán Thành Công');

    fetchLichSan(formattedDateISO, sanBongList);
    fetchHistory();
    if (socketRef.current?.connected) {
      socketRef.current.emit('unlock_all');
      socketRef.current.emit('booking_updated', {
        ten_khach_hang: customerName.trim() || 'Khách vãng lai',
        ngay_da: formattedDateISO
      });
    }
    handleClearOrder();
    return true;
  };

  const handleAddMoreService = (invoice: any) => {
    if (!invoice) return;

    // 1. Nạp lại sân từ hóa đơn vào selectedPitches (cột Order đa sân)
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp lại danh sách dịch vụ từ hóa đơn vào giỏ hàng
    const bookingId = invoice.ma_don_dat || invoice.id;
    const soTienDaTra = Number(invoice.so_tien_da_tra || 0);
    const tongTien = Number(invoice.tong_tien || pitchPrice);
    const rawStatus = (invoice.trang_thai || invoice.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien);
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];
    const rawServices = invoice.chi_tiet_dich_vu || invoice.dich_vu_da_dung || invoice.dich_vu || [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & lưu ID hóa đơn đang sửa
    setCustomerName(invoice.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      invoice.trang_thai_vao_san === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: invoice.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    // 4. Đóng chi tiết modal (nếu có) & chuyển sang Tab Dịch vụ với Cột Order tự động mở
    setSelectedInvoiceDetail(null);
    setActiveTab('services');
    showToast(`🛒 Đã mở giỏ hàng gọi dịch vụ cho ${invoice.ten_san || 'sân'}!`, 'info', 'Thêm Dịch Vụ');
  };

  const handleSelectBookingForPayment = (invoice: any) => {
    if (!invoice) return;

    // 1. Nạp lại sân từ hóa đơn vào selectedPitches (cột Order đa sân)
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp lại danh sách dịch vụ từ hóa đơn vào giỏ hàng
    const bookingId = invoice.ma_don_dat || invoice.id;
    const soTienDaTra = Number(invoice.so_tien_da_tra || 0);
    const tongTien = Number(invoice.tong_tien || pitchPrice);
    const rawStatus = (invoice.trang_thai || invoice.trang_thai_thanh_toan || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien);
    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];
    const rawServices = invoice.chi_tiet_dich_vu || invoice.dich_vu_da_dung || invoice.dich_vu || [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & lưu ID hóa đơn đang sửa
    setCustomerName(invoice.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      invoice.trang_thai_vao_san === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: invoice.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    // 4. Chuyển sang Tab Home (Lịch đặt & POS) để thấy rõ Cột Thông tin Order
    setSelectedInvoiceDetail(null);
    setActiveTab('home');
    showToast(`💳 Đã chuyển đơn #${bookingId} sang Order để thanh toán!`, 'info', 'Thanh Toán Đơn');
  };

  // --- CÁC HÀM XỬ LÝ GIA HẠN THỜI GIAN SÂN ĐANG ĐÁ & CHUYỂN SÂN ĐÁ TIẾP ---
  const checkPitchExtension = async (bookingId: number | string, minutes: number) => {
    setIsCheckingExtend(true);
    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/kiem-tra-gia-han`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_don_dat: Number(bookingId),
          so_phut_them: minutes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setExtendCheckResult(data.data);
      } else {
        setExtendCheckResult(null);
        showToast(data.message || 'Lỗi khi kiểm tra gia hạn sân!', 'error');
      }
    } catch (err: any) {
      console.error('Lỗi checkPitchExtension:', err);
      showToast('Lỗi kết nối máy chủ khi kiểm tra lịch sân!', 'error');
    } finally {
      setIsCheckingExtend(false);
    }
  };

  const handleOpenExtendModal = (booking: any) => {
    if (!booking) return;
    setExtendingBooking(booking);
    setExtendMinutes(30);
    setExtendCheckResult(null);
    setSelectedAlternativePitch(null);
    setExtendPayNow(false);
    setExtendPaymentMethod('TIEN_MAT');
    setIsExtendingModalOpen(true);
    checkPitchExtension(booking.ma_don_dat || booking.id, 30);
  };

  const handleChangeExtendMinutes = (minutes: number) => {
    setExtendMinutes(minutes);
    if (extendingBooking) {
      checkPitchExtension(extendingBooking.ma_don_dat || extendingBooking.id, minutes);
    }
  };

  const handleConfirmExtendSamePitch = async () => {
    if (!extendingBooking || !extendCheckResult) return;
    const maDonDat = Number(extendingBooking.ma_don_dat || extendingBooking.id);
    const coSoId = resolvePOSFacilityId({ ma_san: Number(extendingBooking.ma_san) });
    if (!coSoId) {
      showToast('Không xác định được cơ sở của đơn gia hạn.', 'error');
      return;
    }

    const submitExtension = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/xac-nhan-gia-han`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_don_dat: maDonDat,
            ma_co_so: coSoId,
            so_phut_them: extendMinutes,
            da_thanh_toan_luon: extendPayNow,
            phuong_thuc: extendPaymentMethod,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Không thể gia hạn sân này!', 'error');
          return false;
        }
        showToast(data.message || `⚽ Đã gia hạn thêm ${extendMinutes} phút cho sân thành công!`, 'success', 'Gia Hạn Thành Công');
        setIsExtendingModalOpen(false);
        fetchLichSan(formattedDateISO, sanBongList);
        fetchHistory();
        return true;
      } catch (err: unknown) {
        console.error('Lỗi handleConfirmExtendSamePitch:', err);
        showToast(getPOSRequestErrorMessage(err, 'Lỗi khi xác nhận gia hạn!'), 'error');
        return false;
      }
    };

    if (extendPayNow && extendPaymentMethod === 'CHUYEN_KHOAN' && Number(extendCheckResult.tien_san_them) > 0) {
      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const qrImage = await generatePOSQRCode(bankInfo, Number(extendCheckResult.tien_san_them), `TT GH${maDonDat}`);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentInvoice(undefined);
        setPendingQRPaymentAction(() => submitExtension);
        setQrAmountDue(Number(extendCheckResult.tien_san_them));
        setQrTransferContent(`TT GH${maDonDat}`);
        setQrOrderDetails({
          customerName: extendingBooking.ten_khach_hang || 'Khách tại sân',
          customerPhone: extendingBooking.so_dien_thoai || '',
          pitchName: extendingBooking.ten_san || '',
          timeSlot: `${extendingBooking.gio_bat_dau || ''} - ${extendCheckResult.gio_ket_thuc_moi || ''}`,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
      }
      return;
    }

    await submitExtension();
  };

  const handleConfirmSwitchPitch = async () => {
    if (!extendingBooking || !selectedAlternativePitch || !extendCheckResult) return;
    const maSanMoi = Number(selectedAlternativePitch.id || selectedAlternativePitch.ma_san);
    const coSoId = resolvePOSFacilityId({ ma_san: maSanMoi });
    const soTien = extendPayNow ? Number(selectedAlternativePitch.tien_san_du_kien || 0) : 0;
    if (!coSoId) {
      showToast('Không xác định được cơ sở của sân thay thế.', 'error');
      return;
    }

    const submitSwitch = async (): Promise<boolean> => {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/chuyen-san-da-tiep`, {
          method: 'POST',
          headers: getPOSAuthHeaders(),
          body: JSON.stringify({
            ma_don_cu: Number(extendingBooking.ma_don_dat || extendingBooking.id),
            ma_san_moi: maSanMoi,
            gio_bat_dau: extendCheckResult.gio_ket_thuc_cu,
            gio_ket_thuc: extendCheckResult.gio_ket_thuc_moi,
            phuong_thuc: extendPaymentMethod,
            so_tien: soTien,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          showToast(data.message || 'Không thể chuyển sân!', 'error');
          return false;
        }
        showToast(data.message || '⚽ Đã chuyển khách sang sân khác đá tiếp thành công!', 'success', 'Chuyển Sân Mới');
        setIsExtendingModalOpen(false);
        fetchLichSan(formattedDateISO, sanBongList);
        fetchHistory();
        return true;
      } catch (err: unknown) {
        console.error('Lỗi handleConfirmSwitchPitch:', err);
        showToast(getPOSRequestErrorMessage(err, 'Lỗi khi chuyển sân đá tiếp!'), 'error');
        return false;
      }
    };

    if (extendPayNow && extendPaymentMethod === 'CHUYEN_KHOAN' && soTien > 0) {
      try {
        const bankInfo = await loadPOSBankInfo(coSoId);
        const transferContent = `TT DS${maSanMoi}`;
        const qrImage = await generatePOSQRCode(bankInfo, soTien, transferContent);
        setQrBankInfo(bankInfo);
        setQrImageData(qrImage);
        setPendingQRPaymentInvoice(undefined);
        setPendingQRPaymentAction(() => submitSwitch);
        setQrAmountDue(soTien);
        setQrTransferContent(transferContent);
        setQrOrderDetails({
          customerName: extendingBooking.ten_khach_hang || 'Khách tại sân',
          customerPhone: extendingBooking.so_dien_thoai || '',
          pitchName: selectedAlternativePitch.ten_san || '',
          timeSlot: `${extendCheckResult.gio_ket_thuc_cu || ''} - ${extendCheckResult.gio_ket_thuc_moi || ''}`,
          date: formattedDateISO,
        });
        setIsQRPaymentModalOpen(true);
      } catch (error: unknown) {
        showToast(getPOSRequestErrorMessage(error, 'Không thể tạo mã chuyển khoản cho cơ sở này.'), 'error', 'Thiếu Thông Tin Ngân Hàng');
      }
      return;
    }

    await submitSwitch();
  };

  // Mở Modal Xác Nhận Kết Thúc Trận Đấu
  const handleOpenFinishMatchModal = (item: any) => {
    const bookingObj = item.booking || item;
    const bookingId = String(bookingObj.ma_don_dat || bookingObj.id || item.ma_don_dat || item.id || '');

    // Tìm booking mới nhất từ state để kiểm tra trạng thái thanh toán chính xác nhất
    const latestBooking = bookingId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bookingId && rId !== '';
      }) || bookingObj
      : bookingObj;

    const isPaid = isBookingPaid(latestBooking);

    if (!isPaid) {
      // Nếu chưa thanh toán -> Nạp thông tin sang cột Order bên mục Home để tiến hành thanh toán
      handleSelectBookingToOrder(latestBooking, 'home', '⚠️ Ca đặt này chưa thanh toán! Đã chuyển sang Thông tin Order để thanh toán.');
      return;
    }

    setMatchToFinish(item);
    setIsFinishMatchModalOpen(true);
  };

  // Xác nhận Kết Thúc Trận Đấu -> Gọi API giải phóng sân và mở lại các ô giờ trên lịch
  const handleConfirmFinishMatch = async () => {
    if (!matchToFinish) return;
    const bookingId = matchToFinish.ma_don_dat || matchToFinish.booking?.id || matchToFinish.booking?.ma_don_dat || matchToFinish.id;
    setIsFinishingMatch(true);

    // 1. Cập nhật state cục bộ ngay lập tức để giải phóng các ô giờ và dọn sân đang đá tức thì
    const markAsFinished = (order: any) => {
      const currentId = String(order.ma_don_dat || order.id);
      return currentId === String(bookingId)
        ? {
          ...order,
          trang_thai: 'HOAN_THANH',
          da_vao_san: false,
          trang_thai_vao_san: 'HOAN_THANH',
        }
        : order;
    };
    setRawBookings((prev) => prev.map(markAsFinished));
    setHistoryBookings((prev) => prev.map(markAsFinished));

    try {
      const res = await fetch(`${API_BASE_URL}/dat-san/ket-thuc-tran-dau`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ma_don_dat: bookingId }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('⚽ Đã kết thúc trận đấu và giải phóng các khung giờ trên sân thành công!', 'success', 'Kết Thúc Trận Đấu');
        setIsFinishMatchModalOpen(false);
        setMatchToFinish(null);
        if (socketRef.current?.connected) {
          socketRef.current.emit('unlock_all');
          socketRef.current.emit('booking_updated', { ma_don_dat: bookingId });
        }
        await fetchLichSan(formattedDateISO, sanBongList);
        await fetchHistory();
      } else {
        showToast(data.message || 'Lỗi khi kết thúc trận đấu!', 'error');
      }
    } catch (err: any) {
      console.error('Lỗi khi kết thúc trận đấu:', err);
      showToast('Lỗi kết nối khi kết thúc trận đấu!', 'error');
    } finally {
      setIsFinishingMatch(false);
    }
  };

  // Nạp thông tin đơn đặt sân trong ngày vào cột Order (Mục Sân Đang Đá / Chờ Vào Sân)
  const handleSelectBookingToOrder = (
    rawInput: any,
    targetTab: 'services' | 'home' = 'services',
    customToastMessage?: string
  ) => {
    if (!rawInput) return;
    const invoice = rawInput.booking || rawInput;

    // 1. Nạp sân bóng vào selectedPitches
    const startT = (invoice.gio_bat_dau || '').substring(0, 5) || '17:00';
    const endT = (invoice.gio_ket_thuc || '').substring(0, 5) || '18:30';
    const [sh, sm] = startT.split(':').map(Number);
    const [eh, em] = endT.split(':').map(Number);
    const durMin = Math.max(1, (eh * 60 + (em || 0)) - (sh * 60 + (sm || 0)));

    const matchedSan = sanBongList.find((s) => s.id === invoice.ma_san || s.ten_san === invoice.ten_san || s.id === rawInput.san?.id || s.ten_san === rawInput.san?.ten_san);
    const unitPrice = matchedSan ? Number(matchedSan.don_gia_phut) : 5000;
    const pitchPrice = Number(invoice.tien_san || (durMin * unitPrice));

    const targetPitch: SanBong = matchedSan || rawInput.san || {
      id: Number(invoice.ma_san || invoice.id || 1),
      ma_loai_san: 1,
      ten_san: invoice.ten_san || 'Sân bóng',
      ten_loai: invoice.ten_loai || 'Sân bóng',
      don_gia_phut: unitPrice,
      trang_thai: 'SAN_SANG',
    };

    setSelectedPitches([
      {
        pitch: targetPitch,
        startTime: startT,
        endTime: endT,
        durationMin: durMin,
        price: pitchPrice,
      },
    ]);

    // 2. Nạp dịch vụ đi kèm
    const bookingId = invoice.ma_don_dat || invoice.id || rawInput.ma_don_dat || rawInput.id;
    const bId = String(bookingId || '');
    const freshFromState = bId
      ? [...rawBookings, ...historyBookings].find((r: any) => {
        const rId = String(r.id || r.ma_don_dat || '');
        return rId === bId && rId !== '';
      })
      : null;

    const rawServices = freshFromState?.chi_tiet_dich_vu ||
      freshFromState?.dich_vu_da_dung ||
      freshFromState?.dich_vu ||
      invoice.chi_tiet_dich_vu ||
      invoice.dich_vu_da_dung ||
      invoice.dich_vu ||
      rawInput.chi_tiet_dich_vu ||
      rawInput.dich_vu ||
      [];

    const sourceObj = freshFromState || invoice;
    const soTienDaTra = Number(sourceObj.so_tien_da_tra || invoice.so_tien_da_tra || rawInput.so_tien_da_tra || 0);
    const tongTien = Number(sourceObj.tong_tien || invoice.tong_tien || pitchPrice);
    const rawStatus = (sourceObj.trang_thai || invoice.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
    const isPaid = (soTienDaTra > 0 && soTienDaTra >= tongTien) ||
      sourceObj.da_thanh_toan === true ||
      invoice.da_thanh_toan === true ||
      (!rawStatus.includes('DA_COC') && !rawStatus.includes('CHO') && (rawStatus.includes('DA_THANH_TOAN') || rawStatus.includes('THANH_TOAN') || rawStatus === 'HOAN_THANH'));

    const effectivePaid = isPaid && soTienDaTra < tongTien ? tongTien : soTienDaTra;

    // Phân bổ số tiền đã trả cho dịch vụ (sau khi trừ tiền sân)
    let remainingServicePaid = Math.max(0, effectivePaid - pitchPrice);
    const loadedSvc: SelectedServiceItem[] = [];
    const initialSvcList: SelectedServiceItem[] = [];

    if (Array.isArray(rawServices) && rawServices.length > 0) {
      rawServices.forEach((dv: any) => {
        const svcId = Number(dv.id || dv.ma_dich_vu || 0);
        const matched = dichVuList.find((d) => Number(d.id) === svcId);
        const unitPrice = Number(dv.don_gia || dv.gia_luc_ban || dv.price || matched?.don_gia || 0);
        const qty = Number(dv.so_luong || dv.quantity || 1);
        const lineTotal = unitPrice * qty;

        let paidQty = 0;
        if (dv.so_luong_da_tra !== undefined && dv.so_luong_da_tra !== null && Number(dv.so_luong_da_tra) > 0) {
          paidQty = Math.min(qty, Number(dv.so_luong_da_tra));
        } else if (isPaid || remainingServicePaid >= lineTotal) {
          paidQty = qty;
          remainingServicePaid = Math.max(0, remainingServicePaid - lineTotal);
        } else if (remainingServicePaid > 0 && unitPrice > 0) {
          paidQty = Math.min(qty, Math.floor(remainingServicePaid / unitPrice));
          remainingServicePaid = Math.max(0, remainingServicePaid - (paidQty * unitPrice));
        }

        const svcItem: SelectedServiceItem = {
          id: svcId || dv.id || dv.ma_dich_vu,
          ten_dich_vu: dv.ten_dich_vu || dv.name || matched?.ten_dich_vu || 'Dịch vụ',
          so_luong: qty,
          don_gia: unitPrice,
          don_vi: dv.don_vi_tinh || dv.don_vi || matched?.don_vi_tinh || 'Phần',
          so_luong_da_tra: paidQty,
        };

        loadedSvc.push(svcItem);
        initialSvcList.push({ ...svcItem });
      });
    }
    setSelectedServices(loadedSvc);

    // 3. Nạp thông tin khách hàng & số tiền đã trả
    setCustomerName(invoice.ten_khach_hang || rawInput.ten_khach_hang || '');
    setCustomerPhone(invoice.so_dien_thoai || rawInput.so_dien_thoai || '');
    setEditingInvoiceId(bookingId);

    const isPlaying = Boolean(
      sourceObj.da_vao_san === 1 ||
      sourceObj.da_vao_san === true ||
      rawStatus === 'DANG_DA' ||
      String(sourceObj.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA' ||
      invoice.da_vao_san === 1 ||
      invoice.da_vao_san === true ||
      invoice.trang_thai === 'DANG_DA' ||
      String(invoice.trang_thai_vao_san || '').toUpperCase() === 'DANG_DA'
    );

    setLoadedBookingState({
      id: bookingId,
      ma_don_dat: bookingId,
      trang_thai: isPaid ? 'Đã thanh toán' : (effectivePaid > 0 ? 'Đã cọc' : (isPlaying ? 'Đang đá' : 'Chờ thanh toán')),
      isPaid,
      da_vao_san: isPlaying,
      so_tien_da_tra: effectivePaid,
      tong_tien: tongTien,
      initialServices: initialSvcList,
      ten_san: targetPitch.ten_san,
      gio_da: `${startT} - ${endT}`,
      ngay_da: invoice.ngay_da,
    });

    setSelectedInvoiceDetail(null);
    setIsOrderSidebarCollapsed(false);
    setActiveTab(targetTab);

    if (customToastMessage) {
      showToast(customToastMessage, 'info', targetTab === 'home' ? 'Thông Tin Order' : 'Thông Tin Sân');
    } else if (targetTab === 'services') {
      showToast(`📋 Đã nạp thông tin ${targetPitch.ten_san} và mở mục Dịch vụ!`, 'info', 'Gọi Dịch Vụ Sân Đang Đá');
    } else {
      showToast(`📋 Đã nạp thông tin đơn #${bookingId} vào Thông tin Order!`, 'info', 'Thông Tin Order');
    }
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-white select-none">
        <Head>
          <title>Đang Xác Thực... - Management System</title>
        </Head>
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-emerald-500/20" />
        <p className="text-sm font-bold text-slate-300">Đang kiểm tra quyền truy cập hệ thống...</p>
      </div>
    );
  }

  if (!currentUser || !checkIsAuthorizedRole(currentUser)) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-6 text-center text-white select-none">
        <Head>
          <title>Yêu Cầu Quyền Quản Trị - Management System</title>
        </Head>
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mx-auto mb-5 shadow-inner">
            <LockIcon className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-white mb-2">Yêu Cầu Quyền Quản Trị</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Giao diện Management System / POS chỉ dành riêng cho <strong>Quản Trị Viên</strong>, <strong>Chủ Sân</strong> hoặc <strong>Nhân Viên</strong>. Vui lòng đăng nhập tài khoản có thẩm quyền để truy cập hệ thống.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => router.replace('/?login=true&requireAdmin=true')}
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng Nhập Tài Khoản Quản Lý</span>
            </button>
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
            >
              Về Trang Chủ Khách Hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  const posRoleStr = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
  const posMaVaiTro = (currentUser as any)?.MaVaiTro;
  const activePosIsAdmin =
    posRoleStr === 'ADMIN' ||
    posRoleStr === 'QUAN_TRI_VIEN' ||
    posMaVaiTro === 1;

  if (!activePosIsAdmin && (!isCoSoLoaded || !serverPosAccess.checked)) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-white select-none">
        <Head>
          <title>Đang Kiểm Tra Gói Phần Mềm... - Management System</title>
        </Head>
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-emerald-500/20" />
        <p className="text-sm font-bold text-slate-300">Đang kiểm tra điều kiện gói dịch vụ POS...</p>
      </div>
    );
  }

  const activePosCoSo: any =
    selectedCoSoId !== 'ALL'
      ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] || null
      : coSoList[0] || null;
  const isPosPkgLost = Boolean(activePosCoSo && !activePosCoSo.ma_goi_dich_vu);
  const isPosPkgExpired = Boolean(
    isPosPkgLost ||
    (activePosCoSo?.ngay_het_han_goi && new Date(activePosCoSo.ngay_het_han_goi).getTime() < Date.now())
  );
  const isDiscountLockedByPkg = Boolean(
    !activePosIsAdmin &&
    (
      (serverPosAccess.checked && serverPosAccess.allowVoucher === false) ||
      (Boolean(activePosCoSo) && (Number(activePosCoSo.co_voucher ?? 0) === 0 || isPosPkgExpired))
    )
  );
  const isPosPkgLocked =
    !activePosIsAdmin &&
    (
      !serverPosAccess.allowed ||
      (Boolean(activePosCoSo) && (Number(activePosCoSo.co_man_hinh_quay_pos ?? 0) === 0 || isPosPkgExpired)) ||
      (coSoList.length === 0 && (posRoleStr === 'CHU_SAN' || posRoleStr === 'CHUSAN' || posMaVaiTro === 4))
    );

  if (isPosPkgLocked) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-6 text-center text-white select-none">
        <Head>
          <title>Khóa Màn Hình Quầy POS - Cần Nâng Cấp Gói</title>
        </Head>
        <div className="max-w-lg w-full p-8 rounded-3xl bg-slate-900/95 border border-amber-500/30 shadow-2xl backdrop-blur-xl space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-inner">
            <Crown className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white mb-2">
              {isPosPkgLost
                ? `Cơ Sở "${activePosCoSo?.ten_co_so || ''}" Đã Mất Gói (Hết Hạn)`
                : isPosPkgExpired
                  ? `Gói Phần Mềm Cơ Sở "${activePosCoSo?.ten_co_so || ''}" Đã Hết Hạn`
                  : 'Màn Hình Quầy POS Đang Bị Khóa'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {serverPosAccess.reason || (
                <>
                  Cơ sở <strong>{activePosCoSo?.ten_co_so || 'của bạn'}</strong> hiện đang sử dụng{' '}
                  <strong className="text-amber-400">{activePosCoSo?.ten_goi || 'Gói 1 - Cơ Bản'}</strong>. Màn hình quầy POS chỉ mở cho các cơ sở từ{' '}
                  <strong>Gói 2 - Tiêu Chuẩn</strong> hoặc <strong>Gói 3 - Toàn Diện</strong> trở lên.
                </>
              )}
            </p>
          </div>

          {coSoList.length > 1 && (
            <div className="text-left bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
              <label className="text-[11px] font-bold text-slate-400 block mb-1.5">
                Chuyển sang cơ sở khác của bạn:
              </label>
              <select
                value={selectedCoSoId}
                onChange={(e) => setSelectedCoSoId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none"
              >
                {coSoList.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.ten_co_so} ({cs.ten_goi || 'Chưa gán gói'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <a
              href="/chusan-dashboard?tab=CO_SO_CUA_TOI"
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>Gia Hạn / Mua Gói (Ví Thu Hộ hoặc QR PayOS)</span>
            </a>
            <button
              type="button"
              onClick={() => router.replace('/chusan-dashboard')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
            >
              Quay Lại Dashboard Chủ Sân
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Hệ Thống Quản Lý Lịch Sân Bóng & POS Thu Ngân - Management System</title>
        <meta name="description" content="Giao diện quản lý lịch đặt sân bóng và POS thu ngân bán hàng trực tiếp." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* ==================== KHỐI CẢNH BÁO MOBILE (< 768px) ==================== */}
      <div className="flex md:hidden min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-6 py-12 text-center text-white select-none">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-6 shadow-2xl shadow-amber-500/10 animate-bounce">
          <Smartphone className="w-10 h-10" />
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold uppercase tracking-wider mb-3">
          <AlertTriangle className="w-3.5 h-3.5" />
          Màn hình không hỗ trợ
        </div>
        <h2 className="text-xl font-black tracking-tight text-white mb-2">
          Màn hình quá nhỏ
        </h2>
        <p className="max-w-xs text-xs text-slate-400 leading-relaxed">
          Vui lòng sử dụng thiết bị <strong>Tablet (iPad)</strong> hoặc <strong>PC / Laptop</strong> để truy cập <strong>Hệ thống Quản lý (POS)</strong> nhằm đảm bảo trải nghiệm tốt nhất.
        </p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mt-6 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>Về Trang Chủ</span>
        </button>
      </div>

      {/* ==================== KHỐI POS CHÍNH (CHỈ HIỆN TRÊN TABLET & PC: md:flex) ==================== */}
      <div className={`hidden md:flex w-full h-screen flex-col overflow-hidden transition-colors duration-300 ${isDarkMode ? 'dark bg-[#0a0f18] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>

        {/* ==================== 1. HEADER CŨ TOÀN DIỆN ==================== */}
        <header className={`sticky top-0 z-40 w-full border-b backdrop-blur-xl transition-colors shrink-0 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800 text-white' : 'bg-white/95 border-slate-200 text-slate-900'}`}>
          <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

            {/* Cột trái: Logo & Dark/Light mode */}
            <div className="flex items-center gap-3">
              <div
                className="flex items-center gap-2.5 cursor-pointer"
                onClick={() => router.push('/')}
                title="Quay lại trang chủ"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20 p-1">
                  <img src="/logo-bird-transparent.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-sm font-black tracking-tight leading-none bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                    MANAGEMENT SYSTEM • POS
                  </h1>
                  <p className={`text-[10px] font-bold mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Lịch Đặt Sân & POS Trực Tiếp
                  </p>
                </div>
              </div>

              {/* Toggle Dark/Light */}
              <button
                id="theme-toggle-btn"
                type="button"
                onClick={(e) => toggleTheme(e)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-100 text-indigo-600 hover:bg-slate-200 shadow-sm'
                  }`}
                title={isDarkMode ? 'Chế độ Sáng' : 'Chế độ Tối'}
                aria-label="Toggle Dark/Light Mode"
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>


            </div>

            {/* Cụm giữa: Thanh tìm kiếm Tên khách hàng hoặc Số điện thoại (Thay thế điều hướng ngày) */}
            <div ref={customerSearchRef} className="relative flex-1 max-w-lg mx-2 sm:mx-6">
              <div className={`relative flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-2xl border transition-all duration-200 shadow-sm ${isDarkMode
                ? 'bg-slate-900/90 border-slate-700/80 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
                : 'bg-white border-slate-200 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
                }`}>
                <Search className="w-4 h-4 text-emerald-400 shrink-0" />

                <input
                  type="text"
                  placeholder="Tìm kiếm tên khách hàng hoặc số điện thoại..."
                  value={customerSearchQuery}
                  onChange={(e) => {
                    setCustomerSearchQuery(e.target.value);
                    setIsCustomerSearchOpen(true);
                  }}
                  onFocus={() => setIsCustomerSearchOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustomSearch();
                    }
                  }}
                  className={`w-full bg-transparent text-xs font-semibold focus:outline-none placeholder:text-slate-400 ${isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}
                />

                {customerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerSearchQuery('');
                    }}
                    className="p-1 rounded-full text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleApplyCustomSearch}
                  className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 text-xs font-black shrink-0 transition-all flex items-center gap-1 shadow-sm shadow-emerald-500/20 cursor-pointer"
                  title="Tìm & Gán vào Order POS"
                >
                  <span>Tìm</span>
                </button>
              </div>

              {/* Thông báo nhỏ đã áp dụng khách hàng */}
              {customerSearchAlert && (
                <div className="absolute left-0 top-full mt-1.5 z-50 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-[11px] shadow-lg animate-in fade-in slide-in-from-top-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{customerSearchAlert}</span>
                </div>
              )}

              {/* Dropdown Gợi ý & Kết quả tìm kiếm khách hàng */}
              {isCustomerSearchOpen && (
                <div className={`absolute left-0 right-0 top-12 z-50 rounded-2xl border p-2 shadow-2xl backdrop-blur-2xl max-h-80 overflow-y-auto animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/98 border-slate-700 text-white' : 'bg-white/98 border-slate-200 text-slate-900'
                  }`}>
                  <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-slate-700/50 mb-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      <Users className="w-3 h-3 text-emerald-500" />
                      {customerSearchQuery ? `Kết quả tìm kiếm (${filteredCustomers.length})` : 'Gợi ý khách hàng'}
                    </span>
                    {customerSearchQuery && (
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                        Từ khóa: <strong className="text-emerald-500 font-mono">{customerSearchQuery}</strong>
                      </span>
                    )}
                  </div>

                  {filteredCustomers.length === 0 ? (
                    <div className={`p-3 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                      <p>Không tìm thấy khách hàng khớp với từ khóa.</p>
                      <button
                        type="button"
                        onClick={handleApplyCustomSearch}
                        className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-[11px] font-bold border border-emerald-500/30 transition-colors cursor-pointer"
                      >
                        + Dùng "{customerSearchQuery}" cho Order POS
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {filteredCustomers.map((cust, idx) => (
                        <div
                          key={cust.id || `${cust.ho_ten}_${cust.so_dien_thoai}_${idx}`}
                          onClick={() => handleSelectCustomer(cust)}
                          className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer group ${isDarkMode
                            ? 'hover:bg-slate-800/80 active:bg-slate-800'
                            : 'hover:bg-slate-100 active:bg-slate-200'
                            }`}
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="w-8 h-8 rounded-xl overflow-hidden bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 group-hover:border-emerald-500/40 transition-all">
                              {cust.anh_dai_dien ? (
                                <img
                                  src={cust.anh_dai_dien}
                                  alt={cust.ho_ten}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                    const next = e.currentTarget.nextElementSibling;
                                    if (next) (next as HTMLElement).style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <span
                                className={`${cust.anh_dai_dien ? 'hidden' : 'flex'} w-full h-full items-center justify-center font-bold text-xs text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors`}
                              >
                                {cust.ho_ten?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                              </span>
                            </div>
                            <div className="overflow-hidden">
                              <div className={`font-bold text-xs truncate flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                <span>{cust.ho_ten}</span>
                                {cust.vai_tro && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 font-normal">
                                    {cust.vai_tro}
                                  </span>
                                )}
                              </div>
                              <div className={`text-[11px] flex items-center gap-2 mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                                {cust.so_dien_thoai ? (
                                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <Phone className="w-2.5 h-2.5" />
                                    {cust.so_dien_thoai}
                                  </span>
                                ) : (
                                  <span className={`italic text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Chưa có SĐT</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCustomer(cust);
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold transition-all shrink-0 cursor-pointer"
                          >
                            + Chọn Order
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Cột phải: Chuông Thông Báo, Khung Lịch Dropdown & Tài khoản */}
            <div className="relative flex items-center gap-2.5">

              {/* Nút Chuông Thông Báo Tiền Vào / Biến Động */}
              <div className="relative">
                <button
                  id="notification-bell-btn"
                  type="button"
                  onClick={() => {
                    setIsNotificationOpen(!isNotificationOpen);
                    setIsCalendarOpen(false);
                  }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isNotificationOpen
                    ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                    : isDarkMode
                      ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-amber-500 hover:bg-slate-100 shadow-sm'
                    }`}
                  title="Thông báo chuyển tiền / hệ thống"
                  aria-label="Thông báo chuyển tiền"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white ring-2 ring-slate-900 animate-pulse">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {/* Dropdown Thông Báo */}
                {isNotificationOpen && (
                  <div
                    ref={notificationRef}
                    className={`absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/98 border-slate-700 text-white' : 'bg-white/98 border-slate-200 text-slate-900'
                      }`}
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-700 mb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                          <Bell className="w-3.5 h-3.5" />
                        </div>
                        <h4 className="font-bold text-xs">Thông Báo Tiền Vào & Biến Động</h4>
                      </div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))}
                          className="text-emerald-400 hover:underline cursor-pointer"
                        >
                          Đọc hết
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => setNotifications([])}
                          className="text-rose-400 hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-slate-400 text-xs italic">
                          Chưa có thông báo chuyển tiền mới nào
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-2.5 rounded-xl border text-xs transition-all ${!notif.isRead
                              ? isDarkMode
                                ? 'bg-amber-500/10 border-amber-500/30'
                                : 'bg-amber-50 border-amber-200'
                              : isDarkMode
                                ? 'bg-slate-900/60 border-slate-800'
                                : 'bg-slate-50 border-slate-200'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-1 mb-1">
                              <span className={`font-bold text-[11px] flex items-center gap-1 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                {notif.title}
                              </span>
                              <span className={`text-[9px] font-mono shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{notif.time}</span>
                            </div>
                            <p className={`text-[11px] leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'}`}>
                              {notif.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Khung Lịch Toggle Button */}
              <button
                id="calendar-toggle-btn"
                type="button"
                onClick={() => {
                  setIsCalendarOpen(!isCalendarOpen);
                  setIsNotificationOpen(false);
                }}
                className={`flex h-9 px-3 items-center gap-1.5 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isCalendarOpen
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : isDarkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'
                  }`}
                title="Xem lịch biểu"
                aria-label="Xem lịch biểu"
              >
                <CalendarIcon className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline text-xs font-bold">Lịch</span>
              </button>

              {/* Dropdown Lịch */}
              {isCalendarOpen && (
                <div
                  ref={calendarRef}
                  className={`absolute right-0 top-12 z-50 w-76 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-700 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
                    }`}
                >
                  <div className="mb-2.5 flex items-center justify-between border-b pb-2 border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-xs text-emerald-500">
                      {`Tháng ${calendarViewDate.getMonth() + 1}, ${calendarViewDate.getFullYear()}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMonthChange('prev')}
                        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMonthChange('next')}
                        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`grid grid-cols-7 gap-1 text-center font-bold text-[10px] mb-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                    <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span className="text-rose-500 font-black">CN</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1 place-items-center">
                    {renderCalendarDays()}
                  </div>
                </div>
              )}

              {/* User badge */}
              {currentUser && (
                <div className={`hidden md:flex items-center gap-2 pl-2.5 border-l ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                  {currentUser.anh_dai_dien ? (
                    <img
                      src={currentUser.anh_dai_dien}
                      alt={currentUser.ho_ten || 'Avatar'}
                      className="w-7 h-7 rounded-full object-cover border border-emerald-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-black text-xs">
                      {currentUser.ho_ten?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-bold truncate max-w-[110px]">{currentUser.ho_ten}</div>
                    <div className="text-[9px] text-emerald-400 font-mono font-bold uppercase">{getDisplayRole(currentUser)}</div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* ==================== 2. KHU VỰC NỘI DUNG CHÍNH (SPLIT-SCREEN 75% - 25%) ==================== */}
        <div className="flex-1 flex overflow-hidden">

          {/* ----------------- CỘT TRÁI (CO GIÃN TỰ ĐỘNG THEO CỘT ORDER BÊN PHẢI) ----------------- */}
          <main className="flex-1 min-w-0 h-full overflow-y-auto p-3 md:p-4 lg:p-6 pb-6 space-y-4 md:space-y-6 transition-all duration-300">

            {/* TAB 1: SÂN ĐANG ĐÁ (CURRENTLY PLAYING PITCHES) */}
            {activeTab === 'pitch' && (() => {
              return (
                <div className="space-y-5 animate-in fade-in duration-300">
                  {/* Header Tab */}
                  <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center font-black shrink-0 relative shadow-inner">
                          <Activity className="w-6 h-6 animate-pulse" />
                          {currentlyPlayingPitches.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              Danh Sách Sân Đang Đá & Ca Đặt Trong Ngày
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                              {currentlyPlayingPitches.length} Sân đang đá trực tiếp
                            </span>
                          </div>
                          <p className={`text-xs mt-0.5 flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                            <span>Ngày: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}>{formatVietnameseDate(currentDate)}</strong></span>
                            <span>•</span>
                            <span>Thời gian hiện tại: <strong className={`font-mono ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-bold'}`}>{new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</strong></span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Nút chuyển đổi Dạng Danh Sách (List) vs Dạng Lưới (Grid) */}
                        <div className={`flex items-center p-1 rounded-xl border ${isDarkMode ? 'bg-slate-950/80 border-slate-700/80' : 'bg-slate-100 border-slate-200'}`}>
                          <button
                            type="button"
                            onClick={() => setPlayingViewMode('list')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${playingViewMode === 'list'
                              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                              : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900 font-semibold'
                              }`}
                            title="Hiển thị dạng bảng danh sách"
                          >
                            <List className="w-3.5 h-3.5" />
                            <span>Danh sách</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPlayingViewMode('grid')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${playingViewMode === 'grid'
                              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                              : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900 font-semibold'
                              }`}
                            title="Hiển thị dạng lưới thẻ"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Lưới thẻ</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => fetchLichSan(formattedDateISO, sanBongList)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Cập nhật</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleClearOrder();
                            setActiveTab('home');
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                        >
                          <CalendarCheck className="w-4 h-4" />
                          <span>Xem Lịch Đặt Sân (Home)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 1. KHỐI SÂN ĐANG ĐÁ TRỰC TIẾP */}
                  {currentlyPlayingPitches.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-rose-400 uppercase tracking-wider flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                          Trận đấu đang diễn ra trực tiếp ({currentlyPlayingPitches.length})
                        </h3>
                      </div>

                      {playingViewMode === 'list' ? (
                        /* DẠNG LIST CHO SÂN ĐANG ĐÁ */
                        <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'border-rose-500/30 bg-slate-900/90 shadow-rose-950/10' : 'border-rose-200 bg-white shadow-sm'}`}>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className={`border-b text-[11px] font-black uppercase tracking-wider ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                                  <th className="py-3 px-4">Sân Bóng</th>
                                  <th className="py-3 px-4">Khung Giờ</th>
                                  <th className="py-3 px-4">Tiến Độ Trận Đấu</th>
                                  <th className="py-3 px-4">Khách Hàng</th>
                                  <th className="py-3 px-4 text-center">Thanh Toán</th>
                                  <th className="py-3 px-4 text-center">Thao Tác</th>
                                </tr>
                              </thead>
                              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                                {currentlyPlayingPitches.map((item, idx) => {
                                  const latestBooking = [...rawBookings, ...historyBookings].find((r: any) => {
                                    const rId = String(r.id || r.ma_don_dat || '');
                                    const targetId = String(item.ma_don_dat || item.booking?.id || item.booking?.ma_don_dat || '');
                                    return rId === targetId && rId !== '';
                                  }) || item.booking || item;
                                  const isPaid = isBookingPaid(latestBooking);
                                  const soTienDaTra = Number(latestBooking?.so_tien_da_tra || 0);
                                  const tongTien = Number(latestBooking?.tong_tien || item.tong_tien || item.booking?.tong_tien || 0);
                                  const unpaidAmount = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                                  return (
                                    <tr
                                      key={`${item.ma_don_dat}-${item.booking?.id || idx}`}
                                      onClick={() => handleSelectBookingToOrder(item.booking || item)}
                                      className={`cursor-pointer transition-colors group ${isDarkMode ? 'hover:bg-rose-500/10' : 'hover:bg-rose-50/50'}`}
                                      title="Nhấn vào để nạp thông tin sân và dịch vụ vào Order"
                                    >
                                      <td className="py-3 px-4">
                                        <div className={`font-bold text-sm transition-colors ${isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'}`}>{item.san.ten_san}</div>
                                        <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{item.san.ten_loai || 'Sân bóng'}</span>
                                      </td>
                                      <td className="py-3 px-4">
                                        <div className={`font-mono font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                          <Clock className="w-3.5 h-3.5 text-rose-500" />
                                          <span>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                                        </div>
                                      </td>
                                      <td className="py-3 px-4 min-w-[200px]">
                                        <div className="space-y-1">
                                          <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                            <div
                                              className="bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 h-full rounded-full transition-all duration-500"
                                              style={{ width: `${item.phan_tram_tien_do}%` }}
                                            />
                                          </div>
                                          <div className={`flex items-center justify-between text-[10px] font-mono font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                            <span>Đã đá: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{item.phut_da_da}p</strong></span>
                                            <span>Còn lại: <strong className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>{item.phut_con_lai}p</strong></span>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="py-3 px-4">
                                        <div className={`font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                                          <span>{item.ten_khach_hang}</span>
                                        </div>
                                        {item.so_dien_thoai && (
                                          <span className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>
                                            <Phone className="w-3 h-3" /> {item.so_dien_thoai}
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-3 px-4 text-center">
                                        {isPaid ? (
                                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                            Đã thanh toán
                                          </span>
                                        ) : (
                                          <div className="flex flex-col items-center gap-0.5">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                              Chưa thanh toán
                                            </span>
                                            <span className="text-xs font-mono font-black text-amber-400">
                                              {unpaidAmount.toLocaleString('vi-VN')} đ
                                            </span>
                                            {soTienDaTra > 0 && (
                                              <span className="text-[9px] text-slate-400 font-mono">
                                                (Đã cọc: {soTienDaTra.toLocaleString('vi-VN')} đ)
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </td>
                                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-center">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenFinishMatchModal(item)}
                                            className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md flex items-center gap-1 cursor-pointer"
                                            title="Kết thúc trận đấu và giải phóng sân"
                                          >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>Kết Thúc</span>
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : (
                        /* DẠNG GRID CHO SÂN ĐANG ĐÁ */
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {currentlyPlayingPitches.map((item, idx) => {
                            const latestBooking = [...rawBookings, ...historyBookings].find((r: any) => {
                              const rId = String(r.id || r.ma_don_dat || '');
                              const targetId = String(item.ma_don_dat || item.booking?.id || item.booking?.ma_don_dat || '');
                              return rId === targetId && rId !== '';
                            }) || item.booking || item;
                            const isPaid = isBookingPaid(latestBooking);
                            const soTienDaTra = Number(latestBooking?.so_tien_da_tra || 0);
                            const tongTien = Number(latestBooking?.tong_tien || item.tong_tien || item.booking?.tong_tien || 0);
                            const unpaidAmount = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                            return (
                              <div
                                key={`${item.ma_don_dat}-${item.booking?.id || idx}`}
                                onClick={() => handleSelectBookingToOrder(item.booking || item)}
                                className={`p-5 rounded-2xl border transition-all duration-200 shadow-xl relative overflow-hidden cursor-pointer group hover:scale-[1.01] ${isDarkMode
                                  ? 'bg-slate-900/90 border-rose-500/40 hover:border-rose-500/70 shadow-rose-950/20'
                                  : 'bg-white border-rose-300 hover:border-rose-400 shadow-sm'
                                  }`}
                                title="Nhấn vào để nạp thông tin sân và dịch vụ vào Order"
                              >
                                <div className="flex items-start justify-between gap-2 mb-3">
                                  <div>
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-400">
                                        Đang Đá Trực Tiếp
                                      </span>
                                    </div>
                                    <h3 className={`font-extrabold text-base transition-colors ${isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'}`}>{item.san.ten_san}</h3>
                                    <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{item.san.ten_loai || 'Sân bóng'}</span>
                                  </div>

                                  {isPaid ? (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black border bg-emerald-500/20 text-emerald-500 border-emerald-500/30">
                                      Đã thanh toán
                                    </span>
                                  ) : (
                                    <div className="text-right">
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black border bg-rose-500/20 text-rose-500 border-rose-500/30">
                                        Chưa thanh toán
                                      </span>
                                      <div className={`text-xs font-mono font-black mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                        {unpaidAmount.toLocaleString('vi-VN')} đ
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className={`my-3 p-3 rounded-xl space-y-2 border ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-100 border-slate-200'}`}>
                                  <div className="flex items-center justify-between text-[11px] font-bold">
                                    <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                      <Clock className="w-3.5 h-3.5 text-rose-500" /> Khung giờ:
                                    </span>
                                    <span className={`font-mono text-xs ${isDarkMode ? 'text-white' : 'text-slate-900 font-bold'}`}>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                                  </div>

                                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                    <div
                                      className="bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${item.phan_tram_tien_do}%` }}
                                    />
                                  </div>

                                  <div className={`flex items-center justify-between text-[10px] font-mono font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    <span>Đã đá: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{item.phut_da_da} phút</strong></span>
                                    <span>Còn lại: <strong className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>{item.phut_con_lai} phút</strong></span>
                                  </div>
                                </div>

                                <div className={`space-y-1.5 py-2 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                  <div className="flex items-center justify-between">
                                    <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                      <UserIcon className="w-3.5 h-3.5 text-emerald-500" /> Khách hàng:
                                    </span>
                                    <strong className={`truncate max-w-[150px] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.ten_khach_hang}</strong>
                                  </div>

                                  {item.so_dien_thoai && (
                                    <div className="flex items-center justify-between">
                                      <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                        <Phone className="w-3.5 h-3.5 text-emerald-500" /> Số điện thoại:
                                      </span>
                                      <strong className={`font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>{item.so_dien_thoai}</strong>
                                    </div>
                                  )}
                                </div>

                                <div className="mt-3.5 flex items-center" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenFinishMatchModal(item)}
                                    className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md flex items-center justify-center gap-1 cursor-pointer"
                                    title="Kết thúc trận đấu và giải phóng sân"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Kết Thúc</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {currentlyPlayingPitches.length === 0 && (
                    <div className={`p-10 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <Clock className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-60" />
                      <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Hiện tại chưa có ca đặt sân nào đang thi đấu</h3>
                      <p className={`text-xs mt-1 max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                        Bạn có thể chọn một ca đặt bên dưới để cho khách vào sân thi đấu.
                      </p>
                    </div>
                  )}

                  {/* 2. KHỐI CÁC CA ĐÃ ĐẶT VÀO NGÀY HÔM NAY / THEO NGÀY CHỌN */}
                  <div className={`space-y-3 pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                          <CalendarCheck className="w-4 h-4 text-amber-500" />
                          {formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? `Danh sách các khách đã đặt vào ngày hôm nay (${formatVietnameseDate(currentDate)}) - Chờ vào sân (${allTodayBookings.length})`
                            : `Danh sách các khách đã đặt ngày ${formatVietnameseDate(currentDate)} - Chờ vào sân (${allTodayBookings.length})`}
                        </h3>
                        <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                          👉 <strong>Nhấn vào một ca đặt</strong> để nạp sang <strong>Thông tin Order (mục Home)</strong> (Thanh toán đủ: bấm "VÀO SÂN" • Mới cọc 30%: bấm "LƯU" để vào sân trước trả sau hoặc "THANH TOÁN"), hoặc thao tác nhanh bằng nút bấm bên dưới. <em>Ca đặt sau khi vào sân sẽ tự động biến mất khỏi danh sách này.</em>
                        </p>
                      </div>

                      {/* Bộ điều hướng & Lịch chọn ngày cho Danh sách đã đặt */}
                      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                        <div className={`flex items-center rounded-xl border p-1 shadow-sm ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate((prev) => {
                                const newDate = new Date(prev);
                                newDate.setDate(newDate.getDate() - 1);
                                return newDate;
                              });
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'}`}
                            title="Xem danh sách ca đặt ngày hôm trước"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate(new Date());
                            }}
                            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${formatDateToISO(currentDate) === formatDateToISO(new Date())
                              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                              : isDarkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                              }`}
                            title="Trở về danh sách ca đặt hôm nay"
                          >
                            Hôm nay
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate((prev) => {
                                const newDate = new Date(prev);
                                newDate.setDate(newDate.getDate() + 1);
                                return newDate;
                              });
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'}`}
                            title="Xem danh sách ca đặt ngày tiếp theo"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Ô chọn ngày trực tiếp trên Lịch (Date Picker) */}
                        <div className="relative flex items-center">
                          <label
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-all shadow-sm ${isDarkMode
                              ? 'bg-slate-900/90 border-slate-700/80 text-amber-400 hover:border-amber-500 hover:bg-slate-800/80'
                              : 'bg-white border-slate-300 text-amber-800 hover:border-amber-500 hover:bg-amber-50/50'
                              }`}
                            title="Nhấp để mở lịch và chọn sang bất kỳ ngày nào khác"
                          >
                            <CalendarIcon className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>{formatVietnameseDate(currentDate)}</span>
                            <input
                              type="date"
                              value={formattedDateISO}
                              onChange={(e) => {
                                if (e.target.value) {
                                  handleClearOrder();
                                  const selected = new Date(e.target.value + 'T00:00:00');
                                  setCurrentDate(selected);
                                }
                              }}
                              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                          </label>
                        </div>

                        {/* Nút Làm mới dữ liệu */}
                        <button
                          type="button"
                          onClick={() => {
                            fetchLichSan(formattedDateISO, sanBongList);
                            fetchHistory();
                          }}
                          className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'}`}
                          title="Tải lại danh sách ca đặt ngày này"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
                        </button>
                      </div>
                    </div>

                    {allTodayBookings.length === 0 ? (
                      <div className={`p-8 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                        <CalendarCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
                        <p className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          {formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? 'Tất cả ca đặt hôm nay đã vào sân thi đấu hoặc chưa có ca đặt mới.'
                            : `Không có ca đặt sân nào vào ngày ${formatVietnameseDate(currentDate)} chờ vào sân hoặc chưa có ca đặt mới.`}
                        </p>
                      </div>
                    ) : (
                      <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white'}`}>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className={`border-b text-[11px] font-black uppercase tracking-wider ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                                <th className="py-3 px-4">Khách Hàng</th>
                                <th className="py-3 px-4">Sân Bóng</th>
                                <th className="py-3 px-4">Khung Giờ</th>
                                <th className="py-3 px-4 text-right">Thanh Toán</th>
                                <th className="py-3 px-4 text-center">Trạng Thái</th>
                                <th className="py-3 px-4 text-center">Thao Tác</th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                              {allTodayBookings.map((b, idx) => {
                                const bId = b.ma_don_dat || b.id || `POS-${idx + 1}`;
                                const isSelected = editingInvoiceId === bId;
                                const isPaid = isBookingPaid(b);
                                const soTienDaTra = Number(b.so_tien_da_tra || 0);
                                const tongTien = Number(b.tong_tien || b.tien_san || 0);
                                const unpaid = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                                const isPlaying = b.trang_thai === 'DANG_DA' || b.da_vao_san === 1 || b.da_vao_san === true;

                                return (
                                  <tr
                                    key={bId}
                                    onClick={() => {
                                      handleSelectBookingToOrder(b, 'home');
                                    }}
                                    className={`transition-colors cursor-pointer ${isSelected
                                      ? 'bg-emerald-500/10 border-l-4 border-l-emerald-500'
                                      : isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                                      }`}
                                    title="Nhấn để nạp thông tin đơn sang cột Thông tin Order bên mục Home"
                                  >
                                    <td className="py-3 px-4">
                                      <div className={`font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                                        <span>{b.ten_khach_hang || 'Khách đặt sân'}</span>
                                      </div>
                                      {b.so_dien_thoai && (
                                        <span className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>
                                          <Phone className="w-3 h-3" /> {b.so_dien_thoai}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{b.ten_san}</div>
                                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{b.ten_loai || 'Sân bóng'}</span>
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className={`font-mono font-bold flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        <Clock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
                                        <span>{(b.gio_bat_dau || '').substring(0, 5)} - {(b.gio_ket_thuc || '').substring(0, 5)}</span>
                                      </div>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      {isPaid || unpaid === 0 ? (
                                        <div className="flex flex-col items-end gap-0.5">
                                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 inline-flex items-center gap-1">
                                            ✓ Đã thanh toán
                                          </span>
                                          <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
                                            ({tongTien.toLocaleString('vi-VN')}đ)
                                          </span>
                                        </div>
                                      ) : (
                                        <div className="flex flex-col items-end gap-0.5">
                                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-500/20 text-rose-500 border border-rose-500/30 inline-flex items-center gap-1">
                                            Chưa thanh toán
                                          </span>
                                          <span className="text-[11px] text-rose-500 font-mono font-black">
                                            Còn nợ: {unpaid.toLocaleString('vi-VN')}đ
                                          </span>
                                          {soTienDaTra > 0 && (
                                            <span className={`text-[10px] font-mono ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-bold'}`}>
                                              (Đã cọc: {soTienDaTra.toLocaleString('vi-VN')}đ)
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      {isPlaying ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-500 border border-rose-500/30 animate-pulse inline-flex items-center gap-1">
                                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                          Đang trong sân
                                        </span>
                                      ) : (
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${isDarkMode ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-300'}`}>
                                          Chưa vào sân
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                        {!isPlaying && (
                                          isPaid || unpaid === 0 ? (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenVaoSanModal(b);
                                              }}
                                              className="py-1.5 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs transition-all shadow flex items-center gap-1.5 cursor-pointer"
                                              title="Xác nhận cho khách vào sân trực tiếp"
                                            >
                                              <span>⚽ Vào sân</span>
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenVaoSanModal(b);
                                              }}
                                              className="py-1.5 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs transition-all shadow flex items-center gap-1.5 cursor-pointer"
                                              title="Xác nhận lưu đơn vào Sân đang đá để khách đá trước thanh toán sau"
                                            >
                                              <Save className="w-3.5 h-3.5" />
                                              <span>Lưu vào sân</span>
                                            </button>
                                          )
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
                    )}
                  </div>
                </div>
              );
            })()}

            {/* TAB 2: DỊCH VỤ (SERVICES TỪ CSDL) */}
            {activeTab === 'services' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black shrink-0">
                        <Shirt className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Dịch Vụ Đi Kèm & Bán Nước Lẻ</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Quản lý nước uống, phụ kiện, thuê trang phục thi đấu từ cơ sở dữ liệu.</p>
                      </div>
                    </div>

                    {/* Nút thoát / chuyển tab nhanh */}
                    {editingInvoiceId ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('pitch')}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-blue-500/15 hover:bg-blue-500 text-blue-400 hover:text-white border-blue-500/30' : 'bg-blue-100 hover:bg-blue-600 hover:text-white text-blue-800 border-blue-300'}`}
                      >
                        <LandPlot className="w-3.5 h-3.5" />
                        <span>Quay lại Sân Đang Đá</span>
                      </button>
                    ) : (
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-800 bg-emerald-50 border-emerald-300'}`}>
                        🥤 Bán Lẻ Nước Tại Quầy
                      </span>
                    )}
                  </div>

                  {/* Banner hướng dẫn chi tiết theo ngữ cảnh */}
                  {editingInvoiceId ? (
                    <div className={`mt-4 p-3.5 rounded-xl border flex items-start gap-3 ${isDarkMode ? 'bg-blue-950/40 border-blue-500/30' : 'bg-blue-50/90 border-blue-300 shadow-sm'}`}>
                      <Sparkles className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkMode ? 'text-cyan-400' : 'text-blue-700'}`} />
                      <div className="text-xs space-y-1">
                        <div className={`font-black ${isDarkMode ? 'text-cyan-300' : 'text-blue-950 text-sm'}`}>
                          Đang gọi thêm dịch vụ cho: <span className={`${isDarkMode ? 'text-white' : 'text-blue-900 font-black'}`}>{selectedPitches[0]?.pitch?.ten_san || 'Sân đang đá'}</span> (Khách: <span className={`${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{customerName || 'Khách đá sân'}</span> - Đơn #{editingInvoiceId})
                        </div>
                        <p className={`${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'} leading-relaxed`}>
                          Chọn các món bên dưới để thêm vào cột Order. Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"LƯU DỊCH VỤ"</strong> khi khách chưa cần thanh toán ngay (sẽ thanh toán khi kết thúc trận), hoặc nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"THANH TOÁN DỊCH VỤ"</strong> để thu tiền ngay (chọn Tiền mặt hoặc Chuyển khoản QR).
                        </p>
                      </div>
                    </div>
                  ) : selectedPitches.length === 0 ? (
                    <div className={`mt-4 p-3.5 rounded-xl border flex items-start gap-3 ${isDarkMode ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/90 border-emerald-300 shadow-sm'}`}>
                      <ShoppingBag className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} />
                      <div className="text-xs space-y-1">
                        <div className={`font-black ${isDarkMode ? 'text-emerald-300' : 'text-emerald-950 text-sm'}`}>
                          Chế độ Bán lẻ Dịch vụ / Nước uống tại quầy (Không cần đặt sân bóng)
                        </div>
                        <p className={`${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'} leading-relaxed`}>
                          Khách vãng lai mua nước uống hoặc phụ kiện lẻ: Chọn các món bên dưới, điều chỉnh số lượng ở cột bên phải rồi nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"LƯU ĐƠN LẺ"</strong> hoặc <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"THANH TOÁN BÁN LẺ"</strong>.
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>

                {dichVuList.length === 0 ? (
                  <div className={`p-16 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <Shirt className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-60" />
                    <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Chưa có dịch vụ nào trong CSDL</h3>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Vui lòng kiểm tra lại bảng Dich_Vu trên hệ thống SQL Server.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {dichVuList.map((item) => (
                      <div key={item.id} className={`p-4 rounded-2xl border flex flex-col justify-between ${isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/40' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{item.don_vi_tinh || 'Phần'}</span>
                            {item.ton_kho !== undefined && (
                              <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Kho: {item.ton_kho}</span>
                            )}
                          </div>
                          <h4 className={`font-bold text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.ten_dich_vu}</h4>
                          <div className={`font-extrabold text-sm mb-3 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                            {Number(item.don_gia).toLocaleString('vi-VN')} VNĐ
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddServiceToCart(item)}
                          className={`w-full py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${isDarkMode ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400' : 'bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-300 shadow-sm'}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm Vào Giỏ Hàng POS</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: GIẢM GIÁ (DISCOUNTS & VOUCHER TỪ CSDL) */}
            {activeTab === 'discounts' && isDiscountLockedByPkg && (
              <div className="max-w-xl mx-auto my-8 p-8 rounded-3xl border border-purple-500/30 bg-slate-900/95 text-center text-white shadow-2xl space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center mx-auto">
                  <LockIcon className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black">Tính Năng Giảm Giá & Voucher Đang Bị Khóa</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Cơ sở <strong>{activePosCoSo?.ten_co_so || 'hiện tại'}</strong> đang sử dụng{' '}
                  <strong className="text-amber-400">{activePosCoSo?.ten_goi || serverPosAccess.packageName || 'Gói 2 - Tiêu Chuẩn'}</strong>.{' '}
                  Tính năng <strong>Voucher & Giảm giá tại quầy</strong> chỉ được mở ở <strong>Gói 3 - Toàn Diện</strong>.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('home')}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Quay Lại Lịch Sân
                  </button>
                  <a
                    href="/phan-mem#bang-gia"
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5"
                  >
                    <Crown className="w-4 h-4" /> Nâng Cấp Lên Gói 3
                  </a>
                </div>
              </div>
            )}

            {activeTab === 'discounts' && !isDiscountLockedByPkg && (
              <div className="space-y-5 animate-in fade-in duration-300">
                {/* Header Banner */}
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center font-black shrink-0">
                        <Tag className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Chính Sách Giảm Giá & Voucher Ưu Đãi
                        </h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                          Áp dụng mã voucher ưu đãi từ CSDL SQL Server hoặc chiết khấu trực tiếp tại quầy cho đơn đặt sân.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('home')}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'}`}
                      >
                        <Home className="w-3.5 h-3.5" />
                        <span>Xem Lịch Đặt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fetchVouchers()}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border-emerald-500/30' : 'bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-800 border-emerald-300'}`}
                        title="Tải lại danh sách voucher từ CSDL"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Làm mới</span>
                      </button>
                    </div>
                  </div>

                  {/* Trạng thái đơn hàng hiện tại */}
                  <div className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    (totalPitchPrice + totalServicePrice) > 0
                      ? isDarkMode ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/90 border-emerald-300'
                      : isDarkMode ? 'bg-amber-950/30 border-amber-500/30' : 'bg-amber-50/90 border-amber-300'
                  }`}>
                    <div className="flex items-center gap-2.5 text-xs">
                      <Sparkles className={`w-4 h-4 shrink-0 ${ (totalPitchPrice + totalServicePrice) > 0 ? 'text-emerald-400' : 'text-amber-500' }`} />
                      <div>
                        {(totalPitchPrice + totalServicePrice) > 0 ? (
                          <span className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>
                            Đơn hiện tại: <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>{selectedPitches.length} sân</strong>,{' '}
                            <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>{selectedServices.length} món nước/dịch vụ</strong>. Tổng tạm tính:{' '}
                            <strong className="text-emerald-500 font-black">{(totalPitchPrice + totalServicePrice).toLocaleString('vi-VN')} VNĐ</strong>
                          </span>
                        ) : (
                          <span className={isDarkMode ? 'text-amber-300' : 'text-amber-900 font-medium'}>
                            Chưa có sân hoặc dịch vụ nào trong đơn. Bạn vẫn có thể chọn voucher trước rồi sang tab <strong>Home</strong> chọn sân!
                          </span>
                        )}
                      </div>
                    </div>

                    {appliedVoucher && (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 flex items-center gap-1 shadow-sm">
                          <Check className="w-3.5 h-3.5" /> Đã áp dụng: {appliedVoucher.ma_code} (-{discountAmount.toLocaleString('vi-VN')}đ)
                        </span>
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="text-xs text-rose-500 hover:text-rose-600 font-bold underline cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Khối nhập mã thủ công & Chiết khấu trực tiếp */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Cột 1: Nhập mã Voucher */}
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Ticket className="w-4 h-4 text-emerald-400" />
                      <h3 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Nhập Mã Voucher Khuyến Mãi
                      </h3>
                    </div>
                    <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Nhập mã giảm giá do hệ thống phát hành (VD: SOCCER247NEW, HAPPYHOUR, CUOITUAN50...)
                    </p>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={customVoucherInput}
                          onChange={(e) => setCustomVoucherInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomCode()}
                          placeholder="Nhập mã voucher..."
                          className={`w-full py-2.5 px-3 rounded-xl border text-xs font-mono font-bold uppercase transition-all outline-none ${
                            isDarkMode
                              ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white'
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCustomCode}
                        disabled={isCheckingVoucher || !customVoucherInput.trim()}
                        className={`py-2.5 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                          isCheckingVoucher || !customVoucherInput.trim()
                            ? 'opacity-50 cursor-not-allowed bg-slate-700 text-slate-400'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 active:scale-98'
                        }`}
                      >
                        {isCheckingVoucher ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang kiểm tra...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Áp Dụng</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cột 2: Chiết khấu nhanh tại quầy */}
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Percent className="w-4 h-4 text-amber-500" />
                      <h3 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Chiết Khấu Nhanh Tại Quầy POS
                      </h3>
                    </div>
                    <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Dành cho thu ngân/quản trị viên áp dụng giảm giá trực tiếp cho khách quen hoặc sự kiện đặc biệt:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[5, 10, 15, 20].map((pct) => (
                        <button
                          key={`pct_${pct}`}
                          type="button"
                          onClick={() => handleApplyQuickDiscount(pct, true)}
                          className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            appliedVoucher?.ma_code === `GIAM_${pct}%`
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-400/50'
                              : isDarkMode
                                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          -{pct}%
                        </button>
                      ))}
                      {[20000, 50000, 100000].map((amt) => (
                        <button
                          key={`amt_${amt}`}
                          type="button"
                          onClick={() => handleApplyQuickDiscount(amt, false)}
                          className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            appliedVoucher?.ma_code === `GIAM_${amt / 1000}K`
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md ring-2 ring-emerald-400/50'
                              : isDarkMode
                                ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          -{(amt / 1000)}k
                        </button>
                      ))}
                      {appliedVoucher && (
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="py-2 px-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all cursor-pointer"
                        >
                          Hủy giảm giá
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách Voucher từ CSDL SQL Server */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-emerald-400" />
                      <h3 className={`text-sm font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                        Mã Giảm Giá Khả Dụng ({voucherList.length})
                      </h3>
                    </div>
                    <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Dữ liệu thời gian thực từ CSDL
                    </span>
                  </div>

                  {voucherList.length === 0 ? (
                    <div className={`p-12 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <Ticket className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-50" />
                      <h4 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Hiện chưa có mã giảm giá nào trong CSDL
                      </h4>
                      <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Bạn có thể sử dụng các nút Chiết khấu nhanh ở trên hoặc nạp thêm mã vào bảng Khuyen_Mai.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {voucherList.map((v: any, idx: number) => {
                        const code = v.ma_code || v.ma_voucher || `VC${idx}`;
                        const isCurrent = appliedVoucher?.ma_code === code;
                        const isPercent = v.loai_giam === 'PHAN_TRAM' || Boolean(v.phan_tram_giam);
                        const discountVal = v.gia_tri_giam || v.phan_tram_giam || v.so_tien_giam || 0;
                        const minOrder = Number(v.don_toi_thieu || v.gia_tri_don_hang_toi_thieu || 0);

                        return (
                          <div
                            key={v.id || code || idx}
                            className={`p-4 rounded-2xl border flex flex-col justify-between transition-all duration-200 ${
                              isCurrent
                                ? isDarkMode
                                  ? 'bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/40 shadow-xl'
                                  : 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                                : isDarkMode
                                  ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className={`text-[11px] font-mono font-black py-0.5 px-2 rounded-lg border uppercase tracking-wider ${
                                  isCurrent
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                    : isDarkMode
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}>
                                  {code}
                                </span>
                                {isCurrent && (
                                  <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Đang dùng
                                  </span>
                                )}
                              </div>

                              <h4 className={`font-black text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {v.tieu_de || v.ten_khuyen_mai || 'Ưu Đãi Đặc Biệt'}
                              </h4>

                              <div className="flex items-baseline gap-1 my-2">
                                <span className="text-xl font-black text-amber-500">
                                  {isPercent ? `-${discountVal}%` : `-${Number(discountVal).toLocaleString('vi-VN')}đ`}
                                </span>
                                {isPercent && v.giam_toi_da && (
                                  <span className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    (Tối đa {Number(v.giam_toi_da).toLocaleString('vi-VN')}đ)
                                  </span>
                                )}
                              </div>

                              {v.mo_ta && (
                                <p className={`text-xs line-clamp-2 mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {v.mo_ta}
                                </p>
                              )}

                              <div className={`text-[11px] space-y-0.5 pt-2 border-t ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'}`}>
                                <div>• Đơn tối thiểu: <strong>{minOrder > 0 ? `${minOrder.toLocaleString('vi-VN')} VNĐ` : 'Không giới hạn'}</strong></div>
                                {v.ngay_ket_thuc && (
                                  <div>• HSD: <strong>{new Date(v.ngay_ket_thuc).toLocaleDateString('vi-VN')}</strong></div>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 pt-2">
                              {isCurrent ? (
                                <button
                                  type="button"
                                  onClick={handleRemoveVoucher}
                                  className="w-full py-2 rounded-xl text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-all cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Hủy Áp Dụng Mã Này</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleApplyVoucherFromList(v)}
                                  className={`w-full py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm ${
                                    isDarkMode
                                      ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  }`}
                                >
                                  <Tag className="w-3.5 h-3.5" />
                                  <span>Áp Dụng Cho Đơn Này</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: HÓA ĐƠN (INVOICES - CHỜ THANH TOÁN TỪ CSDL) */}
            {activeTab === 'invoices' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-black shrink-0">
                        <Receipt className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Quản Lý Hóa Đơn Chờ Thanh Toán</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Bấm vào thẻ hóa đơn để mở Khung Chi Tiết, thêm dịch vụ và thanh toán.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                        <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Hình thức:</span>
                        <select
                          value={invoicesFilterPaymentMethod}
                          onChange={(e) => setInvoicesFilterPaymentMethod(e.target.value)}
                          className="bg-transparent font-bold text-emerald-500 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                          <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                          <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                        </select>
                      </div>

                      <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
                        {pendingInvoices.length} Đơn chờ thanh toán
                      </span>
                    </div>
                  </div>
                </div>

                {pendingInvoices.length === 0 ? (
                  <div className={`p-16 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-80" />
                    <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Không có hóa đơn chờ thanh toán</h3>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Tất cả các đơn đặt sân và dịch vụ đều đã được thanh toán hoàn tất.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingInvoices.map((inv) => (
                      <div
                        key={inv.id || inv.ma_don_dat}
                        onClick={() => setSelectedInvoiceDetail(inv)}
                        className={`p-5 rounded-2xl border transition-all hover:scale-[1.01] cursor-pointer shadow-lg space-y-3 relative group select-none ${isDarkMode ? 'border-slate-800 bg-slate-900/80 hover:border-amber-500/60' : 'border-slate-200 bg-white hover:border-amber-500 shadow-sm'}`}
                      >
                        <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>#{inv.ma_don_dat || inv.id}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-500 border border-amber-500/30">
                            Chờ thanh toán
                          </span>
                        </div>

                        <div className={`space-y-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><Clock className="w-3.5 h-3.5 text-emerald-500" /> Giờ đặt / Ca:</span>
                            <strong className={`font-mono ${isDarkMode ? 'text-white' : 'text-slate-900 font-bold'}`}>{inv.gio_bat_dau} - {inv.gio_ket_thuc}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><User className="w-3.5 h-3.5 text-emerald-500" /> Khách hàng:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{inv.ten_khach_hang || 'Khách vãng lai'} {inv.so_dien_thoai ? `(${inv.so_dien_thoai})` : ''}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><LandPlot className="w-3.5 h-3.5 text-emerald-500" /> Sân:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{inv.ten_san || 'Sân bóng'}</span>
                          </div>
                        </div>

                        <div className={`pt-2.5 border-t flex items-center justify-between ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tổng tiền:</span>
                          <span className={`text-base font-black font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                            {Number(inv.tong_tien || inv.tien_san || 0).toLocaleString('vi-VN')} VNĐ
                          </span>
                        </div>

                        <div className={`text-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                          👉 Bấm để xem chi tiết & thanh toán
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: LỊCH SỬ (HISTORY - ĐỒNG BỘ CSDL SQL SERVER) */}
            {activeTab === 'history' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black shrink-0">
                        <Book className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Lịch Sử Đặt Sân Toàn Hệ Thống</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                          Hiển thị <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{filteredHistoryList.length}</strong> đơn đặt • Dữ liệu CSDL SQL Server
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={fetchHistory}
                      disabled={isLoadingHistory}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'
                        }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin text-emerald-400' : isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                      Làm mới
                    </button>
                  </div>

                  {/* Bộ lọc */}
                  <div className={`flex flex-wrap items-center gap-2 mt-4 pt-3 border-t ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Filter className="w-3.5 h-3.5 text-emerald-500" />
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Trạng thái:</span>
                      <select
                        value={historyFilterStatus}
                        onChange={(e) => setHistoryFilterStatus(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="CHUA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Chưa thanh toán</option>
                        <option value="DA_COC" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã cọc</option>
                        <option value="DA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã thanh toán</option>
                        <option value="DA_HUY" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã hủy</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Ngày:</span>
                      <input
                        type="date"
                        value={historyFilterDate}
                        onChange={(e) => setHistoryFilterDate(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer text-xs"
                      />
                      {historyFilterDate && (
                        <span className="text-emerald-400 font-bold font-mono text-xs">({formatDateDMY(historyFilterDate)})</span>
                      )}
                      {historyFilterDate && (
                        <button type="button" onClick={() => setHistoryFilterDate('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Hình thức:</span>
                      <select
                        value={historyFilterPaymentMethod}
                        onChange={(e) => setHistoryFilterPaymentMethod(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                        <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Tìm tên khách, SĐT..."
                        value={historySearchKeyword}
                        onChange={(e) => setHistorySearchKeyword(e.target.value)}
                        className="bg-transparent focus:outline-none text-xs w-32 sm:w-40 text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Danh sách lịch sử hiển thị dạng LIST (TABLE LIST VIEW) */}
                <div className={`rounded-2xl border shadow-xl backdrop-blur-xl overflow-hidden ${isDarkMode ? 'border-slate-800 bg-[#0f172a]/90' : 'border-slate-200 bg-white'
                  }`}>
                  {filteredHistoryList.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                      <AlertCircle className="w-10 h-10 text-amber-500/80 mb-1" />
                      <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>Không tìm thấy đơn đặt sân nào phù hợp với bộ lọc!</p>
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Hãy thử xóa bộ lọc trạng thái, ngày hoặc từ khóa tìm kiếm.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100/90 text-slate-800 font-bold'
                            }`}>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[200px]">Khách Hàng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Sân Bóng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Thời Gian Đá</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[130px] text-right">Tổng Tiền</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[140px] text-center">Trạng Thái</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] w-28 text-center">Thao Tác</th>
                          </tr>
                        </thead>

                        <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-200'}`}>
                          {filteredHistoryList.map((item, idx) => {
                            const maDon = item.ma_don_dat || item.id || `HD-${idx + 1}`;
                            const soTienDaTra = Number(item.so_tien_da_tra || item.tien_coc_da_tra || 0);
                            const tongTien = Number(item.tong_tien || item.tien_san || 0);
                            const rawStatus = (item.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
                            const isCancelled = rawStatus.includes('HUY');
                            const isPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                              rawStatus.includes('DA_THANH_TOAN') ||
                              rawStatus === 'HOAN_THANH' ||
                              rawStatus.includes('ĐÃ_THANH_TOÁN');
                            const isDeposit = !isPaid && (
                              (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                              rawStatus.includes('COC') ||
                              rawStatus.includes('CỌC')
                            );

                            return (
                              <tr
                                key={item.id || `${maDon}_${idx}`}
                                onClick={() => setSelectedHistoryOrder(item)}
                                className={`group transition-all cursor-pointer ${isDarkMode
                                  ? 'hover:bg-slate-800/50 active:bg-slate-800/70'
                                  : 'hover:bg-slate-50 active:bg-slate-100'
                                  }`}
                              >
                                {/* Khách hàng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                                      {item.ten_khach_hang?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                                    </div>
                                    <div className="overflow-hidden">
                                      <div className={`font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        {item.ten_khach_hang || 'Khách vãng lai'}
                                      </div>
                                      <div className={`text-[11px] font-mono mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                        <Phone className="w-2.5 h-2.5 text-emerald-500" />
                                        {item.so_dien_thoai || 'Chưa có SĐT'}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Sân bóng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5 font-bold">
                                    <LandPlot className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>
                                      {item.ten_san || 'Sân bóng'}
                                    </span>
                                  </div>
                                </td>

                                {/* Thời gian & Ngày đá */}
                                <td className="py-3 px-4">
                                  <div className={`font-mono font-bold text-xs flex items-center gap-1 ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                                    <Clock className="w-3 h-3 text-emerald-500" />
                                    <span>
                                      {(item.gio_bat_dau || '').substring(0, 5)} - {(item.gio_ket_thuc || '').substring(0, 5)}
                                    </span>
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                    <CalendarCheck className="w-2.5 h-2.5 text-slate-400" />
                                    <span>{formatDateDMY(item.ngay_da_dmy || item.ngay_da)}</span>
                                  </div>
                                </td>

                                {/* Tổng tiền */}
                                <td className="py-3 px-4 text-right">
                                  <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                    {Number(item.tong_tien || 0).toLocaleString('vi-VN')}đ
                                  </span>
                                </td>

                                {/* Trạng thái */}
                                <td className="py-3 px-4 text-center">
                                  {isCancelled ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                      ✕ Đã hủy
                                    </span>
                                  ) : isPaid ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                      ✓ Đã thanh toán
                                    </span>
                                  ) : isDeposit ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-400 border border-sky-500/30">
                                      💳 Đã cọc
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                      Chưa thanh toán
                                    </span>
                                  )}
                                </td>

                                {/* Thao tác */}
                                <td className="py-3 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedHistoryOrder(item);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer active:scale-95 shadow-sm"
                                  >
                                    <span>Chi tiết</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: HOME (LỊCH ĐẶT SÂN & BẢNG MA TRẬN KHUNG GIỜ) */}
            {activeTab === 'home' && (
              <div className="space-y-3.5 animate-in fade-in duration-300">

                {/* ================= THANH ĐIỀU HƯỚNG NGÀY & BỘ LỌC LỊCH ================= */}
                <div className={`p-3 sm:p-4 rounded-2xl border shadow-md backdrop-blur-xl transition-all ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">

                    {/* Cụm Điều hướng Ngày */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={`flex items-center rounded-xl border p-1 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                        <button
                          type="button"
                          onClick={handlePrevDay}
                          disabled={formatDateToISO(currentDate) <= formatDateToISO(new Date())}
                          className={`p-1.5 rounded-lg transition-colors ${formatDateToISO(currentDate) <= formatDateToISO(new Date())
                            ? 'opacity-30 cursor-not-allowed text-slate-600'
                            : 'hover:bg-emerald-500 hover:text-slate-950 text-slate-300 cursor-pointer'
                            }`}
                          title={formatDateToISO(currentDate) <= formatDateToISO(new Date()) ? 'Không thể lùi về ngày quá khứ' : 'Xem ngày hôm trước'}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleClearOrder();
                            setCurrentDate(new Date());
                          }}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                            : isDarkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                            }`}
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={handleNextDay}
                          className="p-1.5 rounded-lg hover:bg-emerald-500 hover:text-slate-950 text-slate-300 transition-colors cursor-pointer"
                          title="Xem ngày tiếp theo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Ngày xem hiện tại & Picker ngày trực tiếp (Chặn chọn ngày quá khứ) */}
                      <div className="relative flex items-center">
                        <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-all ${isDarkMode
                          ? 'bg-slate-900/90 border-slate-700/80 text-emerald-400 hover:border-emerald-500 hover:bg-slate-800/80'
                          : 'bg-white border-slate-300 text-emerald-700 hover:border-emerald-500 hover:bg-slate-50 shadow-sm'
                          }`}
                          title="Nhấp để chọn ngày bất kỳ trên lịch"
                        >
                          <CalendarIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{formatVietnameseDate(currentDate)}</span>
                          <input
                            type="date"
                            min={formatDateToISO(new Date())}
                            value={formattedDateISO}
                            onChange={(e) => {
                              if (e.target.value) {
                                handleClearOrder();
                                const selected = new Date(e.target.value + 'T00:00:00');
                                const now = new Date();
                                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                                if (selected < today) {
                                  setCurrentDate(now);
                                } else {
                                  setCurrentDate(selected);
                                }
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Cụm Bộ Lọc Cơ Sở, Loại Sân, Sân & Tùy Chọn Xem */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* 0. Lọc Cơ sở Sân (Đa chủ sân / Multi-Tenant) */}
                      <div className="relative" ref={filterCoSoRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterCoSoOpen((prev) => !prev);
                            setIsFilterLoaiSanOpen(false);
                            setIsFilterSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            selectedCoSoId !== 'ALL'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 ring-2 ring-amber-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <span className="text-sm">📍</span>
                          <span className="max-w-[150px] truncate">{currentCoSoName}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterCoSoOpen ? 'rotate-180 text-amber-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Cơ sở */}
                        {isFilterCoSoOpen && (
                          <div className={`absolute left-0 mt-2 w-72 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-amber-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn Cơ Sở Sân</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-amber-500/10 text-amber-400 font-bold">
                                {coSoList.length} cơ sở
                              </span>
                            </div>

                            {/* Option: Tất cả cơ sở */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCoSoId('ALL');
                                setIsFilterCoSoOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                selectedCoSoId === 'ALL'
                                  ? 'bg-amber-500/15 text-amber-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">🏢</span>
                                <span>Tất cả cơ sở</span>
                              </div>
                              {selectedCoSoId === 'ALL' && <Check className="w-3.5 h-3.5 text-amber-400" />}
                            </button>

                            {/* Danh sách các cơ sở */}
                            <div className="space-y-0.5 mt-0.5 max-h-60 overflow-y-auto">
                              {coSoList.map((cs) => {
                                const isSelected = selectedCoSoId === cs.id;
                                return (
                                  <button
                                    key={cs.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCoSoId(cs.id);
                                      setIsFilterCoSoOpen(false);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                                      isSelected
                                        ? 'bg-amber-500/15 text-amber-400 font-black'
                                        : isDarkMode
                                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                  >
                                    <div className="flex flex-col min-w-0 pr-2">
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="text-sm">📍</span>
                                        <span className="truncate">{cs.ten_co_so}</span>
                                      </div>
                                      <span className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                                        {cs.dia_chi}
                                      </span>
                                    </div>
                                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 1. Lọc loại sân (Custom Dropdown Đổ Xuống Đẹp Mắt) */}
                      <div className="relative" ref={filterLoaiSanRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterLoaiSanOpen((prev) => !prev);
                            setIsFilterSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            filterLoaiSan !== 'ALL'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 ring-2 ring-emerald-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <Filter className={`w-3.5 h-3.5 ${filterLoaiSan !== 'ALL' ? 'text-emerald-400' : 'text-slate-400'}`} />
                          <span>{filterLoaiSan === 'ALL' ? 'Tất cả loại sân' : filterLoaiSan}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterLoaiSanOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Loại Sân */}
                        {isFilterLoaiSanOpen && (
                          <div className={`absolute left-0 mt-2 w-56 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-emerald-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn loại sân</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
                                {loaiSanList.length} loại
                              </span>
                            </div>

                            {/* Option: Tất cả loại sân */}
                            <button
                              type="button"
                              onClick={() => {
                                setFilterLoaiSan('ALL');
                                setIsFilterLoaiSanOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                filterLoaiSan === 'ALL'
                                  ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">🏟️</span>
                                <span>Tất cả loại sân</span>
                              </div>
                              {filterLoaiSan === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                            </button>

                            {/* Danh sách các loại sân từ CSDL */}
                            <div className="space-y-0.5 mt-0.5 max-h-56 overflow-y-auto">
                              {loaiSanList.map((ls) => {
                                const isSelected = filterLoaiSan === ls.ten_loai;
                                const pitchCount = sanBongList.filter((s) => s.ten_loai === ls.ten_loai).length;
                                const emoji = ls.ten_loai?.toLowerCase().includes('cầu lông')
                                  ? '🏸'
                                  : ls.ten_loai?.toLowerCase().includes('pickleball') || ls.ten_loai?.toLowerCase().includes('bóng bàn')
                                    ? '🏓'
                                    : '⚽';

                                return (
                                  <button
                                    key={ls.id}
                                    type="button"
                                    onClick={() => {
                                      setFilterLoaiSan(ls.ten_loai);
                                      setIsFilterLoaiSanOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                      isSelected
                                        ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                        : isDarkMode
                                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="text-base">{emoji}</span>
                                      <span>{ls.ten_loai}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                                        isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                                      }`}>
                                        {pitchCount} sân
                                      </span>
                                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 2. Lọc cụ thể từng sân (Custom Dropdown Đổ Xuống Đẹp Mắt) */}
                      <div className="relative" ref={filterSanRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterSanOpen((prev) => !prev);
                            setIsFilterLoaiSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            filterSanId !== 'ALL'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 ring-2 ring-emerald-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <SlidersHorizontal className={`w-3.5 h-3.5 ${filterSanId !== 'ALL' ? 'text-emerald-400' : 'text-slate-400'}`} />
                          <span>
                            {filterSanId === 'ALL'
                              ? `Tất cả sân (${sanBongList.length})`
                              : (sanBongList.find((s) => String(s.id) === filterSanId)?.ten_san || 'Đã chọn sân')}
                          </span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterSanOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Từng Sân */}
                        {isFilterSanOpen && (
                          <div className={`absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-emerald-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn sân thi đấu</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
                                {sanBongList.length} sân
                              </span>
                            </div>

                            {/* Option: Tất cả sân */}
                            <button
                              type="button"
                              onClick={() => {
                                setFilterSanId('ALL');
                                setIsFilterSanOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                filterSanId === 'ALL'
                                  ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">📋</span>
                                <span>Tất cả sân ({sanBongList.length})</span>
                              </div>
                              {filterSanId === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                            </button>

                            {/* Danh sách từng sân từ CSDL */}
                            <div className="space-y-0.5 mt-0.5 max-h-64 overflow-y-auto pr-0.5">
                              {sanBongList
                                .filter((san) => filterLoaiSan === 'ALL' || san.ten_loai === filterLoaiSan)
                                .map((san) => {
                                  const isSelected = filterSanId === String(san.id);
                                  const emoji = san.ten_loai?.toLowerCase().includes('cầu lông')
                                    ? '🏸'
                                    : san.ten_loai?.toLowerCase().includes('pickleball') || san.ten_loai?.toLowerCase().includes('bóng bàn')
                                      ? '🏓'
                                      : '⚽';

                                  return (
                                    <button
                                      key={san.id}
                                      type="button"
                                      onClick={() => {
                                        setFilterSanId(String(san.id));
                                        setIsFilterSanOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                          : isDarkMode
                                            ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-base shrink-0">{emoji}</span>
                                        <div className="text-left truncate">
                                          <div className="truncate font-bold">{san.ten_san}</div>
                                          <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                            {san.ten_loai}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                        {san.gia_mac_dinh && (
                                          <span className="text-[10px] font-mono text-emerald-500 font-bold">
                                            {Number(san.gia_mac_dinh).toLocaleString('vi-VN')}đ/h
                                          </span>
                                        )}
                                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                      </div>
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Nút thu gọn / mở rộng cột Order bên phải để xem toàn màn hình lịch */}
                      <button
                        type="button"
                        onClick={() => setIsOrderSidebarCollapsed(!isOrderSidebarCollapsed)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${isOrderSidebarCollapsed
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : isDarkMode
                            ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm'
                          }`}
                        title={isOrderSidebarCollapsed ? 'Hiển thị cột Order' : 'Thu gọn cột Order để xem lịch toàn màn hình'}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isOrderSidebarCollapsed ? 'Hiện Order' : 'Mở rộng lịch'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Chú thích màu sắc trạng thái (Legend) - Không còn ca đã qua */}
                  <div className={`flex flex-wrap items-center gap-3.5 text-[11px] font-bold pt-2.5 mt-2.5 border-t ${isDarkMode ? 'text-slate-400 border-slate-800/60' : 'text-slate-700 border-slate-200'}`}>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-400/50" />
                      <span className={isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}>Trống (Khả dụng)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-400 ring-2 ring-emerald-500 shadow-sm" />
                      <span className={isDarkMode ? 'text-emerald-400 font-extrabold' : 'text-teal-700 font-black'}>Đã chọn (Giỏ POS)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
                      <span className={isDarkMode ? 'text-rose-300' : 'text-rose-700 font-bold'}>Đã Đặt / Có Khách</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shadow-sm shadow-amber-400/50" />
                      <span className={isDarkMode ? 'text-amber-300' : 'text-amber-800 font-bold'}>Đang Giữ Chỗ</span>
                    </div>
                  </div>
                </div>

                {/* ================= BẢNG MA TRẬN LỊCH ĐẶT SÂN ================= */}
                <div className={`overflow-x-auto rounded-2xl border shadow-2xl custom-scrollbar transition-all ${isDarkMode ? 'border-slate-800 bg-[#0c1322]' : 'border-slate-200 bg-white'}`}>
                  {isLoadingData ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                      <p className="text-xs font-bold">Đang tải dữ liệu lịch đặt sân từ CSDL SQL Server...</p>
                    </div>
                  ) : filteredSanList.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                      <p className="text-sm font-bold">Không tìm thấy sân bóng nào phù hợp với bộ lọc!</p>
                    </div>
                  ) : availableTimeSlots.length === 0 ? (
                    <div className={`p-14 text-center rounded-2xl border border-dashed m-4 ${isDarkMode ? 'border-slate-800 bg-slate-900/30 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-600'}`}>
                      <Clock className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
                      <p className="text-sm font-bold">
                        Tất cả các khung giờ trong ngày hôm nay đã kết thúc hoặc không còn khả dụng.
                      </p>
                      <button
                        type="button"
                        onClick={handleNextDay}
                        className="mt-3 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer hover:bg-emerald-400 transition-colors shadow-md shadow-emerald-500/20"
                      >
                        Xem lịch ngày tiếp theo ➔
                      </button>
                    </div>
                  ) : filteredSanList.length === 1 ? (
                    /* GIAO DIỆN 1 SÂN: GRID TIỆN LỢI */
                    (() => {
                      const san = filteredSanList[0];
                      const now = new Date();
                      const todayDateStr = formatDateToISO(now);
                      const isToday = formattedDateISO === todayDateStr;
                      const isPastDate = formattedDateISO < todayDateStr;
                      const currentMinutes = now.getHours() * 60 + now.getMinutes();

                      return (
                        <div className="p-4 sm:p-5 space-y-4">
                          {/* Banner Thông Tin Sân Đã Chọn */}
                          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="flex items-center gap-3.5">
                              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/25 shrink-0">
                                <LandPlot className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className={`text-base sm:text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {san.ten_san}
                                  </h3>
                                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    {san.ten_loai || 'Sân bóng'}
                                  </span>
                                </div>
                                <div className={`text-xs mt-0.5 flex flex-wrap items-center gap-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                                  <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {Number(san.don_gia_phut * 60).toLocaleString('vi-VN')}đ / giờ
                                  </span>
                                  <span>•</span>
                                  <span>Ngày: <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatVietnameseDate(currentDate)}</strong></span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setFilterSanId('ALL');
                                setFilterLoaiSan('ALL');
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${isDarkMode ? 'text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 border-slate-700' : 'text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-100 border-slate-200'}`}
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Xem tất cả sân</span>
                            </button>
                          </div>

                          {/* Grid khung giờ gọn gàng */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                            {availableTimeSlots.map((slot) => {
                              const slotKey = `${san.id}_${slot.start}`;
                              const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
                              const slotData = gridSlots[slotKey];
                              const slotIdInCart = `pitch_${san.id}_${slot.start}`;
                              const isSelectedInCart = selectedSlots.some((s) => s.id === slotIdInCart);
                              const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isSelectedInCart;

                              const findMatchingOrder = (list: any[]) => list.find((b) => {
                                const bNgay = (b.ngay_da || '').substring(0, 10);
                                if (bNgay !== formattedDateISO) return false;
                                if (['DA_HUY', 'Đã hủy', 'HOAN_THANH', 'Hoàn thành', 'KET_THUC', 'Kết thúc'].includes(b.trang_thai)) return false;
                                if ((b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN') && String(b.ghi_chu || '').includes('PayOS')) return false;
                                const matchSan = (b.ma_san && b.ma_san === san.id) ||
                                  (b.ten_san && (b.ten_san.includes(san.ten_san) || san.ten_san.includes(b.ten_san)));
                                if (!matchSan) return false;
                                const bStart = (b.gio_bat_dau || '').substring(0, 5);
                                const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
                                return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
                              });

                              const matchedOrder =
                                findMatchingOrder([...rawBookings, ...historyBookings]) ||
                                findMatchingOrder(syncOrders);

                              const orderStatus = String(matchedOrder?.trang_thai || slotData?.trang_thai || '').toLowerCase();
                              const isHolding = matchedOrder && (
                                orderStatus.includes('cho_thanh_toan') || orderStatus.includes('chờ thanh toán') ||
                                orderStatus.includes('luu_don') || orderStatus.includes('pending')
                              );
                              const confirmedList = ['dang_da', 'da_vao_san', 'cho_vao_san', 'da_thanh_toan', 'thanh_toan', 'đã thanh toán', 'da_coc', 'đã cọc', 'da_dat', 'đã đặt', 'da_chot', 'đã chốt'];
                              const isConfirmedOrder = matchedOrder && confirmedList.some((s) => orderStatus.includes(s));
                              const isFullyBooked = !isHolding && (
                                (slotData && slotData.trang_thai === 'DA_CHOT') || isConfirmedOrder
                              );

                              const [sH, sM] = slot.start.split(':').map(Number);
                              const slotStartMin = sH * 60 + (sM || 0);
                              const isPastTime = isPastDate || (isToday && slotStartMin < currentMinutes);

                              const customerNameDisplay =
                                slotData?.ten_khach_hang ||
                                matchedOrder?.ten_khach_hang ||
                                (slotData?.ma_don_dat ? `Đơn #${slotData.ma_don_dat}` : '') ||
                                (matchedOrder?.ma_don_dat ? `Đơn #${matchedOrder.ma_don_dat}` : '') ||
                                'Có khách';

                              if (isFullyBooked) {
                                return (
                                  <button
                                    key={slot.start}
                                    type="button"
                                    onClick={() => {
                                      if (slotData) setSelectedSlotDetail({ san, slot, slotData });
                                      else if (matchedOrder) setSelectedInvoiceDetail(matchedOrder as any);
                                    }}
                                    className="w-full h-16 p-2 rounded-xl border border-rose-500/70 bg-gradient-to-b from-[#2d0f18] to-[#1c080e] hover:border-rose-400 flex flex-col items-center justify-center gap-0.5 shadow-md shadow-rose-950/40 hover:scale-[1.02] transition-all cursor-pointer select-none text-center"
                                    title={`Đã đặt: ${customerNameDisplay} (${slot.start} - ${slot.end})`}
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black uppercase text-rose-300">
                                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                      <span>ĐÃ ĐẶT</span>
                                    </div>
                                  </button>
                                );
                              }

                              if (isHolding) {
                                return (
                                  <div
                                    key={slot.start}
                                    onClick={() => matchedOrder && setSelectedInvoiceDetail(matchedOrder as any)}
                                    className="w-full h-16 p-2 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 select-none cursor-pointer transition-all shadow-md hover:scale-[1.02]"
                                    title={`Đang giữ chỗ: ${customerNameDisplay} | ${slot.label}`}
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black text-amber-300 uppercase">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                      <span>GIỮ CHỖ</span>
                                    </div>
                                    <span className="text-[10px] text-amber-200/90 font-medium truncate max-w-full px-1">
                                      {customerNameDisplay}
                                    </span>
                                    <span className="text-[9px] text-amber-400/80 font-mono">{slot.label}</span>
                                  </div>
                                );
                              }

                              if (isSelectedInCart) {
                                return (
                                  <button
                                    key={slot.start}
                                    type="button"
                                    onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                    className="w-full h-16 p-2 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 flex flex-col items-center justify-center gap-0.5 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400/50 scale-[1.02] transition-all cursor-pointer select-none text-center"
                                    title="Bấm để bỏ chọn khỏi giỏ hàng POS"
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black uppercase">
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                      <span>ĐÃ CHỌN</span>
                                    </div>
                                    <span className="text-[10px] font-mono font-black">{slot.label}</span>
                                  </button>
                                );
                              }

                              if (isLockedByOther) {
                                return (
                                  <div
                                    key={slot.start}
                                    className="w-full h-16 p-2 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-80"
                                    title={`Đang có khách giữ chỗ tạm thời (${slot.label})`}
                                  >
                                    <span className="text-xs font-black text-amber-400 uppercase">TẠM KHÓA</span>
                                    <span className="text-[9px] text-amber-300/80 font-mono">{slot.label}</span>
                                  </div>
                                );
                              }

                              // Trạng thái Trống (Khả dụng)
                              return (
                                <button
                                  key={slot.start}
                                  type="button"
                                  onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                  className="w-full h-16 p-2 rounded-xl border border-emerald-500/40 bg-gradient-to-b from-[#0b241c]/70 to-[#061712]/70 hover:from-[#0e2e24] hover:to-[#081e17] hover:border-emerald-400 hover:scale-[1.02] shadow-sm flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer select-none text-center group"
                                  title={`Trống: Bấm để chọn ca ${slot.start} - ${slot.end}`}
                                >
                                  <span className="text-xs font-black uppercase tracking-wide text-emerald-400 group-hover:text-emerald-300">
                                    TRỐNG
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-mono font-bold text-teal-300">
                                      {slot.label}
                                    </span>
                                    <span className="text-[9px] font-mono text-emerald-400/80">
                                      • {Math.round(san.don_gia_phut * 30 / 1000)}k
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    /* ================= MA TRẬN NHIỀU SÂN CHUẨN ĐẸP VỚI CỘT STICKY KHÔNG TRÀN ================= */
                    <table className="w-full text-left border-separate border-spacing-0">
                      <thead>
                        <tr>
                          {/* CỘT CỐ ĐỊNH: SÂN BÓNG */}
                          <th className={`px-2.5 py-2 text-xs font-black uppercase tracking-wider w-32 min-w-[124px] lg:w-36 lg:min-w-[138px] sticky left-0 z-20 border-b border-r ${isDarkMode
                            ? 'bg-[#0f172a] text-slate-200 border-slate-800 shadow-[4px_0_12px_rgba(0,0,0,0.5)]'
                            : 'bg-slate-100 text-slate-800 border-slate-200 shadow-[4px_0_8px_rgba(0,0,0,0.08)]'
                            }`}>
                            <div className="flex items-center gap-1.5">
                              <LandPlot className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="truncate">Sân Bóng</span>
                            </div>
                          </th>

                          {/* CÁC CỘT KHUNG GIỜ */}
                          {availableTimeSlots.map((slot) => (
                            <th
                              key={slot.start}
                              className={`p-2 text-center border-b border-l w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] ${isDarkMode ? 'bg-[#0e1626] border-slate-800/80' : 'bg-slate-100 border-slate-200'
                                }`}
                            >
                              <div className={`text-xs font-black font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {slot.label}
                              </div>
                              <div className={`text-[10px] font-mono mt-0.5 font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                {slot.start} - {slot.end}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSanList.map((san) => {
                          const now = new Date();
                          const todayDateStr = formatDateToISO(now);
                          const isToday = formattedDateISO === todayDateStr;
                          const isPastDate = formattedDateISO < todayDateStr;
                          const currentMinutes = now.getHours() * 60 + now.getMinutes();

                          return (
                            <tr
                              key={san.id}
                              className={isDarkMode ? 'hover:bg-slate-800/30 transition-colors' : 'hover:bg-slate-50 transition-colors'}
                            >
                              {/* CỘT TÊN SÂN CỐ ĐỊNH (STICKY LEFT CÓ SOLID BACKGROUND & BORDER ĐẬM) */}
                              <td className={`px-2.5 py-2 w-32 min-w-[124px] lg:w-36 lg:min-w-[138px] sticky left-0 z-10 border-b border-r align-middle ${isDarkMode
                                ? 'bg-[#0f172a] border-slate-800 shadow-[4px_0_12px_rgba(0,0,0,0.5)]'
                                : 'bg-slate-50 border-slate-200 shadow-[4px_0_8px_rgba(0,0,0,0.08)]'
                                }`}>
                                <div className="flex items-center gap-1.5" title={san.ten_san}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${san.trang_thai === 'SAN_SANG' ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-amber-400'}`} />
                                  <span className={`font-black text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {san.ten_san}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 mt-0.5 pl-3.5 flex-wrap">
                                  <span className={`text-[8.5px] font-bold px-1 py-0.2 rounded border leading-tight ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-700 bg-emerald-50 border-emerald-300'}`}>
                                    {san.ten_loai || 'Sân bóng'}
                                  </span>
                                  <span className={`text-[9.5px] font-mono font-bold leading-tight ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                    {Number(san.don_gia_phut * 60).toLocaleString('vi-VN')}đ/h
                                  </span>
                                </div>
                              </td>

                              {/* CÁC Ô KHUNG GIỜ CỦA SÂN */}
                              {availableTimeSlots.map((slot) => {
                                const slotKey = `${san.id}_${slot.start}`;
                                const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
                                const slotData = gridSlots[slotKey];
                                const slotIdInCart = `pitch_${san.id}_${slot.start}`;
                                const isSelectedInCart = selectedSlots.some((s) => s.id === slotIdInCart);
                                const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isSelectedInCart;

                                const findMatchingOrder2 = (list: any[]) => list.find((b) => {
                                  const bNgay = (b.ngay_da || '').substring(0, 10);
                                  if (bNgay !== formattedDateISO) return false;
                                  if (['DA_HUY', 'Đã hủy', 'HOAN_THANH', 'Hoàn thành', 'KET_THUC', 'Kết thúc'].includes(b.trang_thai)) return false;
                                  if ((b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN') && String(b.ghi_chu || '').includes('PayOS')) return false;
                                  const matchSan = (b.ma_san && b.ma_san === san.id) ||
                                    (b.ten_san && (b.ten_san.includes(san.ten_san) || san.ten_san.includes(b.ten_san)));
                                  if (!matchSan) return false;
                                  const bStart = (b.gio_bat_dau || '').substring(0, 5);
                                  const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
                                  return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
                                });

                                const matchedOrder2 =
                                  findMatchingOrder2([...rawBookings, ...historyBookings]) ||
                                  findMatchingOrder2(syncOrders);

                                const orderStatus2 = String(matchedOrder2?.trang_thai || slotData?.trang_thai || '').toLowerCase();
                                const isHolding2 = matchedOrder2 && (
                                  orderStatus2.includes('cho_thanh_toan') || orderStatus2.includes('chờ thanh toán') ||
                                  orderStatus2.includes('luu_don') || orderStatus2.includes('pending')
                                );
                                const confirmedList2 = ['dang_da', 'da_vao_san', 'cho_vao_san', 'da_thanh_toan', 'thanh_toan', 'đã thanh toán', 'da_coc', 'đã cọc', 'da_dat', 'đã đặt', 'da_chot', 'đã chốt'];
                                const isConfirmedOrder2 = matchedOrder2 && confirmedList2.some((s) => orderStatus2.includes(s));
                                const isFullyBooked2 = !isHolding2 && (
                                  (slotData && slotData.trang_thai === 'DA_CHOT') || isConfirmedOrder2
                                );

                                const [sH, sM] = slot.start.split(':').map(Number);
                                const slotStartMin = sH * 60 + (sM || 0);
                                const isPastTime = isPastDate || (isToday && slotStartMin < currentMinutes);

                                const customerNameDisplay =
                                  slotData?.ten_khach_hang ||
                                  matchedOrder2?.ten_khach_hang ||
                                  (slotData?.ma_don_dat ? `Đơn #${slotData.ma_don_dat}` : '') ||
                                  (matchedOrder2?.ma_don_dat ? `Đơn #${matchedOrder2.ma_don_dat}` : '') ||
                                  'Có khách';

                                return (
                                  <td
                                    key={slot.start}
                                    className={`p-1.5 border-b border-l text-center w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] transition-colors ${isDarkMode ? 'border-slate-800/60 bg-[#0b111e]/60' : 'border-slate-200 bg-white'
                                      }`}
                                  >
                                    {isFullyBooked2 ? (
                                      // TRẠNG THÁI: ĐÃ ĐẶT (ĐỎ ĐẸP + HIỆN TÊN KHÁCH)
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (slotData) setSelectedSlotDetail({ san, slot, slotData });
                                          else if (matchedOrder2) setSelectedInvoiceDetail(matchedOrder2 as any);
                                        }}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-rose-500/70 bg-gradient-to-b from-[#2d0f18] to-[#1c080e] hover:border-rose-400 flex flex-col items-center justify-center gap-0.5 shadow-md shadow-rose-950/40 hover:scale-[1.03] transition-all cursor-pointer select-none text-center group"
                                        title={`Đã đặt: ${customerNameDisplay} (${slot.start} - ${slot.end})`}
                                      >
                                        <div className="flex items-center gap-1 text-[10px] lg:text-xs font-black uppercase text-rose-300">
                                          <XCircle className="w-3 h-3 text-rose-400 shrink-0" />
                                          <span>ĐÃ ĐẶT</span>
                                        </div>
                                      </button>
                                    ) : isHolding2 ? (
                                      // TRẠNG THÁI: GIỮ CHỖ (VÀNG + HIỆN TÊN KHÁCH)
                                      <div
                                        onClick={() => matchedOrder2 && setSelectedInvoiceDetail(matchedOrder2 as any)}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 select-none cursor-pointer transition-all shadow-md hover:scale-[1.02]"
                                        title={`Đang giữ chỗ: ${customerNameDisplay} | ${slot.label}`}
                                      >
                                        <div className="flex items-center gap-1 text-[10px] lg:text-xs font-black text-amber-300 uppercase">
                                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                          <span>GIỮ CHỖ</span>
                                        </div>
                                        <span className="text-[10px] text-amber-200/90 font-medium truncate max-w-full px-1">
                                          {customerNameDisplay}
                                        </span>
                                      </div>
                                    ) : isSelectedInCart ? (
                                      // TRẠNG THÁI: TRONG GIỎ HÀNG POS
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 flex flex-col items-center justify-center gap-0.5 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400/50 scale-[1.03] transition-all cursor-pointer select-none text-center font-black"
                                        title="Bấm để bỏ chọn khỏi giỏ hàng POS"
                                      >
                                        <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-wide">
                                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                                          <span>ĐÃ CHỌN</span>
                                        </div>
                                        <span className="text-[9px] font-mono font-bold opacity-90">Giỏ POS</span>
                                      </button>
                                    ) : isLockedByOther ? (
                                      // GIỮ CHỖ REALTIME (Socket.IO)
                                      <div
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-80"
                                        title={`Đang có khách giữ chỗ tạm thời (${slot.label})`}
                                      >
                                        <span className="text-[10px] font-black text-amber-400 uppercase">TẠM KHÓA</span>
                                        <span className="text-[9px] text-amber-300/80 font-mono">{slot.label}</span>
                                      </div>
                                    ) : (
                                      // TRẠNG THÁI: TRỐNG (XANH LÁ HIỆN ĐẠI + GIÁ TIỀN GỌN GÀNG)
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-emerald-500/40 bg-gradient-to-b from-[#0b241c]/70 to-[#061712]/70 hover:from-[#0e2e24] hover:to-[#081e17] hover:border-emerald-400 hover:scale-[1.03] shadow-sm hover:shadow-emerald-950/40 flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer select-none text-center group"
                                        title={`Trống: Bấm để chọn ${san.ten_san} ca ${slot.start} - ${slot.end}`}
                                      >
                                        <span className="text-[11px] font-black uppercase tracking-wide text-emerald-400 group-hover:text-emerald-300">
                                          TRỐNG
                                        </span>
                                        <span className="text-[9px] font-mono text-teal-300/80">
                                          {Math.round(san.don_gia_phut * 30 / 1000)}k
                                        </span>
                                      </button>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

              </div>
            )}

          </main>

          {/* ----------------- CỘT PHẢI (CO GIÃN / RESIZABLE) - CHỈ HIỂN THỊ Ở TAB HOME, DỊCH VỤ & GIẢM GIÁ ----------------- */}
          {(activeTab === 'home' || activeTab === 'services' || activeTab === 'discounts') && (
            <>
              {!isOrderSidebarCollapsed ? (
                <aside
                  style={{ width: `${orderSidebarWidth}px` }}
                  className={`h-full border-l flex flex-col justify-between p-2.5 sm:p-3 select-none shadow-2xl z-30 shrink-0 relative transition-[width] duration-75 overflow-hidden ${isDarkMode ? 'bg-[#0f172a] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
                    }`}
                >
                  {/* THANH KÉO CO GIÃN CHIỀU RỘNG (RESIZE HANDLE) */}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsResizingSidebar(true);
                    }}
                    className="absolute top-0 -left-1.5 bottom-0 w-3 cursor-col-resize z-40 hover:bg-emerald-500/40 active:bg-emerald-500/60 transition-colors group flex items-center justify-center select-none"
                    title="Kéo chuột sang trái để mở rộng, kéo sang phải để thu nhỏ cột Order"
                  >
                    <div className="w-1 h-12 rounded-full bg-slate-600/80 group-hover:bg-emerald-400 group-active:bg-emerald-300 transition-colors shadow-sm" />

                    {/* Nút bấm nhanh thu gọn cột Order */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsOrderSidebarCollapsed(true);
                      }}
                      className={`absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-11 rounded-l-xl border-y border-l hover:border-emerald-500 hover:text-white hover:bg-emerald-600 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      title="Thu gọn cột Order"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 1. Header Order Sidebar */}
                  <div className={`flex items-center justify-between pb-3 border-b mb-2.5 shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black shadow-inner ${isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`font-extrabold text-sm tracking-wide leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>
                          Thông tin Order
                        </h3>
                        <p className={`text-[10px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>POS Quầy Thu Ngân</p>
                      </div>
                    </div>

                    {(selectedPitches.length > 0 || selectedServices.length > 0 || customerName) && (
                      <button
                        type="button"
                        onClick={handleClearOrder}
                        className={`text-[11px] px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors cursor-pointer border ${isDarkMode ? 'text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20' : 'text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'}`}
                        title="Xóa toàn bộ thông tin đơn hiện tại"
                      >
                        <Trash2 className="w-3 h-3" /> Xóa hết
                      </button>
                    )}
                  </div>

                  {/* 2. Scrollable Body: Danh sách sân + Dịch vụ + Form khách + Phương thức thanh toán */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0 custom-scrollbar text-xs">

                    {/* --- A. KHỐI SÂN BÓNG ĐÃ CHỌN --- */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-0.5">
                        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                          <LandPlot className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} /> Sân đã chọn ({selectedPitches.length})
                        </span>
                        <span className={`text-xs font-mono font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {totalPitchPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      {selectedPitches.length === 0 ? (
                        selectedServices.length > 0 ? (
                          <div className={`p-3 rounded-2xl border text-center space-y-1 ${isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40' : 'bg-emerald-50 border-emerald-300 shadow-sm'}`}>
                            <div className={`flex items-center justify-center gap-1.5 font-black text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-800'}`}>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>🥤 ĐƠN BÁN LẺ DỊCH VỤ TẠI QUẦY</span>
                            </div>
                            <p className={`text-[10px] leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                              Đơn bán tại quầy không đặt sân. Bấm <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>THANH TOÁN LẺ</strong> để thu tiền.
                            </p>
                          </div>
                        ) : (
                          <div className={`p-3 rounded-2xl border text-center space-y-1 ${isDarkMode ? 'bg-slate-900/60 border-slate-700/60' : 'bg-slate-50 border-slate-200 shadow-sm'}`}>
                            <div className={`flex items-center justify-center gap-1.5 font-bold text-xs ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-black'}`}>
                              <Clock className="w-3.5 h-3.5" />
                              <span>Chưa chọn sân & giờ đá</span>
                            </div>
                            <p className={`text-[10.5px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              Nhấn vào ô giờ trống trên bảng lịch để chọn sân, hoặc sang tab <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Dịch vụ</strong> để bán lẻ nước tại quầy.
                            </p>
                          </div>
                        )
                      ) : (
                        <div className="space-y-2.5">
                          {selectedPitches.map((item, pIdx) => {
                            const isMainLoadedPitch = Boolean(loadedBookingState && pIdx === 0);
                            const maxAvail = getNextBookingStartTime(item.pitch.id, item.startTime, editingInvoiceId);
                            const hasNextBooking = maxAvail !== '23:59';

                            return (
                              <div
                                key={`${item.pitch.id}-${pIdx}`}
                                className={`p-2.5 rounded-2xl border space-y-2 shadow-md transition-all ${isDarkMode ? 'bg-slate-900/95 border-emerald-500/50 shadow-emerald-950/20' : 'bg-slate-50/90 border-emerald-400 shadow-sm'
                                  }`}
                              >
                                {/* Tên sân + Loại + Huy hiệu / Nút xóa */}
                                <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-700/80' : 'border-slate-200'}`}>
                                  <div className="flex items-center gap-1.5 overflow-hidden">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                    <span className={`font-black text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.pitch.ten_san}</span>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-800 bg-emerald-100 border-emerald-300'}`}>
                                      {item.pitch.ten_loai || 'Sân bóng'}
                                    </span>
                                  </div>

                                  {isMainLoadedPitch ? (
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0 border ${isDarkMode ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' : 'text-amber-800 bg-amber-100 border-amber-300 font-extrabold'}`}>
                                      <Clock className="w-2.5 h-2.5" /> Sân hiện tại
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-emerald-800 bg-emerald-100 border-emerald-300 font-bold'}`}>
                                        + Sân đá tiếp
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemovePitch(item.pitch.id)}
                                        className="text-rose-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                                        title="Xóa sân này khỏi đơn"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Ô nhập/chọn Giờ bắt đầu & Giờ kết thúc bất kỳ chuẩn 24h */}
                                 <PitchTimeInputs
                                   item={item}
                                   isMainLoadedPitch={isMainLoadedPitch}
                                   maxAvail={maxAvail}
                                   isDarkMode={isDarkMode}
                                   onUpdatePitchTime={handleUpdatePitchTime}
                                   showToast={showToast}
                                   calculateMinutesDiff={calculateMinutesDiff}
                                   addMinutesToTimeStr={addMinutesToTimeStr}
                                 />

                                 {/* Nút Thêm Giờ Đá Nhanh (+15p, +30p, +60p) */}
                                <div className="flex items-center gap-1.5 pt-1">
                                  <span className={`text-[9px] font-bold flex items-center gap-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                    <Clock className="w-2.5 h-2.5 text-amber-500" /> +Giờ đá:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 15)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 15 phút"
                                  >
                                    +15p
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 30)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 30 phút"
                                  >
                                    +30p
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 60)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 60 phút (1 tiếng)"
                                  >
                                    +60p
                                  </button>
                                </div>

                                {/* Thông báo tình trạng lịch trống */}
                                {isMainLoadedPitch && (
                                  <div className={`text-[9.5px] font-mono px-2 py-1 rounded-lg border flex items-center justify-between ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>Trống đến:</span>
                                    <span className={`font-bold ${hasNextBooking ? (isDarkMode ? 'text-amber-400' : 'text-amber-700') : (isDarkMode ? 'text-emerald-400' : 'text-emerald-700')}`}>
                                      {hasNextBooking ? `${maxAvail} (Có khách sau đó)` : 'Cả ngày (Không giới hạn)'}
                                    </span>
                                  </div>
                                )}

                                {/* Thời lượng & Tiền sân tính tự động */}
                                <div className={`flex items-center justify-between pt-1 border-t text-[10px] font-bold ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
                                    Thời lượng: <span className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>{item.durationMin} phút</span>
                                  </span>
                                  <span className={`font-mono font-black text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {item.price.toLocaleString('vi-VN')}đ
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          {/* Gợi ý Đặt thêm sân khác */}
                          <div className={`p-2 rounded-xl border border-dashed text-center space-y-0.5 ${isDarkMode ? 'bg-slate-950/60 border-emerald-500/40 text-slate-400' : 'bg-emerald-50/70 border-emerald-300 text-slate-700'}`}>
                            <p className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                              👉 <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>Đổi / Đặt thêm sân khác:</strong>
                            </p>
                            <p className={`text-[9.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              Nhấn vào sân khác trên bảng lịch, giờ bắt đầu sân mới sẽ <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>tự động nối tiếp</strong> giờ kết thúc của sân trước.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* --- B. KHỐI DỊCH VỤ / NƯỚC UỐNG ĐÃ CHỌN --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <div className="flex items-center justify-between px-0.5">
                        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                          <Shirt className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} /> Dịch vụ ({selectedServices.length})
                        </span>
                        <span className={`text-xs font-mono font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {totalServicePrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      {selectedServices.length === 0 ? (
                        <div className={`p-2.5 rounded-xl border text-center text-[11px] flex items-center justify-center gap-1.5 ${isDarkMode ? 'bg-slate-900/60 border-slate-700/50 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600 font-medium'}`}>
                          <ShoppingBag className={`w-3.5 h-3.5 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                          <span>Chưa thêm dịch vụ (Bấm tab <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Dịch vụ</strong> để chọn)</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {selectedServices.map((item) => {
                            const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === item.id);
                            const paidQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
                            const isPaidItem = paidQty > 0;
                            const isMinReached = Boolean(isPaidItem && item.so_luong <= paidQty);

                            return (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between p-2 rounded-xl border transition-colors ${isDarkMode ? 'bg-slate-900/90 border-slate-700/90 hover:border-emerald-500/40' : 'bg-slate-50 border-slate-200 hover:border-emerald-400 shadow-sm'}`}
                              >
                                <div className="overflow-hidden pr-2 flex-1">
                                  <div className={`font-bold truncate text-xs flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>
                                    <span>{item.ten_dich_vu}</span>
                                    {isPaidItem && (
                                      <span className={`text-[9px] px-1.5 py-0.2 rounded border font-mono font-bold ${isDarkMode ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-emerald-100 text-emerald-800 border-emerald-300'}`}>
                                        ✓ Đã trả {paidQty}
                                      </span>
                                    )}
                                  </div>
                                  <div className={`text-[10px] font-mono mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                    <span>{item.don_gia.toLocaleString('vi-VN')}đ/{item.don_vi}</span>
                                    <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>= {(item.don_gia * item.so_luong).toLocaleString('vi-VN')}đ</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {/* Nút giảm */}
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateServiceQuantity(item.id, -1)}
                                    disabled={isMinReached}
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-black border transition-all ${isMinReached ? 'opacity-30 cursor-not-allowed' : (isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm')}`}
                                    title={isMinReached ? 'Số lượng đã thanh toán, không thể giảm tiếp' : 'Giảm số lượng'}
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  {/* Số lượng */}
                                  <span className={`w-5 text-center font-black font-mono text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {item.so_luong}
                                  </span>
                                  {/* Nút tăng */}
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateServiceQuantity(item.id, 1)}
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-black cursor-pointer border active:scale-95 transition-all ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm'}`}
                                    title="Tăng số lượng"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  {/* Nút xóa */}
                                  {!isPaidItem && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveService(item.id)}
                                      className="text-slate-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer ml-0.5"
                                      title="Xóa dịch vụ này"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* --- C. THÔNG TIN KHÁCH HÀNG --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <span className={`text-[11px] font-bold uppercase tracking-wider block px-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                        Khách hàng:
                      </span>
                      <div className="relative">
                        <User className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          disabled={Boolean(isOrderFullyPaid && loadedBookingState)}
                          placeholder="Tên khách hàng..."
                          className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 font-medium ${isDarkMode
                            ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500'
                            : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm'
                            } ${isOrderFullyPaid && loadedBookingState ? 'opacity-70 cursor-not-allowed' : ''}`}
                        />
                      </div>
                      <div className="relative">
                        <Phone className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                        <input
                          type="text"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          disabled={Boolean(isOrderFullyPaid && loadedBookingState)}
                          placeholder="Số điện thoại..."
                          className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 font-medium font-mono ${isDarkMode
                            ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500'
                            : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm'
                            } ${isOrderFullyPaid && loadedBookingState ? 'opacity-70 cursor-not-allowed' : ''}`}
                        />
                      </div>
                    </div>

                    {/* --- D. HÌNH THỨC THANH TOÁN (2 NÚT TO RÕ RÀNG: TIỀN MẶT & CHUYỂN KHOẢN) --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <div className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-wider px-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Phương thức thanh toán:</span>
                        <span className={paymentMethod === 'TIEN_MAT' ? (isDarkMode ? 'text-emerald-400 font-black' : 'text-emerald-700 font-black') : 'text-blue-600 font-black'}>
                          {paymentMethod === 'TIEN_MAT' ? '💵 Tiền mặt' : '📱 Chuyển khoản QR'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {/* Nút Tiền mặt */}
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('TIEN_MAT')}
                          className={`py-2.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMethod === 'TIEN_MAT'
                            ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 ring-2 ring-emerald-400 scale-[1.02]'
                            : isDarkMode
                              ? 'bg-slate-900/90 text-slate-300 border border-slate-700 hover:bg-slate-800 hover:text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 font-bold'
                            }`}
                        >
                          <Banknote className="w-4 h-4 shrink-0" />
                          <span>Tiền mặt</span>
                        </button>

                        {/* Nút Chuyển khoản */}
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('CHUYEN_KHOAN')}
                          className={`py-2.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMethod === 'CHUYEN_KHOAN'
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-400 scale-[1.02]'
                            : isDarkMode
                              ? 'bg-slate-900/90 text-slate-300 border border-slate-700 hover:bg-slate-800 hover:text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 font-bold'
                            }`}
                          title="Thanh toán quét mã VietQR tự động"
                        >
                          <Smartphone className="w-4 h-4 shrink-0 text-cyan-300" />
                          <span>Chuyển khoản</span>
                        </button>
                      </div>
                    </div>

                  </div>

                  {/* 3. Footer Cột Phải: Tổng tiền & Nút Thao Tác (LƯU & THANH TOÁN / VÀO SÂN) */}
                  <div className={`pt-3 border-t space-y-2.5 shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="space-y-1.5 text-xs">
                      <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Tiền sân:</span>
                        <div className="flex items-center gap-1.5">
                          {isOrderFullyPaid && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' : 'text-emerald-800 bg-emerald-100 border-emerald-300'}`}>
                              ✓ Đã thanh toán
                            </span>
                          )}
                          <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{totalPitchPrice.toLocaleString('vi-VN')}đ</span>
                        </div>
                      </div>

                      <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Tiền dịch vụ:</span>
                        <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{totalServicePrice.toLocaleString('vi-VN')}đ</span>
                      </div>

                      {appliedVoucher && discountAmount > 0 && (
                        <div className="flex justify-between items-center text-amber-500 font-bold bg-amber-500/10 px-2 py-1 rounded-lg">
                          <span className="flex items-center gap-1 text-[11px]">
                            <Tag className="w-3.5 h-3.5" /> Giảm giá ({appliedVoucher.ma_code}):
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black">-{discountAmount.toLocaleString('vi-VN')}đ</span>
                            <button
                              type="button"
                              onClick={handleRemoveVoucher}
                              className="text-rose-500 hover:text-rose-600 font-bold text-xs cursor-pointer ml-1"
                              title="Hủy áp dụng mã giảm giá"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      )}

                      <div className={`flex justify-between items-center font-bold pt-1 border-t ${isDarkMode ? 'border-slate-700/60 text-slate-300' : 'border-slate-200 text-slate-800'}`}>
                        <span>Tổng tiền hóa đơn:</span>
                        <span className={`font-mono font-black ${isDarkMode ? 'text-white' : 'text-slate-950 text-sm'}`}>{grandTotal.toLocaleString('vi-VN')}đ</span>
                      </div>

                      {/* Hiển thị số tiền đã trả rồi */}
                      {Number(loadedBookingState?.so_tien_da_tra || 0) > 0 && (
                        <div className={`flex justify-between items-center font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                          <span className="flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Tiền đã trả rồi:
                          </span>
                          <span className="font-mono font-black">
                            -{Number(loadedBookingState?.so_tien_da_tra).toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      )}

                      <div className={`flex justify-between items-center text-sm font-black pt-1.5 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <span className={`uppercase tracking-wider text-xs flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {isOrderFullyPaid
                            ? 'CẦN THANH TOÁN (DỊCH VỤ):'
                            : (Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? 'CẦN THANH TOÁN (CÒN LẠI):' : 'TỔNG TIỀN PHẢI TRẢ:')}
                        </span>
                        <span className={`font-mono text-lg font-black tracking-tight drop-shadow-md ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                          {amountDueToPay.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    </div>

                    {/* Nếu khách đã thanh toán đủ, chưa vào sân và không mua thêm dịch vụ mới -> Hiển thị nút VÀO SÂN */}
                    {isOrderFullyPaid && !hasAddedExtraServices && (!loadedBookingState || !loadedBookingState.da_vao_san) ? (
                      <div className="pt-1 space-y-1.5">
                        <button
                          type="button"
                          onClick={handleCheckInPitch}
                          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 active:scale-98 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer ring-2 ring-emerald-400/50"
                          title="Khách đã thanh toán đủ -> Bấm để cho khách nhận sân và bắt đầu đá"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          <span>⚽ VÀO SÂN</span>
                        </button>
                        <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          ✓ Đơn đã thanh toán đủ 100%. Nhấn "VÀO SÂN" để bắt đầu trận đấu.
                        </p>
                      </div>
                    ) : (
                      /* Ngược lại (có dịch vụ phát sinh hoặc cọc 30%): Hiển thị LƯU & THANH TOÁN, và VÀO SÂN nếu chưa vào sân */
                      <div className="space-y-1.5 pt-0.5">
                        {hasAddedExtraServices && (
                          <div className={`text-[10px] text-center font-bold py-1 px-2 rounded-lg border flex items-center justify-center gap-1 ${isDarkMode ? 'text-amber-300 bg-amber-500/15 border-amber-500/30' : 'text-amber-900 bg-amber-50 border-amber-300'}`}>
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>Có dịch vụ phát sinh thêm! Vui lòng lưu dịch vụ hoặc thanh toán.</span>
                          </div>
                        )}

                        {selectedPitches.length === 0 && selectedServices.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => handlePayOrder()}
                            className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer ring-2 ring-emerald-400/40"
                            title="Thanh toán đơn bán lẻ dịch vụ tại quầy"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>THANH TOÁN LẺ</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={handleSaveOrder}
                                className="w-full py-3 px-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                title="Lưu dịch vụ vào đơn đặt sân (ca đặt vẫn ở danh sách Chờ vào sân)"
                              >
                                <Save className="w-4 h-4" />
                                <span>
                                  {hasAddedExtraServices || editingInvoiceId ? 'LƯU DỊCH VỤ' : 'LƯU'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePayOrder()}
                                className="w-full py-3 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                title="Thanh toán số tiền tương ứng (chọn Tiền mặt hoặc Chuyển khoản QR)"
                              >
                                <CreditCard className="w-4 h-4" />
                                <span>
                                  {hasAddedExtraServices || editingInvoiceId ? 'THANH TOÁN' : 'THANH TOÁN'}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}

                        {Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? (
                          <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                            ℹ Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"LƯU DỊCH VỤ"</strong> để lưu vào ca đặt (ca đặt vẫn ở danh sách Chờ vào sân).
                          </p>
                        ) : (loadedBookingState && !isOrderFullyPaid) ? (
                          <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                            ℹ Đơn chưa thanh toán tiền sân. Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"THANH TOÁN"</strong> để thu tiền khách ({amountDueToPay.toLocaleString('vi-VN')}đ) hoặc <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"LƯU"</strong> để giữ ca đặt.
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>

                </aside>
              ) : (
                /* Nút mở rộng lại Cột Order khi đang thu gọn */
                <button
                  type="button"
                  onClick={() => {
                    setIsOrderSidebarCollapsed(false);
                    if (orderSidebarWidth < 280) setOrderSidebarWidth(370);
                  }}
                  className="fixed right-0 top-1/2 -translate-y-1/2 z-40 py-4 px-2.5 rounded-l-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-2xl flex flex-col items-center gap-2.5 transition-all cursor-pointer border-y border-l border-emerald-400/50 animate-in slide-in-from-right duration-200 group"
                  title="Nhấn để mở rộng lại Cột Thông tin Order"
                >
                  <ChevronLeft className="w-5 h-5 animate-pulse group-hover:-translate-x-0.5 transition-transform" />
                  <span className="[writing-mode:vertical-lr] tracking-widest font-black uppercase text-[10px] text-slate-100">
                    Thông tin Order {selectedServices.length > 0 || selectedPitches.length > 0 ? `(${selectedServices.length + selectedPitches.length})` : ''}
                  </span>
                  <ShoppingBag className="w-4 h-4 text-emerald-200" />
                </button>
              )}
            </>
          )}

        </div>


        {/* ==================== 3. MODAL CHI TIẾT SLOT LỊCH CŨ ==================== */}
        {selectedSlotDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-black text-xs">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-black text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedSlotDetail.san.ten_san}</h3>
                    <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{formatVietnameseDate(currentDate)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlotDetail(null)}
                  className={`p-1 rounded-lg cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="my-4 space-y-2.5 text-xs">
                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{selectedSlotDetail.slot.start} - {selectedSlotDetail.slot.end} ({selectedSlotDetail.slot.label})</strong>
                </div>

                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Trạng thái:</span>
                  {selectedSlotDetail.slotData?.trang_thai === 'DA_CHOT' ? (
                    <span className="px-2.5 py-0.5 rounded-full font-black text-rose-500 bg-rose-500/15 border border-rose-500/30">
                      ĐÃ ĐẶT SÂN
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
                      SÂN TRỐNG (KHẢ DỤNG)
                    </span>
                  )}
                </div>

                {selectedSlotDetail.slotData?.trang_thai === 'DA_CHOT' && (
                  <>
                    <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                      <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tên khách hàng:</span>
                      <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>{selectedSlotDetail.slotData.ten_khach_hang}</strong>
                    </div>
                    {selectedSlotDetail.slotData.so_dien_thoai && (
                      <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                        <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                        <strong className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{selectedSlotDetail.slotData.so_dien_thoai}</strong>
                      </div>
                    )}
                    {selectedSlotDetail.slotData.ma_don_dat && (
                      <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                        <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Mã đơn đặt:</span>
                        <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>#{selectedSlotDetail.slotData.ma_don_dat}</strong>
                      </div>
                    )}
                  </>
                )}

                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Đơn giá áp dụng:</span>
                  <span className={`font-bold font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                    {Number(selectedSlotDetail.san.don_gia_phut * 30).toLocaleString('vi-VN')}đ / 30 phút
                  </span>
                </div>
              </div>

              <div className={`flex items-center gap-2 pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setSelectedSlotDetail(null)}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs cursor-pointer border ${isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-300 hover:bg-slate-200 text-slate-800'}`}
                >
                  Đóng
                </button>
                {selectedSlotDetail.slotData?.trang_thai !== 'DA_CHOT' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleSlotFromMatrix(selectedSlotDetail.san, selectedSlotDetail.slot, selectedSlotDetail.slotData);
                      setSelectedSlotDetail(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 cursor-pointer"
                  >
                    + Chọn Vào Giỏ POS
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4. MODAL CHI TIẾT & XÁC NHẬN THANH TOÁN (SLIDE-IN FROM RIGHT) ==================== */}
        {selectedInvoiceDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
            {/* Định nghĩa Keyframes trực tiếp trong thẻ <style> (Không cần cấu hình tailwind.config.js) */}
            <style>{`
              @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0.8; }
                to { transform: translateX(0); opacity: 1; }
              }
              @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
            `}</style>

            {/* Khung Drawer trượt từ mép phải màn hình vào */}
            <div className="h-full w-full max-w-md sm:max-w-lg bg-[#0f172a] text-white p-6 shadow-2xl border-l border-slate-700 flex flex-col justify-between overflow-y-auto animate-[slideInRight_0.3s_ease-out_forwards]">

              <div>
                {/* Header Modal */}
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-black">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-black text-base leading-tight">Chi Tiết Hóa Đơn #{selectedInvoiceDetail.ma_don_dat}</h3>
                      <p className="text-[11px] text-slate-400">Ngày tạo: {new Date(selectedInvoiceDetail.ngay_tao).toLocaleString('vi-VN')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedInvoiceDetail(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Nội dung chi tiết đơn */}
                <div className="my-4 space-y-2.5 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Khách hàng:</span>
                      <strong className="text-white font-bold">{selectedInvoiceDetail.ten_khach_hang}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Số điện thoại:</span>
                      <strong className="text-emerald-400 font-mono">{selectedInvoiceDetail.so_dien_thoai}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sân đặt:</span>
                      <strong className="text-white">{selectedInvoiceDetail.ten_san}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Khung giờ đá:</span>
                      <strong className="text-amber-400 font-mono">{selectedInvoiceDetail.gio_bat_dau} - {selectedInvoiceDetail.gio_ket_thuc} ({formatDateDMY(selectedInvoiceDetail.ngay_da_dmy || selectedInvoiceDetail.ngay_da)})</strong>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Dịch Vụ Khách Đã Gọi:</h4>
                    {selectedInvoiceDetail.dich_vu.length === 0 ? (
                      <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-slate-500 italic">
                        Chưa có dịch vụ nào được gọi.
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-800 overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                            <tr>
                              <th className="p-2.5">Tên món</th>
                              <th className="p-2.5 text-center">SL</th>
                              <th className="p-2.5 text-right">Đơn giá</th>
                              <th className="p-2.5 text-right">Thành tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {selectedInvoiceDetail.dich_vu.map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="p-2.5 font-bold text-white">{item.ten_dich_vu}</td>
                                <td className="p-2.5 text-center font-mono font-bold text-emerald-400">x{item.so_luong}</td>
                                <td className="p-2.5 text-right font-mono text-slate-300">{item.don_gia.toLocaleString('vi-VN')}đ</td>
                                <td className="p-2.5 text-right font-mono font-bold text-emerald-400">{item.thanh_tien.toLocaleString('vi-VN')}đ</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between text-sm">
                    <span className="font-black text-slate-300">TỔNG TIỀN THANH TOÁN:</span>
                    <span className="font-black text-emerald-400 font-mono text-lg">{selectedInvoiceDetail.tong_tien.toLocaleString('vi-VN')} VNĐ</span>
                  </div>
                </div>
              </div>

              {/* Footer Nút Thao Tác */}
              <div className="pt-4 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePayOrder(selectedInvoiceDetail)}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>THANH TOÁN</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 6. MODAL CHI TIẾT HÓA ĐƠN LỊCH SỬ (READ-ONLY) ==================== */}
        {selectedHistoryOrder && (() => {
          const soTienDaTra = Number(selectedHistoryOrder.so_tien_da_tra || selectedHistoryOrder.tien_coc_da_tra || 0);
          const orderTotal = Number(selectedHistoryOrder.tong_tien || selectedHistoryOrder.tien_san || 0);
          const rawStatus = (selectedHistoryOrder.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
          const isCancelled = rawStatus.includes('HUY');
          const isPaid = (orderTotal > 0 && soTienDaTra >= orderTotal) ||
            rawStatus.includes('DA_THANH_TOAN') ||
            rawStatus === 'HOAN_THANH' ||
            rawStatus.includes('ĐÃ_THANH_TOÁN');
          const isDeposit = !isPaid && (
            (soTienDaTra > 0 && soTienDaTra < orderTotal) ||
            rawStatus.includes('COC') ||
            rawStatus.includes('CỌC')
          );

          const tienDaNhan = soTienDaTra > 0 ? soTienDaTra : (isPaid ? orderTotal : 0);
          const tienConThieu = Math.max(0, orderTotal - tienDaNhan);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 text-white p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 select-none">

                {/* Header Modal */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">
                        Chi tiết Hóa đơn #{selectedHistoryOrder.ma_don_dat || selectedHistoryOrder.id}
                      </h3>
                      {isCancelled ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          ✕ ĐÃ HỦY
                        </span>
                      ) : isPaid ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          ✓ ĐÃ THANH TOÁN
                        </span>
                      ) : isDeposit ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-400 border border-sky-500/30">
                          💳 ĐÃ CỌC
                        </span>
                      ) : (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          CHƯA THANH TOÁN
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryOrder(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Nội dung thông tin (Read-only) */}
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1 text-xs">

                  {/* Thông tin Khách hàng & Ngày giờ */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-400" /> Khách hàng:
                      </span>
                      <strong className="text-white font-bold text-sm">
                        {selectedHistoryOrder.ten_khach_hang || 'Khách vãng lai'}
                      </strong>
                    </div>
                    {selectedHistoryOrder.so_dien_thoai && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-400" /> Số điện thoại:
                        </span>
                        <strong className="text-emerald-400 font-mono">
                          {selectedHistoryOrder.so_dien_thoai}
                        </strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" /> Ngày đá:
                      </span>
                      <strong className="text-slate-200 font-mono">
                        {formatDateDMY(selectedHistoryOrder.ngay_da_dmy || selectedHistoryOrder.ngay_da) || formatDateDMY(formattedDateISO)}
                      </strong>
                    </div>
                  </div>

                  {/* Thông tin Sân bóng */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                    <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                      <LandPlot className="w-3.5 h-3.5 text-emerald-400" /> Sân bóng đặt
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="font-bold text-white text-sm">
                          {selectedHistoryOrder.ten_san || 'Sân bóng'}
                        </div>
                        <div className="text-slate-400 text-[11px] font-mono mt-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-400" />
                          Ca đá: {selectedHistoryOrder.gio_bat_dau?.substring(0, 5)} - {selectedHistoryOrder.gio_ket_thuc?.substring(0, 5)}
                        </div>
                      </div>
                      <span className="text-emerald-400 font-mono font-bold text-sm">
                        {selectedHistoryOrder.tien_san ? Number(selectedHistoryOrder.tien_san).toLocaleString('vi-VN') + 'đ' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Thông tin Dịch vụ đã dùng (nếu có) */}
                  {selectedHistoryOrder.dich_vu && selectedHistoryOrder.dich_vu.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                      <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Shirt className="w-3.5 h-3.5 text-emerald-400" /> Dịch vụ đi kèm ({selectedHistoryOrder.dich_vu.length})
                      </div>
                      <div className="divide-y divide-slate-800/80">
                        {selectedHistoryOrder.dich_vu.map((dv: any, idx: number) => (
                          <div key={dv.id || idx} className="py-2 flex items-center justify-between text-xs">
                            <div>
                              <div className="font-bold text-white">{dv.ten_dich_vu}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {dv.don_gia?.toLocaleString('vi-VN')}đ × {dv.so_luong}
                              </div>
                            </div>
                            <span className="text-emerald-400 font-mono font-bold">
                              {(dv.thanh_tien || dv.don_gia * dv.so_luong).toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Chi tiết thanh toán */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-300 text-xs">TỔNG TIỀN ĐƠN:</span>
                      <span className="font-black text-amber-400 font-mono text-base">
                        {orderTotal.toLocaleString('vi-VN')} VNĐ
                      </span>
                    </div>
                    {tienDaNhan > 0 && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-400">Số tiền đã trả:</span>
                        <span className="font-bold text-emerald-400 font-mono">
                          {tienDaNhan.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    )}
                    {tienConThieu > 0 && !isCancelled && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-rose-400">Còn lại chưa thanh toán:</span>
                        <span className="font-bold text-rose-400 font-mono">
                          {tienConThieu.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    )}
                    {isPaid && (
                      <div className="text-[11px] text-emerald-400 font-bold text-right pt-0.5">
                        ✓ Đã thanh toán đầy đủ
                      </div>
                    )}
                    {isCancelled && (
                      <div className="text-[11px] text-rose-400 font-bold text-right pt-0.5">
                        ✕ Đơn đặt đã bị hủy
                      </div>
                    )}
                  </div>

                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryOrder(null)}
                    className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition-all cursor-pointer shadow-sm"
                  >
                    ĐÓNG
                  </button>
                </div>

              </div>
            </div>
          );
        })()}

        {/* ==================== 7. MODAL LỊCH SỬ ĐẶT SÂN CỦA KHÁCH HÀNG (KHI TÌM KIẾM/CHỌN GỢI Ý) ==================== */}
        {isCustomerHistoryModalOpen && selectedCustomerForHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-[#0f172a] text-white p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

              {/* Header Modal */}
              <div className="flex items-start justify-between pb-3.5 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-black text-lg shadow-lg shadow-emerald-500/20 shrink-0">
                    {selectedCustomerForHistory.anh_dai_dien ? (
                      <img
                        src={selectedCustomerForHistory.anh_dai_dien}
                        alt={selectedCustomerForHistory.ho_ten}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                          const next = e.currentTarget.nextElementSibling;
                          if (next) (next as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <span className={`${selectedCustomerForHistory.anh_dai_dien ? 'hidden' : 'flex'} w-full h-full items-center justify-center`}>
                      {selectedCustomerForHistory.ho_ten?.charAt(0)?.toUpperCase() || <User className="w-6 h-6" />}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                        Lịch Sử Đặt Sân: {selectedCustomerForHistory.ho_ten}
                      </h3>
                      {selectedCustomerForHistory.vai_tro && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                          {selectedCustomerForHistory.vai_tro}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                      {selectedCustomerForHistory.so_dien_thoai ? (
                        <span className="font-mono text-emerald-400 flex items-center gap-1 font-bold">
                          <Phone className="w-3 h-3" />
                          {selectedCustomerForHistory.so_dien_thoai}
                        </span>
                      ) : (
                        <span className="italic text-slate-500 text-[11px]">Chưa có số điện thoại</span>
                      )}
                      <span>•</span>
                      <span>Tổng cộng: <strong className="text-amber-400 font-bold">{customerHistoryList.length}</strong> đơn đặt</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCustomerHistoryModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Đóng modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Danh sách các đơn đặt của khách hàng */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {customerHistoryList.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 text-center space-y-3">
                    <CalendarCheck className="w-12 h-12 text-slate-500 mx-auto opacity-50" />
                    <div>
                      <h4 className="font-bold text-white text-sm">Chưa có lịch sử đặt sân trước đây</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        Khách hàng <strong>{selectedCustomerForHistory.ho_ten}</strong> chưa có dữ liệu đơn đặt nào trong hệ thống.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerName(selectedCustomerForHistory.ho_ten);
                        setCustomerPhone(selectedCustomerForHistory.so_dien_thoai || '');
                        setIsCustomerHistoryModalOpen(false);
                        setActiveTab('home');
                        setCustomerSearchAlert(`✓ Đã điền thông tin khách hàng ${selectedCustomerForHistory.ho_ten} vào Order!`);
                        setTimeout(() => setCustomerSearchAlert(null), 3500);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Bắt đầu tạo đơn mới cho khách này</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Chọn một đơn/ca đá bên dưới để tự động điền thông tin vào Order POS:</span>
                    </p>

                    {customerHistoryList.map((item, idx) => {
                      const isExpired = isBookingExpired(item);
                      const isPaid = (
                        item.trang_thai === 'Đã thanh toán' ||
                        item.trang_thai === 'DA_CHOT' ||
                        item.trang_thai === 'Đã chốt'
                      );
                      const isPending = (
                        item.trang_thai === 'Chờ thanh toán' ||
                        item.trang_thai === 'CHO_XAC_NHAN'
                      );

                      return (
                        <div
                          key={item.id || item.ma_don_dat || idx}
                          onClick={!isExpired ? () => handleSelectCustomerHistoryBookingToOrder(item) : undefined}
                          className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${isExpired
                            ? 'bg-slate-950/60 border-slate-800/80 opacity-60 cursor-not-allowed'
                            : 'border-slate-800 bg-slate-900/80 hover:bg-slate-850 hover:border-emerald-500/60 cursor-pointer group'
                            }`}
                        >
                          <div className="space-y-1.5 overflow-hidden">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-extrabold text-sm ${isExpired ? 'text-slate-400' : 'text-white group-hover:text-emerald-300 transition-colors'}`}>
                                {item.ten_san || 'Sân bóng'}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                #{item.ma_don_dat || item.id || idx + 1}
                              </span>

                              {isExpired ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-rose-400" /> Đã qua giờ / Hết hạn
                                </span>
                              ) : isPaid ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Đã thanh toán
                                </span>
                              ) : isPending ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> Chờ thanh toán
                                </span>
                              ) : (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                  {item.trang_thai || 'Đang xử lý'}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                              <span className={`flex items-center gap-1 font-mono ${isExpired ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                                <CalendarIcon className="w-3 h-3 text-emerald-400" />
                                {formatDateDMY(item.ngay_da_dmy || item.ngay_da) || formatDateDMY(formattedDateISO)}
                              </span>
                              <span className={`flex items-center gap-1 font-mono font-bold ${isExpired ? 'text-slate-500 line-through' : 'text-emerald-400'}`}>
                                <Clock className="w-3 h-3" />
                                {item.gio_bat_dau?.substring(0, 5)} - {item.gio_ket_thuc?.substring(0, 5)}
                              </span>
                            </div>

                            {/* Dịch vụ nếu có */}
                            {item.dich_vu && item.dich_vu.length > 0 && (
                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap pt-0.5">
                                <Shirt className="w-3 h-3 text-emerald-400 shrink-0" />
                                <span>Dịch vụ:</span>
                                {item.dich_vu.map((dv: any, dvIdx: number) => (
                                  <span key={dvIdx} className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
                                    {dv.ten_dich_vu} (x{dv.so_luong})
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800">
                            <div className="text-right">
                              <div className="text-[10px] text-slate-400">Tổng tiền:</div>
                              <div className={`text-sm sm:text-base font-black font-mono leading-tight ${isExpired ? 'text-slate-500' : 'text-amber-400'}`}>
                                {Number(item.tong_tien || item.tien_san || 0).toLocaleString('vi-VN')} VNĐ
                              </div>
                            </div>

                            {isExpired ? (
                              <button
                                type="button"
                                disabled
                                className="px-3 py-1.5 rounded-xl bg-slate-800/80 text-slate-500 font-bold text-xs border border-slate-700/60 cursor-not-allowed flex items-center gap-1"
                              >
                                <span>⌛ Đã hết hạn</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectCustomerHistoryBookingToOrder(item);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <span>⚡ Điền vào Order</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer Modal */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerName(selectedCustomerForHistory.ho_ten);
                    setCustomerPhone(selectedCustomerForHistory.so_dien_thoai || '');
                    setIsCustomerHistoryModalOpen(false);
                    setActiveTab('home');
                    setCustomerSearchAlert(`✓ Đã điền thông tin khách hàng ${selectedCustomerForHistory.ho_ten} vào Order!`);
                    setTimeout(() => setCustomerSearchAlert(null), 3500);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tạo đơn mới với khách này</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCustomerHistoryModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                >
                  ĐÓNG
                </button>
              </div>

            </div>
          </div>
        )}




        {/* ==================== MODAL XÁC NHẬN CHO KHÁCH VÀO SÂN ==================== */}
        {isConfirmVaoSanModalOpen && bookingToVaoSan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center gap-3 pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center font-black shrink-0 shadow-inner">
                  <LandPlot className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Xác Nhận Cho Khách Vào Sân</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Đưa đơn đặt vào danh sách Sân đang đá trực tiếp</p>
                </div>
              </div>

              {/* Thông tin đơn đặt */}
              <div className={`my-4 p-4 rounded-2xl border space-y-2.5 text-xs ${isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Mã đơn đặt:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>#{bookingToVaoSan.ma_don_dat || bookingToVaoSan.id}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng:</span>
                  <strong className={`font-bold text-sm ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{bookingToVaoSan.ten_san || 'Sân bóng'}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ đá:</span>
                  <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{(bookingToVaoSan.gio_bat_dau || '').substring(0, 5)} - {(bookingToVaoSan.gio_ket_thuc || '').substring(0, 5)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                  <strong className={`${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>{bookingToVaoSan.ten_khach_hang || 'Khách đặt sân'}</strong>
                </div>
                {bookingToVaoSan.so_dien_thoai && (
                  <div className="flex items-center justify-between">
                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{bookingToVaoSan.so_dien_thoai}</span>
                  </div>
                )}
                <div className={`flex items-center justify-between pt-2 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-300'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Thanh toán:</span>
                  {isBookingPaid(bookingToVaoSan) ? (
                    <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>✓ Đã thanh toán ({Number(bookingToVaoSan.tong_tien || 0).toLocaleString('vi-VN')} đ)</span>
                  ) : (
                    <span className={`font-bold font-mono ${isDarkMode ? 'text-rose-400' : 'text-rose-600 font-black'}`}>
                      Chưa thanh toán: {Math.max(0, Number(bookingToVaoSan.tong_tien || 0) - Number(bookingToVaoSan.so_tien_da_tra || 0)).toLocaleString('vi-VN')} đ
                    </span>
                  )}
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed mb-5 ${isDarkMode ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-50 border-blue-300 text-blue-950 font-semibold shadow-sm'}`}>
                ⚽ <strong>Xác nhận:</strong> Bạn có đồng ý cho khách nhận sân và bắt đầu tính giờ thi đấu không? Đơn này sẽ xuất hiện tại mục <strong>Sân đang đá</strong>.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirmVaoSanModalOpen(false);
                    setBookingToVaoSan(null);
                  }}
                  disabled={isProcessingVaoSan}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300'}`}
                >
                  Hủy bỏ
                </button>

                <button
                  type="button"
                  onClick={handleConfirmVaoSan}
                  disabled={isProcessingVaoSan}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingVaoSan ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đồng ý Vào Sân</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 5.6 MODAL XÁC NHẬN KẾT THÚC TRẬN ĐẤU & GIẢI PHÓNG SÂN ==================== */}
        {isFinishMatchModalOpen && matchToFinish && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center gap-3 pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-black shrink-0 shadow-inner">
                  <CheckCircle2 className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Xác Nhận Kết Thúc Trận Đấu</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Giải phóng sân và mở lại các ô thời gian trên lịch</p>
                </div>
              </div>

              {/* Thông tin trận đấu */}
              <div className={`my-4 p-4 rounded-2xl border space-y-2.5 text-xs ${isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng:</span>
                  <strong className={`font-bold text-sm ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{matchToFinish.san?.ten_san || 'Sân bóng'}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ đá:</span>
                  <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{matchToFinish.gio_bat_dau} - {matchToFinish.gio_ket_thuc}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                  <strong className={`${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{matchToFinish.ten_khach_hang || 'Khách lẻ quầy'}</strong>
                </div>
                {matchToFinish.so_dien_thoai && (
                  <div className="flex items-center justify-between">
                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{matchToFinish.so_dien_thoai}</span>
                  </div>
                )}
                <div className={`flex items-center justify-between pt-2 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-300'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tổng tiền đơn:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>
                    {(Number(matchToFinish.tong_tien || matchToFinish.booking?.tong_tien || 0)).toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed mb-5 ${isDarkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-950 font-semibold shadow-sm'}`}>
                ⚠️ <strong>Lưu ý:</strong> Khi xác nhận kết thúc, trận đấu này sẽ hoàn tất và các ô thời gian của sân sẽ được tự động mở lại trạng thái <strong>TRỐNG</strong> trên lịch để đón lượt khách tiếp theo.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsFinishMatchModalOpen(false);
                    setMatchToFinish(null);
                  }}
                  disabled={isFinishingMatch}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300'}`}
                >
                  Hủy bỏ
                </button>

                <button
                  type="button"
                  onClick={handleConfirmFinishMatch}
                  disabled={isFinishingMatch}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-98 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isFinishingMatch ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đồng ý Kết Thúc</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ==================== 5.5 MODAL GIA HẠN THỜI GIAN ĐÁ HOẶC ĐỔI SÂN ==================== */}
        {isExtendingModalOpen && extendingBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-xl rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center justify-between pb-3 border-b shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/30">
                    <Clock className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <h3 className={`font-extrabold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Gia Hạn / Đổi Sân Đá Tiếp</h3>
                    <p className={`text-[11px] font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                      {extendingBooking.ten_san || 'Sân đang đá'} • {extendingBooking.ten_khach_hang}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExtendingModalOpen(false)}
                  className={`p-1.5 rounded-xl transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body Modal */}
              <div className="flex-1 overflow-y-auto my-4 space-y-4 pr-1 custom-scrollbar text-xs">
                {/* 1. Thông tin giờ đá hiện tại */}
                <div className={`p-3.5 rounded-2xl border grid grid-cols-2 sm:grid-cols-3 gap-3 ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <div>
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng hiện tại:</span>
                    <strong className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{extendingBooking.ten_san}</strong>
                  </div>
                  <div>
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                    <strong className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{extendingBooking.ten_khach_hang}</strong>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ hiện tại:</span>
                    <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700 font-black'}`}>
                      {extendingBooking.gio_bat_dau?.slice(0, 5)} - {extendingBooking.gio_ket_thuc?.slice(0, 5)}
                    </strong>
                  </div>
                </div>

                {/* 2. Chọn số phút muốn đá thêm */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Chọn thời gian muốn đá thêm:
                    </span>
                    <span className="text-amber-500 dark:text-amber-400 font-mono font-black text-sm">+{extendMinutes} phút</span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[15, 30, 45, 60, 90].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => handleChangeExtendMinutes(mins)}
                        className={`py-2 px-1 rounded-xl font-bold text-xs transition-all cursor-pointer text-center ${extendMinutes === mins
                          ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/25 ring-2 ring-amber-400 scale-[1.03]'
                          : isDarkMode
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold'
                          }`}
                      >
                        +{mins}p
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Tình trạng kiểm tra lịch */}
                {isCheckingExtend ? (
                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
                    <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-slate-400 text-xs font-medium">Đang kiểm tra lịch trống của sân và các sân khác...</p>
                  </div>
                ) : extendCheckResult ? (
                  <div className="space-y-3">
                    {/* TRƯỜNG HỢP 1: SÂN NÀY CÒN TRỐNG LỊCH -> CHO PHÉP GIA HẠN TẠI CHỖ */}
                    {extendCheckResult.co_the_gia_han === 1 ? (
                      <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 space-y-3">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-extrabold text-sm text-emerald-300">
                              ✓ Sân {extendingBooking.ten_san} hoàn toàn trống lịch!
                            </h4>
                            <p className="text-slate-300 text-xs mt-0.5 leading-relaxed">
                              Khách có thể tiếp tục thi đấu trực tiếp trên sân này đến{' '}
                              <strong className="text-white font-mono">{extendCheckResult.gio_ket_thuc_moi}</strong>.
                            </p>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/20 flex items-center justify-between">
                          <span className="text-slate-400">Tiền sân thêm ({extendMinutes} phút):</span>
                          <span className="text-emerald-400 font-mono font-black text-sm">
                            +{Number(extendCheckResult.tien_san_them || 0).toLocaleString('vi-VN')} VNĐ
                          </span>
                        </div>

                        {/* Tùy chọn thanh toán */}
                        <div className="space-y-2 pt-1 border-t border-emerald-500/20">
                          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={extendPayNow}
                              onChange={(e) => setExtendPayNow(e.target.checked)}
                              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                            />
                            <span>Khách muốn thanh toán luôn số tiền giờ đá thêm này</span>
                          </label>

                          {extendPayNow && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setExtendPaymentMethod('TIEN_MAT')}
                                className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'TIEN_MAT'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md ring-2 ring-emerald-400'
                                  : 'bg-slate-900 text-slate-300 border border-slate-700'
                                  }`}
                              >
                                <Banknote className="w-3.5 h-3.5" />
                                <span>Tiền mặt</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setExtendPaymentMethod('CHUYEN_KHOAN')}
                                className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'CHUYEN_KHOAN'
                                  ? 'bg-blue-600 text-white font-black shadow-md ring-2 ring-blue-400'
                                  : 'bg-slate-900 text-slate-300 border border-slate-700'
                                  }`}
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                                <span>Chuyển khoản QR</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleConfirmExtendSamePitch}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>⚽ Xác Nhận Gia Hạn Thêm {extendMinutes} Phút (Sân Này)</span>
                        </button>
                      </div>
                    ) : (
                      /* TRƯỜNG HỢP 2: SÂN NÀY BỊ TRÙNG LỊCH -> YÊU CẦU ĐỔI SANG SÂN KHÁC */
                      <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/50 space-y-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-extrabold text-sm text-rose-300">
                              ⚠️ Sân {extendingBooking.ten_san} đã có người đặt lúc {extendCheckResult.trung_luc}!
                            </h4>
                            <p className="text-slate-300 text-xs mt-0.5 leading-relaxed">
                              Không thể gia hạn trực tiếp trên sân này. Vui lòng chuyển khách sang sân khác còn trống để đá tiếp ({extendCheckResult.gio_ket_thuc_cu} - {extendCheckResult.gio_ket_thuc_moi}).
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 pt-1 border-t border-rose-500/20">
                          <span className="font-bold text-slate-300 uppercase tracking-wider text-[11px] block">
                            Danh sách sân khác còn trống trong khung giờ này:
                          </span>

                          {!extendCheckResult.san_thay_the || extendCheckResult.san_thay_the.length === 0 ? (
                            <div className="p-3 rounded-xl bg-slate-900/80 text-center text-slate-400">
                              Rất tiếc! Hiện không có sân nào khác còn trống trong khung giờ này.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {extendCheckResult.san_thay_the.map((pitch: any) => {
                                const isSelected = selectedAlternativePitch?.ma_san === pitch.ma_san;
                                return (
                                  <div
                                    key={pitch.ma_san}
                                    onClick={() => setSelectedAlternativePitch(pitch)}
                                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${isSelected
                                      ? 'bg-blue-950/70 border-blue-400 ring-2 ring-blue-500 shadow-md'
                                      : 'bg-slate-900/90 border-slate-700/80 hover:border-slate-500'
                                      }`}
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                                        }`}>
                                        <LandPlot className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="font-black text-white text-xs">{pitch.ten_san}</div>
                                        <div className="text-[10.5px] text-slate-400">{pitch.ten_loai || 'Sân bóng'} • {Number(pitch.gia_co_ban).toLocaleString('vi-VN')}đ/h</div>
                                      </div>
                                    </div>

                                    <div className="text-right">
                                      <div className="text-emerald-400 font-mono font-black text-xs">
                                        +{Number(pitch.tien_san_du_kien || 0).toLocaleString('vi-VN')}đ
                                      </div>
                                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${isSelected ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-400'
                                        }`}>
                                        {isSelected ? '✓ Đã chọn sân này' : 'Bấm để chọn'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {selectedAlternativePitch && (
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            {/* Tùy chọn thanh toán */}
                            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300">
                              <input
                                type="checkbox"
                                checked={extendPayNow}
                                onChange={(e) => setExtendPayNow(e.target.checked)}
                                className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                              />
                              <span>Khách thanh toán luôn tiền sân mới (Ngược lại: thanh toán sau khi đá xong)</span>
                            </label>

                            {extendPayNow && (
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExtendPaymentMethod('TIEN_MAT')}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'TIEN_MAT'
                                    ? 'bg-emerald-500 text-slate-950 font-black shadow-md ring-2 ring-emerald-400'
                                    : 'bg-slate-900 text-slate-300 border border-slate-700'
                                    }`}
                                >
                                  <Banknote className="w-3.5 h-3.5" />
                                  <span>Tiền mặt</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setExtendPaymentMethod('CHUYEN_KHOAN')}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'CHUYEN_KHOAN'
                                    ? 'bg-blue-600 text-white font-black shadow-md ring-2 ring-blue-400'
                                    : 'bg-slate-900 text-slate-300 border border-slate-700'
                                    }`}
                                >
                                  <Smartphone className="w-3.5 h-3.5" />
                                  <span>Chuyển khoản QR</span>
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={handleConfirmSwitchPitch}
                              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                              <span>🔄 Chuyển Khách Sang {selectedAlternativePitch.ten_san} Đá Tiếp (Tạo Đơn Mới)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Footer Modal */}
              <div className="pt-3 border-t border-slate-700 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExtendingModalOpen(false)}
                  className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-all cursor-pointer"
                >
                  HỦY BỎ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 5. THANH MENU DƯỚI CÙNG (BOTTOM NAVIGATION) ==================== */}
        <nav
          aria-label="Thanh điều hướng dưới cùng"
          className={`h-16 shrink-0 w-full border-t backdrop-blur-2xl transition-colors z-40 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white/95 border-slate-200'
            }`}
        >
          <div className="max-w-4xl mx-auto flex items-center justify-around px-4 h-full">

            {/* 1. Sân đang đá */}
            <button
              type="button"
              onClick={() => setActiveTab('pitch')}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'pitch'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Activity className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Sân đang đá</span>
              {currentlyPlayingPitches.length > 0 && (
                <span className="absolute top-1 right-3 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
              )}
            </button>

            {/* 2. Dịch vụ */}
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'services'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Shirt className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Dịch vụ</span>
            </button>

            {/* 3. Giảm giá */}
            <button
              type="button"
              disabled={isDiscountLockedByPkg}
              onClick={() => {
                if (isDiscountLockedByPkg) return;
                setActiveTab('discounts');
              }}
              title={
                isDiscountLockedByPkg
                  ? `Mục Giảm giá & Voucher chỉ mở ở Gói 3 - Toàn Diện (Hiện tại: ${activePosCoSo?.ten_goi || serverPosAccess.packageName || 'Gói 2 - Tiêu Chuẩn'})`
                  : 'Giảm giá & Voucher ưu đãi'
              }
              className={`relative flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 ${
                isDiscountLockedByPkg
                  ? 'opacity-45 cursor-not-allowed text-slate-500'
                  : activeTab === 'discounts'
                    ? 'text-emerald-500 font-extrabold scale-105 cursor-pointer'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 cursor-pointer'
                      : 'text-slate-700 font-bold hover:text-slate-950 cursor-pointer'
              }`}
            >
              {isDiscountLockedByPkg ? (
                <div className="relative">
                  <Tag className="h-5 w-5 opacity-70" />
                  <LockIcon className="h-3 w-3 text-amber-500 absolute -top-1 -right-1.5" />
                </div>
              ) : (
                <Tag className="h-5 w-5" />
              )}
              <span className="text-[11px] tracking-tight">
                {isDiscountLockedByPkg ? 'Giảm giá 🔒' : 'Giảm giá'}
              </span>
              {!isDiscountLockedByPkg && appliedVoucher && (
                <span className="absolute top-1 right-2 sm:right-3 w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              )}
            </button>

            {/* 4. Home (Xem Lịch Đặt Sân trong Management System) */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'home'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Home className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Home</span>
            </button>

            {/* 5. Lịch sử */}
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'history'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Book className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Lịch sử</span>
            </button>

            {/* 6. Cài đặt & Tài khoản (Chuyển sang góc phải) */}
            <div className="relative" ref={settingsRef}>
              <button
                id="settings-bottom-btn"
                type="button"
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${isSettingsOpen
                  ? 'text-emerald-500 font-extrabold scale-105'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-700 font-bold hover:text-slate-950'
                  }`}
                title="Cài đặt & Tài khoản"
                aria-label="Cài đặt & Tài khoản"
              >
                <Settings className={`h-5 w-5 transition-transform duration-300 ${isSettingsOpen ? 'rotate-90 text-emerald-500' : ''}`} />
                <span className="text-[11px] tracking-tight">Cài đặt</span>
              </button>

              {/* Popup Cài đặt & Tài khoản (Mở hướng lên trên góc phải) */}
              {isSettingsOpen && (
                <div className={`absolute bottom-16 right-0 w-64 rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-slate-950/80' : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                  }`}>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cài Đặt & Tài Khoản</span>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {currentUser ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        {currentUser.anh_dai_dien ? (
                          <img
                            src={currentUser.anh_dai_dien}
                            alt={currentUser.ho_ten || 'Avatar'}
                            className="w-9 h-9 rounded-full object-cover border border-emerald-500/40 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-black text-xs">
                            {currentUser.ho_ten?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div className="overflow-hidden">
                          <div className="text-xs font-bold truncate">{currentUser.ho_ten}</div>
                          <div className="text-[10px] text-emerald-400 font-mono font-bold uppercase">{getDisplayRole(currentUser)}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          router.push('/');
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 py-2 px-3 text-xs font-bold border border-slate-700 transition-all cursor-pointer shadow-sm"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Quay lại Website</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 py-2 px-3 text-xs font-bold border border-rose-500/25 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        id="login-btn"
                        type="button"
                        onClick={() => {
                          setIsLoginModalOpen(true);
                          setIsSettingsOpen(false);
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 py-2.5 px-3 text-xs font-black shadow-lg shadow-emerald-500/25 transition-all duration-200 active:scale-95 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Đăng nhập hệ thống</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          router.push('/');
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 py-2 px-3 text-xs font-bold border border-slate-700 transition-all cursor-pointer shadow-sm"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Quay lại Website</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        </nav>

      </div>

      {/* ==================== 7. MODAL ĐĂNG NHẬP CŨ ==================== */}
      <Login
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* ==================== 8. THÔNG BÁO NỔI TOAST HIỆN ĐẠI ==================== */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[99999] max-w-sm sm:max-w-md w-full animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto shadow-2xl">
          <div
            className={`p-4 rounded-2xl border backdrop-blur-xl flex items-start gap-3 transition-all ${toastMessage.type === 'success'
              ? 'bg-slate-900/95 border-emerald-500/50 text-white shadow-emerald-500/25 ring-1 ring-emerald-500/30'
              : toastMessage.type === 'error'
                ? 'bg-slate-900/95 border-rose-500/50 text-white shadow-rose-500/25 ring-1 ring-rose-500/30'
                : toastMessage.type === 'warning'
                  ? 'bg-slate-900/95 border-amber-500/50 text-white shadow-amber-500/25 ring-1 ring-amber-500/30'
                  : 'bg-slate-900/95 border-cyan-500/50 text-white shadow-cyan-500/25 ring-1 ring-cyan-500/30'
              }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toastMessage.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-400'
                : toastMessage.type === 'error'
                  ? 'bg-rose-500/20 text-rose-400'
                  : toastMessage.type === 'warning'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-cyan-500/20 text-cyan-400'
                }`}
            >
              {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5" />}
              {toastMessage.type === 'warning' && <AlertCircle className="w-5 h-5" />}
              {toastMessage.type === 'info' && <Sparkles className="w-5 h-5" />}
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                {toastMessage.title || (toastMessage.type === 'success' ? 'Thành Công' : toastMessage.type === 'error' ? 'Lỗi' : 'Thông Báo')}
              </h4>
              <p className="text-xs font-semibold text-slate-100 mt-0.5 leading-relaxed break-words">
                {toastMessage.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL MÁY TÍNH TIỀN MẶT & TÍNH TIỀN THỪA (CASH CALCULATOR) */}
      {/* ========================================================================= */}
      {isCashCalculatorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/40 shadow-2xl shadow-emerald-950/50 overflow-hidden flex flex-col">

            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">Thanh Toán Tiền Mặt</h3>
                  <p className="text-[11px] text-slate-400">Nhập tiền khách đưa để tự động tính tiền thừa thối lại</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCashCalculatorModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 CỘT: TIỀN ĐÃ NHẬN - TIỀN CẦN TRẢ - TIỀN THỪA */}
            <div className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                {/* Cột 1: Tiền đã nhận */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-emerald-500/40 text-center flex flex-col justify-between shadow-inner">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền đã nhận</span>
                  <div className="text-base sm:text-lg font-mono font-black text-emerald-400 my-1 truncate">
                    {Number(cashReceivedInput || 0).toLocaleString('vi-VN')} <span className="text-[10px]">đ</span>
                  </div>
                  <span className="text-[9px] text-slate-500">Khách đưa</span>
                </div>

                {/* Cột 2: Tiền cần trả */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center flex flex-col justify-between shadow-inner">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền cần trả</span>
                  <div className="text-base sm:text-lg font-mono font-black text-amber-400 my-1 truncate">
                    {cashAmountDue.toLocaleString('vi-VN')} <span className="text-[10px]">đ</span>
                  </div>
                  <span className="text-[9px] text-slate-500">Tổng hóa đơn</span>
                </div>

                {/* Cột 3: Tiền thừa */}
                {(() => {
                  const received = Number(cashReceivedInput || 0);
                  const change = received - cashAmountDue;
                  const isEnough = change >= 0;
                  return (
                    <div className={`p-3 rounded-2xl bg-slate-950 border text-center flex flex-col justify-between shadow-inner ${isEnough ? 'border-emerald-500/50' : 'border-rose-500/50'}`}>
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền thừa</span>
                      <div className={`text-base sm:text-lg font-mono font-black my-1 truncate ${isEnough ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isEnough ? `${change.toLocaleString('vi-VN')} đ` : `-${Math.abs(change).toLocaleString('vi-VN')} đ`}
                      </div>
                      <span className={`text-[9px] font-bold ${isEnough ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isEnough ? 'Thối lại khách' : 'Chưa đủ tiền'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* MỆNH GIÁ NHANH */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleNumpadPress('EXACT')}
                  className="py-1.5 px-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-black text-[11px] border border-emerald-500/30 transition-all cursor-pointer"
                >
                  Đủ tiền
                </button>
                {['+10K', '+20K', '+50K', '+100K', '+200K', '+500K'].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleNumpadPress(amt)}
                    className="py-1.5 px-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-[11px] border border-slate-700 hover:border-slate-600 transition-all cursor-pointer"
                  >
                    {amt}
                  </button>
                ))}
              </div>

              {/* BÀN PHÍM SỐ (NUMPAD) */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {['7', '8', '9'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('C')}
                  className="h-12 rounded-2xl bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white font-bold text-sm border border-rose-500/30 transition-all active:scale-95 cursor-pointer"
                >
                  Xóa hết
                </button>

                {['4', '5', '6'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('BACK')}
                  className="h-12 rounded-2xl bg-amber-500/20 hover:bg-amber-500 text-amber-400 hover:text-slate-950 font-bold text-sm border border-amber-500/30 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                >
                  ⌫
                </button>

                {['1', '2', '3'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('00')}
                  className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-base border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  00
                </button>

                <button
                  type="button"
                  onClick={() => handleNumpadPress('0')}
                  className="col-span-2 h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleNumpadPress('000')}
                  className="col-span-2 h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-base border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  000
                </button>
              </div>
            </div>

            {/* Footer: 2 nút HỦY và THANH TOÁN */}
            <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/60 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsCashCalculatorModalOpen(false)}
                className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm border border-slate-700 transition-all cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleConfirmCashPayment}
                disabled={Number(cashReceivedInput || 0) < cashAmountDue}
                className={`py-3 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${Number(cashReceivedInput || 0) >= cashAmountDue
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-50'
                  }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác Nhận Thanh Toán</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL MÃ QR CHUYỂN KHOẢN VIETQR (POS QUẦY THU NGÂN) */}
      {/* ========================================================================= */}
      {isQRPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all ${
            isDarkMode 
              ? 'bg-slate-900 border-blue-500/40 shadow-blue-950/50 text-white' 
              : 'bg-white border-blue-300 shadow-slate-300/60 text-slate-900'
          }`}>

            {/* Header */}
            <div className={`p-4 sm:p-5 border-b flex items-center justify-between ${
              isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`font-extrabold text-base flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    <span>Quét Mã QR Chuyển Khoản</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">VietQR</span>
                  </h3>
                  <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                    {qrBankInfo?.ten_co_so || 'Cơ sở'} • Tiền chuyển vào tài khoản Chủ sân
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingQRPaymentAction(null);
                  setIsQRPaymentModalOpen(false);
                }}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600 hover:text-slate-900'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nội dung chính cuộn nếu màn hình nhỏ */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              
              {/* KHỐI HIỂN THỊ MÃ QR */}
              <div className="text-center">
                <div className="p-3 bg-white rounded-2xl border-2 border-blue-500/40 shadow-xl inline-block relative">
                  <img
                    src={qrImageData}
                    alt={`Mã QR VietQR ${qrBankInfo?.ten_ngan_hang || ''}`}
                    className="w-44 h-44 sm:w-52 sm:h-52 object-contain rounded-xl mx-auto"
                  />
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="text-[10px] font-bold text-slate-600">{qrBankInfo?.ten_ngan_hang} • {qrBankInfo?.ten_chu_tai_khoan}</span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadQRCode(
                      qrImageData,
                      `VietQR_CoSo_${qrBankInfo?.ma_co_so}_${qrTransferContent}.png`
                    )}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shadow-sm ${
                      isDarkMode
                        ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border-slate-700 hover:border-blue-500/40'
                        : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải ảnh mã QR</span>
                  </button>
                </div>
              </div>

              {/* THÔNG TIN THANH TOÁN CHI TIẾT */}
              <div className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Số tiền cần thanh toán */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Số tiền cần trả:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-lg text-emerald-500">
                      {qrAmountDue.toLocaleString('vi-VN')} VNĐ
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(String(qrAmountDue), 'Số tiền')}
                      className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400 transition-colors cursor-pointer"
                      title="Sao chép số tiền"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Ngân hàng */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Ngân hàng thụ hưởng:</span>
                  <span className="font-bold flex items-center gap-1">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-blue-600 text-white">BANK</span>
                    <span>{qrBankInfo?.ten_ngan_hang}</span>
                  </span>
                </div>

                {/* Số tài khoản */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Số tài khoản:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-black tracking-wider text-cyan-400 text-sm">
                      {qrBankInfo?.so_tai_khoan}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(qrBankInfo?.so_tai_khoan || '', 'Số tài khoản')}
                      className="p-1 rounded hover:bg-cyan-500/20 text-cyan-400 transition-colors cursor-pointer"
                      title="Sao chép số tài khoản"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Chủ tài khoản */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Chủ tài khoản:</span>
                  <span className="font-bold tracking-wide">{qrBankInfo?.ten_chu_tai_khoan}</span>
                </div>

                {/* Nội dung chuyển khoản */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/40">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Nội dung CK:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs">
                      {qrTransferContent}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(qrTransferContent, 'Nội dung chuyển khoản')}
                      className="p-1 rounded hover:bg-amber-500/20 text-amber-400 transition-colors cursor-pointer"
                      title="Sao chép nội dung chuyển khoản"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* TÓM TẮT ĐƠN HÀNG */}
              {qrOrderDetails && (
                <div className={`p-3 rounded-2xl border text-[11px] space-y-1 ${
                  isDarkMode ? 'bg-slate-950/40 border-slate-800/80 text-slate-300' : 'bg-slate-100/70 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>Khách hàng:</span>
                    <span className="font-bold">{qrOrderDetails.customerName} {qrOrderDetails.customerPhone ? `(${qrOrderDetails.customerPhone})` : ''}</span>
                  </div>
                  {qrOrderDetails.pitchName && (
                    <div className="flex items-center justify-between">
                      <span>Sân bóng:</span>
                      <span className="font-bold text-emerald-400">{qrOrderDetails.pitchName}</span>
                    </div>
                  )}
                  {qrOrderDetails.timeSlot && (
                    <div className="flex items-center justify-between">
                      <span>Khung giờ:</span>
                      <span className="font-mono font-semibold">{qrOrderDetails.timeSlot}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Hướng dẫn thu ngân */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                isDarkMode ? 'bg-blue-950/30 border-blue-500/30 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}>
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0 animate-pulse" />
                <span>
                  Yêu cầu khách quét mã QR để chuyển khoản. Sau khi tiền đã vào tài khoản, nhấn <strong>"Xác Nhận Đã Nhận Tiền"</strong>.
                </span>
              </div>

            </div>

            {/* Footer */}
            <div className={`p-4 sm:p-5 border-t space-y-2.5 ${
              isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPendingQRPaymentAction(null);
                    setIsQRPaymentModalOpen(false);
                  }}
                  className={`py-3 px-4 rounded-2xl font-bold text-sm border transition-all cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  Hủy / Đóng
                </button>

                <button
                  type="button"
                  onClick={handleConfirmQRPayment}
                  className="py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác Nhận Đã Nhận Tiền</span>
                </button>
              </div>

              {!pendingQRPaymentAction && <button
                type="button"
                onClick={() => {
                  setIsQRPaymentModalOpen(false);
                  setPaymentMethod('TIEN_MAT');
                  const currentInvoice = pendingQRPaymentInvoice;
                  setTimeout(() => {
                    handlePayOrder(currentInvoice, true, false);
                  }, 100);
                }}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  isDarkMode ? 'bg-slate-900 hover:bg-slate-800 text-amber-400 border-slate-800 hover:border-amber-500/40' : 'bg-white hover:bg-amber-50 text-amber-700 border-slate-200 hover:border-amber-300'
                }`}
              >
                <Banknote className="w-3.5 h-3.5 text-amber-500" />
                <span>Khách đổi ý trả Tiền Mặt? Bấm để chuyển sang tính tiền mặt</span>
              </button>}
            </div>

          </div>
        </div>
      )}

    </>
  );
}
