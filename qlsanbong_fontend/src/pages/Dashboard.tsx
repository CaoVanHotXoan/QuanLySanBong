import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import {
  LayoutDashboard, Calendar, CalendarClock, CalendarDays, Repeat, Layers, Clock,
  Coffee, Users, BarChart3, Plus, Edit2, Trash2, Search, Bell, User, LogOut,
  CheckCircle2, AlertCircle, XCircle, X, CreditCard, Tag, DollarSign, Activity,
  PackagePlus, Receipt, QrCode, ShieldCheck, Sun, Moon, ChevronLeft, ChevronRight,
  ChevronDown, SlidersHorizontal, Flame, ArrowUpRight, TrendingUp, Download, Check,
  RefreshCw, ArrowLeftRight, Trophy, Sparkles, MapPin, Phone, Mail, FileText,
  Filter, Eye, Shield, ShoppingCart, Percent, FolderTree, Lock, ShieldAlert,
  ArrowLeft, Upload, ImageIcon, Loader2, Minus, PieChart, ExternalLink, Zap,
  BarChart, MessageSquare, MessageSquareReply, Send, Save, Menu, Code2, RotateCcw,
  Landmark, Ticket, Building2, Crown, Wallet
} from 'lucide-react';
const LocationPickerMap = dynamic(() => import('../components/LocationPickerMap'), { ssr: false });
import SoccerLoader from '../components/SoccerLoader';
import { useDashboardWorkspace } from '../hooks/useDashboardWorkspace';
import { AuthUser } from './Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem } from '../services/contentService';
import SwaggerApiDocs from '../components/SwaggerApiDocs';
import SoccerBallIcon from '../components/dashboard/SoccerBallIcon';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../types/dashboard';
import AdminOwnerPackageTabs from '../components/dashboard/AdminOwnerPackageTabs';
import OwnerPortalTabs from '../components/dashboard/OwnerPortalTabs';
import OverviewTab from '../components/dashboard/OverviewTab';
import BookingAndServiceTabs from '../components/dashboard/BookingAndServiceTabs';
import SystemAndContentTabs from '../components/dashboard/SystemAndContentTabs';
import DashboardModals from '../components/dashboard/DashboardModals';

