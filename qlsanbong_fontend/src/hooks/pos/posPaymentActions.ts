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

export function createPosPaymentActions(deps: PosState) {
  const {
    setActiveTab,
    sanBongList,
    dichVuList,
    rawBookings,
    setRawBookings,
    historyBookings,
    setHistoryBookings,
    currentUser,
    selectedPitches,
    setSelectedPitches,
    selectedServices,
    setSelectedServices,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    appliedVoucher,
    loadedBookingState,
    setLoadedBookingState,
    paymentMethod,
    setIsCashCalculatorModalOpen,
    cashAmountDue,
    setCashAmountDue,
    cashReceivedInput,
    setCashReceivedInput,
    pendingCashPaymentInvoice,
    setPendingCashPaymentInvoice,
    setIsQRPaymentModalOpen,
    setQrAmountDue,
    setQrTransferContent,
    setQrImageData,
    setQrBankInfo,
    pendingQRPaymentInvoice,
    setPendingQRPaymentInvoice,
    pendingQRPaymentAction,
    setPendingQRPaymentAction,
    setQrOrderDetails,
    setCopiedField,
    editingInvoiceId,
    setEditingInvoiceId,
    setSelectedInvoiceDetail,
    showToast,
    socketRef,
    formattedDateISO,
    fetchHistory,
    fetchLichSan,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    grandTotal,
    isOrderFullyPaid,
    amountDueToPay,
    hasAddedExtraServices,
    getPOSAuthHeaders,
    getPOSRequestErrorMessage,
    resolvePOSFacilityId,
    loadPOSBankInfo,
    generatePOSQRCode,
    addSyncOrder,
    updateSyncOrderStatus
  } = deps;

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

  return {
    handleSaveOrder,
    handleNumpadPress,
    handleConfirmCashPayment,
    handleCopyText,
    handleDownloadQRCode,
    handleConfirmQRPayment,
    handlePayOrder,
    handleAddMoreService,
    handleSelectBookingForPayment
  };
}
