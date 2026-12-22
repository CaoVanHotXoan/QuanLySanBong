"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import io from 'socket.io-client';
import {
  Search,
  MapPin,
  Clock,
  Phone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  X,
  ShoppingBag,
  Tag,
  QrCode,
  ArrowRight,
  RefreshCw,
  Building2,
  Mail,
  Sparkles,
  Plus,
  Trash2,
  Download
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getSportIcon } from '@/components/VietnamMap';
import FacilityDetailModal from '@/components/FacilityDetailModal';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export interface LoaiSanItem {
  id: number;
  ten_loai: string;
  mo_ta?: string;
  icon?: string;
}

export interface TinhThanhItem {
  id: number;
  ten_tinh: string;
  ten_ngan: string;
  vung_mien: string;
  so_co_so_trong_tinh: number;
}

export interface CoSoItem {
  id: number;
  ten_co_so: string;
  dia_chi: string;
  quan_huyen?: string;
  tinh_thanh?: string;
  so_dien_thoai?: string;
  hinh_anh?: string;
  gio_mo_cua?: string;
  gio_dong_cua?: string;
  tien_ich?: string;
  mo_ta?: string;
  loai_san_chinh?: string;
  ma_chu_san?: number | null;
  da_lien_ket?: boolean;
  so_luong_san?: number;
  gia_thap_nhat?: number;
  gia_cao_nhat?: number;
}

export interface SanConItem {
  id: number;
  ten_san: string;
  ma_loai_san: number;
  ten_loai: string;
  don_gia_phut: number;
  don_gia_gio?: number;
  trang_thai: string;
  hinh_anh?: string;
  tien_ich?: string;
  ma_co_so?: number;
}

export interface DichVuItem {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
  hinh_anh?: string;
  ma_chu_san?: number | null;
}

export interface AvailableVoucherItem {
  id: number;
  ma_code: string;
  tieu_de: string;
  loai_giam: string;
  gia_tri_giam: number | string;
  giam_toi_da?: number | string | null;
  don_toi_thieu?: number | string | null;
  ma_co_so?: number | null;
  ma_chu_san?: number | null;
  ten_co_so?: string | null;
}

export interface CartItem {
  id: string;
  san: SanConItem;
  slotStart: string;
  slotEnd: string;
  ngay_da: string;
  durationMin: number;
  gioKetThuc: string;
  giaTien: number;
  holdSlotKeys: string[];
}

export const DEFAULT_HOURS = Array.from({ length: 18 }, (_, i) => {
  const h = i + 6;
  const start = `${String(h).padStart(2, '0')}:00`;
  const end = `${String(h + 1).padStart(2, '0')}:00`;
  return { start, end, label: `${h}h` };
});

