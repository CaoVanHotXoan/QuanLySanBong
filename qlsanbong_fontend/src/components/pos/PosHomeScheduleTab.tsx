import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { VietQR } from 'vietqr';
import {
  List,
  LayoutGrid,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar as CalendarIcon,
  Settings,
  Home,
  Receipt,
  Book,
  LandPlot,
  Shirt,
  LogIn,
  LogOut,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock as LockIcon,
  CalendarCheck,
  User as UserIcon,
  ArrowRight,
  Search,
  Filter,
  Users,
  Activity,
  Sparkles,
  TrendingUp,
  CircleDot,
  RefreshCw,
  AlertCircle,
  XCircle,
  Zap,
  Phone,
  SlidersHorizontal,
  DollarSign,
  Globe,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  User,
  Save,
  CreditCard,
  PlusCircle,
  FileText,
  Check,
  Bell,
  QrCode,
  Copy,
  Download,
  Banknote,
  Smartphone,
  ArrowRightLeft,
  AlertTriangle,
  Tag,
  Ticket,
  Percent,
  Crown,
} from 'lucide-react';
import Login, { AuthUser } from '../../pages/Login/login';
import { useBookingSync } from '../../hooks/useBookingSync';
import { useAppTheme } from '../../hooks/useAppTheme';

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
  PitchTimeInputsProps,
  PitchTimeInputs
} from '../../utils/posHelpers';
import type { PosCtx } from '../../hooks/usePosSystem';

