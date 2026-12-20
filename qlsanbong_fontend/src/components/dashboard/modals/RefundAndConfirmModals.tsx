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
  Landmark, Ticket, Building2, Crown, Wallet, HelpCircle
} from 'lucide-react';
const LocationPickerMap = dynamic(() => import('../../LocationPickerMap'), { ssr: false });
import SoccerLoader from '../../SoccerLoader';
import { AuthUser } from '../../../pages/Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem } from '../../../services/contentService';
import SwaggerApiDocs from '../../SwaggerApiDocs';
import SoccerBallIcon from '../SoccerBallIcon';
import TablePagination from '../TablePagination';
import type { DashboardCtx } from '../../../hooks/useDashboardWorkspace';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../../../types/dashboard';

export default function RefundAndConfirmModals({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    portalMode,
    ownerCoSoList,
    selectedOwnerCoSoId,
    goiDichVuList,
    ownerPackageModal,
    setOwnerPackageModal,
    payoutOverview,
    payoutProcessModal,
    setPayoutProcessModal,
    isProcessingPayout,
    currentAdminUser,
    chuSanCustomers,
    courtList,
    categoryList,
    bookingList,
    fixedScheduleModal,
    setFixedScheduleModal,
    viewScheduleSessionsModal,
    setViewScheduleSessionsModal,
    editFixedScheduleModal,
    setEditFixedScheduleModal,
    serviceList,
    exchangeModal,
    setExchangeModal,
    adminRefundQRModal,
    setAdminRefundQRModal,
    confirmRefundModal,
    setConfirmRefundModal,
    revertRefundModal,
    setRevertRefundModal,
    userList,
    loaiTinList,
    bannerModal,
    setBannerModal,
    loaiTinModal,
    setLoaiTinModal,
    newsModal,
    setNewsModal,
    lienHeDetailModal,
    setLienHeDetailModal,
    replyLienHeModal,
    setReplyLienHeModal,
    voucherList,
    voucherModal,
    setVoucherModal,
    setToastMessage,
    isUploadingImage,
    isUploadingLoaiSanIcon,
    setIsUploadingLoaiSanIcon,
    isUploadingServiceImage,
    setIsUploadingServiceImage,
    courtModal,
    setCourtModal,
    courtAmenitiesList,
    loaiSanModal,
    setLoaiSanModal,
    serviceModal,
    setServiceModal,
    importStockModal,
    setImportStockModal,
    bookingModal,
    setBookingModal,
    refundModal,
    setRefundModal,
    khungGioModal,
    setKhungGioModal,
    userModal,
    setUserModal,
    roleModal,
    setRoleModal,
    faqModal,
    setFaqModal,
    handleSaveFaq,
    refundCustomerSearch,
    setRefundCustomerSearch,
    setRefundSelectedCustomerPhone,
    refundIsChoosingCustomer,
    setRefundIsChoosingCustomer,
    refundIsChoosingOrder,
    setRefundIsChoosingOrder,
    deleteConfirmModal,
    setDeleteConfirmModal,
    checkoutModal,
    setCheckoutModal,
    miniPosModal,
    setMiniPosModal,
    pendingCourtImageFile,
    setPendingCourtImageFile,
    handleUploadBannerFile,
    handleUploadNewsImageFile,
    handleOwnerRenewByWallet,
    handleOwnerCreatePackageQR,
    handleToggleAutoRenew,
    handleAddAmenityRow,
    handleUpdateAmenityRow,
    handleDeleteAmenityRow,
    handleAddTemplateAmenity,
    refundFilteredCustomers,
    refundSelectedCustomer,
    refundCustomerInvoices,
    refundSelectedBooking,
    formatBookingDateDMY,
    formatBookingTimeRange,
    getSportIcon,
    refundIsExchangeRefund,
    refundBaseAmount,
    handleSelectCustomerForRefund,
    handleSelectBookingForRefund,
    handleSaveCourt,
    handleSaveLoaiSan,
    handleSaveService,
    handleSaveImportStock,
    handleSaveUser,
    handleSaveRole,
    handleSaveBanner,
    handleSaveVoucher,
    handleReplyLienHeSubmit,
    handleSaveLoaiTin,
    handleSaveTinTuc,
    timeToMinutes,
    getBookingModalSlotStatus,
    calculateBookingPitchPrice,
    updateBookingModalTotals,
    recalculateBookingWithCourts,
    handleUpdateCourtTime,
    handleCopyFirstCourtTimeToAll,
    handleAddOrToggleCourt,
    handleRemoveCourt,
    handleSaveDonDatThanhToan,
    handleSaveRefund,
    handleConfirmRefundPaid,
    handleExecuteConfirmPaid,
    handleExecuteRevertRefund,
    handleSaveExchangeOrder,
    handleSaveKhungGio,
    handleConfirmAddService,
    handleConfirmCheckout,
    handleToggleWeekdayInModal,
    handleCheckFixedSchedule,
    handleSaveFixedSchedule,
    handleSaveEditFixedSchedule,
    handleAdminProcessPayout,
    activeOwnerCoSo,
    activeOwnerLostPkg
  } = ctx;
  return (
    <>
      {refundModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl lg:max-w-5xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto max-h-[92vh] overflow-y-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            {/* HEADER MODAL */}
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-rose-500/10 text-rose-500 text-lg">💸</span>
                <div>
                  <h3 className="font-black text-base">{refundModal.mode === 'ADD' ? 'Tạo Phiếu Hoàn Tiền' : 'Cập Nhật Phiếu Hoàn'}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {refundModal.mode === 'ADD' ? 'Tìm khách hàng, chọn hóa đơn tương ứng và xác nhận số tiền hoàn cọc' : 'Điều chỉnh thông tin phiếu hoàn tiền cọc'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRefundModal({ isOpen: false, mode: 'ADD', data: {} })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRefund} className="space-y-4 text-xs">
              {/* BỐ CỤC DÀN HÀNG NGANG 2 CỘT */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {/* CỘT TRÁI: 1. KHÁCH HÀNG & 2. CHỌN HÓA ĐƠN TƯƠNG ỨNG */}
                <div className="space-y-3.5">
                  {/* 1. KHÁCH HÀNG */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                        <User className="w-3.5 h-3.5" /> 1. Khách Hàng Cần Hoàn Tiền
                      </label>
                      {refundSelectedCustomer && !refundIsChoosingCustomer && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundIsChoosingCustomer(true);
                            setRefundCustomerSearch('');
                          }}
                          className="text-[11px] font-bold text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Search className="w-3 h-3" /> Tìm/Đổi khách khác
                        </button>
                      )}
                    </div>

                    {/* Nếu chưa chọn khách hàng HOẶC đang bấm đổi khách hàng */}
                    {(!refundSelectedCustomer || refundIsChoosingCustomer) ? (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={refundCustomerSearch}
                              onChange={(e) => setRefundCustomerSearch(e.target.value)}
                              placeholder="Tìm theo Tên, SĐT, Email..."
                              className={`w-full pl-8 pr-7 py-2 rounded-xl border text-xs font-bold ${
                                isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white placeholder-slate-500' : 'bg-white border-slate-300 text-[#0f172a] placeholder-slate-400'
                              }`}
                            />
                            {refundCustomerSearch && (
                              <button
                                type="button"
                                onClick={() => setRefundCustomerSearch('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            className="px-3 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shrink-0 cursor-pointer shadow-sm text-xs"
                          >
                            <Filter className="w-3 h-3" /> Lọc
                          </button>
                          {refundSelectedCustomer && (
                            <button
                              type="button"
                              onClick={() => setRefundIsChoosingCustomer(false)}
                              className="px-2.5 py-2 rounded-xl font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0 cursor-pointer text-xs"
                            >
                              Đóng
                            </button>
                          )}
                        </div>

                        {/* Danh sách kết quả tìm kiếm/lọc khách hàng */}
                        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                          {refundFilteredCustomers.length === 0 ? (
                            <div className="p-3 text-center text-slate-400 italic bg-white/50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-[11px]">
                              Không tìm thấy khách hàng nào khớp với từ khóa "{refundCustomerSearch}"
                            </div>
                          ) : (
                            refundFilteredCustomers.slice(0, 15).map((cust) => (
                              <div
                                key={cust.key}
                                onClick={() => handleSelectCustomerForRefund(cust)}
                                className={`p-2 rounded-xl border transition-all flex items-center justify-between cursor-pointer ${
                                  refundSelectedCustomer?.key === cust.key
                                    ? 'bg-emerald-500/15 border-emerald-500 shadow-sm'
                                    : isDarkMode
                                      ? 'bg-[#0b132b] hover:bg-emerald-950/40 border-slate-800'
                                      : 'bg-white hover:bg-emerald-50/50 border-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="w-6 h-6 rounded-lg bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-[11px] shrink-0">
                                    {cust.ten_khach_hang.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="truncate">
                                    <div className="font-black text-xs text-slate-800 dark:text-white truncate">
                                      {cust.ten_khach_hang}
                                    </div>
                                    <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{cust.so_dien_thoai}</span>
                                      {cust.email && <span className="truncate">({cust.email})</span>}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                    {cust.totalBookings} đơn
                                  </span>
                                  <button
                                    type="button"
                                    className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                                  >
                                    Chọn
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Thẻ hiển thị khách hàng đã chọn */
                      <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                        isDarkMode ? 'bg-emerald-950/30 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'
                      }`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shadow shrink-0">
                            {refundSelectedCustomer.ten_khach_hang.charAt(0).toUpperCase()}
                          </div>
                          <div className="truncate">
                            <div className="font-black text-xs text-slate-900 dark:text-white flex items-center gap-2 truncate">
                              <span className="truncate">{refundSelectedCustomer.ten_khach_hang}</span>
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 shrink-0">
                                {refundCustomerInvoices.length} đơn
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-300 flex items-center gap-2 mt-0.5 truncate">
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">📞 {refundSelectedCustomer.so_dien_thoai}</span>
                              {refundSelectedCustomer.email && <span className="truncate">✉️ {refundSelectedCustomer.email}</span>}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setRefundIsChoosingCustomer(true);
                            setRefundCustomerSearch('');
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer shrink-0 ml-2"
                        >
                          Đổi khách
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 2. CHỌN HÓA ĐƠN TƯƠNG ỨNG */}
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-sky-600 dark:text-sky-400">
                        <Receipt className="w-3.5 h-3.5" /> 2. Chọn Hóa Đơn Tương Ứng
                      </label>
                      {refundSelectedBooking && !refundIsChoosingOrder && (
                        <button
                          type="button"
                          onClick={() => setRefundIsChoosingOrder(true)}
                          className="text-[11px] font-bold text-sky-600 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Đổi hóa đơn
                        </button>
                      )}
                    </div>

                    {!refundSelectedCustomer ? (
                      <div className="p-4 text-center text-slate-400 italic bg-white/40 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-[11px]">
                        👆 Vui lòng chọn khách hàng ở trên để hiển thị danh sách hóa đơn
                      </div>
                    ) : (!refundModal.data.ma_don_dat || refundIsChoosingOrder) ? (
                      <div className="space-y-2">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                          <span>Hóa đơn của <b className="text-emerald-600 dark:text-emerald-400">{refundSelectedCustomer.ten_khach_hang}</b>:</span>
                          <span className="font-bold text-[10px]">{refundCustomerInvoices.length} đơn</span>
                        </div>

                        <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                          {refundCustomerInvoices.length === 0 ? (
                            <div className="p-3 text-center text-slate-400 italic bg-white/50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-[11px]">
                              Khách hàng này chưa có đơn đặt sân nào trên hệ thống.
                            </div>
                          ) : (
                            refundCustomerInvoices.map((inv) => {
                              const isCurrentSelected = Number(refundModal.data.ma_don_dat) === inv.id;
                              const tienCoc = inv.tien_coc_da_tra !== undefined && inv.tien_coc_da_tra !== null
                                ? Number(inv.tien_coc_da_tra)
                                : (inv.so_tien_da_tra !== undefined && inv.so_tien_da_tra !== null
                                  ? Number(inv.so_tien_da_tra)
                                  : (inv.trang_thai === 'DA_COC' ? Math.round((inv.tong_tien || 0) * 0.3) : Number(inv.tong_tien || 0)));

                              return (
                                <div
                                  key={inv.id}
                                  onClick={() => handleSelectBookingForRefund(inv)}
                                  className={`p-2 rounded-xl border transition-all cursor-pointer ${
                                    isCurrentSelected
                                      ? 'bg-sky-500/15 border-sky-500 shadow-sm'
                                      : isDarkMode
                                        ? 'bg-[#0b132b] hover:bg-sky-950/30 border-slate-800'
                                        : 'bg-white hover:bg-sky-50/50 border-slate-200'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono font-black text-xs text-sky-600 dark:text-sky-400">
                                        #{inv.id}
                                      </span>
                                      <span className="font-black text-xs text-slate-800 dark:text-white">
                                        {inv.ten_san || `Sân ${inv.ma_san}`}
                                      </span>
                                    </div>
                                    <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                                      inv.trang_thai === 'DA_HUY'
                                        ? 'bg-rose-500/20 text-rose-500'
                                        : inv.trang_thai === 'DA_THANH_TOAN'
                                          ? 'bg-emerald-500/20 text-emerald-500'
                                          : 'bg-amber-500/20 text-amber-500'
                                    }`}>
                                      {inv.trang_thai || 'ĐÃ ĐẶT'}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                                    <div>
                                      📅 {formatBookingDateDMY(inv.ngay_da)} {formatBookingTimeRange(inv.gio_bat_dau, inv.gio_ket_thuc)}
                                    </div>
                                    <div className="font-bold text-slate-800 dark:text-slate-200">
                                      Đã cọc/trả: <span className="text-rose-500 font-mono">{tienCoc.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {refundSelectedBooking && (
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => setRefundIsChoosingOrder(false)}
                              className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Đóng danh sách
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Thẻ hiển thị hóa đơn đã chọn */
                      <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                        isDarkMode ? 'bg-sky-950/30 border-sky-800/40' : 'bg-sky-50 border-sky-200'
                      }`}>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="px-1.5 py-0.5 rounded-md font-mono font-black text-[11px] bg-sky-600 text-white">
                              #{refundModal.data.ma_don_dat}
                            </span>
                            <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                              {refundSelectedBooking?.ten_san || `Sân #${refundSelectedBooking?.ma_san || ''}`}
                            </span>
                            {refundSelectedBooking?.trang_thai && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/20 text-rose-500">
                                {refundSelectedBooking.trang_thai}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span>📅 {formatBookingDateDMY(refundSelectedBooking?.ngay_da)} {formatBookingTimeRange(refundSelectedBooking?.gio_bat_dau, refundSelectedBooking?.gio_ket_thuc)}</span>
                            <span>Tổng: <b className="font-mono">{Number(refundSelectedBooking?.tong_tien || 0).toLocaleString('vi-VN')} đ</b></span>
                            <span className="text-rose-500">Đã cọc: <b className="font-mono">{(refundSelectedBooking?.tien_coc_da_tra || refundSelectedBooking?.so_tien_da_tra || 0).toLocaleString('vi-VN')} đ</b></span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRefundIsChoosingOrder(true)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 cursor-pointer shrink-0 ml-2"
                        >
                          Đổi đơn
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* CỘT PHẢI: 3. THÔNG TIN PHIẾU HOÀN TIỀN */}
                <div className="space-y-3.5">
                  <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <label className="font-black uppercase flex items-center gap-1.5 text-[11px] text-rose-600 dark:text-rose-400 mb-2">
                      <DollarSign className="w-3.5 h-3.5" /> 3. Thông Tin Hoàn Tiền Cọc
                    </label>

                    <div className="space-y-3">
                      {/* MÃ ĐƠN ĐẶT SÂN */}
                      <div>
                        <label className="block font-black uppercase mb-1 flex items-center justify-between text-[11px]">
                          <span>Mã Đơn Đặt Sân *</span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            (Chọn ở bên trái hoặc gõ trực tiếp)
                          </span>
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            required
                            value={refundModal.data.ma_don_dat !== undefined && refundModal.data.ma_don_dat !== null ? refundModal.data.ma_don_dat : ''}
                            onChange={(e) => {
                              const val = parseCleanNumberInput(e.target.value);
                              setRefundModal(prev => ({ ...prev, data: { ...prev.data, ma_don_dat: val } }));
                              if (val) {
                                const b = bookingList.find(item => item.id === Number(val));
                                if (b) {
                                  const phone = (b.so_dien_thoai || '').trim();
                                  const name = (b.ten_khach_hang || '').trim();
                                  const key = phone || name || `user_${b.ma_nguoi_dung}`;
                                  setRefundSelectedCustomerPhone(key);
                                }
                              }
                            }}
                            placeholder="Ví dụ: 181"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                          {refundSelectedBooking && (
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                              <Check className="w-3 h-3 stroke-[3]" /> Khớp đơn
                            </span>
                          )}
                        </div>
                      </div>

                      {/* SỐ TIỀN HOÀN & TỶ LỆ HOÀN */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-black uppercase mb-1 text-[11px]">Số Tiền Hoàn (VNĐ) *</label>
                          <input
                            type="number"
                            required
                            value={refundModal.data.so_tien_hoan !== undefined && refundModal.data.so_tien_hoan !== null ? refundModal.data.so_tien_hoan : ''}
                            onChange={(e) => setRefundModal({ ...refundModal, data: { ...refundModal.data, so_tien_hoan: parseCleanNumberInput(e.target.value) } })}
                            placeholder="Ví dụ: 100000"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs text-rose-500 ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-rose-400' : 'bg-white border-slate-300 text-rose-600'}`}
                          />
                          {refundIsExchangeRefund ? (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-1 font-bold leading-tight">
                              💡 Đổi sang sân giá thấp: Đã trả {Number(refundSelectedBooking?.tien_coc_da_tra || refundSelectedBooking?.so_tien_da_tra || 27000).toLocaleString('vi-VN')} đ - Sân mới {Number(refundSelectedBooking?.tong_tien || 18000).toLocaleString('vi-VN')} đ → Tiền thừa 100%: <b className="text-rose-600 dark:text-rose-400 font-mono">{refundBaseAmount.toLocaleString('vi-VN')} đ</b>
                            </div>
                          ) : refundSelectedBooking ? (
                            <div className="text-[10px] text-slate-400 mt-1 truncate">
                              Tiền cọc/đã trả: <b className="text-slate-600 dark:text-slate-300 font-mono">{refundBaseAmount.toLocaleString('vi-VN')} đ</b>
                            </div>
                          ) : null}
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1 text-[11px]">Tỷ Lệ Hoàn (%)</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={refundModal.data.ty_le_hoan !== undefined && refundModal.data.ty_le_hoan !== null ? refundModal.data.ty_le_hoan : ''}
                            onChange={(e) => {
                              const ratio = parseCleanNumberInput(e.target.value);
                              setRefundModal(prev => {
                                let nextRefund = prev.data.so_tien_hoan;
                                if (refundBaseAmount > 0 && ratio !== '') {
                                  nextRefund = Math.round(refundBaseAmount * (Number(ratio) / 100));
                                }
                                return {
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    ty_le_hoan: ratio,
                                    so_tien_hoan: nextRefund
                                  }
                                };
                              });
                            }}
                            placeholder="100"
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                          {/* Nút chọn nhanh % */}
                          <div className="flex gap-1 mt-1">
                            {[100, 80, 50, 30].map((pct) => (
                              <button
                                type="button"
                                key={pct}
                                onClick={() => {
                                  setRefundModal(prev => {
                                    let nextRefund = prev.data.so_tien_hoan;
                                    if (refundBaseAmount > 0) {
                                      nextRefund = Math.round(refundBaseAmount * (pct / 100));
                                    }
                                    return {
                                      ...prev,
                                      data: {
                                        ...prev.data,
                                        ty_le_hoan: pct,
                                        so_tien_hoan: nextRefund
                                      }
                                    };
                                  });
                                }}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold border transition-colors cursor-pointer ${
                                  Number(refundModal.data.ty_le_hoan) === pct
                                    ? 'bg-rose-500 text-white border-rose-500'
                                    : 'border-slate-300 dark:border-slate-700 text-slate-500 hover:border-rose-400'
                                }`}
                              >
                                {pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* LÝ DO HỦY SÂN */}
                      <div>
                        <label className="block font-black uppercase mb-1 text-[11px]">Lý Do Hủy Sân</label>
                        <input
                          type="text"
                          value={refundModal.data.ly_do_huy || ''}
                          onChange={(e) => setRefundModal({ ...refundModal, data: { ...refundModal.data, ly_do_huy: e.target.value } })}
                          placeholder="Khách báo hủy trước 24h theo quy định"
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {['Báo hủy trước 24h', 'Khách bận đột xuất', 'Thời tiết mưa lớn', 'Đổi lịch sang ngày khác'].map((reason) => (
                            <button
                              type="button"
                              key={reason}
                              onClick={() => setRefundModal(prev => ({ ...prev, data: { ...prev.data, ly_do_huy: reason } }))}
                              className="px-2 py-0.5 rounded text-[9px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                            >
                              + {reason}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER ACTIONS - DÀN HÀNG NGANG GỌN GÀNG */}
              <div className="flex justify-end items-center gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setRefundModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-5 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl font-black bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30 cursor-pointer flex items-center gap-2 transition-all hover:scale-[1.02] text-xs"
                >
                  <RefreshCw className="w-4 h-4" /> {refundModal.mode === 'ADD' ? 'Lưu Phiếu Hoàn' : 'Cập Nhật Phiếu Hoàn'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {confirmRefundModal.isOpen && confirmRefundModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
            isDarkMode ? 'bg-[#0f172a] border-emerald-500/40 text-white' : 'bg-white border-slate-300 text-slate-900'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                Xác Nhận Đã Hoàn Tiền
              </h3>
              <button
                onClick={() => setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false })}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center py-2 mb-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-400 mb-2 border border-emerald-500/30">
                <Landmark className="w-7 h-7" />
              </div>
              <p className="text-xs text-slate-400">Số tiền xác nhận hoàn lại</p>
              <div className="text-2xl font-black text-emerald-400 tracking-tight mt-1">
                {Number(confirmRefundModal.data.so_tien_hoan).toLocaleString('vi-VN')} đ
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl mb-4 text-xs space-y-2 border ${
              isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <div className="flex justify-between">
                <span className="text-slate-400">Khách hàng nhận:</span>
                <span className="font-bold text-right">{confirmRefundModal.data.ten_khach_hang || confirmRefundModal.data.ten_chu_tai_khoan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ngân hàng:</span>
                <span className="font-bold text-cyan-400">{confirmRefundModal.data.ten_ngan_hang || 'Chuyển khoản'}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Số tài khoản:</span>
                <span className="font-mono font-bold text-amber-400">{confirmRefundModal.data.so_tai_khoan || 'TIEN_MAT'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Mã đơn đặt sân:</span>
                <span className="font-mono font-bold">#{confirmRefundModal.data.ma_don_dat}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 mb-1.5">
                Mã giao dịch / Ghi chú đối soát (tùy chọn):
              </label>
              <input
                type="text"
                value={confirmRefundModal.ghiChuAdmin}
                onChange={(e) => setConfirmRefundModal(prev => ({ ...prev, ghiChuAdmin: e.target.value }))}
                placeholder="VD: FT2411..., Chuyển qua MB Bank..."
                className={`w-full px-3 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-emerald-500 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] mb-4 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Lưu ý:</strong> Sau khi bấm xác nhận, hệ thống sẽ đổi trạng thái thành <strong>Đã hoàn tiền</strong> và tự động gửi email thông báo kèm biên lai tới khách hàng.
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmRefundModal({ isOpen: false, data: null, ghiChuAdmin: '', isSubmitting: false })}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={confirmRefundModal.isSubmitting}
                onClick={handleExecuteConfirmPaid}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/30 transition disabled:opacity-50"
              >
                {confirmRefundModal.isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Xác Nhận Đã Chuyển
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Hoàn Tác Trạng Thái Hoàn Tiền (Khi Quản lý lỡ bấm nhầm chưa chuyển) */}
      {revertRefundModal.isOpen && revertRefundModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
            isDarkMode ? 'bg-[#0f172a] border-amber-500/40 text-white' : 'bg-white border-slate-300 text-slate-900'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-700/50 mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-amber-400">
                <RotateCcw className="w-5 h-5 text-amber-400" />
                Hoàn Tác Về "Chờ Chuyển Tiền"
              </h3>
              <button
                onClick={() => setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false })}
                className="cursor-pointer text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl mb-4 text-xs space-y-2 border bg-amber-500/10 border-amber-500/20 text-amber-200">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>
                  Bạn đang chuẩn bị hoàn tác phiếu hoàn tiền <strong>#{revertRefundModal.data.id}</strong> (Đơn <strong>#{revertRefundModal.data.ma_don_dat}</strong> - Số tiền: <strong>{Number(revertRefundModal.data.so_tien_hoan).toLocaleString('vi-VN')} đ</strong>).
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Thao tác này dùng khi Quản trị viên lỡ bấm nhầm <em>"Đã chuyển"</em> mà thực tế chưa chuyển tiền, hoặc giao dịch ngân hàng bị lỗi. Trạng thái sẽ trở về <strong>"Chờ chuyển tiền"</strong> và nút quét VietQR sẽ xuất hiện lại để bạn thực hiện lại.
              </p>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 mb-1.5">
                Lý do hoàn tác:
              </label>
              <input
                type="text"
                value={revertRefundModal.lyDoHoanTac}
                onChange={(e) => setRevertRefundModal(prev => ({ ...prev, lyDoHoanTac: e.target.value }))}
                placeholder="VD: Quản lý lỡ bấm nhầm / Chưa thực chuyển..."
                className={`w-full px-3 py-2 text-xs rounded-xl border outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRevertRefundModal({ isOpen: false, data: null, lyDoHoanTac: '', isSubmitting: false })}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={revertRefundModal.isSubmitting}
                onClick={handleExecuteRevertRefund}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center gap-1.5 shadow-lg shadow-amber-600/30 transition disabled:opacity-50"
              >
                {revertRefundModal.isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Xác Nhận Hoàn Tác
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Modal Người Dùng (Nguoi_Dung) */}

      {deleteConfirmModal.isOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl transition-all scale-100 ${isDarkMode ? 'bg-[#0b132b] border-rose-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0 text-rose-600 dark:text-rose-400">
                {deleteConfirmModal.actionType === 'DEACTIVATE'
                  ? <XCircle className="w-6 h-6 stroke-[2.5]" />
                  : <Trash2 className="w-6 h-6 stroke-[2.5]" />}
              </div>
              <div className="flex-1">
                <h3 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                  {deleteConfirmModal.title || 'Xác nhận xóa'}
                </h3>
                <p className="text-xs text-slate-700 dark:text-slate-400 font-medium mt-1 leading-relaxed">
                  {deleteConfirmModal.message}
                </p>
              </div>
            </div>

            {deleteConfirmModal.itemDescription && (
              <div className="p-3.5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 mb-5">
                <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteConfirmModal.itemDescriptionLabel || 'Dữ liệu bị xóa:'} <strong className="underline decoration-rose-400 underline-offset-2">{deleteConfirmModal.itemDescription}</strong></span>
                </div>
                <div className="text-[10px] text-slate-700 dark:text-slate-400 font-medium mt-1 pl-5">
                  {deleteConfirmModal.warningMessage || 'Hành động này không thể hoàn tác sau khi thực hiện.'}
                </div>
              </div>
            )}

            <div className="flex justify-end items-center gap-2 pt-2 border-t border-slate-100 dark:border-emerald-950">
              <button
                type="button"
                onClick={() => setDeleteConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-[#070d1e] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={async () => {
                  const onConfirm = deleteConfirmModal.onConfirm;
                  setDeleteConfirmModal((prev) => ({ ...prev, isOpen: false }));
                  if (onConfirm) await onConfirm();
                }}
                className="px-5 py-2.5 rounded-xl font-black text-xs bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-lg shadow-rose-600/30 flex items-center gap-1.5 transition-all"
              >
                {deleteConfirmModal.actionType === 'DEACTIVATE'
                  ? <XCircle className="w-4 h-4 stroke-[2.5]" />
                  : <Trash2 className="w-4 h-4 stroke-[2.5]" />}
                {deleteConfirmModal.confirmButtonLabel || 'Xác Nhận Xóa'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Modal Banner Quảng Cáo (Banner) */}
    </>
  );
}
