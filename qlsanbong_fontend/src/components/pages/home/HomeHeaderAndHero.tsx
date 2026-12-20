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
import { isDuBiPitch, SoccerBallIcon , getSportTheme } from '../../../hooks/pages/useHomePage';
import type { HomePageCtx } from '../../../hooks/pages/useHomePage';

export default function HomeHeaderAndHero({ ctx }: { ctx: HomePageCtx }) {
  const {
    router,
    userDropdownRef,
    loaiSanList,
    isLoadingData,
    banners,
    currentBannerIndex,
    setCurrentBannerIndex,
    isBannerMuted,
    bannerProgress,
    bannerVideoRef,
    currentUser,
    userDropdownOpen,
    setUserDropdownOpen,
    setIsProfileModalOpen,
    setIsLogoutConfirmOpen,
    setIsLoginModalOpen,
    setLoginInitialRegister,
    isUserAdmin,
    isUserChuSanOrAdmin,
    isUserStaffOrAdmin,
    isPosLockedByPkg,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    aboutSocial,
    isZaloModalOpen,
    setIsZaloModalOpen,
    copiedZaloPhone,
    setCopiedZaloPhone,
    selectedCoSoFilter,
    setSelectedCoSoFilter,
    cartCourts,
    isMultiBookingModalOpen,
    setIsMultiBookingModalOpen,
    setMultiBookingStep,
    selectedSlot,
    setBookingForm,
    toastMessage,
    setToastMessage,
    triggerToast,
    syncCurrentUser,
    handleNextBanner,
    tongTienSanCart,
    isDarkMode,
    toggleTheme
  } = ctx;

  return (
    <>
      <Head>
        <title>Sport247 - Hệ Thống Đặt Sân Thể Thao Trực Tuyến 24/7</title>
        <meta
          name="description"
          content="Đặt sân bóng đá cỏ nhân tạo 5 người, 7 người, Pickleball và Cầu lông trực tuyến kết nối CSDL SQL Server thời gian thực."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/logo-bird-transparent.png" />
      </Head>

      {/* HIỆU ỨNG LOADING VÒNG 12 TRÁI BANH XOAY TRÒN KHI ĐANG TẢI DỮ LIỆU */}
      {isLoadingData && (
        <SoccerLoader message="Đang kết nối CSDL và tải dữ liệu sân bóng..." fullScreen={true} />
      )}

      {/* TOAST THÔNG BÁO NỔI TOÀN HỆ THỐNG */}
      {toastMessage && (
        <div
          className={`fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-[9999999] w-[94%] sm:w-auto min-w-[280px] max-w-xl flex items-center justify-between gap-2.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl sm:rounded-full shadow-2xl border backdrop-blur-xl transition-all duration-300 animate-in fade-in slide-in-from-top-3 ${toastMessage.type === 'success'
            ? isDarkMode ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100 shadow-emerald-950/80 ring-1 ring-emerald-500/40' : 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-emerald-500/25 ring-1 ring-emerald-400/40'
            : toastMessage.type === 'error'
              ? isDarkMode ? 'bg-rose-950/95 border-rose-500/70 text-rose-100 shadow-rose-950/80 ring-1 ring-rose-500/50' : 'bg-rose-50 border-rose-400 text-rose-950 shadow-rose-500/30 ring-1 ring-rose-400/50'
              : isDarkMode ? 'bg-sky-950/95 border-sky-500/60 text-sky-100 shadow-sky-950/80 ring-1 ring-sky-500/40' : 'bg-sky-50 border-sky-400 text-sky-950 shadow-sky-500/20 ring-1 ring-sky-400/40'
            }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
            {toastMessage.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            {toastMessage.type === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
            <div className="min-w-0 flex-1">
              {toastMessage.shortMessage ? (
                <>
                  <span className="sm:hidden text-xs font-bold leading-tight block">
                    {toastMessage.shortMessage}
                  </span>
                  <span className="hidden sm:inline text-xs sm:text-sm font-semibold">
                    {toastMessage.message}
                  </span>
                </>
              ) : (
                <span className="text-xs sm:text-sm font-semibold leading-tight break-words">
                  {toastMessage.message}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white transition-colors p-1 cursor-pointer shrink-0 ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* =====================================================================
          1. HEADER & NAVBAR 2 TẦNG (DOUBLE-DECKER HEADER)
          ===================================================================== */}
      <header className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-xl border-b transition-colors duration-300 shadow-xl ${isDarkMode ? 'bg-slate-950/95 border-emerald-900/40' : 'bg-white/95 border-slate-200'
        }`}>

        {/* TẦNG 1: LOGO + KHUNG TÌM KIẾM TÊN SÂN + NÚT SÁNG/TỐI + ĐĂNG NHẬP/ĐĂNG KÝ */}
        <div className={`border-b transition-colors duration-300 ${isDarkMode ? 'border-slate-800/80 bg-slate-950/90' : 'border-slate-200 bg-white/90'
          }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-4">

            {/* Logo Thương Hiệu Bên Trái */}
            <a href="#" className="flex items-center gap-3 group shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-lg shadow-emerald-500/10 group-hover:scale-105 transition-transform overflow-hidden p-1">
                <SoccerBallIcon className="w-full h-full" />
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-1">
                  <span className={`text-xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>SPORT</span>
                  <span className="text-xl font-black tracking-tight text-emerald-500">247</span>
                </div>
                <p className="text-[9px] uppercase font-bold tracking-widest text-emerald-600 dark:text-emerald-500/80 -mt-1">Sân Thể Thao 24/7</p>
              </div>
            </a>



            {/* CỤM NÚT PHẢI: NÚT SÁNG/TỐI + ĐĂNG NHẬP (ĐÃ BỎ 2 NÚT ĐẶT SÂN NHANH & TRANG QUẢN TRỊ THEO YÊU CẦU) */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">

              {/* Nút Chuyển đổi Theme Sáng / Tối (Hiện trên Desktop, trên Mobile chuyển vào menu nổi rút) */}
              <button
                type="button"
                onClick={toggleTheme}
                suppressHydrationWarning
                title={isDarkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                className={`hidden lg:flex p-2 sm:p-2.5 rounded-2xl border transition-all duration-300 items-center justify-center group shadow-sm hover:scale-105 active:scale-95 cursor-pointer ${isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-amber-400 hover:bg-slate-800 hover:border-amber-400/50'
                  : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200 hover:text-emerald-600'
                  }`}
              >
                {isDarkMode ? (
                  <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform duration-300" />
                ) : (
                  <Moon className="w-4 h-4 text-emerald-600 group-hover:-rotate-12 transition-transform duration-300" />
                )}
              </button>

              {/* Khu vực Người Dùng / Đăng nhập (Xác thực trực tiếp từ SQL Server) */}
              {currentUser ? (
                <div className="relative" ref={userDropdownRef}>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !userDropdownOpen;
                      setUserDropdownOpen(next);
                      if (next) syncCurrentUser();
                    }}
                    className={`flex items-center gap-2 p-1 sm:pr-3 rounded-full border transition-all cursor-pointer ${isDarkMode
                      ? 'bg-slate-900 border-emerald-800/50 hover:border-emerald-500/60'
                      : 'bg-slate-100 border-slate-300 hover:border-emerald-500'
                      }`}
                  >
                    {currentUser.anh_dai_dien ? (
                      <img
                        src={currentUser.anh_dai_dien}
                        alt={currentUser.ho_ten || 'Avatar'}
                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border border-emerald-500/50 shadow-sm shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const fallback = e.currentTarget.parentElement?.querySelector('.header-avatar-fallback');
                          if (fallback) (fallback as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div
                      className={`header-avatar-fallback w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 items-center justify-center font-bold text-slate-950 text-xs shadow-inner ${
                        currentUser.anh_dai_dien ? 'hidden' : 'flex'
                      }`}
                    >
                      {currentUser.ho_ten ? currentUser.ho_ten.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="text-left hidden xl:block">
                      <p className={`text-xs font-semibold leading-tight ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>{currentUser.ho_ten}</p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
                  </button>

                  {/* Dropdown Menu User */}
                  {userDropdownOpen && (
                    <div className={`absolute right-0 mt-3 w-64 rounded-2xl border shadow-2xl p-2 z-50 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                      }`}>
                      {/* Nút đi tới Dashboard Chủ sân cho Chủ sân & Admin trong Dropdown */}
                      {isUserChuSanOrAdmin && (
                        <a
                          href="/chusan-dashboard"
                          onClick={(e) => {
                            e.preventDefault();
                            setUserDropdownOpen(false);
                            router.push('/chusan-dashboard');
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                            isDarkMode 
                              ? 'text-cyan-300 hover:text-white hover:bg-cyan-900/60 bg-cyan-950/50 border border-cyan-500/40' 
                              : 'text-cyan-700 hover:text-cyan-950 hover:bg-cyan-100 bg-cyan-50 border border-cyan-300'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <LandPlot className="w-4 h-4 text-cyan-500 shrink-0" />
                            <span className="truncate">🏟️ Dashboard Chủ Sân</span>
                          </span>
                          {(currentUser as any)?.ten_goi_dich_vu && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[9px] font-black shrink-0">
                              {String((currentUser as any).ten_goi_dich_vu).split(' - ')[0]}
                            </span>
                          )}
                        </a>
                      )}

                      {/* Nút đi tới Management System cho Nhân viên, Chủ sân & Admin */}
                      {isUserStaffOrAdmin && (
                        isPosLockedByPkg ? (
                          <button
                            type="button"
                            disabled
                            title={`Màn hình quầy POS mở từ Gói 2 - Tiêu Chuẩn trở lên (Hiện tại: ${(currentUser as any)?.ten_goi_dich_vu || 'Gói 1 - Cơ Bản'})`}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl text-left cursor-not-allowed mb-1 opacity-60 border ${
                              isDarkMode
                                ? 'text-slate-400 bg-slate-800/60 border-slate-700'
                                : 'text-slate-500 bg-slate-100 border-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                              <span className="truncate font-black">Quản Lý Sân (POS)</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 text-[9px] font-black shrink-0">
                              🔒 Gói 2+
                            </span>
                          </button>
                        ) : (
                          <a
                            href="/management-system"
                            onClick={(e) => {
                              e.preventDefault();
                              setUserDropdownOpen(false);
                              router.push('/management-system');
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                              isDarkMode 
                                ? 'text-emerald-300 hover:text-white hover:bg-emerald-900/60 bg-emerald-950/50 border border-emerald-500/40' 
                                : 'text-emerald-700 hover:text-emerald-950 hover:bg-emerald-100 bg-emerald-50 border border-emerald-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <LandPlot className="w-4 h-4 text-emerald-500 shrink-0" />
                              <span className="truncate font-black">⚡ Quản Lý Sân (POS)</span>
                            </span>
                          </a>
                        )
                      )}

                      {/* Nút đi tới Dashboard cho Admin trong Dropdown */}
                      {isUserAdmin && (
                        <a
                          href="/Dashboard"
                          onClick={(e) => {
                            e.preventDefault();
                            setUserDropdownOpen(false);
                            router.push('/Dashboard');
                          }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-black rounded-xl transition-all text-left cursor-pointer mb-1 shadow-sm ${
                            isDarkMode 
                              ? 'text-purple-300 hover:text-white hover:bg-purple-900/60 bg-purple-950/50 border border-purple-500/40' 
                              : 'text-purple-700 hover:text-purple-950 hover:bg-purple-100 bg-purple-50 border border-purple-300'
                          }`}
                        >
                          <ShieldCheck className="w-4 h-4 text-purple-500 shrink-0" />
                          <span>🛡️ Trang Quản Trị (Dashboard)</span>
                        </a>
                      )}

                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setIsProfileModalOpen(true);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors text-left cursor-pointer ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-800/60' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-100'
                          }`}
                      >
                        <User className="w-4 h-4 text-emerald-500" />
                        Thông tin tài khoản
                      </button>
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          router.push('/history');
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-xl transition-colors text-left cursor-pointer ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-800/60' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-100'
                          }`}
                      >
                        <History className="w-4 h-4 text-emerald-500" />
                        Lịch sử đặt sân
                      </button>
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          setIsLogoutConfirmOpen(true);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-rose-500 rounded-xl transition-colors text-left mt-1 border-t cursor-pointer ${isDarkMode ? 'hover:bg-rose-950/40 border-slate-800/60' : 'hover:bg-rose-50 border-slate-100'
                          }`}
                      >
                        <LogOut className="w-4 h-4 text-rose-500" />
                        Đăng xuất
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginInitialRegister(false);
                      setIsLoginModalOpen(true);
                    }}
                    className="login-trigger-btn"
                  >
                    Đăng nhập
                  </button>
                </div>
              )}

              {/* NÚT HAMBURGER MENU CHO MOBILE & TABLET (block lg:hidden) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-2xl border transition-all duration-200 flex items-center justify-center cursor-pointer block lg:hidden shadow-sm ${
                  isDarkMode
                    ? 'bg-slate-900 border-slate-700 text-slate-200 hover:text-white hover:bg-slate-800'
                    : 'bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-200'
                }`}
                aria-label="Mở Menu Di Động"
              >
                {isMobileMenuOpen ? (
                  <X className="w-5 h-5 text-rose-400" />
                ) : (
                  <Menu className="w-5 h-5 text-emerald-500" />
                )}
              </button>
            </div>

          </div>
        </div>

        {/* TẦNG 2: THANH MENU ĐIỀU HƯỚNG CHÍNH (ẨN TRÊN MOBILE & TABLET: hidden lg:block) */}
        <div className={`hidden lg:block transition-colors duration-300 border-t ${isDarkMode ? 'bg-slate-950/70 border-slate-900' : 'bg-slate-100/80 border-slate-200'
          }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center justify-center overflow-x-auto">

            {/* Danh sách liên kết Menu chính */}
            <nav className="flex items-center gap-1 sm:gap-2 shrink-0 py-1">
              <a
                href="#hero"
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${isDarkMode
                  ? 'text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 hover:bg-emerald-900/50'
                  : 'text-emerald-700 bg-emerald-100 border border-emerald-300 hover:bg-emerald-200'
                  }`}
              >
                🏠 Trang chủ
              </a>
              <Link
                href="/dat-san"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                📅 Đặt sân
              </Link>
              <Link
                href="/ban-do"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                📍 Sân gần bạn
              </Link>
              <Link
                href="/tin-tuc"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                📰 Tin Tức
              </Link>
              <Link
                href="/phan-mem"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                💻 Phần mềm
              </Link>
              <Link
                href="/about-us"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                ℹ️ About Us
              </Link>
              <Link
                href="/lien-he"
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${isDarkMode ? 'text-slate-300 hover:text-emerald-400 hover:bg-slate-900/80' : 'text-slate-700 hover:text-emerald-600 hover:bg-slate-200'
                  }`}
              >
                📞 Liên Hệ
              </Link>
            </nav>

          </div>
        </div>

      </header>

      {/* ==================== 1.1 FLOATING MOBILE DROPDOWN POPOVER (KIỂU NỔI RÚT GIỐNG LAYOUT MẪU) ==================== */}
      {/* LỚP PHỦ NỀN MỜ (OVERLAY): Click vào ngoài để tự đóng menu */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/25 backdrop-blur-[2px] z-50 lg:hidden animate-in fade-in duration-200"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* FLOATING CARD NỔI RÚT GỌN DƯỚI THANH HEADER (MOBILE & TABLET: lg:hidden) */}
      <div
        className={`fixed top-[66px] right-3 sm:right-4 z-50 w-64 max-w-[calc(100vw-24px)] rounded-3xl border shadow-2xl p-4 sm:p-5 lg:hidden transition-all duration-300 ease-out origin-top-right ${
          isDarkMode
            ? 'bg-slate-900/95 border-slate-800 text-white shadow-black/60 backdrop-blur-xl'
            : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-900/15 backdrop-blur-xl'
        } ${
          isMobileMenuOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Danh sách Links điều hướng chính */}
        <nav className="flex flex-col space-y-1">
          <a
            href="#hero"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Trang chủ</span>
          </a>
          <Link
            href="/dat-san"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Đặt sân</span>
          </Link>
          <Link
            href="/ban-do"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Sân gần bạn</span>
          </Link>
          <Link
            href="/tin-tuc"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Tin tức</span>
          </Link>
          <Link
            href="/phan-mem"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Phần mềm</span>
          </Link>
          <Link
            href="/about-us"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Giới thiệu</span>
          </Link>
          <Link
            href="/lien-he"
            onClick={() => setIsMobileMenuOpen(false)}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-sm font-black transition-all ${
              isDarkMode
                ? 'text-slate-200 hover:text-emerald-400 hover:bg-slate-800/80 active:bg-slate-800'
                : 'text-slate-800 hover:text-emerald-600 hover:bg-emerald-50 active:bg-emerald-100'
            }`}
          >
            <span>Liên hệ</span>
          </Link>

          {isUserStaffOrAdmin && (
            isPosLockedByPkg ? (
              <button
                type="button"
                disabled
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-black border mt-1 cursor-not-allowed opacity-60 ${
                  isDarkMode
                    ? 'bg-slate-800/60 border-slate-700 text-slate-400'
                    : 'bg-slate-100 border-slate-300 text-slate-500'
                }`}
              >
                <span>🔒 Quản Lý Sân (POS)</span>
                <span className="text-[10px] text-amber-500">Gói 2+</span>
              </button>
            ) : (
              <a
                href="/management-system"
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border mt-1 ${
                  isDarkMode
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <span>⚡ Quản Lý Sân (POS)</span>
              </a>
            )
          )}

          {isUserChuSanOrAdmin && (
            <a
              href="/chusan-dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border ${
                isDarkMode
                  ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/25'
                  : 'bg-cyan-50 border-cyan-300 text-cyan-800 hover:bg-cyan-100'
              }`}
            >
              <span>🏟️ Dashboard Chủ Sân</span>
            </a>
          )}

          {isUserAdmin && (
            <a
              href="/Dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black transition-all border ${
                isDarkMode
                  ? 'bg-purple-500/15 border-purple-500/30 text-purple-300 hover:bg-purple-500/25'
                  : 'bg-purple-50 border-purple-300 text-purple-800 hover:bg-purple-100'
              }`}
            >
              <span>🛡️ Dashboard Admin</span>
            </a>
          )}
        </nav>

        {/* Thông tin người dùng nếu đã đăng nhập */}
        {currentUser && (
          <div className={`mt-2.5 pt-2.5 border-t space-y-2 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
            <div className="flex items-center gap-2 px-1">
              {currentUser.anh_dai_dien ? (
                <img
                  src={currentUser.anh_dai_dien}
                  alt={currentUser.ho_ten || 'Avatar'}
                  className="w-7 h-7 rounded-full object-cover border border-emerald-500/50 shadow-sm shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black flex items-center justify-center text-xs shrink-0">
                  {currentUser.ho_ten ? currentUser.ho_ten.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <div className="overflow-hidden flex-1">
                <p className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {currentUser.ho_ten}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsLogoutConfirmOpen(true);
                }}
                className={`p-1.5 rounded-lg border text-rose-500 transition-colors cursor-pointer ${
                  isDarkMode ? 'border-rose-900/60 bg-rose-500/10 hover:bg-rose-500/20' : 'border-rose-200 bg-rose-50 hover:bg-rose-100'
                }`}
                title="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Thanh công cụ đáy card: Nút Đổi Theme Sáng/Tối + Nút Quả Địa Cầu Ngôn Ngữ (Chuẩn 100% Layout Mẫu Đỏ) */}
        <div className={`mt-3 pt-3 border-t flex items-center gap-2.5 ${isDarkMode ? 'border-slate-800' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
                : 'bg-[#faf6ee] border-amber-200/60 text-slate-700 hover:bg-[#f5ede0]'
            }`}
            title={isDarkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          >
            {isDarkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
          </button>

          <button
            type="button"
            onClick={() => {
              triggerToast({
                type: 'info',
                message: '🌐 Hệ thống hiện đang hỗ trợ Tiếng Việt (Mặc định).',
              });
            }}
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95 ${
              isDarkMode
                ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                : 'bg-[#faf6ee] border-amber-200/60 text-slate-700 hover:bg-[#f5ede0]'
            }`}
            title="Ngôn ngữ: Tiếng Việt"
          >
            <Globe className="w-5 h-5" />
          </button>
        </div>
      </div>

      <main className="pt-16 lg:pt-28 w-full max-w-full overflow-hidden">
        {/* =====================================================================
            2. HERO SECTION VỚI BANNER (ẢNH / VIDEO) LÀM NỀN TRỰC TIẾP DƯỚI CHỮ
            - Mobile First: Tinh chỉnh nhỏ gọn trên mobile, giữ nguyên vẻ đẹp trên PC (lg:)
            - Ảnh: 9 giây thì tự động chuyển
            - Video: Hết thời lượng video thì tự động chuyển
            ===================================================================== */}
        <section id="hero" className="relative w-full max-w-full overflow-hidden flex items-center justify-center bg-slate-950 group pt-8 pb-12 px-4 h-auto min-h-[320px] lg:h-[500px] lg:py-16">
          {/* LỚP NỀN BANNER SLIDER (ẢNH HOẶC VIDEO NẰM TRỰC TIẾP DƯỚI DÒNG CHỮ) */}
          <div className="absolute inset-0 w-full h-full z-0 overflow-hidden bg-slate-950">
            {banners.length > 0 ? (
              banners.map((item, idx) => {
                const isActive = idx === currentBannerIndex;
                if (!isActive) return null;

                return (
                  <div key={item.id || idx} className="absolute inset-0 w-full h-full animate-fade-in">
                    {item.loai_banner === 'VIDEO' && item.video_url ? (
                      <video
                        ref={bannerVideoRef}
                        src={item.video_url}
                        poster={item.hinh_anh}
                        autoPlay
                        muted={isBannerMuted}
                        playsInline
                        onEnded={handleNextBanner}
                        className="w-full h-full object-cover scale-105"
                      />
                    ) : (
                      <img
                        src={item.hinh_anh || 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?auto=format&fit=crop&w=1600&q=80'}
                        alt={item.tieu_de || 'Banner Background'}
                        className="w-full h-full object-cover transform scale-105 transition-transform duration-1000"
                      />
                    )}
                  </div>
                );
              })
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-emerald-950 via-slate-950 to-slate-900" />
            )}

            {/* LỚP PHỦ GRADIENT ĐỂ CHỮ NỔI RÕ VÀ CHUYỂN MÀU LIỀN MẠCH XUỐNG DƯỚI */}
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/80 via-slate-950/65 to-slate-950 pointer-events-none" />
          </div>

          {/* NỘI DUNG CHÍNH NẰM NỔI TRÊN LỚP NỀN BANNER (CHỮ TIÊU ĐỀ & CTA) */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            
            {/* DÒNG CHỮ CHÍNH NẰM TRÊN NỀN BANNER */}
            <h1 className="text-lg md:text-2xl lg:text-4xl font-bold tracking-tight max-w-5xl mx-auto leading-tight text-white drop-shadow-2xl">
              <div className="drop-shadow-lg">Đặt Sân Thể Thao</div>
              <div className="text-xl md:text-3xl lg:text-5xl font-extrabold my-1 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent drop-shadow-md">
                Nhanh Dễ Dàng
              </div>
              <span className="text-sm md:text-xl lg:text-3xl font-extrabold mt-1 block text-slate-100 drop-shadow-lg">
                Chọn Giờ Vào Đá Ngay
              </span>
            </h1>

            {/* NÚT HÀNH ĐỘNG DẪN SANG TRANG ĐẶT SÂN */}
            <div className="flex flex-wrap items-center justify-center">
              <Link
                href="/dat-san"
                className="inline-flex items-center gap-1.5 md:gap-2 py-2 px-4 text-xs md:py-3 md:px-6 md:text-base font-semibold rounded-full mt-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-xl shadow-emerald-500/30 transition-all hover:scale-105 cursor-pointer"
              >
                <span>⚽ Đặt Sân Ngay Hôm Nay</span>
                <ChevronRight className="w-3.5 h-3.5 md:w-5 md:h-5 stroke-[3]" />
              </Link>
            </div>
          </div>

          {/* THANH TIẾN TRÌNH 9 GIÂY CHO ẢNH */}
          {banners[currentBannerIndex]?.loai_banner === 'IMAGE' && banners.length > 1 && (
            <div className="absolute top-0 left-0 right-0 h-1 bg-white/15 z-20 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-100 ease-linear shadow-sm shadow-emerald-400"
                style={{ width: `${bannerProgress}%` }}
              />
            </div>
          )}



          {/* CÁC CHẤM CHUYỂN SLIDE Ở DƯỚI CÙNG HERO SECTION */}
          {banners.length > 1 && (
            <>
              <div className="absolute bottom-3 md:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 md:gap-2.5 bg-black/40 backdrop-blur-sm hover:bg-black/60 px-2.5 py-1 md:px-4 md:py-1.5 rounded-full border border-white/15 shadow-xl transition-colors">
                {banners.map((b, i) => (
                  <button
                    key={b.id || i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentBannerIndex(i);
                    }}
                    className={`transition-all rounded-full cursor-pointer ${
                      i === currentBannerIndex
                        ? 'w-5 md:w-8 h-1.5 md:h-2.5 bg-emerald-400 shadow-md shadow-emerald-400/60'
                        : 'w-1.5 md:w-2.5 h-1.5 md:h-2.5 bg-white/40 hover:bg-white/80'
                    }`}
                    title={`Chuyển đến banner ${i + 1}`}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* =====================================================================
            3. KHU VỰC ĐẶT SÂN THEO LOẠI SÂN THỂ THAO (LAYOUT CARD THỂ THAO HIỆN ĐẠI)
            ===================================================================== */}
        <section id="ma-tran-lich-san" className="py-12 sm:py-20 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div>
            {/* HEADER SECTION: TIÊU ĐỀ & MÔ TẢ */}
            <div className="flex flex-col items-center text-center mb-8 sm:mb-12">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold mb-3 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Hệ Thống Sân Thể Thao Đa Năng 24/7</span>
              </div>
              <h2 className={`text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Chọn Môn Thể Thao Để Đặt Sân
              </h2>
              <p className={`text-xs sm:text-sm mt-2 max-w-2xl ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Khám phá các loại sân thể thao đạt chuẩn quốc tế. Nhấn vào môn thể thao bạn muốn thi đấu để xem chi tiết danh sách sân và chọn khung giờ trống.
              </p>
              {selectedCoSoFilter && (
                <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-xs">
                  <span className="font-black text-emerald-400">
                    🏟️ Đang đặt sân tại: {selectedCoSoFilter.ten_co_so}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCoSoFilter(null);
                      router.replace('/', undefined, { shallow: true });
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold cursor-pointer"
                  >
                    Xem tất cả cơ sở
                  </button>
                </div>
              )}
            </div>

            {/* LƯỚI THẺ CÁC LOẠI SÂN (LAYOUT Y HỆT HÌNH ẢNH MẪU - ĐÃ XÓA CHỮ DƯỚI GẠCH ĐỎ) */}
            {isLoadingData ? (
              <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
                <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
                <p className="text-sm font-semibold">Đang tải danh mục môn thể thao từ CSDL SQL Server...</p>
              </div>
            ) : loaiSanList.filter((l) => !isDuBiPitch(l)).length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <p className="text-base font-bold">Chưa có loại sân nào được cập nhật trên hệ thống!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {loaiSanList.filter((l) => !isDuBiPitch(l)).map((loai) => {
                  const theme = getSportTheme(loai.ten_loai, loai.mo_ta, loai.icon);
                  return (
                    <div
                      key={loai.id}
                      onClick={() => router.push(`/dat-san?sport=${encodeURIComponent(loai.ten_loai)}`)}
                      className={`group relative rounded-3xl p-5 sm:p-6 border transition-all duration-300 cursor-pointer flex flex-col justify-between hover:-translate-y-1.5 hover:shadow-2xl ${
                        isDarkMode
                          ? 'bg-slate-900/90 border-slate-800/90 hover:border-emerald-500/60 hover:shadow-emerald-950/40'
                          : 'bg-white border-slate-200/90 hover:border-emerald-500/60 hover:shadow-emerald-100 shadow-md'
                      }`}
                    >
                      <div>
                        {/* HÀNG TRÊN: ICON THỂ THAO */}
                        <div className="flex items-start justify-between gap-2">
                          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl border shadow-inner ${
                            isDarkMode ? 'bg-slate-800/90 border-slate-700/80' : 'bg-slate-100 border-slate-300'
                          }`}>
                            <span>{theme.icon}</span>
                          </div>
                        </div>

                        {/* TÊN LOẠI SÂN & MÔ TẢ ĐẶC ĐIỂM (CHỈ HIỂN THỊ DỮ LIỆU THẬT TỪ CSDL) */}
                        <h3 className={`text-lg sm:text-xl font-black mt-4 tracking-tight group-hover:text-emerald-500 transition-colors ${
                          isDarkMode ? 'text-white' : 'text-slate-900'
                        }`}>
                          {loai.ten_loai}
                        </h3>
                        {loai.mo_ta && loai.mo_ta.trim() ? (
                          <p className={`text-xs mt-1.5 font-medium leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                            {loai.mo_ta.trim()}
                          </p>
                        ) : null}
                      </div>

                      {/* HÀNG DƯỚI: NÚT ĐẶT NGAY (ĐÃ XÓA 30+ CỤM SÂN THEO YÊU CẦU, CĂN PHẢI GỌN GÀNG) */}
                      <div className={`mt-6 pt-4 border-t flex items-center justify-end text-xs ${
                        isDarkMode ? 'border-slate-800' : 'border-slate-100'
                      }`}>
                        <span className="font-black text-emerald-500 flex items-center gap-1 group-hover:translate-x-1.5 transition-transform">
                          <span>Đặt ngay</span>
                          <span>→</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>


        {/* =====================================================================
            5. FOOTER & THÔNG TIN LIÊN HỆ DYNAMIC TỪ DATABASE
            ===================================================================== */}
        <Footer />
      </main>

      {/* =====================================================================
          2 NÚT TRÒN NHỎ NỔI GÓC PHẢI: ZALO & FACEBOOK
          ===================================================================== */}
      <div
        className={`fixed right-3 sm:right-5 z-[390] flex flex-col items-center gap-3.5 transition-all duration-200 ${
          cartCourts.length > 0 && !isMultiBookingModalOpen && !selectedSlot ? 'bottom-24' : 'bottom-5'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setCopiedZaloPhone(false);
            setIsZaloModalOpen(true);
          }}
          title="Liên hệ Zalo"
          aria-label="Liên hệ Zalo"
          className="relative w-11 h-11 rounded-full flex items-center justify-center group cursor-pointer"
        >
          <span className="absolute inset-0 rounded-full bg-[#0068FF]/45 animate-ping" />
          <span className="absolute -inset-1 rounded-full bg-[#0068FF]/25 animate-pulse" />
          <span className="relative w-11 h-11 rounded-full bg-[#0068FF] hover:bg-[#0055d4] text-white shadow-lg shadow-blue-600/35 border-2 border-white/90 flex items-center justify-center transition-transform group-hover:scale-110 group-active:scale-95">
            <span className="font-black text-[11px] tracking-tight leading-none">Zalo</span>
          </span>
        </button>
        <a
          href={aboutSocial.link_facebook || 'https://www.facebook.com'}
          target="_blank"
          rel="noopener noreferrer"
          title="Fanpage Facebook"
          aria-label="Fanpage Facebook"
          className="relative w-11 h-11 rounded-full flex items-center justify-center group"
        >
          <span className="absolute inset-0 rounded-full bg-[#1877F2]/45 animate-ping" />
          <span className="absolute -inset-1 rounded-full bg-[#1877F2]/25 animate-pulse" />
          <span className="relative w-11 h-11 rounded-full bg-[#1877F2] hover:bg-[#1464cf] text-white shadow-lg shadow-blue-700/35 border-2 border-white/90 flex items-center justify-center transition-transform group-hover:scale-110 group-active:scale-95">
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
            </svg>
          </span>
        </a>
      </div>

      {/* MODAL LIÊN HỆ ZALO (MÃ QR & SỐ ĐIỆN THOẠI) */}
      {isZaloModalOpen && (() => {
        const zaloPhone = aboutSocial.hotline || '0816344504';
        const zaloPhoneClean = zaloPhone.replace(/\D/g, '') || '0816344504';
        const zaloLink = aboutSocial.link_zalo || `https://zalo.me/${zaloPhoneClean}`;
        return (
          <div
            className="fixed inset-0 z-[500] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setIsZaloModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              {/* Header */}
              <div className="px-5 py-4 bg-gradient-to-r from-[#0068FF] to-blue-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-white text-[#0068FF] font-black text-xs flex items-center justify-center shadow-sm">
                    Zalo
                  </span>
                  <div>
                    <h3 className="text-sm font-black leading-tight">Liên Hệ Qua Zalo</h3>
                    <p className="text-[11px] text-blue-100">Quét mã QR hoặc kết bạn qua SĐT</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsZaloModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/20 text-white cursor-pointer transition-colors"
                  aria-label="Đóng modal Zalo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-5 flex flex-col items-center text-center space-y-4">
                <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-md">
                  <img
                    src="/images/zalo-qr.jpg"
                    alt="Mã QR Zalo"
                    className="w-52 h-52 object-contain rounded-xl"
                  />
                </div>

                <div className={`w-full p-3 rounded-2xl border flex items-center justify-between gap-2 ${
                  isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0068FF]/15 text-[#0068FF] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Số điện thoại Zalo
                      </div>
                      <div className="text-sm font-black tracking-wide truncate">
                        {zaloPhone}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(zaloPhone);
                      setCopiedZaloPhone(true);
                      setTimeout(() => setCopiedZaloPhone(false), 2000);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                      copiedZaloPhone
                        ? 'bg-emerald-500 text-slate-950'
                        : isDarkMode
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {copiedZaloPhone ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedZaloPhone ? 'Đã chép' : 'Sao chép'}</span>
                  </button>
                </div>

                <a
                  href={zaloLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 rounded-xl bg-[#0068FF] hover:bg-[#0055d4] text-white font-extrabold text-xs shadow-lg shadow-blue-600/25 transition-colors flex items-center justify-center gap-2"
                >
                  <span>Mở Zalo Chat Ngay</span>
                </a>
              </div>
            </div>
          </div>
        );
      })()}

      {/* =====================================================================
          FLOATING BAR: THANH GIỎ SÂN NỔI Ở ĐÁY MÀN HÌNH (DẠNG THU GỌN CAPSULE)
          Luôn hiển thị dạng thu gọn nhỏ gọn tinh tế, không chiếm diện tích màn hình
          ===================================================================== */}
      {cartCourts.length > 0 && !isMultiBookingModalOpen && !selectedSlot && (
        <div className="fixed bottom-3 right-3 sm:right-6 z-[400] max-w-[calc(100vw-24px)] p-2.5 sm:p-3 rounded-2xl border shadow-2xl backdrop-blur-2xl flex items-center gap-2.5 sm:gap-3 bg-slate-950/95 border-emerald-500/60 text-white ring-2 ring-emerald-500/25 shadow-emerald-950/60 animate-in slide-in-from-bottom duration-200">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0">
              <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
            </div>
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center ring-2 ring-slate-950">
              {cartCourts.length}
            </span>
          </div>
          <div className="text-xs">
            <p className="font-black text-amber-300">
              {cartCourts.length} sân thi đấu
            </p>
            <p className="font-mono text-emerald-400 font-black">{tongTienSanCart.toLocaleString('vi-VN')} đ</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setBookingForm((p) => ({
                ...p,
                ho_ten: currentUser?.ho_ten || p.ho_ten || '',
                so_dien_thoai: currentUser?.so_dien_thoai || p.so_dien_thoai || '',
              }));
              setMultiBookingStep('CART');
              setIsMultiBookingModalOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 hover:from-emerald-400 hover:to-teal-300 shadow-lg shadow-emerald-500/30 flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
          >
            <span>Xem Giỏ</span>
            <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
          </button>
        </div>
      )}

    </>
  );
}
