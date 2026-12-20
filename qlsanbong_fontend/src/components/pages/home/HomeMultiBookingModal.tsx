"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useRealtimeCms } from '@/hooks/useRealtimeAndLazy';
import {
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Search,
  User,
  LogOut,
  History,
  Coffee,
  Shirt,
  Award,
  Zap,
  ChevronRight,
  Info,
  X,
  DollarSign,
  Activity,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Globe,
  ArrowLeft,
  ArrowRight,
  QrCode,
  RefreshCw,
  Flame,
  Check,
  Lock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Building2,
  Sparkles,
  LandPlot,
  Play,
  Pause,
  ImageIcon,
  Menu,
  Smartphone,
  Table,
  Sunrise,
  Sunset,
  LayoutGrid,
  ShoppingCart,
  Trash2,
  Plus,
  Layers,
  Ticket,
  Tag,
  Percent,
  Gift,
  FileText
} from 'lucide-react';
import Login, { AuthUser } from '../../../pages/Login/login';
import Profile from '../../../pages/profile';
import FacilityDetailModal from '../../FacilityDetailModal';
import SoccerLoader from '../../SoccerLoader';
import DateNavigationBar from '../../DateNavigationBar';
import Footer from '../../Footer';
import { useBookingSync } from '../../../hooks/useBookingSync';
import { contentService, BannerItem } from '@/services/contentService';

/**
 * Interface Dữ liệu trả về từ Cổng thanh toán PayOS (MB Bank VietQR)
 */
import { Voucher, API_BASE_URL, formatDateDMY } from '../../../hooks/pages/useHomePage';
import type { HomePageCtx } from '../../../hooks/pages/useHomePage';