export function addMinutesToTime(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function timeToMinutes(timeStr?: string | null, fallback = 0): number {
  if (!timeStr) return fallback;
  const clean = String(timeStr).trim();
  if (clean === '24:00') return 24 * 60;
  const parts = clean.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return fallback;
  return parts[0] * 60 + parts[1];
}

export function isTimeOverlapping(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function formatVietnameseDate(isoDate: string): string {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = days[d.getDay()];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dayName}, ${dd}/${mm}/${yyyy}`;
}

export function toLocalDateISO(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function useDatSanPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);
  const detailRef = useRef<HTMLDivElement>(null);
  const listSectionRef = useRef<HTMLElement>(null);
  const socketRef = useRef<any>(null);

  const [currentUser, setCurrentUser] = useState<any>(null);

  // Dữ liệu bộ lọc & phân trang cơ sở (10 cơ sở / trang)
  const [loaiSanList, setLoaiSanList] = useState<LoaiSanItem[]>([]);
  const [tinhList, setTinhList] = useState<TinhThanhItem[]>([]);
  const [coSoList, setCoSoList] = useState<CoSoItem[]>([]);
  const [coSoPage, setCoSoPage] = useState<number>(1);
  const [coSoTotal, setCoSoTotal] = useState<number>(0);
  const [coSoTotalPages, setCoSoTotalPages] = useState<number>(1);
  const [isLoadingCoSo, setIsLoadingCoSo] = useState<boolean>(true);

  // Trạng thái bộ lọc
  const filterBarRef = useRef<HTMLDivElement>(null);
  const [openFilterMenu, setOpenFilterMenu] = useState<'TINH' | 'PHUONG' | 'SPORT' | null>(null);
  const [tinhSearch, setTinhSearch] = useState<string>('');
  const [phuongXaSearch, setPhuongXaSearch] = useState<string>('');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [selectedTinh, setSelectedTinh] = useState<string>('ALL');
  const [selectedPhuongXa, setSelectedPhuongXa] = useState<string>('ALL');
  const [phuongXaList, setPhuongXaList] = useState<Array<{ phuong_xa: string; ten_phuong_xa: string }>>([]);
  const [isLoadingPhuongXa, setIsLoadingPhuongXa] = useState<boolean>(false);
  const [selectedSport, setSelectedSport] = useState<string>('ALL');
  const [onlyOnline, setOnlyOnline] = useState<boolean>(false);

  useEffect(() => {
    if (!openFilterMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        setOpenFilterMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFilterMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [openFilterMenu]);

  // Cơ sở đang chọn & danh sách sân con + dịch vụ của cơ sở
  const [selectedCoSo, setSelectedCoSo] = useState<CoSoItem | null>(null);
  const [childCourts, setChildCourts] = useState<SanConItem[]>([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);
  const [isMobileDetailModalOpen, setIsMobileDetailModalOpen] = useState<boolean>(false);
  const [isFacilityDetailModalOpen, setIsFacilityDetailModalOpen] = useState<boolean>(false);
  const [reviewDonIdFromQuery, setReviewDonIdFromQuery] = useState<number | null>(null);
  const [dichVuList, setDichVuList] = useState<DichVuItem[]>([]);

  // Lịch & Đặt sân
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateISO());
  const [courtFilterId, setCourtFilterId] = useState<string>('ALL');
  const [onlyEmptySlots, setOnlyEmptySlots] = useState<boolean>(false);
  const [timeSlots, setTimeSlots] = useState<{ start: string; end: string; label: string }[]>(DEFAULT_HOURS);
  const [rawBookings, setRawBookings] = useState<any[]>([]);
  const [lockedTimeSlots, setLockedTimeSlots] = useState<{ id: number; ma_san: number; gio_bat_dau: string; gio_ket_thuc: string; ly_do?: string | null }[]>([]);
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);
  const [myLockedSlotIds, setMyLockedSlotIds] = useState<string[]>([]);

  // Giỏ hàng & Thanh toán
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  // Đặt sân theo tháng (Lịch cố định)
  const addMonthsISO = (dateStr: string, months: number) => {
    const d = new Date(`${dateStr}T00:00:00`);
    d.setMonth(d.getMonth() + months);
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const formatDateDMY = (iso: string) => {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '';
    const [y, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  };
  const [bookingMode, setBookingMode] = useState<'DAILY' | 'MONTHLY'>('DAILY');
  const [monthlyLockedSlots, setMonthlyLockedSlots] = useState<{
    id: number;
    ma_san: number;
    ngay_khoa: string;
    gio_bat_dau: string;
    gio_ket_thuc: string;
    ly_do?: string | null;
  }[]>([]);
  const [monthlyForm, setMonthlyForm] = useState(() => {
    const start = toLocalDateISO();
    return {
      ma_san_list: [] as string[],
      months: 1 as 1 | 2 | 3,
      tu_ngay: start,
      den_ngay: addMonthsISO(start, 1),
      weekdays: ['2', '4', '6'] as string[],
      gio_bat_dau: '',
      gio_ket_thuc: '',
      ten_doi_bong: '',
      so_dien_thoai: '',
      loai_thanh_toan: 'COC_30' as 'COC_30' | 'TOAN_BO',
      bo_qua_ngay_trung: true
    };
  });
  const [monthlyPreview, setMonthlyPreview] = useState<{
    isLoading: boolean;
    error: string;
    tong_quan: any;
    chi_tiet_ngay: any[];
  }>({ isLoading: false, error: '', tong_quan: null, chi_tiet_ngay: [] });
  const [monthlySuggestions, setMonthlySuggestions] = useState<Array<{
    gio_bat_dau: string;
    gio_ket_thuc: string;
    thoi_luong_phut: number;
    so_buoi_hop_le: number;
  }>>([]);
  const [isLoadingMonthlySuggestions, setIsLoadingMonthlySuggestions] = useState<boolean>(false);
  const [monthlyQrModal, setMonthlyQrModal] = useState<{
    isOpen: boolean;
    isCreating: boolean;
    isChecking: boolean;
    isPaid: boolean;
    data: any;
    error: string;
  }>({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
  const [monthlyHoldSecondsLeft, setMonthlyHoldSecondsLeft] = useState<number>(0);
  const [monthlyHoldKeys, setMonthlyHoldKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!isMobileDetailModalOpen || typeof window === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    const syncBodyScrollLock = () => {
      if (window.innerWidth < 768) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = prevOverflow;
      }
    };
    syncBodyScrollLock();
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isCheckoutOpen) setIsMobileDetailModalOpen(false);
    };
    window.addEventListener('resize', syncBodyScrollLock);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('resize', syncBodyScrollLock);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isMobileDetailModalOpen, isCheckoutOpen]);
  const [checkoutStep, setCheckoutStep] = useState<'FORM' | 'QR' | 'SUCCESS'>('FORM');
  const [bookingForm, setBookingForm] = useState({
    ho_ten: '',
    so_dien_thoai: '',
    ghi_chu: '',
    loai_thanh_toan: 'DAT_COC' as 'DAT_COC' | 'TRA_HET',
    dich_vu_chon: {} as Record<number, number>
  });

  // Voucher
  const [voucherCode, setVoucherCode] = useState<string>('');
  const [appliedVoucher, setAppliedVoucher] = useState<any>(null);
  const [voucherMsg, setVoucherMsg] = useState<string>('');
  const [voucherStatusType, setVoucherStatusType] = useState<'success' | 'error' | ''>('');
  const [voucherLoadResult, setVoucherLoadResult] = useState<{
    key: string;
    vouchers: AvailableVoucherItem[];
    error: string;
  } | null>(null);
  const [isCheckingVoucher, setIsCheckingVoucher] = useState<boolean>(false);

  // PayOS QR, đếm ngược giữ chỗ 10 phút & Toast
  const [payOSData, setPayOSData] = useState<any>(null);
  const [isCreatingPayOS, setIsCreatingPayOS] = useState<boolean>(false);
  const [isCheckingPayOS, setIsCheckingPayOS] = useState<boolean>(false);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(600);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);
  const voucherQueryKey = selectedCoSo?.id ? `${selectedCoSo.id}:${currentUser?.id || ''}` : '';
  const currentVoucherLoadResult = voucherLoadResult?.key === voucherQueryKey ? voucherLoadResult : null;
  const availableVouchers = currentVoucherLoadResult?.vouchers || [];
  const voucherLoadError = currentVoucherLoadResult?.error || '';
  const isLoadingVouchers = Boolean(selectedCoSo?.id && !currentVoucherLoadResult);

  const showToast = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  }, []);

  // Bộ đếm ngược 10 phút giữ chỗ đặt sân
  useEffect(() => {
    if (cart.length === 0) {
      setHoldSecondsLeft(600);
      return;
    }
    if (checkoutStep === 'SUCCESS') return;

    const timer = setInterval(() => {
      setHoldSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          socketRef.current?.emit('unlock_all');
          setMyLockedSlotIds([]);
          setCart([]);
          setIsCheckoutOpen(false);
          setPayOSData(null);
          showToast('error', 'Đã hết 10 phút giữ chỗ đặt sân. Vui lòng chọn lại khung giờ!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cart.length, checkoutStep, showToast]);

  // Đồng bộ user đang đăng nhập
  useEffect(() => {
    const syncUser = () => {
      try {
        const raw = localStorage.getItem('auth_user') || localStorage.getItem('soccer_current_user');
        if (raw) {
          const u = JSON.parse(raw);
          setCurrentUser(u);
          setBookingForm((p) => ({
            ...p,
            ho_ten: u.ho_ten || '',
            so_dien_thoai: u.so_dien_thoai || ''
          }));
          setMonthlyForm((p) => ({
            ...p,
            ten_doi_bong: p.ten_doi_bong || u.ho_ten || '',
            so_dien_thoai: p.so_dien_thoai || u.so_dien_thoai || ''
          }));
        } else {
          setCurrentUser(null);
        }
      } catch (_e) {}
    };
    syncUser();
    window.addEventListener('app:user-updated', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('app:user-updated', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  // Kết nối Socket.IO Real-time giữ chỗ & cập nhật lịch
  useEffect(() => {
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('slots_updated', (keys: string[]) => {
      if (Array.isArray(keys)) setLockedSlots(keys);
    });

    socket.on('booking_updated', () => {
      fetchLichSan(selectedDate);
    });

    socket.on('payment_success', (payload: any) => {
      if (payOSData?.orderCode && payload?.orderCode === payOSData.orderCode) {
        setCheckoutStep('SUCCESS');
        socketRef.current?.emit('unlock_all');
        setMyLockedSlotIds([]);
        setCart([]);
        fetchLichSan(selectedDate);
      }
    });

    const reloadMeta = () => {
      fetch(`${API_BASE_URL}/dat-san/loai-san`)
        .then((r) => r.json())
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            setLoaiSanList(res.data.filter((l: any) => !String(l.ten_loai || '').toLowerCase().includes('dự bị')));
          }
        })
        .catch(() => {});
      if (selectedCoSo?.id) {
        fetch(`${API_BASE_URL}/co-so/${selectedCoSo.id}`)
          .then((r) => r.json())
          .then((res) => {
            if (res.success && res.data) {
              setSelectedCoSo(res.data);
              setChildCourts(Array.isArray(res.data.danh_sach_san) ? res.data.danh_sach_san : []);
            }
          })
          .catch(() => {});
      }
    };
    socket.on('data_updated', reloadMeta);
    socket.on('pitch_updated', reloadMeta);

    return () => {
      try {
        socket.emit('unlock_all');
        socket.disconnect();
      } catch (_e) {}
    };
  }, [selectedDate, payOSData?.orderCode, selectedCoSo?.id]);

  // Nạp danh mục Loại sân, Tỉnh thành & Khung giờ
  useEffect(() => {
    fetch(`${API_BASE_URL}/dat-san/loai-san`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setLoaiSanList(res.data.filter((l: any) => !String(l.ten_loai || '').toLowerCase().includes('dự bị')));
        }
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/co-so/tinh-thanh`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setTinhList(res.data);
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/dat-san/khung-gio`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const hourSlots = res.data
            .map((kg: any) => ({
              start: (kg.gio_bat_dau || '').substring(0, 5),
              end: (kg.gio_ket_thuc || '').substring(0, 5),
              label: kg.nhan_hien_thi || `${parseInt(kg.gio_bat_dau.split(':')[0], 10)}h`
            }))
            .filter((s: any) => s.start.endsWith(':00'));
          if (hourSlots.length > 0) setTimeSlots(hourSlots);
        }
      })
      .catch(() => {});
  }, []);

  // Nạp danh sách Phường/Xã theo Tỉnh/TP đã chọn (sp_LayPhuongXaTheoTinh)
  useEffect(() => {
    if (selectedTinh === 'ALL') {
      setPhuongXaList([]);
      setSelectedPhuongXa('ALL');
      setPhuongXaSearch('');
      return;
    }
    let active = true;
    setIsLoadingPhuongXa(true);
    fetch(`${API_BASE_URL}/co-so/ban-do/phuong-xa?tinh_thanh=${encodeURIComponent(selectedTinh)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        const rows = json?.success && Array.isArray(json.data) ? json.data : [];
        const mapped = rows
          .map((row: any) => ({
            phuong_xa: String(row.phuong_xa || row.ten_day_du || row.ten_phuong_xa || '').trim(),
            ten_phuong_xa: String(row.ten_phuong_xa || row.phuong_xa || '').trim(),
          }))
          .filter((w: { phuong_xa: string }) => w.phuong_xa);
        setPhuongXaList(mapped);
      })
      .catch(() => {
        if (active) setPhuongXaList([]);
      })
      .finally(() => {
        if (active) setIsLoadingPhuongXa(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTinh]);

  // Nạp danh sách cơ sở theo bộ lọc & phân trang (10 cơ sở / trang)
  const fetchCoSoList = useCallback(async () => {
    setIsLoadingCoSo(true);
    try {
      const params = new URLSearchParams();
      if (selectedTinh !== 'ALL') params.set('tinh_thanh', selectedTinh);
      if (selectedTinh !== 'ALL' && selectedPhuongXa !== 'ALL') params.set('quan_huyen', selectedPhuongXa);
      if (selectedSport !== 'ALL') params.set('loai_san_chinh', selectedSport);
      if (onlyOnline) params.set('da_lien_ket', '1');
      if (searchKeyword.trim()) params.set('tu_khoa', searchKeyword.trim());
      params.set('page', String(coSoPage));
      params.set('limit', '10');

      const res = await fetch(`${API_BASE_URL}/co-so?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCoSoList(json.data);
        const total = Number(json.total ?? json.data.length);
        setCoSoTotal(total);
        setCoSoTotalPages(Number(json.totalPages ?? Math.max(1, Math.ceil(total / 10))));
      }
    } catch (e) {
      console.error('Lỗi tải danh sách cơ sở:', e);
    } finally {
      setIsLoadingCoSo(false);
    }
  }, [selectedTinh, selectedPhuongXa, selectedSport, onlyOnline, searchKeyword, coSoPage]);

  useEffect(() => {
    fetchCoSoList();
  }, [fetchCoSoList]);

  // Nạp chi tiết 1 cơ sở & danh sách sân con + dịch vụ của chủ sân đó
  const handleSelectCoSo = useCallback(async (csId: number, autoScroll = true) => {
    if (autoScroll) {
      setIsMobileDetailModalOpen(true);
    }
    setIsLoadingDetail(true);
    setCourtFilterId('ALL');
    try {
      const res = await fetch(`${API_BASE_URL}/co-so/${csId}`);
      const json = await res.json();
      const rawCoSo = json.data?.co_so || (json.data?.id ? json.data : null);
      if (json.success && rawCoSo) {
        const cs: CoSoItem = rawCoSo;
        const courts: SanConItem[] = (json.data.danh_sach_san || []).map((c: any) => ({
          ...c,
          ma_co_so: cs.id
        }));
        setSelectedCoSo(cs);
        setChildCourts(courts);
        setCart((prev) => {
          if (prev.length > 0 && prev.some((item) => Number(item.san.ma_co_so) !== Number(cs.id))) {
            socketRef.current?.emit('unlock_all');
            setMyLockedSlotIds([]);
            setAppliedVoucher(null);
            setVoucherCode('');
            setVoucherMsg('');
            setVoucherStatusType('');
            return [];
          }
          return prev;
        });

        // Tải dịch vụ đúng theo cơ sở đang chọn (ma_co_so)
        const dvUrl = cs.id
          ? `${API_BASE_URL}/dich-vu?ma_co_so=${cs.id}`
          : (cs.ma_chu_san ? `${API_BASE_URL}/dich-vu?ma_chu_san=${cs.ma_chu_san}` : `${API_BASE_URL}/dich-vu`);
        fetch(dvUrl)
          .then((r) => r.json())
          .then((dvJson) => {
            if (dvJson.success && Array.isArray(dvJson.data)) setDichVuList(dvJson.data);
          })
          .catch(() => {});

        if (autoScroll && typeof window !== 'undefined' && window.innerWidth >= 768) {
          setTimeout(() => {
            detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        }
      }
    } catch (e) {
      console.error('Lỗi tải chi tiết cơ sở:', e);
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  // Tự động mở modal chi tiết & đánh giá khi chuyển từ Lịch sử đặt sân (/history) sang
  useEffect(() => {
    if (!router.isReady) return;
    const rawCoSoId = Number(router.query.coSoId);
    const rawReviewDonId = Number(router.query.reviewDonId);
    if (Number.isSafeInteger(rawCoSoId) && rawCoSoId > 0) {
      setReviewDonIdFromQuery(Number.isSafeInteger(rawReviewDonId) && rawReviewDonId > 0 ? rawReviewDonId : null);
      handleSelectCoSo(rawCoSoId, false);
      setIsFacilityDetailModalOpen(true);
    }
  }, [router.isReady, router.query.coSoId, router.query.reviewDonId, handleSelectCoSo]);

  // Reset voucher khi đổi cơ sở khác
  useEffect(() => {
    setVoucherCode('');
    setAppliedVoucher(null);
    setVoucherMsg('');
    setVoucherStatusType('');
  }, [selectedCoSo?.id]);

  // Tải danh sách voucher riêng của cơ sở đang chọn
  useEffect(() => {
    if (!selectedCoSo?.id) return;
    const controller = new AbortController();
    const queryKey = `${selectedCoSo.id}:${currentUser?.id || ''}`;
    const qs = new URLSearchParams({ ma_co_so: String(selectedCoSo.id) });
    if (currentUser?.id) qs.set('ma_nguoi_dung', String(currentUser.id));
    fetch(`${API_BASE_URL}/khuyen-mai?${qs.toString()}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json) => {
        if (!json?.success || !Array.isArray(json.data)) {
          throw new Error(json?.message || 'Phản hồi danh sách voucher không hợp lệ.');
        }
        setVoucherLoadResult({ key: queryKey, vouchers: json.data, error: '' });
      })
      .catch((error) => {
        if (error?.name === 'AbortError') return;
        console.error('Lỗi tải voucher của cơ sở:', error);
        setVoucherLoadResult({
          key: queryKey,
          vouchers: [],
          error: 'Không thể tải danh sách ưu đãi của cơ sở. Vui lòng thử lại.'
        });
      });

    return () => controller.abort();
  }, [selectedCoSo?.id, currentUser?.id, isCheckoutOpen]);

  // Nhận query params từ Trang chủ (?sport=...) hoặc Bản đồ (?co_so_id=...)
  useEffect(() => {
    if (!router.isReady) return;
    const qSport = router.query.sport ? String(router.query.sport) : '';
    const qTinh = router.query.tinh ? String(router.query.tinh) : '';
    const qCoSoId = router.query.co_so_id ? Number(router.query.co_so_id) : 0;

    if (qSport) {
      setSelectedSport(qSport);
      setCoSoPage(1);
    }
    if (qTinh) {
      setSelectedTinh(qTinh);
      setCoSoPage(1);
    }
    if (qCoSoId > 0) {
      handleSelectCoSo(qCoSoId, true);
    }
  }, [router.isReady, router.query.sport, router.query.tinh, router.query.co_so_id, handleSelectCoSo]);

  // Nếu chưa chọn cơ sở cụ thể, tự chọn cơ sở đầu tiên trong danh sách kết quả để hiển thị ngay bên dưới
  useEffect(() => {
    if (!router.isReady) return;
    if (router.query.co_so_id) return;
    if (!selectedCoSo && coSoList.length > 0) {
      const preferred = coSoList.find((c) => Boolean(c.da_lien_ket || c.ma_chu_san)) || coSoList[0];
      if (preferred) handleSelectCoSo(preferred.id, false);
    }
  }, [router.isReady, router.query.co_so_id, coSoList, selectedCoSo, handleSelectCoSo]);

  // Tải lịch đặt sân theo ngày
  const fetchLichSan = useCallback(async (ngay: string) => {
    try {
      const [res, lockRes] = await Promise.all([
        fetch(`${API_BASE_URL}/dat-san/lich-san?ngay_da=${ngay}`),
        fetch(`${API_BASE_URL}/dat-san/khoa-khung-gio?ngay_khoa=${ngay}`)
      ]);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setRawBookings(json.data);
      }
      const lockJson = await lockRes.json();
      if (lockJson.success && Array.isArray(lockJson.data)) {
        setLockedTimeSlots(lockJson.data);
      } else {
        setLockedTimeSlots([]);
      }
    } catch (e) {
      console.error('Lỗi tải lịch sân:', e);
    }
  }, []);

  useEffect(() => {
    if (!monthlyQrModal.isOpen || monthlyQrModal.isPaid || !monthlyQrModal.data?.orderCode) return;
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/kiem-tra-thanh-toan/${monthlyQrModal.data.orderCode}`);
        const json = await res.json();
        if (active && json?.status === 'PAID') {
          if (monthlyHoldKeys.length > 0) {
            socketRef.current?.emit('unlock_slots', monthlyHoldKeys);
            setMonthlyHoldKeys([]);
          }
          setMonthlyHoldSecondsLeft(0);
          setMonthlyQrModal((p) => ({ ...p, isPaid: true, isChecking: false, error: '' }));
          showToast('success', 'Thanh toán thành công! Đã tạo hợp đồng đặt sân theo tháng.');
          fetchLichSan(selectedDate);
        }
      } catch (_e) {}
    };
    const timer = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [monthlyQrModal.isOpen, monthlyQrModal.isPaid, monthlyQrModal.data?.orderCode, selectedDate, showToast, fetchLichSan]);

  // Đếm ngược 10 phút giữ chỗ khi đang mở QR thanh toán đặt tháng
  useEffect(() => {
    if (!monthlyQrModal.isOpen || monthlyQrModal.isPaid || !monthlyQrModal.data) return;
    if (monthlyHoldSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setMonthlyHoldSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (monthlyHoldKeys.length > 0) {
            socketRef.current?.emit('unlock_slots', monthlyHoldKeys);
            setMonthlyHoldKeys([]);
          }
          setMonthlyQrModal({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
          showToast('error', 'Đã hết 10 phút giữ chỗ thanh toán đặt tháng. Vui lòng tạo lại mã mới!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [monthlyQrModal.isOpen, monthlyQrModal.isPaid, monthlyQrModal.data, monthlyHoldSecondsLeft, monthlyHoldKeys, showToast]);

  useEffect(() => {
    fetchLichSan(selectedDate);
  }, [selectedDate, fetchLichSan]);

  // Tải danh sách khung giờ đã bị chủ sân khóa trong khoảng ngày đặt theo tháng
  useEffect(() => {
    if (bookingMode !== 'MONTHLY' || !selectedCoSo?.id || !monthlyForm.tu_ngay || !monthlyForm.den_ngay) return;
    let active = true;
    fetch(`${API_BASE_URL}/dat-san/khoa-khung-gio-khoang?tu_ngay=${monthlyForm.tu_ngay}&den_ngay=${monthlyForm.den_ngay}&ma_co_so=${selectedCoSo.id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json?.success && Array.isArray(json.data)) {
          setMonthlyLockedSlots(json.data);
        } else {
          setMonthlyLockedSlots([]);
        }
      })
      .catch(() => {
        if (active) setMonthlyLockedSlots([]);
      });
    return () => { active = false; };
  }, [bookingMode, selectedCoSo?.id, monthlyForm.tu_ngay, monthlyForm.den_ngay]);

  // Giờ mở cửa / đóng cửa của cơ sở (do Chủ sân quản lý trong Dashboard)
  const facilityOpenMin = useMemo(
    () => timeToMinutes(selectedCoSo?.gio_mo_cua || '06:00', 360),
    [selectedCoSo?.gio_mo_cua]
  );
  const facilityCloseMin = useMemo(
    () => timeToMinutes(selectedCoSo?.gio_dong_cua || '23:00', 23 * 60),
    [selectedCoSo?.gio_dong_cua]
  );

  // Lọc các khung giờ bắt đầu hợp lệ nằm trong thời gian hoạt động trong ngày (VD: 06:00 -> 21:00 thì hiển thị 06:00..20:00)
  const facilityTimeSlots = useMemo(() => {
    return timeSlots.filter((s) => {
      const sMin = timeToMinutes(s.start, -1);
      const eMin = timeToMinutes(s.end, 9999);
      return sMin >= facilityOpenMin && eMin <= facilityCloseMin;
    });
  }, [timeSlots, facilityOpenMin, facilityCloseMin]);

  // Sân con hiển thị trên bảng lịch (giữ cả sân đang khóa để hiển thị trạng thái Khóa Sân rõ ràng)
  const visibleCourts = useMemo(() => {
    let list = [...childCourts];
    if (selectedSport !== 'ALL') {
      const matchedBySport = list.filter((s) => {
        const l = (s.ten_loai || '').toLowerCase();
        const f = selectedSport.toLowerCase();
        return l === f || (f === 'tennis' && l === 'quần vợt') || (f === 'quần vợt' && l === 'tennis');
      });
      if (matchedBySport.length > 0) list = matchedBySport;
    }
    if (courtFilterId !== 'ALL') {
      list = list.filter((s) => String(s.id) === courtFilterId);
    }
    return list;
  }, [childCourts, selectedSport, courtFilterId]);

  const isSlotPast = useCallback((slotStart: string) => {
    const today = toLocalDateISO();
    if (selectedDate < today) return true;
    if (selectedDate > today) return false;
    const now = new Date();
    const [h, m] = slotStart.split(':').map(Number);
    return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
  }, [selectedDate]);

  const getSlotStatus = useCallback((sanId: number, slotStart: string, slotEnd: string, sanTrangThai?: string) => {
    if (sanTrangThai && sanTrangThai !== 'SAN_SANG') return 'LOCKED_PITCH';
    if (timeToMinutes(slotStart, 0) < facilityOpenMin || timeToMinutes(slotEnd, 9999) > facilityCloseMin) return 'CLOSED';
    if (isSlotPast(slotStart)) return 'PAST';
    const isOwnerLocked = lockedTimeSlots.some(
      (k) => Number(k.ma_san) === Number(sanId) && isTimeOverlapping(slotStart, slotEnd, k.gio_bat_dau, k.gio_ket_thuc)
    );
    if (isOwnerLocked) return 'LOCKED_PITCH';
    const booked = rawBookings.some((b) => {
      if (b.ma_san !== sanId) return false;
      const valid = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT'];
      if (!valid.includes(b.trang_thai)) return false;
      const bs = (b.gio_bat_dau || '').substring(0, 5);
      const be = (b.gio_ket_thuc || '').substring(0, 5);
      return isTimeOverlapping(slotStart, slotEnd, bs, be);
    });
    if (booked) return 'BOOKED';

    const lockKey = `${selectedDate}_${sanId}_${slotStart}`;
    if (cart.some((c) => c.holdSlotKeys.includes(lockKey))) return 'SELECTED';
    if (lockedSlots.includes(lockKey) && !myLockedSlotIds.includes(lockKey)) return 'LOCKED_OTHER';
    return 'AVAILABLE';
  }, [facilityOpenMin, facilityCloseMin, isSlotPast, lockedTimeSlots, rawBookings, selectedDate, cart, lockedSlots, myLockedSlotIds]);

  const visibleTimeSlots = useMemo(() => {
    if (!onlyEmptySlots) return facilityTimeSlots;
    return facilityTimeSlots.filter((slot) =>
      visibleCourts.some((san) => {
        const status = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);
        return status === 'AVAILABLE' || status === 'SELECTED';
      })
    );
  }, [facilityTimeSlots, onlyEmptySlots, visibleCourts, getSlotStatus]);

  const minutesToTimeStr = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const isMonthlyRangeLocked = useCallback((startStr: string, endStr: string) => {
    if (!startStr || !endStr || monthlyLockedSlots.length === 0) return false;
    const selectedCourts = monthlyForm.ma_san_list;
    const selectedWeekdays = monthlyForm.weekdays;
    if (selectedCourts.length === 0) return false;
    const dayMap = ['CN', '2', '3', '4', '5', '6', '7'];
    return monthlyLockedSlots.some((k) => {
      if (!selectedCourts.includes(String(k.ma_san))) return false;
      if (k.ngay_khoa) {
        if (selectedWeekdays.length === 0) return false;
        const d = new Date(`${String(k.ngay_khoa).slice(0, 10)}T00:00:00`);
        const code = dayMap[d.getDay()];
        if (!selectedWeekdays.includes(code)) return false;
      }
      return isTimeOverlapping(startStr, endStr, k.gio_bat_dau, k.gio_ket_thuc);
    });
  }, [monthlyLockedSlots, monthlyForm.ma_san_list, monthlyForm.weekdays]);

  // Tự động xóa giờ bắt đầu/kết thúc cố định nếu rơi vào khung giờ đã khóa hoặc ngoài giờ hoạt động
  useEffect(() => {
    if (bookingMode !== 'MONTHLY' || !monthlyForm.gio_bat_dau) return;
    const startMin = timeToMinutes(monthlyForm.gio_bat_dau, -1);
    const minEndStr = minutesToTimeStr(startMin + 60);
    if (startMin < facilityOpenMin || startMin + 60 > facilityCloseMin || isMonthlyRangeLocked(monthlyForm.gio_bat_dau, minEndStr)) {
      setMonthlyForm((prev) => ({ ...prev, gio_bat_dau: '', gio_ket_thuc: '' }));
      return;
    }
    if (monthlyForm.gio_ket_thuc) {
      const endMin = timeToMinutes(monthlyForm.gio_ket_thuc, -1);
      if (endMin > facilityCloseMin || isMonthlyRangeLocked(monthlyForm.gio_bat_dau, monthlyForm.gio_ket_thuc)) {
        setMonthlyForm((prev) => ({ ...prev, gio_ket_thuc: '' }));
      }
    }
  }, [bookingMode, monthlyForm.gio_bat_dau, monthlyForm.gio_ket_thuc, facilityOpenMin, facilityCloseMin, isMonthlyRangeLocked]);

  const redirectToLoginForBooking = () => {
    showToast('info', 'Vui lòng đăng nhập tài khoản để thực hiện đặt sân!');
    const returnUrl = router.asPath && router.asPath.startsWith('/') ? router.asPath : '/dat-san';
    setTimeout(() => {
      router.push(`/?login=true&redirect=${encodeURIComponent(returnUrl)}`);
    }, 650);
  };

  const isAuthExpiredResponse = (status: number, message?: string) => {
    if (status === 401) return true;
    if (status === 403) {
      const msg = String(message || '').toLowerCase();
      return msg.includes('token') || msg.includes('hết hạn') || msg.includes('đăng nhập');
    }
    return false;
  };

  const handleExpiredSession = () => {
    try {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('token');
      localStorage.removeItem('soccer_current_user');
      window.dispatchEvent(new Event('app:logout'));
    } catch (_e) {}
    setCurrentUser(null);
    setIsCheckoutOpen(false);
    setMonthlyQrModal({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
    showToast('error', 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại!');
    const returnUrl = router.asPath && router.asPath.startsWith('/') ? router.asPath : '/dat-san';
    setTimeout(() => {
      router.push(`/?login=true&redirect=${encodeURIComponent(returnUrl)}`);
    }, 900);
  };

  const handleToggleSlot = (san: SanConItem, slot: { start: string; end: string }) => {
    if (san.trang_thai && san.trang_thai !== 'SAN_SANG') {
      showToast('error', `${san.ten_san} hiện đang bị khóa hoặc bảo trì!`);
      return;
    }

    // Bắt buộc đăng nhập trước khi chọn ca & đặt sân
    if (!currentUser) {
      redirectToLoginForBooking();
      return;
    }

    const lockKey = `${selectedDate}_${san.id}_${slot.start}`;
    const st = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);

    if (st === 'PAST') {
      showToast('error', `Khung giờ ${slot.start} hôm nay đã qua.`);
      return;
    }
    if (st === 'CLOSED') {
      showToast('error', `Ngoài giờ hoạt động của cơ sở (${selectedCoSo?.gio_mo_cua || '06:00'} – ${selectedCoSo?.gio_dong_cua || '23:00'}).`);
      return;
    }
    if (st === 'BOOKED') {
      showToast('error', `Khung giờ ${slot.start} của ${san.ten_san} đã có người đặt.`);
      return;
    }
    if (st === 'LOCKED_OTHER') {
      showToast('info', `Khung giờ ${slot.start} đang được khách khác giữ chỗ.`);
      return;
    }

    const exists = cart.find((c) => c.id === `${san.id}_${selectedDate}_${slot.start}` || c.holdSlotKeys.includes(lockKey));
    if (exists) {
      const nextCart = cart.filter((c) => c.id !== exists.id);
      setCart(nextCart);
      const remainingKeys = nextCart.flatMap((i) => i.holdSlotKeys);
      socketRef.current?.emit('unlock_all');
      if (remainingKeys.length > 0) socketRef.current?.emit('lock_slots', remainingKeys);
      setMyLockedSlotIds(remainingKeys);
      return;
    }

    const existingCoSoId = cart.length > 0 ? Number(cart[0].san.ma_co_so || 0) : 0;
    const currentCoSoId = Number(san.ma_co_so || selectedCoSo?.id || 0);
    if (cart.length > 0 && existingCoSoId > 0 && currentCoSoId > 0 && existingCoSoId !== currentCoSoId) {
      showToast('error', 'Không thể đặt chung đơn từ 2 cơ sở khác nhau. Vui lòng xóa sân cũ trước khi chọn sân ở cơ sở mới!');
      return;
    }

    const sameCourtSameDay = cart.find(
      (c) => Number(c.san.id) === Number(san.id) && c.ngay_da === selectedDate
    );
    if (sameCourtSameDay) {
      showToast('info', `Bạn đã chọn ${san.ten_san} trong ngày ${formatDateDMY(selectedDate)} rồi! Bạn có thể chọn sân khác cùng cơ sở hoặc đổi sang ngày khác.`);
      return;
    }

    // Tự động khóa tối đa 2 tiếng (2 ô liên tiếp x 60 phút) nếu các ô thời gian đó trống & chưa quá giờ đóng cửa
    const holdSlotKeys: string[] = [lockKey];
    const nextHourStart = addMinutesToTime(slot.start, 60);
    const nextHourEnd = addMinutesToTime(slot.start, 120);
    if (
      timeToMinutes(nextHourEnd, 9999) <= facilityCloseMin &&
      getSlotStatus(san.id, nextHourStart, nextHourEnd, san.trang_thai) === 'AVAILABLE'
    ) {
      holdSlotKeys.push(`${selectedDate}_${san.id}_${nextHourStart}`);
    }

    const durationMin = 60;
    const donGiaPhut = Number(san.don_gia_phut) || 5000;
    const item: CartItem = {
      id: `${san.id}_${selectedDate}_${slot.start}`,
      san,
      slotStart: slot.start,
      slotEnd: slot.end,
      ngay_da: selectedDate,
      durationMin,
      gioKetThuc: addMinutesToTime(slot.start, durationMin),
      giaTien: durationMin * donGiaPhut,
      holdSlotKeys
    };

    const nextCart = [...cart, item];
    if (cart.length === 0) setHoldSecondsLeft(600);
    setCart(nextCart);
    const allKeys = nextCart.flatMap((i) => i.holdSlotKeys);
    socketRef.current?.emit('lock_slots', allKeys);
    setMyLockedSlotIds(allKeys);
  };

  const handleChangeDuration = (itemId: string, minutes: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const endStr = addMinutesToTime(item.slotStart, minutes);
        if (timeToMinutes(endStr, 9999) > facilityCloseMin) {
          showToast('error', `Cơ sở đóng cửa lúc ${selectedCoSo?.gio_dong_cua || '23:00'}. Không thể chọn ${minutes} phút!`);
          return item;
        }
        if (minutes > 60 && item.holdSlotKeys.length < 2) {
          showToast('error', `Ca tiếp theo lúc ${addMinutesToTime(item.slotStart, 60)} không trống để kéo dài ${minutes} phút.`);
          return item;
        }
        const donGiaPhut = Number(item.san.don_gia_phut) || 5000;
        return {
          ...item,
          durationMin: minutes,
          gioKetThuc: endStr,
          giaTien: minutes * donGiaPhut
        };
      })
    );
  };

  // Tính tổng tiền
  const tienSanTong = useMemo(() => cart.reduce((s, c) => s + c.giaTien, 0), [cart]);
  const tienDichVuTong = useMemo(() => {
    return Object.entries(bookingForm.dich_vu_chon).reduce((sum, [idStr, qty]) => {
      const dv = dichVuList.find((d) => d.id === Number(idStr));
      return sum + (dv ? Number(dv.don_gia) * qty : 0);
    }, 0);
  }, [bookingForm.dich_vu_chon, dichVuList]);
  const tienGiamVoucher = Number(appliedVoucher?.tien_giam || 0);
  const tongThanhToan = Math.max(0, tienSanTong + tienDichVuTong - tienGiamVoucher);
  const soTienThanhToan =
    bookingForm.loai_thanh_toan === 'DAT_COC' ? Math.round(tongThanhToan * 0.3) : tongThanhToan;

  const cancelPendingPayOSOrder = useCallback(async (orderCode?: number | string | null) => {
    if (!orderCode) return;
    try {
      await fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode })
      });
    } catch (_e) {}
  }, []);

  const handleApplyVoucher = async (overrideCode?: string) => {
    const codeToCheck = (typeof overrideCode === 'string' ? overrideCode : voucherCode).trim().toUpperCase();
    if (!codeToCheck) {
      setAppliedVoucher(null);
      setVoucherStatusType('error');
      setVoucherMsg(
        availableVouchers.length > 0
          ? 'Vui lòng nhập mã voucher hoặc chọn nhanh ưu đãi của cơ sở bên dưới.'
          : 'Vui lòng nhập mã voucher trước khi bấm Áp dụng.'
      );
      return;
    }
    setVoucherCode(codeToCheck);
    setIsCheckingVoucher(true);
    try {
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/khuyen-mai/kiem-tra`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ma_code: codeToCheck,
          tong_tien: tienSanTong + tienDichVuTong,
          ngay_da: selectedDate,
          gio_bat_dau: cart[0]?.slotStart || '18:00',
          ma_nguoi_dung: currentUser?.id || null,
          ma_co_so: selectedCoSo?.id || null
        })
      });
      const json = await res.json();
      if (json.success && json.data?.hop_le) {
        setAppliedVoucher(json.data);
        setVoucherStatusType('success');
        setVoucherMsg(`Áp dụng thành công (${codeToCheck}): giảm ${Number(json.data.tien_giam || 0).toLocaleString('vi-VN')} đ`);
      } else {
        setAppliedVoucher(null);
        setVoucherStatusType('error');
        setVoucherMsg(json.data?.ly_do || json.message || 'Mã giảm giá không hợp lệ hoặc không áp dụng cho cơ sở này.');
      }
    } catch (_e) {
      setVoucherStatusType('error');
      setVoucherMsg('Không thể kiểm tra mã giảm giá.');
    } finally {
      setIsCheckingVoucher(false);
    }
  };

  const handleCreatePayOS = async () => {
    if (cart.length === 0) return;
    const distinctCoSoIds = new Set(cart.map((item) => Number(item.san.ma_co_so || 0)).filter(Boolean));
    if (distinctCoSoIds.size > 1) {
      showToast('error', 'Đơn đặt sân chỉ được phép chọn các sân thuộc cùng 1 cơ sở!');
      return;
    }
    const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || localStorage.getItem('token') || '') : '';
    if (!currentUser || !token) {
      redirectToLoginForBooking();
      return;
    }

    setIsCreatingPayOS(true);
    try {
      const isDeposit = bookingForm.loai_thanh_toan === 'DAT_COC';
      const danhSachSanPayload = cart.map((item) => ({
        ma_san: item.san.id,
        ngay_da: item.ngay_da,
        gio_bat_dau: item.slotStart,
        gio_ket_thuc: item.gioKetThuc,
        tien_san: item.giaTien
      }));

      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/tao-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ma_co_so: selectedCoSo?.id || null,
          so_tien: soTienThanhToan,
          amount: soTienThanhToan,
          tong_tien: tongThanhToan,
          loai_thanh_toan: isDeposit ? 'DAT_COC' : 'TRA_HET',
          ghi_chu: bookingForm.ghi_chu || null,
          danh_sach_san: danhSachSanPayload,
          dich_vu_chon: bookingForm.dich_vu_chon,
          ma_voucher: appliedVoucher?.ma_code || undefined,
          tien_giam_gia: tienGiamVoucher || 0
        })
      });
      const data = await res.json();
      if (isAuthExpiredResponse(res.status, data?.message)) {
        handleExpiredSession();
        return;
      }
      if (!res.ok || !data.success || !data.data) {
        showToast('error', data.message || 'Không thể khởi tạo mã thanh toán VietQR.');
        return;
      }
      setPayOSData(data.data);
      setCheckoutStep('QR');
    } catch (_e) {
      showToast('error', 'Lỗi kết nối máy chủ thanh toán.');
    } finally {
      setIsCreatingPayOS(false);
    }
  };

  // Polling tự động kiểm tra trạng thái PayOS
  useEffect(() => {
    if (checkoutStep !== 'QR' || !payOSData?.orderCode) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/trang-thai/${payOSData.orderCode}`);
        const data = await res.json();
        if (data.success && (data.isPaid || data.status === 'PAID')) {
          setCheckoutStep('SUCCESS');
          socketRef.current?.emit('unlock_all');
          setMyLockedSlotIds([]);
          setCart([]);
          fetchLichSan(selectedDate);
        }
      } catch (_e) {}
    }, 3500);
    return () => clearInterval(timer);
  }, [checkoutStep, payOSData?.orderCode, selectedDate, fetchLichSan]);

  const handleManualCheckPayOS = async () => {
    if (!payOSData?.orderCode) return;
    setIsCheckingPayOS(true);
    try {
      const res = await fetch(`${API_BASE_URL}/thanh-toan/payos/trang-thai/${payOSData.orderCode}?manual=1`);
      const data = await res.json();
      if (data.success && (data.isPaid || data.status === 'PAID')) {
        setCheckoutStep('SUCCESS');
        socketRef.current?.emit('unlock_all');
        setMyLockedSlotIds([]);
        setCart([]);
        fetchLichSan(selectedDate);
      } else {
        showToast('info', 'Chưa ghi nhận giao dịch chuyển khoản. Vui lòng quét mã QR và thử lại sau vài giây.');
      }
    } catch (_e) {
      showToast('error', 'Lỗi kiểm tra thanh toán.');
    } finally {
      setIsCheckingPayOS(false);
    }
  };

  const shiftDate = (days: number) => {
    const d = new Date(`${selectedDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    const today = toLocalDateISO();
    const nextIso = toLocalDateISO(d);
    if (nextIso < today) return;
    setSelectedDate(nextIso);
  };

  const isSelectedOnline = Boolean(selectedCoSo && (selectedCoSo.da_lien_ket || selectedCoSo.ma_chu_san) && childCourts.length > 0);


  return {
    router,
    detailRef,
    listSectionRef,
    socketRef,
    currentUser,
    setCurrentUser,
    loaiSanList,
    setLoaiSanList,
    tinhList,
    setTinhList,
    coSoList,
    setCoSoList,
    coSoPage,
    setCoSoPage,
    coSoTotal,
    setCoSoTotal,
    coSoTotalPages,
    setCoSoTotalPages,
    isLoadingCoSo,
    setIsLoadingCoSo,
    filterBarRef,
    openFilterMenu,
    setOpenFilterMenu,
    tinhSearch,
    setTinhSearch,
    phuongXaSearch,
    setPhuongXaSearch,
    searchKeyword,
    setSearchKeyword,
    selectedTinh,
    setSelectedTinh,
    selectedPhuongXa,
    setSelectedPhuongXa,
    phuongXaList,
    setPhuongXaList,
    isLoadingPhuongXa,
    setIsLoadingPhuongXa,
    selectedSport,
    setSelectedSport,
    onlyOnline,
    setOnlyOnline,
    selectedCoSo,
    setSelectedCoSo,
    childCourts,
    setChildCourts,
    isLoadingDetail,
    setIsLoadingDetail,
    isMobileDetailModalOpen,
    setIsMobileDetailModalOpen,
    isFacilityDetailModalOpen,
    setIsFacilityDetailModalOpen,
    reviewDonIdFromQuery,
    setReviewDonIdFromQuery,
    dichVuList,
    setDichVuList,
    selectedDate,
    setSelectedDate,
    courtFilterId,
    setCourtFilterId,
    onlyEmptySlots,
    setOnlyEmptySlots,
    timeSlots,
    setTimeSlots,
    rawBookings,
    setRawBookings,
    lockedTimeSlots,
    setLockedTimeSlots,
    lockedSlots,
    setLockedSlots,
    myLockedSlotIds,
    setMyLockedSlotIds,
    cart,
    setCart,
    isCheckoutOpen,
    setIsCheckoutOpen,
    addMonthsISO,
    formatDateDMY,
    bookingMode,
    setBookingMode,
    monthlyLockedSlots,
    setMonthlyLockedSlots,
    monthlyForm,
    setMonthlyForm,
    monthlyPreview,
    setMonthlyPreview,
    monthlySuggestions,
    setMonthlySuggestions,
    isLoadingMonthlySuggestions,
    setIsLoadingMonthlySuggestions,
    monthlyQrModal,
    setMonthlyQrModal,
    monthlyHoldSecondsLeft,
    setMonthlyHoldSecondsLeft,
    monthlyHoldKeys,
    setMonthlyHoldKeys,
    checkoutStep,
    setCheckoutStep,
    bookingForm,
    setBookingForm,
    voucherCode,
    setVoucherCode,
    appliedVoucher,
    setAppliedVoucher,
    voucherMsg,
    setVoucherMsg,
    voucherStatusType,
    setVoucherStatusType,
    voucherLoadResult,
    setVoucherLoadResult,
    isCheckingVoucher,
    setIsCheckingVoucher,
    payOSData,
    setPayOSData,
    isCreatingPayOS,
    setIsCreatingPayOS,
    isCheckingPayOS,
    setIsCheckingPayOS,
    holdSecondsLeft,
    setHoldSecondsLeft,
    toast,
    setToast,
    voucherQueryKey,
    currentVoucherLoadResult,
    availableVouchers,
    voucherLoadError,
    isLoadingVouchers,
    showToast,
    fetchCoSoList,
    handleSelectCoSo,
    fetchLichSan,
    facilityOpenMin,
    facilityCloseMin,
    facilityTimeSlots,
    visibleCourts,
    isSlotPast,
    getSlotStatus,
    visibleTimeSlots,
    minutesToTimeStr,
    isMonthlyRangeLocked,
    redirectToLoginForBooking,
    isAuthExpiredResponse,
    handleExpiredSession,
    handleToggleSlot,
    handleChangeDuration,
    tienSanTong,
    tienDichVuTong,
    tienGiamVoucher,
    tongThanhToan,
    soTienThanhToan,
    cancelPendingPayOSOrder,
    handleApplyVoucher,
    handleCreatePayOS,
    handleManualCheckPayOS,
    shiftDate,
    isSelectedOnline,
    isDarkMode,
  };
}

export type DatSanPageCtx = ReturnType<typeof useDatSanPage>;
