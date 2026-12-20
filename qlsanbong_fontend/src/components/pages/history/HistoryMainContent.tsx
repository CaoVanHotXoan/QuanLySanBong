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
import { formatDateDMY, formatCurrency } from '../../../hooks/pages/useHistoryPage';
import type { HistoryPageCtx } from '../../../hooks/pages/useHistoryPage';

export default function HistoryMainContent({ ctx }: { ctx: HistoryPageCtx }) {
  const {
    setSelectedOrderForDetail,
    filterType,
    setIsTimeFilterModalOpen,
    statusFilter,
    setStatusFilter,
    openActionMenuId,
    setOpenActionMenuId,
    handleOpenCancelModal,
    canExchangeOrder,
    handleOpenExchangeModal,
    isOrderPastTime,
    resetFilter,
    getFilterLabel,
    cancelledOrdersCount,
    exchangedOrdersCount,
    danhSachDonFiltered,
    renderStatusBadge,
    router,
    isDarkMode,
    toastMessage,
    setToastMessage,
    errorMessage,
    isLoading,
    danhSachDon,
    currentUser,
  } = ctx;

  return (
    <>
      
      {/* Toast Notification Floating */}
      {toastMessage && (
        <div className="fixed top-4 sm:top-6 right-3 sm:right-6 z-[9999] duration-300 max-w-[90vw] sm:max-w-md animate-fade-in">
          <div className={`px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-2xl shadow-2xl backdrop-blur-md border flex items-center justify-between gap-3 text-xs font-semibold ${
            toastMessage.type === 'success'
              ? isDarkMode ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40' : 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : toastMessage.type === 'error'
              ? isDarkMode ? 'bg-rose-950/90 text-rose-300 border-rose-500/40' : 'bg-rose-50 text-rose-800 border-rose-300'
              : isDarkMode ? 'bg-slate-900/90 text-slate-200 border-slate-700' : 'bg-white text-slate-800 border-slate-200'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              {toastMessage.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {toastMessage.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
              {toastMessage.type === 'info' && <Sparkles className="w-4 h-4 text-teal-400 shrink-0" />}
              <span className="truncate">{toastMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="p-1 rounded-lg hover:bg-black/20 text-current opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
              title="Đóng thông báo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        
        {/* Header điều hướng & Tiêu đề */}
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 border-b pb-4 sm:pb-6 transition-colors ${
          isDarkMode ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              onClick={() => router.push('/')}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all cursor-pointer shadow-sm shrink-0 ${
                isDarkMode
                  ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800 hover:border-slate-700'
                  : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200'
              }`}
              title="Quay về trang chủ"
            >
              <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <div className="min-w-0">
              <h1 className={`text-lg sm:text-2xl md:text-3xl font-extrabold flex items-center gap-2 tracking-tight ${
                isDarkMode ? 'text-white' : 'text-slate-900'
              }`}>
                <Receipt className="w-5 h-5 sm:w-7 sm:h-7 text-emerald-500 shrink-0" />
                <span className="truncate">Lịch Sử Đặt Sân & Hóa Đơn</span>
              </h1>
              <p className={`text-[11px] sm:text-sm mt-0.5 sm:mt-1 truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                Theo dõi danh sách đơn đặt sân, dịch vụ và thanh toán
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 w-full sm:w-auto items-stretch sm:items-end">
            {/* Hàng 1: Nút Lọc thời gian & Đặt sân mới */}
            <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center">
              {/* Nút lọc thời gian */}
              <button
                type="button"
                onClick={() => setIsTimeFilterModalOpen(true)}
                className={`px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                  filterType !== 'ALL'
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-emerald-500/20'
                    : isDarkMode
                    ? 'bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-white border-slate-800 hover:border-slate-700'
                    : 'bg-white hover:bg-slate-50 text-cyan-700 hover:text-cyan-900 border-slate-300'
                }`}
                title="Lọc đơn đặt sân theo thời gian"
              >
                <CalendarClock className="w-4 h-4 shrink-0 text-current" />
                <span className="truncate">{getFilterLabel()}</span>
                {filterType !== 'ALL' && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      resetFilter();
                    }}
                    className="p-0.5 hover:bg-black/20 rounded-full cursor-pointer ml-0.5"
                    title="Xóa bộ lọc thời gian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>

              {/* Nút Đặt sân mới */}
              <button
                onClick={() => router.push('/')}
                className="px-3 sm:px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span className="truncate">Đặt sân mới</span>
              </button>
            </div>

            {/* Hàng 2: 2 nút lọc hiển thị Đơn đã hủy & Đơn đổi sân (ngay dưới) */}
            <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:flex sm:items-center">
              {/* Nút 1: Đơn đã hủy */}
              <button
                type="button"
                onClick={() => setStatusFilter((prev) => (prev === 'CANCELLED' ? 'ALL' : 'CANCELLED'))}
                className={`px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                  statusFilter === 'CANCELLED'
                    ? 'bg-rose-600 text-white border-rose-500 shadow-rose-500/25 ring-2 ring-rose-500/30'
                    : isDarkMode
                    ? 'bg-slate-900 hover:bg-rose-950/40 text-rose-400 border-slate-800 hover:border-rose-500/40'
                    : 'bg-white hover:bg-rose-50 text-rose-600 border-rose-200 hover:border-rose-300'
                }`}
                title="Lọc hiển thị danh sách các đơn đã hủy"
              >
                <Ban className="w-4 h-4 shrink-0 text-current" />
                <span className="truncate">Đơn đã hủy</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] rounded-full font-extrabold transition-colors ${
                    statusFilter === 'CANCELLED'
                      ? 'bg-white text-rose-700'
                      : isDarkMode
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {cancelledOrdersCount}
                </span>
                {statusFilter === 'CANCELLED' && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatusFilter('ALL');
                    }}
                    className="p-0.5 hover:bg-black/20 rounded-full cursor-pointer ml-0.5"
                    title="Bỏ lọc đơn đã hủy"
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>

              {/* Nút 2: Đơn đổi sân */}
              <button
                type="button"
                onClick={() => setStatusFilter((prev) => (prev === 'EXCHANGED' ? 'ALL' : 'EXCHANGED'))}
                className={`px-3 sm:px-4 py-2.5 text-xs font-bold rounded-xl border transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                  statusFilter === 'EXCHANGED'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-indigo-400 shadow-indigo-500/25 ring-2 ring-indigo-500/30'
                    : isDarkMode
                    ? 'bg-slate-900 hover:bg-indigo-950/40 text-indigo-400 border-slate-800 hover:border-indigo-500/40'
                    : 'bg-white hover:bg-indigo-50 text-indigo-600 border-indigo-200 hover:border-indigo-300'
                }`}
                title="Lọc hiển thị danh sách các đơn đã đổi sân"
              >
                <ArrowLeftRight className="w-4 h-4 shrink-0 text-current" />
                <span className="truncate">Đơn đổi sân</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] rounded-full font-extrabold transition-colors ${
                    statusFilter === 'EXCHANGED'
                      ? 'bg-white text-indigo-700'
                      : isDarkMode
                      ? 'bg-indigo-500/20 text-indigo-300'
                      : 'bg-indigo-100 text-indigo-700'
                  }`}
                >
                  {exchangedOrdersCount}
                </span>
                {statusFilter === 'EXCHANGED' && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setStatusFilter('ALL');
                    }}
                    className="p-0.5 hover:bg-black/20 rounded-full cursor-pointer ml-0.5"
                    title="Bỏ lọc đơn đổi sân"
                  >
                    <X className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Tag thông báo đang lọc trạng thái (Đơn đã hủy hoặc Đơn đổi sân) */}
        {statusFilter !== 'ALL' && (
          <div
            className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
              statusFilter === 'CANCELLED'
                ? isDarkMode
                  ? 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
                : isDarkMode
                ? 'bg-indigo-950/30 border-indigo-500/30 text-indigo-300'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {statusFilter === 'CANCELLED' ? (
                <Ban className="w-4 h-4 text-rose-500 shrink-0" />
              ) : (
                <ArrowLeftRight className="w-4 h-4 text-indigo-500 shrink-0" />
              )}
              <span className="truncate">
                Đang hiển thị:{' '}
                <strong>
                  {statusFilter === 'CANCELLED' ? 'Danh sách các đơn đã hủy' : 'Danh sách các đơn đã đổi sân'}
                </strong>{' '}
                ({danhSachDonFiltered.length} đơn tìm thấy)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-500/15 text-slate-300 border border-slate-500/30 hover:bg-slate-500/25 flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-2"
            >
              <X className="w-3 h-3" />
              <span>Xem tất cả</span>
            </button>
          </div>
        )}

        {/* Tag thông báo đang lọc thời gian */}
        {filterType !== 'ALL' && (
          <div className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between text-xs transition-colors ${
            isDarkMode ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              <CalendarClock className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="truncate">
                Đang lọc: <strong>{getFilterLabel()}</strong> ({danhSachDonFiltered.length} đơn tìm thấy)
              </span>
            </div>
            <button
              type="button"
              onClick={resetFilter}
              className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-2"
            >
              <X className="w-3 h-3" />
              <span>Xóa lọc</span>
            </button>
          </div>
        )}

        {/* Thông báo lỗi kết nối nếu có */}
        {errorMessage && (
          <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Bảng & Danh sách đơn đặt sân */}
        <div className={`rounded-2xl shadow-2xl overflow-hidden transition-colors border ${
          isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-slate-200/70'
        }`}>

          {isLoading ? (
            /* Hiệu ứng Skeleton Loading */
            <div className="p-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>Đang tải lịch sử đơn đặt sân từ CSDL SQL Server...</p>
            </div>
          ) : danhSachDon.length === 0 ? (
            /* Trạng thái rỗng khi chưa có đơn hoặc chưa đăng nhập */
            <div className="py-16 px-4 text-center">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 border shadow-inner ${
                isDarkMode ? 'bg-slate-950 text-slate-500 border-slate-800' : 'bg-slate-100 text-slate-600 border-slate-300'
              }`}>
                {!currentUser ? <Lock className="w-8 h-8 text-amber-500" /> : <Receipt className="w-8 h-8 text-slate-400" />}
              </div>
              {!currentUser ? (
                <>
                  <p className={`text-base font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Vui lòng đăng nhập để xem lịch sử đặt sân của bạn.</p>
                  <p className={`text-xs mt-1 max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    Hệ thống bảo mật thông tin cá nhân. Bạn cần đăng nhập tài khoản để tra cứu chi tiết các ca đặt sân và hóa đơn của chính mình.
                  </p>
                  <button
                    onClick={() => {
                      const returnUrl = router.asPath && router.asPath.startsWith('/') ? router.asPath : '/history';
                      router.push(`/?login=true&redirect=${encodeURIComponent(returnUrl)}`);
                    }}
                    className="mt-5 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer hover:from-emerald-400 hover:to-teal-400"
                  >
                    Đăng nhập ngay
                  </button>
                </>
              ) : (
                <>
                  <p className={`text-base font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>Bạn chưa có đơn đặt sân nào trong hệ thống CSDL.</p>
                  <p className={`text-xs mt-1 max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    Khi bạn đặt sân bóng trên trang chủ, toàn bộ thông tin đơn đặt và dịch vụ kèm theo sẽ được hiển thị đầy đủ tại đây.
                  </p>
                  <button
                    onClick={() => router.push('/')}
                    className="mt-5 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all cursor-pointer hover:from-emerald-400 hover:to-teal-400"
                  >
                    Đặt sân ngay bây giờ
                  </button>
                </>
              )}
            </div>
          ) : danhSachDonFiltered.length === 0 ? (
            /* Trạng thái khi có đơn nhưng bộ lọc thời gian không tìm thấy đơn nào */
            <div className="py-14 px-4 text-center space-y-3">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto border shadow-inner ${
                isDarkMode ? 'bg-slate-950 text-slate-500 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-300'
              }`}>
                <CalendarClock className="w-7 h-7 text-amber-500" />
              </div>
              <p className={`text-base font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-800'}`}>
                Không tìm thấy đơn đặt sân nào!
              </p>
              <p className={`text-xs max-w-sm mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                Không có trận đấu nào trong mốc thời gian: <strong className="text-emerald-500">{getFilterLabel()}</strong>. Bạn có thể chọn mốc khác hoặc xem toàn bộ.
              </p>
              <button
                type="button"
                onClick={resetFilter}
                className="mt-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xem tất cả thời gian</span>
              </button>
            </div>
          ) : (
            <>
              {/* 1. GIAO DIỆN DESKTOP / TABLET (Bảng đầy đủ cho màn hình >= md) */}
              <div className="hidden md:block overflow-x-auto pb-24 min-h-[420px]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] uppercase tracking-wider font-bold transition-colors ${
                      isDarkMode ? 'bg-slate-950/80 border-slate-800 text-slate-400' : 'bg-slate-100/90 border-slate-300 text-slate-800 font-bold'
                    }`}>
                      <th className="py-3.5 px-4 whitespace-nowrap">Tên Sân</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Ngày & Giờ</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Dịch Vụ Kèm Theo</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Tổng Tiền</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Tiền Cọc</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Đã Nhận</th>
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Còn Thiếu</th>
                      <th className="py-3.5 px-4 text-center whitespace-nowrap">Trạng Thái</th>
                      <th className="py-3.5 px-4 text-center whitespace-nowrap">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y text-xs transition-colors ${
                    isDarkMode ? 'divide-slate-800/70' : 'divide-slate-200'
                  }`}>
                    {danhSachDonFiltered.map((item, index) => {
                      const isNearBottom = index >= Math.max(1, danhSachDonFiltered.length - 2);
                      const isPast = isOrderPastTime(item);
                      const isFullyPaid = (item.trang_thai === 'DA_THANH_TOAN' || item.trang_thai === 'HOAN_THANH' || item.trang_thai === 'KET_THUC');
                      const tienCoc = item.tien_coc !== undefined && item.tien_coc !== null ? Number(item.tien_coc) : Math.round((item.tong_tien || 0) * 0.3);
                      const tienDaNhan = isFullyPaid
                        ? Number(item.tong_tien || 0)
                        : (item.tien_da_nhan !== undefined && item.tien_da_nhan !== null
                          ? Number(item.tien_da_nhan)
                          : (item.trang_thai === 'DA_COC' ? tienCoc : 0));
                      const tienThieu = isFullyPaid
                        ? 0
                        : (item.tien_thieu !== undefined && item.tien_thieu !== null
                          ? Number(item.tien_thieu)
                          : Math.max(0, (item.tong_tien || 0) - tienDaNhan));
                      const isCancelled = item.trang_thai === 'DA_HUY';
                      const canAddService = !isCancelled && (item.trang_thai === 'DA_COC' || isFullyPaid || tienDaNhan > 0);

                      return (
                        <tr
                          key={item.id || item.ma_don}
                          className={`transition-all group ${
                            isPast
                              ? isDarkMode ? 'opacity-60 hover:opacity-100 bg-slate-950/40 hover:bg-slate-900/60' : 'opacity-60 hover:opacity-100 bg-slate-50 hover:bg-slate-100/80'
                              : isDarkMode ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50/90'
                          }`}
                        >
                          {/* Tên sân & Cơ sở */}
                          <td className="py-4 px-4 whitespace-nowrap">
                            {item.ten_co_so && (
                              <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-500 mb-0.5">
                                <Building2 className="w-3 h-3 shrink-0" />
                                <span>{item.ten_co_so}</span>
                              </div>
                            )}
                            <div className={`font-bold transition-colors ${
                              isPast 
                                ? isDarkMode ? 'text-slate-300 group-hover:text-white' : 'text-slate-700 group-hover:text-slate-900'
                                : isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'
                            }`}>
                              {item.ten_san}
                            </div>
                            {item.ten_loai && (
                              <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                                {item.ten_loai}
                              </div>
                            )}
                            {item.da_doi_san === 1 && (
                              <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-indigo-400">
                                <ArrowLeftRight className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate" title={`Đã đổi từ ${item.ten_san_cu || 'sân cũ'} (${item.gio_bat_dau_cu || ''} - ${item.gio_ket_thuc_cu || ''})`}>
                                  Đổi từ: {item.ten_san_cu || 'sân cũ'}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Ngày & Khung giờ */}
                          <td className={`py-4 px-4 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                            <div className="flex items-center gap-1.5 font-medium whitespace-nowrap">
                              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                              {formatDateDMY(item.ngay_da)}
                            </div>
                            <div className={`flex items-center gap-1.5 font-mono text-[11px] mt-1 whitespace-nowrap ${
                              isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'
                            }`}>
                              <Clock className={`w-3 h-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                              <span>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                            </div>
                            {isPast && (
                              <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] mt-1 font-medium ${
                                isDarkMode ? 'bg-slate-800/80 border-slate-700/60 text-slate-400' : 'bg-slate-100 border-slate-300 text-slate-700 font-semibold'
                              }`}>
                                <Clock3 className="w-2.5 h-2.5" />
                                <span>Đã qua giờ</span>
                              </div>
                            )}
                          </td>

                          {/* Dịch vụ kèm theo */}
                          <td className="py-4 px-4 max-w-[200px]">
                            {item.chi_tiet_dich_vu && item.chi_tiet_dich_vu.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {item.chi_tiet_dich_vu.map((dv, idx) => (
                                  <span
                                    key={idx}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap ${
                                      isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700 font-medium'
                                    }`}
                                    title={`${dv.ten_dich_vu} x${dv.so_luong} = ${formatCurrency(dv.tongtien_dichvu)}`}
                                  >
                                    <Coffee className="w-3 h-3 text-emerald-500" />
                                    <span>{dv.ten_dich_vu} x{dv.so_luong}</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className={`text-[11px] italic ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Chưa chọn dịch vụ</span>
                            )}
                          </td>

                          {/* Tổng tiền */}
                          <td className={`py-4 px-4 font-bold text-right whitespace-nowrap ${
                            isDarkMode ? 'text-white' : 'text-slate-900'
                          }`}>
                            {formatCurrency(item.tong_tien)}
                          </td>

                          {/* Tiền cọc */}
                          <td className={`py-4 px-4 font-medium text-right whitespace-nowrap ${
                            isDarkMode ? 'text-teal-300' : 'text-teal-700'
                          }`}>
                            {formatCurrency(tienCoc)}
                          </td>

                          {/* Đã nhận */}
                          <td className="py-4 px-4 font-bold text-emerald-500 text-right whitespace-nowrap">
                            <span className={`inline-block px-2 py-0.5 rounded border ${
                              isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            }`}>
                              {formatCurrency(tienDaNhan)}
                            </span>
                          </td>

                          {/* Còn thiếu */}
                          <td className="py-4 px-4 font-bold text-right whitespace-nowrap">
                            {tienThieu > 0 ? (
                              <span className={`inline-block px-2 py-0.5 rounded border ${
                                isDarkMode ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {formatCurrency(tienThieu)}
                              </span>
                            ) : (
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] ${
                                isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}>
                                <Check className="w-3 h-3" /> Đã đủ
                              </span>
                            )}
                          </td>

                          {/* Trạng thái thanh toán */}
                          <td className="py-4 px-4 text-center whitespace-nowrap">
                            {renderStatusBadge(item.trang_thai, tienThieu, tienDaNhan, item.tong_tien, item)}
                          </td>

                          {/* Hành động: Nút 3 gạch ngang rút gọn, hover/click hiển thị menu Chi tiết, Đổi sân, Hủy */}
                          <td className="py-4 px-4 text-center whitespace-nowrap">
                            <div
                              className="relative inline-flex items-center justify-center group/action"
                              onMouseEnter={() => setOpenActionMenuId(item.id || item.ma_don)}
                              onMouseLeave={() => setOpenActionMenuId(null)}
                            >
                              {/* Nút 3 gạch ngang chính */}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const id = item.id || item.ma_don;
                                  setOpenActionMenuId(openActionMenuId === id ? null : id);
                                }}
                                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all duration-200 cursor-pointer shadow-xs ${
                                  openActionMenuId === (item.id || item.ma_don)
                                    ? isDarkMode
                                      ? 'bg-slate-700 text-emerald-400 border-emerald-500/60 shadow-md ring-2 ring-emerald-500/20'
                                      : 'bg-emerald-50 text-emerald-600 border-emerald-400 shadow-md ring-2 ring-emerald-500/20'
                                    : isDarkMode
                                    ? 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700 hover:border-emerald-500/50 hover:text-emerald-400'
                                    : 'bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border-slate-300 hover:border-emerald-500/50 hover:text-emerald-600'
                                }`}
                                title="Thao tác: Chi tiết, Đánh giá, Đổi sân, Hủy"
                                aria-label="Thao tác đơn đặt sân"
                              >
                                <Menu className="w-4 h-4 stroke-[2.2]" />
                              </button>

                              {/* Menu popup hiển thị danh sách các nút thao tác khi hover hoặc click */}
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute ${
                                  isNearBottom ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                                } right-0 z-50 min-w-[150px] p-1.5 rounded-2xl border shadow-2xl backdrop-blur-md transition-all duration-200 flex flex-col gap-1.5 ${
                                  isNearBottom
                                    ? 'after:absolute after:-bottom-2 after:left-0 after:right-0 after:h-2'
                                    : 'before:absolute before:-top-2 before:left-0 before:right-0 before:h-2'
                                } ${
                                  openActionMenuId === (item.id || item.ma_don)
                                    ? 'opacity-100 visible pointer-events-auto scale-100'
                                    : 'opacity-0 invisible pointer-events-none scale-95 group-hover/action:opacity-100 group-hover/action:visible group-hover/action:pointer-events-auto group-hover/action:scale-100'
                                } ${
                                  isDarkMode
                                    ? 'bg-slate-900/95 border-slate-700 shadow-black/80'
                                    : 'bg-white/95 border-slate-200 shadow-slate-300/60'
                                }`}
                              >
                                {/* 1. Nút Chi tiết */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedOrderForDetail(item);
                                    setOpenActionMenuId(null);
                                  }}
                                  className={`w-full px-3 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 ${
                                    isDarkMode
                                      ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white border-slate-700 hover:border-cyan-500/50'
                                      : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-700 hover:text-cyan-900 border-cyan-200'
                                  }`}
                                  title="Xem chi tiết đơn đặt sân & hóa đơn"
                                >
                                  <Eye className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                                  <span className="truncate">Chi tiết</span>
                                </button>

                                {/* 1b. Nút Đánh giá / Sửa đánh giá (chỉ đơn đã qua giờ và thanh toán đủ; mỗi đơn đánh giá 1 lần, cho phép sửa) */}
                                {!isCancelled && isPast && (isFullyPaid || tienThieu <= 0) && item.ma_co_so && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenActionMenuId(null);
                                      router.push(`/dat-san?coSoId=${item.ma_co_so}&reviewDonId=${item.id}`);
                                    }}
                                    className={`w-full px-3 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 ${
                                      item.da_danh_gia
                                        ? isDarkMode
                                          ? 'bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 hover:text-white border-emerald-800/60 hover:border-emerald-500/50'
                                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 hover:text-emerald-900 border-emerald-200'
                                        : isDarkMode
                                        ? 'bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 hover:text-white border-amber-800/60 hover:border-amber-500/50'
                                        : 'bg-amber-50 hover:bg-amber-100 text-amber-700 hover:text-amber-900 border-amber-200'
                                    }`}
                                    title={
                                      item.da_danh_gia
                                        ? 'Đơn này đã đánh giá 1 lần. Nhấn để xem hoặc sửa đánh giá'
                                        : 'Đánh giá cơ sở cho đơn đặt sân này'
                                    }
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        item.da_danh_gia
                                          ? 'text-emerald-500 fill-emerald-500'
                                          : 'text-amber-500 fill-amber-400'
                                      }`}
                                    />
                                    <span className="truncate">
                                      {item.da_danh_gia ? 'Sửa đánh giá' : 'Đánh giá'}
                                    </span>
                                  </button>
                                )}

                                {/* 2. Nút Đổi sân (tối thiểu trước 30p, mỗi đơn chỉ đổi 1 lần) */}
                                {item.da_doi_san === 1 ? (
                                  <div
                                    className={`w-full px-3 py-2 text-xs font-bold rounded-xl border flex items-center gap-2 cursor-default ${
                                      isDarkMode
                                        ? 'bg-indigo-950/40 text-indigo-300 border-indigo-800/60'
                                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    }`}
                                    title={`Đơn này đã đổi sân 1 lần${item.ngay_doi_san ? ' vào lúc ' + formatDateDMY(item.ngay_doi_san) : ''}. Theo quy định, mỗi đơn chỉ được đổi tối đa 1 lần.`}
                                  >
                                    <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                    <span className="truncate">Đã đổi 1 lần</span>
                                  </div>
                                ) : (
                                  !isCancelled && !isPast && item.trang_thai !== 'HOAN_THANH' && (() => {
                                    const exCheck = canExchangeOrder(item);
                                    if (!exCheck.allowed) return null;
                                    return (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          handleOpenExchangeModal(item);
                                          setOpenActionMenuId(null);
                                        }}
                                        className={`w-full px-3 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 ${
                                          isDarkMode
                                            ? 'bg-indigo-950/40 hover:bg-indigo-900/60 text-indigo-400 hover:text-indigo-200 border-indigo-800/60 hover:border-indigo-600'
                                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 hover:text-indigo-800 border-indigo-200'
                                        }`}
                                        title="Đổi sân bóng hoặc dời ngày/giờ thi đấu (tối thiểu trước 30p)"
                                      >
                                        <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                        <span className="truncate">Đổi sân</span>
                                      </button>
                                    );
                                  })()
                                )}

                                {/* 3. Nút Hủy sân */}
                                {!isCancelled && !isPast && item.trang_thai !== 'HOAN_THANH' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      handleOpenCancelModal(item);
                                      setOpenActionMenuId(null);
                                    }}
                                    className={`w-full px-3 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 ${
                                      isDarkMode
                                        ? 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 hover:text-rose-200 border-rose-800/60 hover:border-rose-600'
                                        : 'bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-800 border-rose-200'
                                    }`}
                                    title="Yêu cầu hủy đơn đặt sân & hoàn tiền"
                                  >
                                    <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                    <span className="truncate">Hủy sân</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* 2. GIAO DIỆN MOBILE CARD VIEW (Tối ưu hoàn hảo cho mọi dòng điện thoại) */}
              <div className="block md:hidden p-2.5 sm:p-3 space-y-3">
                {danhSachDonFiltered.map((item) => {
                  const isPast = isOrderPastTime(item);
                  const isFullyPaid = (item.trang_thai === 'DA_THANH_TOAN' || item.trang_thai === 'HOAN_THANH' || item.trang_thai === 'KET_THUC');
                  const tienCoc = item.tien_coc !== undefined && item.tien_coc !== null ? Number(item.tien_coc) : Math.round((item.tong_tien || 0) * 0.3);
                  const tienDaNhan = isFullyPaid
                    ? Number(item.tong_tien || 0)
                    : (item.tien_da_nhan !== undefined && item.tien_da_nhan !== null
                      ? Number(item.tien_da_nhan)
                      : (item.trang_thai === 'DA_COC' ? tienCoc : 0));
                  const tienThieu = isFullyPaid
                    ? 0
                    : (item.tien_thieu !== undefined && item.tien_thieu !== null
                      ? Number(item.tien_thieu)
                      : Math.max(0, (item.tong_tien || 0) - tienDaNhan));
                  const isCancelled = item.trang_thai === 'DA_HUY';

                  return (
                    <div
                      key={`mob-${item.id || item.ma_don}`}
                      className={`p-3.5 rounded-2xl border transition-all shadow-sm ${
                        isPast
                          ? isDarkMode ? 'bg-slate-950/50 border-slate-800/60 opacity-80' : 'bg-slate-50 border-slate-200 opacity-80'
                          : isDarkMode ? 'bg-slate-900/90 border-slate-800 shadow-black/40' : 'bg-white border-slate-200 shadow-slate-200/50'
                      }`}
                    >
                      {/* Dòng 1: Tên cơ sở + Tên sân + Badge Trạng thái */}
                      <div className="flex items-start justify-between gap-2 mb-2.5">
                        <div className="min-w-0">
                          {item.ten_co_so && (
                            <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-500 mb-0.5 truncate">
                              <Building2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">{item.ten_co_so}</span>
                            </div>
                          )}
                          <h3 className={`font-bold text-sm sm:text-base leading-tight truncate ${
                            isDarkMode ? 'text-white' : 'text-slate-900'
                          }`}>
                            {item.ten_san}
                          </h3>
                          {item.ten_loai && (
                            <span className={`text-[10px] mt-0.5 inline-block px-1.5 py-0.5 rounded ${
                              isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600 font-medium'
                            }`}>
                              {item.ten_loai}
                            </span>
                          )}
                          {item.da_doi_san === 1 && (
                            <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-indigo-400">
                              <ArrowLeftRight className="w-3 h-3 shrink-0" />
                              <span className="truncate" title={`Đã đổi từ ${item.ten_san_cu || 'sân cũ'} (${item.gio_bat_dau_cu || ''} - ${item.gio_ket_thuc_cu || ''})`}>
                                Đổi từ: {item.ten_san_cu || 'sân cũ'}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          {renderStatusBadge(item.trang_thai, tienThieu, tienDaNhan, item.tong_tien, item)}
                        </div>
                      </div>

                      {/* Dòng 2: Thời gian đặt sân (Ngày & Giờ) */}
                      <div className={`p-2.5 rounded-xl text-xs mb-2.5 flex items-center justify-between border ${
                        isDarkMode ? 'bg-slate-950/70 border-slate-800/80' : 'bg-slate-50 border-slate-200/80'
                      }`}>
                        <div className="flex items-center gap-1.5 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span>{formatDateDMY(item.ngay_da)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
                          <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                          <span>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                        </div>
                        {isPast && (
                          <span className={`px-1.5 py-0.5 rounded text-[10px] border font-medium ${
                            isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300'
                          }`}>
                            Đã qua giờ
                          </span>
                        )}
                      </div>

                      {/* Dòng 3: Nút Xem chi tiết (hiển thị đầy đủ thông tin) & Hủy */}
                      <div className="flex items-center gap-2 pt-1 border-t border-slate-800/30">
                        <button
                          onClick={() => setSelectedOrderForDetail(item)}
                          className={`flex-1 py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm ${
                            isDarkMode
                              ? 'bg-slate-800 hover:bg-slate-700 text-cyan-300 border-slate-700'
                              : 'bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border-cyan-200'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5 text-cyan-500" />
                          <span>Chi tiết</span>
                        </button>

                        {!isCancelled && isPast && (isFullyPaid || tienThieu <= 0) && item.ma_co_so && (
                          <button
                            type="button"
                            onClick={() => router.push(`/dat-san?coSoId=${item.ma_co_so}&reviewDonId=${item.id}`)}
                            className={`px-3 py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 transition active:scale-95 shrink-0 ${
                              item.da_danh_gia
                                ? isDarkMode
                                  ? 'bg-emerald-950/30 hover:bg-emerald-900/50 text-emerald-300 border-emerald-800/50'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                : isDarkMode
                                ? 'bg-amber-950/30 hover:bg-amber-900/50 text-amber-300 border-amber-800/50'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                            }`}
                            title={
                              item.da_danh_gia
                                ? 'Đơn này đã đánh giá 1 lần. Nhấn để sửa đánh giá'
                                : 'Đánh giá cơ sở cho đơn đặt sân này'
                            }
                          >
                            <Star
                              className={`w-3.5 h-3.5 ${
                                item.da_danh_gia
                                  ? 'text-emerald-500 fill-emerald-500'
                                  : 'text-amber-500 fill-amber-400'
                              }`}
                            />
                            <span>{item.da_danh_gia ? 'Sửa đánh giá' : 'Đánh giá'}</span>
                          </button>
                        )}

                        {/* Nút Đổi sân (mỗi đơn chỉ đổi 1 lần) */}
                        {item.da_doi_san === 1 ? (
                          <span
                            className={`px-2.5 py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 shrink-0 ${
                              isDarkMode
                                ? 'bg-indigo-950/40 text-indigo-300 border-indigo-800/60'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                            title="Đơn này đã đổi sân 1 lần"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Đã đổi 1 lần</span>
                          </span>
                        ) : (
                          !isCancelled && !isPast && item.trang_thai !== 'HOAN_THANH' && (() => {
                            const exCheck = canExchangeOrder(item);
                            if (!exCheck.allowed) return null;
                            return (
                              <button
                                onClick={() => handleOpenExchangeModal(item)}
                                className={`px-3 py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 transition active:scale-95 shrink-0 ${
                                  isDarkMode
                                    ? 'bg-indigo-950/30 hover:bg-indigo-900/50 text-indigo-400 border-indigo-800/50'
                                    : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border-indigo-200'
                                }`}
                                title="Đổi sang sân khác hoặc dời giờ đá"
                              >
                                <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
                                <span>Đổi sân</span>
                              </button>
                            );
                          })()
                        )}

                        {/* Nút Hủy sân */}
                        {!isCancelled && !isPast && item.trang_thai !== 'HOAN_THANH' && (
                          <button
                            onClick={() => handleOpenCancelModal(item)}
                            className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 transition active:scale-95 shrink-0 ${
                              isDarkMode
                                ? 'bg-rose-950/30 hover:bg-rose-900/50 text-rose-400 border-rose-800/50'
                                : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200'
                            }`}
                            title="Yêu cầu hủy đơn đặt sân"
                          >
                            <XCircle className="w-3.5 h-3.5 text-rose-500" />
                            <span>Hủy</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

      </div>
    </>
  );
}
