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

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

interface LoaiSanItem {
  id: number;
  ten_loai: string;
  mo_ta?: string;
  icon?: string;
}

interface TinhThanhItem {
  id: number;
  ten_tinh: string;
  ten_ngan: string;
  vung_mien: string;
  so_co_so_trong_tinh: number;
}

interface CoSoItem {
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

interface SanConItem {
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

interface DichVuItem {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
  hinh_anh?: string;
  ma_chu_san?: number | null;
}

interface AvailableVoucherItem {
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

interface CartItem {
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

const DEFAULT_HOURS = Array.from({ length: 18 }, (_, i) => {
  const h = i + 6;
  const start = `${String(h).padStart(2, '0')}:00`;
  const end = `${String(h + 1).padStart(2, '0')}:00`;
  return { start, end, label: `${h}h` };
});

function addMinutesToTime(timeStr: string, minutes: number): string {
  const [h, m] = timeStr.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

function timeToMinutes(timeStr?: string | null, fallback = 0): number {
  if (!timeStr) return fallback;
  const clean = String(timeStr).trim();
  if (clean === '24:00') return 24 * 60;
  const parts = clean.split(':').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return fallback;
  return parts[0] * 60 + parts[1];
}

function isTimeOverlapping(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function formatVietnameseDate(isoDate: string): string {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00`);
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = days[d.getDay()];
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dayName}, ${dd}/${mm}/${yyyy}`;
}

function toLocalDateISO(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function DatSanPage() {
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

        // Tải dịch vụ của chủ sân (hoặc chung)
        const dvUrl = cs.ma_chu_san
          ? `${API_BASE_URL}/dich-vu?ma_chu_san=${cs.ma_chu_san}`
          : `${API_BASE_URL}/dich-vu`;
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

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>Đặt Sân Thể Thao Trực Tuyến | Sport247</title>
        <meta name="description" content="Tìm kiếm, lọc theo tỉnh thành và môn thể thao để xem thông tin chi tiết cơ sở và đặt sân trực tuyến 24/7." />
      </Head>

      <HeaderNav activeTab="schedule" />

      {/* Toast */}
      {toast && (
        <div className="fixed top-24 right-4 z-[9999] max-w-sm">
          <div className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold backdrop-blur-xl ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
                : 'bg-slate-900/95 border-blue-500/50 text-blue-200'
          }`}>
            {toast.message}
          </div>
        </div>
      )}

      <main className="flex-1 pt-24 lg:pt-[120px] pb-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* 1. TIÊU ĐỀ & 4 BỘ LỌC NẰM CÙNG 1 HÀNG TINH GỌN */}
        <section className={`rounded-2xl border p-3.5 sm:p-4 shadow-lg ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight">
                Tìm & Đặt Sân Thể Thao
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black">
                <Sparkles className="w-3 h-3" /> 24/7
              </span>
            </div>
            <Link
              href="/ban-do"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" /> Bản Đồ 34 Tỉnh, Thành
            </Link>
          </div>

          {/* 5 nút: Tìm kiếm | Lọc tỉnh | Lọc phường/xã | Lọc môn thể thao | Hiện đặt online trên cùng 1 hàng */}
          <div ref={filterBarRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
            {/* 1. Tìm kiếm */}
            <div className={`lg:col-span-3 h-10 flex items-center gap-2 px-3 rounded-xl border ${
              isDarkMode ? 'bg-slate-950 border-slate-800 focus-within:border-emerald-500' : 'bg-slate-50 border-slate-300 focus-within:border-emerald-500'
            }`}>
              <Search className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCoSoPage(1);
                }}
                placeholder="Tìm cơ sở, tên sân, quận/huyện..."
                className="w-full bg-transparent text-xs font-semibold outline-none placeholder:text-slate-400"
              />
              {searchKeyword && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchKeyword('');
                    setCoSoPage(1);
                  }}
                  className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Lọc tỉnh (Popover đẹp & tìm nhanh tỉnh) */}
            {(() => {
              const activeTinh = tinhList.find((t) => t.ten_ngan === selectedTinh);
              const filteredTinhs = tinhList.filter((t) =>
                !tinhSearch.trim() ||
                t.ten_tinh.toLowerCase().includes(tinhSearch.trim().toLowerCase()) ||
                t.ten_ngan.toLowerCase().includes(tinhSearch.trim().toLowerCase())
              );
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterMenu((m) => (m === 'TINH' ? null : 'TINH'))}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      selectedTinh !== 'ALL'
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500'
                        : isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60'
                          : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">
                        {activeTinh ? `${activeTinh.ten_tinh} (${activeTinh.so_co_so_trong_tinh})` : 'Tất cả 34 Tỉnh/TP'}
                      </span>
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'TINH' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'TINH' && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-80 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border mb-2 ${
                        isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={tinhSearch}
                          onChange={(e) => setTinhSearch(e.target.value)}
                          placeholder="Tìm nhanh tỉnh / thành phố..."
                          autoFocus
                          className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                        />
                        {tinhSearch && (
                          <button type="button" onClick={() => setTinhSearch('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTinh('ALL');
                            setSelectedPhuongXa('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedTinh === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span>📍 Tất cả 34 Tỉnh / Thành phố</span>
                          {selectedTinh === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {filteredTinhs.map((t) => {
                          const isCurrent = selectedTinh === t.ten_ngan;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setSelectedTinh(t.ten_ngan);
                                setSelectedPhuongXa('ALL');
                                setCoSoPage(1);
                                setOpenFilterMenu(null);
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white font-bold'
                                  : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span className="truncate">{t.ten_tinh}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                                isCurrent
                                  ? 'bg-white/20 text-white'
                                  : isDarkMode ? 'bg-slate-800 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                              }`}>
                                {t.so_co_so_trong_tinh} sân
                              </span>
                            </button>
                          );
                        })}
                        {filteredTinhs.length === 0 && (
                          <div className="py-4 text-center text-xs text-slate-400">Không tìm thấy tỉnh phù hợp</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 2b. Lọc Phường / Xã (chọn sau khi đã chọn Tỉnh/TP) */}
            {(() => {
              const filteredWards = phuongXaList.filter(
                (w) =>
                  !phuongXaSearch.trim() ||
                  w.phuong_xa.toLowerCase().includes(phuongXaSearch.trim().toLowerCase()) ||
                  w.ten_phuong_xa.toLowerCase().includes(phuongXaSearch.trim().toLowerCase())
              );
              const isDisabled = selectedTinh === 'ALL';
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setOpenFilterMenu((m) => (m === 'PHUONG' ? null : 'PHUONG'))}
                    title={isDisabled ? 'Vui lòng chọn Tỉnh/TP trước' : 'Lọc theo Phường / Xã'}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                      isDisabled
                        ? isDarkMode
                          ? 'bg-slate-950/40 border-slate-800/70 text-slate-500 cursor-not-allowed opacity-60'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                        : selectedPhuongXa !== 'ALL'
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500 cursor-pointer'
                          : isDarkMode
                            ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60 cursor-pointer'
                            : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {isDisabled
                          ? 'Phường / Xã'
                          : isLoadingPhuongXa
                            ? 'Đang tải...'
                            : selectedPhuongXa !== 'ALL'
                              ? selectedPhuongXa
                              : 'Tất cả Phường/Xã'}
                      </span>
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'PHUONG' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'PHUONG' && !isDisabled && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-72 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border mb-2 ${
                        isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={phuongXaSearch}
                          onChange={(e) => setPhuongXaSearch(e.target.value)}
                          placeholder="Tìm nhanh phường / xã..."
                          autoFocus
                          className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                        />
                        {phuongXaSearch && (
                          <button type="button" onClick={() => setPhuongXaSearch('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPhuongXa('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedPhuongXa === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span>🏘️ Tất cả Phường / Xã</span>
                          {selectedPhuongXa === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {isLoadingPhuongXa ? (
                          <div className="py-4 text-center text-xs text-slate-400">Đang tải phường/xã...</div>
                        ) : filteredWards.length === 0 ? (
                          <div className="py-4 text-center text-xs text-slate-400">Không tìm thấy phường/xã phù hợp</div>
                        ) : (
                          filteredWards.map((w) => {
                            const isCurrent = selectedPhuongXa === w.phuong_xa;
                            return (
                              <button
                                key={w.phuong_xa}
                                type="button"
                                onClick={() => {
                                  setSelectedPhuongXa(w.phuong_xa);
                                  setCoSoPage(1);
                                  setOpenFilterMenu(null);
                                }}
                                className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  isCurrent
                                    ? 'bg-emerald-600 text-white font-bold'
                                    : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <span className="truncate">{w.phuong_xa}</span>
                                {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 3. Lọc môn thể thao (Popover gọn đẹp cùng hàng) */}
            {(() => {
              const activeSportObj = loaiSanList.find(
                (l) => l.ten_loai.toLowerCase() === selectedSport.toLowerCase()
              );
              const renderSportIcon = (loai?: LoaiSanItem | null, nameFallback?: string) => {
                const name = loai?.ten_loai || nameFallback || '';
                const rawIcon = (loai?.icon || '').trim();
                const isImg =
                  rawIcon.startsWith('http://') ||
                  rawIcon.startsWith('https://') ||
                  rawIcon.startsWith('/') ||
                  rawIcon.startsWith('data:image');
                if (isImg) {
                  return <img src={rawIcon} alt={name} className="w-3.5 h-3.5 object-contain rounded-sm shrink-0" />;
                }
                return <span className="shrink-0">{rawIcon && !rawIcon.includes('-') ? rawIcon : getSportIcon(name)}</span>;
              };
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterMenu((m) => (m === 'SPORT' ? null : 'SPORT'))}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      selectedSport !== 'ALL'
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500'
                        : isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60'
                          : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {selectedSport === 'ALL' ? (
                        <>
                          <span className="shrink-0">🏅</span>
                          <span className="truncate">Tất cả môn thể thao</span>
                        </>
                      ) : (
                        <>
                          {renderSportIcon(activeSportObj, selectedSport)}
                          <span className="truncate">{activeSportObj?.ten_loai || selectedSport}</span>
                        </>
                      )}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'SPORT' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'SPORT' && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-72 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 pb-1.5">
                        Chọn môn thể thao
                      </div>
                      <div className="grid grid-cols-1 gap-1 max-h-72 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSport('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedSport === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span>🏅</span>
                            <span>Tất cả môn thể thao</span>
                          </span>
                          {selectedSport === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {loaiSanList.map((loai) => {
                          const isCurrent = selectedSport.toLowerCase() === loai.ten_loai.toLowerCase();
                          return (
                            <button
                              key={loai.id}
                              type="button"
                              onClick={() => {
                                setSelectedSport(loai.ten_loai);
                                setCoSoPage(1);
                                setOpenFilterMenu(null);
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white'
                                  : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                {renderSportIcon(loai)}
                                <span className="truncate">{loai.ten_loai}</span>
                              </span>
                              {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 4. Hiện đặt online */}
            <div className="lg:col-span-2">
              <button
                type="button"
                aria-pressed={onlyOnline}
                onClick={() => {
                  setOnlyOnline((v) => !v);
                  setCoSoPage(1);
                }}
                className={`w-full h-10 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                  onlyOnline
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
                    : isDarkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-emerald-500'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-emerald-500'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${onlyOnline ? 'text-white' : 'text-emerald-500'}`} />
                <span>Hiện đặt online</span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. DANH SÁCH CƠ SỞ PHÙ HỢP */}
        <section ref={listSectionRef} className="space-y-3 scroll-mt-24">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-black">
              {isLoadingCoSo ? 'Đang tìm cơ sở...' : `Danh Sách Cơ Sở (${coSoTotal} kết quả)`}
            </h2>
            {(selectedTinh !== 'ALL' || selectedSport !== 'ALL' || searchKeyword || onlyOnline) && (
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword('');
                  setSelectedTinh('ALL');
                  setSelectedSport('ALL');
                  setOnlyOnline(false);
                  setCoSoPage(1);
                }}
                className="text-xs font-bold text-emerald-500 hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {!isLoadingCoSo && coSoList.length === 0 ? (
            <div className={`p-10 rounded-3xl border text-center text-sm ${
              isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
            }`}>
              Không tìm thấy cơ sở thể thao phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coSoList.map((cs) => {
                  const isPartner = Boolean(cs.da_lien_ket || cs.ma_chu_san);
                  const isSelected = selectedCoSo?.id === cs.id;
                  return (
                    <div
                      key={cs.id}
                      onClick={() => handleSelectCoSo(cs.id, true)}
                      className={`rounded-2xl border p-4 cursor-pointer transition-all flex flex-col justify-between hover:-translate-y-0.5 ${
                        isSelected
                          ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-500/5 shadow-xl'
                          : isDarkMode
                            ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/50'
                            : 'bg-white border-slate-200 hover:border-emerald-500 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            isPartner ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/15 text-slate-400'
                          }`}>
                            {isPartner ? '✅ Đặt Online' : '📍 Sân Tham Khảo'}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {getSportIcon(cs.loai_san_chinh)} {cs.loai_san_chinh || 'Bóng Đá'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black line-clamp-1">{cs.ten_co_so}</h3>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <span>{cs.dia_chi}</span>
                        </p>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-800/30 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-400">
                          {cs.so_luong_san && cs.so_luong_san > 0
                            ? `${cs.so_luong_san} sân • Từ ${Number(cs.gia_thap_nhat || 0).toLocaleString('vi-VN')}đ/h`
                            : cs.tinh_thanh || 'Việt Nam'}
                        </span>
                        <span className="font-black text-emerald-500 flex items-center gap-1">
                          <span>{isSelected ? 'Đang xem' : 'Chọn cơ sở'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Thanh phân trang danh sách cơ sở (10 sân / trang) */}
              {coSoTotal > 0 && (() => {
                const startIdx = (coSoPage - 1) * 10 + 1;
                const endIdx = Math.min((coSoPage - 1) * 10 + coSoList.length, coSoTotal);
                const pageItems: (number | '...')[] = [];
                if (coSoTotalPages <= 7) {
                  for (let p = 1; p <= coSoTotalPages; p++) pageItems.push(p);
                } else {
                  pageItems.push(1);
                  if (coSoPage > 3) pageItems.push('...');
                  const fromP = Math.max(2, coSoPage - 1);
                  const toP = Math.min(coSoTotalPages - 1, coSoPage + 1);
                  for (let p = fromP; p <= toP; p++) pageItems.push(p);
                  if (coSoPage < coSoTotalPages - 2) pageItems.push('...');
                  pageItems.push(coSoTotalPages);
                }
                const goToPage = (target: number) => {
                  const next = Math.max(1, Math.min(coSoTotalPages, target));
                  if (next === coSoPage) return;
                  setCoSoPage(next);
                  setTimeout(() => {
                    listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 60);
                };

                return (
                  <div className={`mt-4 pt-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                  }`}>
                    <div className="text-xs font-bold text-slate-400">
                      Hiển thị <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{startIdx}–{endIdx}</span> trên tổng <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{coSoTotal}</span> cơ sở • Trang <span className="text-emerald-500">{coSoPage}/{coSoTotalPages}</span>
                    </div>

                    {coSoTotalPages > 1 && (
                      <div className="flex items-center gap-1.5 flex-wrap justify-center">
                        <button
                          type="button"
                          onClick={() => goToPage(coSoPage - 1)}
                          disabled={coSoPage <= 1}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-all ${
                            coSoPage <= 1
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer hover:border-emerald-500'
                          } ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'}`}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Trước</span>
                        </button>

                        {pageItems.map((item, idx) =>
                          item === '...' ? (
                            <span key={`dots-${idx}`} className="px-2 text-xs font-bold text-slate-500">
                              ...
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => goToPage(item)}
                              className={`min-w-[34px] h-8 px-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                                item === coSoPage
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
                                  : isDarkMode
                                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-emerald-500'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-500'
                              }`}
                            >
                              {item}
                            </button>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() => goToPage(coSoPage + 1)}
                          disabled={coSoPage >= coSoTotalPages}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-all ${
                            coSoPage >= coSoTotalPages
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer hover:border-emerald-500'
                          } ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'}`}
                        >
                          <span>Sau</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </section>

        {/* 3. THÔNG TIN CHI TIẾT CƠ SỞ ĐANG CHỌN & LỊCH ĐẶT SÂN TRỰC TUYẾN (Modal trên điện thoại, Inline trên Desktop) */}
        <div
          ref={detailRef}
          id="chi-tiet-co-so"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMobileDetailModalOpen(false);
          }}
          className={`scroll-mt-28 ${
            isMobileDetailModalOpen
              ? 'fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-end justify-center p-0 md:static md:inset-auto md:z-auto md:bg-transparent md:backdrop-blur-none md:block md:p-0'
              : 'hidden md:block'
          }`}
        >
          <div className={isMobileDetailModalOpen ? 'w-full max-h-[94dvh] overflow-y-auto rounded-t-3xl md:max-h-none md:overflow-visible md:rounded-none' : ''}>
          {isLoadingDetail ? (
            <div className={`p-10 md:p-12 rounded-t-3xl md:rounded-3xl border text-center ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <RefreshCw className="w-7 h-7 animate-spin text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-400">Đang tải thông tin cơ sở & lịch sân...</p>
            </div>
          ) : selectedCoSo ? (
            <section className={`rounded-t-3xl md:rounded-3xl border overflow-hidden shadow-2xl ${
              cart.length > 0 ? 'pb-32 md:pb-0' : ''
            } ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {/* Thanh tiêu đề gọn cố định trên Mobile Modal */}
              <div className={`md:hidden sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-3 border-b backdrop-blur-md ${
                isDarkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'
              }`}>
                <div className="min-w-0 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${isSelectedOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <button
                    type="button"
                    onClick={() => setIsFacilityDetailModalOpen(true)}
                    className="text-sm font-black truncate underline decoration-emerald-500/60 underline-offset-2 hover:text-emerald-400"
                    aria-label={`Xem thông tin và đánh giá ${selectedCoSo.ten_co_so}`}
                  >
                    {selectedCoSo.ten_co_so}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileDetailModalOpen(false)}
                  aria-label="Đóng chi tiết cơ sở"
                  className={`p-1.5 rounded-xl border shrink-0 cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Header Thông Tin Cơ Sở */}
              <div className={`p-3 sm:p-5 md:p-7 border-b grid grid-cols-1 lg:grid-cols-12 gap-2.5 md:gap-5 items-center ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="lg:col-span-8 space-y-1.5 md:space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                    <span className={`px-2 py-0.5 md:px-3 md:py-1 rounded-full text-[11px] md:text-xs font-black ${
                      isSelectedOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {isSelectedOnline ? '✅ Đặt Sân Online' : '📍 Sân Tham Khảo'}
                    </span>
                    <span className="px-2 py-0.5 md:px-3 md:py-1 rounded-full bg-blue-500/15 text-blue-400 text-[11px] md:text-xs font-bold">
                      {getSportIcon(selectedCoSo.loai_san_chinh)} {selectedCoSo.loai_san_chinh || 'Đa môn'}
                    </span>
                    {childCourts.length > 0 && (
                      <span className="md:hidden px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[11px] font-black">
                        {childCourts.length} sân
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFacilityDetailModalOpen(true)}
                    className="hidden md:inline-flex text-left text-xl sm:text-2xl font-black underline decoration-emerald-500/60 underline-offset-4 hover:text-emerald-400 transition-colors cursor-pointer"
                    aria-label={`Xem thông tin và đánh giá ${selectedCoSo.ten_co_so}`}
                    title="Xem thông tin và đánh giá cơ sở"
                  >
                    {selectedCoSo.ten_co_so}
                  </button>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] md:text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-rose-400 shrink-0" />
                      <span className="line-clamp-1 md:line-clamp-none">{selectedCoSo.dia_chi}</span>
                    </span>
                    <span className="hidden md:flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400 shrink-0" />
                      <span>{selectedCoSo.gio_mo_cua || '06:00'} – {selectedCoSo.gio_dong_cua || '23:00'}</span>
                    </span>
                    {selectedCoSo.so_dien_thoai && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 md:w-4 md:h-4 text-blue-400 shrink-0" />
                        <span className="font-mono font-bold">{selectedCoSo.so_dien_thoai}</span>
                      </span>
                    )}
                  </div>
                  {selectedCoSo.mo_ta && (
                    <p className="hidden md:block text-xs text-slate-400 pt-1">{selectedCoSo.mo_ta}</p>
                  )}
                </div>

                <div className="hidden lg:flex lg:col-span-4 flex-wrap lg:justify-end gap-2">
                  {childCourts.length > 0 && (
                    <div className={`px-4 py-3 rounded-2xl border text-right ${
                      isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                    }`}>
                      <div className="text-[11px] text-slate-400 font-bold">Số sân hoạt động</div>
                      <div className="text-lg font-black text-emerald-500">{childCourts.length} sân</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Nội dung đặt sân trực tiếp HOẶC nút liên hệ / chủ sân */}
              {isSelectedOnline ? (() => {
                const isMonthlyEnabled = Number((selectedCoSo as any)?.cho_phep_dat_lich_co_dinh ?? 1) === 1;
                const effectiveBookingMode = isMonthlyEnabled ? bookingMode : 'DAILY';
                return (
                <div className="p-3 sm:p-5 md:p-7 space-y-3 md:space-y-5">
                  {/* Nút chuyển chế độ Đặt theo ngày / Đặt theo tháng */}
                  <div className="inline-flex rounded-xl border p-1 gap-1 bg-slate-500/10 border-slate-500/20">
                    <button
                      type="button"
                      onClick={() => setBookingMode('DAILY')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                        effectiveBookingMode === 'DAILY'
                          ? 'bg-emerald-600 text-white shadow'
                          : isDarkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      Đặt theo ngày (Lẻ)
                    </button>
                    {isMonthlyEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setBookingMode('MONTHLY');
                          if (monthlyForm.ma_san_list.length === 0 && childCourts.length > 0) {
                            setMonthlyForm((p) => ({ ...p, ma_san_list: [String(childCourts[0].id)] }));
                          }
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                          effectiveBookingMode === 'MONTHLY'
                            ? 'bg-indigo-600 text-white shadow'
                            : isDarkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        Đặt theo tháng (Cố định)
                      </button>
                    )}
                  </div>

                  {effectiveBookingMode === 'DAILY' ? (
                  <>
                  {/* Thanh điều khiển ngày & lọc sân con (kiểu layout đặt sân chuẩn) */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => shiftDate(-1)}
                        className={`p-1.5 sm:p-2 rounded-xl border cursor-pointer shrink-0 ${
                          isDarkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl font-black text-[11px] sm:text-sm whitespace-nowrap ${
                        isDarkMode ? 'bg-slate-800 text-white' : 'bg-slate-800 text-white'
                      }`}>
                        {formatVietnameseDate(selectedDate)}
                      </div>
                      <button
                        type="button"
                        onClick={() => shiftDate(1)}
                        className={`p-1.5 sm:p-2 rounded-xl border cursor-pointer shrink-0 ${
                          isDarkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div className={`relative flex-1 min-w-0 sm:flex-initial inline-flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold ${
                        isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}>
                        <span>{formatDateDMY(selectedDate)}</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="date"
                          value={selectedDate}
                          min={toLocalDateISO()}
                          onClick={(e) => (e.currentTarget as any).showPicker?.()}
                          onChange={(e) => {
                            if (e.target.value) setSelectedDate(e.target.value);
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={courtFilterId}
                        onChange={(e) => setCourtFilterId(e.target.value)}
                        className={`flex-1 min-w-0 sm:flex-initial px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold outline-none cursor-pointer ${
                          isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="ALL">Sân: Tất cả ({childCourts.length} sân)</option>
                        {childCourts.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.ten_san} ({s.ten_loai})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setOnlyEmptySlots((v) => !v)}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          onlyEmptySlots
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Chỉ hiện ca trống</span>
                      </button>
                    </div>
                  </div>

                  {/* Chú thích màu trạng thái & Giờ hoạt động cơ sở */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[10px] sm:text-[11px] font-bold text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-4">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-indigo-600 inline-block" /> Trống</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-600 inline-block" /> Đã đặt</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-500 inline-block" /> Đang giữ (2h)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-green-500 inline-block" /> Đang chọn</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-500 inline-block" /> Khóa sân</span>
                    </div>
                    <div className="text-emerald-400 font-black">
                      ⏰ Mở cửa: {selectedCoSo?.gio_mo_cua || '06:00'} – Đóng cửa: {selectedCoSo?.gio_dong_cua || '23:00'}
                    </div>
                  </div>

                  {/* Ma trận Lịch Giờ: Mobile giữ nguyên (cột sân), Tablet/PC xoay ngang (sân cột đứng, giờ hàng ngang, ô vuông) */}
                  <div className={`md:hidden rounded-2xl border overflow-x-auto ${
                    isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
                  }`}>
                    <table className="w-full text-center border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'}`}>
                          {visibleCourts.map((san) => (
                            <th key={san.id} className="p-2 min-w-[115px]">
                              <div className="text-xs font-black flex items-center justify-center gap-1">
                                <span>{getSportIcon(san.ten_loai)}</span>
                                <span className="truncate">{san.ten_san}</span>
                                {san.trang_thai !== 'SAN_SANG' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] shrink-0">🔒 Khóa</span>
                                )}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400 mt-0.5 whitespace-nowrap">
                                {san.ten_loai} • {Number((san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/20">
                        {onlyEmptySlots && visibleTimeSlots.length === 0 ? (
                          <tr>
                            <td colSpan={visibleCourts.length} className="p-6 text-center text-xs font-semibold text-slate-400">
                              Không còn ca trống trong khung giờ đang hiển thị.
                            </td>
                          </tr>
                        ) : visibleTimeSlots.map((slot) => (
                          <tr key={slot.start} className="hover:bg-slate-500/5">
                            {visibleCourts.map((san) => {
                              const st = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);
                              const cls =
                                st === 'SELECTED'
                                  ? 'bg-green-500 hover:bg-green-400 text-white ring-2 ring-green-300 shadow-md shadow-green-500/30'
                                  : st === 'LOCKED_PITCH'
                                    ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                                    : st === 'BOOKED'
                                      ? 'bg-rose-600/80 text-white cursor-not-allowed opacity-85'
                                      : st === 'LOCKED_OTHER'
                                        ? 'bg-amber-500/80 text-slate-950 cursor-not-allowed'
                                        : st === 'PAST' || st === 'CLOSED'
                                          ? isDarkMode
                                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm';
                              const label =
                                st === 'SELECTED'
                                  ? `✓ ${slot.label}`
                                  : st === 'LOCKED_PITCH'
                                    ? '🔒 Khóa sân'
                                    : st === 'BOOKED'
                                      ? 'Đã đặt'
                                      : st === 'LOCKED_OTHER'
                                        ? 'Đang giữ'
                                        : slot.label;

                              return (
                                <td key={san.id} className="p-1">
                                  <button
                                    type="button"
                                    disabled={st === 'LOCKED_PITCH' || st === 'BOOKED' || st === 'PAST' || st === 'CLOSED' || st === 'LOCKED_OTHER'}
                                    onClick={() => handleToggleSlot(san, slot)}
                                    className={`w-full py-1.5 px-2 rounded-full text-[11px] font-black whitespace-nowrap transition-all ${cls}`}
                                  >
                                    {label}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tablet & PC: Tên sân cột đứng bên trái, thời gian cột ngang bên trên, ô vuông từng khung giờ */}
                  <div className={`hidden md:block rounded-2xl border overflow-x-auto ${
                    isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
                  }`}>
                    <table className="w-full text-center border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'}`}>
                          <th className={`p-3 text-left text-xs font-black min-w-[190px] sticky left-0 z-20 border-r ${
                            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}>
                            Sân / Giờ (GMT+7)
                          </th>
                          {visibleTimeSlots.map((slot) => (
                            <th key={slot.start} className="px-1.5 py-2.5 min-w-[68px]">
                              <div className={`text-xs font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                {slot.label}
                              </div>
                              <div className="text-[10px] font-semibold text-slate-400">
                                {slot.start}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/20">
                        {onlyEmptySlots && visibleTimeSlots.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="p-6 text-center text-xs font-semibold text-slate-400">
                              Không còn ca trống trong khung giờ đang hiển thị.
                            </td>
                          </tr>
                        ) : visibleCourts.map((san) => (
                          <tr key={san.id} className="hover:bg-slate-500/5">
                            <td className={`p-3 text-left sticky left-0 z-10 border-r ${
                              isDarkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
                            }`}>
                              <div className="text-xs sm:text-sm font-black flex items-center gap-1.5">
                                <span>{getSportIcon(san.ten_loai)}</span>
                                <span className="truncate max-w-[130px]">{san.ten_san}</span>
                                {san.trang_thai !== 'SAN_SANG' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] shrink-0">🔒 Khóa</span>
                                )}
                              </div>
                              <div className="text-[11px] font-bold text-slate-400 mt-0.5 whitespace-nowrap">
                                {san.ten_loai} • {Number((san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                              </div>
                            </td>
                            {visibleTimeSlots.map((slot) => {
                              const st = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);
                              const cls =
                                st === 'SELECTED'
                                  ? 'bg-green-500 hover:bg-green-400 text-white ring-2 ring-green-300 shadow-md shadow-green-500/30'
                                  : st === 'LOCKED_PITCH'
                                    ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                                    : st === 'BOOKED'
                                      ? 'bg-rose-600/80 text-white cursor-not-allowed opacity-85'
                                      : st === 'LOCKED_OTHER'
                                        ? 'bg-amber-500/80 text-slate-950 cursor-not-allowed'
                                        : st === 'PAST' || st === 'CLOSED'
                                          ? isDarkMode
                                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm';
                              const label =
                                st === 'SELECTED'
                                  ? `✓ ${slot.label}`
                                  : st === 'LOCKED_PITCH'
                                    ? '🔒'
                                    : st === 'BOOKED'
                                      ? 'Đã đặt'
                                      : st === 'LOCKED_OTHER'
                                        ? 'Giữ'
                                        : slot.label;

                              return (
                                <td key={slot.start} className="p-1.5">
                                  <button
                                    type="button"
                                    title={`${san.ten_san} • ${slot.start}–${slot.end}`}
                                    disabled={st === 'LOCKED_PITCH' || st === 'BOOKED' || st === 'PAST' || st === 'CLOSED' || st === 'LOCKED_OTHER'}
                                    onClick={() => handleToggleSlot(san, slot)}
                                    className={`w-14 h-12 mx-auto rounded-xl text-[11px] font-black flex items-center justify-center leading-tight transition-all ${cls}`}
                                  >
                                    {label}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </>
                  ) : (() => {
                    const toMinutes = (hhmm: string) => {
                      if (!hhmm) return -1;
                      const [h, m] = hhmm.split(':').map(Number);
                      return (h || 0) * 60 + (m || 0);
                    };
                    const resetMonthlyPreview = () =>
                      setMonthlyPreview({ isLoading: false, error: '', tong_quan: null, chi_tiet_ngay: [] });

                    const selectedCourtIds = monthlyForm.ma_san_list.length > 0
                      ? monthlyForm.ma_san_list
                      : (childCourts[0] ? [String(childCourts[0].id)] : []);
                    const selectedCourts = childCourts.filter((c) => selectedCourtIds.includes(String(c.id)));
                    const startMin = toMinutes(monthlyForm.gio_bat_dau);
                    const endMin = toMinutes(monthlyForm.gio_ket_thuc);
                    const durationHours = startMin >= 0 && endMin > startMin ? (endMin - startMin) / 60 : 1;
                    const getCourtSessionPrice = (c: SanConItem) => {
                      const hr = Number(c.don_gia_gio || (c.don_gia_phut ? c.don_gia_phut * 60 : 60000));
                      return Math.round(hr * durationHours);
                    };

                    const runMonthlyCheck = async (overrideTime?: { gio_bat_dau: string; gio_ket_thuc: string }) => {
                      const f = monthlyForm;
                      const checkStart = overrideTime?.gio_bat_dau || f.gio_bat_dau;
                      const checkEnd = overrideTime?.gio_ket_thuc || f.gio_ket_thuc;
                      if (selectedCourts.length === 0) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn ít nhất 1 sân.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (f.weekdays.length === 0) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn ít nhất 1 thứ trong tuần.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (!checkStart) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn thời gian bắt đầu trước.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (!checkEnd || toMinutes(checkEnd) <= toMinutes(checkStart)) {
                        setMonthlyPreview({ isLoading: false, error: 'Thời gian kết thúc phải lớn hơn thời gian bắt đầu.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      setMonthlyPreview((prev) => ({ ...prev, isLoading: true, error: '' }));
                      try {
                        const durationRatio = Math.max(0.5, (toMinutes(checkEnd) - toMinutes(checkStart)) / 60);
                        const responses = await Promise.all(
                          selectedCourts.map(async (c) => {
                            const perSession = Math.round(Number(c.don_gia_gio || c.don_gia_phut * 60 || 0) * durationRatio);
                            const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/kiem-tra`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                ma_san: Number(c.id),
                                cac_thu_trong_tuan: f.weekdays.join(','),
                                gio_bat_dau: checkStart,
                                gio_ket_thuc: checkEnd,
                                tu_ngay: f.tu_ngay,
                                den_ngay: f.den_ngay,
                                don_gia_moi_buoi: perSession
                              })
                            });
                            const json = await res.json();
                            if (!res.ok || !json.success) throw new Error(json.message || `Không thể kiểm tra lịch sân ${c.ten_san}.`);
                            return { court: c, perSession, tq: json.data?.tong_quan || {}, details: json.data?.chi_tiet_ngay || [] };
                          })
                        );
                        const agg = responses.reduce(
                          (acc, r) => ({
                            tong_so_buoi_du_kien: acc.tong_so_buoi_du_kien + Number(r.tq.tong_so_buoi_du_kien || 0),
                            so_buoi_hop_le: acc.so_buoi_hop_le + Number(r.tq.so_buoi_hop_le || 0),
                            so_buoi_bi_trung: acc.so_buoi_bi_trung + Number(r.tq.so_buoi_bi_trung || 0),
                            tong_tien_du_kien: acc.tong_tien_du_kien + Number(r.tq.tong_tien_du_kien || 0),
                            per_court: [
                              ...acc.per_court,
                              {
                                id: r.court.id,
                                ten_san: r.court.ten_san,
                                perSession: r.perSession,
                                hop_le: Number(r.tq.so_buoi_hop_le || 0),
                                bi_trung: Number(r.tq.so_buoi_bi_trung || 0),
                                tong_tien: Number(r.tq.tong_tien_du_kien || 0)
                              }
                            ]
                          }),
                          { tong_so_buoi_du_kien: 0, so_buoi_hop_le: 0, so_buoi_bi_trung: 0, tong_tien_du_kien: 0, per_court: [] as any[] }
                        );
                        setMonthlyPreview({
                          isLoading: false,
                          error: '',
                          tong_quan: agg,
                          chi_tiet_ngay: responses.flatMap((r) =>
                            (r.details || []).map((d: any) => ({
                              ...d,
                              ma_san: r.court.id,
                              ten_san: d.ten_san || r.court.ten_san,
                              gio_bat_dau: d.gio_bat_dau || checkStart,
                              gio_ket_thuc: d.gio_ket_thuc || checkEnd,
                            }))
                          )
                        });
                        if (agg.so_buoi_bi_trung > 0) {
                          setIsLoadingMonthlySuggestions(true);
                          fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/goi-y`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              danh_sach_ma_san: selectedCourts.map((c) => Number(c.id)),
                              cac_thu_trong_tuan: f.weekdays.join(','),
                              gio_bat_dau: checkStart,
                              gio_ket_thuc: checkEnd,
                              tu_ngay: f.tu_ngay,
                              den_ngay: f.den_ngay
                            })
                          })
                            .then((r) => r.json())
                            .then((sugJson) => {
                              if (sugJson?.success && Array.isArray(sugJson.data)) {
                                setMonthlySuggestions(sugJson.data);
                              } else {
                                setMonthlySuggestions([]);
                              }
                            })
                            .catch(() => setMonthlySuggestions([]))
                            .finally(() => setIsLoadingMonthlySuggestions(false));
                        } else {
                          setMonthlySuggestions([]);
                        }
                      } catch (err: any) {
                        setMonthlyPreview({ isLoading: false, error: err.message || 'Lỗi kiểm tra lịch', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                      }
                    };

                    const handleCreateMonthlyQr = async (e: React.FormEvent) => {
                      e.preventDefault();
                      if (!currentUser?.id) {
                        showToast('error', 'Vui lòng đăng nhập tài khoản trước khi đặt sân theo tháng!');
                        return;
                      }
                      if (selectedCourts.length === 0) {
                        showToast('error', 'Vui lòng chọn ít nhất 1 sân.');
                        return;
                      }
                      if (monthlyForm.weekdays.length === 0) {
                        showToast('error', 'Vui lòng chọn ít nhất 1 thứ trong tuần.');
                        return;
                      }
                      if (!monthlyForm.gio_bat_dau || !monthlyForm.gio_ket_thuc || toMinutes(monthlyForm.gio_ket_thuc) <= toMinutes(monthlyForm.gio_bat_dau)) {
                        showToast('error', 'Vui lòng chọn giờ bắt đầu và giờ kết thúc hợp lệ (giờ kết thúc > giờ bắt đầu).');
                        return;
                      }
                      if (!monthlyPreview.tong_quan) {
                        showToast('error', 'Vui lòng nhấn "Kiểm tra lịch trống" trước khi thanh toán.');
                        return;
                      }
                      if (!monthlyForm.ten_doi_bong.trim() || !monthlyForm.so_dien_thoai.trim()) {
                        showToast('error', 'Vui lòng nhập tên đội / người đặt và số điện thoại.');
                        return;
                      }
                      setMonthlyQrModal({ isOpen: true, isCreating: true, isChecking: false, isPaid: false, data: null, error: '' });
                      try {
                        const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
                        const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/tao-qr`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...(token ? { Authorization: `Bearer ${token}` } : {})
                          },
                          body: JSON.stringify({
                            ma_nguoi_dung: currentUser.id,
                            courts: selectedCourts.map((c) => ({
                              ma_san: Number(c.id),
                              don_gia_moi_buoi: getCourtSessionPrice(c)
                            })),
                            ten_doi_bong: monthlyForm.ten_doi_bong.trim(),
                            so_dien_thoai: monthlyForm.so_dien_thoai.trim(),
                            cac_thu_trong_tuan: monthlyForm.weekdays.join(','),
                            gio_bat_dau: monthlyForm.gio_bat_dau,
                            gio_ket_thuc: monthlyForm.gio_ket_thuc,
                            tu_ngay: monthlyForm.tu_ngay,
                            den_ngay: monthlyForm.den_ngay,
                            loai_thanh_toan: monthlyForm.loai_thanh_toan,
                            bo_qua_ngay_trung: monthlyForm.bo_qua_ngay_trung
                          })
                        });
                        const json = await res.json();
                        if (isAuthExpiredResponse(res.status, json?.message)) {
                          handleExpiredSession();
                          return;
                        }
                        if (!res.ok || !json.success) throw new Error(json.message || 'Không thể tạo mã thanh toán.');
                        const rawValidCourtDates: Array<{ ma_san: number; dates: string[] }> = Array.isArray(json.data?.valid_court_dates) && json.data.valid_court_dates.length > 0
                          ? json.data.valid_court_dates
                          : selectedCourts.map((c) => ({
                              ma_san: Number(c.id),
                              dates: (monthlyPreview.chi_tiet_ngay || [])
                                .filter((d: any) => !d.bi_trung && d.ngay_da)
                                .map((d: any) => String(d.ngay_da).slice(0, 10))
                            }));
                        const slotStartsToHold = timeSlots
                          .filter((t) => toMinutes(t.start) >= toMinutes(monthlyForm.gio_bat_dau) && toMinutes(t.start) < toMinutes(monthlyForm.gio_ket_thuc))
                          .map((t) => t.start);
                        const newHoldKeys: string[] = [];
                        for (const vc of rawValidCourtDates) {
                          for (const dStr of vc.dates) {
                            for (const st of slotStartsToHold) {
                              newHoldKeys.push(`${dStr}_${vc.ma_san}_${st}`);
                            }
                          }
                        }
                        if (newHoldKeys.length > 0) {
                          socketRef.current?.emit('lock_slots', newHoldKeys);
                          setLockedSlots((prev) => Array.from(new Set([...prev, ...newHoldKeys])));
                        }
                        setMonthlyHoldKeys(newHoldKeys);
                        setMonthlyHoldSecondsLeft(600);
                        setMonthlyQrModal({
                          isOpen: true,
                          isCreating: false,
                          isChecking: false,
                          isPaid: false,
                          data: {
                            ...json.data,
                            ten_san: selectedCourts.map((c) => c.ten_san).join(', '),
                            co_so: selectedCoSo?.ten_co_so
                          },
                          error: ''
                        });
                      } catch (err: any) {
                        setMonthlyQrModal({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
                        showToast('error', err.message || 'Không thể tạo thanh toán đặt tháng.');
                      }
                    };

                    const weekdayOptions = [
                      { id: '2', label: 'T2' },
                      { id: '3', label: 'T3' },
                      { id: '4', label: 'T4' },
                      { id: '5', label: 'T5' },
                      { id: '6', label: 'T6' },
                      { id: '7', label: 'T7' },
                      { id: 'CN', label: 'CN' }
                    ];
                    const tq = monthlyPreview.tong_quan;
                    const totalEst = tq ? Number(tq.tong_tien_du_kien || 0) : 0;
                    const payNow = monthlyForm.loai_thanh_toan === 'TOAN_BO' ? totalEst : Math.round(totalEst * 0.3);

                    return (
                      <form onSubmit={handleCreateMonthlyQr} className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="block font-bold">1. Chọn sân (có thể chọn nhiều sân) *</label>
                              {childCourts.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const allSelected = selectedCourts.length === childCourts.length;
                                    setMonthlyForm({
                                      ...monthlyForm,
                                      ma_san_list: allSelected ? [String(childCourts[0].id)] : childCourts.map((c) => String(c.id))
                                    });
                                    resetMonthlyPreview();
                                  }}
                                  className="text-[11px] font-bold text-indigo-400 hover:underline cursor-pointer"
                                >
                                  {selectedCourts.length === childCourts.length ? 'Bỏ chọn bớt' : 'Chọn tất cả sân'}
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {childCourts.map((s) => {
                                const active = selectedCourtIds.includes(String(s.id));
                                const rate = Number(s.don_gia_gio || (s.don_gia_phut ? s.don_gia_phut * 60 : 60000));
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                      const idStr = String(s.id);
                                      const nextList = active
                                        ? (selectedCourtIds.length > 1 ? selectedCourtIds.filter((x) => x !== idStr) : selectedCourtIds)
                                        : [...selectedCourtIds, idStr];
                                      setMonthlyForm({ ...monthlyForm, ma_san_list: nextList });
                                      resetMonthlyPreview();
                                    }}
                                    className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                      active
                                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400 font-black'
                                        : isDarkMode ? 'border-slate-700 bg-slate-950/60 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <div>{active ? '✓ ' : ''}{s.ten_san}</div>
                                    <div className="text-[10px] opacity-80">{s.ten_loai} • {rate.toLocaleString('vi-VN')} đ/h</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold mb-1.5">2. Thời hạn gói tháng *</label>
                            <div className="flex flex-wrap gap-2 mb-2">
                              {([1, 2, 3] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setMonthlyForm({ ...monthlyForm, months: m, den_ngay: addMonthsISO(monthlyForm.tu_ngay, m) });
                                    resetMonthlyPreview();
                                  }}
                                  className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
                                    monthlyForm.months === m
                                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                                      : isDarkMode ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
                                  }`}
                                >
                                  {m} tháng
                                </button>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className={`relative flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                                <span>{formatDateDMY(monthlyForm.tu_ngay)}</span>
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <input
                                  type="date"
                                  value={monthlyForm.tu_ngay}
                                  min={toLocalDateISO()}
                                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                                  onChange={(e) => {
                                    setMonthlyForm({ ...monthlyForm, tu_ngay: e.target.value, den_ngay: addMonthsISO(e.target.value, monthlyForm.months) });
                                    resetMonthlyPreview();
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                              </div>
                              <div className={`relative flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                                <span>{formatDateDMY(monthlyForm.den_ngay)}</span>
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <input
                                  type="date"
                                  value={monthlyForm.den_ngay}
                                  min={monthlyForm.tu_ngay}
                                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                                  onChange={(e) => {
                                    setMonthlyForm({ ...monthlyForm, den_ngay: e.target.value });
                                    resetMonthlyPreview();
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block font-bold mb-1.5">3. Chọn các thứ lặp lại trong tuần *</label>
                            <div className="flex flex-wrap gap-1.5">
                              {weekdayOptions.map((d) => {
                                const active = monthlyForm.weekdays.includes(d.id);
                                return (
                                  <button
                                    key={d.id}
                                    type="button"
                                    onClick={() => {
                                      const nextDays = active
                                        ? monthlyForm.weekdays.filter((x) => x !== d.id)
                                        : [...monthlyForm.weekdays, d.id];
                                      setMonthlyForm({ ...monthlyForm, weekdays: nextDays });
                                      resetMonthlyPreview();
                                    }}
                                    className={`px-3 py-1.5 rounded-xl border font-black cursor-pointer ${
                                      active
                                        ? 'border-indigo-500 bg-indigo-600 text-white'
                                        : isDarkMode ? 'border-slate-700 bg-slate-950 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    {d.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold mb-1.5">4. Khung giờ cố định *</label>
                            <div className="space-y-2">
                              <select
                                value={monthlyForm.gio_bat_dau}
                                onChange={(e) => {
                                  const newStart = e.target.value;
                                  if (!newStart) {
                                    setMonthlyForm({ ...monthlyForm, gio_bat_dau: '', gio_ket_thuc: '' });
                                    resetMonthlyPreview();
                                    return;
                                  }
                                  const prevDiff =
                                    monthlyForm.gio_bat_dau && monthlyForm.gio_ket_thuc
                                      ? toMinutes(monthlyForm.gio_ket_thuc) - toMinutes(monthlyForm.gio_bat_dau)
                                      : 0;
                                  const startMin = toMinutes(newStart);
                                  const closeMin = facilityCloseMin;
                                  const candidateDurations = [60, 90, 120];
                                  let nextEnd = '';
                                  if ([60, 90, 120].includes(prevDiff)) {
                                    const candMin = startMin + prevDiff;
                                    const candStr = minutesToTimeStr(candMin);
                                    if (candMin <= closeMin && !isMonthlyRangeLocked(newStart, candStr)) {
                                      nextEnd = candStr;
                                    }
                                  }
                                  if (!nextEnd) {
                                    for (const dMins of candidateDurations) {
                                      const candMin = startMin + dMins;
                                      const candStr = minutesToTimeStr(candMin);
                                      if (candMin <= closeMin && !isMonthlyRangeLocked(newStart, candStr)) {
                                        nextEnd = candStr;
                                        break;
                                      }
                                    }
                                  }
                                  setMonthlyForm({ ...monthlyForm, gio_bat_dau: newStart, gio_ket_thuc: nextEnd });
                                  resetMonthlyPreview();
                                }}
                                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                              >
                                <option value="">-- Chọn giờ bắt đầu --</option>
                                {facilityTimeSlots
                                  .filter((t) => toMinutes(t.start) + 60 <= facilityCloseMin)
                                  .map((t) => {
                                    const minEndStr = minutesToTimeStr(toMinutes(t.start) + 60);
                                    const locked = isMonthlyRangeLocked(t.start, minEndStr);
                                    return (
                                      <option key={t.start} value={t.start} disabled={locked}>
                                        {locked ? `🔒 ${t.start} (Đã khóa)` : t.start}
                                      </option>
                                    );
                                  })}
                              </select>

                              {monthlyForm.gio_bat_dau ? (() => {
                                const startMin = toMinutes(monthlyForm.gio_bat_dau);
                                const closeMin = facilityCloseMin;
                                const currentDiff = monthlyForm.gio_ket_thuc ? toMinutes(monthlyForm.gio_ket_thuc) - startMin : 0;
                                const durations = [
                                  { mins: 60, label: '1h' },
                                  { mins: 90, label: '1h30' },
                                  { mins: 120, label: '2h' }
                                ];
                                return (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-400">Thời gian sử dụng:</span>
                                    {durations.map((d) => {
                                      const endMin = startMin + d.mins;
                                      const endStr = minutesToTimeStr(endMin);
                                      const exceedsClose = endMin > closeMin;
                                      const slotLocked = isMonthlyRangeLocked(monthlyForm.gio_bat_dau, endStr);
                                      const disabled = exceedsClose || slotLocked;
                                      const active = currentDiff === d.mins;
                                      return (
                                        <button
                                          key={d.mins}
                                          type="button"
                                          disabled={disabled}
                                          onClick={() => {
                                            setMonthlyForm({ ...monthlyForm, gio_ket_thuc: endStr });
                                            resetMonthlyPreview();
                                          }}
                                          className={`px-3 py-1.5 rounded-xl border font-black text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                            active
                                              ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                                              : isDarkMode ? 'border-slate-700 bg-slate-950 text-slate-300 hover:border-indigo-500/60' : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-400'
                                          }`}
                                        >
                                          {d.label}{' '}
                                          {slotLocked && !exceedsClose ? (
                                            <span className="opacity-80 font-normal">(🔒 Khóa)</span>
                                          ) : !exceedsClose ? (
                                            <span className="opacity-75 font-normal">({endStr})</span>
                                          ) : null}
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })() : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Chọn giờ bắt đầu trước để chọn thời gian sử dụng (1h / 1h30 / 2h)
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-bold mb-1">Tên đội / Người đặt *</label>
                            <input
                              required
                              value={monthlyForm.ten_doi_bong}
                              onChange={(e) => setMonthlyForm((p) => ({ ...p, ten_doi_bong: e.target.value }))}
                              placeholder="VD: FC Lạc Hồng"
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1">Số điện thoại *</label>
                            <input
                              required
                              value={monthlyForm.so_dien_thoai}
                              onChange={(e) => setMonthlyForm((p) => ({ ...p, so_dien_thoai: e.target.value }))}
                              placeholder="09xxxxxxxx"
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                            />
                          </div>
                        </div>

                        <div className={`rounded-2xl border p-4 space-y-2.5 ${isDarkMode ? 'bg-slate-950/70 border-indigo-500/30' : 'bg-indigo-50/60 border-indigo-200'}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-black text-indigo-400">Xem trước lịch & Chi phí tháng</span>
                            <button
                              type="button"
                              onClick={() => runMonthlyCheck()}
                              className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-400 font-bold hover:bg-indigo-500/25 cursor-pointer"
                            >
                              {monthlyPreview.isLoading ? 'Đang kiểm tra...' : 'Kiểm tra lịch trống'}
                            </button>
                          </div>

                          {monthlyPreview.error && <p className="text-rose-500 font-bold">{monthlyPreview.error}</p>}

                          {tq ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap gap-4">
                                <span>Tổng dự kiến: <strong>{tq.tong_so_buoi_du_kien} buổi</strong></span>
                                <span className="text-emerald-500">Hợp lệ: <strong>{tq.so_buoi_hop_le} buổi</strong></span>
                                {Number(tq.so_buoi_bi_trung) > 0 && (
                                  <span className="text-red-500 font-bold">Bị trùng: <strong>{tq.so_buoi_bi_trung} buổi</strong></span>
                                )}
                              </div>
                              {Number(tq.so_buoi_bi_trung) > 0 && (() => {
                                const conflictSessions = (monthlyPreview.chi_tiet_ngay || []).filter((d: any) => Boolean(d.bi_trung));
                                const formatDurationLabel = (mins: number) => {
                                  if (mins === 60) return '1h';
                                  if (mins === 90) return '1h30';
                                  if (mins === 120) return '2h';
                                  const h = Math.floor(mins / 60);
                                  const m = mins % 60;
                                  return m > 0 ? `${h}h${m}` : `${h}h`;
                                };
                                return (
                                  <div className="space-y-2.5">
                                    {/* Cách 1: Tự động bỏ qua các buổi bị trùng lịch */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-red-500">
                                        <input
                                          type="checkbox"
                                          checked={monthlyForm.bo_qua_ngay_trung}
                                          onChange={(e) => setMonthlyForm((p) => ({ ...p, bo_qua_ngay_trung: e.target.checked }))}
                                        />
                                        <span>Cách 1: Tự động bỏ qua {tq.so_buoi_bi_trung} buổi bị trùng lịch (đặt {tq.so_buoi_hop_le} buổi)</span>
                                      </label>
                                      {!monthlyForm.bo_qua_ngay_trung && (
                                        <button
                                          type="button"
                                          onClick={() => setMonthlyForm((p) => ({ ...p, bo_qua_ngay_trung: true }))}
                                          className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-500 text-[11px] font-bold cursor-pointer transition-colors"
                                        >
                                          Áp dụng Cách 1
                                        </button>
                                      )}
                                    </div>

                                    {conflictSessions.length > 0 && (
                                      <div className={`rounded-xl border p-2.5 space-y-1.5 max-h-44 overflow-y-auto ${
                                        isDarkMode ? 'bg-red-950/30 border-red-500/30' : 'bg-red-50 border-red-200'
                                      }`}>
                                        <div className="text-[11px] font-black text-red-500 uppercase tracking-wide">
                                          Chi tiết buổi bị trùng ({conflictSessions.length} buổi):
                                        </div>
                                        <div className="space-y-1">
                                          {conflictSessions.map((d: any, idx: number) => {
                                            const rawDate = d.ngay_da ? String(d.ngay_da).slice(0, 10) : '';
                                            const parts = rawDate.split('-');
                                            const dmy = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : rawDate;
                                            const timeRange = `${d.gio_bat_dau || monthlyForm.gio_bat_dau} - ${d.gio_ket_thuc || monthlyForm.gio_ket_thuc}`;
                                            return (
                                              <div
                                                key={`${d.ma_san || idx}-${rawDate}-${idx}`}
                                                className={`text-xs px-2.5 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                                                  isDarkMode
                                                    ? 'bg-red-950/40 border-red-500/20 text-red-200'
                                                    : 'bg-white border-red-200 text-red-700'
                                                }`}
                                              >
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-semibold">
                                                  <span className="font-black text-red-500">{d.ten_san || 'Sân đã chọn'}</span>
                                                  <span>• {d.thu_tieng_viet || ''}</span>
                                                  <span>• Ngày {dmy}</span>
                                                  <span>• {timeRange}</span>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {/* Cách 2: Gợi ý khung giờ & thời gian sử dụng không bị trùng */}
                                    <div className={`rounded-xl border p-2.5 space-y-2 ${
                                      isDarkMode ? 'bg-indigo-950/30 border-indigo-500/30' : 'bg-indigo-50/80 border-indigo-200'
                                    }`}>
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-black text-indigo-400 uppercase tracking-wide">
                                          Cách 2: Gợi ý khung giờ &amp; thời gian sử dụng trống 100%
                                        </span>
                                        {isLoadingMonthlySuggestions && (
                                          <span className="text-[11px] text-indigo-400 font-semibold">Đang tìm khung giờ...</span>
                                        )}
                                      </div>
                                      {!isLoadingMonthlySuggestions && monthlySuggestions.length === 0 ? (
                                        <p className="text-[11px] text-slate-400">
                                          Không có khung giờ nào trống hoàn toàn cả tháng cho tất cả sân đã chọn. Bạn có thể dùng Cách 1 để bỏ qua buổi trùng.
                                        </p>
                                      ) : (
                                        <div className="flex flex-wrap gap-1.5">
                                          {monthlySuggestions.map((sug) => (
                                            <button
                                              key={`${sug.gio_bat_dau}-${sug.thoi_luong_phut}`}
                                              type="button"
                                              onClick={() => {
                                                setMonthlyForm((p) => ({
                                                  ...p,
                                                  gio_bat_dau: sug.gio_bat_dau,
                                                  gio_ket_thuc: sug.gio_ket_thuc,
                                                  bo_qua_ngay_trung: false
                                                }));
                                                void runMonthlyCheck({
                                                  gio_bat_dau: sug.gio_bat_dau,
                                                  gio_ket_thuc: sug.gio_ket_thuc
                                                });
                                              }}
                                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
                                                isDarkMode
                                                  ? 'bg-slate-900 hover:bg-indigo-600 text-indigo-300 hover:text-white border-indigo-500/40'
                                                  : 'bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border-indigo-300 shadow-xs'
                                              }`}
                                              title={`Chọn khung ${sug.gio_bat_dau} - ${sug.gio_ket_thuc} (${formatDurationLabel(sug.thoi_luong_phut)}) — trống đủ ${sug.so_buoi_hop_le} buổi/sân`}
                                            >
                                              {sug.gio_bat_dau} - {sug.gio_ket_thuc} ({formatDurationLabel(sug.thoi_luong_phut)})
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}
                              {Array.isArray(tq.per_court) && tq.per_court.length > 1 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {tq.per_court.map((pc: any) => (
                                    <span key={pc.id} className="px-2 py-1 rounded-lg bg-indigo-500/10 text-[11px] font-semibold">
                                      {pc.ten_san}: {pc.hop_le} buổi ({Number(pc.tong_tien).toLocaleString('vi-VN')} đ)
                                    </span>
                                  ))}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-500/20">
                                <div>
                                  <span className="text-slate-400">Tổng tiền ({selectedCourts.length} sân): </span>
                                  <strong className="text-sm">{totalEst.toLocaleString('vi-VN')} đ</strong>
                                </div>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                                  <button
                                    type="button"
                                    onClick={() => setMonthlyForm((p) => ({ ...p, loai_thanh_toan: 'COC_30' }))}
                                    className={`w-full sm:w-auto px-3 py-2 sm:py-1 rounded-lg border font-bold text-center cursor-pointer transition-colors ${monthlyForm.loai_thanh_toan === 'COC_30' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-600 text-slate-400'}`}
                                  >
                                    Đặt cọc 30% ({Math.round(totalEst * 0.3).toLocaleString('vi-VN')} đ)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMonthlyForm((p) => ({ ...p, loai_thanh_toan: 'TOAN_BO' }))}
                                    className={`w-full sm:w-auto px-3 py-2 sm:py-1 rounded-lg border font-bold text-center cursor-pointer transition-colors ${monthlyForm.loai_thanh_toan === 'TOAN_BO' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-600 text-slate-400'}`}
                                  >
                                    Trả 100% ({totalEst.toLocaleString('vi-VN')} đ)
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="text-slate-400">Nhấn "Kiểm tra lịch trống" hoặc chọn thứ/giờ để xem số buổi hợp lệ và tổng tiền.</p>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={monthlyQrModal.isCreating}
                          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                        >
                          <QrCode className="w-4 h-4" />
                          <span>
                            {monthlyQrModal.isCreating
                              ? 'Đang tạo mã PayOS...'
                              : `Thanh toán ${tq ? `(${payNow.toLocaleString('vi-VN')} đ) ` : ''}& Tạo hợp đồng tháng`}
                          </span>
                        </button>
                      </form>
                    );
                  })()}
                </div>
                );
              })() : (
                <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs sm:text-sm text-slate-400 max-w-xl">
                    Cơ sở này chưa kích hoạt lịch đặt sân trực tuyến tự động. Bạn có thể gửi yêu cầu để đội ngũ Sport247 đặt hộ miễn phí, hoặc xác nhận quyền sở hữu nếu bạn là chủ sân.
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href={`/lien-he?co_so_id=${selectedCoSo.id}&ten_co_so=${encodeURIComponent(selectedCoSo.ten_co_so)}&tinh=${encodeURIComponent(selectedCoSo.tinh_thanh || '')}&dia_chi=${encodeURIComponent(selectedCoSo.dia_chi || '')}`}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4" /> Liên Hệ Đặt Hộ
                    </Link>
                    <Link
                      href={`/phan-mem?co_so_id=${selectedCoSo.id}&ten_co_so=${encodeURIComponent(selectedCoSo.ten_co_so)}&dia_chi=${encodeURIComponent(selectedCoSo.dia_chi || '')}#dang-ky-dung-thu`}
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-2"
                    >
                      <Building2 className="w-4 h-4" /> Bạn Là Chủ Sân
                    </Link>
                  </div>
                </div>
              )}
            </section>
          ) : null}
          </div>
        </div>
      </main>

      {/* THANH GIỎ SÂN NỔI KHI ĐÃ CHỌN KHUNG GIỜ */}
      {cart.length > 0 && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[65] w-[calc(100%-16px)] sm:w-[calc(100%-24px)] max-w-3xl">
          <div className={`px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl border shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 backdrop-blur-xl ${
            isDarkMode ? 'bg-slate-900/95 border-emerald-500/50 text-white' : 'bg-white/95 border-emerald-500 text-slate-900'
          }`}>
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-black truncate">
                  Đã chọn {cart.length} ca ({selectedCoSo?.ten_co_so})
                </div>
                <div className="text-xs text-emerald-400 font-bold whitespace-nowrap">
                  Tạm tính: {tongThanhToan.toLocaleString('vi-VN')} đ
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setCart([]);
                  socketRef.current?.emit('unlock_all');
                  setMyLockedSlotIds([]);
                }}
                className="px-3 py-2 rounded-xl border border-slate-600 text-xs font-bold cursor-pointer shrink-0"
              >
                Xóa
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    redirectToLoginForBooking();
                    return;
                  }
                  setCheckoutStep('FORM');
                  setIsCheckoutOpen(true);
                }}
                className="flex-1 sm:flex-initial justify-center px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span>Thanh Toán Ngay</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN ĐẶT SÂN & THANH TOÁN PAYOS */}
      {isCheckoutOpen && (() => {
        const availableCourtsCount = childCourts.filter((s) => s.trang_thai === 'SAN_SANG').length;
        const holdMins = String(Math.floor(holdSecondsLeft / 60)).padStart(2, '0');
        const holdSecs = String(holdSecondsLeft % 60).padStart(2, '0');
        const isMultiCourtFacility = availableCourtsCount > 1 || childCourts.length > 1;

        return (
        <div className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className={`w-full ${checkoutStep === 'SUCCESS' ? 'max-w-lg overflow-hidden p-0' : checkoutStep === 'QR' ? 'max-w-4xl overflow-y-auto p-4 sm:p-6' : 'max-w-2xl overflow-y-auto p-4 sm:p-6'} max-h-[92dvh] rounded-2xl sm:rounded-3xl border shadow-2xl transition-all ${
            isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {checkoutStep !== 'SUCCESS' && (
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800/40 mb-4">
                <h3 className="text-base sm:text-lg font-black">
                  {checkoutStep === 'FORM' ? 'Xác Nhận Đặt Sân & Dịch Vụ' : 'Quét Mã VietQR Thanh Toán'}
                </h3>
                <div className="flex items-center gap-2 shrink-0">
                  {cart.length > 0 && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${
                        holdSecondsLeft <= 120
                          ? 'bg-rose-500/15 text-rose-400 border-rose-500/40 animate-pulse'
                          : isDarkMode
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                      }`}
                      title="Thời gian giữ chỗ còn lại (tối đa 10 phút)"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span className="font-mono">{holdMins}:{holdSecs}</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsCheckoutOpen(false);
                      setPayOSData(null);
                    }}
                    className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-800/50 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {checkoutStep === 'FORM' && (
              <div className="space-y-4 text-xs">
                {/* Hàng hiển thị Tên Cơ Sở (trái) & Nút Thêm Sân nếu cơ sở có nhiều sân (phải) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-black text-xs truncate">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{selectedCoSo?.ten_co_so || 'Cơ sở thể thao'}</span>
                    </span>
                  </div>
                  {isMultiCourtFacility && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCheckoutOpen(false);
                        setTimeout(() => {
                          detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 100);
                        showToast('info', 'Chọn thêm sân trên bảng lịch bên dưới để đặt chung đơn!');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer shadow-sm shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Thêm Sân</span>
                    </button>
                  )}
                </div>

                {/* Danh sách ca đã chọn (Giới hạn theo giờ đóng cửa cơ sở & tối đa 2 tiếng nếu ô sau trống) */}
                <div className="space-y-2">
                  {cart.map((item) => {
                    const can90 = timeToMinutes(addMinutesToTime(item.slotStart, 90), 9999) <= facilityCloseMin && item.holdSlotKeys.length >= 2;
                    const can120 = timeToMinutes(addMinutesToTime(item.slotStart, 120), 9999) <= facilityCloseMin && item.holdSlotKeys.length >= 2;
                    return (
                    <div key={item.id} className={`p-2.5 sm:p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                      isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="min-w-0">
                        <div className="font-black text-sm truncate">{item.san.ten_san}</div>
                        <div className="text-slate-400">
                          {formatDateDMY(item.ngay_da)} • {item.slotStart} – {item.gioKetThuc}
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end gap-2">
                        <select
                          value={item.durationMin}
                          onChange={(e) => handleChangeDuration(item.id, Number(e.target.value))}
                          className={`px-2 py-1 rounded-lg border font-bold ${
                            isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                          }`}
                        >
                          <option value={60}>60 phút</option>
                          <option value={90} disabled={!can90}>90 phút {!can90 ? '(Không khả dụng)' : ''}</option>
                          <option value={120} disabled={!can120}>120 phút {!can120 ? '(Không khả dụng)' : ''}</option>
                        </select>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-black text-emerald-500 whitespace-nowrap">{item.giaTien.toLocaleString('vi-VN')} đ</span>
                          <button
                            type="button"
                            onClick={() => {
                              const nextCart = cart.filter((c) => c.id !== item.id);
                              setCart(nextCart);
                              const remainingKeys = nextCart.flatMap((i) => i.holdSlotKeys);
                              socketRef.current?.emit('unlock_all');
                              if (remainingKeys.length > 0) socketRef.current?.emit('lock_slots', remainingKeys);
                              setMyLockedSlotIds(remainingKeys);
                              if (nextCart.length === 0) setIsCheckoutOpen(false);
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            title="Bỏ sân này khỏi đơn"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Dịch vụ đi kèm */}
                {dichVuList.length > 0 && (
                  <div>
                    <div className="font-bold mb-2">Dịch vụ đi kèm (tùy chọn)</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                      {dichVuList.map((dv) => {
                        const qty = bookingForm.dich_vu_chon[dv.id] || 0;
                        return (
                          <div key={dv.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                            isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                          }`}>
                            <div className="min-w-0">
                              <div className="font-bold truncate">{dv.ten_dich_vu}</div>
                              <div className="text-[11px] text-emerald-500 font-bold">
                                {Number(dv.don_gia).toLocaleString('vi-VN')} đ/{dv.don_vi_tinh}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setBookingForm((p) => ({
                                    ...p,
                                    dich_vu_chon: { ...p.dich_vu_chon, [dv.id]: Math.max(0, qty - 1) }
                                  }))
                                }
                                className="w-6 h-6 rounded-lg bg-slate-700 text-white font-black cursor-pointer"
                              >
                                -
                              </button>
                              <span className="w-5 text-center font-black">{qty}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setBookingForm((p) => ({
                                    ...p,
                                    dich_vu_chon: { ...p.dich_vu_chon, [dv.id]: qty + 1 }
                                  }))
                                }
                                className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-black cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Voucher */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold">Mã giảm giá (Voucher)</label>
                    {appliedVoucher && (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedVoucher(null);
                          setVoucherCode('');
                          setVoucherMsg('');
                          setVoucherStatusType('');
                        }}
                        className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                      >
                        Gỡ mã
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <div className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-xl border ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}>
                      <Tag className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <input
                        type="text"
                        value={voucherCode}
                        onChange={(e) => {
                          setVoucherCode(e.target.value.toUpperCase());
                          if (voucherMsg) {
                            setVoucherMsg('');
                            setVoucherStatusType('');
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyVoucher();
                          }
                        }}
                        placeholder="Nhập mã voucher..."
                        className="w-full bg-transparent outline-none font-bold uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      disabled={isCheckingVoucher}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-black cursor-pointer shrink-0"
                    >
                      {isCheckingVoucher ? 'Đang kiểm tra...' : 'Áp dụng'}
                    </button>
                  </div>
                  {voucherMsg && (
                    <p
                      className={`text-[11px] mt-1.5 font-bold ${
                        voucherStatusType === 'error'
                          ? 'text-rose-500 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {voucherMsg}
                    </p>
                  )}
                  {voucherLoadError ? (
                    <p className="text-[11px] text-rose-500 mt-1">{voucherLoadError}</p>
                  ) : isLoadingVouchers ? (
                    <p className="text-[11px] text-slate-400 mt-1">Đang tải ưu đãi của cơ sở...</p>
                  ) : availableVouchers.length > 0 ? (
                    <div className="mt-2">
                      <p className="text-[11px] text-slate-400 font-semibold mb-1.5">
                        Ưu đãi khả dụng cho cơ sở này (nhấn để áp dụng):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {availableVouchers.map((v) => {
                          const isSelected = appliedVoucher?.ma_code === v.ma_code;
                          const scopeLabel = v.ma_co_so
                            ? `Cơ sở: ${v.ten_co_so || selectedCoSo?.ten_co_so || 'Cơ sở hiện tại'}`
                            : v.ma_chu_san
                              ? 'Các cơ sở của chủ sân'
                              : 'Toàn hệ thống';
                          const discountText = v.loai_giam === 'PHAN_TRAM'
                            ? `Giảm ${v.gia_tri_giam}%${v.giam_toi_da ? ` (tối đa ${Number(v.giam_toi_da).toLocaleString('vi-VN')}đ)` : ''}`
                            : `Giảm ${Number(v.gia_tri_giam).toLocaleString('vi-VN')}đ`;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => handleApplyVoucher(v.ma_code)}
                              title={`${v.tieu_de} • ${scopeLabel}${Number(v.don_toi_thieu) > 0 ? ` • Đơn tối thiểu ${Number(v.don_toi_thieu).toLocaleString('vi-VN')}đ` : ''}`}
                              className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-300'
                                  : isDarkMode
                                    ? 'bg-slate-950 border-slate-700 hover:border-blue-500 text-slate-200'
                                    : 'bg-slate-50 border-slate-200 hover:border-blue-500 text-slate-700'
                              }`}
                            >
                              <div className="font-mono font-black text-[11px] leading-tight">{v.ma_code}</div>
                              <div className="text-[10px] opacity-80">{discountText}</div>
                              <div className="text-[9px] opacity-65">{scopeLabel}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-1">
                      Cơ sở này hiện chưa có mã khuyến mãi công khai. Bạn vẫn có thể nhập mã riêng nếu có.
                    </p>
                  )}
                </div>

                {/* Hình thức thanh toán */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingForm({ ...bookingForm, loai_thanh_toan: 'DAT_COC' })}
                    className={`p-3 rounded-xl border text-left font-bold cursor-pointer ${
                      bookingForm.loai_thanh_toan === 'DAT_COC'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                        : isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div>Đặt Cọc (30%)</div>
                    <div className="text-sm font-black mt-0.5">{Math.round(tongThanhToan * 0.3).toLocaleString('vi-VN')} đ</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingForm({ ...bookingForm, loai_thanh_toan: 'TRA_HET' })}
                    className={`p-3 rounded-xl border text-left font-bold cursor-pointer ${
                      bookingForm.loai_thanh_toan === 'TRA_HET'
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                        : isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div>Thanh Toán 100%</div>
                    <div className="text-sm font-black mt-0.5">{tongThanhToan.toLocaleString('vi-VN')} đ</div>
                  </button>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCreatePayOS}
                    disabled={isCreatingPayOS}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{isCreatingPayOS ? 'Đang tạo mã VietQR...' : `Thanh Toán VietQR (${soTienThanhToan.toLocaleString('vi-VN')} đ)`}</span>
                  </button>
                </div>
              </div>
            )}

            {checkoutStep === 'QR' && payOSData && (() => {
              const qrSrc = `https://img.vietqr.io/image/${payOSData.bin || '970422'}-${payOSData.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${payOSData.amount || soTienThanhToan}&addInfo=${encodeURIComponent(payOSData.description || 'DatSan')}&accountName=${encodeURIComponent(payOSData.accountName || 'CAO VAN HOT XOAN')}`;
              const downloadHref = `${API_BASE_URL}/thanh-toan/tai-qr?url=${encodeURIComponent(qrSrc)}&fileName=${encodeURIComponent(`Sport247_VietQR_${payOSData.orderCode || 'PayOS'}.png`)}`;
              const isDirectOwner = payOSData.kenh_thu === 'PAYOS_RIENG';
              return (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center text-xs">
                  {/* CỘT TRÁI (5/12): Mã QR VietQR + Nút tải QR */}
                  <div className="md:col-span-5 flex flex-col items-center justify-center">
                    <div className={`w-full flex flex-col items-center p-4 rounded-2xl border ${
                      isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="p-2.5 bg-white rounded-2xl border-2 border-emerald-500/40 shadow-lg">
                        <img
                          src={qrSrc}
                          alt="QR Thanh Toán VietQR"
                          className="w-44 sm:w-56 h-auto mx-auto rounded-xl object-contain"
                        />
                      </div>
                      <a
                        href={downloadHref}
                        className={`mt-3 w-full py-2 px-3 rounded-xl border font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                          isDarkMode
                            ? 'bg-slate-900 border-emerald-500/30 text-emerald-400 hover:bg-slate-800'
                            : 'bg-white border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Tải ảnh mã QR</span>
                      </a>
                    </div>
                  </div>

                  {/* CỘT PHẢI (7/12): Thông tin chuyển khoản & Nút xác nhận */}
                  <div className="md:col-span-7 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black border ${
                        isDirectOwner
                          ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                          : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                      }`}>
                        <span>{isDirectOwner ? '🏦 Chuyển trực tiếp về tài khoản Chủ Sân' : '🛡️ Thanh toán qua Cổng Thu Hộ Sport247'}</span>
                      </span>
                      {(payOSData.ten_co_so || selectedCoSo?.ten_co_so) && (
                        <span className="text-[11px] font-bold text-slate-400 truncate max-w-[220px]">
                          🏟️ {payOSData.ten_co_so || selectedCoSo?.ten_co_so}
                        </span>
                      )}
                    </div>

                    <div className={`p-4 rounded-2xl border space-y-2 ${
                      isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Ngân hàng:</span>
                        <span className="font-black text-right">{payOSData.bankName || 'MB Bank'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Số tài khoản:</span>
                        <span className="font-mono font-black text-emerald-500">{payOSData.accountNumber}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Chủ tài khoản:</span>
                        <span className="font-black text-right">{payOSData.accountName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Số tiền thanh toán:</span>
                        <span className="font-black text-sm text-emerald-500">{Number(payOSData.amount || soTienThanhToan).toLocaleString('vi-VN')} đ</span>
                      </div>
                      {payOSData.description && (
                        <div className="flex justify-between gap-2 pt-2 border-t border-slate-800/30">
                          <span className="text-slate-400">Nội dung chuyển khoản:</span>
                          <span className="font-mono font-black text-amber-500">{payOSData.description}</span>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400">
                      Hệ thống tự động kiểm tra giao dịch mỗi vài giây. Vui lòng giữ nguyên nội dung chuyển khoản <b>{payOSData.description}</b>.
                    </p>

                    <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          if (payOSData?.orderCode) {
                            await cancelPendingPayOSOrder(payOSData.orderCode);
                          }
                          setPayOSData(null);
                          setCheckoutStep('FORM');
                        }}
                        className={`sm:w-36 px-4 py-2.5 rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          isDarkMode
                            ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                            : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                        Quay lại
                      </button>
                      <button
                        type="button"
                        onClick={handleManualCheckPayOS}
                        disabled={isCheckingPayOS}
                        className="flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer"
                      >
                        {isCheckingPayOS ? 'Đang kiểm tra...' : 'Tôi Đã Chuyển Khoản'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {checkoutStep === 'SUCCESS' && (
              <div className="relative isolate overflow-hidden px-6 py-10 text-center sm:px-10 sm:py-12">
                <div className="absolute inset-0 -z-10 bg-gradient-to-br from-emerald-500/10 via-transparent to-sky-500/10" />
                <div className={`absolute -right-16 -top-20 -z-10 h-48 w-48 rounded-full blur-3xl ${isDarkMode ? 'bg-emerald-500/10' : 'bg-emerald-300/30'}`} />
                <button
                  type="button"
                  aria-label="Đóng"
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    setPayOSData(null);
                  }}
                  className={`absolute right-4 top-4 rounded-xl p-2 transition-colors ${
                    isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                  }`}
                >
                  <X className="h-5 w-5" />
                </button>
                <div className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border ${
                  isDarkMode ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-emerald-200 bg-emerald-50'
                }`}>
                  <CheckCircle2 className="h-11 w-11 text-emerald-500" strokeWidth={2.2} />
                </div>
                <div className={`mx-auto mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider ${
                  isDarkMode ? 'bg-emerald-400/10 text-emerald-300' : 'bg-emerald-50 text-emerald-700'
                }`}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Thanh toán đã xác nhận
                </div>
                <h4 className={`text-2xl font-black tracking-tight sm:text-3xl ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  Đặt sân thành công!
                </h4>
                <p className={`mx-auto mt-3 max-w-md text-sm leading-6 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  <span className="block">Lịch đặt của bạn đã được xác nhận.</span>
                  <span className="block">Chúc bạn có một trận đấu thật vui!</span>
                </p>
                <div className={`mx-auto mt-6 flex max-w-sm items-center gap-3 rounded-2xl border p-4 text-left ${
                  isDarkMode ? 'border-slate-700 bg-slate-950/50' : 'border-slate-200 bg-white/80'
                }`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isDarkMode ? 'bg-blue-500/15 text-blue-300' : 'bg-blue-50 text-blue-600'
                  }`}>
                    <Calendar className="h-5 w-5" />
                  </span>
                  <span>
                    <span className={`block text-xs font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Trạng thái đặt sân</span>
                    <span className={`mt-0.5 block text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Đã xác nhận</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    setPayOSData(null);
                  }}
                  className="mt-7 inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-black text-white shadow-lg shadow-emerald-900/20 transition-all hover:-translate-y-0.5 hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Hoàn tất
                </button>
              </div>
            )}
          </div>
        </div>
        );
      })()}

      {monthlyQrModal.isOpen && (() => {
        const closeMonthlyQrModal = () => {
          if (monthlyQrModal.isCreating) return;
          if (!monthlyQrModal.isPaid && monthlyHoldKeys.length > 0) {
            socketRef.current?.emit('unlock_slots', monthlyHoldKeys);
            setMonthlyHoldKeys([]);
          }
          setMonthlyHoldSecondsLeft(0);
          setMonthlyQrModal((p) => ({ ...p, isOpen: false }));
        };
        const mm = String(Math.floor(monthlyHoldSecondsLeft / 60)).padStart(2, '0');
        const ss = String(monthlyHoldSecondsLeft % 60).padStart(2, '0');
        return (
        <div
          className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMonthlyQrModal();
          }}
        >
          <div className={`w-full max-w-2xl rounded-3xl border p-6 shadow-2xl relative ${isDarkMode ? 'bg-[#0b132b] border-indigo-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
            <div className="flex items-start justify-between gap-3 mb-1">
              <h3 className="text-lg font-black">Thanh toán đặt sân theo tháng</h3>
              <div className="flex items-center gap-2 shrink-0">
                {!monthlyQrModal.isCreating && !monthlyQrModal.isPaid && monthlyQrModal.data && (
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black border ${
                    monthlyHoldSecondsLeft <= 120
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 animate-pulse'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                  }`}>
                    <Clock className="w-3.5 h-3.5" />
                    Giữ chỗ: {mm}:{ss}
                  </span>
                )}
                <button
                  type="button"
                  onClick={closeMonthlyQrModal}
                  className="p-2 rounded-full hover:bg-slate-500/15 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400 mb-4">Quét mã QR để thanh toán. Hợp đồng tháng sẽ tự động được tạo và gửi vào Dashboard Chủ sân ngay khi PayOS xác nhận.</p>

            {monthlyQrModal.isCreating ? (
              <div className="py-12 text-center text-sm font-bold text-indigo-400">Đang khởi tạo mã QR PayOS...</div>
            ) : monthlyQrModal.isPaid ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <div className="text-base font-black text-emerald-500">Thanh toán & Tạo hợp đồng tháng thành công!</div>
                <p className="text-xs text-slate-400">Toàn bộ các buổi trong tháng đã được giữ lịch và đồng bộ tới Chủ sân.</p>
                <button
                  type="button"
                  onClick={() => {
                    setMonthlyQrModal({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
                    setBookingMode('DAILY');
                  }}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                >
                  Hoàn tất
                </button>
              </div>
            ) : monthlyQrModal.data && (() => {
              const d = monthlyQrModal.data;
              const qrSrc = `https://img.vietqr.io/image/${d.bin || '970422'}-${d.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${d.amount}&addInfo=${encodeURIComponent(d.description || 'DATTHANG')}&accountName=${encodeURIComponent(d.accountName || 'CAO VAN HOT XOAN')}`;
              const downloadHref = `${API_BASE_URL}/thanh-toan/tai-qr?url=${encodeURIComponent(qrSrc)}&fileName=${encodeURIComponent(`Sport247_DatThang_${d.orderCode}.png`)}`;
              const checkMonthlyPaid = async () => {
                setMonthlyQrModal((p) => ({ ...p, isChecking: true, error: '' }));
                try {
                  const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/kiem-tra-thanh-toan/${d.orderCode}?manual=1`);
                  const json = await res.json();
                  if (json?.status === 'PAID') {
                    if (monthlyHoldKeys.length > 0) {
                      socketRef.current?.emit('unlock_slots', monthlyHoldKeys);
                      setMonthlyHoldKeys([]);
                    }
                    setMonthlyHoldSecondsLeft(0);
                    setMonthlyQrModal((p) => ({ ...p, isChecking: false, isPaid: true }));
                    showToast('success', 'Thanh toán thành công! Đã tạo hợp đồng đặt sân theo tháng.');
                    fetchLichSan(selectedDate);
                  } else {
                    setMonthlyQrModal((p) => ({ ...p, isChecking: false, error: 'PayOS chưa ghi nhận khoản tiền này. Vui lòng chuyển khoản đúng số tiền và thử lại.' }));
                  }
                } catch (_e) {
                  setMonthlyQrModal((p) => ({ ...p, isChecking: false, error: 'Không thể kiểm tra trạng thái thanh toán.' }));
                }
              };
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center text-xs">
                  <div className="flex flex-col items-center p-4 rounded-2xl border border-slate-500/20 bg-slate-500/5">
                    <div className="p-2 bg-white rounded-2xl shadow">
                      <img src={qrSrc} alt="QR PayOS" className="w-48 h-auto rounded-xl" />
                    </div>
                    <a
                      href={downloadHref}
                      className="mt-3 w-full py-2 px-3 rounded-xl border border-emerald-500/30 text-emerald-500 font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-500/10"
                    >
                      <Download className="w-4 h-4" /> Tải ảnh mã QR
                    </a>
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-slate-500/20 p-4 space-y-2">
                      <div className="flex justify-between"><span className="text-slate-400">Cơ sở:</span><strong>{d.co_so}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-400">Sân:</span><strong>{d.ten_san}</strong></div>
                      <div className="flex justify-between"><span className="text-slate-400">Số buổi hợp lệ:</span><strong>{d.so_buoi_hop_le} buổi</strong></div>
                      <div className="flex justify-between"><span className="text-slate-400">Tổng giá trị tháng:</span><strong>{Number(d.tong_tien).toLocaleString('vi-VN')} đ</strong></div>
                      <div className="flex justify-between border-t border-slate-500/20 pt-2">
                        <span className="text-slate-400">{d.loai_thanh_toan === 'TOAN_BO' ? 'Thanh toán 100%:' : 'Tiền cọc (30%):'}</span>
                        <strong className="text-base text-emerald-500">{Number(d.amount).toLocaleString('vi-VN')} đ</strong>
                      </div>
                      <div className="pt-1">
                        <span className="text-slate-400 block">Nội dung chuyển khoản:</span>
                        <strong className="font-mono text-amber-500">{d.description}</strong>
                      </div>
                    </div>
                    {monthlyQrModal.error && <p className="text-amber-500 font-semibold">{monthlyQrModal.error}</p>}
                    <button
                      type="button"
                      onClick={checkMonthlyPaid}
                      disabled={monthlyQrModal.isChecking}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${monthlyQrModal.isChecking ? 'animate-spin' : ''}`} />
                      <span>{monthlyQrModal.isChecking ? 'Đang kiểm tra PayOS...' : 'Tôi đã chuyển khoản'}</span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
        );
      })()}

      <Footer />
      <FacilityDetailModal
        isOpen={isFacilityDetailModalOpen && Boolean(selectedCoSo?.id)}
        coSoId={selectedCoSo?.id || null}
        reviewDonId={reviewDonIdFromQuery}
        onClose={() => {
          setIsFacilityDetailModalOpen(false);
          setReviewDonIdFromQuery(null);
          if (router.query.coSoId || router.query.reviewDonId) {
            router.replace('/dat-san', undefined, { shallow: true });
          }
        }}
        isDarkMode={isDarkMode}
      />
    </div>
  );
}
