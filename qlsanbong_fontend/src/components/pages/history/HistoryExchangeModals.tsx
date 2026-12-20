"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAppTheme } from '@/hooks/useAppTheme';
import { io, Socket } from 'socket.io-client';
import { downloadOrderInvoicePdf } from '@/utils/exportInvoicePdf';
import {
  History as HistoryIcon,
  Calendar,
  Clock,
  ArrowLeft,
  Receipt,
  CheckCircle2,
  Clock3,
  TrendingUp,
  CreditCard,
  Coffee,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  Plus,
  Minus,
  X,
  QrCode,
  Copy,
  Download,
  Check,
  ChevronRight,
  Sparkles,
  ExternalLink,
  DollarSign,
  Eye,
  FileText,
  Sun,
  Moon,
  Lock,
  XCircle,
  Landmark,
  CalendarClock,
  RotateCcw,
  Filter,
  ArrowLeftRight,
  ArrowRight,
  Search,
  ChevronDown,
  Ban,
  Menu,
  Building2,
  MapPin,
  Star
} from 'lucide-react';

// 1. Định nghĩa Interface đơn đặt sân lấy từ CSDL SQL Server
export interface IDonDatSan {
  id: number;
  ma_don: string;
  ma_san: number;
  ma_co_so?: number;
  ten_co_so?: string;
  dia_chi_co_so?: string;
  ten_san: string;
  ten_loai?: string;
  ngay_da: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  tien_san: number;
  tong_tien: number;
  phuong_thuc: string;
  ghi_chu?: string;
  trang_thai: string;
  ngay_tao?: string;
  ten_khach_hang?: string;
  sdt_khach_hang?: string;
  tien_coc?: number;
  tien_da_nhan?: number;
  tien_thieu?: number;
  trang_thai_hoan?: string;
  so_tien_hoan?: number;
  ty_le_hoan?: number;
  ten_ngan_hang?: string;
  so_tai_khoan?: string;
  ten_chu_tai_khoan?: string;
  ngay_chuyen_khoan?: string;
  da_doi_san?: number;
  so_lan_doi?: number;
  ten_san_cu?: string;
  ngay_da_cu?: string;
  ngay_da_cu_dmy?: string;
  gio_bat_dau_cu?: string;
  gio_ket_thuc_cu?: string;
  tien_san_cu?: number;
  chenh_lech_doi_san?: number;
  ngay_doi_san?: string;
  ly_do_doi_san?: string;
  da_danh_gia?: number | boolean;
  danh_gia_id?: number | null;
  danh_gia_so_sao?: number | null;
  danh_gia_noi_dung?: string | null;
  chi_tiet_dich_vu?: Array<{
    ma_dich_vu: number;
    ten_dich_vu: string;
    don_vi_tinh?: string;
    so_luong: number;
    don_gia?: number;
    tongtien_dichvu: number;
  }>;
}

// Interface Mặt hàng Dịch vụ
export interface IDichVuItem {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
}

// Interface Dữ liệu trả về từ Cổng thanh toán PayOS (MB Bank VietQR)
import { BankSelectDropdown, toUpperCaseNoAccents, getSportTheme, calculateMinutesBetween, formatDateDMY, formatCurrency, getLocalDateString, addMinutesToTime } from '../../../hooks/pages/useHistoryPage';
import type { HistoryPageCtx } from '../../../hooks/pages/useHistoryPage';