export default function PosHomeScheduleTab({ ctx }: { ctx: PosCtx }) {
  const {
    currentDate,
    setCurrentDate,
    activeTab,
    sanBongList,
    loaiSanList,
    gridSlots,
    lockedSlots,
    lockedTimeSlots,
    rawBookings,
    isLoadingData,
    coSoList,
    selectedCoSoId,
    setSelectedCoSoId,
    isFilterCoSoOpen,
    setIsFilterCoSoOpen,
    filterLoaiSan,
    setFilterLoaiSan,
    filterSanId,
    setFilterSanId,
    isFilterLoaiSanOpen,
    setIsFilterLoaiSanOpen,
    isFilterSanOpen,
    setIsFilterSanOpen,
    historyBookings,
    setSelectedSlotDetail,
    selectedSlots,
    selectedPitches,
    selectedServices,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    appliedVoucher,
    loadedBookingState,
    paymentMethod,
    setPaymentMethod,
    editingInvoiceId,
    setSelectedInvoiceDetail,
    orderSidebarWidth,
    setOrderSidebarWidth,
    isOrderSidebarCollapsed,
    setIsOrderSidebarCollapsed,
    setIsResizingSidebar,
    syncOrders,
    isDarkMode,
    filterCoSoRef,
    filterLoaiSanRef,
    filterSanRef,
    showToast,
    formattedDateISO,
    formatVietnameseDate,
    handlePrevDay,
    handleNextDay,
    currentCoSoName,
    filteredSanList,
    availableTimeSlots,
    calculateMinutesDiff,
    addMinutesToTimeStr,
    getNextBookingStartTime,
    handleToggleSlotFromMatrix,
    handleUpdatePitchTime,
    handleQuickExtendPitch,
    handleRemovePitch,
    handleUpdateServiceQuantity,
    handleRemoveService,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    grandTotal,
    isOrderFullyPaid,
    amountDueToPay,
    handleRemoveVoucher,
    hasAddedExtraServices,
    handleCheckInPitch,
    handleSaveOrder,
    handlePayOrder
  } = ctx;

  return (
    <>
            {/* TAB 5: HOME (LỊCH ĐẶT SÂN & BẢNG MA TRẬN KHUNG GIỜ) */}
            {activeTab === 'home' && (
              <div className="space-y-3.5 animate-in fade-in duration-300">

                {/* ================= THANH ĐIỀU HƯỚNG NGÀY & BỘ LỌC LỊCH ================= */}
                <div className={`relative z-30 p-3 sm:p-4 rounded-2xl border shadow-md backdrop-blur-xl transition-all ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">

                    {/* Cụm Điều hướng Ngày */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={`flex items-center rounded-xl border p-1 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                        <button
                          type="button"
                          onClick={handlePrevDay}
                          disabled={formatDateToISO(currentDate) <= formatDateToISO(new Date())}
                          className={`p-1.5 rounded-lg transition-colors ${formatDateToISO(currentDate) <= formatDateToISO(new Date())
                            ? 'opacity-30 cursor-not-allowed text-slate-600'
                            : 'hover:bg-emerald-500 hover:text-slate-950 text-slate-300 cursor-pointer'
                            }`}
                          title={formatDateToISO(currentDate) <= formatDateToISO(new Date()) ? 'Không thể lùi về ngày quá khứ' : 'Xem ngày hôm trước'}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleClearOrder();
                            setCurrentDate(new Date());
                          }}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer ${formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                            : isDarkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                            }`}
                        >
                          Hôm nay
                        </button>
                        <button
                          type="button"
                          onClick={handleNextDay}
                          className="p-1.5 rounded-lg hover:bg-emerald-500 hover:text-slate-950 text-slate-300 transition-colors cursor-pointer"
                          title="Xem ngày tiếp theo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Ngày xem hiện tại & Picker ngày trực tiếp (Chặn chọn ngày quá khứ) */}
                      <div className="relative flex items-center">
                        <label className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-all ${isDarkMode
                          ? 'bg-slate-900/90 border-slate-700/80 text-emerald-400 hover:border-emerald-500 hover:bg-slate-800/80'
                          : 'bg-white border-slate-300 text-emerald-700 hover:border-emerald-500 hover:bg-slate-50 shadow-sm'
                          }`}
                          title="Nhấp để chọn ngày bất kỳ trên lịch"
                        >
                          <CalendarIcon className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{formatVietnameseDate(currentDate)}</span>
                          <input
                            type="date"
                            min={formatDateToISO(new Date())}
                            value={formattedDateISO}
                            onChange={(e) => {
                              if (e.target.value) {
                                handleClearOrder();
                                const selected = new Date(e.target.value + 'T00:00:00');
                                const now = new Date();
                                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                                if (selected < today) {
                                  setCurrentDate(now);
                                } else {
                                  setCurrentDate(selected);
                                }
                              }
                            }}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Cụm Bộ Lọc Cơ Sở, Loại Sân, Sân & Tùy Chọn Xem */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* 0. Lọc Cơ sở Sân (Đa chủ sân / Multi-Tenant) */}
                      <div className="relative" ref={filterCoSoRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterCoSoOpen((prev) => !prev);
                            setIsFilterLoaiSanOpen(false);
                            setIsFilterSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            selectedCoSoId !== 'ALL'
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-400 ring-2 ring-amber-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <span className="text-sm">📍</span>
                          <span className="max-w-[150px] truncate">{currentCoSoName}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterCoSoOpen ? 'rotate-180 text-amber-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Cơ sở */}
                        {isFilterCoSoOpen && (
                          <div className={`absolute left-0 mt-2 w-72 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-amber-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn Cơ Sở Sân</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-amber-500/10 text-amber-400 font-bold">
                                {coSoList.length} cơ sở
                              </span>
                            </div>

                            {/* Option: Tất cả cơ sở */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCoSoId('ALL');
                                setIsFilterCoSoOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                selectedCoSoId === 'ALL'
                                  ? 'bg-amber-500/15 text-amber-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">🏢</span>
                                <span>Tất cả cơ sở</span>
                              </div>
                              {selectedCoSoId === 'ALL' && <Check className="w-3.5 h-3.5 text-amber-400" />}
                            </button>

                            {/* Danh sách các cơ sở */}
                            <div className="space-y-0.5 mt-0.5 max-h-60 overflow-y-auto">
                              {coSoList.map((cs) => {
                                const isSelected = selectedCoSoId === cs.id;
                                return (
                                  <button
                                    key={cs.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCoSoId(cs.id);
                                      setIsFilterCoSoOpen(false);
                                    }}
                                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-between ${
                                      isSelected
                                        ? 'bg-amber-500/15 text-amber-400 font-black'
                                        : isDarkMode
                                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                  >
                                    <div className="flex flex-col min-w-0 pr-2">
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="text-sm">📍</span>
                                        <span className="truncate">{cs.ten_co_so}</span>
                                      </div>
                                      <span className="text-[10px] text-slate-400 font-normal truncate mt-0.5">
                                        {cs.dia_chi}
                                      </span>
                                    </div>
                                    {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 1. Lọc loại sân (Custom Dropdown Đổ Xuống Đẹp Mắt) */}
                      <div className="relative" ref={filterLoaiSanRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterLoaiSanOpen((prev) => !prev);
                            setIsFilterSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            filterLoaiSan !== 'ALL'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 ring-2 ring-emerald-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <Filter className={`w-3.5 h-3.5 ${filterLoaiSan !== 'ALL' ? 'text-emerald-400' : 'text-slate-400'}`} />
                          <span>{filterLoaiSan === 'ALL' ? 'Tất cả loại sân' : filterLoaiSan}</span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterLoaiSanOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Loại Sân */}
                        {isFilterLoaiSanOpen && (
                          <div className={`absolute left-0 mt-2 w-56 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-emerald-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn loại sân</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
                                {loaiSanList.length} loại
                              </span>
                            </div>

                            {/* Option: Tất cả loại sân */}
                            <button
                              type="button"
                              onClick={() => {
                                setFilterLoaiSan('ALL');
                                setIsFilterLoaiSanOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                filterLoaiSan === 'ALL'
                                  ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">🏟️</span>
                                <span>Tất cả loại sân</span>
                              </div>
                              {filterLoaiSan === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                            </button>

                            {/* Danh sách các loại sân từ CSDL */}
                            <div className="space-y-0.5 mt-0.5 max-h-56 overflow-y-auto">
                              {loaiSanList.map((ls) => {
                                const isSelected = filterLoaiSan === ls.ten_loai;
                                const pitchCount = sanBongList.filter((s) => s.ten_loai === ls.ten_loai).length;
                                const emoji = ls.ten_loai?.toLowerCase().includes('cầu lông')
                                  ? '🏸'
                                  : ls.ten_loai?.toLowerCase().includes('pickleball') || ls.ten_loai?.toLowerCase().includes('bóng bàn')
                                    ? '🏓'
                                    : '⚽';

                                return (
                                  <button
                                    key={ls.id}
                                    type="button"
                                    onClick={() => {
                                      setFilterLoaiSan(ls.ten_loai);
                                      setIsFilterLoaiSanOpen(false);
                                    }}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                      isSelected
                                        ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                        : isDarkMode
                                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="text-base">{emoji}</span>
                                      <span>{ls.ten_loai}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                                        isDarkMode ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'
                                      }`}>
                                        {pitchCount} sân
                                      </span>
                                      {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 2. Lọc cụ thể từng sân (Custom Dropdown Đổ Xuống Đẹp Mắt) */}
                      <div className="relative" ref={filterSanRef}>
                        <button
                          type="button"
                          onClick={() => {
                            setIsFilterSanOpen((prev) => !prev);
                            setIsFilterLoaiSanOpen(false);
                          }}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer shadow-sm select-none ${
                            filterSanId !== 'ALL'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 ring-2 ring-emerald-500/30'
                              : isDarkMode
                                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
                                : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 hover:border-slate-300'
                          }`}
                        >
                          <SlidersHorizontal className={`w-3.5 h-3.5 ${filterSanId !== 'ALL' ? 'text-emerald-400' : 'text-slate-400'}`} />
                          <span>
                            {filterSanId === 'ALL'
                              ? `Tất cả sân (${sanBongList.length})`
                              : (sanBongList.find((s) => String(s.id) === filterSanId)?.ten_san || 'Đã chọn sân')}
                          </span>
                          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isFilterSanOpen ? 'rotate-180 text-emerald-400' : ''}`} />
                        </button>

                        {/* Menu đổ xuống Từng Sân */}
                        {isFilterSanOpen && (
                          <div className={`absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 rounded-2xl border p-2 z-50 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                            isDarkMode
                              ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-emerald-950/50'
                              : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                          }`}>
                            <div className={`px-2.5 py-1.5 mb-1 border-b text-[10px] font-black uppercase tracking-wider flex items-center justify-between ${
                              isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-500'
                            }`}>
                              <span>Chọn sân thi đấu</span>
                              <span className="px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-400 font-bold">
                                {sanBongList.length} sân
                              </span>
                            </div>

                            {/* Option: Tất cả sân */}
                            <button
                              type="button"
                              onClick={() => {
                                setFilterSanId('ALL');
                                setIsFilterSanOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                filterSanId === 'ALL'
                                  ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                  : isDarkMode
                                    ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-base">📋</span>
                                <span>Tất cả sân ({sanBongList.length})</span>
                              </div>
                              {filterSanId === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                            </button>

                            {/* Danh sách từng sân từ CSDL */}
                            <div className="space-y-0.5 mt-0.5 max-h-64 overflow-y-auto pr-0.5">
                              {sanBongList
                                .filter((san) => filterLoaiSan === 'ALL' || san.ten_loai === filterLoaiSan)
                                .map((san) => {
                                  const isSelected = filterSanId === String(san.id);
                                  const emoji = san.ten_loai?.toLowerCase().includes('cầu lông')
                                    ? '🏸'
                                    : san.ten_loai?.toLowerCase().includes('pickleball') || san.ten_loai?.toLowerCase().includes('bóng bàn')
                                      ? '🏓'
                                      : '⚽';

                                  return (
                                    <button
                                      key={san.id}
                                      type="button"
                                      onClick={() => {
                                        setFilterSanId(String(san.id));
                                        setIsFilterSanOpen(false);
                                      }}
                                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-emerald-500/15 text-emerald-400 font-black'
                                          : isDarkMode
                                            ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-base shrink-0">{emoji}</span>
                                        <div className="text-left truncate">
                                          <div className="truncate font-bold">{san.ten_san}</div>
                                          <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                            {san.ten_loai}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                        {san.gia_mac_dinh && (
                                          <span className="text-[10px] font-mono text-emerald-500 font-bold">
                                            {Number(san.gia_mac_dinh).toLocaleString('vi-VN')}đ/h
                                          </span>
                                        )}
                                        {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                                      </div>
                                    </button>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Nút thu gọn / mở rộng cột Order bên phải để xem toàn màn hình lịch */}
                      <button
                        type="button"
                        onClick={() => setIsOrderSidebarCollapsed(!isOrderSidebarCollapsed)}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${isOrderSidebarCollapsed
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                          : isDarkMode
                            ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:text-slate-900 shadow-sm'
                          }`}
                        title={isOrderSidebarCollapsed ? 'Hiển thị cột Order' : 'Thu gọn cột Order để xem lịch toàn màn hình'}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{isOrderSidebarCollapsed ? 'Hiện Order' : 'Mở rộng lịch'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Chú thích màu sắc trạng thái (Legend) - Không còn ca đã qua */}
                  <div className={`flex flex-wrap items-center gap-3.5 text-[11px] font-bold pt-2.5 mt-2.5 border-t ${isDarkMode ? 'text-slate-400 border-slate-800/60' : 'text-slate-700 border-slate-200'}`}>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-400/50" />
                      <span className={isDarkMode ? 'text-slate-300' : 'text-slate-800 font-bold'}>Trống (Khả dụng)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-400 ring-2 ring-emerald-500 shadow-sm" />
                      <span className={isDarkMode ? 'text-emerald-400 font-extrabold' : 'text-teal-700 font-black'}>Đã chọn (Giỏ POS)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
                      <span className={isDarkMode ? 'text-rose-300' : 'text-rose-700 font-bold'}>Đã Đặt / Có Khách</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shadow-sm shadow-amber-400/50" />
                      <span className={isDarkMode ? 'text-amber-300' : 'text-amber-800 font-bold'}>Đang Giữ Chỗ</span>
                    </div>
                  </div>
                </div>

                {/* ================= BẢNG MA TRẬN LỊCH ĐẶT SÂN ================= */}
                <div className={`overflow-x-auto rounded-2xl border shadow-2xl custom-scrollbar transition-all ${isDarkMode ? 'border-slate-800 bg-[#0c1322]' : 'border-slate-200 bg-white'}`}>
                  {isLoadingData ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                      <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                      <p className="text-xs font-bold">Đang tải dữ liệu lịch đặt sân từ CSDL SQL Server...</p>
                    </div>
                  ) : filteredSanList.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                      <p className="text-sm font-bold">Không tìm thấy sân bóng nào phù hợp với bộ lọc!</p>
                    </div>
                  ) : availableTimeSlots.length === 0 ? (
                    <div className={`p-14 text-center rounded-2xl border border-dashed m-4 ${isDarkMode ? 'border-slate-800 bg-slate-900/30 text-slate-400' : 'border-slate-300 bg-slate-50 text-slate-600'}`}>
                      <Clock className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
                      <p className="text-sm font-bold">
                        Tất cả các khung giờ trong ngày hôm nay đã kết thúc hoặc không còn khả dụng.
                      </p>
                      <button
                        type="button"
                        onClick={handleNextDay}
                        className="mt-3 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs cursor-pointer hover:bg-emerald-400 transition-colors shadow-md shadow-emerald-500/20"
                      >
                        Xem lịch ngày tiếp theo ➔
                      </button>
                    </div>
                  ) : filteredSanList.length === 1 ? (
                    /* GIAO DIỆN 1 SÂN: GRID TIỆN LỢI */
                    (() => {
                      const san = filteredSanList[0];
                      const now = new Date();
                      const todayDateStr = formatDateToISO(now);
                      const isToday = formattedDateISO === todayDateStr;
                      const isPastDate = formattedDateISO < todayDateStr;
                      const currentMinutes = now.getHours() * 60 + now.getMinutes();

                      return (
                        <div className="p-4 sm:p-5 space-y-4">
                          {/* Banner Thông Tin Sân Đã Chọn */}
                          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                            <div className="flex items-center gap-3.5">
                              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/25 shrink-0">
                                <LandPlot className="w-5 h-5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className={`text-base sm:text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {san.ten_san}
                                  </h3>
                                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    {san.ten_loai || 'Sân bóng'}
                                  </span>
                                </div>
                                <div className={`text-xs mt-0.5 flex flex-wrap items-center gap-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                                  <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {Number(san.don_gia_phut * 60).toLocaleString('vi-VN')}đ / giờ
                                  </span>
                                  <span>•</span>
                                  <span>Ngày: <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>{formatVietnameseDate(currentDate)}</strong></span>
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setFilterSanId('ALL');
                                setFilterLoaiSan('ALL');
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${isDarkMode ? 'text-slate-300 hover:text-white bg-slate-800/90 hover:bg-slate-700 border-slate-700' : 'text-slate-700 hover:text-slate-950 bg-white hover:bg-slate-100 border-slate-200'}`}
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Xem tất cả sân</span>
                            </button>
                          </div>

                          {/* Grid khung giờ gọn gàng */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                            {availableTimeSlots.map((slot) => {
                              const slotKey = `${san.id}_${slot.start}`;
                              const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
                              const slotData = gridSlots[slotKey];
                              const slotIdInCart = `pitch_${san.id}_${slot.start}`;
                              const isSelectedInCart = selectedSlots.some((s) => s.id === slotIdInCart);
                              const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isSelectedInCart;
                              const isCourtLocked = san.trang_thai && san.trang_thai !== 'SAN_SANG';
                              const ownerLockedSlot = (lockedTimeSlots || []).find(
                                (k: any) => Number(k.ma_san) === Number(san.id) && isTimeOverlapping(slot.start, slot.end, k.gio_bat_dau, k.gio_ket_thuc)
                              );
                              const isOwnerLocked = Boolean(isCourtLocked || ownerLockedSlot);

                              const findMatchingOrder = (list: any[]) => list.find((b) => {
                                const bNgay = (b.ngay_da || '').substring(0, 10);
                                if (bNgay !== formattedDateISO) return false;
                                if (['DA_HUY', 'Đã hủy', 'HOAN_THANH', 'Hoàn thành', 'KET_THUC', 'Kết thúc'].includes(b.trang_thai)) return false;
                                if ((b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN') && String(b.ghi_chu || '').includes('PayOS')) return false;
                                const matchSan = (b.ma_san && b.ma_san === san.id) ||
                                  (b.ten_san && (b.ten_san.includes(san.ten_san) || san.ten_san.includes(b.ten_san)));
                                if (!matchSan) return false;
                                const bStart = (b.gio_bat_dau || '').substring(0, 5);
                                const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
                                return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
                              });

                              const matchedOrder =
                                findMatchingOrder([...rawBookings, ...historyBookings]) ||
                                findMatchingOrder(syncOrders);

                              const orderStatus = String(matchedOrder?.trang_thai || slotData?.trang_thai || '').toLowerCase();
                              const isHolding = matchedOrder && (
                                orderStatus.includes('cho_thanh_toan') || orderStatus.includes('chờ thanh toán') ||
                                orderStatus.includes('luu_don') || orderStatus.includes('pending')
                              );
                              const confirmedList = ['dang_da', 'da_vao_san', 'cho_vao_san', 'da_thanh_toan', 'thanh_toan', 'đã thanh toán', 'da_coc', 'đã cọc', 'da_dat', 'đã đặt', 'da_chot', 'đã chốt'];
                              const isConfirmedOrder = matchedOrder && confirmedList.some((s) => orderStatus.includes(s));
                              const isFullyBooked = !isHolding && (
                                (slotData && slotData.trang_thai === 'DA_CHOT') || isConfirmedOrder
                              );

                              const [sH, sM] = slot.start.split(':').map(Number);
                              const slotStartMin = sH * 60 + (sM || 0);
                              const isPastTime = isPastDate || (isToday && slotStartMin < currentMinutes);

                              const customerNameDisplay =
                                slotData?.ten_khach_hang ||
                                matchedOrder?.ten_khach_hang ||
                                (slotData?.ma_don_dat ? `Đơn #${slotData.ma_don_dat}` : '') ||
                                (matchedOrder?.ma_don_dat ? `Đơn #${matchedOrder.ma_don_dat}` : '') ||
                                'Có khách';

                              if (isFullyBooked) {
                                return (
                                  <button
                                    key={slot.start}
                                    type="button"
                                    onClick={() => {
                                      if (slotData) setSelectedSlotDetail({ san, slot, slotData });
                                      else if (matchedOrder) setSelectedInvoiceDetail(matchedOrder as any);
                                    }}
                                    className="w-full h-16 p-2 rounded-xl border border-rose-500/70 bg-gradient-to-b from-[#2d0f18] to-[#1c080e] hover:border-rose-400 flex flex-col items-center justify-center gap-0.5 shadow-md shadow-rose-950/40 hover:scale-[1.02] transition-all cursor-pointer select-none text-center"
                                    title={`Đã đặt: ${customerNameDisplay} (${slot.start} - ${slot.end})`}
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black uppercase text-rose-300">
                                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                      <span>ĐÃ ĐẶT</span>
                                    </div>
                                  </button>
                                );
                              }

                              if (isHolding) {
                                return (
                                  <div
                                    key={slot.start}
                                    onClick={() => matchedOrder && setSelectedInvoiceDetail(matchedOrder as any)}
                                    className="w-full h-16 p-2 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 select-none cursor-pointer transition-all shadow-md hover:scale-[1.02]"
                                    title={`Đang giữ chỗ: ${customerNameDisplay} | ${slot.label}`}
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black text-amber-300 uppercase">
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                      <span>GIỮ CHỖ</span>
                                    </div>
                                    <span className="text-[10px] text-amber-200/90 font-medium truncate max-w-full px-1">
                                      {customerNameDisplay}
                                    </span>
                                    <span className="text-[9px] text-amber-400/80 font-mono">{slot.label}</span>
                                  </div>
                                );
                              }

                              if (isSelectedInCart) {
                                return (
                                  <button
                                    key={slot.start}
                                    type="button"
                                    onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                    className="w-full h-16 p-2 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 flex flex-col items-center justify-center gap-0.5 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400/50 scale-[1.02] transition-all cursor-pointer select-none text-center"
                                    title="Bấm để bỏ chọn khỏi giỏ hàng POS"
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black uppercase">
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                      <span>ĐÃ CHỌN</span>
                                    </div>
                                    <span className="text-[10px] font-mono font-black">{slot.label}</span>
                                  </button>
                                );
                              }

                              if (isLockedByOther) {
                                return (
                                  <div
                                    key={slot.start}
                                    className="w-full h-16 p-2 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-80"
                                    title={`Đang có khách giữ chỗ tạm thời (${slot.label})`}
                                  >
                                    <span className="text-xs font-black text-amber-400 uppercase">TẠM KHÓA</span>
                                    <span className="text-[9px] text-amber-300/80 font-mono">{slot.label}</span>
                                  </div>
                                );
                              }

                              if (isOwnerLocked) {
                                return (
                                  <div
                                    key={slot.start}
                                    className="w-full h-16 p-2 rounded-xl border border-slate-600/70 bg-slate-800/80 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-85"
                                    title={ownerLockedSlot?.ly_do ? `Đã khóa: ${ownerLockedSlot.ly_do}` : (isCourtLocked ? 'Sân đang khóa' : 'Chủ sân đã khóa khung giờ này')}
                                  >
                                    <div className="flex items-center gap-1 text-xs font-black text-slate-300 uppercase">
                                      <LockIcon className="w-3 h-3 text-amber-400" />
                                      <span>ĐÃ KHÓA</span>
                                    </div>
                                    <span className="text-[9px] text-slate-400 font-mono">{slot.label}</span>
                                  </div>
                                );
                              }

                              // Trạng thái Trống (Khả dụng)
                              return (
                                <button
                                  key={slot.start}
                                  type="button"
                                  onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                  className={`w-full h-16 p-2 rounded-xl border hover:scale-[1.02] shadow-sm flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer select-none text-center group ${
                                    isDarkMode
                                      ? 'border-emerald-500/40 bg-gradient-to-b from-[#0b241c]/70 to-[#061712]/70 hover:from-[#0e2e24] hover:to-[#081e17] hover:border-emerald-400'
                                      : 'border-emerald-300 bg-gradient-to-b from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 hover:border-emerald-500'
                                  }`}
                                  title={`Trống: Bấm để chọn ca ${slot.start} - ${slot.end}`}
                                >
                                  <span className={`text-xs font-black uppercase tracking-wide ${
                                    isDarkMode ? 'text-emerald-400 group-hover:text-emerald-300' : 'text-emerald-700 group-hover:text-emerald-800'
                                  }`}>
                                    TRỐNG
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    <span className={`text-[10px] font-mono font-bold ${
                                      isDarkMode ? 'text-teal-300' : 'text-teal-700'
                                    }`}>
                                      {slot.label}
                                    </span>
                                    <span className={`text-[9px] font-mono ${
                                      isDarkMode ? 'text-emerald-400/80' : 'text-emerald-700/80 font-semibold'
                                    }`}>
                                      • {Math.round(san.don_gia_phut * 30 / 1000)}k
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    /* ================= MA TRẬN NHIỀU SÂN CHUẨN ĐẸP VỚI CỘT STICKY KHÔNG TRÀN ================= */
                    <table className="min-w-full w-max text-left border-separate border-spacing-0">
                      <thead>
                        <tr>
                          {/* CỘT CỐ ĐỊNH: SÂN BÓNG */}
                          <th className={`px-2.5 py-2 text-xs font-black uppercase tracking-wider w-32 min-w-[124px] max-w-[124px] lg:w-36 lg:min-w-[138px] lg:max-w-[138px] sticky left-0 z-20 border-b border-r ${isDarkMode
                            ? 'bg-[#0f172a] text-slate-200 border-slate-700/80 shadow-[4px_0_12px_rgba(0,0,0,0.5)]'
                            : 'bg-slate-100 text-slate-800 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.08)]'
                            }`}>
                            <div className="flex items-center gap-1.5">
                              <LandPlot className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span className="truncate">Sân Bóng</span>
                            </div>
                          </th>

                          {/* CÁC CỘT KHUNG GIỜ */}
                          {availableTimeSlots.map((slot) => (
                            <th
                              key={slot.start}
                              className={`p-2 text-center border-b border-l w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] ${isDarkMode ? 'bg-[#0e1626] border-slate-700/80' : 'bg-slate-100 border-slate-300'
                                }`}
                            >
                              <div className={`text-xs font-black font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {slot.label}
                              </div>
                              <div className={`text-[10px] font-mono mt-0.5 font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                {slot.start} - {slot.end}
                              </div>
                            </th>
                          ))}

                          {/* CỘT LƯỚI BỔ SUNG KHI ÍT KHUNG GIỜ ĐỂ GIỮ ĐƯỜNG KẺ ĐỀU ĐẸP */}
                          {Array.from({ length: Math.max(0, 6 - availableTimeSlots.length) }).map((_, fIdx) => (
                            <th
                              key={`filler-h-${fIdx}`}
                              className={`p-2 text-center border-b border-l w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] ${isDarkMode ? 'bg-[#0e1626] border-slate-700/80' : 'bg-slate-100 border-slate-300'
                                }`}
                            />
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {filteredSanList.map((san) => {
                          const now = new Date();
                          const todayDateStr = formatDateToISO(now);
                          const isToday = formattedDateISO === todayDateStr;
                          const isPastDate = formattedDateISO < todayDateStr;
                          const currentMinutes = now.getHours() * 60 + now.getMinutes();

                          return (
                            <tr
                              key={san.id}
                              className={isDarkMode ? 'hover:bg-slate-800/30 transition-colors' : 'hover:bg-slate-50 transition-colors'}
                            >
                              {/* CỘT TÊN SÂN CỐ ĐỊNH (STICKY LEFT CÓ SOLID BACKGROUND & BORDER ĐẬM) */}
                              <td className={`px-2.5 py-2 w-32 min-w-[124px] max-w-[124px] lg:w-36 lg:min-w-[138px] lg:max-w-[138px] sticky left-0 z-10 border-b border-r align-middle ${isDarkMode
                                ? 'bg-[#0f172a] border-slate-700/80 shadow-[4px_0_12px_rgba(0,0,0,0.5)]'
                                : 'bg-slate-50 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.08)]'
                                }`}>
                                <div className="flex items-center gap-1.5" title={san.ten_san}>
                                  <span className={`w-2 h-2 rounded-full shrink-0 ${san.trang_thai === 'SAN_SANG' ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-amber-400'}`} />
                                  <span className={`font-black text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {san.ten_san}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 mt-0.5 pl-3.5 flex-wrap">
                                  <span className={`text-[8.5px] font-bold px-1 py-0.2 rounded border leading-tight ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-700 bg-emerald-50 border-emerald-300'}`}>
                                    {san.ten_loai || 'Sân bóng'}
                                  </span>
                                  <span className={`text-[9.5px] font-mono font-bold leading-tight ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                    {Number(san.don_gia_phut * 60).toLocaleString('vi-VN')}đ/h
                                  </span>
                                </div>
                              </td>

                              {/* CÁC Ô KHUNG GIỜ CỦA SÂN */}
                              {availableTimeSlots.map((slot) => {
                                const slotKey = `${san.id}_${slot.start}`;
                                const slotKeyRealtime = `${formattedDateISO}_${san.id}_${slot.start}`;
                                const slotData = gridSlots[slotKey];
                                const slotIdInCart = `pitch_${san.id}_${slot.start}`;
                                const isSelectedInCart = selectedSlots.some((s) => s.id === slotIdInCart);
                                const isLockedByOther = lockedSlots.includes(slotKeyRealtime) && !isSelectedInCart;
                                const isCourtLocked2 = san.trang_thai && san.trang_thai !== 'SAN_SANG';
                                const ownerLockedSlot2 = (lockedTimeSlots || []).find(
                                  (k: any) => Number(k.ma_san) === Number(san.id) && isTimeOverlapping(slot.start, slot.end, k.gio_bat_dau, k.gio_ket_thuc)
                                );
                                const isOwnerLocked2 = Boolean(isCourtLocked2 || ownerLockedSlot2);

                                const findMatchingOrder2 = (list: any[]) => list.find((b) => {
                                  const bNgay = (b.ngay_da || '').substring(0, 10);
                                  if (bNgay !== formattedDateISO) return false;
                                  if (['DA_HUY', 'Đã hủy', 'HOAN_THANH', 'Hoàn thành', 'KET_THUC', 'Kết thúc'].includes(b.trang_thai)) return false;
                                  if ((b.trang_thai === 'CHO_THANH_TOAN' || b.trang_thai === 'CHUA_THANH_TOAN') && String(b.ghi_chu || '').includes('PayOS')) return false;
                                  const matchSan = (b.ma_san && b.ma_san === san.id) ||
                                    (b.ten_san && (b.ten_san.includes(san.ten_san) || san.ten_san.includes(b.ten_san)));
                                  if (!matchSan) return false;
                                  const bStart = (b.gio_bat_dau || '').substring(0, 5);
                                  const bEnd = (b.gio_ket_thuc || '').substring(0, 5);
                                  return isTimeOverlapping(slot.start, slot.end, bStart, bEnd);
                                });

                                const matchedOrder2 =
                                  findMatchingOrder2([...rawBookings, ...historyBookings]) ||
                                  findMatchingOrder2(syncOrders);

                                const orderStatus2 = String(matchedOrder2?.trang_thai || slotData?.trang_thai || '').toLowerCase();
                                const isHolding2 = matchedOrder2 && (
                                  orderStatus2.includes('cho_thanh_toan') || orderStatus2.includes('chờ thanh toán') ||
                                  orderStatus2.includes('luu_don') || orderStatus2.includes('pending')
                                );
                                const confirmedList2 = ['dang_da', 'da_vao_san', 'cho_vao_san', 'da_thanh_toan', 'thanh_toan', 'đã thanh toán', 'da_coc', 'đã cọc', 'da_dat', 'đã đặt', 'da_chot', 'đã chốt'];
                                const isConfirmedOrder2 = matchedOrder2 && confirmedList2.some((s) => orderStatus2.includes(s));
                                const isFullyBooked2 = !isHolding2 && (
                                  (slotData && slotData.trang_thai === 'DA_CHOT') || isConfirmedOrder2
                                );

                                const [sH, sM] = slot.start.split(':').map(Number);
                                const slotStartMin = sH * 60 + (sM || 0);
                                const isPastTime = isPastDate || (isToday && slotStartMin < currentMinutes);

                                const customerNameDisplay =
                                  slotData?.ten_khach_hang ||
                                  matchedOrder2?.ten_khach_hang ||
                                  (slotData?.ma_don_dat ? `Đơn #${slotData.ma_don_dat}` : '') ||
                                  (matchedOrder2?.ma_don_dat ? `Đơn #${matchedOrder2.ma_don_dat}` : '') ||
                                  'Có khách';

                                return (
                                  <td
                                    key={slot.start}
                                    className={`p-1.5 border-b border-l text-center w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] transition-colors ${isDarkMode ? 'border-slate-700/80 bg-[#0b111e]/60' : 'border-slate-300 bg-white'
                                      }`}
                                  >
                                    {isFullyBooked2 ? (
                                      // TRẠNG THÁI: ĐÃ ĐẶT (ĐỎ ĐẸP + HIỆN TÊN KHÁCH)
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (slotData) setSelectedSlotDetail({ san, slot, slotData });
                                          else if (matchedOrder2) setSelectedInvoiceDetail(matchedOrder2 as any);
                                        }}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-rose-500/70 bg-gradient-to-b from-[#2d0f18] to-[#1c080e] hover:border-rose-400 flex flex-col items-center justify-center gap-0.5 shadow-md shadow-rose-950/40 hover:scale-[1.03] transition-all cursor-pointer select-none text-center group"
                                        title={`Đã đặt: ${customerNameDisplay} (${slot.start} - ${slot.end})`}
                                      >
                                        <div className="flex items-center gap-1 text-[10px] lg:text-xs font-black uppercase text-rose-300">
                                          <XCircle className="w-3 h-3 text-rose-400 shrink-0" />
                                          <span>ĐÃ ĐẶT</span>
                                        </div>
                                      </button>
                                    ) : isHolding2 ? (
                                      // TRẠNG THÁI: GIỮ CHỖ (VÀNG + HIỆN TÊN KHÁCH)
                                      <div
                                        onClick={() => matchedOrder2 && setSelectedInvoiceDetail(matchedOrder2 as any)}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 hover:border-amber-400 flex flex-col items-center justify-center gap-0.5 select-none cursor-pointer transition-all shadow-md hover:scale-[1.02]"
                                        title={`Đang giữ chỗ: ${customerNameDisplay} | ${slot.label}`}
                                      >
                                        <div className="flex items-center gap-1 text-[10px] lg:text-xs font-black text-amber-300 uppercase">
                                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                                          <span>GIỮ CHỖ</span>
                                        </div>
                                        <span className="text-[10px] text-amber-200/90 font-medium truncate max-w-full px-1">
                                          {customerNameDisplay}
                                        </span>
                                      </div>
                                    ) : isSelectedInCart ? (
                                      // TRẠNG THÁI: TRONG GIỎ HÀNG POS
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border-2 border-emerald-300 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 flex flex-col items-center justify-center gap-0.5 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400/50 scale-[1.03] transition-all cursor-pointer select-none text-center font-black"
                                        title="Bấm để bỏ chọn khỏi giỏ hàng POS"
                                      >
                                        <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-wide">
                                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                                          <span>ĐÃ CHỌN</span>
                                        </div>
                                        <span className="text-[9px] font-mono font-bold opacity-90">Giỏ POS</span>
                                      </button>
                                    ) : isLockedByOther ? (
                                      // GIỮ CHỖ REALTIME (Socket.IO)
                                      <div
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-amber-500/60 bg-gradient-to-b from-amber-950/60 to-amber-900/30 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-80"
                                        title={`Đang có khách giữ chỗ tạm thời (${slot.label})`}
                                      >
                                        <span className="text-[10px] font-black text-amber-400 uppercase">TẠM KHÓA</span>
                                        <span className="text-[9px] text-amber-300/80 font-mono">{slot.label}</span>
                                      </div>
                                    ) : isOwnerLocked2 ? (
                                      // KHÓA KHUNG GIỜ / KHÓA SÂN BỞI CHỦ SÂN
                                      <div
                                        className="w-full h-14 lg:h-16 p-1.5 rounded-xl border border-slate-600/70 bg-slate-800/80 flex flex-col items-center justify-center gap-0.5 select-none cursor-not-allowed text-center opacity-85"
                                        title={ownerLockedSlot2?.ly_do ? `Đã khóa: ${ownerLockedSlot2.ly_do}` : (isCourtLocked2 ? 'Sân đang khóa' : 'Chủ sân đã khóa khung giờ này')}
                                      >
                                        <div className="flex items-center gap-1 text-[10px] font-black text-slate-300 uppercase">
                                          <LockIcon className="w-3 h-3 text-amber-400" />
                                          <span>ĐÃ KHÓA</span>
                                        </div>
                                        <span className="text-[9px] text-slate-400 font-mono">{slot.label}</span>
                                      </div>
                                    ) : (
                                      // TRẠNG THÁI: TRỐNG (XANH LÁ HIỆN ĐẠI + GIÁ TIỀN GỌN GÀNG)
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSlotFromMatrix(san, slot, slotData)}
                                        className={`w-full h-14 lg:h-16 p-1.5 rounded-xl border hover:scale-[1.03] shadow-sm flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer select-none text-center group ${
                                          isDarkMode
                                            ? 'border-emerald-500/40 bg-gradient-to-b from-[#0b241c]/70 to-[#061712]/70 hover:from-[#0e2e24] hover:to-[#081e17] hover:border-emerald-400 hover:shadow-emerald-950/40'
                                            : 'border-emerald-300 bg-gradient-to-b from-emerald-50 to-teal-50 hover:from-emerald-100 hover:to-teal-100 hover:border-emerald-500'
                                        }`}
                                        title={`Trống: Bấm để chọn ${san.ten_san} ca ${slot.start} - ${slot.end}`}
                                      >
                                        <span className={`text-[11px] font-black uppercase tracking-wide ${
                                          isDarkMode ? 'text-emerald-400 group-hover:text-emerald-300' : 'text-emerald-700 group-hover:text-emerald-800'
                                        }`}>
                                          TRỐNG
                                        </span>
                                        <span className={`text-[9px] font-mono ${
                                          isDarkMode ? 'text-teal-300/80' : 'text-teal-700 font-semibold'
                                        }`}>
                                          {Math.round(san.don_gia_phut * 30 / 1000)}k
                                        </span>
                                      </button>
                                    )}
                                  </td>
                                );
                              })}
                              {Array.from({ length: Math.max(0, 6 - availableTimeSlots.length) }).map((_, fIdx) => (
                                <td
                                  key={`filler-c-${san.id}-${fIdx}`}
                                  className={`p-1.5 border-b border-l w-24 min-w-[96px] lg:w-28 lg:min-w-[110px] ${isDarkMode ? 'border-slate-700/80 bg-[#0b111e]/40' : 'border-slate-300 bg-white/60'
                                    }`}
                                />
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

              </div>
            )}

    </>
  );
}
