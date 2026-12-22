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
const LocationPickerMap = dynamic(() => import('../LocationPickerMap'), { ssr: false });
import SoccerLoader from '../SoccerLoader';
import { AuthUser } from '../../pages/Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem } from '../../services/contentService';
import SwaggerApiDocs from '../SwaggerApiDocs';
import SoccerBallIcon from './SoccerBallIcon';
import TablePagination from './TablePagination';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../../types/dashboard';

export default function OverviewTab({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    portalMode,
    activeTab,
    setActiveTab,
    ownerCoSoList,
    payoutOverview,
    courtList,
    bookingList,
    revenuePeriod,
    setRevenuePeriod,
    revenueChartType,
    setRevenueChartType,
    serviceViewMode,
    setServiceViewMode,
    hoveredBarIndex,
    setHoveredBarIndex,
    kpiStats,
    revenueAnalytics,
    topServicesAnalytics,
    recentBookingsAnalytics,
    recentPackageRevenue,
    adminSanStats
  } = ctx;

  const isAdminMode = portalMode === 'ADMIN';
  const adminChartRows: Array<{ label: string; primary: number; secondary: number; total: number; soDon?: number }> = isAdminMode
    ? ((adminSanStats?.platformRevenueChart?.[revenuePeriod] || []) as any[]).map((r) => ({
        label: String(r.label || ''),
        primary: Number(r.phiSan || 0),
        secondary: Number(r.doanhThuGoi || 0),
        total: Number(r.tongTien || 0)
      }))
    : revenueAnalytics.map((r) => ({
        label: r.label,
        primary: r.tienSan,
        secondary: r.tienDichVu,
        total: r.tongTien,
        soDon: r.soDon
      }));

  const adminPackageDist: Array<{ ma_goi: string; ten_goi: string; so_co_so: number; percentage: number; color: string }> =
    Array.isArray(adminSanStats?.packageDistribution) ? adminSanStats.packageDistribution : [];

  const [adminFeePeriod, setAdminFeePeriod] = useState<'TODAY' | 'WEEK' | 'MONTH'>('TODAY');
  const [adminOrderPeriod, setAdminOrderPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH'>('TODAY');

  const adminFeeValue =
    adminFeePeriod === 'TODAY'
      ? Number((payoutOverview.summary as any).phi_san_hom_nay ?? 0)
      : adminFeePeriod === 'WEEK'
        ? Number((payoutOverview.summary as any).phi_san_tuan_nay ?? 0)
        : Number((payoutOverview.summary as any).phi_san_thang_nay ?? 0);

  const adminOrderCount =
    adminOrderPeriod === 'TODAY'
      ? kpiStats.totalOrders
      : adminOrderPeriod === 'WEEK'
        ? Number((kpiStats as any).weekOrders ?? 0)
        : Number((kpiStats as any).monthOrders ?? 0);

  const adminDepositCount =
    adminOrderPeriod === 'TODAY'
      ? kpiStats.todayDepositOrders
      : adminOrderPeriod === 'WEEK'
        ? Number((kpiStats as any).weekDepositOrders ?? 0)
        : Number((kpiStats as any).monthDepositOrders ?? 0);

  const periodSuffix = (p: 'TODAY' | 'WEEK' | 'MONTH') =>
    p === 'TODAY' ? 'HÔM NAY' : p === 'WEEK' ? 'TUẦN NÀY' : 'THÁNG NÀY';

  return (
    <>
            {/* =================================================================
                TAB 1: TỔNG QUAN & DASHBOARD
                ================================================================= */}
            {activeTab === 'OVERVIEW' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                {portalMode === 'CHU_SAN' && ownerCoSoList.length === 0 && (
                  <div className={`p-5 rounded-2xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-lg ${
                    isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-100' : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}>
                    <div>
                      <div className="text-sm font-black">👋 Chào mừng Chủ Sân mới! Tài khoản của bạn chưa liên kết cơ sở sân bóng nào.</div>
                      <p className="text-xs opacity-80 mt-1">
                        Toàn bộ số liệu của bạn hiện là 0. Hãy tạo cơ sở đầu tiên tại <b>Cơ Sở Của Tôi</b> hoặc nhận quyền cơ sở có sẵn từ <b>Bản Đồ</b>.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveTab('CO_SO_CUA_TOI')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                      >
                        🏟️ Tạo Cơ Sở Ngay
                      </button>
                      <a
                        href="/ban-do"
                        className="px-4 py-2 rounded-xl border border-amber-500/40 text-xs font-bold hover:bg-amber-500/10"
                      >
                        🗺️ Nhận Quyền Sân
                      </a>
                    </div>
                  </div>
                )}

                {/* THANH TÁC VỤ NHANH CHO CHỦ SÂN TRÊN ĐIỆN THOẠI (< 1024px) */}
                {portalMode === 'CHU_SAN' && (
                  <div className="lg:hidden grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <a
                      href="/management-system"
                      className="flex items-center gap-2 p-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs shadow-md active:scale-95 transition-transform"
                    >
                      <ShoppingCart className="w-4 h-4 shrink-0" />
                      <span className="truncate">Mở quầy POS</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveTab('DON_DAT_THANH_TOAN')}
                      className={`flex items-center gap-2 p-3 rounded-2xl border font-bold text-xs cursor-pointer active:scale-95 transition-transform ${
                        isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 text-slate-800 shadow-sm'
                      }`}
                    >
                      <Receipt className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="truncate">Đơn đặt sân</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('QUAN_LY_KHUNG_GIO')}
                      className={`flex items-center gap-2 p-3 rounded-2xl border font-bold text-xs cursor-pointer active:scale-95 transition-transform ${
                        isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 text-slate-800 shadow-sm'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="truncate">Khóa khung giờ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('DOI_SOAT_RUT_TIEN')}
                      className={`flex items-center gap-2 p-3 rounded-2xl border font-bold text-xs cursor-pointer active:scale-95 transition-transform ${
                        isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 text-slate-800 shadow-sm'
                      }`}
                    >
                      <Wallet className="w-4 h-4 text-sky-500 shrink-0" />
                      <span className="truncate">Ví rút tiền</span>
                    </button>
                  </div>
                )}

                {/* 1. THẺ CHỈ SỐ TỔNG QUAN */}
                <div className={`grid ${portalMode === 'ADMIN' ? 'grid-cols-1 md:grid-cols-3 gap-4' : 'grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4'} w-full mb-6`}>
                  <div className={`${portalMode === 'CHU_SAN' ? 'col-span-2 sm:col-span-1' : ''} w-full p-4 sm:p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                        {portalMode === 'ADMIN' ? `PHÍ SÀN ${periodSuffix(adminFeePeriod)}` : 'DOANH THU HÔM NAY'}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300 shrink-0">
                        <DollarSign className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <h3 className="text-2xl xl:text-3xl font-black text-emerald-700 dark:text-emerald-400 tracking-tight mt-3">
                      {(portalMode === 'ADMIN' ? adminFeeValue : kpiStats.totalRevenue).toLocaleString('vi-VN')} <span className="text-base font-bold">đ</span>
                    </h3>
                    {portalMode === 'ADMIN' && (
                      <div className="mt-3 inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                        {(['TODAY', 'WEEK', 'MONTH'] as const).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setAdminFeePeriod(p)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                              adminFeePeriod === p
                                ? 'bg-[#0f295c] text-white dark:bg-emerald-500 dark:text-slate-950'
                                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {p === 'TODAY' ? 'Hôm nay' : p === 'WEEK' ? 'Tuần' : 'Tháng'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className={`w-full p-4 sm:p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                        {portalMode === 'ADMIN' ? `TỔNG ĐƠN ĐẶT SÂN ${periodSuffix(adminOrderPeriod)}` : 'TỔNG ĐƠN ĐẶT SÂN HÔM NAY'}
                      </span>
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300 shrink-0">
                        <Flame className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5]" />
                      </div>
                    </div>
                    <h3 className="text-xl sm:text-2xl xl:text-3xl font-black text-[#0f172a] dark:text-white tracking-tight mt-2 sm:mt-3">
                      {portalMode === 'ADMIN' ? adminOrderCount : kpiStats.totalOrders} <span className="text-sm sm:text-base font-bold">Đơn</span>
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-bold text-[#1e293b] dark:text-slate-300">
                      <span className="text-emerald-900 dark:text-emerald-300 font-black bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded">
                        Đã cọc: {portalMode === 'ADMIN' ? adminDepositCount : kpiStats.todayDepositOrders}
                      </span>
                      {portalMode === 'ADMIN' && (
                        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                          {(['TODAY', 'WEEK', 'MONTH'] as const).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setAdminOrderPeriod(p)}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                                adminOrderPeriod === p
                                  ? 'bg-[#0f295c] text-white dark:bg-emerald-500 dark:text-slate-950'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {p === 'TODAY' ? 'Hôm nay' : p === 'WEEK' ? 'Tuần' : 'Tháng'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className={`w-full p-4 sm:p-5 rounded-2xl border transition-all hover:shadow-xl ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                    {portalMode === 'ADMIN' ? (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">DOANH THU GÓI PHẦN MỀM</span>
                          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 flex items-center justify-center text-amber-800 dark:text-amber-300">
                            <Crown className="w-5 h-5 stroke-[2.5]" />
                          </div>
                        </div>
                        <h3 className="text-2xl xl:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight mt-3">
                          {recentPackageRevenue.toLocaleString('vi-VN')} <span className="text-base font-bold">đ</span>
                        </h3>
                        <div className="mt-2 text-xs font-bold text-slate-500 dark:text-slate-400">Cộng từ 50 giao dịch cấp/gia hạn gần nhất</div>
                      </>
                    ) : (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-400">SÂN ĐANG ĐÁ</span>
                          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-800 dark:text-emerald-300">
                            <Activity className="w-5 h-5 stroke-[2.5]" />
                          </div>
                        </div>
                        <h3 className="text-2xl xl:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight mt-3">
                          {kpiStats.activeCourtsCount} <span className="text-base font-bold">Sân</span>
                        </h3>
                        <div className="mt-2 text-xs font-bold text-[#1e293b] dark:text-slate-300">
                          <span className="text-emerald-900 dark:text-emerald-300 font-black bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 rounded mr-1">
                            Sẵn sàng: {Math.max(0, courtList.filter(c => c.trang_thai === 'SAN_SANG').length - kpiStats.activeCourtsCount)} sân
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* =================================================================
                    2. KHỐI BIỂU ĐỒ DOANH THU & TOP DỊCH VỤ BÁN CHẠY (GRID 1 CỘT MOBILE / 3 CỘT PC)
                    ================================================================= */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full mb-6 min-w-0">

                  {/* -------------------------------------------------------------
                      WIDGET 1: BIỂU ĐỒ DOANH THU (2 CỘT PC, 1 CỘT MOBILE)
                      ------------------------------------------------------------- */}
                  <div className={`lg:col-span-2 w-full min-w-0 p-4 sm:p-6 rounded-2xl border transition-all shadow-xl flex flex-col justify-between ${isDarkMode ? 'bg-[#101c3d] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                    }`}>
                    {/* Header Widget 1 */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-emerald-900/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                            <BarChart3 className="w-4 h-4 stroke-[2.5]" />
                          </div>
                          <h3 className="font-black text-base text-[#0f172a] dark:text-white">
                            {isAdminMode ? 'Biểu Đồ Doanh Thu Sàn' : 'Biểu Đồ Doanh Thu'}
                          </h3>
                        </div>
                      </div>

                      {/* Controls: Chọn Ngày / Tuần / Tháng & Chọn Cột / Đường */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Period Tabs */}
                        <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs font-bold">
                          {(['NGAY', 'TUAN', 'THANG'] as const).map((p) => (
                            <button
                              key={p}
                              onClick={() => setRevenuePeriod(p)}
                              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${revenuePeriod === p
                                ? 'bg-emerald-600 text-white shadow-sm font-black'
                                : 'text-slate-600 dark:text-slate-400 hover:text-emerald-500'
                                }`}
                            >
                              {p === 'NGAY' ? 'Ngày' : p === 'TUAN' ? 'Tuần' : 'Tháng'}
                            </button>
                          ))}
                        </div>

                        {/* Chart Type Toggle */}
                        <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs">
                          <button
                            onClick={() => setRevenueChartType('BAR')}
                            title="Biểu đồ cột"
                            className={`p-1.5 rounded-lg transition-all cursor-pointer ${revenueChartType === 'BAR' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-emerald-500'
                              }`}
                          >
                            <BarChart className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setRevenueChartType('LINE')}
                            title="Biểu đồ đường"
                            className={`p-1.5 rounded-lg transition-all cursor-pointer ${revenueChartType === 'LINE' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-emerald-500'
                              }`}
                          >
                            <TrendingUp className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Summary Sub-header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 my-4 p-3 rounded-xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950/60">
                      <div>
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-400 font-medium block uppercase">
                          {isAdminMode ? 'Tổng doanh thu sàn' : 'Tổng doanh thu'} ({revenuePeriod === 'NGAY' ? '7 ngày' : revenuePeriod === 'TUAN' ? '4 tuần' : '12 tháng'}):
                        </span>
                        <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                          {adminChartRows.reduce((sum, item) => sum + item.total, 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-bold">
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-full bg-[#274F9D] inline-block shadow-sm"></span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {isAdminMode ? 'Phí sàn:' : 'Tiền sân:'}{' '}
                            <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                              {adminChartRows.reduce((sum, item) => sum + item.primary, 0).toLocaleString('vi-VN')} đ
                            </strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-full bg-amber-400 inline-block shadow-sm"></span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {isAdminMode ? 'Gói phần mềm:' : 'Dịch vụ:'}{' '}
                            <strong className="font-mono text-amber-500">
                              {adminChartRows.reduce((sum, item) => sum + item.secondary, 0).toLocaleString('vi-VN')} đ
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* SVG Chart Render Area */}
                    <div className="relative w-full h-64 pt-2">
                      {(() => {
                        const maxVal = Math.max(...adminChartRows.map(d => d.total), 100000);
                        const dataLen = Math.max(adminChartRows.length, 1);
                        const svgWidth = 600;
                        const svgHeight = 220;
                        const padLeft = 45;
                        const padBottom = 30;
                        const padTop = 15;
                        const padRight = 15;

                        const chartW = svgWidth - padLeft - padRight;
                        const chartH = svgHeight - padTop - padBottom;

                        // Grid steps
                        const ySteps = [0, 0.33, 0.66, 1];

                        return (
                          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full overflow-visible">
                            {/* Horizontal Grid lines */}
                            {ySteps.map((step, sIdx) => {
                              const y = padTop + chartH * (1 - step);
                              const val = Math.round(maxVal * step);
                              return (
                                <g key={sIdx}>
                                  <line
                                    x1={padLeft}
                                    y1={y}
                                    x2={svgWidth - padRight}
                                    y2={y}
                                    stroke={isDarkMode ? '#064e3b' : '#e2e8f0'}
                                    strokeDasharray="4 4"
                                    strokeWidth="1"
                                  />
                                  <text
                                    x={padLeft - 8}
                                    y={y + 3}
                                    textAnchor="end"
                                    fontSize="9"
                                    fill={isDarkMode ? '#6ee7b7' : '#64748b'}
                                    fontFamily="monospace"
                                    fontWeight="bold"
                                  >
                                    {val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                                  </text>
                                </g>
                              );
                            })}

                            {/* BAR CHART MODE */}
                            {revenueChartType === 'BAR' && (
                              <g>
                                {adminChartRows.map((item, idx) => {
                                  const colWidth = chartW / dataLen;
                                  const barWidth = Math.min(32, colWidth * 0.65);
                                  const x = padLeft + idx * colWidth + (colWidth - barWidth) / 2;

                                  const totalHeight = (item.total / maxVal) * chartH;
                                  const primaryHeight = (item.primary / maxVal) * chartH;
                                  const secondaryHeight = totalHeight - primaryHeight;

                                  const yTotal = padTop + chartH - totalHeight;
                                  const yPrimary = padTop + chartH - primaryHeight;
                                  const isHovered = hoveredBarIndex === idx;

                                  return (
                                    <g
                                      key={idx}
                                      onMouseEnter={() => setHoveredBarIndex(idx)}
                                      onMouseLeave={() => setHoveredBarIndex(null)}
                                      className="cursor-pointer transition-opacity"
                                      opacity={hoveredBarIndex !== null && !isHovered ? 0.45 : 1}
                                    >
                                      {/* Background column highlight on hover */}
                                      {isHovered && (
                                        <rect
                                          x={padLeft + idx * colWidth + 2}
                                          y={padTop}
                                          width={colWidth - 4}
                                          height={chartH}
                                          fill={isDarkMode ? '#E0B341' : '#274F9D'}
                                          opacity="0.08"
                                          rx="8"
                                        />
                                      )}

                                      {/* Secondary Bar (Top portion) */}
                                      {secondaryHeight > 0 && (
                                        <rect
                                          x={x}
                                          y={yTotal}
                                          width={barWidth}
                                          height={secondaryHeight}
                                          fill="#f59e0b"
                                          rx="4"
                                        />
                                      )}

                                      {/* Primary Bar (Bottom portion) */}
                                      <rect
                                        x={x}
                                        y={yPrimary}
                                        width={barWidth}
                                        height={Math.max(2, primaryHeight)}
                                        fill="#274F9D"
                                        rx={secondaryHeight <= 0 ? 4 : 2}
                                      />

                                      {/* Label on X Axis */}
                                      <text
                                        x={x + barWidth / 2}
                                        y={svgHeight - 10}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight={isHovered ? 'bold' : '600'}
                                        fill={isHovered ? (isDarkMode ? '#E0B341' : '#1D3F82') : (isDarkMode ? '#94a3b8' : '#64748b')}
                                      >
                                        {item.label}
                                      </text>
                                    </g>
                                  );
                                })}
                              </g>
                            )}

                            {/* LINE CHART MODE */}
                            {revenueChartType === 'LINE' && adminChartRows.length > 0 && (
                              <g>
                                {(() => {
                                  const colWidth = chartW / dataLen;
                                  const points = adminChartRows.map((item, idx) => {
                                    const cx = padLeft + idx * colWidth + colWidth / 2;
                                    const cy = padTop + chartH - (item.total / maxVal) * chartH;
                                    return { cx, cy, item, idx };
                                  });

                                  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx} ${p.cy}`).join(' ');
                                  const areaD = `${pathD} L ${points[points.length - 1].cx} ${padTop + chartH} L ${points[0].cx} ${padTop + chartH} Z`;

                                  return (
                                    <>
                                      <defs>
                                        <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="0%" stopColor="#274F9D" stopOpacity="0.35" />
                                          <stop offset="100%" stopColor="#274F9D" stopOpacity="0.0" />
                                        </linearGradient>
                                      </defs>
                                      <path d={areaD} fill="url(#revenueGrad)" />
                                      <path d={pathD} fill="none" stroke="#274F9D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

                                      {points.map((p) => {
                                        const isHovered = hoveredBarIndex === p.idx;
                                        return (
                                          <g
                                            key={p.idx}
                                            onMouseEnter={() => setHoveredBarIndex(p.idx)}
                                            onMouseLeave={() => setHoveredBarIndex(null)}
                                            className="cursor-pointer"
                                          >
                                            <circle
                                              cx={p.cx}
                                              cy={p.cy}
                                              r={isHovered ? 6 : 4}
                                              fill="#274F9D"
                                              stroke="#ffffff"
                                              strokeWidth="2"
                                            />
                                            <text
                                              x={p.cx}
                                              y={svgHeight - 10}
                                              textAnchor="middle"
                                              fontSize="10"
                                              fontWeight={isHovered ? 'bold' : '600'}
                                              fill={isHovered ? (isDarkMode ? '#E0B341' : '#1D3F82') : (isDarkMode ? '#94a3b8' : '#64748b')}
                                            >
                                              {p.item.label}
                                            </text>
                                          </g>
                                        );
                                      })}
                                    </>
                                  );
                                })()}
                              </g>
                            )}
                          </svg>
                        );
                      })()}

                      {/* Tooltip Overlay when Hovered */}
                      {hoveredBarIndex !== null && adminChartRows[hoveredBarIndex] && (
                        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-xl bg-slate-900/95 text-white text-xs shadow-2xl border border-emerald-500/40 backdrop-blur-md animate-fade-in pointer-events-none flex items-center gap-3 font-bold whitespace-nowrap">
                          <div>
                            <span className="text-emerald-400 font-black">📅 {adminChartRows[hoveredBarIndex].label}</span>
                            {!isAdminMode && adminChartRows[hoveredBarIndex].soDon !== undefined && (
                              <span className="text-slate-400 ml-1.5 font-normal font-mono">({adminChartRows[hoveredBarIndex].soDon} đơn)</span>
                            )}
                          </div>
                          <div className="h-4 w-px bg-slate-700"></div>
                          <div>{isAdminMode ? 'Phí sàn:' : 'Sân:'} <strong className="text-emerald-300 font-mono">{adminChartRows[hoveredBarIndex].primary.toLocaleString('vi-VN')} đ</strong></div>
                          <div>{isAdminMode ? 'Gói PM:' : 'DV:'} <strong className="text-amber-400 font-mono">{adminChartRows[hoveredBarIndex].secondary.toLocaleString('vi-VN')} đ</strong></div>
                          <div className="h-4 w-px bg-slate-700"></div>
                          <div className="text-emerald-400 font-black font-mono">Tổng: {adminChartRows[hoveredBarIndex].total.toLocaleString('vi-VN')} đ</div>
                        </div>
                      )}
                    </div>
                  </div>


                  {/* -------------------------------------------------------------
                      WIDGET 2: CƠ CẤU GÓI PHẦN MỀM (ADMIN) / TOP DỊCH VỤ BÁN CHẠY (CHỦ SÂN)
                      ------------------------------------------------------------- */}
                  <div className={`lg:col-span-1 w-full min-w-0 p-4 sm:p-6 rounded-2xl border transition-all shadow-xl flex flex-col justify-between ${isDarkMode ? 'bg-[#101c3d] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                    }`}>
                    {/* Header Widget 2 */}
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-emerald-900/30">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-500">
                            {isAdminMode ? <Crown className="w-4 h-4 stroke-[2.5]" /> : <Coffee className="w-4 h-4 stroke-[2.5]" />}
                          </div>
                          <h3 className="font-black text-base text-[#0f172a] dark:text-white">
                            {isAdminMode ? 'Cơ Cấu Gói Phần Mềm' : 'Top Dịch Vụ Bán Chạy'}
                          </h3>
                        </div>
                      </div>

                      {/* View Mode Toggle: List vs Donut */}
                      <div className="p-1 rounded-xl bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-1 text-xs">
                        <button
                          onClick={() => setServiceViewMode('LIST')}
                          title="Dạng danh sách"
                          className={`p-1.5 rounded-lg transition-all cursor-pointer ${serviceViewMode === 'LIST' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-amber-500'
                            }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setServiceViewMode('DONUT')}
                          title="Dạng biểu đồ tròn"
                          className={`p-1.5 rounded-lg transition-all cursor-pointer ${serviceViewMode === 'DONUT' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-500 hover:text-amber-500'
                            }`}
                        >
                          <PieChart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isAdminMode ? (
                      <>
                        {adminPackageDist.length === 0 ? (
                          <div className="py-10 text-center text-xs text-slate-400 my-auto">
                            Chưa có dữ liệu cơ sở đang dùng gói phần mềm.
                          </div>
                        ) : serviceViewMode === 'LIST' ? (
                          <div className="space-y-3.5 my-auto py-2">
                            {adminPackageDist.map((item, idx) => (
                              <div key={item.ma_goi || idx} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center gap-2 font-black truncate max-w-[180px]">
                                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-mono ${idx === 0 ? 'bg-amber-500 text-white shadow-sm' : idx === 1 ? 'bg-slate-300 text-slate-800' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-slate-400'
                                      }`}>
                                      #{idx + 1}
                                    </span>
                                    <span className="truncate">{item.ten_goi}</span>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{item.so_co_so} cơ sở</span>
                                    <span className="text-[10px] text-slate-400 ml-1.5 font-bold">({item.percentage}%)</span>
                                  </div>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#070d1e] overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-2 my-auto">
                            <div className="relative w-40 h-40 flex items-center justify-center">
                              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                                {(() => {
                                  let accumulated = 0;
                                  return adminPackageDist.map((item, idx) => {
                                    const strokeDasharray = `${item.percentage} ${100 - item.percentage}`;
                                    const strokeDashoffset = -accumulated;
                                    accumulated += item.percentage;

                                    return (
                                      <circle
                                        key={idx}
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        fill="transparent"
                                        stroke={item.color}
                                        strokeWidth="14"
                                        strokeDasharray={strokeDasharray}
                                        strokeDashoffset={strokeDashoffset}
                                        pathLength="100"
                                        className="transition-all duration-300 hover:opacity-80"
                                      />
                                    );
                                  });
                                })()}
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                                <span className="text-[10px] uppercase font-bold text-slate-400">Đang dùng</span>
                                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                  {adminPackageDist.reduce((s, i) => s + i.so_co_so, 0)} Cơ sở
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap justify-center gap-2.5 mt-3 text-[11px] font-bold">
                              {adminPackageDist.map((item, idx) => (
                                <div key={idx} className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                                  <span className="truncate max-w-[110px] text-slate-600 dark:text-slate-300">{item.ten_goi}</span>
                                  <span className="text-slate-400 font-mono text-[10px]">({item.percentage}%)</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="pt-3 border-t border-slate-200 dark:border-emerald-900/30 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold">Tổng cơ sở đang dùng gói:</span>
                          <span className="font-black text-amber-500 font-mono">
                            {adminPackageDist.reduce((s, i) => s + i.so_co_so, 0)} cơ sở
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Content Widget 2: LIST MODE */}
                        {topServicesAnalytics.length === 0 ? (
                          <div className="py-10 text-center text-xs text-slate-400 my-auto">
                            Cơ sở chưa có dịch vụ hoặc giao dịch bán dịch vụ nào.
                          </div>
                        ) : serviceViewMode === 'LIST' ? (
                          <div className="space-y-3.5 my-auto py-2">
                            {topServicesAnalytics.map((item, idx) => (
                              <div key={item.id} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <div className="flex items-center gap-2 font-black truncate max-w-[180px]">
                                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-mono ${idx === 0 ? 'bg-amber-500 text-white shadow-sm' : idx === 1 ? 'bg-slate-300 text-slate-800' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-slate-400'
                                      }`}>
                                      #{idx + 1}
                                    </span>
                                    <span className="truncate">{item.name}</span>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">{item.revenue.toLocaleString('vi-VN')} đ</span>
                                    <span className="text-[10px] text-slate-400 ml-1.5 font-bold">({item.quantity} {item.unit})</span>
                                  </div>
                                </div>
                                {/* Progress bar */}
                                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#070d1e] overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          /* Content Widget 2: DONUT CHART SVG MODE */
                          <div className="flex flex-col items-center justify-center py-2 my-auto">
                            <div className="relative w-40 h-40 flex items-center justify-center">
                              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                                {(() => {
                                  let accumulated = 0;
                                  return topServicesAnalytics.map((item, idx) => {
                                    const strokeDasharray = `${item.percentage} ${100 - item.percentage}`;
                                    const strokeDashoffset = -accumulated;
                                    accumulated += item.percentage;

                                    return (
                                      <circle
                                        key={idx}
                                        cx="50"
                                        cy="50"
                                        r="38"
                                        fill="transparent"
                                        stroke={item.color}
                                        strokeWidth="14"
                                        strokeDasharray={strokeDasharray}
                                        strokeDashoffset={strokeDashoffset}
                                        pathLength="100"
                                        className="transition-all duration-300 hover:opacity-80"
                                      />
                                    );
                                  });
                                })()}
                              </svg>
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                                <span className="text-[10px] uppercase font-bold text-slate-400">Dịch Vụ</span>
                                <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 font-mono">
                                  {topServicesAnalytics.reduce((s, i) => s + i.quantity, 0)} Món
                                </span>
                              </div>
                            </div>

                            {/* Donut Legend */}
                            <div className="flex flex-wrap justify-center gap-2.5 mt-3 text-[11px] font-bold">
                              {topServicesAnalytics.map((item, idx) => (
                                <div key={idx} className="flex items-center gap-1.5">
                                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                                  <span className="truncate max-w-[100px] text-slate-600 dark:text-slate-300">{item.name}</span>
                                  <span className="text-slate-400 font-mono text-[10px]">({item.percentage}%)</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Footer Widget 2 */}
                        <div className="pt-3 border-t border-slate-200 dark:border-emerald-900/30 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold">Tổng doanh thu dịch vụ:</span>
                          <span className="font-black text-amber-500 font-mono">
                            {topServicesAnalytics.reduce((s, i) => s + i.revenue, 0).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                </div>

              </div>
            )}

    </>
  );
}