export default function HistoryExchangeModals({ ctx }: { ctx: HistoryPageCtx }) {
  const {
    realBankList,
    exchangeModalOrder,
    exchangePitchList,
    exchangeBookedList,
    exchangeSelectedDate,
    exchangeSelectedPitchId,
    exchangeSelectedSlot,
    exchangeReason,
    setExchangeReason,
    exchangePreviewData,
    exchangeLoadingPreview,
    exchangeSubmitting,
    exchangeModalError,
    setExchangeModalError,
    lockedSlots,
    myLockedExchangeSlots,
    exchangeCategoryList,
    exchangeSelectedCategory,
    setExchangeSelectedCategory,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    categoryDropdownRef,
    isScheduleMatrixModalOpen,
    setIsScheduleMatrixModalOpen,
    isExchangeAccountModalOpen,
    setIsExchangeAccountModalOpen,
    matrixFilterPitchId,
    setMatrixFilterPitchId,
    matrixOnlyAvailable,
    setMatrixOnlyAvailable,
    matrixPickedPitch,
    matrixPickedStartSlot,
    matrixPickedDuration,
    currentCategoryPitches,
    displayedPitchesInMatrix,
    displayedSlotsInMatrix,
    exchangeRefundBankName,
    setExchangeRefundBankName,
    exchangeRefundBankAccount,
    setExchangeRefundBankAccount,
    exchangeRefundAccountHolder,
    setExchangeRefundAccountHolder,
    handleCloseExchangeModal,
    handleProceedToAccountStep,
    handleDateChangeExchange,
    isNextSlotAvailable,
    isDurationValidForPickedSlot,
    handleSlotClickInMatrix,
    handleSelectDurationInMatrix,
    handleCloseScheduleMatrixModal,
    handleConfirmMatrixSelection,
    handleConfirmExchangeOrder,
    isDarkMode,
    setToastMessage,
  } = ctx;

  return (
    <>
      {exchangeModalOrder && !isExchangeAccountModalOpen && (
        <div
          onClick={handleCloseExchangeModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-2xl sm:rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh] sm:max-h-[92vh] my-auto transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {/* Header */}
            <div className={`px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b flex items-center justify-between shrink-0 transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <div className="p-1.5 sm:p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shrink-0">
                  <ArrowLeftRight className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className={`font-extrabold text-xs sm:text-base truncate ${isDarkMode ? 'text-indigo-400' : 'text-indigo-900'}`}>
                    Đổi Sân & Dời Giờ Thi Đấu
                  </h3>
                  <p className={`text-[10px] sm:text-xs truncate font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Mã #{exchangeModalOrder.id} • {exchangeModalOrder.ten_san} ({formatDateDMY(exchangeModalOrder.ngay_da)} {exchangeModalOrder.gio_bat_dau} - {exchangeModalOrder.gio_ket_thuc})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseExchangeModal}
                disabled={exchangeSubmitting}
                className={`p-1.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isDarkMode ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-3 sm:p-5 overflow-y-auto space-y-3 sm:space-y-3.5 text-xs">
              {/* Alert thông báo lỗi trong modal (nếu có) */}
              {exchangeModalError && (
                <div className="p-2.5 sm:p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center justify-between gap-2 animate-shake">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span className="font-medium truncate">{exchangeModalError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExchangeModalError(null)}
                    className="p-1 rounded hover:bg-rose-500/20 text-rose-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Hướng dẫn & Thể lệ đổi sân (Gọn gàng, dễ nhìn trên mobile) */}
              <div className={`p-2.5 sm:p-3 rounded-xl border text-[11px] space-y-1 ${
                isDarkMode ? 'bg-indigo-950/20 border-indigo-500/30 text-indigo-200' : 'bg-indigo-50 border-indigo-200 text-indigo-900'
              }`}>
                <div className="font-bold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 text-[11px] sm:text-xs">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Quy định đổi sân (Tối thiểu trước giờ bắt đầu 30 phút):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-0.5 sm:gap-2 text-[10px] sm:text-[11px] opacity-90 pl-1">
                  <div>• Sân mới giá thấp hơn: <strong>Hoàn lại tiền thừa</strong> (Tiền mặt / Chuyển khoản).</div>
                  <div>• Sân mới giá cao hơn: <strong>Bù phần cọc thiếu</strong> (nếu đơn chưa đủ cọc 30%).</div>
                </div>
              </div>

              {/* Phần 1: Chọn Sân mới */}
              <div className={`p-3 sm:p-4 rounded-2xl border space-y-3 ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-300 shadow-xs'
              }`}>
                <div className={`font-bold uppercase tracking-wider text-xs flex items-center gap-1.5 ${
                  isDarkMode ? 'text-indigo-400' : 'text-indigo-900'
                }`}>
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>1. Chọn Sân Mới</span>
                </div>

                <div className="w-full">
                  {/* Bộ Lọc Các Loại Sân (Chọn Môn Thể Thao Để Mở Ma Trận Lịch Sân Trực Tuyến) */}
                  <div className="space-y-1">
                    <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                      Sân mới:
                    </label>
                    <div className="relative" ref={categoryDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                          isDarkMode
                            ? 'bg-slate-900 border-slate-700 text-white hover:border-indigo-500'
                            : 'bg-white border-slate-300 text-slate-950 hover:border-indigo-600 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="text-base">
                            {exchangeSelectedCategory ? getSportTheme(exchangeSelectedCategory.ten_loai, exchangeSelectedCategory.mo_ta, exchangeSelectedCategory.icon).icon : '⚽'}
                          </span>
                          <span className="truncate">
                            {exchangeSelectedCategory ? exchangeSelectedCategory.ten_loai : 'Chọn loại sân muốn đặt...'}
                          </span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>

                      {/* Dropdown danh sách các loại sân */}
                      {isCategoryDropdownOpen && (
                        <div className={`absolute top-full left-0 right-0 mt-1 rounded-2xl border shadow-2xl z-30 p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 max-h-60 overflow-y-auto ${
                          isDarkMode ? 'bg-slate-900 border-slate-700 text-white shadow-slate-950/80' : 'bg-white border-slate-200 text-slate-900'
                        }`}>
                          {exchangeCategoryList.map((cat) => {
                            const theme = getSportTheme(cat.ten_loai, cat.mo_ta, cat.icon);
                            const isSelected = exchangeSelectedCategory?.id === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setExchangeSelectedCategory(cat);
                                  setIsCategoryDropdownOpen(false);
                                  setMatrixFilterPitchId('ALL');
                                  setIsScheduleMatrixModalOpen(true);
                                }}
                                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer mb-0.5 ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : isDarkMode
                                    ? 'hover:bg-slate-800 text-slate-200'
                                    : 'hover:bg-slate-100 text-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  <span className="text-base shrink-0">{theme.icon}</span>
                                  <span className="font-bold text-xs">{cat.ten_loai}</span>
                                </div>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-white shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* VỊ TRÍ HIỂN THỊ THÔNG TIN SÂN & GIỜ MỚI ĐÃ CHỌN HOẶC NÚT MỞ BẢNG LỊCH SÂN */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <label className={`block text-[11px] font-bold ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-800'
                    }`}>
                      Khung giờ mới:
                    </label>
                    {exchangeSelectedPitchId && exchangeSelectedSlot && (
                      <button
                        type="button"
                        onClick={() => {
                          const matchPitch = exchangePitchList.find((p) => p.id === exchangeSelectedPitchId);
                          if (matchPitch) {
                            const cat = exchangeCategoryList.find((c) => c.id === matchPitch.ma_loai_san);
                            if (cat) setExchangeSelectedCategory(cat);
                          }
                          setIsScheduleMatrixModalOpen(true);
                        }}
                        className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 underline cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Đổi sân / Chọn lại</span>
                      </button>
                    )}
                  </div>

                  {exchangeSelectedPitchId && exchangeSelectedSlot ? (
                    // THẺ HIỂN THỊ SÂN & KHUNG GIỜ MỚI ĐÃ CHỌN XONG
                    (() => {
                      const selectedPitch = exchangePitchList.find((p) => p.id === exchangeSelectedPitchId);
                      const theme = getSportTheme(selectedPitch?.ten_loai || '');
                      const dur = calculateMinutesBetween(exchangeSelectedSlot.gio_bat_dau, exchangeSelectedSlot.gio_ket_thuc);
                      const pitchPrice = (selectedPitch?.don_gia_phut || 0) * dur;

                      return (
                        <div className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
                          isDarkMode
                            ? 'bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-900 border-indigo-500/40 shadow-lg shadow-indigo-950/40'
                            : 'bg-gradient-to-br from-indigo-50 via-white to-cyan-50 border-indigo-300 shadow-sm'
                        }`}>
                          <div className="flex items-center justify-between gap-2 border-b pb-2.5 mb-2.5 border-slate-700/40">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="text-2xl shrink-0">{theme.icon}</span>
                              <div className="min-w-0">
                                <h4 className={`font-black text-sm sm:text-base truncate ${isDarkMode ? 'text-indigo-400' : 'text-indigo-950'}`}>
                                  {selectedPitch?.ten_san || 'Sân Mới'}
                                </h4>
                                <p className={`text-[11px] font-semibold truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {selectedPitch?.ten_loai || 'Sân thể thao'} • {formatCurrency((selectedPitch?.don_gia_phut || 0) * 60)}/h
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const matchPitch = exchangePitchList.find((p) => p.id === exchangeSelectedPitchId);
                                if (matchPitch) {
                                  const cat = exchangeCategoryList.find((c) => c.id === matchPitch.ma_loai_san);
                                  if (cat) setExchangeSelectedCategory(cat);
                                }
                                setIsScheduleMatrixModalOpen(true);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-400 font-bold text-xs transition-all cursor-pointer shrink-0"
                            >
                              Chọn lại
                            </button>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-slate-900/80 border border-slate-800' : 'bg-white border border-slate-200 shadow-xs'}`}>
                              <span className={`text-[10px] block font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Ngày mới:</span>
                              <strong className={`text-xs font-black ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>
                                {formatDateDMY(exchangeSelectedDate)}
                              </strong>
                            </div>
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-slate-900/80 border border-slate-800' : 'bg-white border border-slate-200 shadow-xs'}`}>
                              <span className={`text-[10px] block font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Thời gian sử dụng:</span>
                              <strong className={`text-xs font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                {exchangeSelectedSlot.gio_bat_dau.slice(0, 5)} - {exchangeSelectedSlot.gio_ket_thuc.slice(0, 5)}
                              </strong>
                            </div>
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-slate-900/80 border border-slate-800' : 'bg-white border border-slate-200 shadow-xs'}`}>
                              <span className={`text-[10px] block font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Thời gian đặt:</span>
                              <strong className={`text-xs font-black ${isDarkMode ? 'text-cyan-400' : 'text-cyan-700'}`}>
                                {dur >= 60 ? `${Math.floor(dur / 60)}h${dur % 60 ? (dur % 60) + 'p' : ''}` : `${dur}p`} ({dur} phút)
                              </strong>
                            </div>
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-slate-900/80 border border-slate-800' : 'bg-white border border-slate-200 shadow-xs'}`}>
                              <span className={`text-[10px] block font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Giá sân mới:</span>
                              <strong className={`text-xs font-black ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                {formatCurrency(pitchPrice)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    // CHƯA CHỌN: HỘP GỢI Ý MỞ BẢNG LỊCH SÂN TRỰC TUYẾN
                    <div className={`p-5 sm:p-6 rounded-2xl border border-dashed text-center space-y-2.5 transition-all ${
                      isDarkMode ? 'border-slate-700 bg-slate-950/40 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-600'
                    }`}>
                      <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto text-xl shadow-inner">
                        <CalendarClock className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-xs sm:text-sm text-slate-200 dark:text-slate-100">
                          Chưa chọn sân và khung giờ mới
                        </h4>
                        <p className="text-[11px] text-slate-400 max-w-md mx-auto mt-0.5">
                          Vui lòng bấm vào nút chọn loại sân ở phía trên hoặc nút bên dưới để mở bảng lịch sân trực tuyến và chọn khung giờ sử dụng.
                        </p>
                      </div>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!exchangeSelectedCategory && exchangeCategoryList.length > 0) {
                              setExchangeSelectedCategory(exchangeCategoryList[0]);
                            }
                            setIsScheduleMatrixModalOpen(true);
                          }}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/30 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer inline-flex items-center gap-2"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Mở Bảng Lịch Sân Trực Tuyến & Chọn Giờ</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Loading khi đang tính toán chênh lệch */}
              {exchangeLoadingPreview && (
                <div className="p-4 sm:p-6 rounded-2xl border flex items-center justify-center gap-2 text-indigo-500 font-bold text-xs sm:text-sm">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  <span>Đang tính toán chênh lệch giá và kiểm tra khung giờ...</span>
                </div>
              )}

              {/* Phần 2: Bảng So Sánh Giá Tiền & Xử Lý Chênh Lệch (Khi đã tính toán xong) */}
              {exchangePreviewData && !exchangeLoadingPreview && (
                <div className="space-y-3 animate-fade-in">
                  <div className={`font-bold uppercase tracking-wider text-xs flex items-center gap-1.5 ${
                    isDarkMode ? 'text-indigo-400' : 'text-indigo-900'
                  }`}>
                    <Receipt className="w-3.5 h-3.5 text-indigo-500" />
                    <span>2. So Sánh Đơn Đặt & Tính Toán Chênh Lệch</span>
                  </div>

                  {/* THIẾT KẾ 2 KHUNG 2 BÊN RÕ RÀNG TRÊN CẢ ĐIỆN THOẠI & MÁY TÍNH */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-3">
                    {/* KHUNG TRÁI: Sân Hiện Tại */}
                    <div className={`p-2.5 sm:p-3.5 rounded-2xl border flex flex-col justify-between ${
                      isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-white border-slate-300 shadow-xs'
                    }`}>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'
                          }`}>
                            Sân Hiện Tại
                          </span>
                        </div>
                        <div className={`font-black text-xs sm:text-sm truncate ${
                          isDarkMode ? 'text-cyan-400' : 'text-cyan-800'
                        }`}>
                          {exchangePreviewData.ten_san_cu}
                        </div>
                        <div className={`text-[10px] sm:text-[11px] font-semibold mt-0.5 ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-800'
                        }`}>
                          <div>{formatDateDMY(exchangePreviewData.ngay_da_cu)}</div>
                          <div className="font-mono font-bold text-indigo-600 dark:text-cyan-300">
                            {exchangePreviewData.gio_bat_dau_cu} - {exchangePreviewData.gio_ket_thuc_cu}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 mt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-[10px] sm:text-xs">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                          <span className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Tiền sân cũ:</span>
                          <span className="font-extrabold font-mono text-slate-950 dark:text-white text-[11px] sm:text-xs">
                            {formatCurrency(exchangePreviewData.tien_san_cu)}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                          <span className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Đã trả:</span>
                          <span className={`font-black font-mono text-[11px] sm:text-xs ${
                            isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                          }`}>
                            {formatCurrency(exchangePreviewData.da_thanh_toan_cu)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* KHUNG PHẢI: Sân Mới Muốn Đổi */}
                    <div className={`p-2.5 sm:p-3.5 rounded-2xl border flex flex-col justify-between ${
                      isDarkMode ? 'bg-indigo-950/30 border-indigo-500/40' : 'bg-indigo-50/90 border-indigo-300 shadow-xs'
                    }`}>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            isDarkMode ? 'bg-indigo-900/60 text-indigo-300' : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            Sân Mới Đổi
                          </span>
                        </div>
                        <div className={`font-black text-xs sm:text-sm truncate ${
                          isDarkMode ? 'text-indigo-300' : 'text-indigo-950'
                        }`}>
                          {exchangePreviewData.ten_san_moi}
                        </div>
                        <div className={`text-[10px] sm:text-[11px] font-semibold mt-0.5 ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-800'
                        }`}>
                          <div>{formatDateDMY(exchangePreviewData.ngay_da_moi)}</div>
                          <div className="font-mono font-bold text-indigo-600 dark:text-cyan-300">
                            {exchangePreviewData.gio_bat_dau_moi} - {exchangePreviewData.gio_ket_thuc_moi}
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 mt-2 border-t border-indigo-200 dark:border-indigo-500/20 space-y-1 text-[10px] sm:text-xs">
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                          <span className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Giá sân mới:</span>
                          <span className={`font-black font-mono text-[11px] sm:text-xs ${
                            isDarkMode ? 'text-indigo-300' : 'text-indigo-950'
                          }`}>
                            {formatCurrency(exchangePreviewData.tien_san_moi)}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center">
                          <span className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Cọc tối thiểu:</span>
                          <span className={`font-black font-mono text-[11px] sm:text-xs ${
                            isDarkMode ? 'text-amber-400' : 'text-amber-800'
                          }`}>
                            {formatCurrency(exchangePreviewData.tien_coc_san_moi)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* KẾT QUẢ CHÊNH LỆCH THEO THỂ LỆ QUY ĐỊNH */}
                  {/* Trường hợp 1: Sân mới GIÁ THẤP HƠN -> Hoàn tiền thừa */}
                  {exchangePreviewData.tien_thua > 0 && (
                    <div className={`p-3 sm:p-4 rounded-2xl border space-y-2 ${
                      isDarkMode ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-emerald-50/90 border-emerald-400 shadow-xs'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className={`font-extrabold text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-950'}`}>
                            Sân mới giá thấp hơn sân cũ
                          </span>
                        </div>
                        <span className={`text-xs sm:text-sm font-extrabold font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-800'}`}>
                          +{formatCurrency(exchangePreviewData.tien_thua)} (Thừa)
                        </span>
                      </div>
                      <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-800 font-medium'}`}>
                        Số tiền thừa của bạn là <strong className="text-emerald-700 dark:text-emerald-400 font-bold">{formatCurrency(exchangePreviewData.tien_thua)}</strong>.
                      </p>
                      <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        <span>Bấm nút &ldquo;Tiếp tục&rdquo; bên dưới để điền thông tin tài khoản nhận lại tiền thừa (hoặc nhận tiền mặt).</span>
                      </div>
                    </div>
                  )}

                  {/* Trường hợp 2: Sân mới GIÁ CAO HƠN nhưng ĐỦ CỌC 30% (Được đổi ngay) */}
                  {exchangePreviewData.tien_thua === 0 && exchangePreviewData.duoc_doi_ngay && (
                    <div className={`p-3 sm:p-4 rounded-2xl border space-y-2 ${
                      isDarkMode ? 'bg-indigo-950/30 border-indigo-500/40 text-indigo-200' : 'bg-indigo-50/90 border-indigo-300 shadow-xs text-indigo-950'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className={`font-extrabold text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-950'}`}>
                            Đủ điều kiện đổi sân ngay!
                          </span>
                        </div>
                        <span className={`text-xs sm:text-sm font-extrabold font-mono ${isDarkMode ? 'text-amber-400' : 'text-amber-800'}`}>
                          Còn thiếu: {formatCurrency(exchangePreviewData.tien_con_thieu)}
                        </span>
                      </div>
                      <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-900 font-medium'}`}>
                        Tiền bạn đã thanh toán ở đơn cũ (<strong className="font-bold">{formatCurrency(exchangePreviewData.da_thanh_toan_cu)}</strong>) đã <strong className="font-bold text-emerald-600 dark:text-emerald-400">đạt mức cọc 30%</strong> của sân mới ({formatCurrency(exchangePreviewData.tien_coc_san_moi)}).
                        <br />
                        👉 <strong className="font-extrabold">Bạn được đổi sân ngay lập tức không cần chuyển thêm tiền cọc!</strong> Bấm &ldquo;Tiếp tục&rdquo; để chọn thanh toán tại quầy hoặc qua VietQR.
                      </p>
                    </div>
                  )}

                  {/* Trường hợp 3: Sân mới GIÁ CAO HƠN và CHƯA ĐỦ CỌC 30% (Cần bù cọc mới được đổi) */}
                  {exchangePreviewData.tien_thua === 0 && !exchangePreviewData.duoc_doi_ngay && (
                    <div className={`p-3 sm:p-4 rounded-2xl border space-y-2 ${
                      isDarkMode ? 'bg-amber-950/40 border-amber-500/50 text-amber-200' : 'bg-amber-50/90 border-amber-400 shadow-xs text-amber-950'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className={`font-extrabold text-xs ${isDarkMode ? 'text-amber-400' : 'text-amber-950'}`}>
                            Cần thanh toán bù tiền cọc để đổi
                          </span>
                        </div>
                        <span className={`text-xs sm:text-sm font-extrabold font-mono ${isDarkMode ? 'text-rose-400' : 'text-rose-700'}`}>
                          Cần bù cọc: {formatCurrency(exchangePreviewData.can_bu_coc)}
                        </span>
                      </div>
                      <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-900 font-medium'}`}>
                        Mức cọc 30% sân mới là <strong className="font-bold">{formatCurrency(exchangePreviewData.tien_coc_san_moi)}</strong>, tiền cọc đơn cũ là <strong className="font-bold">{formatCurrency(exchangePreviewData.da_thanh_toan_cu)}</strong>.
                        <br />
                        Bấm &ldquo;Tiếp tục&rdquo; để thanh toán phần bù cọc (<strong className="text-rose-600 dark:text-rose-400 font-bold">{formatCurrency(exchangePreviewData.can_bu_coc)}</strong>) qua VietQR.
                      </p>
                    </div>
                  )}

                  {/* Lý do đổi */}
                  <div className="space-y-1 pt-0.5">
                    <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                      Lý do đổi sân (tùy chọn):
                    </label>
                    <select
                      value={exchangeReason}
                      onChange={(e) => setExchangeReason(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none transition-all ${
                        isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-950'
                      }`}
                    >
                      <option value="Thay đổi lịch thi đấu">Thay đổi lịch thi đấu</option>
                      <option value="Muốn đổi sang sân lớn hơn / nhỏ hơn">Muốn đổi sang sân lớn hơn / nhỏ hơn</option>
                      <option value="Trùng lịch với đội bóng khác">Trùng lịch với đội bóng khác</option>
                      <option value="Đổi giờ do thời tiết">Đổi giờ do thời tiết</option>
                      <option value="Lý do cá nhân khác">Lý do cá nhân khác</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal 1: Nút Tiếp tục chuyển sang Modal điền tài khoản / thanh toán */}
            <div className={`p-3 sm:p-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
            }`}>
              <button
                type="button"
                onClick={handleCloseExchangeModal}
                disabled={exchangeSubmitting}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer text-center order-last sm:order-first ${
                  isDarkMode ? 'border-slate-800 text-slate-400 hover:text-white' : 'border-slate-300 text-slate-600 hover:text-slate-900'
                }`}
              >
                Đóng
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {exchangePreviewData ? (
                  <button
                    type="button"
                    onClick={handleProceedToAccountStep}
                    disabled={exchangeSubmitting || exchangeLoadingPreview}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/25 active:scale-95 transition-all"
                  >
                    <span>Tiếp tục</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={true}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-700"
                  >
                    <span>Tiếp tục</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL MỚI: BƯỚC 3 - ĐIỀN THÔNG TIN TÀI KHOẢN NGÂN HÀNG & THANH TOÁN ĐỔI SÂN */}
      {/* ========================================================================= */}
      {isExchangeAccountModalOpen && exchangeModalOrder && exchangePreviewData && (
        <div
          onClick={() => setIsExchangeAccountModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`border rounded-2xl sm:rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh] sm:max-h-[90vh] my-auto transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Header Modal 3 */}
            <div className={`px-4 sm:px-6 py-3 sm:py-3.5 border-b flex items-center justify-between shrink-0 transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 shrink-0">
                  <Landmark className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-500" />
                </div>
                <div className="min-w-0">
                  <h3 className={`font-extrabold text-xs sm:text-base truncate ${isDarkMode ? 'text-indigo-400' : 'text-indigo-900'}`}>
                    {exchangePreviewData.tien_thua > 0
                      ? 'Thông Tin Nhận Tiền Thừa & Đổi Sân'
                      : !exchangePreviewData.duoc_doi_ngay && exchangePreviewData.can_bu_coc > 0
                      ? 'Thanh Toán Bù Cọc & Xác Nhận Đổi Sân'
                      : 'Xác Nhận Đổi Sân & Thanh Toán'}
                  </h3>
                  <p className={`text-[10px] sm:text-xs truncate font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    Mã #{exchangeModalOrder.id} • {exchangePreviewData.ten_san_moi} ({formatDateDMY(exchangePreviewData.ngay_da_moi)} {exchangePreviewData.gio_bat_dau_moi} - {exchangePreviewData.gio_ket_thuc_moi})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExchangeAccountModalOpen(false)}
                disabled={exchangeSubmitting}
                className={`p-1.5 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  isDarkMode ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                }`}
                title="Quay lại"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body Modal 3 */}
            <div className="p-3 sm:p-5 overflow-y-auto space-y-3.5 text-xs">
              {/* Alert thông báo lỗi (nếu có) */}
              {exchangeModalError && (
                <div className="p-2.5 sm:p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs flex items-center justify-between gap-2 animate-shake">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                    <span className="font-medium truncate">{exchangeModalError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setExchangeModalError(null)}
                    className="p-1 rounded hover:bg-rose-500/20 text-rose-300 shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Thẻ tóm tắt đơn đổi */}
              <div className={`p-3 sm:p-3.5 rounded-2xl border space-y-2 ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className={isDarkMode ? 'text-slate-400 font-semibold' : 'text-slate-600 font-bold'}>Đơn cũ:</span>
                  <span className={`font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{exchangePreviewData.ten_san_cu} ({formatCurrency(exchangePreviewData.tien_san_cu)}) - Đã trả: <strong className={isDarkMode ? 'text-emerald-400 font-black' : 'text-emerald-700 font-black'}>{formatCurrency(exchangePreviewData.da_thanh_toan_cu)}</strong></span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className={isDarkMode ? 'text-slate-400 font-semibold' : 'text-slate-600 font-bold'}>Sân mới:</span>
                  <span className={`font-bold ${isDarkMode ? 'text-indigo-400' : 'text-indigo-950'}`}>{exchangePreviewData.ten_san_moi} ({formatDateDMY(exchangePreviewData.ngay_da_moi)} {exchangePreviewData.gio_bat_dau_moi} - {exchangePreviewData.gio_ket_thuc_moi}) - Giá: <strong className={isDarkMode ? 'text-amber-400 font-black' : 'text-amber-700 font-black'}>{formatCurrency(exchangePreviewData.tien_san_moi)}</strong></span>
                </div>
              </div>

              {/* TRƯỜNG HỢP 1: SÂN MỚI GIÁ THẤP HƠN -> ĐIỀN THÔNG TIN TÀI KHOẢN NGÂN HÀNG HOẶC TIỀN MẶT */}
              {exchangePreviewData.tien_thua > 0 && (
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3.5 ${
                  isDarkMode ? 'bg-emerald-950/20 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-300'
                }`}>
                  <div className="flex items-center justify-between border-b pb-2.5 border-emerald-500/20">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-extrabold text-xs text-emerald-600 dark:text-emerald-400">
                        Số tiền thừa hoàn lại cho quý khách:
                      </span>
                    </div>
                    <span className="text-sm sm:text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(exchangePreviewData.tien_thua)}
                    </span>
                  </div>

                  {/* Lựa chọn phương thức hoàn tiền */}
                  <div className="space-y-2">
                    <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                      Chọn hình thức nhận lại tiền thừa:
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (exchangeRefundBankName === 'Nhận tiền mặt tại quầy') {
                            setExchangeRefundBankName(realBankList[0]?.shortName || 'Vietcombank');
                          }
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          exchangeRefundBankName !== 'Nhận tiền mặt tại quầy'
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/30'
                            : isDarkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <Landmark className="w-4 h-4 shrink-0" />
                        <span>Tài khoản ngân hàng</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExchangeRefundBankName('Nhận tiền mặt tại quầy')}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          exchangeRefundBankName === 'Nhận tiền mặt tại quầy'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/30'
                            : isDarkMode
                            ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-600'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <DollarSign className="w-4 h-4 shrink-0" />
                        <span>Tiền mặt tại quầy</span>
                      </button>
                    </div>
                  </div>

                  {/* FORM ĐIỀN THÔNG TIN TÀI KHOẢN NGÂN HÀNG (KHI CHỌN NGÂN HÀNG) */}
                  {exchangeRefundBankName !== 'Nhận tiền mặt tại quầy' ? (
                    <div className="space-y-3 pt-1 border-t border-emerald-500/20 animate-fade-in">
                      <div className="space-y-1">
                        <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                          Ngân hàng thụ hưởng: <span className="text-rose-500 font-bold">*</span>
                        </label>
                        <BankSelectDropdown
                          value={exchangeRefundBankName}
                          onChange={(val) => {
                            setExchangeRefundBankName(val);
                            if (exchangeModalError) setExchangeModalError(null);
                          }}
                          banks={realBankList}
                          isDarkMode={isDarkMode}
                          showCashOption={false}
                          placeholder="Chọn ngân hàng thụ hưởng..."
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                            Số tài khoản: <span className="text-rose-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            value={exchangeRefundBankAccount}
                            onChange={(e) => {
                              setExchangeRefundBankAccount(e.target.value.replace(/[^0-9a-zA-Z]/g, ''));
                              if (exchangeModalError) setExchangeModalError(null);
                            }}
                            placeholder="Nhập số tài khoản..."
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-mono font-bold outline-none transition-all ${
                              isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:border-indigo-500' : 'bg-white border-slate-300 text-slate-950 focus:border-indigo-600'
                            }`}
                          />
                        </div>

                        <div className="space-y-1">
                          <label className={`block text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                            Tên chủ tài khoản: <span className="text-rose-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            value={exchangeRefundAccountHolder}
                            onChange={(e) => {
                              setExchangeRefundAccountHolder(toUpperCaseNoAccents(e.target.value));
                              if (exchangeModalError) setExchangeModalError(null);
                            }}
                            placeholder="NGUYEN VAN A..."
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-extrabold outline-none uppercase transition-all ${
                              isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:border-indigo-500' : 'bg-white border-slate-300 text-slate-950 focus:border-indigo-600'
                            }`}
                          />
                        </div>
                      </div>

                      <p className={`text-[10px] italic font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        💡 Kế toán sẽ đối soát và chuyển khoản hoàn tiền thừa ({formatCurrency(exchangePreviewData.tien_thua)}) vào số tài khoản trên trong vòng 24h làm việc.
                      </p>
                    </div>
                  ) : (
                    // THÔNG BÁO KHI CHỌN TIỀN MẶT
                    <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                      isDarkMode ? 'bg-slate-900/80 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-800'
                    }`}>
                      <div className="font-bold flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                        <span>Nhận tiền mặt tại quầy</span>
                      </div>
                      <p className={`text-[11px] leading-relaxed font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                        Quý khách vui lòng liên hệ nhân viên thu ngân khi đến sân thi đấu để nhận lại trực tiếp số tiền thừa <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-800 font-bold'}>{formatCurrency(exchangePreviewData.tien_thua)}</strong> bằng tiền mặt.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TRƯỜNG HỢP 2: SÂN MỚI GIÁ CAO HƠN & CHƯA ĐỦ CỌC 30% */}
              {exchangePreviewData.tien_thua === 0 && !exchangePreviewData.duoc_doi_ngay && (
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${
                  isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-200' : 'bg-amber-50/90 border-amber-400 text-amber-950'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="font-bold text-xs">Cần thanh toán bù cọc để hoàn tất:</span>
                    </div>
                    <span className="text-sm sm:text-base font-black font-mono text-rose-500">
                      {formatCurrency(exchangePreviewData.can_bu_coc)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">
                    Sân mới có mức cọc 30% là <strong>{formatCurrency(exchangePreviewData.tien_coc_san_moi)}</strong>. Số tiền bạn đã thanh toán ở đơn cũ là <strong>{formatCurrency(exchangePreviewData.da_thanh_toan_cu)}</strong>.
                    <br />
                    Vui lòng bấm nút thanh toán bù cọc bên dưới để tạo mã VietQR PayOS quét mã ngân hàng hoàn tất đổi sân.
                  </p>
                </div>
              )}

              {/* TRƯỜNG HỢP 3: SÂN MỚI GIÁ CAO HƠN NHƯNG ĐÃ ĐỦ CỌC 30% */}
              {exchangePreviewData.tien_thua === 0 && exchangePreviewData.duoc_doi_ngay && exchangePreviewData.tien_con_thieu > 0 && (
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${
                  isDarkMode ? 'bg-indigo-950/30 border-indigo-500/40 text-indigo-200' : 'bg-indigo-50/90 border-indigo-300 text-indigo-950'
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-bold text-xs text-emerald-500">Đủ điều kiện đổi sân ngay!</span>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold font-mono text-amber-400">
                      Còn thiếu: {formatCurrency(exchangePreviewData.tien_con_thieu)}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">
                    Tiền cọc đơn cũ đã đạt mức tối thiểu 30% sân mới. Bạn được đổi sân ngay không cần thanh toán thêm cọc!
                    <br />
                    Số tiền còn thiếu <strong>{formatCurrency(exchangePreviewData.tien_con_thieu)}</strong> bạn có thể chọn thanh toán nốt qua VietQR ngay bây giờ hoặc thanh toán tại quầy khi đến sân.
                  </p>
                </div>
              )}

              {/* TRƯỜNG HỢP 4: HAI SÂN BẰNG GIÁ */}
              {exchangePreviewData.tien_thua === 0 && exchangePreviewData.duoc_doi_ngay && exchangePreviewData.tien_con_thieu === 0 && (
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-2 ${
                  isDarkMode ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-200' : 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                }`}>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="font-bold text-xs">Giá hai sân bằng nhau</span>
                  </div>
                  <p className="text-xs opacity-90">
                    Sân mới và sân cũ có cùng mức giá ({formatCurrency(exchangePreviewData.tien_san_moi)}). Đổi sân miễn phí, không phát sinh chi phí chênh lệch.
                  </p>
                </div>
              )}
            </div>

            {/* Footer Modal 3 */}
            <div className={`p-3 sm:p-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0 transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
            }`}>
              <button
                type="button"
                onClick={() => setIsExchangeAccountModalOpen(false)}
                disabled={exchangeSubmitting}
                className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 order-last sm:order-first ${
                  isDarkMode ? 'border-slate-800 text-slate-400 hover:text-white' : 'border-slate-300 text-slate-600 hover:text-slate-900'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Quay lại</span>
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                {/* Nút bù cọc qua VietQR */}
                {!exchangePreviewData.duoc_doi_ngay && exchangePreviewData.can_bu_coc > 0 && (
                  <button
                    type="button"
                    onClick={() => handleConfirmExchangeOrder(true)}
                    disabled={exchangeSubmitting}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/20 active:scale-95"
                  >
                    <QrCode className="w-4 h-4 shrink-0" />
                    <span>Thanh toán bù cọc ({formatCurrency(exchangePreviewData.can_bu_coc)}) VietQR</span>
                  </button>
                )}

                {/* Nút thanh toán nốt qua VietQR nếu khách muốn */}
                {exchangePreviewData.duoc_doi_ngay && exchangePreviewData.tien_con_thieu > 0 && (
                  <button
                    type="button"
                    onClick={() => handleConfirmExchangeOrder(true)}
                    disabled={exchangeSubmitting}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <QrCode className="w-3.5 h-3.5 shrink-0" />
                    <span>Thanh toán nốt ({formatCurrency(exchangePreviewData.tien_con_thieu)}) VietQR</span>
                  </button>
                )}

                {/* Nút xác nhận đổi sân (khi được đổi ngay hoặc hoàn tiền thừa) */}
                {exchangePreviewData.duoc_doi_ngay && (
                  <button
                    type="button"
                    onClick={() => handleConfirmExchangeOrder(false)}
                    disabled={exchangeSubmitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/25 active:scale-95 transition-all"
                  >
                    {exchangeSubmitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>Đang xử lý đổi sân...</span>
                      </>
                    ) : (
                      <>
                        <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                        {exchangePreviewData.tien_thua > 0 ? (
                          <span>Xác Nhận Đổi Sân (Hoàn {formatCurrency(exchangePreviewData.tien_thua)})</span>
                        ) : exchangePreviewData.tien_con_thieu > 0 ? (
                          <span>Xác Nhận Đổi Sân (Trả {formatCurrency(exchangePreviewData.tien_con_thieu)} tại quầy)</span>
                        ) : (
                          <span>Xác Nhận Đổi Sân</span>
                        )}
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: MA TRẬN LỊCH SÂN TRỰC TUYẾN (CHUẨN TRANG CHỦ ONLINE BOOKING) */}
      {/* ========================================================================= */}
      {isScheduleMatrixModalOpen && exchangeSelectedCategory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-hidden"
          onClick={handleCloseScheduleMatrixModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 ${
              isDarkMode ? 'bg-slate-900 border-slate-700 text-white shadow-slate-950/80' : 'bg-white border-slate-300 text-slate-950 shadow-2xl'
            }`}
          >
            {/* 1. Header (Gọn gàng, chỉ hiện tên loại sân) */}
            <div className={`p-3 sm:px-5 sm:py-3.5 border-b flex items-center justify-between gap-3 shrink-0 ${
              isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center text-xl shrink-0 shadow-inner">
                  {getSportTheme(exchangeSelectedCategory.ten_loai, exchangeSelectedCategory.mo_ta, exchangeSelectedCategory.icon).icon}
                </div>
                <div className="min-w-0">
                  <h3 className={`font-black text-sm sm:text-base truncate ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>
                    {exchangeSelectedCategory.ten_loai} • Chọn Khung Giờ Mới
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseScheduleMatrixModal}
                className={`p-2 rounded-2xl border transition-all cursor-pointer hover:scale-105 active:scale-95 shrink-0 ${
                  isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white' : 'border-slate-300 bg-white text-slate-600 hover:text-slate-900'
                }`}
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* 2. Bộ Lọc Ngày & Lọc Sân & Chỉ Hiện Ca Trống */}
            <div className={`px-3 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${
              isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100/90 border-slate-200'
            }`}>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] font-extrabold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>Ngày:</span>
                  <input
                    type="date"
                    min={getLocalDateString(new Date())}
                    value={exchangeSelectedDate}
                    onChange={(e) => handleDateChangeExchange(e.target.value)}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold outline-none ${
                      isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <select
                  value={matrixFilterPitchId}
                  onChange={(e) => setMatrixFilterPitchId(e.target.value)}
                  className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold outline-none ${
                    isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="ALL">Tất Cả ({currentCategoryPitches.length} sân)</option>
                  {currentCategoryPitches.map((p) => (
                    <option key={p.id} value={String(p.id)}>{p.ten_san}</option>
                  ))}
                </select>

                <label className={`flex items-center gap-1.5 text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'} cursor-pointer select-none`}>
                  <input
                    type="checkbox"
                    checked={matrixOnlyAvailable}
                    onChange={(e) => setMatrixOnlyAvailable(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  <span>Chỉ hiện ca trống</span>
                </label>
              </div>

              {matrixPickedPitch && matrixPickedStartSlot && (
                <div className={`text-[11px] font-extrabold flex items-center gap-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Đang chọn: {matrixPickedPitch.ten_san} ({matrixPickedStartSlot.gio_bat_dau.slice(0, 5)} - {addMinutesToTime(matrixPickedStartSlot.gio_bat_dau, matrixPickedDuration)})</span>
                </div>
              )}
            </div>

            {/* 3. Thanh Chú Thích Trạng Thái */}
            <div className={`px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${
              isDarkMode ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-bold">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 border border-blue-400/60 shadow-xs" />
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}`}>Trống</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 border border-rose-400/60 shadow-xs" />
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}`}>Đã đặt</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 border border-amber-400/60 shadow-xs" />
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}`}>Người khác đang chọn</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 border border-emerald-400/60 shadow-xs" />
                  <span className={`text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}`}>Bạn đang chọn</span>
                </div>
              </div>
            </div>

            {/* 4. Bảng Ma Trận Lịch Sân (pt-0 để tiêu đề sát mí và không bị lướt đè) */}
            <div className="flex-1 overflow-auto px-2 sm:px-4 pb-2 sm:pb-4 pt-0 min-h-[280px] relative">
              {displayedPitchesInMatrix.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                  <p className="font-bold text-sm">Chưa có sân nào thuộc môn {exchangeSelectedCategory.ten_loai}!</p>
                </div>
              ) : (
                <div className="inline-block min-w-full align-middle">
                  <table className="w-full border-collapse text-center">
                    <thead className="sticky top-0 z-20 shadow-xs">
                      <tr>
                        <th className={`hidden md:table-cell sticky top-0 z-20 p-2.5 text-xs font-black uppercase tracking-wider border-b ${
                          isDarkMode ? 'bg-slate-900 text-slate-300 border-slate-800' : 'bg-slate-100 text-slate-800 border-slate-300'
                        } w-20`}>
                          Khung Giờ
                        </th>
                        {displayedPitchesInMatrix.map((pitch) => (
                          <th
                            key={pitch.id}
                            className={`sticky top-0 z-20 p-2 text-xs font-black border-b ${
                              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-300'
                            } min-w-[130px]`}
                          >
                            <div className="flex flex-col items-center gap-0.5">
                              <span className={`font-black text-xs sm:text-sm ${isDarkMode ? 'text-indigo-400' : 'text-indigo-900'}`}>
                                {pitch.ten_san}
                              </span>
                              <span className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                {formatCurrency(pitch.don_gia_phut * 60)}/h
                              </span>
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40">
                      {displayedSlotsInMatrix.length === 0 ? (
                        <tr>
                          <td colSpan={displayedPitchesInMatrix.length + 1} className="py-12 text-center text-slate-400">
                            <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2 opacity-80" />
                            <p className="font-bold text-xs sm:text-sm">Hiện không còn ca trống nào trong ngày {formatDateDMY(exchangeSelectedDate)}!</p>
                            <p className="text-[11px] text-slate-500 mt-1">Vui lòng bỏ chọn "Chỉ hiện ca trống" hoặc chọn một ngày khác.</p>
                          </td>
                        </tr>
                      ) : (
                        displayedSlotsInMatrix.map((slot, sIdx) => {
                        const slotStart = (slot.gio_bat_dau || '').slice(0, 5);
                        const slotEnd = (slot.gio_ket_thuc || '').slice(0, 5);
                        const startHour = parseInt(slotStart.split(':')[0], 10);
                        const slotLabel = slot.nhan_hien_thi || (!isNaN(startHour) ? `${startHour}h` : slotStart);

                        // Kiểm tra quá giờ hôm nay
                        const todayStr = getLocalDateString(new Date());
                        let isPast = false;
                        if (exchangeSelectedDate && exchangeSelectedDate < todayStr) {
                          isPast = true;
                        } else if (exchangeSelectedDate === todayStr) {
                          const now = new Date();
                          const [h, m] = slotStart.split(':').map(Number);
                          if (h < now.getHours() || (h === now.getHours() && (m || 0) <= now.getMinutes())) {
                            isPast = true;
                          }
                        }

                        return (
                          <tr key={sIdx} className={isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'}>
                            <td className={`hidden md:table-cell p-2 text-xs font-mono font-black border-r ${
                              isDarkMode ? 'text-slate-300 border-slate-800' : 'text-slate-800 border-slate-200'
                            }`}>
                              {slotStart}
                            </td>
                            {displayedPitchesInMatrix.map((pitch) => {
                              const slotKey = `${exchangeSelectedDate}_${pitch.id}_${slotStart}`;

                              // Kiểm tra Đã đặt
                              const isBooked = exchangeBookedList.some((b: any) => {
                                if (exchangeModalOrder && b.id === exchangeModalOrder.id) return false;
                                if (b.trang_thai === 'DA_HUY') return false;
                                if (b.ma_san !== pitch.id) return false;
                                const bStart = (b.gio_bat_dau || '').slice(0, 5);
                                const bEnd = (b.gio_ket_thuc || '').slice(0, 5);
                                return slotStart < bEnd && slotEnd > bStart;
                              });

                              // Kiểm tra Bạn đang chọn:
                              // Quy định: Nếu thời gian tiếp theo đang trống (không ai đặt, không ai chọn) -> Khóa 2 ô
                              // (dù chọn 1 tiếng hay 1 tiếng 30p thì vẫn khóa 2 ô nếu trống).
                              // Nếu ca tiếp theo không trống -> chỉ khóa 1 ô bắt đầu.
                              const pickedStart = matrixPickedPitch?.id === pitch.id && matrixPickedStartSlot ? matrixPickedStartSlot.gio_bat_dau.slice(0, 5) : '';
                              const pickedEnd = pickedStart ? addMinutesToTime(pickedStart, matrixPickedDuration) : '';
                              const nextSlotAfterPick = pickedStart ? addMinutesToTime(pickedStart, 60) : '';
                              const isNextSlotEmpty = pickedStart ? isNextSlotAvailable(pitch.id, nextSlotAfterPick) : false;

                              let isCoveredByPick = false;
                              if (pickedStart) {
                                if (isNextSlotEmpty) {
                                  // Trống cả 2 tiếng -> khóa cả 2 ô trên bảng (dù chọn 1 tiếng, 1h30 hay 2 tiếng)
                                  isCoveredByPick = (slotStart === pickedStart || slotStart === nextSlotAfterPick);
                                } else {
                                  // Chỉ trống 1 tiếng -> khóa 1 ô bắt đầu
                                  isCoveredByPick = (slotStart === pickedStart);
                                }
                              }

                              const isHeldByMe = isCoveredByPick || myLockedExchangeSlots.includes(slotKey);

                              // Kiểm tra Người khác đang chọn
                              const isLockedByOther = !isHeldByMe && lockedSlots.includes(slotKey);

                              if (matrixOnlyAvailable && (isBooked || isPast || isLockedByOther)) {
                                return (
                                  <td key={pitch.id} className="p-1.5 border-r border-slate-800/30">
                                    <span className="text-[10px] text-slate-500 italic">-</span>
                                  </td>
                                );
                              }

                              return (
                                <td key={pitch.id} className="p-1.5 border-r border-slate-800/30">
                                  {isBooked ? (
                                    <div
                                      title={`Khung giờ ${slotLabel} đã có người đặt`}
                                      className={`w-full h-8 sm:h-9 px-2 rounded-full font-bold text-xs flex items-center justify-center gap-1 select-none cursor-not-allowed border ${
                                        isDarkMode
                                          ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                                          : 'bg-rose-100 border-rose-300 text-rose-700 font-extrabold'
                                      }`}
                                    >
                                      <XCircle className="w-3 h-3 shrink-0" />
                                      <span className="truncate">{slotLabel} • Đã đặt</span>
                                    </div>
                                  ) : isPast ? (
                                    <div
                                      title={`Khung giờ ${slotLabel} đã qua`}
                                      className="w-full h-8 sm:h-9 px-2 rounded-full flex items-center justify-center select-none cursor-not-allowed text-xs font-semibold line-through border border-slate-800 bg-slate-900/30 text-slate-500 opacity-50"
                                    >
                                      <span>{slotLabel} (Đã qua)</span>
                                    </div>
                                  ) : isLockedByOther ? (
                                    <div
                                      title={`Khung giờ ${slotLabel} đang có người khác chọn`}
                                      onClick={() => {
                                        setToastMessage({
                                          type: 'info',
                                          text: `Khung giờ ${slotLabel} của ${pitch.ten_san} đang có người khác chọn!`
                                        });
                                      }}
                                      className="w-full h-8 sm:h-9 px-2 rounded-full bg-gradient-to-r from-orange-500 via-amber-600 to-orange-600 text-white font-black text-xs flex items-center justify-center gap-1 cursor-pointer select-none shadow-md"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                                      <span className="truncate">{slotLabel} • Đang chọn</span>
                                    </div>
                                  ) : isHeldByMe ? (
                                    /* Ô do chính bạn đang chọn (Đúng màu Xanh Ngọc Lục Bảo Emerald như Chú Thích, Chữ Đen Đậm Cực Kỳ Rõ Nét) */
                                    <div
                                      title={`Bạn đang chọn ca này (${pickedStart} - ${pickedEnd})`}
                                      className="w-full h-8 sm:h-9 px-2 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1 shadow-lg shadow-emerald-500/40 ring-2 ring-emerald-300 select-none animate-pulse"
                                    >
                                      <Lock className="w-3.5 h-3.5 text-slate-950 stroke-[2.5] shrink-0" />
                                      <span className="truncate">{slotLabel} • Bạn chọn</span>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleSlotClickInMatrix(pitch, slot)}
                                      title={`Bấm chọn ${slotLabel} (${slotStart}) sân ${pitch.ten_san}`}
                                      className="w-full h-8 sm:h-9 px-2 rounded-full bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs flex items-center justify-center shadow-md hover:scale-[1.03] active:scale-95 transition-all cursor-pointer border border-blue-400/30"
                                    >
                                      <span>{slotLabel}</span>
                                    </button>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      }))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 5. Footer: Chọn Thời Gian Đặt & Xác Nhận Chọn Ca Này */}
            {matrixPickedPitch && matrixPickedStartSlot ? (
              <div className={`p-3 sm:px-5 sm:py-3.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 animate-in slide-in-from-bottom duration-200 ${
                isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <div className={`text-xs sm:text-sm font-black flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>
                    <span>{getSportTheme(matrixPickedPitch.ten_loai).icon}</span>
                    <span className={isDarkMode ? 'text-indigo-400' : 'text-indigo-800'}>{matrixPickedPitch.ten_san}</span>
                    <span className="text-slate-400">•</span>
                    <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                      {matrixPickedStartSlot.gio_bat_dau.slice(0, 5)} - {addMinutesToTime(matrixPickedStartSlot.gio_bat_dau, matrixPickedDuration)}
                    </span>
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
                    Giá tính: <strong className={`${isDarkMode ? 'text-amber-400' : 'text-amber-700'} font-black`}>{formatCurrency(matrixPickedPitch.don_gia_phut * matrixPickedDuration)}</strong> ({matrixPickedDuration} phút thi đấu)
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Các nút chọn thời gian đặt: 1h (60p), 1h30 (90p), 2h (120p) */}
                  <div className={`flex items-center gap-1 p-1 rounded-xl border ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300 shadow-xs'
                  }`}>
                    <span className={`text-[10px] px-1 font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>Thời gian đặt:</span>
                    {[
                      { min: 60, label: '1h (60p)' },
                      { min: 90, label: '1h30 (90p)' },
                      { min: 120, label: '2h (120p)' }
                    ].map((dur) => {
                      const isValid = matrixPickedPitch && matrixPickedStartSlot
                        ? isDurationValidForPickedSlot(matrixPickedPitch.id, matrixPickedStartSlot.gio_bat_dau.slice(0, 5), dur.min)
                        : true;
                      return (
                        <button
                          key={dur.min}
                          type="button"
                          onClick={() => handleSelectDurationInMatrix(dur.min)}
                          title={!isValid ? 'Khung giờ tiếp theo đã có người đặt' : `Chọn thời gian đặt ${dur.label}`}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            matrixPickedDuration === dur.min
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-md ring-1 ring-emerald-300 font-black'
                              : !isValid
                              ? 'opacity-35 cursor-not-allowed text-slate-400 bg-slate-100 dark:bg-slate-900 line-through'
                              : isDarkMode
                              ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                              : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100 font-semibold'
                          }`}
                        >
                          {dur.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Nút Xác Nhận Chọn Ca Này */}
                  <button
                    type="button"
                    onClick={handleConfirmMatrixSelection}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-600 to-cyan-600 hover:from-indigo-400 hover:to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-500/25 cursor-pointer active:scale-95 transition-all flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4 stroke-[2.5]" />
                    <span>Xác Nhận Chọn Ca Này</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className={`p-3 border-t text-center text-xs font-semibold ${
                isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
              }`}>
                Vui lòng bấm vào một ô giờ màu xanh của sân bạn muốn đặt để chọn giờ bắt đầu & tùy chỉnh thời gian đặt!
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
}