export default function HomeMultiBookingModal({ ctx }: { ctx: HomePageCtx }) {
  const {
    router,
    dichVuList,
    currentUser,
    cartCourts,
    isMultiBookingModalOpen,
    setIsMultiBookingModalOpen,
    multiBookingStep,
    setMultiBookingStep,
    holdSecondsLeft,
    bookingForm,
    setBookingForm,
    setIsVoucherModalOpen,
    voucherInput,
    setVoucherInput,
    appliedVoucher,
    voucherError,
    setVoucherError,
    isValidatingVoucher,
    payOSData,
    setPayOSData,
    isCreatingPayOS,
    isPaymentSuccess,
    successCountdown,
    isCheckingPayOS,
    copiedField,
    setQrModalAlert,
    formatCountdown,
    handleApplyVoucherInput,
    handleRemoveVoucher,
    handleCopyText,
    handleDownloadQRCode,
    handleCloseSuccessModal,
    checkPayOSStatus,
    handleClearCart,
    handleChangeCartCourtDuration,
    handleRemoveCartCourt,
    tongTienSanCart,
    tongTienDichVuCart,
    tongTienDonCartGoc,
    tienGiamVoucherCart,
    tongTienDonCart,
    tienCocCart,
    handleCreateMultiPayOSPayment,
    handleConfirmPayment,
    isDarkMode
  } = ctx;

  return (
    <>
      {/* =====================================================================
          MODAL XÁC NHẬN ĐẶT NHIỀU SÂN CÙNG LÚC (MULTI-BOOKING MODAL)
          ===================================================================== */}
      {isMultiBookingModalOpen && cartCourts.length > 0 && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-5 md:p-6 bg-slate-950/80 backdrop-blur-md overflow-hidden">
          <div className={`relative w-full ${multiBookingStep === 'QR' ? 'max-w-lg md:max-w-4xl lg:max-w-5xl' : 'max-w-4xl lg:max-w-5xl'} max-h-[90dvh] sm:max-h-[82vh] flex flex-col border rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200 ${
            isDarkMode ? 'bg-slate-900 border-amber-600/50' : 'bg-white border-amber-400'
          }`}>
            {/* Header Modal: Bước 1 (Giỏ Hàng), Bước 2 (Dịch vụ) hoặc Bước 3 (Thanh Toán VietQR) */}
            {multiBookingStep === 'CART' ? (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-b flex items-center justify-between shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-amber-50/70 border-slate-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shadow-md">
                    <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  <div>
                    <h2 className={`text-sm sm:text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      Giỏ Hàng
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono font-black text-xs shadow-xs ${
                    isDarkMode
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                      : 'bg-amber-100 border-amber-300 text-amber-800'
                  }`}>
                    <Clock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                    <span>Giữ sân: {formatCountdown(holdSecondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiBookingModalOpen(false);
                      setMultiBookingStep('CART');
                    }}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      isDarkMode
                        ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100 shadow-xs'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : multiBookingStep === 'SERVICES' ? (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-b flex items-center justify-between shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-amber-50/70 border-slate-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('CART')}
                    className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer border border-slate-700"
                    title="Quay lại danh sách sân"
                  >
                    <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <div>
                    <h2 className={`text-sm sm:text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      Dịch vụ
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono font-black text-xs shadow-xs ${
                    isDarkMode
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                      : 'bg-amber-100 border-amber-300 text-amber-800'
                  }`}>
                    <Clock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                    <span>Giữ sân: {formatCountdown(holdSecondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiBookingModalOpen(false);
                      setMultiBookingStep('CART');
                    }}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      isDarkMode
                        ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100 shadow-xs'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : multiBookingStep === 'CONFIRM' ? (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-b flex items-center justify-between shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-emerald-50/70 border-slate-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('SERVICES')}
                    className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer border border-slate-700"
                    title="Quay lại dịch vụ đi kèm"
                  >
                    <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <div>
                    <h2 className={`text-sm sm:text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      Xác Nhận
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-mono font-black text-xs shadow-xs ${
                    isDarkMode
                      ? 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                      : 'bg-amber-100 border-amber-300 text-amber-800'
                  }`}>
                    <Clock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`} />
                    <span>Giữ sân: {formatCountdown(holdSecondsLeft)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiBookingModalOpen(false);
                      setMultiBookingStep('CART');
                    }}
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      isDarkMode
                        ? 'border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800'
                        : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100 shadow-xs'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-b flex items-center justify-between shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-emerald-50/70 border-slate-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  {!isPaymentSuccess && (
                    <button
                      type="button"
                      onClick={() => {
                        if (payOSData?.ma_don_dat || payOSData?.orderCode) {
                          fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              ma_don_dat: payOSData.ma_don_dat,
                              orderCode: payOSData.orderCode,
                            }),
                          }).catch((e) => console.warn('Lỗi hủy đơn tạm:', e));
                        }
                        setPayOSData(null);
                        setQrModalAlert(null);
                        setMultiBookingStep('CONFIRM');
                      }}
                      className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-all cursor-pointer border border-slate-700"
                      title="Quay lại xác nhận đơn đặt"
                    >
                      <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  )}
                  <div>
                    <h2 className={`text-sm sm:text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      Thanh Toán
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!isPaymentSuccess && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono font-black text-xs shadow-sm">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      <span>Giữ sân: {formatCountdown(holdSecondsLeft)}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isPaymentSuccess && (payOSData?.ma_don_dat || payOSData?.orderCode)) {
                        fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            ma_don_dat: payOSData.ma_don_dat,
                            orderCode: payOSData.orderCode,
                          }),
                        }).catch((e) => console.warn('Lỗi hủy đơn tạm:', e));
                      }
                      if (isPaymentSuccess) {
                        handleCloseSuccessModal();
                      } else {
                        setPayOSData(null);
                        setQrModalAlert(null);
                        setIsMultiBookingModalOpen(false);
                      }
                    }}
                    className="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Thân Modal */}
            <div className="p-3.5 sm:p-5 overflow-y-auto space-y-3.5 sm:space-y-4 flex-1">
              {multiBookingStep === 'CART' && (
                <>
                  {/* 1. Danh sách các sân (VIP Match Ticket Design) */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className={`text-xs font-black uppercase tracking-wider ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'
                      }`}>
                        1. Danh sách sân ({cartCourts.length})
                      </h3>
                      <button
                        type="button"
                        onClick={handleClearCart}
                        className={`text-xs font-bold hover:underline flex items-center gap-1 cursor-pointer ${
                          isDarkMode ? 'text-rose-400' : 'text-rose-600'
                        }`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa toàn bộ giỏ</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {cartCourts.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`relative p-3 sm:p-3.5 rounded-2xl border flex flex-col gap-2.5 transition-all ${
                            isDarkMode
                              ? 'bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-950/90 border-slate-800 hover:border-emerald-500/40'
                              : 'bg-white border-slate-200/90 hover:border-emerald-500/40 shadow-sm'
                          }`}
                        >
                          {/* Dòng 1: Thông tin vé sân & Giờ đá & Nút xóa */}
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <div className="flex flex-col items-center justify-center w-7 h-7 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 font-black text-xs shadow-md shrink-0">
                                <span>{idx + 1}</span>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className={`text-sm sm:text-base font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {item.san.ten_san}
                                  </h4>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                                    isDarkMode
                                      ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
                                      : 'bg-cyan-50 text-cyan-800 border-cyan-300'
                                  }`}>
                                    {item.san.ten_loai || 'Sân tiêu chuẩn'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 sm:gap-3 flex-wrap mt-0.5 text-xs">
                                  <span className={`flex items-center gap-1 font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                    <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                                    {formatDateDMY(item.ngay_da)}
                                  </span>
                                  <span className="text-slate-400">•</span>
                                  <span className="flex items-center gap-1 font-mono font-bold text-amber-500 dark:text-amber-400">
                                    <Clock className="w-3.5 h-3.5" />
                                    {item.slot.start} - {item.gioKetThuc}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveCartCourt(item.id)}
                              className={`w-7 h-7 rounded-xl border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                isDarkMode
                                  ? 'border-slate-800 hover:border-rose-500/50 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400'
                                  : 'border-slate-200 hover:border-rose-300 hover:bg-rose-50 text-slate-500 hover:text-rose-600 shadow-xs'
                              }`}
                              title="Xóa sân này khỏi giỏ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Dòng 2: Thời lượng & Giá vé sân */}
                          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t ${
                            isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                          }`}>
                            <div className="flex items-center gap-2">
                              <span className={`text-[11px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                Thời lượng:
                              </span>
                              <div className={`grid grid-cols-3 sm:inline-flex rounded-xl p-0.5 border ${
                                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-300'
                              }`}>
                                {[60, 90, 120].map((dur) => {
                                  const maxAvailableMin = (item.holdSlotKeys?.length || 1) * 60;
                                  const isAvailable = dur <= maxAvailableMin;
                                  const label = dur === 60 ? '1h (60p)' : dur === 90 ? '1h30 (90p)' : '2h (120p)';
                                  return (
                                    <button
                                      key={dur}
                                      type="button"
                                      disabled={!isAvailable}
                                      onClick={() => isAvailable && handleChangeCartCourtDuration(item.id, dur)}
                                      title={!isAvailable ? `Không thể chọn ${dur === 90 ? '1 tiếng 30p' : dur + 'p'} vì các khung giờ tiếp theo đã có người đặt hoặc đang giữ chỗ` : undefined}
                                      className={`px-2 sm:px-2.5 py-0.5 text-[11px] font-bold rounded-lg transition-all text-center whitespace-nowrap ${
                                        !isAvailable
                                          ? isDarkMode ? 'text-slate-600 opacity-30 cursor-not-allowed' : 'text-slate-400 opacity-40 cursor-not-allowed'
                                          : item.durationMin === dur
                                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black shadow-sm cursor-pointer'
                                          : isDarkMode
                                            ? 'text-slate-400 hover:text-white cursor-pointer'
                                            : 'text-slate-600 hover:text-slate-900 cursor-pointer'
                                      }`}
                                    >
                                      {label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2 text-right">
                              <span className={`text-xs font-semibold sm:hidden ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Tiền sân:</span>
                              <p className="text-sm sm:text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                                {item.giaTien.toLocaleString('vi-VN')} đ
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {multiBookingStep === 'SERVICES' && (
                /* Thân Modal: BƯỚC 2 - DỊCH VỤ */
                <div className="space-y-3">
                  {/* Danh sách dịch vụ dạng list dọc thanh lịch */}
                  <div className="space-y-2.5">
                    {dichVuList.map((dv) => {
                      const qty = bookingForm.dich_vu_chon[dv.id] || 0;
                      return (
                        <div
                          key={dv.id}
                          className={`p-3 sm:p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                            qty > 0
                              ? isDarkMode
                                ? 'border-emerald-500/70 bg-emerald-950/25 ring-1 ring-emerald-500/30 shadow-md shadow-emerald-950/30'
                                : 'border-emerald-500 bg-emerald-50/80 ring-1 ring-emerald-400 shadow-sm'
                              : isDarkMode
                                ? 'border-slate-800 bg-slate-950/50 hover:border-slate-700'
                                : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden flex items-center justify-center font-bold shrink-0 border ${
                              isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'
                            }`}>
                              {dv.hinh_anh ? (
                                <img
                                  src={dv.hinh_anh}
                                  alt={dv.ten_dich_vu}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).onerror = null;
                                    (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                                  }}
                                />
                              ) : dv.ten_dich_vu.toLowerCase().includes('áo') || dv.ten_dich_vu.toLowerCase().includes('quần') ? (
                                <Shirt className="w-5 h-5 text-emerald-500" />
                              ) : (
                                <Coffee className="w-5 h-5 text-emerald-500" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className={`text-xs sm:text-sm font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {dv.ten_dich_vu}
                              </p>
                              <p className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                                {dv.don_gia.toLocaleString('vi-VN')} đ
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (qty > 0) {
                                  setBookingForm((prev) => ({
                                    ...prev,
                                    dich_vu_chon: {
                                      ...prev.dich_vu_chon,
                                      [dv.id]: qty - 1,
                                    },
                                  }));
                                }
                              }}
                              disabled={qty === 0}
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center font-black text-sm transition-all ${
                                qty === 0
                                  ? isDarkMode ? 'bg-slate-900 text-slate-600 cursor-not-allowed opacity-40' : 'bg-slate-100 text-slate-400 cursor-not-allowed opacity-40'
                                  : isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer active:scale-90' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer active:scale-90'
                              }`}
                            >
                              -
                            </button>
                            <span className={`w-5 text-center font-mono text-xs sm:text-sm font-black ${
                              qty > 0 ? (isDarkMode ? 'text-emerald-400 font-extrabold' : 'text-emerald-700 font-extrabold') : (isDarkMode ? 'text-slate-500' : 'text-slate-400')
                            }`}>
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setBookingForm((prev) => ({
                                  ...prev,
                                  dich_vu_chon: {
                                    ...prev.dich_vu_chon,
                                    [dv.id]: qty + 1,
                                  },
                                }));
                              }}
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center font-black text-sm cursor-pointer active:scale-90 transition-all ${
                                isDarkMode ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black' : 'bg-emerald-600 hover:bg-emerald-500 text-white font-black'
                              }`}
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

              {multiBookingStep === 'CONFIRM' && (
                /* Thân Modal: BƯỚC 3 - XÁC NHẬN ĐƠN ĐẶT SÂN & VOUCHER ƯU ĐÃI */
                <div className="space-y-4">
                  {/* 1. TẤT CẢ CÁC ĐƠN SÂN ĐÃ CHỌN */}
                  <div className={`p-3.5 sm:p-4 rounded-2xl border ${
                    isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2.5">
                      <h3 className={`text-xs font-black flex items-center gap-1.5 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        <span>🏟️ Danh Sách Sân ({cartCourts.length})</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setMultiBookingStep('CART')}
                        className="text-xs font-bold text-emerald-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Sửa sân</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      {cartCourts.map((item, idx) => (
                        <div
                          key={idx}
                          className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2.5 text-xs ${
                            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-black text-[11px] shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <h4 className={`font-black text-xs sm:text-sm truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {item.san.ten_san}
                              </h4>
                              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                                {formatDateDMY(item.ngay_da)} • {item.slot.start} - {item.gioKetThuc}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs sm:text-sm shrink-0">
                            {item.giaTien.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. DỊCH VỤ ĐI KÈM ĐÃ CHỌN */}
                  <div className={`p-4 rounded-2xl border ${
                    isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}>
                        <span>🥤 Dịch vụ đi kèm</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setMultiBookingStep('SERVICES')}
                        className="text-xs font-bold text-emerald-500 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Sửa dịch vụ</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>

                    {Object.entries(bookingForm.dich_vu_chon).some(([_, qty]) => qty > 0) ? (
                      <div className="space-y-1.5">
                        {Object.entries(bookingForm.dich_vu_chon)
                          .filter(([_, qty]) => qty > 0)
                          .map(([dvId, qty]) => {
                            const dv = dichVuList.find((d) => d.id === Number(dvId));
                            if (!dv) return null;
                            return (
                              <div
                                key={dvId}
                                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                                  isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {dv.hinh_anh ? (
                                    <img
                                      src={dv.hinh_anh}
                                      alt={dv.ten_dich_vu}
                                      className="w-5 h-5 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                      onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).onerror = null;
                                        (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=100&q=80';
                                      }}
                                    />
                                  ) : (
                                    <span className="text-emerald-500">🥤</span>
                                  )}
                                  <span className={`truncate ${isDarkMode ? 'text-slate-200' : 'text-slate-800 font-bold'}`}>{dv.ten_dich_vu}</span>
                                  <span className="text-slate-400 shrink-0">x{qty}</span>
                                </div>
                                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                  {(dv.don_gia * qty).toLocaleString('vi-VN')} đ
                                </span>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 italic">
                        Không chọn dịch vụ đi kèm.
                      </p>
                    )}
                  </div>

                  {/* 3. LỰA CHỌN HÌNH THỨC THANH TOÁN (ĐẶT CỌC 30% HOẶC 100%) - DẠNG GỌN */}
                  <div className="space-y-1.5">
                    <h3 className={`text-[11px] font-black uppercase tracking-wider ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'
                    }`}>
                      Hình thức thanh toán
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Thẻ 1: Đặt cọc 30% */}
                      <div
                        onClick={() => setBookingForm((p) => ({ ...p, loai_thanh_toan: 'DAT_COC' }))}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                          bookingForm.loai_thanh_toan === 'DAT_COC'
                            ? isDarkMode
                              ? 'border-emerald-500 bg-emerald-950/30 ring-1 ring-emerald-400 shadow-sm'
                              : 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500 shadow-xs'
                            : isDarkMode
                              ? 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                              : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              bookingForm.loai_thanh_toan === 'DAT_COC'
                                ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                : 'border-slate-400'
                            }`}>
                              {bookingForm.loai_thanh_toan === 'DAT_COC' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </div>
                            <span className={`text-xs font-black truncate ${
                              bookingForm.loai_thanh_toan === 'DAT_COC'
                                ? isDarkMode ? 'text-emerald-400' : 'text-emerald-800'
                                : isDarkMode ? 'text-slate-200' : 'text-slate-800'
                            }`}>
                              Đặt cọc 30%
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/25 shrink-0">
                            Cọc trước
                          </span>
                        </div>

                        <div className="mt-1 flex items-baseline justify-between pl-5.5">
                          <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Số tiền cọc:
                          </span>
                          <span className="text-xs sm:text-sm font-mono font-black text-emerald-600 dark:text-emerald-400">
                            {tienCocCart.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      </div>

                      {/* Thẻ 2: Thanh toán 100% */}
                      <div
                        onClick={() => setBookingForm((p) => ({ ...p, loai_thanh_toan: 'TRA_HET' }))}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                          bookingForm.loai_thanh_toan === 'TRA_HET'
                            ? isDarkMode
                              ? 'border-emerald-500 bg-emerald-950/30 ring-1 ring-emerald-400 shadow-sm'
                              : 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-500 shadow-xs'
                            : isDarkMode
                              ? 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                              : 'border-slate-200 bg-white hover:border-slate-300 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              bookingForm.loai_thanh_toan === 'TRA_HET'
                                ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                : 'border-slate-400'
                            }`}>
                              {bookingForm.loai_thanh_toan === 'TRA_HET' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </div>
                            <span className={`text-xs font-black truncate ${
                              bookingForm.loai_thanh_toan === 'TRA_HET'
                                ? isDarkMode ? 'text-emerald-400' : 'text-emerald-800'
                                : isDarkMode ? 'text-slate-200' : 'text-slate-800'
                            }`}>
                              Thanh toán 100%
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
                            Trọn gói
                          </span>
                        </div>

                        <div className="mt-1 flex items-baseline justify-between pl-5.5">
                          <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            Tổng tiền:
                          </span>
                          <span className="text-xs sm:text-sm font-mono font-black text-emerald-600 dark:text-emerald-400">
                            {tongTienDonCart.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 4. MÃ ƯU ĐÃI & VOUCHER (DẠNG GỌN TINH TẾ) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className={`text-[11px] font-black uppercase tracking-wider ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'
                      }`}>
                        Mã ưu đãi & Voucher
                      </h3>
                      {/* Nút Xem tất cả mã ưu đãi (Kho Voucher) */}
                      <button
                        type="button"
                        onClick={() => setIsVoucherModalOpen(true)}
                        className="px-2.5 py-0.5 rounded-lg text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all flex items-center gap-1 cursor-pointer border border-emerald-500/30 shadow-xs"
                      >
                        <span>🎫 Chọn Voucher</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>

                    <div className={`p-2.5 rounded-xl border transition-all ${
                      isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-gradient-to-r from-emerald-50/70 to-teal-50/50 border-emerald-200 shadow-xs'
                    }`}>
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Tag className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                          <input
                            type="text"
                            value={voucherInput}
                            onChange={(e) => {
                              setVoucherInput(e.target.value.toUpperCase());
                              if (voucherError) setVoucherError(null);
                            }}
                            placeholder="Nhập mã ưu đãi..."
                            className={`w-full pl-7 pr-2.5 py-1.5 text-xs font-mono font-bold uppercase rounded-lg border focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all ${
                              isDarkMode 
                                ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500' 
                                : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>
                        {appliedVoucher ? (
                          <button
                            type="button"
                            onClick={handleRemoveVoucher}
                            className="px-2.5 py-1.5 text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 rounded-lg transition-all cursor-pointer border border-rose-500/30 flex items-center gap-1 shrink-0"
                          >
                            <X className="w-3 h-3" />
                            <span>Gỡ</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleApplyVoucherInput}
                            disabled={!voucherInput.trim() || isValidatingVoucher}
                            className="px-3 py-1.5 text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-sm flex items-center gap-1 shrink-0"
                          >
                            {isValidatingVoucher ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Áp dụng</span>}
                          </button>
                        )}
                      </div>

                      {/* Hiển thị thẻ voucher đang áp dụng */}
                      {appliedVoucher && (
                        <div className={`mt-2.5 p-2.5 rounded-2xl border flex items-center justify-between text-xs transition-all shadow-sm animate-in fade-in-50 ${
                          isDarkMode
                            ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/10 border-amber-500/40 shadow-amber-500/5'
                            : 'bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50/80 border-amber-300 shadow-amber-500/10'
                        }`}>
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-black shadow-xs shrink-0">
                              <Sparkles className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-black text-amber-700 dark:text-amber-300 flex items-center gap-1.5 font-mono">
                                <span className="tracking-wider">{appliedVoucher.ma_code}</span>
                                <span className="text-[10px] font-sans font-black px-2 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-md shadow-2xs">
                                  {appliedVoucher.loai_giam === 'PHAN_TRAM' ? `-${appliedVoucher.gia_tri_giam}%` : `-${appliedVoucher.gia_tri_giam.toLocaleString('vi-VN')}đ`}
                                </span>
                              </div>
                              <p className={`text-[11px] mt-0.5 line-clamp-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700 font-semibold'}`}>
                                {appliedVoucher.tieu_de}
                              </p>
                            </div>
                          </div>
                          <span className="font-black font-mono text-orange-600 dark:text-orange-400 text-sm sm:text-base shrink-0">
                            -{tienGiamVoucherCart.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}

                      {/* Hiển thị lỗi hoặc gợi ý nếu chưa đạt */}
                      {voucherError && (
                        <div className="mt-2 p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-semibold animate-in fade-in-50">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{voucherError}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 5. CHI TIẾT THANH TOÁN (HÓA ĐƠN GỌN GÀNG) */}
                  <div className={`p-3 rounded-xl border space-y-1.5 text-xs ${
                    isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/80 border-slate-300'
                  }`}>
                    <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                      <span>Tiền sân ({cartCourts.length} sân):</span>
                      <span className={`font-mono font-black ${isDarkMode ? 'text-slate-200' : 'text-slate-950'}`}>{tongTienSanCart.toLocaleString('vi-VN')} đ</span>
                    </div>
                    {tongTienDichVuCart > 0 && (
                      <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Tiền dịch vụ:</span>
                        <span className={`font-mono font-black ${isDarkMode ? 'text-slate-200' : 'text-slate-950'}`}>{tongTienDichVuCart.toLocaleString('vi-VN')} đ</span>
                      </div>
                    )}
                    {tienGiamVoucherCart > 0 && (
                      <div className="flex justify-between items-center text-rose-500 font-black">
                        <span>Giảm giá Voucher:</span>
                        <span className="font-mono text-xs sm:text-sm">-{tienGiamVoucherCart.toLocaleString('vi-VN')} đ</span>
                      </div>
                    )}
                    <div className={`pt-1.5 border-t flex justify-between items-center text-xs sm:text-sm font-black ${
                      isDarkMode ? 'border-slate-800 text-white' : 'border-slate-300 text-slate-950'
                    }`}>
                      <span>Tổng giá trị đơn:</span>
                      <div className="flex items-center gap-1.5">
                        {tienGiamVoucherCart > 0 && (
                          <span className={`line-through text-xs font-mono font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                            {tongTienDonCartGoc.toLocaleString('vi-VN')} đ
                          </span>
                        )}
                        <span className="font-mono text-blue-600 dark:text-emerald-400 text-sm sm:text-base font-black">
                          {tongTienDonCart.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {multiBookingStep === 'QR' && (
                /* Thân Modal: BƯỚC 3 - THANH TOÁN VIETQR PAYOS */
                <div className="space-y-6">
                  {isPaymentSuccess ? (
                    /* MÀN HÌNH CHÚC MỪNG KHI MB BANK XÁC NHẬN GIAO DỊCH THÀNH CÔNG (SPORT247 PASS) */
                    <div className="py-4 text-center space-y-5 animate-in zoom-in-95 duration-300 relative">
                      <button
                        type="button"
                        onClick={handleCloseSuccessModal}
                        className="absolute -top-2 right-0 p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-700 shadow-lg"
                        title="Đóng cửa sổ ngay"
                      >
                        <X className="w-5 h-5" />
                      </button>

                      <div className="relative inline-block">
                        <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500/40 flex items-center justify-center shadow-2xl shadow-emerald-500/40 animate-bounce ring-4 ring-emerald-500/20">
                          <CheckCircle2 className="w-12 h-12 stroke-[2.5]" />
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-black shadow-md">
                          ✓
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                          <Sparkles className="w-3.5 h-3.5" />
                          Giao Dịch MB Bank Hoàn Tất Tự Động
                        </div>
                        <h3 className={`text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          🎉 ĐẶT SÂN THÀNH CÔNG!
                        </h3>
                        <p className="text-sm text-emerald-500 dark:text-emerald-400 font-bold">
                          Hệ thống đã nhận được {(payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)).toLocaleString('vi-VN')} đ từ tài khoản MB Bank.
                        </p>
                      </div>

                      {/* VÉ RA SÂN TRỰC TUYẾN (SPORT247 PASS) */}
                      <div className={`relative p-5 rounded-3xl border text-xs max-w-lg mx-auto space-y-3 text-left shadow-xl ${
                        isDarkMode
                          ? 'bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border-emerald-500/40 text-slate-300 ring-1 ring-emerald-500/30'
                          : 'bg-white border-emerald-500/50 text-slate-700 ring-1 ring-emerald-500/20 shadow-emerald-500/10'
                      }`}>
                        {/* Header Vé */}
                        <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-700/60 dark:border-slate-800">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-500">SPORT247 VIP PASS</span>
                            <h4 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Thẻ Ra Sân Trực Tuyến</h4>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-sm">
                            ĐÃ THANH TOÁN
                          </span>
                        </div>

                        {/* Chi tiết đơn */}
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Mã đơn đặt:</span>
                            <p className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">#{payOSData?.ma_don_dat}</p>
                          </div>
                          <div>
                            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Mã GD PayOS:</span>
                            <p className={`font-mono font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>#{payOSData?.orderCode}</p>
                          </div>
                        </div>

                        <div className={`pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Danh sách sân thi đấu ({cartCourts.length}):</span>
                          <div className="mt-1 space-y-1">
                            {cartCourts.map((c, i) => (
                              <div key={i} className={`p-2 rounded-xl flex items-center justify-between font-bold text-xs ${
                                isDarkMode ? 'bg-slate-900/80 text-white' : 'bg-slate-100 text-slate-900'
                              }`}>
                                <span>⚽ {c.san.ten_san}</span>
                                <span className="font-mono text-amber-500 dark:text-amber-400">{formatDateDMY(c.ngay_da)} • {c.slot.start} - {c.gioKetThuc}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Khách hàng:</span>
                          <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                            {bookingForm.ho_ten || currentUser?.ho_ten || 'Khách hàng'} ({bookingForm.so_dien_thoai || currentUser?.so_dien_thoai || ''})
                          </span>
                        </div>

                        {appliedVoucher && (
                          <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                            <span className="text-emerald-500 font-bold flex items-center gap-1">
                              <Ticket className="w-3.5 h-3.5" />
                              <span>Mã ưu đãi ({appliedVoucher.ma_code}):</span>
                            </span>
                            <span className="font-mono font-bold text-rose-500">
                              -{tienGiamVoucherCart.toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        )}

                        <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tiền thanh toán:</span>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-lg">
                            {(payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      </div>

                      {/* Đếm ngược và các nút hành động */}
                      <div className="space-y-3 max-w-lg mx-auto pt-2">
                        <div className={`text-xs flex items-center justify-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                          <Clock className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Tự động đóng sau <strong className="text-emerald-400 font-mono text-sm">{successCountdown}s</strong></span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              handleCloseSuccessModal();
                              router.push('/history');
                            }}
                            className={`w-1/2 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                              isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                            }`}
                          >
                            <History className="w-4 h-4 text-emerald-400" />
                            <span>Xem Lịch Sử</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleCloseSuccessModal}
                            className="w-1/2 py-3 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                          >
                            <Check className="w-4 h-4" />
                            <span>Đóng Ngay (X)</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* MÀN HÌNH QUÉT MÃ VIETQR PAYOS */
                    <div className="space-y-4">
                      {/* Tiêu đề trên Mobile */}
                      <div className="md:hidden text-center">
                        <h3 className={`text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Quét Mã QR MB Bank Để Thanh Toán
                        </h3>
                      </div>

                      {/* Bố cục: Nằm ngang rộng trên Desktop (md:grid-cols-12), Dọc nguyên bản trên Mobile */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
                        {/* CỘT TRÁI (Desktop md:col-span-5): Mã QR & Nút tải ảnh mã QR */}
                        <div className="md:col-span-5 flex flex-col items-center justify-center">
                          <div className={`w-full flex flex-col items-center justify-center p-4 sm:p-5 rounded-2xl border ${
                            isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                          }`}>
                            <div className="p-3.5 bg-white rounded-3xl border-2 border-emerald-500/40 shadow-2xl shadow-emerald-500/10 inline-block relative group">
                              <img
                                src={`https://img.vietqr.io/image/${payOSData?.bin || '970422'}-${payOSData?.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)}&addInfo=${encodeURIComponent(payOSData?.description || 'DatSan')}&accountName=${encodeURIComponent(payOSData?.accountName || 'CAO VAN HOT XOAN')}`}
                                alt="Mã QR VietQR MB Bank"
                                className="w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-xl"
                              />
                              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/50 whitespace-nowrap shadow-md">
                                {(payOSData?.kenh_thu === 'PAYOS_RIENG' ? 'Trực tiếp Chủ Sân' : 'Thu hộ Sport247')} • {payOSData?.accountName || 'CAO VAN HOT XOAN'}
                              </div>
                            </div>

                            {/* Nút tải ảnh mã QR */}
                            <button
                              type="button"
                              onClick={() => handleDownloadQRCode(
                                `https://img.vietqr.io/image/${payOSData?.bin || '970422'}-${payOSData?.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)}&addInfo=${encodeURIComponent(payOSData?.description || 'DatSan')}&accountName=${encodeURIComponent(payOSData?.accountName || 'CAO VAN HOT XOAN')}`,
                                `Sport247_VietQR_${payOSData?.orderCode || 'MBBank'}.png`
                              )}
                              className={`w-full max-w-[260px] mt-4 px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all cursor-pointer active:scale-95 shadow-sm ${
                                isDarkMode
                                  ? 'bg-slate-900 hover:bg-slate-800 text-emerald-400 border-emerald-500/30 hover:border-emerald-500/60'
                                  : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400'
                              }`}
                              title="Tải ảnh mã QR về máy để chuyển khoản trên App"
                            >
                              <Download className="w-4 h-4 text-emerald-500 stroke-[2.5]" />
                              <span>Tải ảnh mã QR</span>
                            </button>
                          </div>
                        </div>

                        {/* CỘT PHẢI (Desktop md:col-span-7): Tiêu đề Desktop + Bảng thông tin CK + Ghi chú */}
                        <div className="md:col-span-7 space-y-3.5 sm:space-y-4">
                          {/* Tiêu đề trên Desktop */}
                          <div className="hidden md:block">
                            <h3 className={`text-xl sm:text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              Quét Mã QR MB Bank Để Thanh Toán
                            </h3>
                          </div>

                          {/* Bảng thông tin chi tiết chuyển khoản */}
                          <div className={`p-4 sm:p-5 rounded-2xl border space-y-2.5 text-xs sm:text-sm ${
                            isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                          }`}>
                            <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                              <span className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                <Building2 className="w-4 h-4 text-emerald-500" /> Ngân hàng:
                              </span>
                              <span className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                MB Bank (Ngân hàng TMCP Quân Đội)
                              </span>
                            </div>

                            <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                              <span className={`flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                <User className="w-4 h-4 text-emerald-500" /> Chủ tài khoản:
                              </span>
                              <span className={`font-black tracking-wide ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {payOSData?.accountName || 'CAO VAN HOT XOAN'}
                              </span>
                            </div>

                            <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tài khoản:</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono font-black text-emerald-600 dark:text-emerald-500 text-sm sm:text-base tracking-wider">
                                  {payOSData?.accountNumber || 'VQRQAMKSW8778'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(payOSData?.accountNumber || 'VQRQAMKSW8778', 'Số tài khoản')}
                                  className={`p-1 rounded transition-colors cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
                                  title="Sao chép số tài khoản"
                                >
                                  {copiedField === 'Số tài khoản' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tiền cần chuyển:</span>
                              <div className="flex items-center gap-2">
                                <span className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-500">
                                  {(payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)).toLocaleString('vi-VN')} đ
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(String(payOSData?.amount || (bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart)), 'Số tiền')}
                                  className={`p-1 rounded transition-colors cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
                                  title="Sao chép số tiền"
                                >
                                  {copiedField === 'Số tiền' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Nội dung chuyển khoản:</span>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm sm:text-base font-black px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  {payOSData?.description || `DS${payOSData?.orderCode || ''}`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyText(payOSData?.description || `DS${payOSData?.orderCode || ''}`, 'Nội dung')}
                                  className={`p-1 rounded transition-colors cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'}`}
                                  title="Sao chép nội dung chuyển khoản"
                                >
                                  {copiedField === 'Nội dung' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Lưu ý quan trọng */}
                          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-500 dark:text-amber-400 flex items-start gap-2">
                            <Info className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                              <strong>Lưu ý:</strong> Vui lòng điền <strong>chính xác nội dung chuyển khoản</strong> để Sport247 tự động kích hoạt lịch sân của bạn ngay lập tức mà không cần xác nhận thủ công.
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Modal: BƯỚC 1 (GIỎ SÂN) */}
            {multiBookingStep === 'CART' && (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Cụm giá tiền */}
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap text-left w-full sm:w-auto">
                  <div>
                    <span className={`text-[10px] sm:text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                      Tổng tiền ({cartCourts.length} sân):
                    </span>
                    <strong className={`font-mono text-sm sm:text-base font-black ${isDarkMode ? 'text-emerald-400' : 'text-slate-900'}`}>
                      {tongTienSanCart.toLocaleString('vi-VN')} đ
                    </strong>
                  </div>
                </div>

                {/* Các nút hành động */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMultiBookingModalOpen(false);
                      setMultiBookingStep('CART');
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isDarkMode
                        ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 shadow-xs'
                    }`}
                  >
                    Chọn thêm sân
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('SERVICES')}
                    className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <span>Tiếp tục</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            )}

            {/* Footer Modal: BƯỚC 2 (DỊCH VỤ ĐI KÈM) */}
            {multiBookingStep === 'SERVICES' && (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Cụm giá tiền */}
                <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 flex-wrap text-left w-full sm:w-auto">
                  <div>
                    <span className={`text-[10px] sm:text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                      Tổng tiền sân + dịch vụ:
                    </span>
                    <strong className={`font-mono text-sm sm:text-base font-black ${isDarkMode ? 'text-emerald-400' : 'text-slate-900'}`}>
                      {(tongTienSanCart + tongTienDichVuCart).toLocaleString('vi-VN')} đ
                    </strong>
                  </div>
                  {tongTienDichVuCart > 0 && (
                    <>
                      <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
                      <div className="text-right sm:text-left ml-auto sm:ml-0">
                        <span className={`text-[10px] sm:text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-500 font-medium'}`}>
                          Tiền dịch vụ:
                        </span>
                        <span className="font-mono text-xs sm:text-sm font-black text-emerald-600 dark:text-emerald-400">
                          +{tongTienDichVuCart.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {/* Các nút hành động */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('CART')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      isDarkMode
                        ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 shadow-xs'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('CONFIRM')}
                    className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
                  >
                    <span>Tiếp tục</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            )}

            {/* Footer Modal: BƯỚC 3 (XÁC NHẬN ĐƠN ĐẶT & VOUCHER) */}
            {multiBookingStep === 'CONFIRM' && (
              <div className={`px-4 py-2.5 sm:px-6 sm:py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Cụm giá tiền */}
                <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 flex-wrap text-left w-full sm:w-auto">
                  <div>
                    <span className={`text-[10px] sm:text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                      Tổng đơn ({cartCourts.length} sân{tongTienDichVuCart > 0 ? ' + DV' : ''}):
                    </span>
                    <div className="flex items-center gap-1.5">
                      {tienGiamVoucherCart > 0 && (
                        <span className={`line-through text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {tongTienDonCartGoc.toLocaleString('vi-VN')} đ
                        </span>
                      )}
                      <strong className={`font-mono text-xs sm:text-sm font-black ${isDarkMode ? 'text-emerald-400' : 'text-slate-900'}`}>
                        {tongTienDonCart.toLocaleString('vi-VN')} đ
                      </strong>
                    </div>
                  </div>
                  {tienGiamVoucherCart > 0 && (
                    <>
                      <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
                      <div>
                        <span className="text-[10px] sm:text-[11px] block text-rose-500 font-bold">
                          Tiết kiệm:
                        </span>
                        <strong className="font-mono text-rose-500 text-xs sm:text-sm font-black">
                          -{tienGiamVoucherCart.toLocaleString('vi-VN')} đ
                        </strong>
                      </div>
                    </>
                  )}
                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
                  <div className="text-right sm:text-left ml-auto sm:ml-0">
                    <span className={`text-[10px] sm:text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                      Cần thanh toán ngay:
                    </span>
                    <span className={`font-mono text-sm sm:text-base font-black ${isDarkMode ? 'text-emerald-400' : 'text-blue-700'}`}>
                      {(bookingForm.loai_thanh_toan === 'DAT_COC' ? tienCocCart : tongTienDonCart).toLocaleString('vi-VN')} đ
                    </span>
                  </div>
                </div>

                {/* Các nút hành động */}
                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => setMultiBookingStep('SERVICES')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      isDarkMode
                        ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                        : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 shadow-xs'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quay lại</span>
                  </button>
                  <button
                    type="button"
                    disabled={isCreatingPayOS}
                    onClick={handleCreateMultiPayOSPayment}
                    className="px-5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 shadow-md shadow-emerald-500/25 flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isCreatingPayOS ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Đang tạo mã VietQR...</span>
                      </>
                    ) : (
                      <>
                        <span>Thanh Toán</span>
                        <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Footer Modal: BƯỚC 4 (THANH TOÁN VIETQR) */}
            {multiBookingStep === 'QR' && !isPaymentSuccess && (
              <div className={`p-4 sm:p-5 border-t flex flex-col sm:flex-row items-center gap-3 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    if (payOSData?.ma_don_dat || payOSData?.orderCode) {
                      fetch(`${API_BASE_URL}/thanh-toan/payos/huy-don-tam`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          ma_don_dat: payOSData.ma_don_dat,
                          orderCode: payOSData.orderCode,
                        }),
                      }).catch((e) => console.warn('Lỗi hủy đơn tạm:', e));
                    }
                    setPayOSData(null);
                    setQrModalAlert(null);
                    setMultiBookingStep('CONFIRM');
                  }}
                  className={`w-full sm:w-1/3 py-3 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại</span>
                </button>
                <button
                  type="button"
                  disabled={isCheckingPayOS}
                  onClick={() => {
                    if (payOSData?.orderCode) {
                      checkPayOSStatus(payOSData.orderCode, true);
                    } else {
                      handleConfirmPayment();
                    }
                  }}
                  className="w-full sm:w-2/3 py-3 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-xl shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
                >
                  {isCheckingPayOS ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang Kiểm Tra MB Bank...</span>
                    </>
                  ) : (
                    <span>Tôi đã chuyển khoản</span>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
}
