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

export default function FixedScheduleModals({ ctx }: { ctx: DashboardCtx }) {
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
      {fixedScheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>Tạo Hợp Đồng Thuê Sân Cố Định (Lịch Tháng)</span>
              </h3>
              <button
                type="button"
                onClick={() => setFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFixedSchedule} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Chọn Sân Bóng */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Sân bóng <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={fixedScheduleModal.data.ma_san}
                    onChange={(e) => {
                      const courtId = Number(e.target.value);
                      const court = courtList.find((c) => c.id === courtId);
                      const price = court ? Number(court.don_gia_phut || 5000) * 90 : 350000;
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, ma_san: courtId, don_gia_moi_buoi: price },
                        checkResult: { checked: false, loading: false }
                      }));
                    }}
                    required
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  >
                    <option value="">-- Chọn Sân Bóng --</option>
                    {courtList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ten_san} {c.ten_loai ? `(${c.ten_loai})` : ''} - {((Number(c.don_gia_phut) || 5000) * 60).toLocaleString('vi-VN')} đ/h
                      </option>
                    ))}
                  </select>
                </div>

                {/* Khách Hàng (Đã đặt tại cơ sở / TK đang đăng nhập / Tạo mới) */}
                {(() => {
                  const rawCustomers = portalMode === 'CHU_SAN' ? (chuSanCustomers || []) : (userList || []);
                  const sortedCustomers = rawCustomers
                    .slice()
                    .sort((a: any, b: any) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi'));
                  const loggedId = Number(currentAdminUser?.id || 0);
                  const hasLoggedInList = loggedId > 0 && sortedCustomers.some((u: any) => Number(u.id) === loggedId);
                  const isNewCustomer = String(fixedScheduleModal.data.ma_nguoi_dung) === 'NEW';

                  return (
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block font-bold text-slate-700 dark:text-slate-300">
                          Khách Hàng <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          {currentAdminUser && (
                            <button
                              type="button"
                              onClick={() =>
                                setFixedScheduleModal((prev) => ({
                                  ...prev,
                                  data: {
                                    ...prev.data,
                                    ma_nguoi_dung: Number(currentAdminUser.id),
                                    ten_doi_bong: currentAdminUser.ho_ten || prev.data.ten_doi_bong,
                                    so_dien_thoai: currentAdminUser.so_dien_thoai || prev.data.so_dien_thoai
                                  }
                                }))
                              }
                              className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-blue-500/15 text-blue-500 hover:bg-blue-500/25 cursor-pointer"
                            >
                              Dùng TK đang đăng nhập
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setFixedScheduleModal((prev) => ({
                                ...prev,
                                data: {
                                  ...prev.data,
                                  ma_nguoi_dung: isNewCustomer ? '' : 'NEW',
                                  ten_doi_bong: isNewCustomer ? '' : '',
                                  so_dien_thoai: isNewCustomer ? '' : ''
                                }
                              }))
                            }
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-lg cursor-pointer ${
                              isNewCustomer
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                            }`}
                          >
                            {isNewCustomer ? '← Chọn có sẵn' : '+ Tạo khách mới'}
                          </button>
                        </div>
                      </div>

                      {!isNewCustomer ? (
                        <select
                          value={fixedScheduleModal.data.ma_nguoi_dung || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'NEW') {
                              setFixedScheduleModal((prev) => ({
                                ...prev,
                                data: { ...prev.data, ma_nguoi_dung: 'NEW', ten_doi_bong: '', so_dien_thoai: '' }
                              }));
                              return;
                            }
                            const uId = Number(val);
                            const selectedUser =
                              sortedCustomers.find((u: any) => Number(u.id) === uId) ||
                              (currentAdminUser && Number(currentAdminUser.id) === uId ? currentAdminUser : null);
                            setFixedScheduleModal((prev) => ({
                              ...prev,
                              data: {
                                ...prev.data,
                                ma_nguoi_dung: uId || '',
                                ten_doi_bong: selectedUser ? selectedUser.ho_ten : prev.data.ten_doi_bong,
                                so_dien_thoai: selectedUser?.so_dien_thoai || prev.data.so_dien_thoai
                              }
                            }));
                          }}
                          required
                          className={`w-full p-2.5 rounded-xl border font-bold outline-none cursor-pointer ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value="">
                            {sortedCustomers.length > 0
                              ? '-- Chọn khách hàng đã đặt tại cơ sở --'
                              : '-- Chưa có khách đặt, chọn TK đang đăng nhập hoặc Tạo mới --'}
                          </option>
                          {currentAdminUser && !hasLoggedInList && (
                            <option value={currentAdminUser.id}>
                              ★ [TK đang đăng nhập] {currentAdminUser.ho_ten}
                              {currentAdminUser.so_dien_thoai ? ` • ${currentAdminUser.so_dien_thoai}` : ''}
                            </option>
                          )}
                          {sortedCustomers.map((u: any) => (
                            <option key={u.id} value={u.id}>
                              {u.ho_ten}
                              {u.so_dien_thoai ? ` • ${u.so_dien_thoai}` : ''}
                              {u.so_don_dat ? ` (${u.so_don_dat} đơn)` : (u.email ? ` (${u.email})` : '')}
                            </option>
                          ))}
                          <option value="NEW">+ Tạo mới khách hàng (nhập tên &amp; SĐT)</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          required
                          value={fixedScheduleModal.data.ten_doi_bong || ''}
                          onChange={(e) =>
                            setFixedScheduleModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, ten_doi_bong: e.target.value }
                            }))
                          }
                          placeholder="Nhập tên khách hàng / tên đội bóng mới *"
                          className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-500 text-white' : 'bg-white border-emerald-500 text-[#0f172a]'
                          }`}
                        />
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Số Điện Thoại */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Số Điện Thoại Liên Hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={fixedScheduleModal.data.so_dien_thoai}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, so_dien_thoai: e.target.value }
                      }))
                    }
                    placeholder="0912345678"
                    required
                    className={`w-full p-2.5 rounded-xl border font-mono font-semibold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                {/* Đơn Giá Mỗi Buổi */}
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Đơn Giá Thuê / Buổi (VNĐ) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={fixedScheduleModal.data.don_gia_moi_buoi !== undefined && fixedScheduleModal.data.don_gia_moi_buoi !== null ? fixedScheduleModal.data.don_gia_moi_buoi : ''}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, don_gia_moi_buoi: parseCleanNumberInput(e.target.value) as any },
                        checkResult: { checked: false, loading: false }
                      }))
                    }
                    step={10000}
                    required
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* BỘ CHỌN THỨ TRONG TUẦN (1 CHẠM) */}
              <div>
                <label className="block font-bold mb-1.5 text-slate-700 dark:text-slate-300">
                  Chọn các thứ đá cố định trong tuần <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {[
                    { code: '2', label: 'Thứ 2' },
                    { code: '3', label: 'Thứ 3' },
                    { code: '4', label: 'Thứ 4' },
                    { code: '5', label: 'Thứ 5' },
                    { code: '6', label: 'Thứ 6' },
                    { code: '7', label: 'Thứ 7' },
                    { code: 'CN', label: 'Chủ Nhật' },
                  ].map((d) => {
                    const isSelected = (fixedScheduleModal.data.cac_thu_trong_tuan || []).includes(d.code);
                    return (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => handleToggleWeekdayInModal(d.code)}
                        className={`py-2 px-1 rounded-xl text-center font-black text-xs transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/30 ring-2 ring-emerald-400 scale-[1.02]'
                            : isDarkMode
                            ? 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                            : 'bg-slate-100 border border-slate-300 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* KHUNG GIỜ ĐÁ */}
              {(() => {
                const toMin = (hhmm: string) => {
                  const [h = 0, m = 0] = (hhmm || '').split(':').map(Number);
                  return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
                };
                const startStr = fixedScheduleModal.data.gio_bat_dau || '';
                const endStr = fixedScheduleModal.data.gio_ket_thuc || '';
                const startMin = startStr ? toMin(startStr) : 0;
                const currentDiff = startStr && endStr ? toMin(endStr) - startMin : 0;
                const durations = [
                  { mins: 60, label: '1h' },
                  { mins: 90, label: '1h30' },
                  { mins: 120, label: '2h' }
                ];
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                        Giờ Bắt Đầu <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={startStr}
                        onChange={(e) => {
                          const newStart = e.target.value;
                          const keepMins = [60, 90, 120].includes(currentDiff) ? currentDiff : 90;
                          const nextEndMin = newStart ? toMin(newStart) + keepMins : 0;
                          const nextEnd = newStart && nextEndMin <= 24 * 60
                            ? `${String(Math.floor(nextEndMin / 60)).padStart(2, '0')}:${String(nextEndMin % 60).padStart(2, '0')}`
                            : '';
                          setFixedScheduleModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, gio_bat_dau: newStart, gio_ket_thuc: nextEnd },
                            checkResult: { checked: false, loading: false }
                          }));
                        }}
                        className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                        }`}
                      >
                        <option value="">-- Chọn giờ bắt đầu --</option>
                        {TIME_OPTIONS_24H.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                        Thời Gian Sử Dụng <span className="text-rose-500">*</span>
                      </label>
                      {startStr ? (
                        <div className="flex flex-wrap gap-2">
                          {durations.map((d) => {
                            const endMin = startMin + d.mins;
                            const disabled = endMin > 24 * 60;
                            const computedEnd = `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`;
                            const active = currentDiff === d.mins;
                            return (
                              <button
                                key={d.mins}
                                type="button"
                                disabled={disabled}
                                onClick={() =>
                                  setFixedScheduleModal((prev) => ({
                                    ...prev,
                                    data: { ...prev.data, gio_ket_thuc: computedEnd },
                                    checkResult: { checked: false, loading: false }
                                  }))
                                }
                                className={`flex-1 min-w-[78px] py-2 px-2.5 rounded-xl border font-black text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                  active
                                    ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-md shadow-emerald-500/25'
                                    : isDarkMode
                                      ? 'bg-[#070d1e] border-emerald-900/60 text-slate-300 hover:border-emerald-500'
                                      : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                                }`}
                              >
                                {d.label} {!disabled && <span className="font-mono font-normal opacity-75">({computedEnd})</span>}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className={`p-2.5 rounded-xl border text-xs italic ${isDarkMode ? 'bg-[#070d1e]/50 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                          Chọn giờ bắt đầu trước
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* THỜI HẠN HIỆU LỰC HỢP ĐỒNG */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Từ Ngày <span className="text-rose-500">*</span>
                  </label>
                  <div className={`relative w-full p-2.5 rounded-xl border font-bold flex items-center justify-between cursor-pointer ${
                    isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                  }`}>
                    <span className="font-mono text-sm">
                      {fixedScheduleModal.data.tu_ngay ? formatVNDate(fixedScheduleModal.data.tu_ngay) : 'dd/mm/yyyy'}
                    </span>
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="date"
                      value={fixedScheduleModal.data.tu_ngay}
                      onChange={(e) =>
                        setFixedScheduleModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, tu_ngay: e.target.value },
                          checkResult: { checked: false, loading: false }
                        }))
                      }
                      required
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Đến Ngày <span className="text-rose-500">*</span>
                  </label>
                  <div className={`relative w-full p-2.5 rounded-xl border font-bold flex items-center justify-between cursor-pointer ${
                    isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                  }`}>
                    <span className="font-mono text-sm">
                      {fixedScheduleModal.data.den_ngay ? formatVNDate(fixedScheduleModal.data.den_ngay) : 'dd/mm/yyyy'}
                    </span>
                    <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="date"
                      value={fixedScheduleModal.data.den_ngay}
                      onChange={(e) =>
                        setFixedScheduleModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, den_ngay: e.target.value },
                          checkResult: { checked: false, loading: false }
                        }))
                      }
                      required
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>
                </div>
              </div>

              {/* TIỀN CỌC & GHI CHÚ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Tiền Cọc Hợp Đồng (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={fixedScheduleModal.data.tien_coc !== undefined && fixedScheduleModal.data.tien_coc !== null ? fixedScheduleModal.data.tien_coc : ''}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tien_coc: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    step={50000}
                    className={`w-full p-2.5 rounded-xl border font-mono font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Ghi Chú Hợp Đồng
                  </label>
                  <input
                    type="text"
                    value={fixedScheduleModal.data.ghi_chu}
                    onChange={(e) =>
                      setFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, ghi_chu: e.target.value }
                      }))
                    }
                    placeholder="VD: Hợp đồng đá cố định tối T2-T4..."
                    className={`w-full p-2.5 rounded-xl border font-semibold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>
              </div>

              {/* CHECKBOX BỎ QUA NGÀY TRÙNG */}
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300 pt-1">
                <input
                  type="checkbox"
                  checked={fixedScheduleModal.data.bo_qua_ngay_trung}
                  onChange={(e) =>
                    setFixedScheduleModal((prev) => ({
                      ...prev,
                      data: { ...prev.data, bo_qua_ngay_trung: e.target.checked }
                    }))
                  }
                  className="w-4 h-4 rounded text-emerald-600 cursor-pointer"
                />
                <span>Cho phép bỏ qua các ngày bị trùng lịch với khách khác để vẫn tạo hợp đồng cho các ngày còn lại</span>
              </label>

              {/* KHUNG KIỂM TRA LỊCH & DỰ TOÁN TỔNG BUỔI */}
              <div className={`p-3.5 rounded-2xl border transition-all ${
                fixedScheduleModal.checkResult.checked
                  ? fixedScheduleModal.checkResult.hop_le_hoan_toan
                    ? isDarkMode ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-emerald-50 border-emerald-300'
                    : isDarkMode ? 'bg-amber-950/40 border-amber-500/50' : 'bg-amber-50 border-amber-300'
                  : isDarkMode ? 'bg-[#070d1e] border-emerald-900/40' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold flex items-center gap-1.5">
                    <CalendarDays className="w-4 h-4 text-emerald-500" />
                    Dự toán buổi thi đấu & Kiểm tra xung đột:
                  </span>
                  <button
                    type="button"
                    onClick={handleCheckFixedSchedule}
                    disabled={fixedScheduleModal.checkResult.loading}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {fixedScheduleModal.checkResult.loading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Kiểm tra lịch & Dự toán</span>
                  </button>
                </div>

                {fixedScheduleModal.checkResult.checked && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-200/60 dark:border-emerald-900/40 text-xs space-y-1.5">
                    <div className="flex items-center justify-between font-bold">
                      <span>Tổng số buổi dự kiến:</span>
                      <strong className="text-emerald-500">{fixedScheduleModal.checkResult.tong_so_buoi_du_kien} buổi</strong>
                    </div>
                    <div className="flex items-center justify-between font-bold">
                      <span>Số buổi hợp lệ:</span>
                      <strong className="text-teal-500">{fixedScheduleModal.checkResult.so_buoi_hop_le} buổi</strong>
                    </div>
                    {Number(fixedScheduleModal.checkResult.so_buoi_bi_trung || 0) > 0 && (
                      <div className="flex items-center justify-between font-bold text-rose-500">
                        <span>Số buổi bị trùng ca:</span>
                        <strong>{fixedScheduleModal.checkResult.so_buoi_bi_trung} buổi</strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between font-extrabold text-sm border-t border-dashed pt-1.5">
                      <span>Dự toán tổng tiền:</span>
                      <span className="text-emerald-500 font-mono">
                        {Number(fixedScheduleModal.checkResult.tong_tien_du_kien || 0).toLocaleString('vi-VN')} đ
                      </span>
                    </div>

                    {Number(fixedScheduleModal.checkResult.so_buoi_bi_trung || 0) > 0 && (
                      <div className="mt-2 p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px]">
                        ⚠️ Phát hiện các buổi sau bị kẹt lịch:
                        <ul className="list-disc list-inside mt-1 space-y-0.5">
                          {fixedScheduleModal.checkResult.chi_tiet_ngay
                            ?.filter((n: any) => n.bi_trung)
                            .slice(0, 3)
                            .map((n: any, idx: number) => (
                              <li key={idx}>
                                {new Date(n.ngay_da).toLocaleDateString('vi-VN')} ({n.thu_tieng_viet}): {n.ly_do_trung}
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* FOOTER BUTTONS */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-black bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 cursor-pointer shadow-lg shadow-emerald-500/30 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                  <span>Xác Nhận Tạo Hợp Đồng & Sinh Lịch</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          18. MODAL XEM CHI TIẾT CÁC BUỔI THI ĐẤU ĐÃ SINH CHO HỢP ĐỒNG CỐ ĐỊNH
          ===================================================================== */}
      {viewScheduleSessionsModal.isOpen && viewScheduleSessionsModal.schedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div>
                <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                  <CalendarClock className="w-5 h-5 text-emerald-500" />
                  <span>Các Buổi Thi Đấu: {viewScheduleSessionsModal.schedule.ten_doi_bong}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sân: <strong className="text-emerald-400">{viewScheduleSessionsModal.schedule.ten_san}</strong> | Khung giờ: <strong className="font-mono text-emerald-400">{viewScheduleSessionsModal.schedule.gio_bat_dau} - {viewScheduleSessionsModal.schedule.gio_ket_thuc}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewScheduleSessionsModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewScheduleSessionsModal.loading ? (
              <div className="py-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
                <span className="text-xs font-semibold">Đang tải danh sách buổi thi đấu...</span>
              </div>
            ) : viewScheduleSessionsModal.sessions.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-xs italic">
                Chưa có buổi thi đấu nào được sinh ra cho hợp đồng này.
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto rounded-2xl border border-slate-200 dark:border-emerald-900/30">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className={isDarkMode ? 'bg-[#070d1e] text-emerald-400' : 'bg-slate-100 text-slate-700'}>
                    <tr className="border-b dark:border-emerald-900/30">
                      <th className="p-3">STT</th>
                      <th className="p-3">MÃ ĐƠN</th>
                      <th className="p-3">NGÀY ĐÁ</th>
                      <th className="p-3">GIỜ ĐÁ</th>
                      <th className="p-3">TIỀN SÂN</th>
                      <th className="p-3 text-right">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                    {viewScheduleSessionsModal.sessions.map((s: any, idx: number) => {
                      const isPast = new Date(s.ngay_da) < new Date(new Date().toISOString().split('T')[0]);
                      const isCancelled = s.trang_thai === 'DA_HUY';
                      return (
                        <tr key={s.id} className={isDarkMode ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'}>
                          <td className="p-3 text-slate-400 font-mono">{idx + 1}</td>
                          <td className="p-3 font-mono font-bold text-emerald-500">#{s.id}</td>
                          <td className="p-3 font-semibold">
                            {new Date(s.ngay_da).toLocaleDateString('vi-VN')}
                          </td>
                          <td className="p-3 font-mono">
                            {s.gio_bat_dau} - {s.gio_ket_thuc}
                          </td>
                          <td className="p-3 font-mono font-bold">
                            {Number(s.tien_san || 0).toLocaleString('vi-VN')} đ
                          </td>
                          <td className="p-3 text-right">
                            {isCancelled ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                Đã hủy
                              </span>
                            ) : s.trang_thai === 'HOAN_THANH' || s.trang_thai === 'DA_THANH_TOAN' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                Hoàn thành
                              </span>
                            ) : isPast ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-500/20 text-slate-400 border border-slate-500/30">
                                Đã đá
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-teal-500/20 text-teal-400 border border-teal-500/30">
                                Đã chốt ca
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-emerald-900/40 mt-4">
              <button
                type="button"
                onClick={() => setViewScheduleSessionsModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-5 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          19. MODAL CHỈNH SỬA HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED / RECURRING)
          ===================================================================== */}
      {/* 15. Modal Thêm / Chỉnh Sửa Voucher & Khuyến Mãi (Bố cục nằm ngang chuẩn gọn gàng) */}


      {editFixedScheduleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${
            isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
          }`}>
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm sm:text-base">Chỉnh Sửa Hợp Đồng Lịch Cố Định</h3>
                  <p className="text-xs text-slate-400">
                    Mã hợp đồng: <span className="font-mono font-bold text-emerald-400">#LCD{editFixedScheduleModal.data.id}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Readonly info bar */}
            <div className="p-3 mb-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex flex-wrap gap-x-4 gap-y-1 text-slate-300">
              <div>Sân: <strong className="text-emerald-400">{editFixedScheduleModal.data.ten_san}</strong></div>
              <div>Giờ: <strong className="font-mono text-emerald-400">{editFixedScheduleModal.data.gio_bat_dau} - {editFixedScheduleModal.data.gio_ket_thuc}</strong></div>
              <div>Thứ: <strong className="text-emerald-400">{editFixedScheduleModal.data.cac_thu_trong_tuan}</strong></div>
              {editFixedScheduleModal.data.tong_so_buoi && (
                <div>Tổng: <strong className="text-emerald-400">{editFixedScheduleModal.data.tong_so_buoi} buổi</strong></div>
              )}
            </div>

            {/* Form */}
            <form onSubmit={handleSaveEditFixedSchedule} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Khách Hàng (Đã Có Tài Khoản) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editFixedScheduleModal.data.ma_nguoi_dung || ''}
                    onChange={(e) => {
                      const uId = Number(e.target.value);
                      const selectedUser = userList.find((u) => u.id === uId);
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          ma_nguoi_dung: uId || '',
                          ten_doi_bong: selectedUser ? selectedUser.ho_ten : prev.data.ten_doi_bong,
                          so_dien_thoai: selectedUser?.so_dien_thoai || prev.data.so_dien_thoai
                        }
                      }));
                    }}
                    required
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-bold cursor-pointer ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                  >
                    <option value="">-- Chọn khách hàng đã có tài khoản --</option>
                    {userList
                      .slice()
                      .sort((a, b) => (a.ho_ten || '').localeCompare(b.ho_ten || '', 'vi'))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.ho_ten} {u.so_dien_thoai ? `• ${u.so_dien_thoai}` : ''} {u.email ? `(${u.email})` : ''}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Số Điện Thoại Liên Hệ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editFixedScheduleModal.data.so_dien_thoai}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, so_dien_thoai: e.target.value }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                    placeholder="VD: 0912345678"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Đơn Giá Mỗi Buổi (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={editFixedScheduleModal.data.don_gia_moi_buoi !== undefined && editFixedScheduleModal.data.don_gia_moi_buoi !== null ? editFixedScheduleModal.data.don_gia_moi_buoi : ''}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, don_gia_moi_buoi: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono font-bold ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-emerald-400 focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-emerald-600 focus:border-emerald-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Tiền Cọc (VNĐ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={editFixedScheduleModal.data.tien_coc !== undefined && editFixedScheduleModal.data.tien_coc !== null ? editFixedScheduleModal.data.tien_coc : ''}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tien_coc: parseCleanNumberInput(e.target.value) as any }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-mono font-bold ${
                      isDarkMode
                        ? 'bg-slate-900/60 border-slate-700 text-amber-400 focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-amber-600 focus:border-emerald-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 text-slate-400">
                    Trạng Thái Hợp Đồng
                  </label>
                  <select
                    value={editFixedScheduleModal.data.trang_thai}
                    onChange={(e) =>
                      setEditFixedScheduleModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, trang_thai: e.target.value }
                      }))
                    }
                    className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden font-bold ${
                      isDarkMode
                        ? 'bg-slate-900 border-slate-700 text-white focus:border-emerald-500'
                        : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                    }`}
                  >
                    <option value="DANG_HIEU_LUC">Đang hiệu lực</option>
                    <option value="TAM_DUNG">Tạm dừng</option>
                    <option value="DA_KET_THUC">Đã kết thúc</option>
                    <option value="DA_HUY">Đã hủy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-slate-400">
                  Ghi Chú Hợp Đồng
                </label>
                <textarea
                  rows={2}
                  value={editFixedScheduleModal.data.ghi_chu}
                  onChange={(e) =>
                    setEditFixedScheduleModal((prev) => ({
                      ...prev,
                      data: { ...prev.data, ghi_chu: e.target.value }
                    }))
                  }
                  className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-hidden resize-none ${
                    isDarkMode
                      ? 'bg-slate-900/60 border-slate-700 text-white focus:border-emerald-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-500'
                  }`}
                  placeholder="Ghi chú thêm về yêu cầu của đội bóng..."
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setEditFixedScheduleModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={editFixedScheduleModal.submitting}
                  className="px-5 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 text-white cursor-pointer shadow-lg shadow-sky-500/20 inline-flex items-center gap-1.5"
                >
                  {editFixedScheduleModal.submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu Cập Nhật</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </>
  );
}
