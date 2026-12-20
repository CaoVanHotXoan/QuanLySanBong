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

export default function BookingAndPosModals({ ctx }: { ctx: DashboardCtx }) {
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
      {bookingModal.isOpen && (() => {
        const selectedCourtIds: number[] = Array.isArray(bookingModal.data.danh_sach_ma_san) && bookingModal.data.danh_sach_ma_san.length > 0
          ? bookingModal.data.danh_sach_ma_san.map(Number)
          : [Number(bookingModal.data.ma_san || courtList[0]?.id || 1)];
        const curStart = (bookingModal.data.gio_bat_dau || '17:00').substring(0, 5);
        const curEnd = (bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5);
        const loggedInBookingUserId = Number(currentAdminUser?.id || 0);
        const loggedInBookingUserMatch = currentAdminUser
          ? userList.find((user) =>
              (loggedInBookingUserId > 0 && Number(user.id) === loggedInBookingUserId) ||
              Boolean(user.email && currentAdminUser.email && user.email.toLowerCase() === currentAdminUser.email.toLowerCase())
            )
          : undefined;
        const loggedInBookingUser = currentAdminUser && loggedInBookingUserId > 0
          ? loggedInBookingUserMatch || {
              id: loggedInBookingUserId,
              ho_ten: currentAdminUser.ho_ten,
              email: currentAdminUser.email,
              so_dien_thoai: currentAdminUser.so_dien_thoai || ''
            }
          : loggedInBookingUserMatch;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-fade-in">
          <div
            className={`w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden animate-zoom-in ${
              isDarkMode
                ? 'bg-[#0b132b] border-emerald-900/60 text-white shadow-black/80'
                : 'bg-white border-slate-200 text-[#0f172a] shadow-2xl'
            }`}
          >
            {/* HEADER MODAL CỐ ĐỊNH */}
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-4 shrink-0 ${
                isDarkMode ? 'bg-[#070d1e]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/20 shrink-0">
                  <Receipt className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-black text-base sm:text-lg leading-tight truncate">
                      {bookingModal.mode === 'ADD'
                        ? '📋 Thêm Đơn Đặt Sân & Thanh Toán'
                        : `✏️ Cập Nhật Đơn Đặt Sân #${bookingModal.data.id || ''}`}
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                        bookingModal.mode === 'ADD'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500 dark:text-emerald-400'
                          : 'bg-sky-500/15 border-sky-500/30 text-sky-500 dark:text-sky-400'
                      }`}
                    >
                      {bookingModal.mode === 'ADD' ? 'Tạo mới' : 'Chỉnh sửa'}
                    </span>
                  </div>
                  <p className={`text-xs truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                    Cấu hình sân, thời gian, dịch vụ nước giải khát và kiểm soát hóa đơn
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setBookingModal({ isOpen: false, mode: 'ADD', data: {} })}
                className={`p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  isDarkMode
                    ? 'hover:bg-slate-800 text-slate-400 hover:text-white'
                    : 'hover:bg-slate-200 text-slate-500 hover:text-slate-900'
                }`}
                title="Đóng modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* FORM NỘI DUNG CHÍNH (GIAO DIỆN HÌNH NGANG 2 CỘT RỘNG RÃI) */}
            <form onSubmit={handleSaveDonDatThanhToan} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
                  {/* ================= CỘT TRÁI (7 PHẦN): THÔNG TIN SÂN & THỜI GIAN ================= */}
                  <div className="lg:col-span-7 space-y-4">
                    {/* KHỐI 1: SÂN BÓNG VÀ NGƯỜI ĐẶT (HỖ TRỢ ĐẶT NHIỀU SÂN CÙNG LÚC) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-emerald-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            1. Thông Tin Sân & Khách Hàng
                          </h4>
                        </div>
                        <div className="flex items-center gap-3">
                          <label
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="Ghi nhận khoản thanh toán vào số dư thu hộ của website"
                          >
                            <input
                              type="checkbox"
                              checked={bookingModal.data.thu_ho_web === true}
                              onChange={(e) =>
                                setBookingModal({
                                  ...bookingModal,
                                  data: { ...bookingModal.data, thu_ho_web: e.target.checked },
                                })
                              }
                              className="w-3.5 h-3.5 accent-emerald-600 cursor-pointer"
                            />
                            Thu hộ qua web
                          </label>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full border bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                            {selectedCourtIds.length > 1 ? `Đã chọn: ${selectedCourtIds.length} sân` : '1 sân'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block font-black uppercase">Chọn Sân *</label>
                            <span className="text-[10px] text-slate-400 font-medium">
                              (Có thể đặt nhiều sân)
                            </span>
                          </div>

                          {/* Dropdown để chọn thêm sân khác */}
                          <select
                            value=""
                            onChange={(e) => {
                              const ms = Number(e.target.value);
                              if (ms) {
                                handleAddOrToggleCourt(ms);
                              }
                            }}
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer mb-2.5 ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="">➕ Bấm để chọn thêm sân khác...</option>
                            {courtList
                              .filter((c) => !selectedCourtIds.includes(c.id))
                              .map((c) => (
                                <option key={c.id} value={c.id}>
                                  + {c.ten_san} ({Number(c.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút)
                                </option>
                              ))}
                          </select>

                          {/* Danh sách các sân đang được chọn */}
                          <div className="flex flex-wrap gap-1.5">
                            {selectedCourtIds.map((cId) => {
                              const s = courtList.find((c) => c.id === cId);
                              const singlePrice = calculateBookingPitchPrice(cId, curStart, curEnd);
                              return (
                                <span
                                  key={cId}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-xs"
                                >
                                  <span>{s?.ten_san || `Sân #${cId}`}</span>
                                  {singlePrice > 0 && (
                                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                                      ({singlePrice.toLocaleString('vi-VN')} đ)
                                    </span>
                                  )}
                                  {selectedCourtIds.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCourt(cId)}
                                      className="p-0.5 rounded-md hover:bg-rose-500 hover:text-white transition-colors cursor-pointer text-slate-400 ml-0.5"
                                      title={`Bỏ chọn ${s?.ten_san || 'sân này'}`}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1">Người Đặt (Tài Khoản) *</label>
                          <select
                            value={bookingModal.data.ma_nguoi_dung || 1}
                            disabled={bookingModal.data.use_current_account === true}
                            onChange={(e) =>
                              setBookingModal({
                                ...bookingModal,
                                data: { ...bookingModal.data, ma_nguoi_dung: Number(e.target.value) },
                              })
                            }
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            {loggedInBookingUser && !userList.some((user) => user.id === loggedInBookingUser.id) && (
                              <option value={loggedInBookingUser.id}>
                                {loggedInBookingUser.ho_ten} ({loggedInBookingUser.so_dien_thoai || loggedInBookingUser.email})
                              </option>
                            )}
                            {userList.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.ho_ten} ({u.so_dien_thoai || u.email})
                              </option>
                            ))}
                          </select>
                          <label className={`mt-2 flex items-center gap-2 text-[11px] font-bold ${
                            loggedInBookingUser ? 'cursor-pointer text-slate-600 dark:text-slate-300' : 'text-slate-400'
                          }`}>
                            <input
                              type="checkbox"
                              checked={bookingModal.data.use_current_account === true}
                              disabled={!loggedInBookingUser}
                              onChange={(event) => {
                                const useCurrentAccount = event.target.checked;
                                setBookingModal((current) => ({
                                  ...current,
                                  data: {
                                    ...current.data,
                                    use_current_account: useCurrentAccount,
                                    ...(useCurrentAccount && loggedInBookingUser
                                      ? { ma_nguoi_dung: loggedInBookingUser.id }
                                      : {}),
                                  },
                                }));
                              }}
                              className="h-4 w-4 accent-emerald-600"
                            />
                            <span>
                              {loggedInBookingUser
                                ? `Dùng tài khoản đang đăng nhập (${loggedInBookingUser.ho_ten})`
                                : 'Không tìm thấy tài khoản đang đăng nhập trong danh sách'}
                            </span>
                          </label>
                        </div>
                        {bookingModal.data.yeu_cau_dat_ho_id && (
                          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="block font-black uppercase mb-1">
                              Họ tên khách hàng
                              <input
                                required
                                value={bookingModal.data.ten_khach_hang || ''}
                                onChange={(event) => setBookingModal((current) => ({
                                  ...current,
                                  data: { ...current.data, ten_khach_hang: event.target.value }
                                }))}
                                className={`mt-1 w-full p-2.5 rounded-xl border font-bold text-xs outline-none ${
                                  isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                                }`}
                              />
                            </label>
                            <label className="block font-black uppercase mb-1">
                              Số điện thoại khách hàng
                              <input
                                required
                                value={bookingModal.data.so_dien_thoai || ''}
                                onChange={(event) => setBookingModal((current) => ({
                                  ...current,
                                  data: { ...current.data, so_dien_thoai: event.target.value }
                                }))}
                                className={`mt-1 w-full p-2.5 rounded-xl border font-bold text-xs outline-none ${
                                  isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                                }`}
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Thanh chọn nhanh tất cả sân bóng */}
                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Zap className="w-3 h-3 text-amber-500" />
                            <span>Bấm nhanh để chọn / bỏ sân:</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {courtList.map((c) => {
                            const isSelected = selectedCourtIds.includes(c.id);
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => handleAddOrToggleCourt(c.id)}
                                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 border ${
                                  isSelected
                                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black border-emerald-400 shadow-sm'
                                    : isDarkMode
                                    ? 'bg-[#0b132b] border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-white'
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-emerald-500 hover:text-emerald-700 shadow-xs'
                                }`}
                              >
                                {isSelected ? (
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5 opacity-60" />
                                )}
                                <span>{c.ten_san}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* KHỐI 2: THỜI GIAN ĐÁ & KHUNG GIỜ 24H (HỖ TRỢ CÙNG GIỜ HOẶC GIỜ RIÊNG TỪNG SÂN) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <CalendarClock className="w-4 h-4 text-emerald-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            2. Lịch & Khung Giờ Hoạt Động
                          </h4>
                        </div>

                        {selectedCourtIds.length > 1 ? (
                          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'CHUNG' })}
                              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                                (bookingModal.data.che_do_gio || 'CHUNG') === 'CHUNG'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Zap className="w-3 h-3" />
                              <span>Cùng khung giờ ({selectedCourtIds.length} sân)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'RIENG' })}
                              className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                                bookingModal.data.che_do_gio === 'RIENG'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-sm'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <Clock className="w-3 h-3" />
                              <span>Giờ riêng từng sân</span>
                            </button>
                          </div>
                        ) : (
                          bookingModal.data.gio_bat_dau && bookingModal.data.gio_ket_thuc && (
                            <span className="font-mono text-[11px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                              {(bookingModal.data.gio_bat_dau || '').substring(0, 5)} - {(bookingModal.data.gio_ket_thuc || '').substring(0, 5)}
                            </span>
                          )
                        )}
                      </div>

                      {/* NẾU CHỌN NHIỀU SÂN VÀ ĐANG BẬT CHẾ ĐỘ GIỜ RIÊNG TỪNG SÂN */}
                      {selectedCourtIds.length > 1 && bookingModal.data.che_do_gio === 'RIENG' ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Tuỳ chỉnh ngày đá và giờ thi đấu độc lập cho từng sân:</span>
                            <button
                              type="button"
                              onClick={handleCopyFirstCourtTimeToAll}
                              className="text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                              title="Áp dụng ngày & giờ của sân đầu tiên cho tất cả sân còn lại"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Đồng bộ theo sân đầu tiên</span>
                            </button>
                          </div>

                          <div className="space-y-3">
                            {selectedCourtIds.map((cId, idx) => {
                              const court = courtList.find((c) => c.id === cId);
                              const courtDetail = (bookingModal.data.chi_tiet_san || []).find((d: any) => Number(d.ma_san) === Number(cId)) || {
                                ma_san: cId,
                                ngay_da: bookingModal.data.ngay_da,
                                gio_bat_dau: bookingModal.data.gio_bat_dau || '17:00',
                                gio_ket_thuc: bookingModal.data.gio_ket_thuc || '18:30',
                                tien_san: calculateBookingPitchPrice(cId, bookingModal.data.gio_bat_dau || '17:00', bookingModal.data.gio_ket_thuc || '18:30')
                              };
                              const itemStart = (courtDetail.gio_bat_dau || '17:00').substring(0, 5);
                              const itemEnd = (courtDetail.gio_ket_thuc || '18:30').substring(0, 5);
                              const itemDate = courtDetail.ngay_da
                                ? String(courtDetail.ngay_da).substring(0, 10)
                                : (bookingModal.data.ngay_da ? String(bookingModal.data.ngay_da).substring(0, 10) : new Date().toISOString().substring(0, 10));
                              const itemPrice = calculateBookingPitchPrice(cId, itemStart, itemEnd);

                              const startM = timeToMinutes(itemStart);
                              const endM = timeToMinutes(itemEnd);
                              const diffM = Math.max(0, endM - startM);

                              return (
                                <div
                                  key={`court_slot_${cId}`}
                                  className={`p-3 rounded-2xl border transition-all ${
                                    isDarkMode
                                      ? 'bg-[#0b132b]/80 border-emerald-950/80 hover:border-emerald-700/60'
                                      : 'bg-white border-slate-200 hover:border-emerald-400 shadow-xs'
                                  }`}
                                >
                                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-2">
                                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
                                        {idx + 1}
                                      </span>
                                      <span className="font-black text-xs text-slate-900 dark:text-white">
                                        {court?.ten_san || `Sân #${cId}`}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        ({Number(court?.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút)
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                        {diffM} phút
                                      </span>
                                      <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                        {itemPrice.toLocaleString('vi-VN')} đ
                                      </span>
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                    {/* NGÀY CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400">
                                        Ngày *
                                      </label>
                                      <div
                                        className={`relative flex items-center justify-between p-2 rounded-xl border font-bold cursor-pointer transition-colors ${
                                          isDarkMode
                                            ? 'bg-[#070d1e] border-emerald-900/40 text-white hover:border-emerald-500'
                                            : 'bg-slate-50 border-slate-300 text-[#0f172a] hover:border-emerald-600'
                                        }`}
                                      >
                                        <span className="font-bold tracking-wide text-xs">
                                          {formatVNDate(itemDate)}
                                        </span>
                                        <Calendar className="w-3.5 h-3.5 text-emerald-500 pointer-events-none" />
                                        <input
                                          type="date"
                                          required
                                          min={new Date().toLocaleDateString('en-CA')}
                                          value={itemDate}
                                          onClick={(e) => {
                                            try {
                                              (e.target as any).showPicker?.();
                                            } catch (_) {}
                                          }}
                                          onChange={(e) => {
                                            const todayStr = new Date().toLocaleDateString('en-CA');
                                            const nextDate = e.target.value && e.target.value < todayStr ? todayStr : e.target.value;
                                            handleUpdateCourtTime(cId, 'ngay_da', nextDate);
                                          }}
                                          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                        />
                                      </div>
                                    </div>

                                    {/* GIỜ BẮT ĐẦU CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-emerald-400" />
                                        <span>Bắt đầu *</span>
                                      </label>
                                      <select
                                        required
                                        value={itemStart}
                                        onChange={(e) => handleUpdateCourtTime(cId, 'gio_bat_dau', e.target.value)}
                                        className={`w-full p-2 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                          isDarkMode
                                            ? 'bg-[#070d1e] border-emerald-900/40 text-white'
                                            : 'bg-slate-50 border-slate-300 text-[#0f172a]'
                                        }`}
                                      >
                                        {!TIME_OPTIONS_24H.includes(itemStart) && (
                                          <option value={itemStart}>{itemStart} (Tùy chỉnh)</option>
                                        )}
                                        {TIME_OPTIONS_24H.map((t) => {
                                          const status = getBookingModalSlotStatus(t, false, cId, itemDate);
                                          if (status.isHidden) return null;
                                          return (
                                            <option
                                              key={`item_start_${cId}_${t}`}
                                              value={t}
                                              disabled={status.disabled}
                                              className={status.isOccupied ? 'text-amber-600 font-bold' : ''}
                                            >
                                              {status.label}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    </div>

                                    {/* THỜI GIAN SỬ DỤNG CHO SÂN NÀY */}
                                    <div>
                                      <label className="block font-black uppercase text-[10px] mb-1 text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-emerald-400" />
                                        <span>Thời gian sử dụng *</span>
                                      </label>
                                      {(() => {
                                        const toMin = (t: string) => {
                                          const [hh, mm] = (t || '00:00').substring(0, 5).split(':').map(Number);
                                          return (hh || 0) * 60 + (mm || 0);
                                        };
                                        const toStr = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
                                        const sMin = toMin(itemStart);
                                        const eMin = toMin(itemEnd);
                                        const curDur = eMin > sMin ? eMin - sMin : 90;
                                        const baseDurations = [
                                          { mins: 60, label: '1h' },
                                          { mins: 90, label: '1h30' },
                                          { mins: 120, label: '2h' },
                                        ];
                                        const options = baseDurations.some((d) => d.mins === curDur)
                                          ? baseDurations
                                          : [{ mins: curDur, label: `${Math.floor(curDur / 60)}h${curDur % 60 ? `${curDur % 60}` : ''}` }, ...baseDurations];
                                        return (
                                          <select
                                            required
                                            value={itemEnd}
                                            onChange={(e) => handleUpdateCourtTime(cId, 'gio_ket_thuc', e.target.value)}
                                            className={`w-full p-2 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                              isDarkMode
                                                ? 'bg-[#070d1e] border-emerald-900/40 text-white'
                                                : 'bg-slate-50 border-slate-300 text-[#0f172a]'
                                            }`}
                                          >
                                            {options.map((opt) => {
                                              const endMin = sMin + opt.mins;
                                              const endStr = toStr(Math.min(24 * 60, endMin));
                                              const status = endMin > 24 * 60
                                                ? { disabled: true, isOccupied: false, isLockedByOwner: false, label: `${endStr} (Quá 24:00)` }
                                                : getBookingModalSlotStatus(endStr, true, cId, itemDate);
                                              const suffix = status.disabled
                                                ? (status.isLockedByOwner ? ' • 🔒 Khóa' : status.isOccupied ? ' • Đã đặt' : ' • Quá giờ')
                                                : ` → ${endStr}`;
                                              return (
                                                <option
                                                  key={`item_dur_${cId}_${opt.mins}`}
                                                  value={endStr}
                                                  disabled={status.disabled}
                                                  className={status.isOccupied ? 'text-amber-600 font-bold' : ''}
                                                >
                                                  {opt.label}{suffix}
                                                </option>
                                              );
                                            })}
                                          </select>
                                        );
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        /* GIAO DIỆN CHUNG 1 KHUNG GIỜ (MẶC ĐỊNH HOẶC KHI CHỌN 1 SÂN) */
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* NGÀY */}
                            <div>
                              <label className="block font-black uppercase mb-1">Ngày *</label>
                              <div
                                className={`relative flex items-center justify-between p-2.5 rounded-xl border font-bold cursor-pointer transition-colors ${
                                  isDarkMode
                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white hover:border-emerald-500'
                                    : 'bg-white border-slate-300 text-[#0f172a] hover:border-emerald-600'
                                }`}
                              >
                                <span className="font-bold tracking-wide">
                                  {formatVNDate(
                                    bookingModal.data.ngay_da
                                      ? String(bookingModal.data.ngay_da).split('T')[0]
                                      : new Date().toLocaleDateString('en-CA')
                                  )}
                                </span>
                                <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 pointer-events-none" />
                                <input
                                  type="date"
                                  required
                                  min={new Date().toLocaleDateString('en-CA')}
                                  value={
                                    bookingModal.data.ngay_da
                                      ? String(bookingModal.data.ngay_da).split('T')[0]
                                      : new Date().toLocaleDateString('en-CA')
                                  }
                                  onClick={(e) => {
                                    try {
                                      (e.target as any).showPicker?.();
                                    } catch (_) {}
                                  }}
                                  onChange={(e) => {
                                    const todayStr = new Date().toLocaleDateString('en-CA');
                                    const nextDate = e.target.value && e.target.value < todayStr ? todayStr : e.target.value;
                                    recalculateBookingWithCourts(selectedCourtIds, { ngay_da: nextDate });
                                  }}
                                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                />
                              </div>
                            </div>

                            {/* GIỜ BẮT ĐẦU */}
                            <div>
                              <label className="block font-black uppercase mb-1 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Giờ Bắt Đầu (24h) *</span>
                              </label>
                              <select
                                id="modal_gio_bat_dau"
                                required
                                value={(bookingModal.data.gio_bat_dau || '17:00').substring(0, 5)}
                                onChange={(e) => {
                                  const newStart = e.target.value;
                                  recalculateBookingWithCourts(selectedCourtIds, {
                                    gio_bat_dau: newStart,
                                  });
                                }}
                                className={`w-full p-2.5 rounded-xl border font-bold font-mono text-xs cursor-pointer ${
                                  isDarkMode
                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                    : 'bg-white border-slate-300 text-[#0f172a]'
                                }`}
                              >
                                {!TIME_OPTIONS_24H.includes((bookingModal.data.gio_bat_dau || '').substring(0, 5)) &&
                                  bookingModal.data.gio_bat_dau &&
                                  (() => {
                                    const customTime = (bookingModal.data.gio_bat_dau || '').substring(0, 5);
                                    const status = getBookingModalSlotStatus(customTime, false);
                                    return (
                                      <option
                                        value={customTime}
                                        disabled={status.disabled}
                                        className={
                                          status.isOccupied
                                            ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                            : ''
                                        }
                                        style={
                                          status.isOccupied
                                            ? {
                                                color: '#d97706',
                                                backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                                fontWeight: 'bold',
                                              }
                                            : undefined
                                        }
                                      >
                                        {status.disabled ? status.label : `${customTime} (Tùy chỉnh)`}
                                      </option>
                                    );
                                  })()}
                                {TIME_OPTIONS_24H.map((t) => {
                                  const status = getBookingModalSlotStatus(t, false);
                                  if (status.isHidden) return null;
                                  return (
                                    <option
                                      key={`start_${t}`}
                                      value={t}
                                      disabled={status.disabled}
                                      className={
                                        status.isOccupied
                                          ? 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400 font-bold'
                                          : ''
                                      }
                                      style={
                                        status.isOccupied
                                          ? {
                                              color: '#d97706',
                                              backgroundColor: isDarkMode ? '#291805' : '#fffbeb',
                                              fontWeight: 'bold',
                                            }
                                          : undefined
                                      }
                                    >
                                      {status.label}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>

                            {/* THỜI GIAN SỬ DỤNG (TINH GỌN) */}
                            <div className="sm:col-span-2">
                              <label className="block font-black uppercase mb-1.5 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Thời Gian Sử Dụng *</span>
                              </label>
                              {(() => {
                                const toMin = (t: string) => {
                                  const [hh, mm] = (t || '00:00').substring(0, 5).split(':').map(Number);
                                  return (hh || 0) * 60 + (mm || 0);
                                };
                                const toStr = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
                                const startStr = (bookingModal.data.gio_bat_dau || '17:00').substring(0, 5);
                                const endStrCurrent = (bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5);
                                const sMin = toMin(startStr);
                                const eMin = toMin(endStrCurrent);
                                const curDur = eMin > sMin ? eMin - sMin : 90;
                                const baseDurations = [
                                  { mins: 60, label: '1 giờ' },
                                  { mins: 90, label: '1h30' },
                                  { mins: 120, label: '2 giờ' },
                                ];
                                const options = baseDurations.some((d) => d.mins === curDur)
                                  ? baseDurations
                                  : [{ mins: curDur, label: `${Math.floor(curDur / 60)}h${curDur % 60 ? `${curDur % 60}` : ''}` }, ...baseDurations];

                                return (
                                  <div
                                    id="modal_thoi_gian_su_dung"
                                    className={`grid gap-2 ${options.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}
                                  >
                                    {options.map((opt) => {
                                      const endMin = sMin + opt.mins;
                                      const endStr = toStr(Math.min(24 * 60, endMin));
                                      const status = endMin > 24 * 60
                                        ? { disabled: true, isOccupied: false, isLockedByOwner: false, label: `${endStr} (Quá 24:00)` }
                                        : getBookingModalSlotStatus(endStr, true);
                                      const isSelected = endStrCurrent === endStr;
                                      const subLabel = status.disabled
                                        ? (status.isLockedByOwner ? '🔒 Đã khóa' : status.isOccupied ? '🟠 Đã đặt' : 'Quá giờ cơ sở')
                                        : `→ ${endStr}`;
                                      return (
                                        <button
                                          key={`dur_${opt.mins}`}
                                          type="button"
                                          disabled={status.disabled}
                                          onClick={() => {
                                            if (!status.disabled) {
                                              recalculateBookingWithCourts(selectedCourtIds, { gio_ket_thuc: endStr });
                                            }
                                          }}
                                          className={`px-3 py-2 rounded-xl border text-left transition-all ${
                                            status.disabled
                                              ? (isDarkMode
                                                  ? 'bg-[#070d1e]/50 border-slate-800/70 text-slate-500 cursor-not-allowed opacity-55'
                                                  : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-65')
                                              : isSelected
                                                ? (isDarkMode
                                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-sm cursor-pointer'
                                                    : 'bg-emerald-50 border-emerald-600 text-emerald-800 shadow-sm cursor-pointer')
                                                : (isDarkMode
                                                    ? 'bg-[#0b132b] border-emerald-800/40 text-white hover:border-emerald-500 cursor-pointer'
                                                    : 'bg-white border-slate-300 text-[#0f172a] hover:border-emerald-600 cursor-pointer')
                                          }`}
                                        >
                                          <div className="flex items-center justify-between gap-1">
                                            <span className="font-black text-xs">{opt.label}</span>
                                            <span className="font-mono text-[10px] font-bold opacity-80">{opt.mins}p</span>
                                          </div>
                                          <div className={`text-[10px] font-bold mt-0.5 truncate ${
                                            status.disabled
                                              ? (status.isLockedByOwner ? 'text-rose-500' : status.isOccupied ? 'text-amber-500' : '')
                                              : isSelected
                                                ? 'text-emerald-600 dark:text-emerald-300'
                                                : 'text-slate-500 dark:text-slate-400'
                                          }`}>
                                            {subLabel}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          {selectedCourtIds.length > 1 && (
                            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between flex-wrap gap-2">
                              <span>
                                ⚡ Khung giờ trên đang áp dụng đồng loạt cho cả <b>{selectedCourtIds.length} sân thi đấu</b>.
                              </span>
                              <button
                                type="button"
                                onClick={() => recalculateBookingWithCourts(selectedCourtIds, { che_do_gio: 'RIENG' })}
                                className="font-bold underline hover:text-emerald-500 cursor-pointer"
                              >
                                Đổi sang chọn giờ riêng từng sân →
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {/* CHÚ THÍCH TRẠNG THÁI KHUNG GIỜ (TINH GỌN) */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0b132b] border border-slate-200 dark:border-emerald-950/60 text-[11px] font-bold">
                        <span className="text-emerald-700 dark:text-emerald-400">🟢 Trống</span>
                        <span className="text-amber-600 dark:text-amber-400">🟠 Đã đặt / giữ chỗ</span>
                        <span className="text-rose-600 dark:text-rose-400">🔒 Đã khóa</span>
                        <span className="text-slate-500 dark:text-slate-400 font-medium">⚪ Quá giờ / Ngoài giờ cơ sở</span>
                      </div>
                    </div>

                    {/* KHỐI 3: GHI CHÚ ĐƠN */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3.5 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div>
                        <label className="block font-black uppercase mb-1">Ghi Chú Đơn</label>
                        <input
                          type="text"
                          placeholder="Ghi chú thêm cho đơn..."
                          value={bookingModal.data.ghi_chu || ''}
                          onChange={(e) =>
                            setBookingModal({
                              ...bookingModal,
                              data: { ...bookingModal.data, ghi_chu: e.target.value },
                            })
                          }
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs ${
                            isDarkMode
                              ? 'bg-[#0b132b] border-emerald-800/40 text-white placeholder-slate-500'
                              : 'bg-white border-slate-300 text-[#0f172a] placeholder-slate-400'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* ================= CỘT PHẢI (5 PHẦN): DỊCH VỤ & HÓA ĐƠN THANH TOÁN ================= */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* KHỐI 4: DỊCH VỤ & NƯỚC UỐNG */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <label className="font-black uppercase flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs">
                          <ShoppingCart className="w-4 h-4 text-emerald-500" />
                          <span>3. Dịch Vụ / Nước Uống</span>
                        </label>
                        <span className="text-[11px] font-black font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          +{' '}
                          {(
                            (bookingModal.data.dich_vu_list || []).reduce(
                              (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
                              0
                            )
                          ).toLocaleString('vi-VN')}{' '}
                          đ
                        </span>
                      </div>

                      {/* Dropdown chọn thêm dịch vụ */}
                      <div>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            const sId = Number(e.target.value);
                            if (!sId) return;
                            const s = serviceList.find((item) => item.id === sId);
                            if (!s) return;
                            const currentList = [...(bookingModal.data.dich_vu_list || [])];
                            const existIdx = currentList.findIndex((item: any) => Number(item.ma_dich_vu) === sId);
                            if (existIdx >= 0) {
                              currentList[existIdx].so_luong += 1;
                            } else {
                              currentList.push({
                                ma_dich_vu: s.id,
                                ten_dich_vu: s.ten_dich_vu,
                                so_luong: 1,
                                don_gia: s.don_gia,
                                don_vi_tinh: s.don_vi_tinh,
                              });
                            }
                            const updated = updateBookingModalTotals(bookingModal.data, undefined, currentList, undefined);
                            setBookingModal({
                              ...bookingModal,
                              data: updated,
                            });
                            e.target.value = '';
                          }}
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                            isDarkMode
                              ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                              : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value="">+ Thêm dịch vụ / nước uống...</option>
                          {serviceList.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.ten_dich_vu} — {Number(s.don_gia).toLocaleString('vi-VN')} đ (Còn: {s.ton_kho}{' '}
                              {s.don_vi_tinh})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Danh sách dịch vụ đã chọn trong đơn */}
                      {Array.isArray(bookingModal.data.dich_vu_list) && bookingModal.data.dich_vu_list.length > 0 ? (
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {bookingModal.data.dich_vu_list.map((it: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-[#0b132b] border border-slate-200 dark:border-emerald-800/30 text-xs shadow-sm"
                            >
                              <div className="flex-1 min-w-0 mr-2">
                                <div className="font-bold truncate text-[#0f172a] dark:text-slate-100">
                                  🥤 {it.ten_dich_vu}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  {Number(it.don_gia).toLocaleString('vi-VN')} đ / {it.don_vi_tinh || 'Chai'}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <div className="flex items-center border border-slate-300 dark:border-emerald-800/50 rounded-lg overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = [...(bookingModal.data.dich_vu_list || [])];
                                      if (list[idx].so_luong > 1) {
                                        list[idx].so_luong -= 1;
                                      } else {
                                        list.splice(idx, 1);
                                      }
                                      const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                      setBookingModal({
                                        ...bookingModal,
                                        data: updated,
                                      });
                                    }}
                                    className="px-2 py-0.5 hover:bg-slate-200 dark:hover:bg-emerald-950 font-bold transition-colors cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className="px-2 font-mono font-black">{it.so_luong}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const list = [...(bookingModal.data.dich_vu_list || [])];
                                      list[idx].so_luong += 1;
                                      const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                      setBookingModal({
                                        ...bookingModal,
                                        data: updated,
                                      });
                                    }}
                                    className="px-2 py-0.5 hover:bg-slate-200 dark:hover:bg-emerald-950 font-bold transition-colors cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                                <div className="font-black text-emerald-600 dark:text-emerald-400 w-16 text-right font-mono text-[11px]">
                                  {(Number(it.so_luong) * Number(it.don_gia)).toLocaleString('vi-VN')} đ
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const list = bookingModal.data.dich_vu_list.filter((_: any, i: number) => i !== idx);
                                    const updated = updateBookingModalTotals(bookingModal.data, undefined, list, undefined);
                                    setBookingModal({
                                      ...bookingModal,
                                      data: updated,
                                    });
                                  }}
                                  className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer transition-colors"
                                  title="Xóa dịch vụ"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic py-1 text-center">
                          Chưa thêm dịch vụ nào vào đơn đặt sân này.
                        </p>
                      )}
                    </div>

                    {/* KHỐI 5: PHƯƠNG THỨC & TRẠNG THÁI THANH TOÁN */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <CreditCard className="w-4 h-4 text-emerald-500" />
                        <h4 className="font-black text-xs uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                          4. Thiết Lập Thanh Toán
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1">Phương Thức</label>
                          <select
                            value={bookingModal.data.phuong_thuc || 'CHUYEN_KHOAN'}
                            onChange={(e) =>
                              setBookingModal({
                                ...bookingModal,
                                data: { ...bookingModal.data, phuong_thuc: e.target.value },
                              })
                            }
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="CHUYEN_KHOAN">💳 Chuyển Khoản</option>
                            <option value="TIEN_MAT">💵 Tiền Mặt</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-black uppercase mb-1">Trạng Thái Đơn</label>
                          <select
                            value={bookingModal.data.trang_thai || 'CHO_THANH_TOAN'}
                            onChange={(e) => {
                              const nextStatus = e.target.value;
                              const curTotal = Number(
                                bookingModal.data.tong_tien || bookingModal.data.tien_san || 0
                              );
                              let nextLoaiTT = '';
                              let nextSoTien = 0;
                              let nextTrangThaiGd = 'DANG_CHO';
                              if (nextStatus === 'DA_THANH_TOAN') {
                                nextLoaiTT = 'TRA_HET';
                                nextSoTien = curTotal;
                                nextTrangThaiGd = 'THANH_CONG';
                              } else if (nextStatus === 'DA_COC') {
                                nextLoaiTT = 'DAT_COC';
                                nextSoTien = Math.round(curTotal * 0.3);
                                nextTrangThaiGd = 'THANH_CONG';
                              } else {
                                nextLoaiTT = '';
                                nextSoTien = 0;
                                nextTrangThaiGd = 'DANG_CHO';
                              }
                              setBookingModal({
                                ...bookingModal,
                                data: {
                                  ...bookingModal.data,
                                  trang_thai: nextStatus,
                                  loai_thanh_toan: nextLoaiTT,
                                  so_tien: nextSoTien,
                                  trang_thai_gd: nextTrangThaiGd,
                                },
                              });
                            }}
                            className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                                : 'bg-white border-slate-300 text-[#0f172a]'
                            }`}
                          >
                            <option value="CHO_THANH_TOAN">Chưa Thanh Toán</option>
                            <option value="DA_COC">Đã Cọc (30%)</option>
                            <option value="DA_THANH_TOAN">Đã Thanh Toán (100%)</option>
                          </select>
                        </div>
                      </div>

                      {/* Hint trạng thái thanh toán */}
                      {bookingModal.data.trang_thai === 'DA_COC' && (
                        <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-600 dark:text-sky-400 font-medium text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-500" />
                          <span>
                            Số tiền cọc cần thu:{' '}
                            <strong className="font-mono text-xs">
                              {(
                                Number(
                                  bookingModal.data.so_tien ||
                                    Math.round(
                                      Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0) * 0.3
                                    )
                                )
                              ).toLocaleString('vi-VN')}{' '}
                              đ
                            </strong>{' '}
                            (30% tổng hóa đơn)
                          </span>
                        </div>
                      )}
                      {bookingModal.data.trang_thai === 'DA_THANH_TOAN' && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-medium text-[11px] flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                          <span>
                            Đã thu toàn bộ:{' '}
                            <strong className="font-mono text-xs">
                              {Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0).toLocaleString(
                                'vi-VN'
                              )}{' '}
                              đ
                            </strong>{' '}
                            (100% hoàn tất)
                          </span>
                        </div>
                      )}
                      {(bookingModal.data.trang_thai === 'CHO_THANH_TOAN' || !bookingModal.data.trang_thai) && (
                        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-medium text-[11px] flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                          <span>Đơn chờ thanh toán (Số tiền đã thu hiện tại: 0 đ)</span>
                        </div>
                      )}
                    </div>

                    {/* KHỐI 5: MÃ GIẢM GIÁ / VOUCHER */}
                    <div
                      className={`p-4 rounded-2xl border space-y-3 ${
                        isDarkMode ? 'bg-[#070d1e]/60 border-emerald-950/80' : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-amber-500" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            5. Áp Dụng Mã Ưu Đãi / Voucher
                          </h4>
                        </div>
                        {bookingModal.data.ma_voucher && (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = updateBookingModalTotals(bookingModal.data, undefined, undefined, '');
                              setBookingModal({ ...bookingModal, data: updated });
                            }}
                            className="text-[11px] font-bold text-rose-500 hover:text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" /> Gỡ mã
                          </button>
                        )}
                      </div>

                      <div className="space-y-2">
                        <label className="block font-black uppercase text-[11px] text-slate-500 dark:text-slate-400">
                          Chọn Voucher Khả Dụng
                        </label>
                        <select
                          value={bookingModal.data.ma_voucher || ''}
                          onChange={(e) => {
                            const vCode = e.target.value;
                            const updated = updateBookingModalTotals(bookingModal.data, undefined, undefined, vCode);
                            setBookingModal({ ...bookingModal, data: updated });
                          }}
                          className={`w-full p-2.5 rounded-xl border font-bold text-xs cursor-pointer ${
                            isDarkMode
                              ? 'bg-[#0b132b] border-emerald-800/40 text-white'
                              : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value="">-- Không áp dụng voucher --</option>
                          {voucherList
                            .filter((v) => (v.trang_thai as any) == 1 || (v.trang_thai as any) === true)
                            .map((v) => {
                              const discountLabel =
                                v.loai_giam === 'PHAN_TRAM'
                                  ? `Giảm ${v.gia_tri_giam}%${v.giam_toi_da ? ` (tối đa ${Number(v.giam_toi_da).toLocaleString('vi-VN')}đ)` : ''}`
                                  : `Giảm ${Number(v.gia_tri_giam).toLocaleString('vi-VN')}đ`;
                              return (
                                <option key={v.id} value={v.ma_code}>
                                  🎟️ {v.ma_code} - {v.tieu_de} ({discountLabel})
                                </option>
                              );
                            })}
                        </select>
                      </div>

                      {/* Card hiển thị chi tiết mã đang áp dụng */}
                      {bookingModal.data.ma_voucher && (
                        <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-transparent border border-emerald-500/30 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            <div>
                              <span className="font-mono font-black text-xs text-emerald-600 dark:text-emerald-400">
                                {bookingModal.data.ma_voucher}
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Đã áp dụng giảm trực tiếp vào hóa đơn
                              </p>
                            </div>
                          </div>
                          <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs">
                            -{Number(bookingModal.data.tien_giam_gia || 0).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}
                    </div>

                    {/* KHỐI 6: TỔNG KẾT HÓA ĐƠN (INVOICE SUMMARY CARD) */}
                    <div
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isDarkMode
                          ? 'bg-gradient-to-br from-emerald-950/40 to-slate-900 border-emerald-800/40'
                          : 'bg-gradient-to-br from-emerald-50/70 to-slate-50 border-emerald-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Tiền thuê sân:</span>
                        <span className="font-mono font-bold">
                          {Number(bookingModal.data.tien_san || 0).toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Dịch vụ đi kèm:</span>
                        <span className="font-mono font-bold">
                          {(
                            (bookingModal.data.dich_vu_list || []).reduce(
                              (sum: number, it: any) => sum + Number(it.so_luong || 0) * Number(it.don_gia || 0),
                              0
                            )
                          ).toLocaleString('vi-VN')}{' '}
                          đ
                        </span>
                      </div>
                      {Number(bookingModal.data.tien_giam_gia || 0) > 0 && (
                        <div className="flex items-center justify-between text-xs text-rose-500 font-bold">
                          <span>Giảm giá Voucher ({bookingModal.data.ma_voucher}):</span>
                          <span className="font-mono">
                            -{Number(bookingModal.data.tien_giam_gia).toLocaleString('vi-VN')} đ
                          </span>
                        </div>
                      )}
                      <div className="border-t border-dashed border-slate-300 dark:border-emerald-800/50 pt-2 flex items-center justify-between">
                        <span className="font-black text-xs uppercase tracking-wider text-slate-800 dark:text-white">
                          Tổng Thanh Toán:
                        </span>
                        <span className="font-black text-lg sm:text-xl font-mono text-emerald-600 dark:text-emerald-400">
                          {Number(bookingModal.data.tong_tien || bookingModal.data.tien_san || 0).toLocaleString(
                            'vi-VN'
                          )}{' '}
                          đ
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER MODAL CỐ ĐỊNH */}
              <div
                className={`px-5 py-3.5 border-t flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 ${
                  isDarkMode ? 'bg-[#070d1e] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">
                    {selectedCourtIds.map((id) => courtList.find((c) => c.id === id)?.ten_san || `Sân #${id}`).join(', ')} •{' '}
                    {(bookingModal.data.gio_bat_dau || '17:00').substring(0, 5)} -{' '}
                    {(bookingModal.data.gio_ket_thuc || '18:30').substring(0, 5)} •{' '}
                    {formatVNDate(
                      bookingModal.data.ngay_da
                        ? String(bookingModal.data.ngay_da).split('T')[0]
                        : new Date().toISOString().split('T')[0]
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setBookingModal({ isOpen: false, mode: 'ADD', data: {} })}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    Hủy bỏ
                  </button>

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    <span>
                      {bookingModal.mode === 'ADD'
                        ? selectedCourtIds.length > 1
                          ? `Lưu ${selectedCourtIds.length} Đơn Đặt Sân`
                          : 'Lưu Đơn Đặt Sân'
                        : selectedCourtIds.length > 1
                          ? `Cập Nhật & Thêm (${selectedCourtIds.length} Sân)`
                          : 'Cập Nhật Đơn Đặt'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      );
    })()}


      {/* Modal Quản Lý Đổi Sân (Thêm / Sửa) */}
      {exchangeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl my-8 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2 text-emerald-500">
                <ArrowLeftRight className="w-5 h-5" />
                {exchangeModal.mode === 'ADD' ? 'Tạo Đơn Đổi Sân & Dời Giờ' : 'Cập Nhật Đơn Đổi Sân'}
              </h3>
              <button onClick={() => setExchangeModal({ isOpen: false, mode: 'ADD', data: {} })}>
                <X className="w-5 h-5 hover:text-rose-500 transition-colors" />
              </button>
            </div>
            <form onSubmit={handleSaveExchangeOrder} className="space-y-4 text-xs">
              {exchangeModal.mode === 'ADD' ? (
                <>
                  {/* Chọn Đơn Đặt Sân */}
                  <div>
                    <label className="block font-black uppercase mb-1">Chọn Đơn Đặt Sân Muốn Đổi *</label>
                    <select
                      value={exchangeModal.data.ma_don_dat || ''}
                      onChange={(e) => {
                        const donId = Number(e.target.value);
                        const selBooking = bookingList.find((b) => b.id === donId);
                        if (selBooking) {
                          const oldPrice = Number(selBooking.tien_san || selBooking.tong_tien || 0);
                          const newSanId = exchangeModal.data.ma_san_moi || selBooking.ma_san;
                          const newCourt = courtList.find((c) => c.id === Number(newSanId));
                          const newPrice = Number(newCourt?.don_gia_phut ? newCourt.don_gia_phut * 60 : oldPrice);
                          const diff = newPrice - oldPrice;

                          setExchangeModal({
                            ...exchangeModal,
                            data: {
                              ...exchangeModal.data,
                              ma_don_dat: donId,
                              ma_san_cu: selBooking.ma_san,
                              ngay_da_cu: selBooking.ngay_da ? String(selBooking.ngay_da).split('T')[0] : '',
                              gio_bat_dau_cu: selBooking.gio_bat_dau ? String(selBooking.gio_bat_dau).substring(0, 5) : '17:00',
                              gio_ket_thuc_cu: selBooking.gio_ket_thuc ? String(selBooking.gio_ket_thuc).substring(0, 5) : '18:30',
                              tien_san_cu: oldPrice,
                              ma_san_moi: newSanId,
                              ngay_da_moi: exchangeModal.data.ngay_da_moi || (selBooking.ngay_da ? String(selBooking.ngay_da).split('T')[0] : ''),
                              gio_bat_dau_moi: exchangeModal.data.gio_bat_dau_moi || (selBooking.gio_bat_dau ? String(selBooking.gio_bat_dau).substring(0, 5) : '17:00'),
                              gio_ket_thuc_moi: exchangeModal.data.gio_ket_thuc_moi || (selBooking.gio_ket_thuc ? String(selBooking.gio_ket_thuc).substring(0, 5) : '18:30'),
                              tien_san_moi: newPrice,
                              tien_chenh_lech: diff
                            }
                          });
                        }
                      }}
                      className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      required
                    >
                      <option value="">-- Chọn đơn đặt sân --</option>
                      {bookingList.map((b) => (
                        <option key={b.id} value={b.id}>
                          #{b.id} - {b.ten_khach_hang || 'Khách'} ({b.ten_san || `Sân ${b.ma_san}`} | {b.ngay_da ? String(b.ngay_da).split('T')[0] : ''} {b.gio_bat_dau})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Thông tin Sân Cũ (Readonly) */}
                  <div className={`p-3 rounded-xl border text-[11px] grid grid-cols-2 gap-2 ${isDarkMode ? 'bg-slate-900/50 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}>
                    <div>
                      <span className="text-slate-400">Sân cũ: </span>
                      <span className="font-bold">{courtList.find((c) => c.id === Number(exchangeModal.data.ma_san_cu))?.ten_san || exchangeModal.data.ma_san_cu || 'Chưa chọn'}</span>
                    </div>
                    <div>
                      <span className="text-slate-400">Tiền sân cũ: </span>
                      <span className="font-bold text-rose-500">{Number(exchangeModal.data.tien_san_cu || 0).toLocaleString('vi-VN')} đ</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400">Lịch cũ: </span>
                      <span className="font-bold">{exchangeModal.data.ngay_da_cu || '---'} ({exchangeModal.data.gio_bat_dau_cu || '--:--'} - {exchangeModal.data.gio_ket_thuc_cu || '--:--'})</span>
                    </div>
                  </div>

                  {/* Chọn Sân Mới & Thời Gian Mới */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1">Sân Mới Muốn Đổi *</label>
                      <select
                        value={exchangeModal.data.ma_san_moi || ''}
                        onChange={(e) => {
                          const newSanId = Number(e.target.value);
                          const court = courtList.find((c) => c.id === newSanId);
                          const newPrice = Number(court?.don_gia_phut ? court.don_gia_phut * 60 : exchangeModal.data.tien_san_moi || 0);
                          const diff = newPrice - Number(exchangeModal.data.tien_san_cu || 0);
                          setExchangeModal({
                            ...exchangeModal,
                            data: {
                              ...exchangeModal.data,
                              ma_san_moi: newSanId,
                              tien_san_moi: newPrice,
                              tien_chenh_lech: diff
                            }
                          });
                        }}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      >
                        <option value="">-- Chọn sân mới --</option>
                        {courtList.map((c) => (
                          <option key={c.id} value={c.id}>{c.ten_san} ({c.ten_loai || 'Sân bóng'} - {Number(c.don_gia_phut * 60).toLocaleString('vi-VN')} đ/h)</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Ngày Đá Mới *</label>
                      <input
                        type="date"
                        value={exchangeModal.data.ngay_da_moi || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ngay_da_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Giờ Bắt Đầu Mới *</label>
                      <input
                        type="time"
                        value={exchangeModal.data.gio_bat_dau_moi || '17:00'}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, gio_bat_dau_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1">Giờ Kết Thúc Mới *</label>
                      <input
                        type="time"
                        value={exchangeModal.data.gio_ket_thuc_moi || '18:30'}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, gio_ket_thuc_moi: e.target.value } })}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>
                  </div>

                  {/* Tiền sân mới & Chênh lệch */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1">Tiền Sân Mới (VNĐ)</label>
                      <input
                        type="number"
                        min="0"
                        value={exchangeModal.data.tien_san_moi !== undefined && exchangeModal.data.tien_san_moi !== null ? exchangeModal.data.tien_san_moi : ''}
                        onChange={(e) => {
                          const pVal = parseCleanNumberInput(e.target.value, true);
                          const p = pVal === '' ? 0 : pVal;
                          const diff = p - Number(exchangeModal.data.tien_san_cu || 0);
                          setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, tien_san_moi: pVal, tien_chenh_lech: diff } });
                        }}
                        className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        required
                      />
                    </div>
                    <div>
                      <label className="block font-black uppercase mb-1">Chênh Lệch (VNĐ)</label>
                      <div className={`p-2.5 rounded-xl border font-black text-sm flex items-center justify-between ${
                        Number(exchangeModal.data.tien_chenh_lech || 0) > 0
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                          : Number(exchangeModal.data.tien_chenh_lech || 0) < 0
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          : isDarkMode ? 'bg-[#070d1e] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}>
                        <span>{Number(exchangeModal.data.tien_chenh_lech || 0).toLocaleString('vi-VN')} đ</span>
                        <span className="text-[10px]">
                          {Number(exchangeModal.data.tien_chenh_lech || 0) > 0 ? '(Bù thêm)' : Number(exchangeModal.data.tien_chenh_lech || 0) < 0 ? '(Hoàn thừa)' : '(Cùng giá)'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                /* Chế độ Sửa (EDIT) */
                <div className={`p-3 rounded-xl border text-[11px] space-y-1 mb-2 ${isDarkMode ? 'bg-slate-900/50 border-slate-700/50' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="font-bold text-emerald-400">Đơn #{exchangeModal.data.ma_don_dat} • {exchangeModal.data.ten_khach_hang || 'Khách đặt'}</div>
                  <div className="text-slate-400">
                    Đổi từ <span className="font-semibold text-white">{exchangeModal.data.ten_san_cu}</span> sang <span className="font-semibold text-emerald-400">{exchangeModal.data.ten_san_moi}</span>
                  </div>
                  <div>Chênh lệch: <span className="font-bold">{Number(exchangeModal.data.tien_chenh_lech || 0).toLocaleString('vi-VN')} đ</span></div>
                </div>
              )}

              {/* Hình Thức Xử Lý */}
              <div>
                <label className="block font-black uppercase mb-1">Hình Thức Xử Lý Tiền Chênh Lệch</label>
                <select
                  value={exchangeModal.data.hinh_thuc_xu_ly || 'NHAN_TAI_QUAY'}
                  onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, hinh_thuc_xu_ly: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  <option value="NHAN_TAI_QUAY">💵 Nhận / Thanh toán tại quầy</option>
                  <option value="HOAN_TIEN_NGAN_HANG">🏦 Chuyển khoản ngân hàng (Hoàn tiền thừa)</option>
                  <option value="THANH_TOAN_BU">💳 Thanh toán bù trực tuyến trên Web</option>
                  <option value="KHONG_DOI_TIEN">⚖️ Không đổi tiền (Đồng giá hoặc giữ nguyên)</option>
                </select>
              </div>

              {/* Nếu là hoàn tiền qua ngân hàng thì hiển thị thông tin ngân hàng */}
              {exchangeModal.data.hinh_thuc_xu_ly === 'HOAN_TIEN_NGAN_HANG' && (
                <div className="space-y-3 p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5">
                  <div className="font-bold text-[11px] text-cyan-400">Thông tin Ngân hàng nhận hoàn thừa:</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold text-[10px] uppercase mb-1">Tên Ngân Hàng</label>
                      <input
                        type="text"
                        placeholder="MBBank, Vietcombank..."
                        value={exchangeModal.data.ngan_hang_nhan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ngan_hang_nhan: e.target.value } })}
                        className={`w-full p-2 rounded-lg border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[10px] uppercase mb-1">Số Tài Khoản</label>
                      <input
                        type="text"
                        placeholder="0123456789..."
                        value={exchangeModal.data.so_tai_khoan_nhan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, so_tai_khoan_nhan: e.target.value } })}
                        className={`w-full p-2 rounded-lg border font-bold font-mono ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                    <div className="col-span-full">
                      <label className="block font-bold text-[10px] uppercase mb-1">Tên Chủ Tài Khoản</label>
                      <input
                        type="text"
                        placeholder="NGUYEN VAN A..."
                        value={exchangeModal.data.ten_chu_tai_khoan || ''}
                        onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ten_chu_tai_khoan: e.target.value.toUpperCase() } })}
                        className={`w-full p-2 rounded-lg border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Lý Do Đổi Sân */}
              <div>
                <label className="block font-black uppercase mb-1">Lý Do Đổi Sân</label>
                <input
                  type="text"
                  value={exchangeModal.data.ly_do_doi || ''}
                  onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ly_do_doi: e.target.value } })}
                  placeholder="Khách bận việc xin dời giờ / Đổi sang sân lớn hơn..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {exchangeModal.mode === 'EDIT' && (
                <div>
                  <label className="block font-black uppercase mb-1">Ghi Chú Admin</label>
                  <input
                    type="text"
                    value={exchangeModal.data.ghi_chu || ''}
                    onChange={(e) => setExchangeModal({ ...exchangeModal, data: { ...exchangeModal.data, ghi_chu: e.target.value } })}
                    placeholder="Ghi chú thêm..."
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExchangeModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 hover:bg-slate-300 cursor-pointer transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer transition-colors shadow-md"
                >
                  {exchangeModal.mode === 'ADD' ? 'Tạo Đơn Đổi Sân' : 'Lưu Thay Đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal VietQR Hoàn Tiền Nhanh Cho Admin */}
      {adminRefundQRModal && (() => {
        const getBankBin = (name?: string): string => {
          if (!name) return 'MB';
          const n = name.toUpperCase();
          if (n.includes('MB')) return 'MB';
          if (n.includes('VIETCOMBANK') || n.includes('VCB')) return 'VCB';
          if (n.includes('TECHCOMBANK') || n.includes('TCB')) return 'TCB';
          if (n.includes('VIETINBANK') || n.includes('CTG') || n.includes('ICB')) return 'ICB';
          if (n.includes('BIDV')) return 'BIDV';
          if (n.includes('ACB')) return 'ACB';
          if (n.includes('AGRIBANK') || n.includes('VBA')) return 'VBA';
          if (n.includes('VPBANK') || n.includes('VPB')) return 'VPB';
          if (n.includes('TPBANK') || n.includes('TPB')) return 'TPB';
          if (n.includes('SACOMBANK') || n.includes('STB')) return 'STB';
          if (n.includes('HDBANK') || n.includes('HDB')) return 'HDB';
          if (n.includes('VIB')) return 'VIB';
          if (n.includes('SHB')) return 'SHB';
          if (n.includes('MSB')) return 'MSB';
          if (n.includes('SEABANK') || n.includes('SSB')) return 'SSB';
          if (n.includes('OCB')) return 'OCB';
          if (n.includes('EXIMBANK') || n.includes('EIB')) return 'EIB';
          if (n.includes('LPBANK') || n.includes('LPB')) return 'LPB';
          if (n.includes('NAM A') || n.includes('NAB')) return 'NAB';
          if (n.includes('BAC A') || n.includes('BAB')) return 'BAB';
          return 'MB';
        };

        const bankBin = getBankBin(adminRefundQRModal.ten_ngan_hang);
        const qrUrl = `https://img.vietqr.io/image/${bankBin}-${adminRefundQRModal.so_tai_khoan}-compact2.png?amount=${adminRefundQRModal.so_tien_hoan}&addInfo=HOAN%20TIEN%20DON%20${adminRefundQRModal.ma_don_dat}&accountName=${encodeURIComponent(adminRefundQRModal.ten_chu_tai_khoan || '')}`;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
            <div className={`border rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl p-6 text-center ${
              isDarkMode ? 'bg-[#0f172a] border-emerald-900/60 text-white' : 'bg-white border-slate-200 text-slate-900'
            }`}>
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-black text-sm flex items-center gap-1.5 text-cyan-400">
                  <QrCode className="w-4 h-4" /> VietQR Hoàn Tiền 1 Chạm
                </h4>
                <button
                  onClick={() => setAdminRefundQRModal(null)}
                  className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-400 mb-3">
                Mở ứng dụng ngân hàng quét mã để chuyển khoản chính xác tới khách hàng:
              </p>

              <div className="p-3 bg-white rounded-xl inline-block shadow-lg mx-auto">
                <img
                  src={qrUrl}
                  alt="VietQR Refund"
                  className="w-56 h-auto mx-auto rounded"
                />
              </div>

              <div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch(qrUrl);
                      const blob = await res.blob();
                      const u = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = u;
                      a.download = `VietQR_HoanTien_Don${adminRefundQRModal.ma_don_dat}.png`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(u);
                    } catch {
                      window.open(qrUrl, '_blank');
                    }
                  }}
                  className="mt-2.5 px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 cursor-pointer active:scale-95 transition-all"
                  title="Tải ảnh mã QR hoàn tiền về máy"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải ảnh mã QR</span>
                </button>
              </div>

              <div className="mt-3 text-xs space-y-1 text-left bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                <div><strong>Khách hàng:</strong> {adminRefundQRModal.ten_khach_hang || adminRefundQRModal.ten_chu_tai_khoan}</div>
                <div><strong>Số tiền:</strong> <span className="text-rose-400 font-bold">{Number(adminRefundQRModal.so_tien_hoan).toLocaleString('vi-VN')} đ</span></div>
                <div><strong>STK:</strong> <span className="font-mono text-cyan-400 font-bold">{adminRefundQRModal.so_tai_khoan}</span> ({adminRefundQRModal.ten_ngan_hang})</div>
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setAdminRefundQRModal(null)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Đóng
                </button>
                <button
                  onClick={() => handleConfirmRefundPaid(adminRefundQRModal)}
                  className="flex-1 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Đã chuyển xong
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Xác Nhận Đã Chuyển Tiền Hoàn Cho Khách (Thay thế window.confirm) */}

      {/* 10. Mini POS Bán Nước Modal */}
      {miniPosModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">🥤 Bán Thêm Nước / Dịch Vụ Cho Đơn #{miniPosModal.booking?.id}</h3>
              <button onClick={() => setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleConfirmAddService} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Chọn Dịch Vụ</label>
                <select
                  value={miniPosModal.maDichVuChon}
                  onChange={(e) => setMiniPosModal({ ...miniPosModal, maDichVuChon: Number(e.target.value) })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  {serviceList.map((s) => (
                    <option key={s.id} value={s.id}>{s.ten_dich_vu} - {Number(s.don_gia).toLocaleString('vi-VN')} đ (Còn {s.ton_kho})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Số Lượng Bán</label>
                <input
                  type="number"
                  min="1"
                  value={miniPosModal.soLuong !== undefined && miniPosModal.soLuong !== null ? miniPosModal.soLuong : ''}
                  onChange={(e) => setMiniPosModal({ ...miniPosModal, soLuong: parseCleanNumberInput(e.target.value) as any })}
                  placeholder="Ví dụ: 1"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMiniPosModal({ isOpen: false, booking: null, maDichVuChon: 1, soLuong: 1 })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Xác Nhận Bán</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 11. Modal Checkout Trả Sân */}
      {checkoutModal.isOpen && checkoutModal.booking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">🧾 Trả Sân & Xuất Hóa Đơn #{checkoutModal.booking.id}</h3>
              <button onClick={() => setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleConfirmCheckout} className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-100 dark:bg-[#070d1e] space-y-2">
                <div className="flex justify-between"><span>Khách hàng:</span><strong className="font-black">{checkoutModal.booking.ten_khach_hang}</strong></div>
                <div className="flex justify-between"><span>Sân bóng:</span><strong>{checkoutModal.booking.ten_san}</strong></div>
                <div className="flex justify-between"><span>Tiền sân:</span><strong>{Number(checkoutModal.booking.tien_san).toLocaleString('vi-VN')} đ</strong></div>
                <div className="flex justify-between"><span>Đã cọc:</span><strong className="text-emerald-600">-{Number(checkoutModal.booking.tien_coc_da_tra).toLocaleString('vi-VN')} đ</strong></div>
                <div className="flex justify-between pt-2 border-t text-sm font-black text-rose-600">
                  <span>CÒN LẠI CẦN THU:</span>
                  <span>{Math.max(0, (checkoutModal.booking.tong_tien || 0) - (checkoutModal.booking.tien_coc_da_tra || 0)).toLocaleString('vi-VN')} đ</span>
                </div>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Phương Thức Thanh Toán</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['TIEN_MAT', 'CHUYEN_KHOAN'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCheckoutModal({ ...checkoutModal, paymentMethod: m })}
                      className={`p-2.5 rounded-xl border font-black text-xs cursor-pointer ${checkoutModal.paymentMethod === m ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-100 text-slate-800'
                        }`}
                    >
                      {m === 'TIEN_MAT' ? '💵 Tiền Mặt' : '🏦 Chuyển Khoản'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCheckoutModal({ isOpen: false, booking: null, paymentMethod: 'TIEN_MAT', discount: 0 })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-rose-600 text-white cursor-pointer">Xác Nhận Thu Tiền & Trả Sân</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 12. Modal Xác Nhận Xóa Chung (Universal Delete Confirmation Modal) */}
    </>
  );
}