export function DashboardWorkspace({ portalMode = 'ADMIN' }: { portalMode?: 'ADMIN' | 'CHU_SAN' }) {
  const ctx = useDashboardWorkspace(portalMode);
  const {
    isDarkMode,
    toggleTheme,
    router,
    isAuthChecking,
    isAuthorized,
    activeTab,
    setActiveTab,
    ownerCoSoList,
    selectedOwnerCoSoId,
    setSelectedOwnerCoSoId,
    reportStartDate,
    setReportStartDate,
    reportEndDate,
    setReportEndDate,
    reportFacilityId,
    setReportFacilityId,
    isReportModalOpen,
    setIsReportModalOpen,
    isExportingReport,
    currentAdminUser,
    courtList,
    isLoading,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    selectedDate,
    setSelectedDate,
    toastMessage,
    setToastMessage,
    bookingForm,
    setBookingForm,
    checkIsAdmin,
    handleAdminLogout,
    handleExportFacilityReport,
    loadAllDataFromBackend,
    openOwnerPackageModal,
    recalculateBookingPrice,
    activeSidebarGroups,
    pendingConciergeRequestCount,
    activeOwnerCoSo,
    activeOwnerLostPkg,
    activeOwnerPkgExpired,
    activeOwnerMaxCourts,
    activeOwnerHasPos,
    activeOwnerHasVoucher
  } = ctx;

  const [demoTransferEnabled, setDemoTransferEnabled] = useState<boolean>(false);
  const [isTogglingDemoTransfer, setIsTogglingDemoTransfer] = useState<boolean>(false);

  const shiftSelectedDate = (deltaDays: number) => {
    const base = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    base.setDate(base.getDate() + deltaDays);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    const nextIso = `${y}-${m}-${d}`;
    setSelectedDate(nextIso);
    const calcs = recalculateBookingPrice(bookingForm.ma_san, nextIso, bookingForm.gio_bat_dau, bookingForm.gio_ket_thuc);
    setBookingForm({ ...bookingForm, ngay_da: nextIso, ...calcs });
  };

  useEffect(() => {
    if (portalMode !== 'ADMIN' || !isAuthorized) return;
    fetch(`${API_BASE}/thanh-toan/che-do-demo`)
      .then((r) => r.json())
      .then((json) => {
        if (json?.success) {
          setDemoTransferEnabled(Boolean(json.demo_chuyen_khoan));
        }
      })
      .catch(() => {});
  }, [portalMode, isAuthorized]);

  const handleToggleDemoTransfer = async () => {
    if (isTogglingDemoTransfer) return;
    const nextValue = !demoTransferEnabled;
    setIsTogglingDemoTransfer(true);
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/che-do-demo`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ enabled: nextValue }),
      });
      const json = await res.json();
      if (res.ok && json?.success) {
        setDemoTransferEnabled(Boolean(json.demo_chuyen_khoan));
        setToastMessage?.({
          type: 'success',
          message: json.message || (nextValue ? 'Đã bật chế độ Demo chuyển khoản.' : 'Đã bật chế độ Chuyển khoản thật.'),
        });
      } else {
        setToastMessage?.({ type: 'error', message: json?.message || 'Không thể đổi chế độ chuyển khoản.' });
      }
    } catch {
      setToastMessage?.({ type: 'error', message: 'Lỗi kết nối máy chủ khi đổi chế độ chuyển khoản.' });
    } finally {
      setIsTogglingDemoTransfer(false);
    }
  };

  if (isAuthChecking || !isAuthorized) {
    return <SoccerLoader message={portalMode === 'CHU_SAN' ? 'Đang kiểm tra quyền Chủ sân...' : 'Đang kiểm tra quyền Quản trị viên...'} fullScreen={true} />;
  }

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${isDarkMode ? 'dark bg-[#070d1e] text-white bg-pitch-grid' : 'bg-[#f4f7f5] text-[#0f172a]'}`}>
      <Head>
        <title>{portalMode === 'CHU_SAN' ? 'Sport 247 - Dashboard Chủ Sân' : 'Sport 247 - Dashboard Quản Trị Sàn'}</title>
        <meta name="description" content="Hệ thống điều hành và quản trị sân bóng đá chuyên nghiệp Sport 247." />
      </Head>

      {/* TOAST THÔNG BÁO NỔI */}
      {toastMessage && typeof document !== 'undefined' && createPortal(
        <div
          role={toastMessage.type === 'error' ? 'alert' : 'status'}
          aria-live={toastMessage.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-[9999] max-w-[calc(100vw-2rem)] flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-xl transition-all duration-300 animate-slide-in ${toastMessage.type === 'success'
            ? isDarkMode
              ? 'bg-[#0f2416] border-emerald-500 text-emerald-200'
              : 'bg-emerald-50 border-emerald-500 text-[#064e3b] font-black shadow-xl'
            : toastMessage.type === 'error'
              ? isDarkMode
                ? 'bg-rose-950 border-rose-500 text-rose-200'
                : 'bg-rose-50 border-rose-500 text-[#881337] font-black shadow-xl'
              : isDarkMode
                ? 'bg-[#0a1b24] border-cyan-500 text-cyan-200'
                : 'bg-blue-50 border-blue-500 text-[#1e3a8a] font-black shadow-xl'
            }`}
        >
          {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
          {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
          {toastMessage.type === 'info' && <Activity className="w-5 h-5 text-cyan-600 shrink-0" />}
          <span className="text-xs sm:text-sm font-black">{toastMessage.message}</span>
          <button onClick={() => setToastMessage(null)} className={`p-1 rounded-lg transition-colors ml-1 ${isDarkMode ? 'text-slate-200 hover:bg-white/10' : 'text-slate-900 hover:bg-black/10'}`}>
            <X className="w-4 h-4" />
          </button>
        </div>,
        document.body
      )}

      {/* HIỆU ỨNG LOADING VÒNG 12 TRÁI BANH XOAY TRÒN KHI ĐỒNG BỘ DỮ LIỆU */}
      {isLoading && <SoccerLoader message="Đang đồng bộ dữ liệu hệ thống..." fullScreen={true} />}

      <div className="flex h-screen overflow-hidden">
        {/* =====================================================================
            1. MOBILE & TABLET OVERLAY & SIDEBAR DRAWER (< 1024px)
            ===================================================================== */}
        {/* Lớp phủ nền mờ cho Mobile & Tablet: Bấm ra ngoài sẽ đóng menu */}
        <div
          className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300 lg:hidden ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          onClick={() => setIsMobileMenuOpen(false)}
        />

        <aside
          className={`fixed top-0 left-0 bottom-0 z-50 w-72 lg:w-[72px] lg:hover:w-64 xl:hover:w-72 shrink-0 border-r flex flex-col justify-between transition-all duration-300 ease-in-out group/sidebar overflow-hidden shadow-2xl lg:shadow-lg lg:relative lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
            }`}
        >
          <div className="flex flex-col h-full overflow-hidden">
            {/* Logo Thương Hiệu: SPORT 247 ADMIN & Nút đóng Mobile */}
            <div className={`p-3.5 flex items-center justify-between border-b shrink-0 overflow-hidden ${isDarkMode ? 'border-emerald-900/40' : 'border-slate-200'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-md shadow-emerald-500/25 ring-2 ring-emerald-400/40 shrink-0 mx-auto lg:group-hover/sidebar:mx-0 transition-all p-1">
                  <img src="/logo-bird-transparent.png" alt="Logo" className="w-full h-full object-contain" />
                </div>
                <div className="block lg:hidden lg:group-hover/sidebar:block whitespace-nowrap overflow-hidden transition-all duration-300">
                  <h1 className="text-base font-black tracking-tight flex items-center gap-1 leading-none">
                    <span className={isDarkMode ? 'text-white' : 'text-[#0f172a]'}>SPORT247</span>
                    <span className="text-emerald-600">{portalMode === 'CHU_SAN' ? 'CHỦ SÂN' : 'ADMIN'}</span>
                  </h1>
                  <p className={`text-[9px] uppercase font-black tracking-widest mt-1 flex items-center gap-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {portalMode === 'CHU_SAN' ? 'Quản Lý Cơ Sở Sân' : 'Quản Trị Hệ Thống Sàn'}
                  </p>
                </div>
              </div>

              {/* Nút đóng Sidebar trên Mobile & Tablet */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block lg:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Đóng sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Menu Phân Cấp Dạng Cây Theo Vai Trò (ADMIN vs CHỦ SÂN) */}
            <nav className="flex-1 p-2 space-y-3 overflow-y-auto overflow-x-hidden">
              {activeSidebarGroups.map((group, gIdx) => {
                const GroupIcon = group.groupIcon;
                return (
                  <div key={gIdx} className="space-y-1">
                    {/* Tiêu đề nhóm */}
                    <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400 border-b border-slate-100 dark:border-emerald-950/60 pb-1 mb-1 justify-start lg:justify-center lg:group-hover/sidebar:justify-start">
                      <GroupIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap truncate">{group.groupTitle}</span>
                    </div>

                    {/* Danh sách mục con trong nhóm */}
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const ItemIcon = item.icon;
                        const isActive = activeTab === item.id;
                        const itemBadge = item.id === 'YEU_CAU_DAT_HO'
                          ? (pendingConciergeRequestCount > 0 ? String(pendingConciergeRequestCount) : '')
                          : item.badge;
                        const isTabLocked =
                          portalMode === 'CHU_SAN' &&
                          activeOwnerCoSo &&
                          ((item.id === 'NGUOI_DUNG' && !activeOwnerHasPos) ||
                            (item.id === 'VOUCHER' && !activeOwnerHasVoucher));
                        return (
                          <button
                            key={item.id}
                            onClick={() => {
                              setActiveTab(item.id as TabType);
                              setIsMobileMenuOpen(false);
                            }}
                            title={isTabLocked ? `${item.label} (Cần nâng cấp gói dịch vụ)` : item.label}
                            className={`w-full flex items-center justify-between lg:justify-center lg:group-hover/sidebar:justify-between px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer group ${isActive
                              ? isDarkMode
                                ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-green-400 text-slate-950 shadow-md shadow-emerald-500/25 scale-[1.02]'
                                : 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                              : isDarkMode
                                ? 'text-slate-200 hover:text-white hover:bg-emerald-950/40'
                                : 'text-[#0f172a] hover:text-emerald-800 hover:bg-emerald-50'
                              }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="inline lg:hidden lg:group-hover/sidebar:inline text-slate-400 group-hover:text-emerald-500 font-mono text-[10px]">├─</span>
                              <ItemIcon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white lg:text-slate-950 stroke-[3]' : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} />
                              <span className="inline lg:hidden lg:group-hover/sidebar:inline truncate whitespace-nowrap">{item.label}</span>
                            </div>

                            {isTabLocked ? (
                              <Lock className="inline lg:hidden lg:group-hover/sidebar:inline w-3.5 h-3.5 text-amber-500 shrink-0" />
                            ) : itemBadge && (
                              <span
                                className={`inline lg:hidden lg:group-hover/sidebar:inline text-[9px] px-1.5 py-0.5 rounded-md font-bold shrink-0 ${isActive
                                  ? 'bg-slate-950 text-white dark:bg-slate-900 dark:text-emerald-300'
                                  : itemBadge === 'HOT'
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  }`}
                              >
                                {itemBadge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Footer Nút Điều Hướng Nhanh & User Info */}
            <div className={`p-2.5 border-t shrink-0 space-y-2 overflow-hidden ${isDarkMode ? 'border-emerald-900/40 bg-[#070d1e]' : 'border-slate-200 bg-slate-50'}`}>
              {/* Chuyển đổi giữa Dashboard Sàn Admin <-> Dashboard Chủ Sân <-> Quầy POS */}
              {portalMode === 'ADMIN' ? (
                <button
                  type="button"
                  onClick={() => router.push('/chusan-dashboard')}
                  title="Mở Dashboard Chủ Sân"
                  className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300'
                    }`}
                >
                  <Building2 className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Dashboard Chủ Sân</span>
                </button>
              ) : !checkIsAdmin(currentAdminUser) && (!activeOwnerCoSo || !activeOwnerHasPos) ? (
                <button
                  type="button"
                  disabled
                  title={
                    activeOwnerPkgExpired
                      ? `Gói phần mềm của cơ sở "${activeOwnerCoSo?.ten_co_so}" đã hết hạn. Vui lòng gia hạn để mở Quầy POS.`
                      : `Quầy Thu Ngân POS chỉ mở từ Gói 2 - Tiêu Chuẩn trở lên (Hiện tại: ${activeOwnerCoSo?.ten_goi || 'Chưa gán gói'}).`
                  }
                  className={`w-full flex items-center justify-between lg:justify-center lg:group-hover/sidebar:justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-black cursor-not-allowed opacity-60 border ${isDarkMode
                    ? 'bg-slate-800/60 text-slate-400 border-slate-700'
                    : 'bg-slate-200/70 text-slate-500 border-slate-300'
                    }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quầy Thu Ngân POS</span>
                  </span>
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500 font-black shrink-0">
                    Gói 2+
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/management-system')}
                  title="Mở Quầy Thu Ngân POS"
                  className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                    ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/30'
                    : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300'
                    }`}
                >
                  <Zap className="w-4 h-4 text-sky-500 shrink-0" />
                  <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quầy Thu Ngân POS</span>
                </button>
              )}

              {/* Nút Quay Về Trang Chủ */}
              <button
                type="button"
                onClick={() => router.push('/')}
                title="Quay về Trang Chủ"
                className={`w-full flex items-center justify-start lg:justify-center lg:group-hover/sidebar:justify-start gap-2.5 px-2.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm ${isDarkMode
                  ? 'bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-800/40'
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}
              >
                <ArrowLeft className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="inline lg:hidden lg:group-hover/sidebar:inline whitespace-nowrap">Quay Về Trang Chủ</span>
              </button>

              {/* Thông tin Admin User */}
              <div className="flex items-center justify-between gap-2 overflow-hidden">
                <div className="flex items-center gap-2.5 truncate justify-start lg:justify-center lg:group-hover/sidebar:justify-start w-full lg:w-auto">
                  {currentAdminUser?.anh_dai_dien ? (
                    <img
                      src={currentAdminUser.anh_dai_dien}
                      alt={currentAdminUser.ho_ten || 'Admin'}
                      title={currentAdminUser?.ho_ten || 'Admin'}
                      className="w-9 h-9 rounded-xl object-cover border border-emerald-500/40 shadow-sm shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const fallback = e.currentTarget.parentElement?.querySelector('.admin-avatar-fallback');
                        if (fallback) (fallback as HTMLElement).style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div
                    className={`admin-avatar-fallback w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                      currentAdminUser?.anh_dai_dien ? 'hidden' : 'flex'
                    }`}
                    title={currentAdminUser?.ho_ten || 'Admin'}
                  >
                    {currentAdminUser?.ho_ten ? currentAdminUser.ho_ten.charAt(0).toUpperCase() : 'AD'}
                  </div>
                  <div className="block lg:hidden lg:group-hover/sidebar:block truncate">
                    <div className={`text-xs font-black truncate ${isDarkMode ? 'text-white' : 'text-[#0f172a]'}`} title={currentAdminUser?.ho_ten || 'Admin'}>
                      {currentAdminUser?.ho_ten || 'Admin Quản Trị'}
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleAdminLogout}
                  className={`flex lg:hidden lg:group-hover/sidebar:flex p-1.5 rounded-lg transition-all cursor-pointer shrink-0 ${isDarkMode ? 'text-rose-400 hover:bg-rose-500/20' : 'text-rose-600 hover:bg-rose-100'}`}
                  title="Đăng xuất khỏi Dashboard"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* =====================================================================
            2. KHU VỰC NỘI DUNG CHÍNH (MAIN CONTENT AREA)
            ===================================================================== */}
        <div className="flex-1 flex flex-col h-full overflow-hidden w-full max-w-full min-w-0">
          {/* TOP NAVBAR HEADER VỚI NÚT HAMBURGER MOBILE & TABLET */}
          <header className={`h-16 px-3 sm:px-4 md:px-6 border-b flex items-center justify-between shrink-0 transition-colors duration-300 z-10 w-full max-w-full min-w-0 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-300 shadow-sm'}`}>
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              {/* Nút Hamburger Menu: HIỆN TRÊN MOBILE & TABLET (block lg:hidden) */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer block lg:hidden shrink-0 ${isDarkMode
                  ? 'border-emerald-800/80 bg-emerald-950/40 text-emerald-400 hover:bg-emerald-900/60'
                  : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                aria-label="Toggle Mobile Sidebar Menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5 text-rose-500" /> : <Menu className="w-5 h-5 text-emerald-500" />}
              </button>

              <div className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-lg border text-xs font-black uppercase tracking-wider shrink-0 ${isDarkMode ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-[#064e3b]'}`}>
                <img src="/logo-bird-transparent.png" alt="Logo" className="w-4 h-4 object-contain inline-block" />
                <span className="hidden sm:inline">SPORT 247</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Bộ chọn Cơ Sở + Thời Hạn Gói dành cho Chủ Sân (/chusan-dashboard) */}
              {portalMode === 'CHU_SAN' && ownerCoSoList.length > 0 && (
                <div className="hidden md:flex items-center gap-2">
                  {activeOwnerCoSo && (() => {
                    const expStr = activeOwnerCoSo.ngay_het_han_goi ? formatVNDate(String(activeOwnerCoSo.ngay_het_han_goi)) : null;
                    const daysLeft = activeOwnerCoSo.so_ngay_con_lai !== undefined && activeOwnerCoSo.so_ngay_con_lai !== null
                      ? Number(activeOwnerCoSo.so_ngay_con_lai)
                      : (activeOwnerCoSo.ngay_het_han_goi
                          ? Math.ceil((new Date(activeOwnerCoSo.ngay_het_han_goi).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                          : null);
                    const isSoon = !activeOwnerPkgExpired && daysLeft !== null && daysLeft <= 5;
                    return (
                      <button
                        type="button"
                        onClick={() => openOwnerPackageModal()}
                        title="Nhấn để gia hạn hoặc nâng cấp gói phần mềm"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                          activeOwnerPkgExpired
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 hover:bg-rose-500/25'
                            : isSoon
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 hover:bg-amber-500/25'
                              : isDarkMode
                                ? 'bg-sky-500/15 border-sky-500/35 text-sky-300 hover:bg-sky-500/25'
                                : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        {activeOwnerLostPkg ? (
                          <span>Đã hết hạn • Mất gói</span>
                        ) : activeOwnerPkgExpired ? (
                          <span>Hết hạn: {expStr || 'Đã hết hạn'}</span>
                        ) : expStr ? (
                          <span>
                            HSD: {expStr}
                            {daysLeft !== null ? ` (${daysLeft <= 0 ? 'Hôm nay' : `còn ${daysLeft} ngày`})` : ''}
                          </span>
                        ) : (
                          <span>Thời hạn: Vĩnh viễn</span>
                        )}
                      </button>
                    );
                  })()}
                  <select
                    value={selectedOwnerCoSoId ?? ''}
                    onChange={(e) => {
                      const newId = Number(e.target.value);
                      setSelectedOwnerCoSoId(newId);
                      loadAllDataFromBackend(true, newId);
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-black outline-none cursor-pointer max-w-[230px] ${
                      isDarkMode
                        ? 'bg-[#101c3d] border-amber-500/40 text-amber-300'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {ownerCoSoList.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        📍 {cs.ten_co_so}
                      </option>
                    ))}
                  </select>
                  {activeOwnerCoSo && (
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal()}
                      title={
                        activeOwnerLostPkg
                          ? 'Gói đã hết hạn & bị thu hồi — Nhấn để gia hạn bằng Ví Thu Hộ hoặc QR PayOS'
                          : activeOwnerCoSo.ngay_het_han_goi
                            ? `Hết hạn gói: ${String(activeOwnerCoSo.ngay_het_han_goi).substring(0, 10)} (Nhấn để gia hạn / nâng cấp)`
                            : 'Nhấn để xem / nâng cấp gói phần mềm'
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-black transition-all cursor-pointer ${
                        activeOwnerPkgExpired
                          ? 'bg-rose-500/15 border-rose-500/40 text-rose-500 hover:bg-rose-500/25'
                          : isDarkMode
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                            : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                      }`}
                    >
                      <Crown className="w-3.5 h-3.5 text-amber-400" />
                      <span>{activeOwnerCoSo.ten_goi || 'Đã mất gói'}</span>
                      {activeOwnerPkgExpired ? (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px]">
                          {activeOwnerLostPkg ? 'MẤT GÓI • GIA HẠN NGAY' : 'HẾT HẠN'}
                        </span>
                      ) : (
                        <span className="text-[10px] opacity-80">
                          ({activeOwnerMaxCourts !== null ? `${courtList.length}/${activeOwnerMaxCourts} sân` : '∞ sân'})
                        </span>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Nút bật/tắt chế độ Demo chuyển khoản đặt sân (Chỉ hiện cho Admin sàn ở mục OpenAPI) */}
              {portalMode === 'ADMIN' && activeTab === 'OPENAPI' && (
              <button
                type="button"
                disabled={isTogglingDemoTransfer}
                onClick={handleToggleDemoTransfer}
                title={
                  demoTransferEnabled
                    ? 'Đang ở chế độ DEMO: bấm "Tôi đã chuyển khoản" trên modal QR sẽ xác nhận thành công ngay. Nhấn để chuyển về Chạy thật.'
                    : 'Đang ở chế độ Chạy thật (PayOS). Nhấn để bật chế độ Demo chuyển khoản nhanh.'
                }
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black shadow-xs transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-60 ${
                  demoTransferEnabled
                    ? isDarkMode
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-300 ring-2 ring-amber-500/25'
                      : 'bg-amber-50 border-amber-400 text-amber-800 ring-2 ring-amber-400/25'
                    : isDarkMode
                      ? 'bg-[#101c3d] border-sky-500/40 text-sky-300 hover:border-sky-400'
                      : 'bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100'
                }`}
              >
                <QrCode className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">
                  {demoTransferEnabled ? 'CK Demo: BẬT' : 'CK Thật: BẬT'}
                </span>
                <span
                  className={`w-7 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                    demoTransferEnabled ? 'bg-amber-500 justify-end' : 'bg-emerald-500 justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
                </span>
              </button>
              )}

              {/* Nút OpenAPI (Chỉ hiện cho Admin sàn) */}
              {portalMode === 'ADMIN' && (
              <button
                type="button"
                onClick={() => setActiveTab(activeTab === 'OPENAPI' ? 'OVERVIEW' : 'OPENAPI')}
                title={activeTab === 'OPENAPI' ? 'Quay lại Bảng điều khiển (Dashboard)' : 'Mở tab tài liệu OpenAPI (Swagger UI) ngay trong Dashboard'}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-black shadow-xs transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${
                  activeTab === 'OPENAPI'
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500/40'
                    : isDarkMode
                      ? 'bg-[#14261d] border-emerald-500/40 text-emerald-300 hover:bg-[#1b3528] hover:border-emerald-400'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100 hover:border-emerald-400'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${activeTab === 'OPENAPI' ? 'bg-white' : 'bg-[#49cc90]'} animate-pulse`}></span>
                <span className="font-mono tracking-tight font-extrabold">OpenAPI</span>
                <Code2 className="w-3.5 h-3.5" />
              </button>
              )}

              {/* Ô chọn & hiển thị ngày theo định dạng DD/MM/YYYY chuẩn Việt Nam */}
              <div className={`${portalMode === 'CHU_SAN' ? 'hidden md:flex' : 'flex'} relative items-center gap-2 px-3 py-1.5 sm:px-3.5 rounded-xl border text-xs font-black shadow-sm transition-all hover:border-emerald-500 cursor-pointer ${isDarkMode ? 'bg-[#101c3d] border-emerald-800/60 text-emerald-200' : 'bg-white border-slate-300 text-[#0f172a]'
                }`}>
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-black tracking-wide font-mono text-xs whitespace-nowrap">
                  {(() => {
                    if (!selectedDate) return 'Chọn ngày';
                    const parts = selectedDate.split('-');
                    if (parts.length === 3) {
                      return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
                    }
                    return selectedDate;
                  })()}
                </span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedDate(e.target.value);
                    const calcs = recalculateBookingPrice(bookingForm.ma_san, e.target.value, bookingForm.gio_bat_dau, bookingForm.gio_ket_thuc);
                    setBookingForm({ ...bookingForm, ngay_da: e.target.value, ...calcs });
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
              </div>

              {(portalMode === 'CHU_SAN' || (portalMode === 'ADMIN' && activeTab === 'OVERVIEW')) && (
                <button
                  type="button"
                  onClick={() => {
                    if (portalMode === 'CHU_SAN') {
                      setReportFacilityId(selectedOwnerCoSoId);
                    }
                    setIsReportModalOpen(true);
                  }}
                  disabled={portalMode === 'CHU_SAN' && ownerCoSoList.length === 0}
                  title="Điều chỉnh thông tin và xuất báo cáo Excel"
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border text-[11px] sm:text-xs font-black transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isDarkMode
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Xuất Excel</span>
                </button>
              )}

              <button
                onClick={(e) => toggleTheme(e)}
                className={`p-2 rounded-xl border transition-all cursor-pointer ${isDarkMode ? 'bg-[#101c3d] border-emerald-800/40 text-amber-400 hover:bg-emerald-900/40' : 'bg-white border-slate-300 text-[#0f172a] hover:bg-slate-50'}`}
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-emerald-700" />}
              </button>
            </div>
          </header>

          {/* THANH TIỆN ÍCH GỌN TRÊN MOBILE CHO CHỦ SÂN (< 768px) */}
          {portalMode === 'CHU_SAN' && (
            <div className={`md:hidden px-3 py-2 border-b flex items-center justify-between gap-2 ${
              isDarkMode ? 'bg-[#0b132b]/95 border-emerald-900/50 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
            }`}>
              {ownerCoSoList.length > 0 ? (
                <select
                  aria-label="Chọn cơ sở"
                  value={selectedOwnerCoSoId ?? ''}
                  onChange={(e) => {
                    const newId = Number(e.target.value);
                    setSelectedOwnerCoSoId(newId);
                    loadAllDataFromBackend(true, newId);
                  }}
                  className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border text-[11px] font-black outline-none truncate ${
                    isDarkMode
                      ? 'bg-[#101c3d] border-amber-500/40 text-amber-300'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {ownerCoSoList.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      📍 {cs.ten_co_so}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] font-bold text-slate-400 truncate">Chưa có cơ sở</span>
              )}

              {/* Bộ chọn ngày 1 chạm trên mobile */}
              <div className={`flex items-center rounded-xl border shrink-0 ${
                isDarkMode ? 'bg-[#101c3d] border-emerald-800/60 text-emerald-200' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}>
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(-1)}
                  className="p-1.5 hover:text-emerald-500 cursor-pointer"
                  aria-label="Ngày trước"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="relative px-1.5 py-1 text-[11px] font-mono font-black flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>
                    {selectedDate && selectedDate.split('-').length === 3
                      ? `${selectedDate.split('-')[2]}/${selectedDate.split('-')[1]}`
                      : 'Ngày'}
                  </span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (!e.target.value) return;
                      setSelectedDate(e.target.value);
                      const calcs = recalculateBookingPrice(bookingForm.ma_san, e.target.value, bookingForm.gio_bat_dau, bookingForm.gio_ket_thuc);
                      setBookingForm({ ...bookingForm, ngay_da: e.target.value, ...calcs });
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => shiftSelectedDate(1)}
                  className="p-1.5 hover:text-emerald-500 cursor-pointer"
                  aria-label="Ngày sau"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeOwnerCoSo && (
                <button
                  type="button"
                  onClick={() => openOwnerPackageModal()}
                  className={`px-2 py-1.5 rounded-xl border text-[10px] font-black flex items-center gap-1 shrink-0 cursor-pointer ${
                    activeOwnerPkgExpired
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                      : isDarkMode
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  }`}
                  title="Xem / gia hạn gói phần mềm"
                >
                  <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                  <span>{activeOwnerPkgExpired ? 'Gia hạn' : (activeOwnerCoSo.ten_goi || 'Gói').split(' ')[0]}</span>
                </button>
              )}
            </div>
          )}

          {(portalMode === 'CHU_SAN' || portalMode === 'ADMIN') && isReportModalOpen && (
            <div
              className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isExportingReport) {
                  setIsReportModalOpen(false);
                }
              }}
            >
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="facility-report-title"
                className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden ${
                  isDarkMode ? 'bg-[#101c3d] border-emerald-800/60 text-white' : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className={`flex items-start justify-between gap-4 p-5 border-b ${
                  isDarkMode ? 'border-emerald-900/50' : 'border-slate-200'
                }`}>
                  <div>
                    <h2 id="facility-report-title" className="text-lg font-black">
                      {portalMode === 'ADMIN' ? 'Xuất báo cáo Tổng quan sàn' : 'Điều chỉnh báo cáo'}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {portalMode === 'ADMIN'
                        ? 'Chọn khoảng thời gian muốn xuất báo cáo Excel toàn sàn.'
                        : 'Chọn cơ sở và khoảng thời gian muốn đưa vào file Excel.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    disabled={isExportingReport}
                    aria-label="Đóng hộp thoại báo cáo"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  {portalMode === 'CHU_SAN' && (
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      Cơ sở
                      <select
                        value={reportFacilityId ?? ''}
                        onChange={(event) => setReportFacilityId(Number(event.target.value) || null)}
                        disabled={ownerCoSoList.length === 0 || isExportingReport}
                        className={`w-full px-3 py-2.5 rounded-xl border text-sm outline-none ${
                          isDarkMode ? 'bg-[#070d1e] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'
                        }`}
                      >
                        <option value="">Chọn cơ sở</option>
                        {ownerCoSoList.map((facility) => (
                          <option key={facility.id} value={facility.id}>{facility.ten_co_so}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      Từ ngày
                      <div className={`relative flex items-center justify-between w-full px-3 py-2.5 rounded-xl border text-sm ${
                        isDarkMode ? 'bg-[#070d1e] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'
                      }`}>
                        <span className="font-medium">
                          {reportStartDate ? reportStartDate.split('-').reverse().join('/') : 'dd/mm/yyyy'}
                        </span>
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <input
                          type="date"
                          value={reportStartDate}
                          max={reportEndDate || undefined}
                          onChange={(event) => setReportStartDate(event.target.value)}
                          onClick={(event) => {
                            try { (event.currentTarget as any).showPicker?.(); } catch {}
                          }}
                          disabled={isExportingReport}
                          aria-label="Từ ngày"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        />
                      </div>
                    </label>
                    <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      Đến ngày
                      <div className={`relative flex items-center justify-between w-full px-3 py-2.5 rounded-xl border text-sm ${
                        isDarkMode ? 'bg-[#070d1e] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'
                      }`}>
                        <span className="font-medium">
                          {reportEndDate ? reportEndDate.split('-').reverse().join('/') : 'dd/mm/yyyy'}
                        </span>
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <input
                          type="date"
                          value={reportEndDate}
                          min={reportStartDate || undefined}
                          onChange={(event) => setReportEndDate(event.target.value)}
                          onClick={(event) => {
                            try { (event.currentTarget as any).showPicker?.(); } catch {}
                          }}
                          disabled={isExportingReport}
                          aria-label="Đến ngày"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                        />
                      </div>
                    </label>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {portalMode === 'ADMIN'
                      ? 'Báo cáo gồm 4 sheet: Tổng quan sàn, Doanh thu theo ngày, Cơ cấu gói phần mềm và Giao dịch gói. Khoảng xuất tối đa 1 năm.'
                      : 'Báo cáo gồm tổng quan, doanh thu theo ngày, chi tiết đơn và hoàn tiền. Khoảng xuất tối đa 1 năm.'}
                  </p>
                </div>

                <div className={`flex justify-end gap-2 p-4 border-t ${
                  isDarkMode ? 'border-emerald-900/50 bg-[#0b132b]/60' : 'border-slate-200 bg-slate-50'
                }`}>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    disabled={isExportingReport}
                    className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFacilityReport}
                    disabled={isExportingReport || (portalMode === 'CHU_SAN' && !reportFacilityId)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isExportingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    {isExportingReport ? 'Đang tạo file...' : 'Xuất file báo cáo'}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* BODY HIỂN THỊ NỘI DUNG TỪNG TAB */}
          <div className={`flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 w-full max-w-full min-w-0 ${portalMode === 'CHU_SAN' ? 'pb-24 lg:pb-6' : ''}`}>

            <AdminOwnerPackageTabs ctx={ctx} />
            <OwnerPortalTabs ctx={ctx} />
            {/* =================================================================
                TAB OPENAPI: TÀI LIỆU TOÀN BỘ API DỰ ÁN (SWAGGER UI)
                ================================================================= */}
            {activeTab === 'OPENAPI' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                <SwaggerApiDocs
                  standalone={false}
                  onBackToDashboard={() => setActiveTab('OVERVIEW')}
                  isDarkMode={isDarkMode}
                />
              </div>
            )}

            <OverviewTab ctx={ctx} />
            <BookingAndServiceTabs ctx={ctx} />
            <SystemAndContentTabs ctx={ctx} />

          </div>
        </div>
      </div>

      <DashboardModals ctx={ctx} />

      {/* THANH ĐIỀU HƯỚNG DƯỚI CÙNG CHO CHỦ SÂN TRÊN ĐIỆN THOẠI (< 1024px) */}
      {portalMode === 'CHU_SAN' && (
        <nav
          aria-label="Điều hướng nhanh Chủ Sân"
          className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t backdrop-blur-xl px-2 flex items-center justify-around shadow-2xl ${
            isDarkMode ? 'bg-[#0b132b]/95 border-emerald-900/50 text-slate-300' : 'bg-white/95 border-slate-200 text-slate-700'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('OVERVIEW')}
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'OVERVIEW' ? 'text-emerald-500 font-black' : ''
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Tổng quan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DON_DAT_THANH_TOAN')}
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'DON_DAT_THANH_TOAN' ? 'text-emerald-500 font-black' : ''
            }`}
          >
            <Receipt className="w-5 h-5" />
            <span>Đơn đặt</span>
          </button>

          <button
            type="button"
            onClick={() => router.push('/management-system')}
            className="-mt-5 flex flex-col items-center justify-center gap-0.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-[10px] shadow-lg shadow-emerald-500/30 border-2 border-white dark:border-[#0b132b] cursor-pointer active:scale-95 transition-transform"
          >
            <ShoppingCart className="w-5 h-5" />
            <span>Mở POS</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('SAN_BONG')}
            className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer transition-colors ${
              activeTab === 'SAN_BONG' ? 'text-emerald-500 font-black' : ''
            }`}
          >
            <Layers className="w-5 h-5" />
            <span>Sân bóng</span>
          </button>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold cursor-pointer hover:text-emerald-500 transition-colors"
          >
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </nav>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  return <DashboardWorkspace portalMode="ADMIN" />;
}