import React from 'react';
import type { DashboardState } from './useDashboardState';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem, CauHoiItem } from '../../services/contentService';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot
} from '../../types/dashboard';

export function createDashboardBookingActions(deps: DashboardState) {
  const {
    ownerCoSoList,
    setOwnerCoSoList,
    selectedOwnerCoSoId,
    adminChuSanList,
    setAdminChuSanList,
    setAdminYeuCauChuSan,
    setAdminFacilityLocations,
    facilityEditModal,
    setFacilityEditModal,
    facilityCoordinateModal,
    setFacilityCoordinateModal,
    ownerApprovalModal,
    setOwnerApprovalModal,
    ownerEditModal,
    setOwnerEditModal,
    setPartnerActionsMenu,
    partnerActionsCloseTimer,
    claimEditModal,
    setClaimEditModal,
    chuSanCustomers,
    coSoEditForm,
    setCoSoEditForm,
    setIsSavingCoSo,
    setAdminCoSoPackages,
    paymentConfigForm,
    setIsSavingPaymentCfg,
    payoutNote,
    setPayoutNote,
    setIsCreatingPayoutReq,
    payoutProcessModal,
    setPayoutProcessModal,
    setIsProcessingPayout,
    currentAdminUser,
    courtList,
    bookingList,
    setBookingList,
    fixedScheduleModal,
    setFixedScheduleModal,
    setViewScheduleSessionsModal,
    editFixedScheduleModal,
    setEditFixedScheduleModal,
    serviceDetailList,
    setServiceDetailList,
    serviceList,
    setServiceList,
    paymentList,
    setPaymentList,
    refundList,
    setRefundList,
    exchangeModal,
    setExchangeModal,
    setAdminRefundQRModal,
    confirmRefundModal,
    setConfirmRefundModal,
    revertRefundModal,
    setRevertRefundModal,
    khungGioList,
    setKhungGioList,
    userList,
    lockedSlots,
    voucherList,
    selectedDate,
    setToastMessage,
    loadAllDataFromBackend,
    loadPaymentAndPayoutData,
    bookingModal,
    setBookingModal,
    modalLockedTimeSlots,
    modalCoSoList,
    refundModal,
    setRefundModal,
    khungGioModal,
    setKhungGioModal,
    openDeleteConfirm,
    checkoutModal,
    setCheckoutModal,
    miniPosModal,
    setMiniPosModal,
    today,
    isTogglingFixedBooking,
    setIsTogglingFixedBooking,
    portalMode
  } = deps;

  const timeToMinutes = (t?: string): number => {
    if (!t) return 0;
    const clean = String(t).substring(0, 5);
    const [h, m] = clean.split(':').map(Number);
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
  };

  // Helper kiểm tra trạng thái khung giờ trong Modal Đặt Sân & Thanh Toán
  const getCourtOperatingHours = (courtIds: number[]) => {
    const allFacilities = ownerCoSoList.length > 0 ? ownerCoSoList : modalCoSoList;
    const selectedCourts = courtList.filter((c) => courtIds.includes(Number(c.id)));
    const hourPairs: Array<{ open: string; close: string }> = [];

    selectedCourts.forEach((c: any) => {
      const fac = allFacilities.find((cs: any) => Number(cs.id) === Number(c.ma_co_so));
      const open = fac?.gio_mo_cua || c?.gio_mo_cua;
      const close = fac?.gio_dong_cua || c?.gio_dong_cua;
      if (open || close) {
        hourPairs.push({ open: open || '05:00', close: close || '23:00' });
      }
    });

    if (hourPairs.length === 0) {
      return { openMin: 5 * 60, closeMin: 23 * 60, openStr: '05:00', closeStr: '23:00' };
    }

    const openMins = hourPairs.map((p) => timeToMinutes(p.open));
    const closeMins = hourPairs.map((p) => {
      const m = timeToMinutes(p.close);
      const o = timeToMinutes(p.open);
      return m <= o ? 24 * 60 : m;
    });

    const openMin = Math.max(...openMins);
    const closeMin = Math.min(...closeMins);
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    return { openMin, closeMin, openStr: fmt(openMin), closeStr: fmt(closeMin) };
  };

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

    const { openMin, closeMin } = getCourtOperatingHours(selectedSanIds);
    const isOutOfHours = isEndTime
      ? (tMin <= openMin || tMin > closeMin)
      : (tMin < openMin || tMin + 60 > closeMin);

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
        isLockedByOwner: false,
        label: `${timeStr} (<= giờ bắt đầu)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Kiểm tra xem đây có phải là giờ cũ của chính đơn đặt này đang được sửa không
    const savedTime = isEndTime
      ? (bookingModal.data.gio_ket_thuc || '').substring(0, 5)
      : (bookingModal.data.gio_bat_dau || '').substring(0, 5);
    const isCurrentBookingSavedSlot = (bookingModal.mode === 'EDIT' && savedTime === timeStr);

    // Ngoài giờ mở/đóng cửa của cơ sở -> ẩn đi (trừ khi đang giữ giờ cũ lúc sửa)
    if (isOutOfHours && !isCurrentBookingSavedSlot) {
      return {
        disabled: true,
        isHidden: true,
        isPast: false,
        isLockedByOwner: false,
        label: `${timeStr} (Ngoài giờ cơ sở)`,
        isBooked: false,
        isHolding: false,
        isOccupied: false
      };
    }

    // Kiểm tra sân có đang bị khóa/bảo trì hoặc chủ sân khóa khung giờ này không
    const isCourtDisabled = selectedSanIds.some((sId) => {
      const c = courtList.find((x) => Number(x.id) === Number(sId));
      return Boolean(c && c.trang_thai && c.trang_thai !== 'SAN_SANG');
    });

    const lockedMatch = modalLockedTimeSlots.find((k: any) => {
      if (!selectedSanIds.includes(Number(k.ma_san))) return false;
      const kDate = k.ngay_khoa ? String(k.ngay_khoa).substring(0, 10) : null;
      if (kDate && kDate !== selectedDateStr) return false;
      const kStart = timeToMinutes(k.gio_bat_dau);
      const kEnd = timeToMinutes(k.gio_ket_thuc);
      if (!isEndTime) {
        return tMin >= kStart && tMin < kEnd;
      }
      return (tMin > kStart && tMin <= kEnd) || (curStartMin < kStart && tMin > kStart);
    });

    if (isCourtDisabled || lockedMatch) {
      const lockReason = lockedMatch?.ly_do ? ` - ${lockedMatch.ly_do}` : '';
      return {
        disabled: true,
        isHidden: false,
        isPast: false,
        isLockedByOwner: true,
        label: `${timeStr} (🔒 Đã khóa${lockReason})`,
        isBooked: false,
        isHolding: false,
        isOccupied: true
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

    // Thời gian nào qua rồi thì ẩn đi (trừ khi đang sửa chính đơn đó với giờ cũ)
    if (isPast && !isCurrentBookingSavedSlot) {
      return {
        disabled: true,
        isHidden: true, // Ẩn đi
        isPast: true,
        isLockedByOwner: false,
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
        isLockedByOwner: false,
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
      isLockedByOwner: false,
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
  const findValidEndForStart = (
    startStr: string,
    preferredDurationMin: number,
    targetSanId?: number,
    targetDateStr?: string
  ): string => {
    const startMin = timeToMinutes(startStr);
    const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    const candidates = Array.from(new Set([preferredDurationMin > 0 ? preferredDurationMin : 90, 60, 90, 120]));
    for (const dur of candidates) {
      const endMin = startMin + dur;
      if (endMin > 24 * 60) continue;
      const endStr = fmt(endMin);
      const st = getBookingModalSlotStatus(endStr, true, targetSanId, targetDateStr);
      if (!st.disabled) return endStr;
    }
    return fmt(Math.min(24 * 60, startMin + (preferredDurationMin > 0 ? preferredDurationMin : 60)));
  };

  const recalculateBookingWithCourts = (newCourtIds: number[], overrideData?: any, updatedChiTiet?: any[]) => {
    const curData = overrideData ? { ...bookingModal.data, ...overrideData } : bookingModal.data;
    const ids = newCourtIds.length > 0 ? newCourtIds : [courtList[0]?.id || 1];
    let curStart = (curData.gio_bat_dau || '17:00').substring(0, 5);
    let curEnd = (curData.gio_ket_thuc || '18:30').substring(0, 5);
    const curDate = curData.ngay_da ? String(curData.ngay_da).substring(0, 10) : (selectedDate ? String(selectedDate).substring(0, 10) : new Date().toISOString().substring(0, 10));
    const modeGio = curData.che_do_gio || 'CHUNG';

    // Nếu người dùng đổi giờ bắt đầu mà chưa chỉ định giờ kết thúc mới -> giữ nguyên thời lượng nếu hợp lệ, hoặc chọn thời lượng hợp lệ đầu tiên
    if (overrideData?.gio_bat_dau && !overrideData?.gio_ket_thuc) {
      const prevStartMin = timeToMinutes((bookingModal.data.gio_bat_dau || '17:00').substring(0, 5));
      const prevEndMin = timeToMinutes((bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5));
      const prevDur = prevEndMin > prevStartMin ? prevEndMin - prevStartMin : 90;
      curEnd = findValidEndForStart(curStart, prevDur, undefined, curDate);
      curData.gio_ket_thuc = curEnd;
    }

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
        const nextDate = field === 'ngay_da' ? value : existing.ngay_da;
        const nextStart = field === 'gio_bat_dau' ? value : existing.gio_bat_dau;
        let nextEnd = field === 'gio_ket_thuc' ? value : existing.gio_ket_thuc;
        if (field === 'gio_bat_dau') {
          const prevDur = Math.max(60, timeToMinutes(existing.gio_ket_thuc) - timeToMinutes(existing.gio_bat_dau));
          nextEnd = findValidEndForStart(nextStart, prevDur, cId, nextDate);
        }
        const nextPrice = calculateBookingPitchPrice(cId, nextStart, nextEnd);
        return {
          ...existing,
          ngay_da: nextDate,
          gio_bat_dau: nextStart,
          gio_ket_thuc: nextEnd,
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
    const { id, ma_san, danh_sach_ma_san, ma_nguoi_dung, ngay_da, gio_bat_dau, gio_ket_thuc, tien_san, tong_tien, ghi_chu, trang_thai, phuong_thuc, loai_thanh_toan, so_tien, trang_thai_gd, dich_vu_list, ma_voucher, tien_giam_gia, ten_khach_hang, so_dien_thoai } = bookingModal.data;

    const selectedSanIds = Array.isArray(danh_sach_ma_san) && danh_sach_ma_san.length > 0
      ? danh_sach_ma_san.map(Number)
      : [Number(ma_san || courtList[0]?.id || 1)];

    const requestedFacilityId = Number(bookingModal.data.ma_co_so_dat_ho || 0);
    if (requestedFacilityId && selectedSanIds.some((courtId) =>
      Number(courtList.find((court) => Number(court.id) === courtId)?.ma_co_so) !== requestedFacilityId
    )) {
      setToastMessage({ type: 'error', message: 'Đơn đặt hộ chỉ được tạo với sân thuộc đúng cơ sở trong yêu cầu.' });
      return;
    }

    const cleanNgayDa = ngay_da ? String(ngay_da).substring(0, 10) : new Date().toISOString().substring(0, 10);
    const cleanGioBatDau = (gio_bat_dau && gio_bat_dau.length === 5) ? `${gio_bat_dau}:00` : (gio_bat_dau || '17:00:00');
    const cleanGioKetThuc = (gio_ket_thuc && gio_ket_thuc.length === 5) ? `${gio_ket_thuc}:00` : (gio_ket_thuc || '18:30:00');

    const timeSlotsToSave = selectedSanIds.map((courtId) => {
      const courtDetails = Array.isArray(bookingModal.data.chi_tiet_san)
        ? bookingModal.data.chi_tiet_san.find((detail: any) => Number(detail.ma_san) === courtId)
        : undefined;
      return {
        courtId,
        date: String(courtDetails?.ngay_da || cleanNgayDa).substring(0, 10),
        start: String(courtDetails?.gio_bat_dau || gio_bat_dau || '17:00').substring(0, 5),
        end: String(courtDetails?.gio_ket_thuc || gio_ket_thuc || '18:30').substring(0, 5),
      };
    });
    const invalidTimeSlot = timeSlotsToSave.find((slot) => timeToMinutes(slot.start) >= timeToMinutes(slot.end));
    if (invalidTimeSlot) {
      setToastMessage({ type: 'error', message: 'Giờ bắt đầu phải sớm hơn giờ kết thúc.' });
      return;
    }

    const currentBookingId = bookingModal.mode === 'EDIT' ? Number(id) : 0;
    const occupiedTimeSlot = timeSlotsToSave.find((slot) => {
      const startMinute = timeToMinutes(slot.start);
      const endMinute = timeToMinutes(slot.end);
      const hasBookingOverlap = bookingList.some((booking) => {
        const status = String(booking.trang_thai || '').trim().toUpperCase();
        if (currentBookingId && Number(booking.id) === currentBookingId) return false;
        if (Number(booking.ma_san) !== slot.courtId) return false;
        if (String(booking.ngay_da || '').substring(0, 10) !== slot.date) return false;
        if (['DA_HUY', 'DA_HUY_DON', 'DA HUY', 'ĐÃ HỦY'].includes(status)) return false;

        const bookingStart = timeToMinutes(booking.gio_bat_dau);
        const bookingEnd = timeToMinutes(booking.gio_ket_thuc);
        return startMinute < bookingEnd && endMinute > bookingStart;
      });
      const lockPrefix = `${slot.date}_${slot.courtId}_`;
      const hasActiveHold = lockedSlots.some((lockedSlot) => {
        if (!lockedSlot.startsWith(lockPrefix)) return false;
        const lockedMinute = timeToMinutes(lockedSlot.slice(lockPrefix.length));
        return lockedMinute >= startMinute && lockedMinute < endMinute;
      });
      return hasBookingOverlap || hasActiveHold;
    });
    if (occupiedTimeSlot) {
      const courtName = courtList.find((court) => court.id === occupiedTimeSlot.courtId)?.ten_san || `Sân #${occupiedTimeSlot.courtId}`;
      setToastMessage({
        type: 'error',
        message: `${courtName} đã có người đặt hoặc đang được chọn trong khung ${occupiedTimeSlot.start} - ${occupiedTimeSlot.end}. Vui lòng chọn giờ khác.`,
      });
      return;
    }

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
            ten_khach_hang: ten_khach_hang || null,
            so_dien_thoai: so_dien_thoai || null,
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
            thu_ho_web: bookingModal.data.thu_ho_web === true,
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
          let requestUpdateError = '';
          const conciergeRequestId = Number(bookingModal.data.yeu_cau_dat_ho_id || 0);
          if (conciergeRequestId) {
            try {
              const requestResponse = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${conciergeRequestId}`, {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  trang_thai: 'DA_DAT_THANH_CONG',
                  ghi_chu: `${bookingModal.data.yeu_cau_dat_ho_ghi_chu || ''}${bookingModal.data.yeu_cau_dat_ho_ghi_chu ? ' | ' : ''}Đã tạo đơn #${data.data?.id || ''}`
                })
              });
              const requestResult = await requestResponse.json();
              if (!requestResponse.ok || !requestResult.success) {
                throw new Error(requestResult.message || 'Không thể cập nhật trạng thái yêu cầu đặt hộ.');
              }
            } catch (error: unknown) {
              requestUpdateError = error instanceof Error ? error.message : 'Không thể cập nhật trạng thái yêu cầu đặt hộ.';
            }
          }
          setToastMessage(requestUpdateError
            ? { type: 'error', message: `${msg} Tuy nhiên yêu cầu đặt hộ chưa được cập nhật: ${requestUpdateError}` }
            : { type: 'success', message: conciergeRequestId ? `${msg} Yêu cầu đặt hộ đã chuyển sang đã xử lý.` : msg });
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
            ten_khach_hang: ten_khach_hang || null,
            so_dien_thoai: so_dien_thoai || null,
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
            thu_ho_web: bookingModal.data.thu_ho_web === true,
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

    const isCreatingNewCustomer = String(ma_nguoi_dung) === 'NEW';
    const customerListSource = portalMode === 'CHU_SAN' ? chuSanCustomers : userList;
    const matchedCustomer = customerListSource.find((u: any) => Number(u.id) === Number(ma_nguoi_dung))
      || (currentAdminUser && Number(currentAdminUser.id) === Number(ma_nguoi_dung) ? currentAdminUser : null);
    const customerName = (ten_doi_bong || '').trim() || matchedCustomer?.ho_ten || 'Khách cố định';

    if (!ma_san || !ma_nguoi_dung || (isCreatingNewCustomer && !(ten_doi_bong || '').trim()) || !so_dien_thoai.trim() || cac_thu_trong_tuan.length === 0 || !tu_ngay || !den_ngay) {
      setToastMessage({
        type: 'error',
        message: isCreatingNewCustomer
          ? '⚠️ Vui lòng nhập Tên khách hàng / Đội bóng và Số điện thoại!'
          : '⚠️ Vui lòng chọn khách hàng và điền đầy đủ các thông tin bắt buộc!'
      });
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/dat-san/lich-co-dinh`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ma_nguoi_dung: isCreatingNewCustomer ? null : Number(ma_nguoi_dung),
          tao_khach_moi: isCreatingNewCustomer,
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

  const deactivateFacility = (facility: any) => {
    openDeleteConfirm(
      'Vô hiệu hóa cơ sở?',
      `Cơ sở "${facility.ten_co_so}" sẽ được chuyển sang trạng thái tạm ngừng và ẩn khỏi danh sách đang hoạt động. Lịch sử đặt sân, đánh giá và gói dịch vụ sẽ được giữ lại; thao tác này không xóa dữ liệu vĩnh viễn.`,
      `Cơ sở: ${facility.ten_co_so} (ID #${facility.ma_co_so})`,
      async () => {
        try {
          const response = await fetch(`${API_BASE}/co-so/admin/co-so/${facility.ma_co_so}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Không thể vô hiệu hóa cơ sở.');
          }
          const facilityId = Number(facility.ma_co_so ?? facility.id);
          setAdminFacilityLocations((current) => current.map((item) =>
            Number(item.id) === facilityId ? { ...item, trang_thai: 0 } : item
          ));
          setToastMessage({
            type: 'success',
            message: data.data?.message || data.message || 'Đã vô hiệu hóa cơ sở.'
          });
          loadAllDataFromBackend(false);
        } catch (error: any) {
          setToastMessage({ type: 'error', message: error.message || 'Không thể vô hiệu hóa cơ sở.' });
        }
      },
      {
        itemDescriptionLabel: 'Cơ sở tạm ngừng:',
        warningMessage: 'Dữ liệu vẫn được giữ lại; cơ sở chỉ bị ẩn khỏi danh sách đang hoạt động.',
        confirmButtonLabel: 'Xác nhận tạm ngừng',
        actionType: 'DEACTIVATE'
      }
    );
  };

  const permanentlyDeleteFacility = (facility: { ma_co_so: number; ten_co_so: string }) => {
    openDeleteConfirm(
      'Xóa vĩnh viễn cơ sở?',
      `Hệ thống sẽ xóa hoàn toàn cơ sở "${facility.ten_co_so}" cùng sân, đơn đặt, đánh giá, giao dịch, lịch sử gói và yêu cầu liên quan. Tài khoản Chủ sân chỉ bị xóa nếu không còn liên kết với cơ sở khác; tài khoản Admin được giữ lại.`,
      `Cơ sở: ${facility.ten_co_so} (ID #${facility.ma_co_so})`,
      async () => {
        try {
          const response = await fetch(`${API_BASE}/co-so/admin/co-so/${facility.ma_co_so}/vinh-vien`, {
            method: 'DELETE',
            headers: getAuthHeaders()
          });
          const data = await response.json();
          if (!response.ok || !data.success) {
            throw new Error(data.message || 'Không thể xóa vĩnh viễn cơ sở.');
          }
          const facilityId = Number(facility.ma_co_so);
          setAdminFacilityLocations((current) =>
            current.filter((item) => Number(item.id) !== facilityId)
          );
          setAdminCoSoPackages((current) =>
            current.filter((item) => Number(item.ma_co_so) !== facilityId)
          );
          setToastMessage({
            type: 'success',
            message: data.data?.message || data.message || 'Đã xóa vĩnh viễn cơ sở.'
          });
          loadAllDataFromBackend(false);
        } catch (error: unknown) {
          setToastMessage({
            type: 'error',
            message: error instanceof Error ? error.message : 'Không thể xóa vĩnh viễn cơ sở.'
          });
        }
      },
      {
        itemDescriptionLabel: 'Cơ sở sẽ bị xóa:',
        warningMessage: 'Toàn bộ cơ sở và dữ liệu liên quan sẽ bị xóa vĩnh viễn, không thể khôi phục. Tài khoản Chủ sân chỉ bị xóa nếu không liên kết với cơ sở khác.',
        confirmButtonLabel: 'Xóa vĩnh viễn cơ sở',
        actionType: 'DELETE'
      }
    );
  };

  const clearPartnerActionsCloseTimer = () => {
    if (partnerActionsCloseTimer.current) {
      clearTimeout(partnerActionsCloseTimer.current);
      partnerActionsCloseTimer.current = null;
    }
  };

  const openPartnerActionsMenu = (facility: any, trigger: HTMLButtonElement) => {
    clearPartnerActionsCloseTimer();
    const rect = trigger.getBoundingClientRect();
    const menuWidth = 192;
    const hasActiveOwner = Boolean(facility.ma_chu_san) && Number(facility.tai_khoan_bi_vo_hieu_hoa) !== 1;
    const menuHeight = hasActiveOwner ? 174 : 142;
    const opensAbove = rect.bottom + menuHeight + 8 > window.innerHeight;
    const top = opensAbove
      ? Math.max(8, rect.top - menuHeight - 8)
      : Math.min(rect.top, window.innerHeight - menuHeight - 8);
    const left = Math.max(8, Math.min(rect.left - menuWidth - 8, window.innerWidth - menuWidth - 8));
    setPartnerActionsMenu({ ma_co_so: Number(facility.ma_co_so), top, left });
  };

  const closePartnerActionsMenuSoon = () => {
    clearPartnerActionsCloseTimer();
    partnerActionsCloseTimer.current = setTimeout(() => {
      setPartnerActionsMenu(null);
      partnerActionsCloseTimer.current = null;
    }, 250);
  };

  const closePartnerActionsMenu = () => {
    clearPartnerActionsCloseTimer();
    setPartnerActionsMenu(null);
  };

  const saveOwnerAccount = async () => {
    if (!ownerEditModal) return;
    if (ownerEditModal.isPartnerFlow && !ownerEditModal.isNewFacility && !Number(ownerEditModal.ma_co_so)) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn một cơ sở từ danh sách gợi ý.' });
      return;
    }
    if (ownerEditModal.isPartnerFlow && !Number(ownerEditModal.ma_goi_dich_vu)) {
      setToastMessage({ type: 'error', message: 'Vui lòng chọn gói phần mềm cho đối tác.' });
      return;
    }
    const rawEmail = String(ownerEditModal.email || '').trim();
    const normalizedEmail = rawEmail && !rawEmail.includes('@') ? `${rawEmail}@gmail.com` : rawEmail;
    if (ownerEditModal.isNew && (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail))) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập Gmail / Email hợp lệ.' });
      return;
    }
    setOwnerEditModal((current: any) => ({ ...current, isSaving: true }));
    try {
      const isNewOwner = Boolean(ownerEditModal.isNew);
      const isNewFacility = Boolean(ownerEditModal.isNewFacility);
      const endpoint = isNewFacility
        ? `${API_BASE}/co-so/admin/doi-tac`
        : isNewOwner
          ? `${API_BASE}/co-so/admin/co-so/${ownerEditModal.ma_co_so}/chu-san`
          : `${API_BASE}/co-so/admin/chu-san/${ownerEditModal.ma_chu_san}`;
      const res = await fetch(endpoint, {
        method: isNewOwner ? 'POST' : 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...(isNewFacility ? {
            ten_co_so: ownerEditModal.ten_co_so_moi,
            dia_chi_co_so: ownerEditModal.dia_chi_co_so,
            tinh_thanh: ownerEditModal.tinh_thanh
          } : {}),
          ...(ownerEditModal.isPartnerFlow ? {
            ma_goi_dich_vu: ownerEditModal.ma_goi_dich_vu || null,
            so_thang: Number(ownerEditModal.so_thang || 1)
          } : {}),
          ho_ten: ownerEditModal.ten_chu_san,
          ten_dang_nhap: ownerEditModal.ten_dang_nhap,
          email: normalizedEmail,
          so_dien_thoai: ownerEditModal.so_dien_thoai,
          dia_chi: ownerEditModal.dia_chi,
          mat_khau: ownerEditModal.mat_khau
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.accountCreated) {
          setOwnerEditModal(null);
          setToastMessage({ type: 'error', message: data.message || 'Tài khoản đã được tạo nhưng gửi email thất bại.' });
          loadAllDataFromBackend(false);
          return;
        }
        throw new Error(data.message || 'Không thể lưu thông tin đối tác.');
      }
      setOwnerEditModal(null);
      setToastMessage({ type: 'success', message: data.message || 'Đã lưu thông tin đối tác.' });
      loadAllDataFromBackend(false);
    } catch (error: any) {
      setOwnerEditModal((current: any) => current ? { ...current, isSaving: false } : null);
      setToastMessage({ type: 'error', message: error.message || 'Không thể cập nhật tài khoản chủ sân.' });
    }
  };

  const handleUpdateConciergeRequest = async (id: number, trang_thai: string, ghi_chu?: string) => {
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(ghi_chu !== undefined ? { trang_thai, ghi_chu } : { trang_thai })
      });
      const data = await res.json();
      if (data.success) {
        setToastMessage({
          type: 'success',
          message: data.emailSent
            ? '✅ Đã xác nhận đặt hộ thành công và gửi thông báo qua Gmail cho khách hàng!'
            : '✅ Đã cập nhật trạng thái đặt hộ!'
        });
        loadAllDataFromBackend(false);
      } else {
        setToastMessage({ type: 'error', message: data.message || 'Lỗi cập nhật' });
      }
    } catch (e: any) {
      setToastMessage({ type: 'error', message: e.message });
    }
  };

  const handleCreateBookingFromConciergeRequest = (request: ConciergeRequest) => {
    const requestCourts = courtList.filter((court) => Number(court.ma_co_so) === Number(request.ma_co_so));
    if (requestCourts.length === 0) {
      setToastMessage({ type: 'error', message: `Cơ sở ${request.ten_co_so} chưa có sân để tạo đơn đặt.` });
      return;
    }

    const court = requestCourts[0];
    const startTime = String(request.gio_bat_dau || '17:00').substring(0, 5);
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const duration = Math.max(1, Number(request.thoi_luong_phut) || 90);
    const endTotalMinutes = startHour * 60 + startMinute + duration;
    const endTime = `${String(Math.floor(endTotalMinutes / 60) % 24).padStart(2, '0')}:${String(endTotalMinutes % 60).padStart(2, '0')}`;
    const bookingDate = String(request.ngay_da || new Date().toISOString()).substring(0, 10);
    const price = calculateBookingPitchPrice(court.id, startTime, endTime);
    const matchingUser = userList.find((user) =>
      String(user.so_dien_thoai || '').replace(/\D/g, '') === String(request.sdt_khach || '').replace(/\D/g, '')
    );

    setBookingModal({
      isOpen: true,
      mode: 'ADD',
      data: {
        ma_san: Number(court.id),
        danh_sach_ma_san: [Number(court.id)],
        che_do_gio: 'CHUNG',
        chi_tiet_san: [{
          ma_san: Number(court.id),
          ngay_da: bookingDate,
          gio_bat_dau: startTime,
          gio_ket_thuc: endTime,
          tien_san: price
        }],
        ma_nguoi_dung: matchingUser?.id || userList[0]?.id || 1,
        ten_khach_hang: request.ten_khach_hang || '',
        so_dien_thoai: request.sdt_khach || '',
        yeu_cau_dat_ho_ghi_chu: request.ghi_chu || '',
        ngay_da: bookingDate,
        gio_bat_dau: startTime,
        gio_ket_thuc: endTime,
        tien_san: price,
        tong_tien: price,
        trang_thai: 'CHO_THANH_TOAN',
        phuong_thuc: 'TIEN_MAT',
        trang_thai_gd: 'DANG_CHO',
        thu_ho_web: false,
        ghi_chu: `Tạo từ yêu cầu đặt hộ #${request.id}${request.ghi_chu ? `: ${request.ghi_chu}` : ''}`,
        dich_vu_list: [],
        ma_voucher: '',
        tien_giam_gia: 0,
        yeu_cau_dat_ho_id: Number(request.id),
        ma_co_so_dat_ho: Number(request.ma_co_so)
      }
    });
  };

  const handleSaveAdminFacilityCoordinates = async (event: React.FormEvent) => {
    event.preventDefault();
    const facility = facilityCoordinateModal.facility;
    const latitude = Number(facilityCoordinateModal.vi_do);
    const longitude = Number(facilityCoordinateModal.kinh_do);
    if (!facility?.id || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập tọa độ vĩ độ/kinh độ hợp lệ.' });
      return;
    }

    setFacilityCoordinateModal((current) => ({ ...current, isSaving: true }));
    try {
      const response = await fetch(`${API_BASE}/co-so/${facility.id}/toa-do`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ vi_do: latitude, kinh_do: longitude })
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể cập nhật tọa độ cơ sở.');
      }

      setAdminFacilityLocations((current) => current.map((item) =>
        Number(item.id) === Number(facility.id)
          ? { ...item, vi_do: latitude, kinh_do: longitude }
          : item
      ));
      setFacilityCoordinateModal({ isOpen: false, facility: null, vi_do: '', kinh_do: '', isSaving: false });
      setToastMessage({ type: 'success', message: 'Đã lưu vị trí ghim của cơ sở.' });
    } catch (error: unknown) {
      setFacilityCoordinateModal((current) => ({ ...current, isSaving: false }));
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể cập nhật tọa độ cơ sở.'
      });
    }
  };

  const openAdminFacilityForm = (facility?: AdminFacilityLocation) => {
    setFacilityEditModal({
      isOpen: true,
      isSaving: false,
      facility: {
        id: facility?.id,
        ten_co_so: facility?.ten_co_so || '',
        dia_chi: facility?.dia_chi || '',
        quan_huyen: facility?.quan_huyen || '',
        tinh_thanh: facility?.tinh_thanh || '',
        so_dien_thoai: facility?.so_dien_thoai || '',
        hinh_anh: facility?.hinh_anh || '',
        gio_mo_cua: facility?.gio_mo_cua || '06:00',
        gio_dong_cua: facility?.gio_dong_cua || '23:00',
        tien_ich: facility?.tien_ich || '',
        mo_ta: facility?.mo_ta || '',
        loai_san_chinh: facility?.loai_san_chinh || 'Bóng Đá',
        ma_chu_san: facility?.ma_chu_san == null ? '' : String(facility.ma_chu_san),
        da_lien_ket: Number(facility?.da_lien_ket) === 1,
        trang_thai: facility ? Number(facility.trang_thai) === 1 : true,
        vi_do: facility?.vi_do == null ? '' : String(facility.vi_do),
        kinh_do: facility?.kinh_do == null ? '' : String(facility.kinh_do)
      }
    });
  };

  const updateAdminFacilityField = <K extends keyof AdminFacilityForm>(field: K, value: AdminFacilityForm[K]) => {
    setFacilityEditModal((current) => ({
      ...current,
      facility: current.facility ? { ...current.facility, [field]: value } : null
    }));
  };

  const handleSaveAdminFacility = async (event: React.FormEvent) => {
    event.preventDefault();
    const facility = facilityEditModal.facility;
    if (!facility) return;

    const openHour = facility.gio_mo_cua || '06:00';
    const closeHour = facility.gio_dong_cua || '23:00';
    if ((openHour === '24:00' ? '23:59' : openHour) >= (closeHour === '24:00' ? '24:00' : closeHour)) {
      setToastMessage({ type: 'error', message: 'Giờ mở cửa phải nhỏ hơn giờ đóng cửa trong ngày.' });
      return;
    }

    const latitude = facility.vi_do.trim() === '' ? null : Number(facility.vi_do);
    const longitude = facility.kinh_do.trim() === '' ? null : Number(facility.kinh_do);
    if ((latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) ||
      ((latitude === null) !== (longitude === null))) {
      setToastMessage({ type: 'error', message: 'Vui lòng nhập đủ vĩ độ và kinh độ hợp lệ, hoặc để trống cả hai.' });
      return;
    }

    const ownerId = facility.ma_chu_san === '' ? null : Number(facility.ma_chu_san);
    if (ownerId !== null && (!Number.isInteger(ownerId) || ownerId <= 0)) {
      setToastMessage({ type: 'error', message: 'Chủ sân được chọn không hợp lệ.' });
      return;
    }

    setFacilityEditModal((current) => ({ ...current, isSaving: true }));
    try {
      const isCreate = !facility.id;
      const response = await fetch(
        isCreate ? `${API_BASE}/co-so/admin/co-so` : `${API_BASE}/co-so/admin/co-so/${facility.id}`,
        {
          method: isCreate ? 'POST' : 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            ...facility,
            ten_co_so: facility.ten_co_so.trim(),
            dia_chi: facility.dia_chi.trim(),
            quan_huyen: facility.quan_huyen.trim() || null,
            tinh_thanh: facility.tinh_thanh.trim() || null,
            so_dien_thoai: facility.so_dien_thoai.trim() || null,
            hinh_anh: facility.hinh_anh.trim() || null,
            tien_ich: facility.tien_ich.trim() || null,
            mo_ta: facility.mo_ta.trim() || null,
            loai_san_chinh: facility.loai_san_chinh.trim() || 'Bóng Đá',
            ma_chu_san: ownerId,
            vi_do: latitude,
            kinh_do: longitude
          })
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể lưu thông tin cơ sở.');
      }

      const savedId = Number(result.data?.id ?? facility.id);
      if (!Number.isInteger(savedId) || savedId <= 0) {
        throw new Error('Đã lưu cơ sở nhưng không nhận được mã cơ sở hợp lệ.');
      }

      const selectedOwner = adminChuSanList.find((owner) => Number(owner.ma_chu_san) === ownerId);
      const savedFacility: AdminFacilityLocation = {
        ...facility,
        id: savedId,
        vi_do: latitude,
        kinh_do: longitude,
        ma_chu_san: ownerId,
        ten_chu_san: selectedOwner?.ten_chu_san || 'Chưa liên kết'
      };
      setAdminFacilityLocations((current) => isCreate
        ? [savedFacility, ...current]
        : current.map((item) => Number(item.id) === savedId ? { ...item, ...savedFacility } : item));
      setFacilityEditModal({ isOpen: false, facility: null, isSaving: false });
      setToastMessage({
        type: 'success',
        message: isCreate ? 'Đã thêm cơ sở mới.' : 'Đã cập nhật thông tin cơ sở.'
      });
      loadAllDataFromBackend(false);
    } catch (error: unknown) {
      setFacilityEditModal((current) => ({ ...current, isSaving: false }));
      setToastMessage({
        type: 'error',
        message: error instanceof Error ? error.message : 'Không thể lưu thông tin cơ sở.'
      });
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


  const handleToggleFixedBooking = async (coSoId: number, enabled: boolean) => {
    if (!coSoId || isTogglingFixedBooking) return;
    setIsTogglingFixedBooking(true);
    try {
      const res = await fetch(`${API_BASE}/co-so/${coSoId}/lich-co-dinh`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ cho_phep_dat_lich_co_dinh: enabled ? 1 : 0 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        throw new Error(json?.message || 'Không thể cập nhật trạng thái đặt lịch cố định');
      }
      const nextVal = enabled ? 1 : 0;
      setOwnerCoSoList((prev) =>
        prev.map((c) => (Number(c.id) === Number(coSoId) ? { ...c, cho_phep_dat_lich_co_dinh: nextVal } : c))
      );
      setCoSoEditForm((prev: any) =>
        prev && Number(prev.id) === Number(coSoId) ? { ...prev, cho_phep_dat_lich_co_dinh: nextVal } : prev
      );
      setAdminFacilityLocations((prev) =>
        prev.map((c) => (Number(c.id) === Number(coSoId) ? { ...c, cho_phep_dat_lich_co_dinh: nextVal } : c))
      );
      setToastMessage({
        type: 'success',
        message: json?.message || (enabled ? 'Đã bật đặt sân lịch cố định!' : 'Đã tắt đặt sân lịch cố định!'),
      });
    } catch (err: any) {
      setToastMessage({
        type: 'error',
        message: err?.message || 'Lỗi khi cập nhật chức năng đặt lịch cố định',
      });
    } finally {
      setIsTogglingFixedBooking(false);
    }
  };


  return {
    timeToMinutes,
    getCourtOperatingHours,
    getBookingModalSlotStatus,
    calculateBookingPitchPrice,
    calculateVoucherDiscount,
    updateBookingModalTotals,
    findValidEndForStart,
    recalculateBookingWithCourts,
    handleUpdateCourtTime,
    handleCopyFirstCourtTimeToAll,
    handleAddOrToggleCourt,
    handleRemoveCourt,
    handleSaveDonDatThanhToan,
    handleDeleteDonDatThanhToan,
    handleSaveRefund,
    handleConfirmRefundPaid,
    handleOpenConfirmPaidModal,
    handleExecuteConfirmPaid,
    handleOpenRevertModal,
    handleExecuteRevertRefund,
    handleDeleteRefund,
    handleSaveExchangeOrder,
    handleDeleteExchangeOrder,
    handleSaveKhungGio,
    handleDeleteKhungGio,
    handleResetKhungGio,
    handleConfirmAddService,
    handleDeleteServiceDetail,
    handleConfirmCheckout,
    handleOpenAddFixedScheduleModal,
    handleToggleWeekdayInModal,
    handleCheckFixedSchedule,
    handleSaveFixedSchedule,
    handleToggleStatusFixedSchedule,
    handleCancelFixedSchedule,
    handleViewScheduleSessions,
    handleOpenEditFixedSchedule,
    handleSaveEditFixedSchedule,
    handleDeleteFixedSchedulePermanent,
    handleApproveClaimOwner,
    handleApproveNewFacility,
    submitOwnerApproval,
    saveOwnerClaim,
    deleteOwnerClaim,
    deleteOwnerAccount,
    deactivateFacility,
    permanentlyDeleteFacility,
    clearPartnerActionsCloseTimer,
    openPartnerActionsMenu,
    closePartnerActionsMenuSoon,
    closePartnerActionsMenu,
    saveOwnerAccount,
    handleUpdateConciergeRequest,
    handleCreateBookingFromConciergeRequest,
    handleSaveAdminFacilityCoordinates,
    openAdminFacilityForm,
    updateAdminFacilityField,
    handleSaveAdminFacility,
    handleSaveCoSoInfo,
    handleToggleCourtLock,
    handleSavePaymentConfig,
    handleCreatePayoutRequest,
    handleAdminProcessPayout,
    handleAdminUpdateFeePercent,
    handleToggleFixedBooking
  };
}
