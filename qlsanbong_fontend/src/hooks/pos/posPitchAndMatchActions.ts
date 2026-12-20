import React from 'react';
import { VietQR } from 'vietqr';
import type { PosState } from './usePosState';
import { AuthUser } from '../../pages/Login/login';
import {
  LoaiSan,
  SanBong,
  TrangThaiSlot,
  SlotLichSan,
  KhungGioItem,
  TIME_OPTIONS_24H,
  SelectedSlotItem,
  SelectedPitchOrder,
  SelectedServiceItem,
  ServiceItemOrder,
  DonDatSanPOS,
  POSNotification,
  DEFAULT_TIME_SLOTS,
  DichVuCSDL,
  API_BASE_URL,
  SOCKET_URL,
  isTimeOverlapping,
  formatDateToISO,
  parseBookingDateISO,
  formatDateDMY,
  isWaitingBookingExpired,
  isBookingExpired,
  playNotificationChime,
} from '../../utils/posHelpers';

export function createPosPitchAndMatchActions(deps: PosState) {
  const {
    setActiveTab,
    sanBongList,
    dichVuList,
    lockedSlots,
    rawBookings,
    setRawBookings,
    historyBookings,
    setHistoryBookings,
    setSelectedSlotDetail,
    currentUser,
    selectedSlots,
    selectedPitches,
    setSelectedPitches,
    selectedServices,
    setSelectedServices,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    loadedBookingState,
    setLoadedBookingState,
    paymentMethod,
    setIsQRPaymentModalOpen,
    setQrAmountDue,
    setQrTransferContent,
    setQrImageData,
    setQrBankInfo,
    setPendingQRPaymentInvoice,
    setPendingQRPaymentAction,
    setQrOrderDetails,
    editingInvoiceId,
    setEditingInvoiceId,
    setSelectedInvoiceDetail,
    setIsExtendingModalOpen,
    extendingBooking,
    setExtendingBooking,
    extendMinutes,
    setExtendMinutes,
    extendCheckResult,
    setExtendCheckResult,
    selectedAlternativePitch,
    setSelectedAlternativePitch,
    extendPayNow,
    setExtendPayNow,
    extendPaymentMethod,
    setExtendPaymentMethod,
    setIsFinishMatchModalOpen,
    matchToFinish,
    setMatchToFinish,
    setIsFinishingMatch,
    setIsConfirmVaoSanModalOpen,
    bookingToVaoSan,
    setBookingToVaoSan,
    setIsProcessingVaoSan,
    setIsOrderSidebarCollapsed,
    showToast,
    socketRef,
    formattedDateISO,
    fetchHistory,
    isBookingPaid,
    fetchLichSan,
    availableTimeSlots,
    calculateMinutesDiff,
    addMinutesToTimeStr,
    getNextBookingStartTime,
    checkPitchTimeConflict,
    getAvailablePitchesAtTime,
    syncPitchesAndSlots,
    handleClearOrder,
    totalPitchPrice,
    grandTotal,
    isOrderFullyPaid,
    hasAddedExtraServices,
    getPOSAuthHeaders,
    getPOSRequestErrorMessage,
    resolvePOSFacilityId,
    loadPOSBankInfo,
    generatePOSQRCode,
    checkPitchExtension
  } = deps;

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


  return {
    handleToggleSlotFromMatrix,
    handleUpdatePitchTime,
    handleQuickExtendPitch,
    handleRemovePitch,
    handleRemoveSlot,
    handleCheckInPitch,
    handleVaoSan,
    handleOpenVaoSanModal,
    handleConfirmVaoSan,
    handleOpenPaymentModal,
    handleDirectCheckIn,
    handleOpenExtendModal,
    handleChangeExtendMinutes,
    handleConfirmExtendSamePitch,
    handleConfirmSwitchPitch,
    handleOpenFinishMatchModal,
    handleConfirmFinishMatch,
    handleSelectBookingToOrder
  };
}
