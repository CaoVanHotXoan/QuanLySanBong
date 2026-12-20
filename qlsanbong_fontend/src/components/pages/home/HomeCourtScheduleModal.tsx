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
import { isTimeOverlapping, formatDateDMY , getSportTheme } from '../../../hooks/pages/useHomePage';
import type { HomePageCtx } from '../../../hooks/pages/useHomePage';

export default function HomeCourtScheduleModal({ ctx }: { ctx: HomePageCtx }) {
  const {
    courtFilterDropdownRef,
    isCourtFilterOpen,
    setIsCourtFilterOpen,
    lockedSlots,
    myLockedSlotIds,
    sanBongList,
    gridSlots,
    isLoadingData,
    setSelectedFacilityDetailId,
    setIsFacilityDetailModalOpen,
    filterSanId,
    setFilterSanId,
    filterNgayDa,
    setFilterNgayDa,
    selectedCategory,
    setFilterBuoi,
    bookingViewMode,
    setCalendarSelectedCourtId,
    onlyShowEmptySlots,
    setOnlyShowEmptySlots,
    calendarScrollRef,
    currentTimeMinutes,
    handleCloseCategoryModal,
    cartCourts,
    setIsMultiBookingModalOpen,
    setMultiBookingStep,
    triggerToast,
    availableSanOptions,
    filteredSanList,
    isSlotInThePast,
    displayTimeSlots,
    CALENDAR_ROW_HEIGHT,
    isViewingToday,
    calendarDisplaySlots,
    calendarLineTopPx,
    handleSlotClick,
    isDarkMode,
    syncOrders,
  } = ctx;

  return (
    <>
        {/* =====================================================================
            MODAL POPUP: XEM DANH SÁCH SÂN VÀ CHỌN KHUNG GIỜ THI ĐẤU
            ===================================================================== */}
        {selectedCategory && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/80 backdrop-blur-md overflow-hidden animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                handleCloseCategoryModal();
              }
            }}
          >
            <div
              className={`relative w-full max-w-6xl max-h-[94dvh] sm:max-h-[92vh] flex flex-col rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 ${
                isDarkMode ? 'bg-slate-900 border-slate-700 shadow-slate-950/80' : 'bg-white border-slate-300 shadow-2xl'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER MODAL */}
              <div className={`p-2.5 sm:p-3 border-b flex items-center justify-between gap-2 shrink-0 ${
                isDarkMode ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-xl border shadow-inner shrink-0 ${
                    isDarkMode ? 'bg-slate-800/90 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                  }`}>
                    <span>{getSportTheme(selectedCategory.ten_loai, selectedCategory.mo_ta, selectedCategory.icon).icon}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className={`text-sm sm:text-lg font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        {selectedCategory.ten_loai}
                      </h2>
                    </div>
                  </div>
                </div>



                {/* NÚT TẮT MODAL (X) */}
                <button
                  type="button"
                  onClick={handleCloseCategoryModal}
                  className={`p-2 rounded-2xl border transition-all cursor-pointer hover:scale-105 active:scale-95 shrink-0 ${
                    isDarkMode
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                      : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900 shadow-xs'
                  }`}
                  title="Đóng (Esc)"
                >
                  <X className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>

              {/* THANH ĐIỀU HƯỚNG VÀ BỘ LỌC TRONG MODAL */}
              <div className={`px-3 py-2 border-b flex flex-wrap items-center justify-between gap-2.5 shrink-0 relative z-50 ${
                isDarkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-100/90 border-slate-200'
              }`}>
                {/* CHỌN NGÀY */}
                <div className="flex items-center gap-2">
                  <DateNavigationBar
                    value={filterNgayDa}
                    onChange={(_date, formattedDateStr) => setFilterNgayDa(formattedDateStr)}
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* LỌC SÂN CỤ THỂ (CUSTOM DROPDOWN CAO CẤP) */}
                  <div className="relative" ref={courtFilterDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsCourtFilterOpen((prev) => !prev)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-xs select-none ${
                        isCourtFilterOpen
                          ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-500/10'
                          : filterSanId !== 'ALL'
                          ? isDarkMode
                            ? 'bg-emerald-950/40 border-emerald-500/60 text-emerald-400 shadow-emerald-950/30'
                            : 'bg-emerald-50/90 border-emerald-400 text-emerald-800 shadow-emerald-500/10'
                          : isDarkMode
                          ? 'bg-slate-950/80 border-slate-800 text-slate-200 hover:border-slate-700 hover:bg-slate-900'
                          : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                      title="Bấm để lọc danh sách sân hiển thị"
                    >
                      <SlidersHorizontal className={`w-3.5 h-3.5 ${filterSanId !== 'ALL' || isCourtFilterOpen ? 'text-emerald-500' : 'text-slate-400'} shrink-0`} />
                      <span className={`whitespace-nowrap ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Sân:</span>
                      <span className={`font-black truncate max-w-[120px] xs:max-w-[150px] sm:max-w-[190px] ${
                        filterSanId !== 'ALL' || isCourtFilterOpen
                          ? isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
                          : isDarkMode ? 'text-white' : 'text-slate-900'
                      }`}>
                        {filterSanId === 'ALL'
                          ? `Tất Cả (${availableSanOptions.length} sân)`
                          : (availableSanOptions.find((s) => String(s.id) === String(filterSanId))?.ten_san || `Sân #${filterSanId}`)}
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 shrink-0 ${
                        isCourtFilterOpen ? 'rotate-180 text-emerald-500' : isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`} />
                    </button>

                    {/* MENU DROPDOWN TÙY BIẾN HIỂN THỊ ĐẸP MẮT */}
                    {isCourtFilterOpen && (
                      <div
                        className={`absolute left-0 top-full mt-2 z-[100] w-[290px] sm:w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border shadow-2xl backdrop-blur-2xl p-2.5 animate-in fade-in zoom-in-95 duration-150 ${
                          isDarkMode
                            ? 'bg-slate-950/95 border-slate-800/90 text-white shadow-black/70 ring-1 ring-white/10'
                            : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-900/15 ring-1 ring-black/5'
                        }`}
                      >
                        {/* TIÊU ĐỀ MENU DROPDOWN */}
                        <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-200/70 dark:border-slate-800/80 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500" />
                            <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Lọc Danh Sách Sân
                            </span>
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                            {availableSanOptions.length} sân
                          </span>
                        </div>

                        {/* MỤC CHỌN TẤT CẢ SÂN */}
                        <button
                          type="button"
                          onClick={() => {
                            setFilterSanId('ALL');
                            setCalendarSelectedCourtId('ALL');
                            setIsCourtFilterOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer text-left ${
                            filterSanId === 'ALL'
                              ? isDarkMode
                                ? 'bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40 shadow-xs'
                                : 'bg-emerald-50 text-emerald-900 font-black border border-emerald-300 shadow-xs'
                              : isDarkMode
                              ? 'hover:bg-slate-900 text-slate-300 hover:text-white border border-transparent'
                              : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              filterSanId === 'ALL'
                                ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                : isDarkMode
                                ? 'bg-slate-900 text-slate-400 border border-slate-800'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}>
                              <LayoutGrid className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-black truncate">
                                Tất Cả Các Sân
                              </div>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                                Hiển thị toàn bộ {availableSanOptions.length} sân trên ma trận
                              </div>
                            </div>
                          </div>
                          {filterSanId === 'ALL' && (
                            <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm ml-2">
                              <Check className="w-3 h-3 stroke-[3]" />
                            </div>
                          )}
                        </button>

                        {/* ĐƯỜNG PHÂN CÁCH NHẸ */}
                        <div className="my-1.5 border-t border-slate-200/60 dark:border-slate-800/60" />

                        {/* DANH SÁCH TỪNG SÂN CỤ THỂ */}
                        <div className="max-h-56 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                          {availableSanOptions.map((san) => {
                            const isSelected = String(san.id) === String(filterSanId);
                            const courtInitial = san.ten_san.replace(/^Sân\s*/i, '').trim().substring(0, 3) || san.ten_san.substring(0, 2);
                            const donGiaGio = (Number(san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN');

                            return (
                              <button
                                key={san.id}
                                type="button"
                                onClick={() => {
                                  setFilterSanId(String(san.id));
                                  setCalendarSelectedCourtId(Number(san.id));
                                  setIsCourtFilterOpen(false);
                                }}
                                className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer text-left ${
                                  isSelected
                                    ? isDarkMode
                                      ? 'bg-emerald-500/20 text-emerald-300 font-black border border-emerald-500/40 shadow-xs'
                                      : 'bg-emerald-50 text-emerald-900 font-black border border-emerald-300 shadow-xs'
                                    : isDarkMode
                                    ? 'hover:bg-slate-900 text-slate-300 hover:text-white border border-transparent'
                                    : 'hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-transparent'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className={`w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0 border ${
                                    isSelected
                                      ? 'border-emerald-500 shadow-sm ring-1 ring-emerald-400/50'
                                      : isDarkMode
                                      ? 'border-slate-800 bg-slate-900'
                                      : 'border-slate-200 bg-slate-100'
                                  }`}>
                                    {san.hinh_anh ? (
                                      <img
                                        src={san.hinh_anh}
                                        alt={san.ten_san}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          // Fallback nếu ảnh tải lỗi
                                          (e.target as HTMLElement).style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className={`w-full h-full flex items-center justify-center font-black text-xs ${
                                        isSelected
                                          ? 'bg-emerald-500 text-slate-950'
                                          : isDarkMode
                                          ? 'text-emerald-400'
                                          : 'text-emerald-700'
                                      }`}>
                                        {courtInitial}
                                      </div>
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-black truncate">
                                      {san.ten_san}
                                    </div>
                                    <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                      💰 {donGiaGio} đ/h
                                    </div>
                                  </div>
                                </div>
                                {isSelected && (
                                  <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm ml-2">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* FOOTER ĐẶT LẠI (KHI ĐANG CHỌN LỌC 1 SÂN CỤ THỂ) */}
                        {filterSanId !== 'ALL' && (
                          <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between px-1">
                            <button
                              type="button"
                              onClick={() => {
                                setFilterSanId('ALL');
                                setCalendarSelectedCourtId('ALL');
                                setIsCourtFilterOpen(false);
                              }}
                              className="text-[11px] font-bold text-slate-400 hover:text-emerald-500 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Xem lại tất cả sân</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* TOGGLE CHỈ HIỆN CA TRỐNG */}
                  <button
                    type="button"
                    onClick={() => setOnlyShowEmptySlots(!onlyShowEmptySlots)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-xs ${
                      onlyShowEmptySlots
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 ring-1 ring-emerald-500/30'
                        : isDarkMode
                        ? 'bg-slate-950/80 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                        : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                    }`}
                    title="Chỉ hiển thị các khung giờ còn ít nhất một sân trống"
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${onlyShowEmptySlots ? 'text-emerald-400' : 'text-slate-400'}`} />
                    <span>Chỉ hiện ca trống</span>
                  </button>

                  {filterSanId !== 'ALL' && (
                    <button
                      type="button"
                      disabled={!sanBongList.find((san) => san.id === Number(filterSanId))?.ma_co_so}
                      onClick={() => {
                        const selectedCourt = sanBongList.find((san) => san.id === Number(filterSanId));
                        if (selectedCourt?.ma_co_so) {
                          setSelectedFacilityDetailId(Number(selectedCourt.ma_co_so));
                          setIsFacilityDetailModalOpen(true);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed ${
                        isDarkMode
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                          : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                      }`}
                      title="Xem thông tin và đánh giá cơ sở của sân này"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>Chi tiết cơ sở</span>
                    </button>
                  )}
                </div>
              </div>

              {/* THANH CHÚ THÍCH GOOGLE CALENDAR */}
              {bookingViewMode === 'CALENDAR' && (
                <div className={`px-3 sm:px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 ${
                  isDarkMode ? 'bg-slate-950/70 border-slate-800/80 text-slate-300' : 'bg-slate-50/90 border-slate-200 text-slate-600'
                }`}>
                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 border border-blue-400/60 shadow-xs" />
                      <span className="text-[11px] font-semibold">Trống</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 border border-rose-400/60 shadow-xs" />
                      <span className="text-[11px] font-semibold">Đã đặt</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 border border-amber-400/60 shadow-xs" />
                      <span className="text-[11px] font-semibold">Người khác đang chọn</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 border border-emerald-400/60 shadow-xs" />
                      <span className="text-[11px] font-semibold">Bạn đang chọn</span>
                    </div>
                  </div>
                </div>
              )}

              {/* PHẦN THÂN CỦA MODAL (GOOGLE CALENDAR VIEW HOẶC LƯỚI NÚT TRUYỀN THỐNG) */}
              {bookingViewMode === 'CALENDAR' ? (
                /* CHẾ ĐỘ XEM GOOGLE CALENDAR VIEW */
                <div
                  ref={calendarScrollRef}
                  className={`flex-1 min-h-0 overflow-auto relative ${
                    cartCourts.length > 0 ? 'pb-20 sm:pb-24' : 'pb-2'
                  }`}
                >
                  {isLoadingData ? (
                    <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
                      <p className="text-sm font-semibold">Đang tải dữ liệu thực từ CSDL SQL Server...</p>
                    </div>
                  ) : filteredSanList.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                      <p className="text-base font-bold">Chưa có sân nào thuộc môn {selectedCategory.ten_loai}!</p>
                      <p className="text-xs text-slate-400 mt-1">Vui lòng chọn môn thể thao khác.</p>
                    </div>
                  ) : calendarDisplaySlots.length === 0 ? (
                    <div className={`text-center py-12 px-4 rounded-3xl border border-dashed ${isDarkMode ? 'border-slate-800 bg-slate-900/30 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-600'}`}>
                      <Clock className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
                      <p className="text-sm font-bold">Không có khung giờ nào.</p>
                    </div>
                  ) : (
                    /* GIAO DIỆN DÒNG THỜI GIAN DỌC CHUẨN GOOGLE CALENDAR (TIMELINE VIEW) */
                    /* ========================================================================= */
                    <div className={`min-w-max border-x border-b border-t-0 border-slate-200 dark:border-slate-800 shadow-sm ${
                      isDarkMode ? 'bg-slate-900/40' : 'bg-white'
                    }`}>
                      {/* HÀNG HEADER CỘT: GÓC TRÁI (GMT+7) & CÁC CỘT SÂN (CỐ ĐỊNH KHI CUỘN) */}
                      <div className={`flex border-y border-slate-200 dark:border-slate-800 sticky -top-px z-30 shadow-xs ${
                        isDarkMode ? 'bg-slate-900' : 'bg-slate-50'
                      }`}>
                        {/* Ô GÓC TRÁI TRÊN CÙNG (GIAO ĐIỂM STICKY TOP & LEFT) */}
                        <div className={`hidden md:block sticky left-0 z-40 w-20 sm:w-24 shrink-0 pl-3 pr-2 py-1.5 sm:py-2 text-center border-r border-slate-200 dark:border-slate-800 font-mono text-[11px] font-bold select-none ${
                          isDarkMode ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-600'
                        }`}>
                          <span>GMT+7</span>
                        </div>

                          {/* TIÊU ĐỀ TỪNG SÂN (CLICK ĐỂ XEM CHI TIẾT SÂN & ĐÁNH GIÁ/BÌNH LUẬN) */}
                          {filteredSanList.map((san) => (
                            <div
                              key={`header_${san.id}`}
                              className={`flex-1 min-w-[120px] sm:min-w-[185px] py-2 px-1.5 text-center border-r border-slate-200/80 dark:border-slate-800/80 last:border-r-0 transition-colors ${
                                isDarkMode ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'
                              }`}
                            >
                              <button
                                type="button"
                                disabled={!san.ma_co_so}
                                onClick={() => {
                                  if (san.ma_co_so) {
                                    setSelectedFacilityDetailId(Number(san.ma_co_so));
                                    setIsFacilityDetailModalOpen(true);
                                  }
                                }}
                                title={`Xem thông tin và đánh giá cơ sở của ${san.ten_san}`}
                                className="w-full group flex flex-col items-center justify-center focus:outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 py-1 px-1.5 rounded-xl transition-all hover:bg-emerald-500/10 hover:scale-[1.02] disabled:hover:bg-transparent disabled:hover:scale-100"
                              >
                                <div className="flex items-center gap-1.5 max-w-full">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-400/50 shrink-0" />
                                  <span className={`font-black text-xs sm:text-sm truncate transition-colors ${
                                    isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'
                                  }`}>
                                    {san.ten_san}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400 font-medium">
                                  <span className="px-1.5 py-0.2 rounded-md bg-slate-500/10 font-bold text-emerald-600 dark:text-emerald-400">
                                    {san.ten_loai || 'Sân bóng'}
                                  </span>
                                  <span className="hidden sm:inline font-mono">
                                    {(Number(san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                                  </span>
                                </div>
                              </button>
                            </div>
                          ))}
                        </div>

                        {/* THÂN GOOGLE CALENDAR GRID: TỪNG HÀNG THỜI GIAN & CÁC Ô SÂN */}
                        <div className="relative">
                          {/* VẠCH ĐỎ THỜI GIAN THỰC (SIGNATURE GOOGLE CALENDAR) */}
                          {isViewingToday && calendarLineTopPx !== null && (
                            <div
                              className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                              style={{ top: `${calendarLineTopPx}px` }}
                            >
                              <div className="hidden md:flex sticky left-0 z-30 w-20 sm:w-24 shrink-0 items-center justify-end pr-1">
                                <div className="flex items-center gap-1 -translate-y-1/2">
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-black bg-red-500 text-white shadow-md shadow-red-500/50">
                                    {String(Math.floor(currentTimeMinutes / 60)).padStart(2, '0')}:{String(currentTimeMinutes % 60).padStart(2, '0')}
                                  </span>
                                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-red-400 animate-pulse shrink-0" />
                                </div>
                              </div>
                              <div className="flex-1 h-0.5 bg-red-500 shadow-sm shadow-red-500/50" />
                            </div>
                          )}

                          {/* CÁC HÀNG KHUNG GIỜ */}
                          {calendarDisplaySlots.map((slot) => (
                            <div
                              key={slot.start}
                              className="flex border-b border-slate-200/80 dark:border-slate-800/80 last:border-b-0"
                            >
                              {/* CỘT THỜI GIAN BÊN TRÁI (STICKY LEFT CHUẨN GOOGLE CALENDAR) */}
                              <div
                                style={{ height: `${CALENDAR_ROW_HEIGHT}px` }}
                                className={`hidden md:flex sticky left-0 z-10 w-20 sm:w-24 shrink-0 pl-3 pr-2 text-right border-r border-slate-200/80 dark:border-slate-800/80 font-mono select-none items-center justify-end shadow-xs ${
                                  isDarkMode ? 'bg-slate-950/95' : 'bg-slate-50/95'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 pr-0.5">
                                  <span className={`font-mono font-black text-xs ${
                                    isDarkMode ? 'text-blue-400' : 'text-blue-600'
                                  }`}>
                                    {slot.label || `${parseInt(slot.start.split(':')[0])}h`}
                                  </span>
                                  <span className="font-mono text-[9px] text-slate-400 dark:text-slate-500">
                                    {slot.start}
                                  </span>
                                </div>
                              </div>

                              {/* TỪNG CỘT SÂN */}
                              {filteredSanList.map((san) => {
                                const slotKey = `${san.id}_${slot.start}`;
                                const slotKeyRealtime = `${filterNgayDa}_${san.id}_${slot.start}`;
                                const slotData = gridSlots[slotKey];
                                const matchedSyncOrder = syncOrders.find((order) => {
                                  if ((order.ngay_da || '').substring(0, 10) !== filterNgayDa) return false;
                                  if (order.trang_thai === 'Đã hủy') return false;
                                  const matchSan = (order.ma_san && order.ma_san === san.id) ||
                                    (order.ten_san && (order.ten_san.includes(san.ten_san) || san.ten_san.includes(order.ten_san)));
                                  if (!matchSan) return false;
                                  return isTimeOverlapping(slot.start, slot.end,
                                    (order.gio_bat_dau || '').substring(0, 5),
                                    (order.gio_ket_thuc || '').substring(0, 5));
                                });
                                const isBooked = (slotData && slotData.trang_thai !== 'TRONG') || !!matchedSyncOrder;
                                const isPast = isSlotInThePast(slot.start);
                                const isHeldByMe = cartCourts.length > 0 && (cartCourts.some((c) => c.holdSlotKeys.includes(slotKeyRealtime)) || myLockedSlotIds.includes(slotKeyRealtime));
                                const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isHeldByMe;
                                const isCourtInCartOnThisDay = cartCourts.some((c) => c.san.id === san.id && c.ngay_da === filterNgayDa);

                                return (
                                  <div
                                    key={`${san.id}_${slot.start}`}
                                    style={{ height: `${CALENDAR_ROW_HEIGHT}px` }}
                                    className="flex-1 min-w-[120px] sm:min-w-[185px] border-r border-slate-200/80 dark:border-slate-800/80 last:border-r-0 relative px-1.5 sm:px-2 py-0.5 flex items-center justify-center transition-colors"
                                  >
                                    {isBooked ? (
                                      <div
                                        title={`Ca ${slot.label} (${slot.start} - ${slot.end}) đã có người đặt (${slotData?.ten_khach_hang || matchedSyncOrder?.ten_khach_hang || 'Khách đặt'})`}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-bold text-xs flex items-center justify-center gap-1 select-none cursor-not-allowed"
                                      >
                                        <XCircle className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{slot.label} • Đã đặt</span>
                                      </div>
                                    ) : isPast ? (
                                      <div
                                        title={`Ca ${slot.label} ngày hôm nay đã kết thúc`}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-slate-500/10 border border-dashed border-slate-300 dark:border-slate-800 text-slate-400 line-through font-medium text-xs flex items-center justify-center select-none cursor-not-allowed opacity-50"
                                      >
                                        <span>{slot.label} (Đã qua)</span>
                                      </div>
                                    ) : isLockedByOther ? (
                                      <div
                                        title={`Ca ${slot.label} (${slot.start} - ${slot.end}) đang có người khác chọn`}
                                        onClick={() => triggerToast({
                                          type: 'info',
                                          message: `Khung giờ ${slot.label} của ${san.ten_san} đang có người khác chọn!`,
                                        })}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer select-none"
                                      >
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                                        <span className="truncate">{slot.label} • Đang chọn</span>
                                      </div>
                                    ) : isHeldByMe ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMultiBookingStep('CART');
                                          setIsMultiBookingModalOpen(true);
                                        }}
                                        title={`Bạn đang chọn giữ chỗ ca ${slot.label} (${san.ten_san}). Bấm để mở giỏ sân.`}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1 shadow-xs cursor-pointer transition-all hover:scale-[1.03] active:scale-95"
                                      >
                                        <Lock className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{slot.label} • Trong giỏ</span>
                                      </button>
                                    ) : isCourtInCartOnThisDay ? (
                                      <div
                                        title={`Sân "${san.ten_san}" đã có ca đặt trong ngày ${formatDateDMY(filterNgayDa)}. Quý khách có thể đổi sang ngày khác để đặt tiếp sân này!`}
                                        onClick={() => triggerToast({
                                          type: 'info',
                                          message: `Sân "${san.ten_san}" đã có ca đặt trong ngày ${formatDateDMY(filterNgayDa)}. Quý khách có thể đổi sang ngày khác để đặt tiếp sân này!`,
                                        })}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-slate-500/10 border border-dashed border-slate-400/40 text-slate-400 font-semibold text-xs flex items-center justify-center select-none cursor-not-allowed opacity-60"
                                      >
                                        <span className="truncate">{slot.label} • Đã trong giỏ</span>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleSlotClick(san, slot)}
                                        title={`Đặt ca ${slot.label} (${slot.start} - ${slot.end}) sân ${san.ten_san} • ${(Number(san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ`}
                                        className="w-full max-w-[130px] sm:max-w-[160px] h-7 sm:h-7.5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm shadow-xs hover:shadow-md hover:scale-[1.03] active:scale-95 transition-all cursor-pointer flex items-center justify-center"
                                      >
                                        <span>{slot.label || `${parseInt(slot.start.split(':')[0])}h`}</span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Khoảng đệm đáy cuộn an toàn chống che khuất bởi thanh giỏ hàng nổi */}
                  {cartCourts.length > 0 && (
                    <div className="h-36 sm:h-28 w-full shrink-0 pointer-events-none" aria-hidden="true" />
                  )}
                </div>
              ) : (
                /* CHẾ ĐỘ XEM LƯỚI NÚT TRUYỀN THỐNG */
                <div className={`flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-6 ${cartCourts.length > 0 ? 'pb-44 sm:pb-36' : 'pb-6'}`}>
                {isLoadingData ? (
                  <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                    <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
                    <p className="text-sm font-semibold">Đang tải dữ liệu thực từ CSDL SQL Server...</p>
                  </div>
                ) : filteredSanList.length === 0 ? (
                  <div className="p-12 text-center text-slate-400">
                    <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                    <p className="text-base font-bold">Chưa có sân nào thuộc môn {selectedCategory.ten_loai}!</p>
                    <p className="text-xs text-slate-400 mt-1">Vui lòng chọn môn thể thao khác.</p>
                  </div>
                ) : displayTimeSlots.length === 0 ? (
                  <div className={`text-center py-12 px-4 rounded-3xl border border-dashed ${isDarkMode ? 'border-slate-800 bg-slate-900/30 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-600'}`}>
                    <Clock className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
                    <p className="text-sm font-bold">
                      Không có khung giờ nào trong buổi đã chọn hoặc các khung giờ hôm nay đã kết thúc.
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Quý khách vui lòng chọn buổi khác hoặc đổi sang ngày tiếp theo để xem lịch sân!
                    </p>
                    <div className="mt-4 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFilterBuoi('ALL')}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer"
                      >
                        Xem cả ngày
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredSanList.map((san) => {
                    const availableCount = displayTimeSlots.filter((slot) => {
                      const slotKey = `${san.id}_${slot.start}`;
                      const slotKeyRealtime = `${filterNgayDa}_${san.id}_${slot.start}`;
                      const slotData = gridSlots[slotKey];
                      const matchedSyncOrder = syncOrders.find((order) => {
                        if ((order.ngay_da || '').substring(0, 10) !== filterNgayDa) return false;
                        if (order.trang_thai === 'Đã hủy') return false;
                        const matchSan = (order.ma_san && order.ma_san === san.id) ||
                          (order.ten_san && (order.ten_san.includes(san.ten_san) || san.ten_san.includes(order.ten_san)));
                        if (!matchSan) return false;
                        return isTimeOverlapping(slot.start, slot.end,
                          (order.gio_bat_dau || '').substring(0, 5),
                          (order.gio_ket_thuc || '').substring(0, 5));
                      });
                      const isBooked = (slotData && slotData.trang_thai !== 'TRONG') || !!matchedSyncOrder;
                      const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !myLockedSlotIds.includes(slotKeyRealtime);
                      const isPast = isSlotInThePast(slot.start);
                      return !isBooked && !isLockedByOther && !isPast;
                    }).length;

                    return (
                      <div
                        key={san.id}
                        className={`p-4 sm:p-5 rounded-3xl border transition-all ${
                          isDarkMode
                            ? 'bg-slate-950/70 border-slate-800/80 shadow-lg shadow-black/20'
                            : 'bg-white border-slate-200/90 shadow-md'
                        }`}
                      >
                        {/* HEADER SÂN */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm border shadow-sm ${
                              isDarkMode ? 'bg-slate-800 border-slate-700 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            }`}>
                              {san.ten_san.substring(0, 2)}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                  {san.ten_san}
                                </h3>
                              </div>
                              <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                💰 {(Number(san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/giờ
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* LƯỚI KHUNG GIỜ CỦA SÂN NÀY */}
                        <div className="mt-3.5 grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 sm:gap-2.5">
                          {displayTimeSlots.map((slot) => {
                            const slotKey = `${san.id}_${slot.start}`;
                            const slotKeyRealtime = `${filterNgayDa}_${san.id}_${slot.start}`;
                            const slotData = gridSlots[slotKey];
                            const matchedSyncOrder = syncOrders.find((order) => {
                              if ((order.ngay_da || '').substring(0, 10) !== filterNgayDa) return false;
                              if (order.trang_thai === 'Đã hủy') return false;
                              const matchSan = (order.ma_san && order.ma_san === san.id) ||
                                (order.ten_san && (order.ten_san.includes(san.ten_san) || san.ten_san.includes(order.ten_san)));
                              if (!matchSan) return false;
                              return isTimeOverlapping(slot.start, slot.end,
                                (order.gio_bat_dau || '').substring(0, 5),
                                (order.gio_ket_thuc || '').substring(0, 5));
                            });
                            const isBooked = (slotData && slotData.trang_thai !== 'TRONG') || !!matchedSyncOrder;
                            const isPast = isSlotInThePast(slot.start);

                            // Kiểm tra xem slot này có đang được chính khách hàng này giữ chỗ trong giỏ hay không
                            const isHeldByMe = cartCourts.length > 0 && (cartCourts.some((c) => c.holdSlotKeys.includes(slotKeyRealtime)) || myLockedSlotIds.includes(slotKeyRealtime));

                            // Khách hàng khác đang giữ chỗ
                            const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isHeldByMe;

                            // Sân này đã có trong giỏ hàng
                            const isCourtInCartOnThisDay = cartCourts.some((c) => c.san.id === san.id && c.ngay_da === filterNgayDa);

                            return (
                              <div key={`${san.id}_${slot.start}`} className="relative">
                                {isBooked ? (
                                  <div
                                    title={`Khung giờ ${slot.label} đã có người đặt (${slotData?.ten_khach_hang || matchedSyncOrder?.ten_khach_hang || 'Khách đặt'})`}
                                    className="w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full border border-[#8d1e42]/60 bg-[#8d1e42]/25 text-rose-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 cursor-not-allowed select-none transition-all line-through opacity-75"
                                  >
                                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                    <span className="font-semibold tracking-wide">{slot.label}</span>
                                  </div>
                                ) : isPast ? (
                                  <div
                                    title={`Khung giờ ${slot.label} đã qua`}
                                    className={`w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full flex items-center justify-center select-none cursor-not-allowed transition-all text-xs sm:text-sm font-semibold line-through ${
                                      isDarkMode
                                        ? 'border border-slate-800 bg-slate-900/40 text-slate-600 opacity-50'
                                        : 'border border-slate-200 bg-slate-100 text-slate-400 opacity-60'
                                    }`}
                                  >
                                    <span>{slot.label}</span>
                                  </div>
                                ) : isLockedByOther ? (
                                  /* Ô do khách hàng khác đang chọn giữ chỗ Real-time (Màu Cam Đậm nổi bật) */
                                  <div
                                    title={`Khung giờ ${slot.label} (${slot.start}) của ${san.ten_san} đang có người khác chọn`}
                                    onClick={() => {
                                      triggerToast({
                                        type: 'info',
                                        message: `Khung giờ ${slot.label} (${slot.start}) của ${san.ten_san} đang có người khác chọn. Vui lòng chọn khung giờ khác!`,
                                      });
                                    }}
                                    className="w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full bg-gradient-to-r from-orange-500 via-amber-600 to-orange-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/30 border border-orange-400/50 cursor-not-allowed select-none transition-all"
                                  >
                                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping shrink-0" />
                                    <span className="font-bold tracking-wide">{slot.label}</span>
                                  </div>
                                ) : isHeldByMe ? (
                                  /* Ô do chính khách hàng này đang chọn giữ chỗ (Màu Xanh Lá Cây Emerald Ngọc Lục Bảo) */
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMultiBookingStep('CART');
                                      setIsMultiBookingModalOpen(true);
                                    }}
                                    title={`Bạn đang chọn khung giờ ${slot.label} (${san.ten_san}). Bấm để mở giỏ sân.`}
                                    className="w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/40 ring-2 ring-emerald-300 hover:scale-[1.04] active:scale-95 transition-all duration-200 cursor-pointer select-none"
                                  >
                                    <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span className="font-black tracking-wide">{slot.label}</span>
                                  </button>
                                ) : isCourtInCartOnThisDay ? (
                                  /* Sân này đã có ca đặt trong ngày hiện tại */
                                  <button
                                    type="button"
                                    onClick={() => {
                                      triggerToast({
                                        type: 'info',
                                        message: `Sân "${san.ten_san}" đã có ca đặt trong ngày ${formatDateDMY(filterNgayDa)}. Quý khách có thể chọn ngày khác để tiếp tục đặt sân này!`,
                                      });
                                    }}
                                    title={`Sân ${san.ten_san} đã có ca đặt trong ngày ${formatDateDMY(filterNgayDa)}. Quý khách có thể chọn ngày khác để tiếp tục đặt sân này.`}
                                    className={`w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full flex items-center justify-center select-none cursor-not-allowed transition-all text-xs sm:text-sm font-semibold opacity-40 border ${
                                      isDarkMode
                                        ? 'border-slate-800 bg-slate-900/50 text-slate-500'
                                        : 'border-slate-200 bg-slate-100 text-slate-400'
                                    }`}
                                  >
                                    <span>{slot.label}</span>
                                  </button>
                                ) : (
                                  /* Ô trống sẵn sàng đặt */
                                  <button
                                    type="button"
                                    onClick={() => handleSlotClick(san, slot)}
                                    title={`Bấm để chọn khung giờ ${slot.label} (${slot.start})`}
                                    className="w-full h-9 sm:h-10 px-2 sm:px-3 rounded-full bg-gradient-to-r from-blue-600 via-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center shadow-md shadow-blue-500/25 hover:shadow-blue-500/40 hover:scale-[1.04] active:scale-95 transition-all duration-200 cursor-pointer select-none group border border-blue-400/30"
                                  >
                                    <span className="font-bold tracking-wide group-hover:tracking-wider transition-all">
                                      {slot.label}
                                    </span>
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })
                )}
                {/* Khoảng đệm đáy cuộn an toàn chống che khuất bởi thanh giỏ hàng nổi */}
                {cartCourts.length > 0 && (
                  <div className="h-36 sm:h-28 w-full shrink-0 pointer-events-none" aria-hidden="true" />
                )}
              </div>
              )}
            </div>
          </div>
        )}

    </>
  );
}
