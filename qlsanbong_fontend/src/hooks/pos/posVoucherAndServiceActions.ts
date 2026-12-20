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

export function createPosVoucherAndServiceActions(deps: PosState) {
  const {
    selectedCoSoId,
    currentUser,
    selectedPitches,
    setSelectedServices,
    setAppliedVoucher,
    customVoucherInput,
    setCustomVoucherInput,
    setIsCheckingVoucher,
    loadedBookingState,
    showToast,
    formattedDateISO,
    totalPitchPrice,
    totalServicePrice,
    isOrderFullyPaid,
    checkVoucherAllowedForCoSo
  } = deps;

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
          ma_co_so: selectedCoSoId !== 'ALL' ? selectedCoSoId : undefined,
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
          ma_co_so: selectedCoSoId !== 'ALL' ? selectedCoSoId : undefined,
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

  return {
    handleAddServiceToCart,
    handleUpdateServiceQuantity,
    handleRemoveService,
    handleApplyVoucherFromList,
    handleApplyCustomCode,
    handleApplyQuickDiscount,
    handleRemoveVoucher
  };
}
