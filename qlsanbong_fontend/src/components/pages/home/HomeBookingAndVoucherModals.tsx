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
import { Voucher, API_BASE_URL, addMinutesToTime, formatDateDMY, formatDateVietnamese } from '../../../hooks/pages/useHomePage';
import type { HomePageCtx } from '../../../hooks/pages/useHomePage';

export default function HomeBookingAndVoucherModals({ ctx }: { ctx: HomePageCtx }) {
  const {
    router,
    dichVuList,
    currentUser,
    setCurrentUser,
    isProfileModalOpen,
    setIsProfileModalOpen,
    isLogoutConfirmOpen,
    setIsLogoutConfirmOpen,
    isLoginModalOpen,
    setIsLoginModalOpen,
    loginInitialRegister,
    selectedFacilityDetailId,
    setSelectedFacilityDetailId,
    isFacilityDetailModalOpen,
    setIsFacilityDetailModalOpen,
    filterNgayDa,
    setIsMultiBookingModalOpen,
    setMultiBookingStep,
    selectedSlot,
    setSelectedSlot,
    bookingStep,
    bookingForm,
    setBookingForm,
    voucherList,
    isVoucherModalOpen,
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
    triggerToast,
    syncCurrentUser,
    getVoucherStatus,
    handleSelectVoucher,
    handleApplyVoucherInput,
    handleRemoveVoucher,
    handleCopyText,
    handleDownloadQRCode,
    handleCloseSuccessModal,
    checkPayOSStatus,
    handleCloseBookingModal,
    checkConflictForSan,
    tienGiamVoucherCart,
    handleSelectDuration,
    handleQuantityChange,
    handleProceedToInfo,
    handleProceedToQR,
    handleConfirmPayment,
    handleLogout,
    isDarkMode,
    tienGiamVoucher,
    tongTienDonGoc,
    tongTienDon,
    soTienThanhToan,
    tongTienDichVu,
  } = ctx;

  return (
    <>
      {/* =====================================================================
          6. MODAL ĐẶT SÂN TƯƠNG TÁC (GIAO TIẾP VỚI CSDL SQL SERVER)
          ===================================================================== */}
      {selectedSlot && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className={`relative w-full ${bookingStep === 'QR' ? 'max-w-lg md:max-w-4xl lg:max-w-5xl' : 'max-w-2xl'} border rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-slate-900 border-emerald-700/50' : 'bg-white border-emerald-300'
            }`}>

            {/* Modal Header */}
            <div className={`p-6 border-b flex items-center justify-between ${isDarkMode ? 'bg-gradient-to-r from-emerald-950/80 via-slate-900 to-slate-900 border-slate-800' : 'bg-gradient-to-r from-emerald-100 via-white to-white border-slate-200'
              }`}>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs font-bold border border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Xác Nhận Đặt Sân Trực Tuyến
                </div>
                <h3 className={`text-xl font-black mt-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {selectedSlot.san.ten_san}
                </h3>
              </div>
              <button
                onClick={handleCloseBookingModal}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${isDarkMode ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress Stepper Header */}
            <div className={`px-6 py-3 border-b flex items-center justify-between text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${bookingStep === 'DURATION'
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/30'
                  : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold'
                  }`}>
                  1
                </span>
                <span className={bookingStep === 'DURATION' ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>
                  Chọn Giờ Kết Thúc
                </span>
              </div>

              <ArrowRight className={`w-3.5 h-3.5 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} />

              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${bookingStep === 'INFO'
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/30'
                  : bookingStep === 'QR' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-700 font-bold'
                  }`}>
                  2
                </span>
                <span className={bookingStep === 'INFO' ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>
                  Thông Tin & Dịch Vụ
                </span>
              </div>

              <ArrowRight className={`w-3.5 h-3.5 ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`} />

              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${bookingStep === 'QR'
                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/30'
                  : isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-200 text-slate-700 font-bold'
                  }`}>
                  3
                </span>
                <span className={bookingStep === 'QR' ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>
                  Thanh Toán VietQR
                </span>
              </div>
            </div>

            {/* Modal Body: BƯỚC 1 - CHỌN GIỜ KẾT THÚC (3 NÚT: 1 TIẾNG, 1 TIẾNG 30 PHÚT, 2 TIẾNG) */}
            {bookingStep === 'DURATION' && (
              <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* Banner thông tin sân & giờ bắt đầu */}
                <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                  <div>
                    <div className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>Sân bóng & Ngày đá</div>
                    <div className={`text-base font-black mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {selectedSlot.san.ten_san} <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-500">({selectedSlot.san.ten_loai || 'Sân bóng'})</span>
                    </div>
                    <div className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Ngày đá: <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{formatDateVietnamese(filterNgayDa)}</span></div>
                  </div>

                  <div className={`sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>Giờ Bắt Đầu</div>
                    <div className="text-xl font-black text-emerald-600 dark:text-emerald-500 font-mono">
                      {selectedSlot.slot.label} ({selectedSlot.slot.start})
                    </div>
                    <div className={`text-[11px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Đơn giá: {(Number(selectedSlot.san.don_gia_phut) || 5000).toLocaleString('vi-VN')} đ/phút
                    </div>
                  </div>
                </div>

                {/* Phần chọn 4 nút thời lượng */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Clock className="w-4 h-4" />
                      Chọn Giờ Kết Thúc / Thời Lượng Thuê
                    </h4>
                    <span className={`text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>Bấm chọn 1 trong 4 mức</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {/* NÚT 1: 30 PHÚT */}
                    {(() => {
                      const dur = 30;
                      const endTime = addMinutesToTime(selectedSlot.slot.start, dur);
                      const donGiaPhut = Number(selectedSlot.san.don_gia_phut) || 5000;
                      const price = dur * donGiaPhut;
                      const isConflict = checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, dur);
                      const isSelected = selectedSlot.durationMin === dur;

                      return (
                        <button
                          type="button"
                          disabled={isConflict}
                          onClick={() => handleSelectDuration(dur)}
                          className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${isConflict
                            ? 'opacity-40 border-rose-800 bg-rose-950/20 cursor-not-allowed'
                            : isSelected
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                              : isDarkMode
                                ? 'bg-slate-950/60 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800/60'
                                : 'bg-slate-50 border-slate-200 hover:border-emerald-500/50 hover:bg-slate-100'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-base font-black ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              30 Phút
                            </span>
                            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${isSelected ? 'bg-emerald-500 text-slate-950 font-black' : isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-800'}`}>
                              30 phút
                            </span>
                          </div>

                          <div className={`text-xs mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                            Giờ kết thúc: <span className={`font-bold font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{endTime}</span>
                          </div>

                          <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-500 mt-2">
                            {price.toLocaleString('vi-VN')} đ
                          </div>

                          {isConflict && (
                            <div className="mt-2 text-[10px] font-bold text-rose-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> Trùng lịch / Đang giữ chỗ
                            </div>
                          )}
                        </button>
                      );
                    })()}

                    {/* NÚT 2: 1 TIẾNG (60 PHÚT) */}
                    {(() => {
                      const dur = 60;
                      const endTime = addMinutesToTime(selectedSlot.slot.start, dur);
                      const donGiaPhut = Number(selectedSlot.san.don_gia_phut) || 5000;
                      const price = dur * donGiaPhut;
                      const isConflict = checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, dur);
                      const isSelected = selectedSlot.durationMin === dur;

                      return (
                        <button
                          type="button"
                          disabled={isConflict}
                          onClick={() => handleSelectDuration(dur)}
                          className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${isConflict
                            ? 'opacity-40 border-rose-800 bg-rose-950/20 cursor-not-allowed'
                            : isSelected
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                              : isDarkMode
                                ? 'bg-slate-950/60 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800/60'
                                : 'bg-slate-50 border-slate-200 hover:border-emerald-500/50 hover:bg-slate-100'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-base font-black ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              1 Tiếng
                            </span>
                            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${isSelected ? 'bg-emerald-500 text-slate-950 font-black' : isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-800'}`}>
                              60 phút
                            </span>
                          </div>

                          <div className={`text-xs mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                            Giờ kết thúc: <span className={`font-bold font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{endTime}</span>
                          </div>

                          <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-500 mt-2">
                            {price.toLocaleString('vi-VN')} đ
                          </div>

                          {isConflict && (
                            <div className="mt-2 text-[10px] font-bold text-rose-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> Trùng lịch / Đang giữ chỗ
                            </div>
                          )}
                        </button>
                      );
                    })()}

                    {/* NÚT 3: 1 TIẾNG 30 PHÚT (90 PHÚT) */}
                    {(() => {
                      const dur = 90;
                      const endTime = addMinutesToTime(selectedSlot.slot.start, dur);
                      const donGiaPhut = Number(selectedSlot.san.don_gia_phut) || 5000;
                      const price = dur * donGiaPhut;
                      const isConflict = checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, dur);
                      const isSelected = selectedSlot.durationMin === dur;

                      return (
                        <button
                          type="button"
                          disabled={isConflict}
                          onClick={() => handleSelectDuration(dur)}
                          className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${isConflict
                            ? 'opacity-40 border-rose-800 bg-rose-950/20 cursor-not-allowed'
                            : isSelected
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                              : isDarkMode
                                ? 'bg-slate-950/60 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800/60'
                                : 'bg-slate-50 border-slate-200 hover:border-emerald-500/50 hover:bg-slate-100'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-base font-black ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              1 Tiếng 30 Phút
                            </span>
                            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${isSelected ? 'bg-emerald-500 text-slate-950 font-black' : isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-800'}`}>
                              90 phút
                            </span>
                          </div>

                          <div className={`text-xs mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                            Giờ kết thúc: <span className={`font-bold font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{endTime}</span>
                          </div>

                          <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-500 mt-2">
                            {price.toLocaleString('vi-VN')} đ
                          </div>

                          {isConflict && (
                            <div className="mt-2 text-[10px] font-bold text-rose-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> Trùng lịch / Đang giữ chỗ
                            </div>
                          )}
                        </button>
                      );
                    })()}

                    {/* NÚT 4: 2 TIẾNG (120 PHÚT) */}
                    {(() => {
                      const dur = 120;
                      const endTime = addMinutesToTime(selectedSlot.slot.start, dur);
                      const donGiaPhut = Number(selectedSlot.san.don_gia_phut) || 5000;
                      const price = dur * donGiaPhut;
                      const isConflict = checkConflictForSan(selectedSlot.san.id, selectedSlot.slot.start, dur);
                      const isSelected = selectedSlot.durationMin === dur;

                      return (
                        <button
                          type="button"
                          disabled={isConflict}
                          onClick={() => handleSelectDuration(dur)}
                          className={`p-4 rounded-2xl border text-left transition-all relative cursor-pointer ${isConflict
                            ? 'opacity-40 border-rose-800 bg-rose-950/20 cursor-not-allowed'
                            : isSelected
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
                              : isDarkMode
                                ? 'bg-slate-950/60 border-slate-800 hover:border-emerald-500/50 hover:bg-slate-800/60'
                                : 'bg-slate-50 border-slate-200 hover:border-emerald-500/50 hover:bg-slate-100'
                            }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-base font-black ${isSelected ? 'text-emerald-600 dark:text-emerald-400' : isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              2 Tiếng
                            </span>
                            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${isSelected ? 'bg-emerald-500 text-slate-950 font-black' : isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-800'}`}>
                              120 phút
                            </span>
                          </div>

                          <div className={`text-xs mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                            Giờ kết thúc: <span className={`font-bold font-mono ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{endTime}</span>
                          </div>

                          <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-500 mt-2">
                            {price.toLocaleString('vi-VN')} đ
                          </div>

                          {isConflict && (
                            <div className="mt-2 text-[10px] font-bold text-rose-400 flex items-center gap-1">
                              <XCircle className="w-3 h-3" /> Trùng lịch / Đang giữ chỗ
                            </div>
                          )}
                        </button>
                      );
                    })()}
                  </div>
                </div>

                {/* Tóm tắt khung giờ đã chọn */}
                <div className={`p-4 rounded-2xl border space-y-2 text-xs ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                    <span>Khung giờ đá:</span>
                    <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                      {selectedSlot.slot.start} ➔ {selectedSlot.gioKetThuc}
                    </span>
                  </div>
                  <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                    <span>Thời lượng:</span>
                    <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                      {selectedSlot.durationMin} phút ({selectedSlot.durationMin === 30 ? '30 phút' : selectedSlot.durationMin === 60 ? '1 tiếng' : selectedSlot.durationMin === 90 ? '1 tiếng 30 phút' : `${Math.floor(selectedSlot.durationMin / 60)} tiếng`})
                    </span>
                  </div>
                  <div className={`flex justify-between items-center pt-2 border-t text-sm font-bold ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>Tiền thuê sân:</span>
                    <span className="text-emerald-600 dark:text-emerald-500 text-base font-black">{selectedSlot.giaTien.toLocaleString('vi-VN')} đ</span>
                  </div>
                </div>

                {/* Nút Tiếp tục sang Bước 2 */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCloseBookingModal}
                    className={`w-1/3 py-3.5 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                      }`}
                  >
                    <X className="w-4 h-4" />
                    <span>Hủy</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedToInfo}
                    className="w-2/3 py-3.5 rounded-xl font-black text-sm bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 text-slate-950 hover:from-emerald-400 hover:to-cyan-400 shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>TIẾP TỤC ➔ ĐIỀN THÔNG TIN</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Modal Body: BƯỚC 2 - ĐIỀN THÔNG TIN & CHỌN DỊCH VỤ */}
            {bookingStep === 'INFO' && (
              <form onSubmit={handleProceedToQR} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {/* Tóm tắt thông tin khung giờ đã chọn ở Bước 1 */}
                <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl border text-xs ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                  <div>
                    <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Ngày thi đấu:</span>
                    <div className={`font-bold text-sm mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{formatDateVietnamese(filterNgayDa)}</div>
                  </div>
                  <div>
                    <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Khung giờ ({selectedSlot.durationMin}p):</span>
                    <div className="font-black text-emerald-600 dark:text-emerald-500 text-sm mt-0.5 font-mono">
                      {selectedSlot.slot.start} - {selectedSlot.gioKetThuc}
                    </div>
                  </div>
                  <div>
                    <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Tiền sân:</span>
                    <div className={`font-extrabold text-sm mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {selectedSlot.giaTien.toLocaleString('vi-VN')} đ
                    </div>
                  </div>
                </div>

                {/* Thông tin người đặt */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <User className="w-4 h-4" />
                    Thông Tin Khách Hàng Đặt Sân
                  </h4>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className={`text-xs font-semibold block mb-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Họ và Tên người đặt <span className="text-emerald-500 font-normal">(Đã khóa theo tài khoản)</span>
                      </label>
                      <input
                        type="text"
                        readOnly
                        disabled
                        value={bookingForm.ho_ten || currentUser?.ho_ten || ''}
                        className={`w-full px-4 py-2.5 rounded-xl text-sm font-semibold cursor-not-allowed select-none ${isDarkMode ? 'bg-slate-950/80 border border-slate-800 text-slate-300' : 'bg-slate-100 border border-slate-300 text-slate-700'
                          }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Danh sách dịch vụ đi kèm nạp từ CSDL SQL Server */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Coffee className="w-4 h-4" />
                    Dịch Vụ Chọn Thêm Tại Sân (Từ CSDL SQL Server)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {dichVuList.map((dv) => {
                      const qty = bookingForm.dich_vu_chon[dv.id] || 0;
                      return (
                        <div
                          key={dv.id}
                          className={`p-3 rounded-2xl border flex items-center justify-between transition-colors ${qty > 0
                            ? isDarkMode ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-emerald-50 border-emerald-400'
                            : isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                            }`}
                        >
                          <div>
                            <div className={`text-xs font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{dv.ten_dich_vu}</div>
                            <div className="text-[11px] text-emerald-600 dark:text-emerald-500 font-semibold">
                              {dv.don_gia.toLocaleString('vi-VN')} đ <span className={isDarkMode ? 'text-slate-400 font-normal' : 'text-slate-600 font-medium'}>/{dv.don_vi_tinh}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(dv.id, -1)}
                              disabled={qty === 0}
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center font-bold text-xs disabled:opacity-30 cursor-pointer ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-200 border-slate-300 text-slate-900'
                                }`}
                            >
                              -
                            </button>
                            <span className="text-xs font-bold w-4 text-center">{qty}</span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(dv.id, 1)}
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center font-bold text-xs cursor-pointer ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-200 border-slate-300 text-slate-900'
                                }`}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Thẻ Voucher tại Bước 2 nếu có hoặc cho phép đổi/chọn */}
                  <div className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                    appliedVoucher
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-emerald-500 shrink-0" />
                      {appliedVoucher ? (
                        <div>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            {appliedVoucher.ma_code} (-{tienGiamVoucherCart.toLocaleString('vi-VN')} đ)
                          </span>
                          <span className={`text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            {appliedVoucher.tieu_de}
                          </span>
                        </div>
                      ) : (
                        <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          Chưa áp dụng mã ưu đãi
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsVoucherModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25 transition-all flex items-center gap-1 cursor-pointer border border-emerald-500/30"
                    >
                      <span>{appliedVoucher ? 'Đổi mã' : '🎫 Chọn Voucher'}</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Chọn hình thức thanh toán */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4" />
                    Hình Thức Thanh Toán Cọc
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${bookingForm.loai_thanh_toan === 'DAT_COC'
                        ? isDarkMode ? 'bg-emerald-950/40 border-emerald-500' : 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div>
                        <div className={`text-xs font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          <input
                            type="radio"
                            name="loai_thanh_toan"
                            value="DAT_COC"
                            checked={bookingForm.loai_thanh_toan === 'DAT_COC'}
                            onChange={() => setBookingForm({ ...bookingForm, loai_thanh_toan: 'DAT_COC' })}
                            className="text-emerald-500 focus:ring-emerald-500"
                          />
                          <span>Đặt Cọc 30%</span>
                        </div>
                        <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Giữ chỗ trước, thanh toán số còn lại khi đến sân</p>
                      </div>
                      <span className="text-sm font-black text-emerald-600 dark:text-emerald-500">
                        {Math.round(tongTienDon * 0.3).toLocaleString('vi-VN')} đ
                      </span>
                    </label>

                    <label
                      className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${bookingForm.loai_thanh_toan === 'TRA_HET'
                        ? isDarkMode ? 'bg-emerald-950/40 border-emerald-500' : 'bg-emerald-50 border-emerald-500 shadow-sm'
                        : isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      <div>
                        <div className={`text-xs font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          <input
                            type="radio"
                            name="loai_thanh_toan"
                            value="TRA_HET"
                            checked={bookingForm.loai_thanh_toan === 'TRA_HET'}
                            onChange={() => setBookingForm({ ...bookingForm, loai_thanh_toan: 'TRA_HET' })}
                            className="text-emerald-500 focus:ring-emerald-500"
                          />
                          <span>Thanh Toán 100%</span>
                        </div>
                        <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Vào sân thi đấu ngay không cần trả thêm</p>
                      </div>
                      <span className="text-sm font-black text-emerald-600 dark:text-emerald-500">
                        {tongTienDon.toLocaleString('vi-VN')} đ
                      </span>
                    </label>
                  </div>
                </div>

                {/* KHỐI MÃ GIẢM GIÁ & VOUCHER ƯU ĐÃI (UX CHUẨN SHOPEE / GRAB) */}
                <div className={`p-4 rounded-2xl border transition-all ${
                  isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-gradient-to-r from-emerald-50/60 to-teal-50/40 border-emerald-200/80 shadow-sm'
                }`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold">
                        <Ticket className="w-4 h-4" />
                      </div>
                      <span className={`text-xs font-black uppercase tracking-wider ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Mã Ưu Đãi / Voucher
                      </span>
                    </div>

                    {/* Nút Xem tất cả mã ưu đãi (Kho Voucher) */}
                    <button
                      type="button"
                      onClick={() => setIsVoucherModalOpen(true)}
                      className="px-2.5 py-1 rounded-lg text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all flex items-center gap-1 cursor-pointer border border-emerald-500/30 shadow-sm"
                    >
                      <span>🎫 Chọn Voucher</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Ô nhập mã và nút Áp dụng */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Tag className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => {
                          setVoucherInput(e.target.value.toUpperCase());
                          if (voucherError) setVoucherError(null);
                        }}
                        placeholder="Nhập mã ưu đãi (VD: SOCCER247NEW)..."
                        className={`w-full pl-8 pr-3 py-2 text-xs font-mono font-bold uppercase rounded-xl border focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all ${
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
                        className="px-3 py-2 text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl transition-all cursor-pointer border border-rose-500/30 flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Gỡ mã</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyVoucherInput}
                        disabled={!voucherInput.trim() || isValidatingVoucher}
                        className="px-4 py-2 text-xs font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-emerald-500/20 flex items-center gap-1"
                      >
                        {isValidatingVoucher ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Áp dụng</span>}
                      </button>
                    )}
                  </div>

                  {/* Hiển thị mã đang áp dụng */}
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
                        -{tienGiamVoucher.toLocaleString('vi-VN')} đ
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

                {/* Bảng tổng tiền */}
                <div className={`p-4 rounded-2xl border space-y-2 text-xs ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className={`flex justify-between ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    <span>Tiền thuê sân ({selectedSlot.durationMin} phút):</span>
                    <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{selectedSlot.giaTien.toLocaleString('vi-VN')} đ</span>
                  </div>
                  {tongTienDichVu > 0 && (
                    <div className={`flex justify-between ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                      <span>Dịch vụ & Nước uống chọn thêm:</span>
                      <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{tongTienDichVu.toLocaleString('vi-VN')} đ</span>
                    </div>
                  )}
                  {tienGiamVoucher > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                      <span className="flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" />
                        Giảm giá ưu đãi ({appliedVoucher?.ma_code}):
                      </span>
                      <span className="font-mono font-black">-{tienGiamVoucher.toLocaleString('vi-VN')} đ</span>
                    </div>
                  )}
                  <div className={`flex justify-between pt-2 border-t text-sm font-bold ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>Tổng giá trị đơn:</span>
                    <div className="text-right">
                      {tienGiamVoucher > 0 && (
                        <span className="line-through text-xs text-slate-400 font-mono mr-2">
                          {tongTienDonGoc.toLocaleString('vi-VN')} đ
                        </span>
                      )}
                      <span className="text-emerald-600 dark:text-emerald-500 text-base">{tongTienDon.toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>
                </div>

                {/* Nút bấm chuyển bước */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                    setSelectedSlot(null);
                    setIsMultiBookingModalOpen(true);
                    setMultiBookingStep('CART');
                  }}
                    className={`w-1/3 py-3.5 rounded-xl font-bold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                      }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Quay lại</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingPayOS}
                    className="w-2/3 py-3.5 rounded-xl font-black text-sm bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-xl shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isCreatingPayOS ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang Khởi Tạo VietQR PayOS...</span>
                      </>
                    ) : (
                      <>
                        <QrCode className="w-4 h-4" />
                        <span>TIẾP TỤC ➔ THANH TOÁN ({soTienThanhToan.toLocaleString('vi-VN')} đ)</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Modal Body: BƯỚC 3 - QUÉT MÃ QR VIETQR (KẾT NỐI NGÂN HÀNG MB BANK QUA PAYOS) */}
            {bookingStep === 'QR' && (
              <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                {isPaymentSuccess ? (
                  /* MÀN HÌNH CHÚC MỪNG KHI MB BANK XÁC NHẬN GIAO DỊCH THÀNH CÔNG (SPORT247 PASS) */
                  <div className="py-4 text-center space-y-5 animate-in zoom-in-95 duration-300 relative">
                    {/* Nút X ở góc trên bên phải màn hình thành công */}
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
                        Hệ thống đã nhận được {soTienThanhToan.toLocaleString('vi-VN')} đ từ tài khoản MB Bank.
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
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Mã đơn đặt sân:</span>
                          <p className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">#{payOSData?.ma_don_dat || selectedSlot?.san.id}</p>
                        </div>
                        <div>
                          <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Mã GD PayOS:</span>
                          <p className={`font-mono font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>#{payOSData?.orderCode}</p>
                        </div>
                      </div>

                      <div className={`pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Sân bóng & Khung giờ:</span>
                        <div className={`mt-1 p-2 rounded-xl flex items-center justify-between font-bold text-xs ${
                          isDarkMode ? 'bg-slate-900/80 text-white' : 'bg-slate-100 text-slate-900'
                        }`}>
                          <span>⚽ {selectedSlot?.san.ten_san}</span>
                          <span className="font-mono text-amber-500 dark:text-amber-400">{formatDateDMY(filterNgayDa)} • {selectedSlot?.slot.start} - {selectedSlot?.gioKetThuc}</span>
                        </div>
                      </div>

                      <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>Khách hàng:</span>
                        <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                          {bookingForm.ho_ten || currentUser?.ho_ten || 'Khách hàng'} ({bookingForm.so_dien_thoai || currentUser?.so_dien_thoai || ''})
                        </span>
                      </div>

                      {appliedVoucher && (
                        <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className="text-emerald-500 font-bold flex items-center gap-1">
                            <Tag className="w-3.5 h-3.5" />
                            Ưu đãi giảm giá ({appliedVoucher.ma_code}):
                          </span>
                          <span className="font-mono font-bold text-emerald-500">
                            -{tienGiamVoucher.toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}

                      <div className={`flex justify-between items-center pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500 font-bold'}>Số tiền thanh toán:</span>
                        <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-lg">
                          {soTienThanhToan.toLocaleString('vi-VN')} đ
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
                          className={`w-1/2 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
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
                  /* MÀN HÌNH QUÉT MÃ VIETQR & THÔNG TIN CHUYỂN KHOẢN MB BANK */
                  <div className="space-y-4">
                    {/* Tiêu đề trên Mobile */}
                    <div className="md:hidden text-center">
                      <h3 className={`text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Quét Mã QR MB Bank Để Thanh Toán
                      </h3>
                    </div>

                    {/* Bố cục: Nằm ngang rộng trên Desktop (md:grid-cols-12), Dọc nguyên bản trên Mobile */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-start">
                      {/* CỘT TRÁI (Desktop md:col-span-5): Khung ảnh QR & Nút tải ảnh mã QR */}
                      <div className="md:col-span-5 flex flex-col items-center justify-center">
                        <div className={`w-full flex flex-col items-center justify-center p-4 sm:p-5 rounded-2xl border ${
                          isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
                        }`}>
                          <div className="p-3.5 bg-white rounded-3xl border-2 border-emerald-500/40 shadow-2xl shadow-emerald-500/10 inline-block relative group">
                            <img
                              src={`https://img.vietqr.io/image/${payOSData?.bin || '970422'}-${payOSData?.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${payOSData?.amount || soTienThanhToan}&addInfo=${encodeURIComponent(payOSData?.description || 'DatSan')}&accountName=${encodeURIComponent(payOSData?.accountName || 'CAO VAN HOT XOAN')}`}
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
                              `https://img.vietqr.io/image/${payOSData?.bin || '970422'}-${payOSData?.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${payOSData?.amount || soTienThanhToan}&addInfo=${encodeURIComponent(payOSData?.description || 'DatSan')}&accountName=${encodeURIComponent(payOSData?.accountName || 'CAO VAN HOT XOAN')}`,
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
                        <div className={`p-4 sm:p-5 rounded-2xl border space-y-2.5 text-xs sm:text-sm ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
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
                                {(payOSData?.amount || soTienThanhToan).toLocaleString('vi-VN')} đ
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyText(String(payOSData?.amount || soTienThanhToan), 'Số tiền')}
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

                    {/* Các nút hành động */}
                    <div className="pt-2">
                      <div className="flex items-center gap-3">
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
                            setSelectedSlot(null);
                            setIsMultiBookingModalOpen(true);
                            setMultiBookingStep('SERVICES');
                          }}
                          className={`w-1/3 py-3.5 rounded-xl font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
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
                          className="w-2/3 py-3.5 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-xl shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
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
                    </div>

                  </div>
                )}
              </div>
            )}


          </div>
        </div>
      )}

      {/* MODAL PROFILE THÔNG TIN CÁ NHÂN */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-hidden">
          <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            <Profile
              onClose={() => {
                setIsProfileModalOpen(false);
                syncCurrentUser();
              }}
              onUpdateUser={(updated) => {
                const normalized: AuthUser = {
                  ...updated,
                  ho_ten: updated.ho_ten || updated.hoTen || '',
                  email: updated.email || '',
                  so_dien_thoai: updated.so_dien_thoai || updated.soDienThoai || '',
                  dia_chi: updated.dia_chi || updated.diaChi || ''
                };
                setCurrentUser(normalized);
              }}
              onLogout={handleLogout}
              initialData={{
                hoTen: currentUser?.ho_ten || '',
                email: currentUser?.email || '',
                soDienThoai: currentUser?.so_dien_thoai || '',
                diaChi: currentUser?.dia_chi || currentUser?.diaChi || '',
                avatarUrl: currentUser?.anh_dai_dien,
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN ĐĂNG XUẤT */}
      {isLogoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsLogoutConfirmOpen(false)}
        >
          <div
            className={`relative w-full max-w-sm rounded-3xl border p-6 shadow-2xl text-center space-y-4 animate-in zoom-in-95 duration-200 ${
              isDarkMode ? 'bg-slate-900 border-slate-700/80 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ICON ĐĂNG XUẤT */}
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center shadow-lg shadow-rose-500/20">
              <LogOut className="w-8 h-8 stroke-[2.2]" />
            </div>

            <div className="space-y-1.5">
              <h3 className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Xác nhận đăng xuất
              </h3>
              <p className={`text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                Bạn có chắc chắn muốn đăng xuất khỏi tài khoản{' '}
                <strong className="text-emerald-500">{currentUser?.ho_ten || 'này'}</strong> không?
              </p>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsLogoutConfirmOpen(false)}
                className={`flex-1 py-2.5 rounded-xl border font-bold text-xs transition-all cursor-pointer ${
                  isDarkMode
                    ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <FacilityDetailModal
        isOpen={isFacilityDetailModalOpen}
        coSoId={selectedFacilityDetailId}
        onClose={() => {
          setIsFacilityDetailModalOpen(false);
          setSelectedFacilityDetailId(null);
        }}
        isDarkMode={isDarkMode}
      />

      {/* MODAL ĐĂNG NHẬP / ĐĂNG KÝ ROOT LEVEL */}
      <Login
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        initialRegister={loginInitialRegister}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          setIsLoginModalOpen(false);
          const rawRedirect = Array.isArray(router.query.redirect)
            ? router.query.redirect[0]
            : router.query.redirect;
          const safeRedirect =
            typeof rawRedirect === 'string' && rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')
              ? rawRedirect
              : '';
          const role = (user.vai_tro || '').toUpperCase();
          if (role === 'CHU_SAN') {
            triggerToast({
              type: 'success',
              message: `🎉 Đăng nhập Chủ sân thành công! Chào mừng ${user.ho_ten || user.ten_dang_nhap}.`,
            });
            router.push(safeRedirect || '/chusan-dashboard');
          } else if (role === 'ADMIN') {
            triggerToast({
              type: 'success',
              message: `🎉 Đăng nhập Admin thành công! Chào mừng Quản trị viên ${user.ho_ten || user.email}.`,
            });
            if (router.query.requireAdmin === 'true') {
              router.push('/Dashboard');
            } else if (safeRedirect) {
              router.push(safeRedirect);
            }
          } else {
            triggerToast({
              type: 'success',
              message: `🎉 Đăng nhập thành công! Chào mừng ${user.ho_ten || user.email}.`,
            });
            if (safeRedirect) {
              router.push(safeRedirect);
            }
          }
        }}
      />

      {/* =====================================================================
          MODAL KHO VOUCHER & MÃ ƯU ĐÃI (UX/UI CHUẨN SHOPEE / GRAB / TRAVELOKA)
          - Thiết kế cuống vé coupon chuẩn với vết khuyết 2 bên và đường xé nét đứt
          - Thanh tiến trình điều kiện thông minh (Smart Progress Bar)
          - Phân cấp thị giác: Mã dùng được nổi bật ánh kim, mã khóa mờ nhẹ
          - Thanh nhập mã & Header hiện đại với đếm số mã khả dụng
          - Hiệu ứng tương tác mượt mà (Micro-interactions)
      ===================================================================== */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-[1000000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in-50 duration-200">
          <div
            className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Modal Header */}
            <div className={`px-6 py-4 border-b flex items-center justify-between ${
              isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-transparent border-slate-100'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-400 text-white flex items-center justify-center font-black shadow-lg shadow-orange-500/25 shrink-0">
                  <Ticket className="w-6 h-6 drop-shadow-sm" />
                </div>
                <div>
                  <h3 className={`text-base font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    Kho Ưu Đãi & Voucher
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                      Chọn mã ưu đãi tốt nhất cho bạn
                    </p>
                    {voucherList.length > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                        {voucherList.filter((v) => getVoucherStatus(v).eligible).length} mã dùng được
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsVoucherModalOpen(false)}
                className={`p-2 rounded-full transition-colors cursor-pointer ${
                  isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Voucher Quick Search / Input Bar */}
            <div className={`p-4 border-b ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-100'}`}>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${
                    voucherInput.trim() ? 'text-amber-500' : isDarkMode ? 'text-slate-500' : 'text-slate-400'
                  }`} />
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      if (voucherError) setVoucherError(null);
                    }}
                    placeholder="Nhập mã ưu đãi (VD: SOCCER247NEW)..."
                    className={`w-full pl-10 pr-3 py-2.5 text-xs font-mono font-bold uppercase rounded-2xl border transition-all ${
                      isDarkMode 
                        ? 'bg-slate-900 border-slate-700 text-white placeholder-slate-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20' 
                        : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyVoucherInput}
                  disabled={!voucherInput.trim() || isValidatingVoucher}
                  className={`px-4 py-2.5 text-xs font-black rounded-2xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    voucherInput.trim()
                      ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-md shadow-orange-500/25 active:scale-95'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 opacity-60 cursor-not-allowed'
                  }`}
                >
                  {isValidatingVoucher ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Áp dụng</span>}
                </button>
              </div>

              {voucherError && (
                <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-500 flex items-center gap-1.5 font-medium animate-in fade-in-50">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{voucherError}</span>
                </div>
              )}
            </div>

            {/* Voucher List Body */}
            <div className={`p-4 space-y-3.5 overflow-y-auto flex-1 max-h-[58vh] ${
              isDarkMode ? 'bg-slate-950/40' : 'bg-slate-100/60'
            }`}>
              {voucherList.length === 0 ? (
                <div className="py-12 text-center text-slate-500 space-y-2">
                  <Ticket className="w-10 h-10 mx-auto opacity-40 animate-pulse text-amber-500" />
                  <p className="text-xs">Hiện tại chưa có mã ưu đãi nào khả dụng.</p>
                </div>
              ) : (
                (() => {
                  const sortedVouchers = [...voucherList]
                    .map((v) => ({
                      voucher: v,
                      status: getVoucherStatus(v),
                      isCurrentApplied: appliedVoucher?.ma_code === v.ma_code,
                    }))
                    .sort((a, b) => {
                      if (a.isCurrentApplied && !b.isCurrentApplied) return -1;
                      if (!a.isCurrentApplied && b.isCurrentApplied) return 1;
                      if (a.status.eligible && !b.status.eligible) return -1;
                      if (!a.status.eligible && b.status.eligible) return 1;
                      if (a.status.eligible && b.status.eligible) {
                        return b.status.calculatedDiscount - a.status.calculatedDiscount;
                      }
                      return 0;
                    });

                  return sortedVouchers.map(({ voucher: v, status, isCurrentApplied }, index) => {
                    // Hiển thị dải phân cách giữa nhóm mã dùng được và nhóm chưa đủ điều kiện
                    const showIneligibleDivider =
                      !status.eligible &&
                      index > 0 &&
                      sortedVouchers[index - 1].status.eligible;

                    return (
                      <React.Fragment key={v.id || v.ma_code}>
                        {showIneligibleDivider && (
                          <div className="py-2 flex items-center gap-3">
                            <div className={`h-px flex-1 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-300'}`} />
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                              <Lock className="w-3 h-3 text-slate-400" />
                              Ưu đãi khác chưa đủ điều kiện
                            </span>
                            <div className={`h-px flex-1 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-300'}`} />
                          </div>
                        )}

                        <div
                          className={`relative rounded-2xl border transition-all duration-300 flex flex-row items-stretch overflow-hidden group ${
                            isCurrentApplied
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-500/5 shadow-lg shadow-emerald-500/10'
                              : status.eligible
                              ? isDarkMode
                                ? 'border-amber-500/40 hover:border-amber-500 bg-slate-900 shadow-md hover:shadow-xl hover:-translate-y-0.5'
                                : 'border-amber-300 hover:border-amber-400 bg-white shadow-md hover:shadow-xl hover:-translate-y-0.5'
                              : isDarkMode
                              ? 'border-slate-800/80 bg-slate-950/60 opacity-75 hover:opacity-95'
                              : 'border-slate-200 bg-white/70 opacity-80 hover:opacity-100'
                          }`}
                        >
                          {/* Lỗ khuyết vé bán nguyệt ở trên và dưới đường nét đứt */}
                          <div
                            className="absolute -top-2.5 left-24 sm:left-28 -translate-x-1/2 w-5 h-5 rounded-full z-20 pointer-events-none"
                            style={{
                              backgroundColor: isDarkMode ? '#030712' : '#f1f5f9',
                              borderBottom: `1.5px solid ${status.eligible ? '#f59e0b' : isDarkMode ? '#334155' : '#cbd5e1'}`,
                            }}
                          />
                          <div
                            className="absolute -bottom-2.5 left-24 sm:left-28 -translate-x-1/2 w-5 h-5 rounded-full z-20 pointer-events-none"
                            style={{
                              backgroundColor: isDarkMode ? '#030712' : '#f1f5f9',
                              borderTop: `1.5px solid ${status.eligible ? '#f59e0b' : isDarkMode ? '#334155' : '#cbd5e1'}`,
                            }}
                          />

                          {/* Huy hiệu ĐANG CHỌN */}
                          {isCurrentApplied && (
                            <div className="absolute top-0 right-0 bg-gradient-to-l from-emerald-500 to-teal-500 text-slate-950 font-black text-[9px] px-2.5 py-0.5 rounded-bl-xl shadow-sm uppercase tracking-wider flex items-center gap-1 z-10">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              <span>Đang chọn</span>
                            </div>
                          )}

                          {/* CỘT TRÁI: CUỐNG VÉ (TICKET STUB) */}
                          <div
                            className={`w-24 sm:w-28 shrink-0 flex flex-col items-center justify-center text-center p-2.5 relative select-none border-r border-dashed ${
                              status.eligible
                                ? 'bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white border-amber-300/40 shadow-inner'
                                : isDarkMode
                                ? 'bg-gradient-to-b from-slate-800 to-slate-900 text-slate-400 border-slate-700'
                                : 'bg-gradient-to-b from-slate-200 to-slate-300 text-slate-600 border-slate-300'
                            }`}
                          >
                            <Ticket className="w-12 h-12 absolute -bottom-2 -right-2 opacity-10 pointer-events-none rotate-12" />

                            <div className="relative z-10">
                              <div className={`text-xl sm:text-2xl font-black font-mono leading-none tracking-tight ${
                                status.eligible ? 'text-white drop-shadow-sm' : ''
                              }`}>
                                {v.loai_giam === 'PHAN_TRAM' ? `${v.gia_tri_giam}%` : `${Math.round(v.gia_tri_giam / 1000)}K`}
                              </div>
                              <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider block mt-1 ${
                                status.eligible ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'
                              }`}>
                                GIẢM {v.loai_giam === 'PHAN_TRAM' ? 'TỔNG' : 'TIỀN'}
                              </span>
                            </div>
                          </div>

                          {/* CỘT PHẢI: THÂN VÉ (TICKET BODY) */}
                          <div className="p-3 sm:p-3.5 flex-1 min-w-0 flex flex-col justify-between space-y-2">
                            <div>
                              {/* Hàng code và nhãn */}
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-black font-mono uppercase tracking-wider ${
                                  status.eligible
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                                }`}>
                                  {v.ma_code}
                                </span>
                                {v.chi_danh_cho_khach_moi && (
                                  <span className="px-1.5 py-0.2 rounded-md text-[9px] sm:text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                                    ⭐ Bạn Mới
                                  </span>
                                )}
                                {v.thu_trong_tuan && (
                                  <span className="px-1.5 py-0.2 rounded-md text-[9px] sm:text-[10px] font-bold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                                    📅 T2 - T6
                                  </span>
                                )}
                              </div>

                              <h4 className={`text-xs sm:text-sm font-black truncate ${
                                isDarkMode ? 'text-white' : 'text-slate-900'
                              }`}>
                                {v.tieu_de}
                              </h4>

                              <p className={`text-[11px] line-clamp-2 leading-relaxed mt-0.5 ${
                                isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'
                              }`}>
                                {v.mo_ta}
                              </p>

                              {/* Điều kiện thông minh & Thanh tiến trình */}
                              {!status.eligible && (
                                <div className="pt-1.5">
                                  {status.conditionType === 'MIN_ORDER' ? (
                                    <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1.5">
                                      <div className="flex items-center justify-between text-[10px] font-bold">
                                        <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                          <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                                          <span>Tiến trình đơn:</span>
                                        </span>
                                        <span className="font-mono text-amber-800 dark:text-amber-200">
                                          {status.currentTotal.toLocaleString('vi-VN')}đ / {v.don_toi_thieu.toLocaleString('vi-VN')}đ ({status.progressPercent}%)
                                        </span>
                                      </div>
                                      <div className="w-full bg-slate-200 dark:bg-slate-700/60 h-1.5 rounded-full overflow-hidden">
                                        <div
                                          className="bg-gradient-to-r from-amber-500 to-orange-500 h-full rounded-full transition-all duration-500"
                                          style={{ width: `${status.progressPercent}%` }}
                                        />
                                      </div>
                                      <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                        <span>💡</span>
                                        <span>Đặt thêm <strong>{status.shortage.toLocaleString('vi-VN')} đ</strong> để mở khóa mã này!</span>
                                      </p>
                                    </div>
                                  ) : (
                                    <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[10px] font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                                      <AlertCircle className="w-3 h-3 shrink-0 text-amber-500" />
                                      <span>{status.reason}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Hàng nút bấm & số tiền tiết kiệm */}
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                              <div>
                                {status.eligible ? (
                                  <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-mono">
                                    <Sparkles className="w-3 h-3 shrink-0" />
                                    <span>Tiết kiệm: {status.calculatedDiscount.toLocaleString('vi-VN')} đ</span>
                                  </div>
                                ) : (
                                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                    {v.don_toi_thieu ? `Đơn tối thiểu: ${v.don_toi_thieu.toLocaleString('vi-VN')}đ` : 'Ưu đãi có điều kiện'}
                                  </span>
                                )}
                              </div>

                              <div>
                                {isCurrentApplied ? (
                                  <button
                                    type="button"
                                    onClick={handleRemoveVoucher}
                                    className="px-3.5 py-1.5 rounded-full text-xs font-black bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                                  >
                                    <X className="w-3 h-3 stroke-[2.5]" />
                                    <span>Bỏ chọn</span>
                                  </button>
                                ) : status.eligible ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSelectVoucher(v)}
                                    className="px-4 py-1.5 rounded-full text-xs font-black bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 hover:brightness-110 text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer flex items-center gap-1 active:scale-95 group-hover:scale-105"
                                  >
                                    <span>Dùng mã</span>
                                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled
                                    className="px-3 py-1 rounded-full text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-80"
                                  >
                                    <span>Chưa đủ điều kiện</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  });
                })()
              )}
            </div>

            {/* Modal Footer */}
            <div className={`p-4 border-t flex items-center justify-between text-xs ${
              isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-100 text-slate-500'
            }`}>
              <div className="flex items-center gap-1.5 text-[11px]">
                <Info className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <span>Mỗi đơn đặt sân được áp dụng 1 mã ưu đãi tốt nhất.</span>
              </div>
              <button
                type="button"
                onClick={() => setIsVoucherModalOpen(false)}
                className={`px-4 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
                  isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                }`}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
