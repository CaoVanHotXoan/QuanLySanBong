import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Clock, ChevronLeft, ChevronRight, Lock, Unlock, Save, Calendar, RefreshCw, AlertCircle
} from 'lucide-react';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import { API_BASE, TIME_OPTIONS_24H, getAuthHeaders } from '../../types/dashboard';

interface LockedSlotItem {
  id: number;
  ma_co_so: number;
  ma_san: number;
  ten_san?: string;
  ngay_khoa: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  ly_do?: string | null;
}

interface BookingSlotItem {
  id: number;
  ma_san: number;
  ten_khach_hang?: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  trang_thai: string;
}

const DEFAULT_HOURLY_SLOTS = Array.from({ length: 24 }, (_, i) => {
  const start = `${String(i).padStart(2, '0')}:00`;
  const end = `${String((i + 1) % 24).padStart(2, '0')}:00`;
  return { start, end: i === 23 ? '24:00' : end, label: `${i}h` };
});

const toLocalDateISO = (d = new Date()) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const shiftDateISO = (dateStr: string, deltaDays: number) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalDateISO(dt);
};

const formatVietnameseDateLabel = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  return `${days[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
};

const toMinutes = (t?: string | null, fallback = 0) => {
  if (!t) return fallback;
  const clean = String(t).trim().slice(0, 5);
  if (clean === '24:00') return 24 * 60;
  const [hh, mm] = clean.split(':').map(Number);
  if (!Number.isFinite(hh)) return fallback;
  return hh * 60 + (Number.isFinite(mm) ? mm : 0);
};

const isOverlapping = (aStart: string, aEnd: string, bStart: string, bEnd: string) => {
  const as = toMinutes(aStart, 0);
  const ae = toMinutes(aEnd, 0);
  const bs = toMinutes(bStart, 0);
  const be = toMinutes(bEnd, 0);
  return as < be && bs < ae;
};

const getSportIcon = (loai?: string) => {
  const l = (loai || '').toLowerCase();
  if (l.includes('cầu lông') || l.includes('badminton')) return '🏸';
  if (l.includes('tennis') || l.includes('quần vợt')) return '🎾';
  if (l.includes('pickleball')) return '🏓';
  if (l.includes('bóng rổ')) return '🏀';
  return '⚽';
};

export default function OwnerTimeSlotManager({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    courtList,
    khungGioList,
    lockedSlots,
    coSoEditForm,
    setCoSoEditForm,
    isSavingCoSo,
    handleSaveCoSoInfo,
    activeOwnerCoSo,
    selectedOwnerCoSoId,
    setToastMessage
  } = ctx;

  const coSoId = selectedOwnerCoSoId || activeOwnerCoSo?.id || coSoEditForm?.id || null;

  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateISO());
  const [courtFilterId, setCourtFilterId] = useState<string>('ALL');
  const [bookings, setBookings] = useState<BookingSlotItem[]>([]);
  const [lockedTimeSlots, setLockedTimeSlots] = useState<LockedSlotItem[]>([]);
  const [isLoadingGrid, setIsLoadingGrid] = useState(false);
  const [isSubmittingLock, setIsSubmittingLock] = useState(false);

  // Quick lock form state (chọn thời gian bắt đầu)
  const [quickCourtId, setQuickCourtId] = useState<string>('ALL');
  const [quickStart, setQuickStart] = useState<string>('06:00');
  const [quickEnd, setQuickEnd] = useState<string>('07:00');
  const [quickReason, setQuickReason] = useState<string>('');

  // Hover / active cell popover state (rendered via Portal so overflow-x-auto never clips it)
  const [hoveredCell, setHoveredCell] = useState<{
    key: string;
    san: any;
    slot: { start: string; end: string; label: string };
    rect: { top: number; bottom: number; left: number; width: number };
    pinned?: boolean;
  } | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClosePopover = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setHoveredCell((prev) => (prev?.pinned ? prev : null));
    }, 180);
  };

  useEffect(() => {
    const handleOutsideClick = () => setHoveredCell(null);
    window.addEventListener('click', handleOutsideClick);
    return () => {
      window.removeEventListener('click', handleOutsideClick);
      clearCloseTimer();
    };
  }, []);

  const openPopoverForCell = (
    el: HTMLElement,
    key: string,
    san: any,
    slot: { start: string; end: string; label: string },
    pinned = false
  ) => {
    clearCloseTimer();
    const r = el.getBoundingClientRect();
    setHoveredCell((prev) => {
      if (pinned && prev?.key === key && prev?.pinned) return null;
      return {
        key,
        san,
        slot,
        rect: { top: r.top, bottom: r.bottom, left: r.left, width: r.width },
        pinned: pinned || (prev?.key === key ? prev?.pinned : false)
      };
    });
  };

  const facilityCourts = useMemo(() => {
    return (courtList || []).filter((c: any) => !coSoId || Number(c.ma_co_so) === Number(coSoId));
  }, [courtList, coSoId]);

  const visibleCourts = useMemo(() => {
    if (courtFilterId === 'ALL') return facilityCourts;
    return facilityCourts.filter((c: any) => String(c.id) === courtFilterId);
  }, [facilityCourts, courtFilterId]);

  const openStr = coSoEditForm?.gio_mo_cua || activeOwnerCoSo?.gio_mo_cua || '06:00';
  const closeStr = coSoEditForm?.gio_dong_cua || activeOwnerCoSo?.gio_dong_cua || '23:00';
  const facilityOpenMin = useMemo(() => toMinutes(openStr, 360), [openStr]);
  const facilityCloseMin = useMemo(() => toMinutes(closeStr, 23 * 60), [closeStr]);

  const allSlots = useMemo(() => {
    if (Array.isArray(khungGioList) && khungGioList.length > 0) {
      const mapped = khungGioList
        .filter((k: any) => k.trang_thai === undefined || Boolean(k.trang_thai))
        .map((k: any) => {
          const start = String(k.gio_bat_dau || '').slice(0, 5);
          const end = String(k.gio_ket_thuc || '').slice(0, 5);
          const h = parseInt(start.split(':')[0], 10);
          return { start, end: end === '00:00' ? '24:00' : end, label: Number.isFinite(h) ? `${h}h` : start };
        })
        .filter((s) => s.start);
      if (mapped.length > 0) return mapped;
    }
    return DEFAULT_HOURLY_SLOTS;
  }, [khungGioList]);

  const facilityTimeSlots = useMemo(() => {
    return allSlots.filter((s) => {
      const sMin = toMinutes(s.start, -1);
      const eMin = toMinutes(s.end, 9999);
      return sMin >= facilityOpenMin && eMin <= facilityCloseMin;
    });
  }, [allSlots, facilityOpenMin, facilityCloseMin]);

  // Sync quickStart/quickEnd into valid facility hours
  useEffect(() => {
    if (facilityTimeSlots.length > 0) {
      const exists = facilityTimeSlots.some((s) => s.start === quickStart);
      if (!exists) {
        setQuickStart(facilityTimeSlots[0].start);
        setQuickEnd(facilityTimeSlots[0].end);
      }
    }
  }, [facilityTimeSlots, quickStart]);

  const fetchScheduleAndLocks = useCallback(async () => {
    setIsLoadingGrid(true);
    try {
      const [lichRes, lockRes] = await Promise.all([
        fetch(`${API_BASE}/dat-san/lich-san?ngay_da=${selectedDate}`),
        fetch(`${API_BASE}/dat-san/khoa-khung-gio?ngay_khoa=${selectedDate}${coSoId ? `&ma_co_so=${coSoId}` : ''}`)
      ]);
      const lichData = await lichRes.json();
      const lockData = await lockRes.json();
      if (lichData?.success && Array.isArray(lichData.data)) {
        setBookings(lichData.data);
      } else {
        setBookings([]);
      }
      if (lockData?.success && Array.isArray(lockData.data)) {
        setLockedTimeSlots(lockData.data);
      } else {
        setLockedTimeSlots([]);
      }
    } catch {
      setBookings([]);
      setLockedTimeSlots([]);
    } finally {
      setIsLoadingGrid(false);
    }
  }, [selectedDate, coSoId]);

  useEffect(() => {
    void fetchScheduleAndLocks();
  }, [fetchScheduleAndLocks]);

  const isSlotPast = useCallback((slotStart: string) => {
    const today = toLocalDateISO();
    if (selectedDate < today) return true;
    if (selectedDate > today) return false;
    const now = new Date();
    const [h, m] = slotStart.split(':').map(Number);
    return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
  }, [selectedDate]);

  const getCellDetails = useCallback((san: any, slot: { start: string; end: string; label: string }) => {
    if (san.trang_thai && san.trang_thai !== 'SAN_SANG') {
      return { status: 'LOCKED_PITCH' as const, lockRecord: null, bookingRecord: null };
    }

    const lockRecord = lockedTimeSlots.find(
      (k) => Number(k.ma_san) === Number(san.id) && isOverlapping(slot.start, slot.end, k.gio_bat_dau, k.gio_ket_thuc)
    ) || null;
    if (lockRecord) {
      return { status: 'LOCKED_SLOT' as const, lockRecord, bookingRecord: null };
    }

    const validBookingStatuses = ['DA_THANH_TOAN', 'DA_COC', 'DANG_DA', 'DA_CHOT', 'Da Thanh Toan', 'DA_DAT'];
    const bookingRecord = bookings.find((b) => {
      if (Number(b.ma_san) !== Number(san.id)) return false;
      if (!validBookingStatuses.includes(b.trang_thai)) return false;
      return isOverlapping(slot.start, slot.end, b.gio_bat_dau, b.gio_ket_thuc);
    }) || null;
    if (bookingRecord) {
      return { status: 'BOOKED' as const, lockRecord: null, bookingRecord };
    }

    const socketLockKey = `${selectedDate}_${san.id}_${slot.start}`;
    if (Array.isArray(lockedSlots) && lockedSlots.includes(socketLockKey)) {
      return { status: 'LOCKED_OTHER' as const, lockRecord: null, bookingRecord: null };
    }

    if (isSlotPast(slot.start)) {
      return { status: 'PAST' as const, lockRecord: null, bookingRecord: null };
    }

    return { status: 'AVAILABLE' as const, lockRecord: null, bookingRecord: null };
  }, [lockedTimeSlots, bookings, selectedDate, lockedSlots, isSlotPast]);

  const handleLockSlot = async (params: {
    ma_san: number | null;
    gio_bat_dau: string;
    gio_ket_thuc: string;
    ly_do?: string;
  }) => {
    setIsSubmittingLock(true);
    try {
      const res = await fetch(`${API_BASE}/dat-san/khoa-khung-gio`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_san: params.ma_san,
          ma_co_so: coSoId,
          ngay_khoa: null, // Khóa cố định mọi ngày cho cơ sở/sân
          gio_bat_dau: params.gio_bat_dau,
          gio_ket_thuc: params.gio_ket_thuc === '24:00' ? '23:59' : params.gio_ket_thuc,
          ly_do: params.ly_do || null
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || 'Đã khóa khung giờ thành công!' });
        setHoveredCell(null);
        await fetchScheduleAndLocks();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể khóa khung giờ.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ.' });
    } finally {
      setIsSubmittingLock(false);
    }
  };

  const handleUnlockSlot = async (params: {
    id?: number | null;
    ma_san?: number | null;
    gio_bat_dau?: string;
    gio_ket_thuc?: string;
  }) => {
    setIsSubmittingLock(true);
    try {
      const res = await fetch(`${API_BASE}/dat-san/mo-khoa-khung-gio`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id: params.id || null,
          ma_san: params.ma_san || null,
          ma_co_so: coSoId,
          ngay_khoa: null,
          gio_bat_dau: params.gio_bat_dau || null,
          gio_ket_thuc: params.gio_ket_thuc === '24:00' ? '23:59' : (params.gio_ket_thuc || null)
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setToastMessage({ type: 'success', message: data.message || 'Đã mở khóa khung giờ!' });
        setHoveredCell(null);
        await fetchScheduleAndLocks();
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Không thể mở khóa khung giờ.' });
      }
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối máy chủ.' });
    } finally {
      setIsSubmittingLock(false);
    }
  };

  const closeMin = toMinutes(closeStr, 23 * 60);
  const last2hMin = Math.max(0, closeMin - 120);
  const last1hMin = Math.max(0, closeMin - 60);
  const fmtMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. THỜI GIAN CƠ SỞ HOẠT ĐỘNG TRONG NGÀY (Di chuyển từ Thông Tin Cơ Sở) */}
      {coSoEditForm && (
        <form
          onSubmit={handleSaveCoSoInfo}
          className={`rounded-2xl border p-5 shadow-xl space-y-4 ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-emerald-400 uppercase flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Thời Gian Cơ Sở Hoạt Động Trong Ngày</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Quy định khung giờ khách được phép đặt lịch tại cơ sở (ví dụ: 06:00 → 21:00 thì khách đặt 2 tiếng cuối lúc 19:00, đặt 1 tiếng cuối lúc 20:00).
              </p>
            </div>
            <button
              type="submit"
              disabled={isSavingCoSo}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingCoSo ? 'Đang lưu...' : 'Lưu giờ hoạt động'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold mb-1">Giờ mở cửa *</label>
              <select
                value={coSoEditForm.gio_mo_cua || '06:00'}
                onChange={(e) => setCoSoEditForm({ ...coSoEditForm, gio_mo_cua: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${
                  isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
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
                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${
                  isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              >
                {TIME_OPTIONS_24H.filter((t) => t !== '00:00').map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-[11px] font-bold text-emerald-500">
            ✓ Hoạt động {openStr} – {closeStr}: Ca 2 tiếng cuối bắt đầu lúc {fmtMin(last2hMin)} ({fmtMin(last2hMin)}→{closeStr}), ca 1 tiếng cuối bắt đầu lúc {fmtMin(last1hMin)} ({fmtMin(last1hMin)}→{closeStr}).
          </div>
        </form>
      )}

      {/* 2. BẢNG QUẢN LÝ KHÓA / MỞ KHUNG GIỜ (GIỐNG TRANG ĐẶT SÂN) */}
      <div className={`rounded-2xl border p-5 shadow-xl space-y-4 ${
        isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'
      }`}>
        {/* Thanh chọn thời gian bắt đầu để khóa/mở nhanh */}
        <div className={`p-3.5 rounded-2xl border flex flex-wrap items-end gap-3 text-xs ${
          isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="min-w-[160px] flex-1">
            <label className="block font-bold mb-1 text-[11px] text-slate-400">Chọn sân</label>
            <select
              value={quickCourtId}
              onChange={(e) => setQuickCourtId(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="ALL">Tất cả sân trong cơ sở</option>
              {facilityCourts.map((s: any) => (
                <option key={s.id} value={String(s.id)}>{s.ten_san}</option>
              ))}
            </select>
          </div>
          <div className="w-36">
            <label className="block font-bold mb-1 text-[11px] text-slate-400">Thời gian bắt đầu</label>
            <select
              value={quickStart}
              onChange={(e) => {
                const val = e.target.value;
                setQuickStart(val);
                const matched = facilityTimeSlots.find((s) => s.start === val);
                if (matched && toMinutes(quickEnd, 0) <= toMinutes(val, 0)) {
                  setQuickEnd(matched.end);
                }
              }}
              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {facilityTimeSlots.map((s) => (
                <option key={s.start} value={s.start}>{s.start}</option>
              ))}
            </select>
          </div>
          <div className="w-36">
            <label className="block font-bold mb-1 text-[11px] text-slate-400">Đến giờ</label>
            <select
              value={quickEnd}
              onChange={(e) => setQuickEnd(e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none cursor-pointer ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {facilityTimeSlots
                .filter((s) => toMinutes(s.end, 0) > toMinutes(quickStart, 0))
                .map((s) => (
                  <option key={s.end} value={s.end}>{s.end}</option>
                ))}
            </select>
          </div>
          <div className="min-w-[180px] flex-1">
            <label className="block font-bold mb-1 text-[11px] text-slate-400">Lý do khóa (tùy chọn)</label>
            <input
              type="text"
              value={quickReason}
              onChange={(e) => setQuickReason(e.target.value)}
              placeholder="VD: Bảo trì, giải đấu nội bộ..."
              className={`w-full px-3 py-2 rounded-xl border outline-none ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSubmittingLock}
              onClick={() =>
                void handleLockSlot({
                  ma_san: quickCourtId === 'ALL' ? null : Number(quickCourtId),
                  gio_bat_dau: quickStart,
                  gio_ket_thuc: quickEnd,
                  ly_do: quickReason
                })
              }
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Khóa khung giờ</span>
            </button>
            <button
              type="button"
              disabled={isSubmittingLock}
              onClick={() =>
                void handleUnlockSlot({
                  ma_san: quickCourtId === 'ALL' ? null : Number(quickCourtId),
                  gio_bat_dau: quickStart,
                  gio_ket_thuc: quickEnd
                })
              }
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Mở khóa</span>
            </button>
          </div>
        </div>

        {/* Chú thích màu trạng thái & Giờ hoạt động */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] font-bold text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block" /> Trống</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Đã đặt</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Đang giữ (2h)</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-600 inline-block" /> Khóa khung giờ</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block" /> Khóa sân</span>
            <span className="text-slate-400/80 italic">(Nhấn hoặc hover vào ô thời gian để khóa/mở cố định cho cơ sở)</span>
          </div>
          <div className="text-emerald-400 font-black">
            ⏰ Mở cửa: {openStr} – Đóng cửa: {closeStr}
          </div>
        </div>

        {/* Ma trận Sân / Giờ (giống trang Đặt Sân) */}
        <div className={`rounded-2xl border overflow-x-auto ${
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
                {facilityTimeSlots.map((slot) => (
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
              {visibleCourts.length === 0 ? (
                <tr>
                  <td colSpan={facilityTimeSlots.length + 1} className="p-8 text-center text-xs text-slate-400">
                    Chưa có sân nào thuộc cơ sở này. Vui lòng thêm sân ở mục Danh Sách Sân.
                  </td>
                </tr>
              ) : visibleCourts.map((san: any) => (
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
                      {san.ten_loai || 'Sân thể thao'} • {Number((san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                    </div>
                  </td>
                  {facilityTimeSlots.map((slot) => {
                    const cellKey = `${san.id}_${slot.start}`;
                    const { status } = getCellDetails(san, slot);
                    const isActive = hoveredCell?.key === cellKey;

                    const cls =
                      status === 'LOCKED_SLOT'
                        ? 'bg-orange-600/90 hover:bg-orange-500 text-white ring-2 ring-orange-300/60 cursor-pointer shadow-sm'
                        : status === 'LOCKED_PITCH'
                          ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                          : status === 'BOOKED'
                            ? 'bg-rose-600/80 text-white cursor-pointer opacity-90'
                            : status === 'LOCKED_OTHER'
                              ? 'bg-amber-500/80 text-slate-950 cursor-default'
                              : status === 'PAST'
                                ? isDarkMode
                                  ? 'bg-slate-800/70 text-slate-500 hover:bg-slate-700/80 cursor-pointer'
                                  : 'bg-slate-200 text-slate-400 hover:bg-slate-300 cursor-pointer'
                                : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm';

                    const label =
                      status === 'LOCKED_SLOT'
                        ? `🔒 ${slot.label}`
                        : status === 'LOCKED_PITCH'
                          ? '🔒'
                          : status === 'BOOKED'
                            ? 'Đã đặt'
                            : status === 'LOCKED_OTHER'
                              ? 'Giữ'
                              : slot.label;

                    return (
                      <td
                        key={slot.start}
                        className="p-1.5"
                      >
                        <button
                          type="button"
                          onMouseEnter={(e) => openPopoverForCell(e.currentTarget, cellKey, san, slot, false)}
                          onMouseLeave={scheduleClosePopover}
                          onClick={(e) => {
                            e.stopPropagation();
                            openPopoverForCell(e.currentTarget, cellKey, san, slot, true);
                          }}
                          className={`w-14 h-12 mx-auto rounded-xl text-[11px] font-black flex items-center justify-center leading-tight transition-all ${cls} ${
                            isActive ? 'ring-2 ring-white/80 scale-105' : ''
                          }`}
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
      </div>

      {/* Portal Popover: Không bao giờ bị che khuất bởi overflow-x-auto */}
      {hoveredCell && typeof document !== 'undefined' && (() => {
        const { san, slot, rect } = hoveredCell;
        const { status, lockRecord, bookingRecord } = getCellDetails(san, slot);
        const popoverWidth = 230;
        const centerX = rect.left + rect.width / 2;
        const clampedLeft = Math.max(12, Math.min(window.innerWidth - popoverWidth - 12, centerX - popoverWidth / 2));
        const showBelow = rect.top < 210;

        return createPortal(
          <div
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClosePopover}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: `${clampedLeft}px`,
              ...(showBelow
                ? { top: `${rect.bottom + 8}px` }
                : { bottom: `${window.innerHeight - rect.top + 8}px` }),
              width: `${popoverWidth}px`,
              zIndex: 9999
            }}
            className={`p-3 rounded-xl border shadow-2xl text-left space-y-2 ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-700/30 pb-1.5">
              <div>
                <div className="text-[11px] font-black truncate max-w-[140px]">{san.ten_san}</div>
                <div className="text-[10px] text-slate-400 font-semibold">{slot.start} – {slot.end}</div>
              </div>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                status === 'LOCKED_SLOT'
                  ? 'bg-orange-500/20 text-orange-400'
                  : status === 'BOOKED'
                    ? 'bg-rose-500/20 text-rose-400'
                    : status === 'LOCKED_PITCH'
                      ? 'bg-slate-500/20 text-slate-400'
                      : 'bg-indigo-500/20 text-indigo-400'
              }`}>
                {status === 'LOCKED_SLOT' ? 'Đã khóa' : status === 'BOOKED' ? 'Đã đặt' : status === 'LOCKED_PITCH' ? 'Khóa sân' : 'Trống'}
              </span>
            </div>

            {status === 'LOCKED_SLOT' && (
              <div className="space-y-1.5">
                {lockRecord?.ly_do && (
                  <div className="text-[10px] text-amber-400 flex items-start gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                    <span>Lý do: {lockRecord.ly_do}</span>
                  </div>
                )}
                <button
                  type="button"
                  disabled={isSubmittingLock}
                  onClick={() => void handleUnlockSlot({ id: lockRecord?.id, ma_san: san.id, gio_bat_dau: slot.start, gio_ket_thuc: slot.end })}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Unlock className="w-3 h-3" />
                  <span>Mở khóa ô này</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmittingLock}
                  onClick={() => void handleUnlockSlot({ ma_san: null, gio_bat_dau: slot.start, gio_ket_thuc: slot.end })}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Unlock className="w-3 h-3" />
                  <span>Mở khóa {slot.start} tất cả sân</span>
                </button>
              </div>
            )}

            {(status === 'AVAILABLE' || status === 'PAST') && (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={isSubmittingLock}
                  onClick={() =>
                    void handleLockSlot({
                      ma_san: san.id,
                      gio_bat_dau: slot.start,
                      gio_ket_thuc: slot.end,
                      ly_do: quickReason
                    })
                  }
                  className="w-full py-1.5 px-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Khóa khung giờ này</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmittingLock}
                  onClick={() =>
                    void handleLockSlot({
                      ma_san: null,
                      gio_bat_dau: slot.start,
                      gio_ket_thuc: slot.end,
                      ly_do: quickReason
                    })
                  }
                  className="w-full py-1.5 px-2.5 rounded-lg border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Khóa {slot.start} tất cả sân</span>
                </button>
              </div>
            )}

            {status === 'BOOKED' && (
              <div className="text-[10px] text-slate-400 space-y-0.5">
                <div>Khách: <strong className={isDarkMode ? 'text-white' : 'text-slate-800'}>{bookingRecord?.ten_khach_hang || 'Khách đặt sân'}</strong></div>
                <div>Trạng thái: <strong className="text-rose-400">{bookingRecord?.trang_thai}</strong></div>
                <div className="italic">Không thể khóa khung giờ đã có đơn đặt.</div>
              </div>
            )}

            {status === 'LOCKED_PITCH' && (
              <div className="text-[10px] text-slate-400">
                Sân đang bị khóa toàn bộ. Mở lại sân ở mục Danh Sách Sân.
              </div>
            )}

            {status === 'LOCKED_OTHER' && (
              <div className="text-[10px] text-amber-400">
                Khách đang giữ khung giờ này để thanh toán.
              </div>
            )}
          </div>,
          document.body
        );
      })()}
    </div>
  );
}
