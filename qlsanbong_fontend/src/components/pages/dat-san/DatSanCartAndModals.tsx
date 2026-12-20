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

import { API_BASE_URL, addMinutesToTime, timeToMinutes } from '../../../hooks/pages/useDatSanPage';
import type { DatSanPageCtx } from '../../../hooks/pages/useDatSanPage';

export default function DatSanCartAndModals({ ctx }: { ctx: DatSanPageCtx }) {
  const {
    router,
    detailRef,
    socketRef,
    currentUser,
    selectedCoSo,
    childCourts,
    isFacilityDetailModalOpen,
    setIsFacilityDetailModalOpen,
    reviewDonIdFromQuery,
    setReviewDonIdFromQuery,
    dichVuList,
    selectedDate,
    setMyLockedSlotIds,
    cart,
    setCart,
    isCheckoutOpen,
    setIsCheckoutOpen,
    formatDateDMY,
    setBookingMode,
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
    isCheckingVoucher,
    payOSData,
    setPayOSData,
    isCreatingPayOS,
    isCheckingPayOS,
    holdSecondsLeft,
    availableVouchers,
    voucherLoadError,
    isLoadingVouchers,
    showToast,
    fetchLichSan,
    facilityCloseMin,
    redirectToLoginForBooking,
    handleChangeDuration,
    tongThanhToan,
    soTienThanhToan,
    cancelPendingPayOSOrder,
    handleApplyVoucher,
    handleCreatePayOS,
    handleManualCheckPayOS,
    isDarkMode
  } = ctx;

  return (
    <>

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
    </>
  );
}
