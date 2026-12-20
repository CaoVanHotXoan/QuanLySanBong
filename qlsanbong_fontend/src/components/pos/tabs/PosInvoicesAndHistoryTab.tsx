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
import Login, { AuthUser } from '../../../pages/Login/login';
import { useBookingSync } from '../../../hooks/useBookingSync';
import { useAppTheme } from '../../../hooks/useAppTheme';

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
} from '../../../utils/posHelpers';
import type { PosCtx } from '../../../hooks/usePosSystem';

export default function PosInvoicesAndHistoryTab({ ctx, activePosCoSo, isDiscountLockedByPkg }: { ctx: PosCtx; activePosCoSo: any; isDiscountLockedByPkg: boolean }) {
  const {
    currentDate,
    setCurrentDate,
    activeTab,
    setActiveTab,
    sanBongList,
    dichVuList,
    rawBookings,
    serverPosAccess,
    historyBookings,
    isLoadingHistory,
    historyFilterStatus,
    setHistoryFilterStatus,
    historySearchKeyword,
    setHistorySearchKeyword,
    historyFilterDate,
    setHistoryFilterDate,
    selectedPitches,
    selectedServices,
    playingViewMode,
    setPlayingViewMode,
    customerName,
    appliedVoucher,
    voucherList,
    customVoucherInput,
    setCustomVoucherInput,
    isCheckingVoucher,
    historyFilterPaymentMethod,
    setHistoryFilterPaymentMethod,
    invoicesFilterPaymentMethod,
    setInvoicesFilterPaymentMethod,
    editingInvoiceId,
    setSelectedInvoiceDetail,
    setSelectedHistoryOrder,
    isDarkMode,
    formattedDateISO,
    formatVietnameseDate,
    fetchVouchers,
    fetchHistory,
    isBookingPaid,
    currentlyPlayingPitches,
    allTodayBookings,
    filteredHistoryList,
    pendingInvoices,
    fetchLichSan,
    handleAddServiceToCart,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    handleApplyVoucherFromList,
    handleApplyCustomCode,
    handleApplyQuickDiscount,
    handleRemoveVoucher,
    handleOpenVaoSanModal,
    handleOpenFinishMatchModal,
    handleSelectBookingToOrder
  } = ctx;

  return (
    <>
            {activeTab === 'invoices' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-black shrink-0">
                        <Receipt className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Quản Lý Hóa Đơn Chờ Thanh Toán</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Bấm vào thẻ hóa đơn để mở Khung Chi Tiết, thêm dịch vụ và thanh toán.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                        <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Hình thức:</span>
                        <select
                          value={invoicesFilterPaymentMethod}
                          onChange={(e) => setInvoicesFilterPaymentMethod(e.target.value)}
                          className="bg-transparent font-bold text-emerald-500 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                          <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                          <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                        </select>
                      </div>

                      <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
                        {pendingInvoices.length} Đơn chờ thanh toán
                      </span>
                    </div>
                  </div>
                </div>

                {pendingInvoices.length === 0 ? (
                  <div className={`p-16 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-80" />
                    <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Không có hóa đơn chờ thanh toán</h3>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Tất cả các đơn đặt sân và dịch vụ đều đã được thanh toán hoàn tất.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingInvoices.map((inv) => (
                      <div
                        key={inv.id || inv.ma_don_dat}
                        onClick={() => setSelectedInvoiceDetail(inv)}
                        className={`p-5 rounded-2xl border transition-all hover:scale-[1.01] cursor-pointer shadow-lg space-y-3 relative group select-none ${isDarkMode ? 'border-slate-800 bg-slate-900/80 hover:border-amber-500/60' : 'border-slate-200 bg-white hover:border-amber-500 shadow-sm'}`}
                      >
                        <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>#{inv.ma_don_dat || inv.id}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-500 border border-amber-500/30">
                            Chờ thanh toán
                          </span>
                        </div>

                        <div className={`space-y-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><Clock className="w-3.5 h-3.5 text-emerald-500" /> Giờ đặt / Ca:</span>
                            <strong className={`font-mono ${isDarkMode ? 'text-white' : 'text-slate-900 font-bold'}`}>{inv.gio_bat_dau} - {inv.gio_ket_thuc}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><User className="w-3.5 h-3.5 text-emerald-500" /> Khách hàng:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{inv.ten_khach_hang || 'Khách vãng lai'} {inv.so_dien_thoai ? `(${inv.so_dien_thoai})` : ''}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><LandPlot className="w-3.5 h-3.5 text-emerald-500" /> Sân:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{inv.ten_san || 'Sân bóng'}</span>
                          </div>
                        </div>

                        <div className={`pt-2.5 border-t flex items-center justify-between ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tổng tiền:</span>
                          <span className={`text-base font-black font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                            {Number(inv.tong_tien || inv.tien_san || 0).toLocaleString('vi-VN')} VNĐ
                          </span>
                        </div>

                        <div className={`text-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                          👉 Bấm để xem chi tiết & thanh toán
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: LỊCH SỬ (HISTORY - ĐỒNG BỘ CSDL SQL SERVER) */}
            {activeTab === 'history' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black shrink-0">
                        <Book className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Lịch Sử Đặt Sân Toàn Hệ Thống</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                          Hiển thị <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{filteredHistoryList.length}</strong> đơn đặt • Dữ liệu CSDL SQL Server
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={fetchHistory}
                      disabled={isLoadingHistory}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'
                        }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin text-emerald-400' : isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                      Làm mới
                    </button>
                  </div>

                  {/* Bộ lọc */}
                  <div className={`flex flex-wrap items-center gap-2 mt-4 pt-3 border-t ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Filter className="w-3.5 h-3.5 text-emerald-500" />
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Trạng thái:</span>
                      <select
                        value={historyFilterStatus}
                        onChange={(e) => setHistoryFilterStatus(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="CHUA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Chưa thanh toán</option>
                        <option value="DA_COC" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã cọc</option>
                        <option value="DA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã thanh toán</option>
                        <option value="DA_HUY" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã hủy</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Ngày:</span>
                      <input
                        type="date"
                        value={historyFilterDate}
                        onChange={(e) => setHistoryFilterDate(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer text-xs"
                      />
                      {historyFilterDate && (
                        <span className="text-emerald-400 font-bold font-mono text-xs">({formatDateDMY(historyFilterDate)})</span>
                      )}
                      {historyFilterDate && (
                        <button type="button" onClick={() => setHistoryFilterDate('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Hình thức:</span>
                      <select
                        value={historyFilterPaymentMethod}
                        onChange={(e) => setHistoryFilterPaymentMethod(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                        <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Tìm tên khách, SĐT..."
                        value={historySearchKeyword}
                        onChange={(e) => setHistorySearchKeyword(e.target.value)}
                        className="bg-transparent focus:outline-none text-xs w-32 sm:w-40 text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Danh sách lịch sử hiển thị dạng LIST (TABLE LIST VIEW) */}
                <div className={`rounded-2xl border shadow-xl backdrop-blur-xl overflow-hidden ${isDarkMode ? 'border-slate-800 bg-[#0f172a]/90' : 'border-slate-200 bg-white'
                  }`}>
                  {filteredHistoryList.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                      <AlertCircle className="w-10 h-10 text-amber-500/80 mb-1" />
                      <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>Không tìm thấy đơn đặt sân nào phù hợp với bộ lọc!</p>
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Hãy thử xóa bộ lọc trạng thái, ngày hoặc từ khóa tìm kiếm.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100/90 text-slate-800 font-bold'
                            }`}>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[200px]">Khách Hàng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Sân Bóng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Thời Gian Đá</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[130px] text-right">Tổng Tiền</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[140px] text-center">Trạng Thái</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] w-28 text-center">Thao Tác</th>
                          </tr>
                        </thead>

                        <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-200'}`}>
                          {filteredHistoryList.map((item, idx) => {
                            const maDon = item.ma_don_dat || item.id || `HD-${idx + 1}`;
                            const soTienDaTra = Number(item.so_tien_da_tra || item.tien_coc_da_tra || 0);
                            const tongTien = Number(item.tong_tien || item.tien_san || 0);
                            const rawStatus = (item.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
                            const isCancelled = rawStatus.includes('HUY');
                            const isPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                              rawStatus.includes('DA_THANH_TOAN') ||
                              rawStatus === 'HOAN_THANH' ||
                              rawStatus.includes('ĐÃ_THANH_TOÁN');
                            const isDeposit = !isPaid && (
                              (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                              rawStatus.includes('COC') ||
                              rawStatus.includes('CỌC')
                            );

                            return (
                              <tr
                                key={item.id || `${maDon}_${idx}`}
                                onClick={() => setSelectedHistoryOrder(item)}
                                className={`group transition-all cursor-pointer ${isDarkMode
                                  ? 'hover:bg-slate-800/50 active:bg-slate-800/70'
                                  : 'hover:bg-slate-50 active:bg-slate-100'
                                  }`}
                              >
                                {/* Khách hàng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                                      {item.ten_khach_hang?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                                    </div>
                                    <div className="overflow-hidden">
                                      <div className={`font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        {item.ten_khach_hang || 'Khách vãng lai'}
                                      </div>
                                      <div className={`text-[11px] font-mono mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                        <Phone className="w-2.5 h-2.5 text-emerald-500" />
                                        {item.so_dien_thoai || 'Chưa có SĐT'}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Sân bóng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5 font-bold">
                                    <LandPlot className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>
                                      {item.ten_san || 'Sân bóng'}
                                    </span>
                                  </div>
                                </td>

                                {/* Thời gian & Ngày đá */}
                                <td className="py-3 px-4">
                                  <div className={`font-mono font-bold text-xs flex items-center gap-1 ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                                    <Clock className="w-3 h-3 text-emerald-500" />
                                    <span>
                                      {(item.gio_bat_dau || '').substring(0, 5)} - {(item.gio_ket_thuc || '').substring(0, 5)}
                                    </span>
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                    <CalendarCheck className="w-2.5 h-2.5 text-slate-400" />
                                    <span>{formatDateDMY(item.ngay_da_dmy || item.ngay_da)}</span>
                                  </div>
                                </td>

                                {/* Tổng tiền */}
                                <td className="py-3 px-4 text-right">
                                  <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                    {Number(item.tong_tien || 0).toLocaleString('vi-VN')}đ
                                  </span>
                                </td>

                                {/* Trạng thái */}
                                <td className="py-3 px-4 text-center">
                                  {isCancelled ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                      ✕ Đã hủy
                                    </span>
                                  ) : isPaid ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                      ✓ Đã thanh toán
                                    </span>
                                  ) : isDeposit ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-400 border border-sky-500/30">
                                      💳 Đã cọc
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                      Chưa thanh toán
                                    </span>
                                  )}
                                </td>

                                {/* Thao tác */}
                                <td className="py-3 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedHistoryOrder(item);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer active:scale-95 shadow-sm"
                                  >
                                    <span>Chi tiết</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
    </>
  );
}
