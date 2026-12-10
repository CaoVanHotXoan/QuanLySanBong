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
import Login, { AuthUser } from '../pages/Login/login';
import { useBookingSync } from '../hooks/useBookingSync';
import { useAppTheme } from '../hooks/useAppTheme';


// =====================================================================
// 1. INTERFACES & API CONFIG (ĐỒNG BỘ CSDL SQL SERVER & REALTIME)
// =====================================================================

export interface LoaiSan {
  id: number;
  ten_loai: string;
  mo_ta: string;
  icon?: string | null;
  trang_thai?: boolean;
}

export interface SanBong {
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

export type TrangThaiSlot = 'TRONG' | 'CHO_XAC_NHAN' | 'DA_CHOT';

export interface SlotLichSan {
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

export interface KhungGioItem {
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
export const DEFAULT_TIME_SLOTS: KhungGioItem[] = [];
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
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') : 'http://localhost:5000');

export function isTimeOverlapping(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && endA > startB;
}

export function formatDateToISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseBookingDateISO(rawDate: any): string {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    return `${slashMatch[3]}-${slashMatch[2].padStart(2, '0')}-${slashMatch[1].padStart(2, '0')}`;
  }
  return str.substring(0, 10);
}

// Helper định dạng ngày YYYY-MM-DD sang DD/MM/YYYY (Ngày/Tháng/Năm chuẩn Việt Nam)
export function formatDateDMY(dateVal?: string | Date | null): string {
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

export function isWaitingBookingExpired(order: any, now: Date = new Date()): boolean {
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
export function isBookingExpired(item: any): boolean {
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
export function playNotificationChime() {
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

export interface PitchTimeInputsProps {
  item: SelectedPitchOrder;
  isMainLoadedPitch: boolean;
  maxAvail: string;
  isDarkMode: boolean;
  onUpdatePitchTime: (pitchId: number, newStart: string, newEnd: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info' | 'warning', title?: string) => void;
  calculateMinutesDiff: (start: string, end: string) => number;
  addMinutesToTimeStr: (timeStr: string, minutes: number) => string;
}

export function PitchTimeInputs({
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

