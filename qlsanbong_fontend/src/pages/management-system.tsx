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
import Login, { AuthUser } from './Login/login';
import { useBookingSync } from '../hooks/useBookingSync';
import { useAppTheme } from '../hooks/useAppTheme';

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
} from '../utils/posHelpers';
import { usePosSystem } from '../hooks/usePosSystem';
import PosOperationTabs from '../components/pos/PosOperationTabs';
import PosHomeScheduleTab from '../components/pos/PosHomeScheduleTab';
import PosOrderSidebar from '../components/pos/PosOrderSidebar';
import PosDetailModals from '../components/pos/PosDetailModals';
import PosPaymentModals from '../components/pos/PosPaymentModals';

export default function ManagementSystem() {
  const ctx = usePosSystem();
  const {
    isCalendarOpen,
    setIsCalendarOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isLoginModalOpen,
    setIsLoginModalOpen,
    activeTab,
    setActiveTab,
    calendarViewDate,
    coSoList,
    isCoSoLoaded,
    serverPosAccess,
    selectedCoSoId,
    setSelectedCoSoId,
    currentUser,
    isAuthChecking,
    customerSearchQuery,
    setCustomerSearchQuery,
    isCustomerSearchOpen,
    setIsCustomerSearchOpen,
    customerSearchAlert,
    appliedVoucher,
    notifications,
    setNotifications,
    isNotificationOpen,
    setIsNotificationOpen,
    toastMessage,
    setToastMessage,
    isDarkMode,
    toggleTheme,
    router,
    notificationRef,
    unreadNotificationCount,
    calendarRef,
    settingsRef,
    customerSearchRef,
    checkIsAuthorizedRole,
    getDisplayRole,
    filteredCustomers,
    handleSelectCustomer,
    handleApplyCustomSearch,
    currentlyPlayingPitches,
    handleLoginSuccess,
    handleLogout,
    handleMonthChange,
    renderCalendarDays
  } = ctx;

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-white select-none">
        <Head>
          <title>Đang Xác Thực... - Management System</title>
        </Head>
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-emerald-500/20" />
        <p className="text-sm font-bold text-slate-300">Đang kiểm tra quyền truy cập hệ thống...</p>
      </div>
    );
  }

  if (!currentUser || !checkIsAuthorizedRole(currentUser)) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-6 text-center text-white select-none">
        <Head>
          <title>Yêu Cầu Quyền Quản Trị - Management System</title>
        </Head>
        <div className="max-w-md w-full p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center mx-auto mb-5 shadow-inner">
            <LockIcon className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-white mb-2">Yêu Cầu Quyền Quản Trị</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Giao diện Management System / POS chỉ dành riêng cho <strong>Quản Trị Viên</strong>, <strong>Chủ Sân</strong> hoặc <strong>Nhân Viên</strong>. Vui lòng đăng nhập tài khoản có thẩm quyền để truy cập hệ thống.
          </p>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => router.replace('/?login=true&requireAdmin=true')}
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng Nhập Tài Khoản Quản Lý</span>
            </button>
            <button
              type="button"
              onClick={() => router.replace('/')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer"
            >
              Về Trang Chủ Khách Hàng
            </button>
          </div>
        </div>
      </div>
    );
  }

  const posRoleStr = (currentUser?.vai_tro || '').trim().toUpperCase().replace(/\s+/g, '_');
  const posMaVaiTro = (currentUser as any)?.MaVaiTro;
  const activePosIsAdmin =
    posRoleStr === 'ADMIN' ||
    posRoleStr === 'QUAN_TRI_VIEN' ||
    posMaVaiTro === 1;

  if (!activePosIsAdmin && (!isCoSoLoaded || !serverPosAccess.checked)) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center text-white select-none">
        <Head>
          <title>Đang Kiểm Tra Gói Phần Mềm... - Management System</title>
        </Head>
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4 shadow-lg shadow-emerald-500/20" />
        <p className="text-sm font-bold text-slate-300">Đang kiểm tra điều kiện gói dịch vụ POS...</p>
      </div>
    );
  }

  const activePosCoSo: any =
    selectedCoSoId !== 'ALL'
      ? coSoList.find((c) => Number(c.id) === Number(selectedCoSoId)) || coSoList[0] || null
      : coSoList[0] || null;
  const isPosPkgLost = Boolean(activePosCoSo && !activePosCoSo.ma_goi_dich_vu);
  const isPosPkgExpired = Boolean(
    isPosPkgLost ||
    (activePosCoSo?.ngay_het_han_goi && new Date(activePosCoSo.ngay_het_han_goi).getTime() < Date.now())
  );
  const isDiscountLockedByPkg = Boolean(
    !activePosIsAdmin &&
    (
      (serverPosAccess.checked && serverPosAccess.allowVoucher === false) ||
      (Boolean(activePosCoSo) && (Number(activePosCoSo.co_voucher ?? 0) === 0 || isPosPkgExpired))
    )
  );
  const isPosPkgLocked =
    !activePosIsAdmin &&
    (
      !serverPosAccess.allowed ||
      (Boolean(activePosCoSo) && (Number(activePosCoSo.co_man_hinh_quay_pos ?? 0) === 0 || isPosPkgExpired)) ||
      (coSoList.length === 0 && (posRoleStr === 'CHU_SAN' || posRoleStr === 'CHUSAN' || posMaVaiTro === 4))
    );

  if (isPosPkgLocked) {
    return (
      <div className="min-h-screen bg-[#070b14] flex flex-col items-center justify-center p-6 text-center text-white select-none">
        <Head>
          <title>Khóa Màn Hình Quầy POS - Cần Nâng Cấp Gói</title>
        </Head>
        <div className="max-w-lg w-full p-8 rounded-3xl bg-slate-900/95 border border-amber-500/30 shadow-2xl backdrop-blur-xl space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-inner">
            <Crown className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-black text-white mb-2">
              {isPosPkgLost
                ? `Cơ Sở "${activePosCoSo?.ten_co_so || ''}" Đã Mất Gói (Hết Hạn)`
                : isPosPkgExpired
                  ? `Gói Phần Mềm Cơ Sở "${activePosCoSo?.ten_co_so || ''}" Đã Hết Hạn`
                  : 'Màn Hình Quầy POS Đang Bị Khóa'}
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {serverPosAccess.reason || (
                <>
                  Cơ sở <strong>{activePosCoSo?.ten_co_so || 'của bạn'}</strong> hiện đang sử dụng{' '}
                  <strong className="text-amber-400">{activePosCoSo?.ten_goi || 'Gói 1 - Cơ Bản'}</strong>. Màn hình quầy POS chỉ mở cho các cơ sở từ{' '}
                  <strong>Gói 2 - Tiêu Chuẩn</strong> hoặc <strong>Gói 3 - Toàn Diện</strong> trở lên.
                </>
              )}
            </p>
          </div>

          {coSoList.length > 1 && (
            <div className="text-left bg-slate-950/70 p-3 rounded-2xl border border-slate-800">
              <label className="text-[11px] font-bold text-slate-400 block mb-1.5">
                Chuyển sang cơ sở khác của bạn:
              </label>
              <select
                value={selectedCoSoId}
                onChange={(e) => setSelectedCoSoId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white outline-none"
              >
                {coSoList.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.ten_co_so} ({cs.ten_goi || 'Chưa gán gói'})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <a
              href="/chusan-dashboard?tab=CO_SO_CUA_TOI"
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>Gia Hạn / Mua Gói (Ví Thu Hộ hoặc QR PayOS)</span>
            </a>
            <button
              type="button"
              onClick={() => router.replace('/chusan-dashboard')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-colors cursor-pointer"
            >
              Quay Lại Dashboard Chủ Sân
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Hệ Thống Quản Lý Lịch Sân Bóng & POS Thu Ngân - Management System</title>
        <meta name="description" content="Giao diện quản lý lịch đặt sân bóng và POS thu ngân bán hàng trực tiếp." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      {/* ==================== KHỐI CẢNH BÁO MOBILE (< 768px) ==================== */}
      <div className="flex md:hidden min-h-screen w-full flex-col items-center justify-center bg-slate-950 px-6 py-12 text-center text-white select-none">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-400 border border-amber-500/20 mb-6 shadow-2xl shadow-amber-500/10 animate-bounce">
          <Smartphone className="w-10 h-10" />
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold uppercase tracking-wider mb-3">
          <AlertTriangle className="w-3.5 h-3.5" />
          Màn hình không hỗ trợ
        </div>
        <h2 className="text-xl font-black tracking-tight text-white mb-2">
          Màn hình quá nhỏ
        </h2>
        <p className="max-w-xs text-xs text-slate-400 leading-relaxed">
          Vui lòng sử dụng thiết bị <strong>Tablet (iPad)</strong> hoặc <strong>PC / Laptop</strong> để truy cập <strong>Hệ thống Quản lý (POS)</strong> nhằm đảm bảo trải nghiệm tốt nhất.
        </p>
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mt-6 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>Về Trang Chủ</span>
        </button>
      </div>

      {/* ==================== KHỐI POS CHÍNH (CHỈ HIỆN TRÊN TABLET & PC: md:flex) ==================== */}
      <div className={`hidden md:flex w-full h-screen flex-col overflow-hidden transition-colors duration-300 ${isDarkMode ? 'dark bg-[#0a0f18] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>

        {/* ==================== 1. HEADER CŨ TOÀN DIỆN ==================== */}
        <header className={`sticky top-0 z-40 w-full border-b backdrop-blur-xl transition-colors shrink-0 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800 text-white' : 'bg-white/95 border-slate-200 text-slate-900'}`}>
          <div className="w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

            {/* Cột trái: Logo & Dark/Light mode */}
            <div className="flex items-center gap-3">
              <div
                className="flex items-center gap-2.5 cursor-pointer"
                onClick={() => router.push('/')}
                title="Quay lại trang chủ"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20 p-1">
                  <img src="/logo-bird-transparent.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-sm font-black tracking-tight leading-none bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">
                    MANAGEMENT SYSTEM • POS
                  </h1>
                  <p className={`text-[10px] font-bold mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Lịch Đặt Sân & POS Trực Tiếp
                  </p>
                </div>
              </div>

              {/* Toggle Dark/Light */}
              <button
                id="theme-toggle-btn"
                type="button"
                onClick={(e) => toggleTheme(e)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isDarkMode
                  ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                  : 'border-slate-200 bg-slate-100 text-indigo-600 hover:bg-slate-200 shadow-sm'
                  }`}
                title={isDarkMode ? 'Chế độ Sáng' : 'Chế độ Tối'}
                aria-label="Toggle Dark/Light Mode"
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>


            </div>

            {/* Cụm giữa: Thanh tìm kiếm Tên khách hàng hoặc Số điện thoại (Thay thế điều hướng ngày) */}
            <div ref={customerSearchRef} className="relative flex-1 max-w-lg mx-2 sm:mx-6">
              <div className={`relative flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-2xl border transition-all duration-200 shadow-sm ${isDarkMode
                ? 'bg-slate-900/90 border-slate-700/80 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
                : 'bg-white border-slate-200 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20'
                }`}>
                <Search className="w-4 h-4 text-emerald-400 shrink-0" />

                <input
                  type="text"
                  placeholder="Tìm kiếm tên khách hàng hoặc số điện thoại..."
                  value={customerSearchQuery}
                  onChange={(e) => {
                    setCustomerSearchQuery(e.target.value);
                    setIsCustomerSearchOpen(true);
                  }}
                  onFocus={() => setIsCustomerSearchOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustomSearch();
                    }
                  }}
                  className={`w-full bg-transparent text-xs font-semibold focus:outline-none placeholder:text-slate-400 ${isDarkMode ? 'text-white' : 'text-slate-900'
                    }`}
                />

                {customerSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerSearchQuery('');
                    }}
                    className="p-1 rounded-full text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleApplyCustomSearch}
                  className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-slate-950 text-xs font-black shrink-0 transition-all flex items-center gap-1 shadow-sm shadow-emerald-500/20 cursor-pointer"
                  title="Tìm & Gán vào Order POS"
                >
                  <span>Tìm</span>
                </button>
              </div>

              {/* Thông báo nhỏ đã áp dụng khách hàng */}
              {customerSearchAlert && (
                <div className="absolute left-0 top-full mt-1.5 z-50 px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-[11px] shadow-lg animate-in fade-in slide-in-from-top-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{customerSearchAlert}</span>
                </div>
              )}

              {/* Dropdown Gợi ý & Kết quả tìm kiếm khách hàng */}
              {isCustomerSearchOpen && (
                <div className={`absolute left-0 right-0 top-12 z-50 rounded-2xl border p-2 shadow-2xl backdrop-blur-2xl max-h-80 overflow-y-auto animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/98 border-slate-700 text-white' : 'bg-white/98 border-slate-200 text-slate-900'
                  }`}>
                  <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-slate-700/50 mb-1">
                    <span className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                      <Users className="w-3 h-3 text-emerald-500" />
                      {customerSearchQuery ? `Kết quả tìm kiếm (${filteredCustomers.length})` : 'Gợi ý khách hàng'}
                    </span>
                    {customerSearchQuery && (
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                        Từ khóa: <strong className="text-emerald-500 font-mono">{customerSearchQuery}</strong>
                      </span>
                    )}
                  </div>

                  {filteredCustomers.length === 0 ? (
                    <div className={`p-3 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                      <p>Không tìm thấy khách hàng khớp với từ khóa.</p>
                      <button
                        type="button"
                        onClick={handleApplyCustomSearch}
                        className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-[11px] font-bold border border-emerald-500/30 transition-colors cursor-pointer"
                      >
                        + Dùng "{customerSearchQuery}" cho Order POS
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {filteredCustomers.map((cust, idx) => (
                        <div
                          key={cust.id || `${cust.ho_ten}_${cust.so_dien_thoai}_${idx}`}
                          onClick={() => handleSelectCustomer(cust)}
                          className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer group ${isDarkMode
                            ? 'hover:bg-slate-800/80 active:bg-slate-800'
                            : 'hover:bg-slate-100 active:bg-slate-200'
                            }`}
                        >
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="w-8 h-8 rounded-xl overflow-hidden bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0 group-hover:scale-105 group-hover:border-emerald-500/40 transition-all">
                              {cust.anh_dai_dien ? (
                                <img
                                  src={cust.anh_dai_dien}
                                  alt={cust.ho_ten}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                                    const next = e.currentTarget.nextElementSibling;
                                    if (next) (next as HTMLElement).style.display = 'flex';
                                  }}
                                />
                              ) : null}
                              <span
                                className={`${cust.anh_dai_dien ? 'hidden' : 'flex'} w-full h-full items-center justify-center font-bold text-xs text-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors`}
                              >
                                {cust.ho_ten?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                              </span>
                            </div>
                            <div className="overflow-hidden">
                              <div className={`font-bold text-xs truncate flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                <span>{cust.ho_ten}</span>
                                {cust.vai_tro && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 font-normal">
                                    {cust.vai_tro}
                                  </span>
                                )}
                              </div>
                              <div className={`text-[11px] flex items-center gap-2 mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                                {cust.so_dien_thoai ? (
                                  <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                    <Phone className="w-2.5 h-2.5" />
                                    {cust.so_dien_thoai}
                                  </span>
                                ) : (
                                  <span className={`italic text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Chưa có SĐT</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectCustomer(cust);
                            }}
                            className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold transition-all shrink-0 cursor-pointer"
                          >
                            + Chọn Order
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Cột phải: Chuông Thông Báo, Khung Lịch Dropdown & Tài khoản */}
            <div className="relative flex items-center gap-2.5">

              {/* Nút Chuông Thông Báo Tiền Vào / Biến Động */}
              <div className="relative">
                <button
                  id="notification-bell-btn"
                  type="button"
                  onClick={() => {
                    setIsNotificationOpen(!isNotificationOpen);
                    setIsCalendarOpen(false);
                  }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isNotificationOpen
                    ? 'bg-amber-500 border-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                    : isDarkMode
                      ? 'border-slate-700 bg-slate-800 text-amber-400 hover:bg-slate-700'
                      : 'border-slate-200 bg-white text-amber-500 hover:bg-slate-100 shadow-sm'
                    }`}
                  title="Thông báo chuyển tiền / hệ thống"
                  aria-label="Thông báo chuyển tiền"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white ring-2 ring-slate-900 animate-pulse">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {/* Dropdown Thông Báo */}
                {isNotificationOpen && (
                  <div
                    ref={notificationRef}
                    className={`absolute right-0 top-12 z-50 w-80 sm:w-96 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/98 border-slate-700 text-white' : 'bg-white/98 border-slate-200 text-slate-900'
                      }`}
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-700 mb-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                          <Bell className="w-3.5 h-3.5" />
                        </div>
                        <h4 className="font-bold text-xs">Thông Báo Tiền Vào & Biến Động</h4>
                      </div>
                      <div className="flex items-center gap-2 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })))}
                          className="text-emerald-400 hover:underline cursor-pointer"
                        >
                          Đọc hết
                        </button>
                        <span>•</span>
                        <button
                          type="button"
                          onClick={() => setNotifications([])}
                          className="text-rose-400 hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-slate-400 text-xs italic">
                          Chưa có thông báo chuyển tiền mới nào
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-2.5 rounded-xl border text-xs transition-all ${!notif.isRead
                              ? isDarkMode
                                ? 'bg-amber-500/10 border-amber-500/30'
                                : 'bg-amber-50 border-amber-200'
                              : isDarkMode
                                ? 'bg-slate-900/60 border-slate-800'
                                : 'bg-slate-50 border-slate-200'
                              }`}
                          >
                            <div className="flex items-start justify-between gap-1 mb-1">
                              <span className={`font-bold text-[11px] flex items-center gap-1 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                                {notif.title}
                              </span>
                              <span className={`text-[9px] font-mono shrink-0 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{notif.time}</span>
                            </div>
                            <p className={`text-[11px] leading-snug ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'}`}>
                              {notif.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Khung Lịch Toggle Button */}
              <button
                id="calendar-toggle-btn"
                type="button"
                onClick={() => {
                  setIsCalendarOpen(!isCalendarOpen);
                  setIsNotificationOpen(false);
                }}
                className={`flex h-9 px-3 items-center gap-1.5 rounded-xl border transition-all duration-200 active:scale-95 cursor-pointer ${isCalendarOpen
                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                  : isDarkMode
                    ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'
                  }`}
                title="Xem lịch biểu"
                aria-label="Xem lịch biểu"
              >
                <CalendarIcon className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline text-xs font-bold">Lịch</span>
              </button>

              {/* Dropdown Lịch */}
              {isCalendarOpen && (
                <div
                  ref={calendarRef}
                  className={`absolute right-0 top-12 z-50 w-76 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-700 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
                    }`}
                >
                  <div className="mb-2.5 flex items-center justify-between border-b pb-2 border-slate-200 dark:border-slate-800">
                    <span className="font-bold text-xs text-emerald-500">
                      {`Tháng ${calendarViewDate.getMonth() + 1}, ${calendarViewDate.getFullYear()}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMonthChange('prev')}
                        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMonthChange('next')}
                        className="p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`grid grid-cols-7 gap-1 text-center font-bold text-[10px] mb-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                    <span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span className="text-rose-500 font-black">CN</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1 place-items-center">
                    {renderCalendarDays()}
                  </div>
                </div>
              )}

              {/* User badge */}
              {currentUser && (
                <div className={`hidden md:flex items-center gap-2 pl-2.5 border-l ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                  {currentUser.anh_dai_dien ? (
                    <img
                      src={currentUser.anh_dai_dien}
                      alt={currentUser.ho_ten || 'Avatar'}
                      className="w-7 h-7 rounded-full object-cover border border-emerald-500/40 shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-black text-xs">
                      {currentUser.ho_ten?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-bold truncate max-w-[110px]">{currentUser.ho_ten}</div>
                    <div className="text-[9px] text-emerald-400 font-mono font-bold uppercase">{getDisplayRole(currentUser)}</div>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* ==================== 2. KHU VỰC NỘI DUNG CHÍNH (SPLIT-SCREEN 75% - 25%) ==================== */}
        <div className="flex-1 flex overflow-hidden">

          {/* ----------------- CỘT TRÁI (CO GIÃN TỰ ĐỘNG THEO CỘT ORDER BÊN PHẢI) ----------------- */}
          <main className="flex-1 min-w-0 h-full overflow-y-auto p-3 md:p-4 lg:p-6 pb-6 space-y-4 md:space-y-6 transition-all duration-300">

            <PosOperationTabs ctx={ctx} activePosCoSo={activePosCoSo} isDiscountLockedByPkg={isDiscountLockedByPkg} />
            <PosHomeScheduleTab ctx={ctx} />
          </main>
          <PosOrderSidebar ctx={ctx} />

        </div>


        <PosDetailModals ctx={ctx} />

        {/* ==================== 5. THANH MENU DƯỚI CÙNG (BOTTOM NAVIGATION) ==================== */}
        <nav
          aria-label="Thanh điều hướng dưới cùng"
          className={`h-16 shrink-0 w-full border-t backdrop-blur-2xl transition-colors z-40 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-800' : 'bg-white/95 border-slate-200'
            }`}
        >
          <div className="max-w-4xl mx-auto flex items-center justify-around px-4 h-full">

            {/* 1. Sân đang đá */}
            <button
              type="button"
              onClick={() => setActiveTab('pitch')}
              className={`relative flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'pitch'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Activity className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Sân đang đá</span>
              {currentlyPlayingPitches.length > 0 && (
                <span className="absolute top-1 right-3 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
              )}
            </button>

            {/* 2. Dịch vụ */}
            <button
              type="button"
              onClick={() => setActiveTab('services')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'services'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Shirt className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Dịch vụ</span>
            </button>

            {/* 3. Giảm giá */}
            <button
              type="button"
              disabled={isDiscountLockedByPkg}
              onClick={() => {
                if (isDiscountLockedByPkg) return;
                setActiveTab('discounts');
              }}
              title={
                isDiscountLockedByPkg
                  ? `Mục Giảm giá & Voucher chỉ mở ở Gói 3 - Toàn Diện (Hiện tại: ${activePosCoSo?.ten_goi || serverPosAccess.packageName || 'Gói 2 - Tiêu Chuẩn'})`
                  : 'Giảm giá & Voucher ưu đãi'
              }
              className={`relative flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 ${
                isDiscountLockedByPkg
                  ? 'opacity-45 cursor-not-allowed text-slate-500'
                  : activeTab === 'discounts'
                    ? 'text-emerald-500 font-extrabold scale-105 cursor-pointer'
                    : isDarkMode
                      ? 'text-slate-400 hover:text-slate-200 cursor-pointer'
                      : 'text-slate-700 font-bold hover:text-slate-950 cursor-pointer'
              }`}
            >
              {isDiscountLockedByPkg ? (
                <div className="relative">
                  <Tag className="h-5 w-5 opacity-70" />
                  <LockIcon className="h-3 w-3 text-amber-500 absolute -top-1 -right-1.5" />
                </div>
              ) : (
                <Tag className="h-5 w-5" />
              )}
              <span className="text-[11px] tracking-tight">
                {isDiscountLockedByPkg ? 'Giảm giá 🔒' : 'Giảm giá'}
              </span>
              {!isDiscountLockedByPkg && appliedVoucher && (
                <span className="absolute top-1 right-2 sm:right-3 w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
              )}
            </button>

            {/* 4. Home (Xem Lịch Đặt Sân trong Management System) */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'home'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Home className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Home</span>
            </button>

            {/* 5. Lịch sử */}
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${activeTab === 'history'
                ? 'text-emerald-500 font-extrabold scale-105'
                : isDarkMode
                  ? 'text-slate-400 hover:text-slate-200'
                  : 'text-slate-700 font-bold hover:text-slate-950'
                }`}
            >
              <Book className="h-5 w-5" />
              <span className="text-[11px] tracking-tight">Lịch sử</span>
            </button>

            {/* 6. Cài đặt & Tài khoản (Chuyển sang góc phải) */}
            <div className="relative" ref={settingsRef}>
              <button
                id="settings-bottom-btn"
                type="button"
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`flex flex-col items-center justify-center gap-1 py-1 px-3 sm:px-4 rounded-2xl transition-all duration-200 cursor-pointer ${isSettingsOpen
                  ? 'text-emerald-500 font-extrabold scale-105'
                  : isDarkMode
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-700 font-bold hover:text-slate-950'
                  }`}
                title="Cài đặt & Tài khoản"
                aria-label="Cài đặt & Tài khoản"
              >
                <Settings className={`h-5 w-5 transition-transform duration-300 ${isSettingsOpen ? 'rotate-90 text-emerald-500' : ''}`} />
                <span className="text-[11px] tracking-tight">Cài đặt</span>
              </button>

              {/* Popup Cài đặt & Tài khoản (Mở hướng lên trên góc phải) */}
              {isSettingsOpen && (
                <div className={`absolute bottom-16 right-0 w-64 rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a]/95 border-slate-700 text-white shadow-slate-950/80' : 'bg-white/95 border-slate-200 text-slate-900 shadow-xl'
                  }`}>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cài Đặt & Tài Khoản</span>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {currentUser ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        {currentUser.anh_dai_dien ? (
                          <img
                            src={currentUser.anh_dai_dien}
                            alt={currentUser.ho_ten || 'Avatar'}
                            className="w-9 h-9 rounded-full object-cover border border-emerald-500/40 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-black text-xs">
                            {currentUser.ho_ten?.charAt(0) || 'U'}
                          </div>
                        )}
                        <div className="overflow-hidden">
                          <div className="text-xs font-bold truncate">{currentUser.ho_ten}</div>
                          <div className="text-[10px] text-emerald-400 font-mono font-bold uppercase">{getDisplayRole(currentUser)}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          router.push('/');
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 py-2 px-3 text-xs font-bold border border-slate-700 transition-all cursor-pointer shadow-sm"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Quay lại Website</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 py-2 px-3 text-xs font-bold border border-rose-500/25 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Đăng xuất</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <button
                        id="login-btn"
                        type="button"
                        onClick={() => {
                          setIsLoginModalOpen(true);
                          setIsSettingsOpen(false);
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 py-2.5 px-3 text-xs font-black shadow-lg shadow-emerald-500/25 transition-all duration-200 active:scale-95 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4" />
                        <span>Đăng nhập hệ thống</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          router.push('/');
                        }}
                        className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 py-2 px-3 text-xs font-bold border border-slate-700 transition-all cursor-pointer shadow-sm"
                      >
                        <Globe className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Quay lại Website</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

          </div>
        </nav>

      </div>

      {/* ==================== 7. MODAL ĐĂNG NHẬP CŨ ==================== */}
      <Login
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* ==================== 8. THÔNG BÁO NỔI TOAST HIỆN ĐẠI ==================== */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[99999] max-w-sm sm:max-w-md w-full animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-auto shadow-2xl">
          <div
            className={`p-4 rounded-2xl border backdrop-blur-xl flex items-start gap-3 transition-all ${toastMessage.type === 'success'
              ? 'bg-slate-900/95 border-emerald-500/50 text-white shadow-emerald-500/25 ring-1 ring-emerald-500/30'
              : toastMessage.type === 'error'
                ? 'bg-slate-900/95 border-rose-500/50 text-white shadow-rose-500/25 ring-1 ring-rose-500/30'
                : toastMessage.type === 'warning'
                  ? 'bg-slate-900/95 border-amber-500/50 text-white shadow-amber-500/25 ring-1 ring-amber-500/30'
                  : 'bg-slate-900/95 border-cyan-500/50 text-white shadow-cyan-500/25 ring-1 ring-cyan-500/30'
              }`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toastMessage.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-400'
                : toastMessage.type === 'error'
                  ? 'bg-rose-500/20 text-rose-400'
                  : toastMessage.type === 'warning'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-cyan-500/20 text-cyan-400'
                }`}
            >
              {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5" />}
              {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5" />}
              {toastMessage.type === 'warning' && <AlertCircle className="w-5 h-5" />}
              {toastMessage.type === 'info' && <Sparkles className="w-5 h-5" />}
            </div>

            <div className="flex-1 min-w-0 pt-0.5">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-300">
                {toastMessage.title || (toastMessage.type === 'success' ? 'Thành Công' : toastMessage.type === 'error' ? 'Lỗi' : 'Thông Báo')}
              </h4>
              <p className="text-xs font-semibold text-slate-100 mt-0.5 leading-relaxed break-words">
                {toastMessage.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <PosPaymentModals ctx={ctx} />

    </>
  );
}
