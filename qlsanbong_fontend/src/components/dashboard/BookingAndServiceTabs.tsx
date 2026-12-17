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

export default function BookingAndServiceTabs({ ctx }: { ctx: DashboardCtx }) {
  const [isFixedSearchOpen, setIsFixedSearchOpen] = useState(false);
  const {
    isDarkMode,
    portalMode,
    activeTab,
    courtList,
    categoryList,
    bookingList,
    fixedScheduleList,
    fixedScheduleSearch,
    setFixedScheduleSearch,
    fixedScheduleStatusFilter,
    setFixedScheduleStatusFilter,
    fixedScheduleCourtFilter,
    setFixedScheduleCourtFilter,
    serviceList,
    inventoryList,
    paymentList,
    refundList,
    exchangeList,
    cancelExchangeSubTab,
    setCancelExchangeSubTab,
    exchangeSearch,
    setExchangeSearch,
    setExchangeModal,
    setAdminRefundQRModal,
    khungGioList,
    userList,
    filterCourtType,
    setFilterCourtType,
    filterCourtId,
    setFilterCourtId,
    filterPaymentMethod,
    setFilterPaymentMethod,
    filterBookingStatus,
    setFilterBookingStatus,
    filterCustomerType,
    setFilterCustomerType,
    selectedDate,
    setToastMessage,
    setCourtModal,
    courtCategoryFilter,
    setCourtCategoryFilter,
    courtStatusFilter,
    setCourtStatusFilter,
    isCourtCategoryDropdownOpen,
    setIsCourtCategoryDropdownOpen,
    isCourtStatusDropdownOpen,
    setIsCourtStatusDropdownOpen,
    setLoaiSanModal,
    setServiceModal,
    setImportStockModal,
    setBookingModal,
    setRefundModal,
    setKhungGioModal,
    setRefundCustomerSearch,
    setRefundSelectedCustomerPhone,
    setRefundIsChoosingCustomer,
    setRefundIsChoosingOrder,
    setTabPage,
    selectedOwnerCoSoId,
    ownerCoSoList,
    isTogglingFixedBooking,
    handleToggleFixedBooking,
    getPaginatedData,
    getSportIcon,
    filteredBookingList,
    handleDeleteCourt,
    handleDeleteLoaiSan,
    handleDeleteService,
    handleDeleteInventory,
    calculateBookingPitchPrice,
    handleDeleteDonDatThanhToan,
    handleConfirmRefundPaid,
    handleOpenRevertModal,
    handleDeleteRefund,
    handleDeleteExchangeOrder,
    handleDeleteKhungGio,
    handleResetKhungGio,
    handleOpenAddFixedScheduleModal,
    handleToggleStatusFixedSchedule,
    handleCancelFixedSchedule,
    handleViewScheduleSessions,
    handleOpenEditFixedSchedule,
    handleDeleteFixedSchedulePermanent,
    handleToggleCourtLock,
    activeOwnerCoSo,
    activeOwnerPkgExpired,
    activeOwnerMaxCourts,
    activeOwnerCanAddCourt
  } = ctx;

  return (
    <>
            {/* =================================================================
                TAB 2: BẢNG 1 - SAN_BONG (CÓ ĐẦY ĐỦ THÊM - SỬA - XÓA DẠNG MODAL)
                ================================================================= */}
            {activeTab === 'SAN_BONG' && (() => {
              const filteredCourts = courtList.filter((c) => {
                if (courtCategoryFilter !== 'ALL' && Number(c.ma_loai_san) !== Number(courtCategoryFilter)) {
                  return false;
                }
                if (courtStatusFilter !== 'ALL' && c.trang_thai !== courtStatusFilter) {
                  return false;
                }
                return true;
              });
              const pagedData = getPaginatedData(filteredCourts, 'SAN_BONG', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-[#0f172a] dark:text-white flex items-center gap-2 flex-wrap">
                      <Layers className="w-5 h-5 text-emerald-600" />
                      <span>Danh Sách Sân</span>
                      {portalMode === 'CHU_SAN' && activeOwnerCoSo && (
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-black ${
                          activeOwnerPkgExpired
                            ? 'bg-rose-500/20 text-rose-500'
                            : activeOwnerMaxCourts !== null && courtList.length >= activeOwnerMaxCourts
                              ? 'bg-amber-500/20 text-amber-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                        }`}>
                          {activeOwnerCoSo.ten_goi}: {courtList.length} / {activeOwnerMaxCourts ?? '∞'} sân
                        </span>
                      )}
                    </h3>
                  </div>
                  
                  {/* Thanh công cụ: Lọc Loại Sân & Trạng Thái & Nút Thêm Mới */}
                  <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
                    {/* Backdrop đóng dropdown khi click ra ngoài */}
                    {(isCourtCategoryDropdownOpen || isCourtStatusDropdownOpen) && (
                      <div
                        className="fixed inset-0 z-20"
                        onClick={() => {
                          setIsCourtCategoryDropdownOpen(false);
                          setIsCourtStatusDropdownOpen(false);
                        }}
                      />
                    )}

                    {/* 1. NÚT & DROPDOWN LỌC LOẠI SÂN */}
                    <div className="relative min-w-[190px] flex-1 sm:flex-none z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCourtCategoryDropdownOpen(!isCourtCategoryDropdownOpen);
                          setIsCourtStatusDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-xs font-bold pl-3 pr-3 py-2 rounded-xl border transition-all cursor-pointer shadow-xs ${
                          isCourtCategoryDropdownOpen
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Filter className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">
                            {courtCategoryFilter === 'ALL'
                              ? `Tất cả loại sân (${courtList.length})`
                              : `${getSportIcon(categoryList.find(l => String(l.id) === courtCategoryFilter)?.ten_loai, categoryList.find(l => String(l.id) === courtCategoryFilter)?.icon)} ${categoryList.find(l => String(l.id) === courtCategoryFilter)?.ten_loai || 'Loại sân'} (${courtList.filter(c => Number(c.ma_loai_san) === Number(courtCategoryFilter)).length})`}
                          </span>
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isCourtCategoryDropdownOpen ? 'rotate-180 text-emerald-500' : ''}`} />
                      </button>

                      {/* Dropdown Menu Đổ Xuống Loại Sân */}
                      {isCourtCategoryDropdownOpen && (
                        <div className={`absolute left-0 mt-2 w-64 max-h-72 overflow-y-auto rounded-2xl border shadow-2xl p-1.5 z-30 animate-fade-in ${
                          isDarkMode
                            ? 'bg-[#0b132b] border-emerald-900/80 text-white shadow-emerald-950/60'
                            : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                        }`}>
                          <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center justify-between border-b border-slate-100 dark:border-emerald-900/30 mb-1">
                            <span>LỌC THEO LOẠI SÂN</span>
                            <span className="font-mono text-emerald-500">{courtList.length} sân</span>
                          </div>

                          {/* Option ALL */}
                          <div
                            onClick={() => {
                              setCourtCategoryFilter('ALL');
                              setTabPage('SAN_BONG', 1);
                              setIsCourtCategoryDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              courtCategoryFilter === 'ALL'
                                ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                : isDarkMode
                                  ? 'hover:bg-emerald-950/40 text-slate-200'
                                  : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-sm">🏟️</span>
                              <span>Tất cả loại sân</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                {courtList.length}
                              </span>
                              {courtCategoryFilter === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                            </div>
                          </div>

                          <div className="my-1 border-t border-slate-100 dark:border-emerald-900/30" />

                          {/* Danh sách từng loại sân */}
                          {categoryList.map((loai) => {
                            const isSelected = courtCategoryFilter === String(loai.id);
                            const count = courtList.filter((c) => Number(c.ma_loai_san) === Number(loai.id)).length;
                            const icon = getSportIcon(loai.ten_loai, loai.icon);

                            return (
                              <div
                                key={loai.id}
                                onClick={() => {
                                  setCourtCategoryFilter(String(loai.id));
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtCategoryDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <span className="text-sm shrink-0">{icon}</span>
                                  <span className="truncate">{loai.ten_loai}</span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                    {count}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* 2. NÚT & DROPDOWN LỌC TRẠNG THÁI */}
                    <div className="relative min-w-[155px] flex-1 sm:flex-none z-30">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCourtStatusDropdownOpen(!isCourtStatusDropdownOpen);
                          setIsCourtCategoryDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 text-xs font-bold pl-3 pr-3 py-2 rounded-xl border transition-all cursor-pointer shadow-xs ${
                          isCourtStatusDropdownOpen
                            ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {courtStatusFilter === 'ALL' && <span className="w-2 h-2 rounded-full bg-slate-400" />}
                          {courtStatusFilter === 'SAN_SANG' && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500" />}
                          {courtStatusFilter === 'BAO_TRI' && <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500" />}
                          <span>
                            {courtStatusFilter === 'ALL' && 'Tất cả trạng thái'}
                            {courtStatusFilter === 'SAN_SANG' && 'Sẵn Sàng'}
                            {courtStatusFilter === 'BAO_TRI' && 'Bảo Trì'}
                          </span>
                        </div>
                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isCourtStatusDropdownOpen ? 'rotate-180 text-emerald-500' : ''}`} />
                      </button>

                      {/* Dropdown Menu Đổ Xuống Trạng Thái */}
                      {isCourtStatusDropdownOpen && (
                        <div className={`absolute right-0 sm:left-0 mt-2 w-56 rounded-2xl border shadow-2xl p-1.5 z-30 animate-fade-in ${
                          isDarkMode
                            ? 'bg-[#0b132b] border-emerald-900/80 text-white shadow-emerald-950/60'
                            : 'bg-white border-slate-200 text-slate-800 shadow-xl'
                        }`}>
                          <div className="px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-emerald-900/30 mb-1">
                            TRẠNG THÁI HOẠT ĐỘNG
                          </div>

                          {/* Option ALL */}
                          <div
                            onClick={() => {
                              setCourtStatusFilter('ALL');
                              setTabPage('SAN_BONG', 1);
                              setIsCourtStatusDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              courtStatusFilter === 'ALL'
                                ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                : isDarkMode
                                  ? 'hover:bg-emerald-950/40 text-slate-200'
                                  : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-slate-400" />
                              <span>Tất cả trạng thái</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {courtList.length}
                              </span>
                              {courtStatusFilter === 'ALL' && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                            </div>
                          </div>

                          <div className="my-1 border-t border-slate-100 dark:border-emerald-900/30" />

                          {/* Option Sẵn Sàng */}
                          {(() => {
                            const readyCount = courtList.filter(c => c.trang_thai === 'SAN_SANG').length;
                            const isSelected = courtStatusFilter === 'SAN_SANG';
                            return (
                              <div
                                onClick={() => {
                                  setCourtStatusFilter('SAN_SANG');
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtStatusDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                                  <div>
                                    <div>Sẵn Sàng</div>
                                    <div className="text-[10px] text-emerald-600/80 font-normal">Đang hoạt động tốt</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-600 font-bold">
                                    {readyCount}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Option Bảo Trì */}
                          {(() => {
                            const maintCount = courtList.filter(c => c.trang_thai === 'BAO_TRI').length;
                            const isSelected = courtStatusFilter === 'BAO_TRI';
                            return (
                              <div
                                onClick={() => {
                                  setCourtStatusFilter('BAO_TRI');
                                  setTabPage('SAN_BONG', 1);
                                  setIsCourtStatusDropdownOpen(false);
                                }}
                                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-rose-500/15 text-rose-500 font-black'
                                    : isDarkMode
                                      ? 'hover:bg-emerald-950/40 text-slate-200'
                                      : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                                  <div>
                                    <div>Bảo Trì</div>
                                    <div className="text-[10px] text-rose-500/80 font-normal">Tạm ngưng phục vụ</div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono bg-rose-500/10 text-rose-500 font-bold">
                                    {maintCount}
                                  </span>
                                  {isSelected && <Check className="w-3.5 h-3.5 text-rose-500 stroke-[3]" />}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>

                    {/* Nút Xóa Lọc nhanh */}
                    {(courtCategoryFilter !== 'ALL' || courtStatusFilter !== 'ALL') && (
                      <button
                        type="button"
                        onClick={() => {
                          setCourtCategoryFilter('ALL');
                          setCourtStatusFilter('ALL');
                          setTabPage('SAN_BONG', 1);
                        }}
                        className="px-2.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-emerald-900/60 hover:bg-slate-100 dark:hover:bg-[#0b132b] text-slate-600 dark:text-slate-300 cursor-pointer transition-all"
                        title="Xóa bộ lọc"
                      >
                        Xóa lọc
                      </button>
                    )}

                    {/* Nút Thêm Sân Mới */}
                    <button
                      onClick={() => {
                        if (!activeOwnerCanAddCourt) {
                          setToastMessage({
                            type: 'error',
                            message: activeOwnerPkgExpired
                              ? `Gói phần mềm của cơ sở [${activeOwnerCoSo?.ten_co_so}] đã hết hạn. Vui lòng liên hệ Admin để gia hạn!`
                              : `${activeOwnerCoSo?.ten_goi} chỉ cho phép tối đa ${activeOwnerMaxCourts} sân. Vui lòng nâng cấp gói trên trang Phần mềm!`
                          });
                          return;
                        }
                        setCourtModal({ isOpen: true, mode: 'ADD', data: { ma_loai_san: categoryList[0]?.id || 1, don_gia_phut: 5000, trang_thai: 'SAN_SANG' } });
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 shrink-0 ${
                        activeOwnerCanAddCourt
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-amber-500/20 border border-amber-500/40 text-amber-500 cursor-not-allowed'
                      }`}
                    >
                      {activeOwnerCanAddCourt ? <Plus className="w-4 h-4 stroke-[3]" /> : <Lock className="w-4 h-4" />}
                      {activeOwnerCanAddCourt ? 'Thêm Sân Mới' : (activeOwnerPkgExpired ? 'Gói Hết Hạn' : `Đạt Giới Hạn ${activeOwnerMaxCourts} Sân`)}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-20">HÌNH ẢNH</th>
                        <th className="p-4">TÊN SÂN</th>
                        <th className="p-4">LOẠI SÂN</th>
                        <th className="p-4">ĐƠN GIÁ (Đ/PHÚT)</th>
                        <th className="p-4">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center">
                            <Layers className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-500" />
                            <p className="font-bold text-slate-600 dark:text-slate-300">Không tìm thấy sân nào phù hợp với bộ lọc!</p>
                            <button
                              type="button"
                              onClick={() => {
                                setCourtCategoryFilter('ALL');
                                setCourtStatusFilter('ALL');
                                setTabPage('SAN_BONG', 1);
                              }}
                              className="mt-2 text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-bold cursor-pointer"
                            >
                              Hiển thị tất cả sân
                            </button>
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((c) => (
                        <tr key={c.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-emerald-50/50'}>
                          <td className="p-4">
                            <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 shadow-sm group">
                              {c.hinh_anh ? (
                                <img
                                  src={c.hinh_anh}
                                  alt={c.ten_san}
                                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900240041-dd2c1bb50c1e?w=200';
                                  }}
                                />
                              ) : (
                                <SoccerBallIcon className="w-6 h-6 opacity-30 text-slate-400" />
                              )}
                            </div>
                          </td>
                          <td className="p-4 font-black text-sm text-[#0f172a] dark:text-white">⚽ {c.ten_san}</td>
                          <td className="p-4"><span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold">{c.ten_loai || categoryList.find(l => l.id === c.ma_loai_san)?.ten_loai || 'Sân 5 người'}</span></td>
                          <td className="p-4">
                            <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
                              {Number(c.don_gia_phut || 5000).toLocaleString('vi-VN')} đ/phút
                            </span>
                            <div className={`text-[10px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                              ~ {(Number(c.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/giờ
                            </div>
                          </td>
                          <td className="p-4">
                            {c.trang_thai === 'SAN_SANG' ? (
                              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-black">Sẵn Sàng</span>
                            ) : c.trang_thai === 'KHOA_SAN' ? (
                              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-black">🔒 Đã Khóa</span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-black">Bảo Trì</span>
                            )}
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleCourtLock(c)}
                              className={`p-2 rounded-lg cursor-pointer font-bold inline-flex items-center gap-1 ${
                                c.trang_thai === 'SAN_SANG'
                                  ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                                  : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                              }`}
                              title={c.trang_thai === 'SAN_SANG' ? 'Khóa sân tạm ngừng nhận khách' : 'Mở khóa sân hoạt động lại'}
                            >
                              <Lock className="w-3.5 h-3.5" />
                              {c.trang_thai === 'SAN_SANG' ? 'Khóa sân' : 'Mở khóa'}
                            </button>
                            <button onClick={() => setCourtModal({ isOpen: true, mode: 'EDIT', data: c })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1" title="Sửa sân">
                              <Edit2 className="w-3.5 h-3.5" /> Sửa
                            </button>
                            <button onClick={() => handleDeleteCourt(c.id, c.ten_san)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1" title="Xóa sân">
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </td>
                        </tr>
                      )))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('SAN_BONG', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 4: BẢNG 2 - LOAI_SAN (DANH MỤC LOẠI SÂN - CHỈ ADMIN SÀN QUẢN LÝ)
                ================================================================= */}
            {activeTab === 'LOAI_SAN_GIA' && portalMode === 'ADMIN' && (() => {
              const pagedData = getPaginatedData(categoryList, 'LOAI_SAN_GIA', 10);
              return (
              <div className="space-y-6 animate-fade-in">
                {/* BẢNG LOAI_SAN */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                  <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <h3 className="text-base font-black flex items-center gap-2">
                        <Layers className="w-5 h-5 text-emerald-600" /> Quản Lý Loại Sân Toàn Hệ Thống (Loai_San)
                      </h3>
                      <p className={`text-[11px] mt-0.5 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Do Admin Sàn quản lý tập trung • Đồng bộ trực tiếp ra Trang Chủ, Trang Đặt Sân (/dat-san), Bản Đồ & mục chọn loại sân của Chủ Sân.
                      </p>
                    </div>
                    <button onClick={() => setLoaiSanModal({ isOpen: true, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Loại Sân
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                          <th className="p-4">LOẠI SÂN / MÔN THỂ THAO</th>
                          <th className="p-4">SỐ SÂN BÓNG</th>
                          <th className="p-4">MÔ TẢ CHI TIẾT</th>
                          <th className="p-4 text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                        {pagedData.items.map((l) => {
                          const courtCount = courtList.filter((c) => Number(c.ma_loai_san) === Number(l.id)).length;
                          return (
                            <tr key={l.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-emerald-50/50'}>
                              <td className="p-4 font-black text-sm">
                                <div className="flex items-center gap-2.5">
                                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-base border overflow-hidden shrink-0 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
                                    {getSportIcon(l.ten_loai, l.icon)}
                                  </span>
                                  <span>{l.ten_loai}</span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black ${
                                  courtCount > 0
                                    ? (isDarkMode ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/50' : 'bg-emerald-100 text-emerald-800 border border-emerald-200')
                                    : (isDarkMode ? 'bg-slate-800/60 text-slate-400 border border-slate-700/50' : 'bg-slate-100 text-slate-600 border border-slate-200')
                                }`}>
                                  ⚽ {courtCount} sân
                                </span>
                              </td>
                              <td className={`p-4 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>{l.mo_ta || <span className="italic text-slate-400">Chưa có mô tả</span>}</td>
                              <td className="p-4 text-right space-x-2">
                                <button onClick={() => setLoaiSanModal({ isOpen: true, mode: 'EDIT', data: l })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1" title="Sửa loại sân"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                                <button onClick={() => handleDeleteLoaiSan(l.id, l.ten_loai)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1" title="Xóa loại sân"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <TablePagination
                    currentPage={pagedData.currentPage}
                    totalItems={pagedData.totalItems}
                    pageSize={10}
                    onPageChange={(p) => setTabPage('LOAI_SAN_GIA', p)}
                    isDarkMode={isDarkMode}
                  />
                </div>
              </div>
              );
            })()}

            {/* =================================================================
                TAB 7: BẢNG 6 - DICH_VU (CÓ ĐẦY ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'DICH_VU' && (() => {
              const pagedData = getPaginatedData(serviceList, 'DICH_VU', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <PackagePlus className="w-5 h-5 text-emerald-600" /> Danh Mục Dịch Vụ & Sản Phẩm
                    </h3>
                  </div>
                  <button
                    onClick={() => setServiceModal({
                      isOpen: true,
                      mode: 'ADD',
                      data: {
                        don_vi_tinh: 'Chai',
                        ton_kho: 0,
                        hinh_anh: '',
                        tao_phieu_nhap: true,
                        so_luong_nhap: 50,
                        gia_nhap: 10000,
                        ngay_nhap: new Date().toISOString().split('T')[0]
                      }
                    })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Mặt Hàng
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-20 text-center">HÌNH ẢNH</th>
                        <th className="p-4">TÊN DỊCH VỤ / SẢN PHẨM</th>
                        <th className="p-4">ĐƠN VỊ TÍNH</th>
                        <th className="p-4">ĐƠN GIÁ BÁN</th>
                        <th className="p-4">TỒN KHO</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-4 text-center">
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 mx-auto shadow-sm flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                              {s.hinh_anh ? (
                                <img
                                  src={s.hinh_anh}
                                  alt={s.ten_dich_vu}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).onerror = null;
                                    (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                                  }}
                                />
                              ) : (
                                <Coffee className="w-5 h-5 text-slate-400 opacity-60" />
                              )}
                            </div>
                          </td>
                          <td className="p-4 font-black text-sm text-slate-900 dark:text-white">{s.ten_dich_vu}</td>
                          <td className="p-4 font-bold">{s.don_vi_tinh}</td>
                          <td className="p-4 font-black text-emerald-700">{Number(s.don_gia).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4"><span className={`px-2.5 py-1 rounded-full font-black ${s.ton_kho > 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{s.ton_kho} {s.don_vi_tinh}</span></td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setServiceModal({ isOpen: true, mode: 'EDIT', data: s })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteService(s.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('DICH_VU', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 8: BẢNG 7 - PHIEU_NHAP_KHO (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'PHIEU_NHAP_KHO' && (() => {
              const pagedData = getPaginatedData(inventoryList, 'PHIEU_NHAP_KHO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Download className="w-5 h-5 text-emerald-600" /> Quản Lý Nhập Kho
                    </h3>
                  </div>
                  <button onClick={() => setImportStockModal({ isOpen: true, mode: 'ADD', data: { ma_dich_vu: serviceList[0]?.id || 1, so_luong_nhap: 50, gia_nhap: 12000, ngay_nhap: new Date().toISOString().split('T')[0] } })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4 stroke-[3]" /> Tạo Phiếu Nhập Kho
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">MẶT HÀNG NHẬP</th>
                        <th className="p-4">SỐ LƯỢNG NHẬP</th>
                        <th className="p-4">GIÁ VỐN NHẬP</th>
                        <th className="p-4">TỔNG TIỀN NHẬP</th>
                        <th className="p-4">NGÀY NHẬP</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((p) => (
                        <tr key={p.id}>
                          <td className="p-4 font-black">📦 {p.ten_dich_vu}</td>
                          <td className="p-4 font-black text-emerald-700">{p.so_luong_nhap} {p.don_vi_tinh}</td>
                          <td className="p-4">{Number(p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-black text-emerald-800">{Number(p.tong_tien_nhap || p.so_luong_nhap * p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-mono font-bold text-slate-600 dark:text-slate-300">{formatVNDate(p.ngay_nhap)}</td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setImportStockModal({ isOpen: true, mode: 'EDIT', data: p })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteInventory(p.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('PHIEU_NHAP_KHO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: DON_DAT_THANH_TOAN - ĐƠN ĐẶT SÂN & THANH TOÁN (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'DON_DAT_THANH_TOAN' && (() => {
              const pagedData = getPaginatedData(filteredBookingList, 'DON_DAT_THANH_TOAN', 10);
              const openEditBooking = (b: any) => {
                const currentServices = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
                  ? b.dich_vu_da_dung
                  : (b.chi_tiet_dich_vu && b.chi_tiet_dich_vu.length > 0 ? b.chi_tiet_dich_vu : []);

                const rawSt = (b.trang_thai || '').toUpperCase();
                const isUnpaid = rawSt === 'CHO_THANH_TOAN' || rawSt === 'CHUA_THANH_TOAN' || rawSt === 'CHO_XAC_NHAN' || rawSt.includes('CHO_THANH_TOAN') || rawSt.includes('CHUA_THANH_TOAN') || rawSt.includes('CHƯA') || rawSt.includes('CHỜ');
                const isPaid = !isUnpaid && (rawSt === 'DA_THANH_TOAN' || rawSt === 'HOAN_THANH' || rawSt === 'DA_CHOT');
                const isDeposit = !isUnpaid && !isPaid && (rawSt === 'DA_COC' || rawSt.includes('COC'));

                const stChuan = isPaid ? 'DA_THANH_TOAN' : (isDeposit ? 'DA_COC' : 'CHO_THANH_TOAN');
                const loaiTT = isPaid ? 'TRA_HET' : (isDeposit ? 'DAT_COC' : '');
                const soTien = isPaid ? (b.tong_tien || b.tien_san || 0) : (isDeposit ? (b.so_tien_da_tra || Math.round(Number(b.tong_tien || b.tien_san || 0) * 0.3)) : 0);

                setBookingModal({
                  isOpen: true,
                  mode: 'EDIT',
                  data: {
                    id: b.id,
                    ma_san: b.ma_san,
                    danh_sach_ma_san: [Number(b.ma_san)],
                    che_do_gio: 'CHUNG',
                    chi_tiet_san: [{
                      ma_san: Number(b.ma_san),
                      ngay_da: b.ngay_da ? String(b.ngay_da).split('T')[0] : '',
                      gio_bat_dau: (b.gio_bat_dau || '17:00').substring(0, 5),
                      gio_ket_thuc: (b.gio_ket_thuc || '18:30').substring(0, 5),
                      tien_san: Number(b.tien_san || 0)
                    }],
                    ma_nguoi_dung: b.ma_nguoi_dung,
                    ngay_da: b.ngay_da,
                    gio_bat_dau: b.gio_bat_dau,
                    gio_ket_thuc: b.gio_ket_thuc,
                    tien_san: b.tien_san,
                    tong_tien: b.tong_tien,
                    trang_thai: stChuan,
                    ghi_chu: b.ghi_chu,
                    phuong_thuc: b.phuong_thuc || 'TIEN_MAT',
                    loai_thanh_toan: loaiTT,
                    so_tien: soTien,
                    thu_ho_web: paymentList.some((payment) =>
                      Number(payment.ma_don_dat) === Number(b.id) && payment.kenh_thu === 'SAN_THU_HO'
                    ),
                    dich_vu_list: currentServices.map((s: any) => ({
                      ma_dich_vu: s.ma_dich_vu,
                      ten_dich_vu: s.ten_dich_vu,
                      so_luong: s.so_luong,
                      don_gia: s.gia_luc_ban || s.don_gia || 0,
                      don_vi_tinh: s.don_vi_tinh || 'Chai'
                    })),
                    ma_voucher: b.ma_voucher || '',
                    tien_giam_gia: Number(b.tien_giam_gia || 0)
                  }
                });
              };
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-4 md:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-start gap-2 text-slate-900 dark:text-white shrink-0">
                      <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div className="leading-tight">
                        <span className="block whitespace-nowrap">Đơn Đặt Sân</span>
                        <span className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mt-0.5 whitespace-nowrap">& Thanh Toán</span>
                      </div>
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* LỌC 1: THEO LOẠI SÂN */}
                    <div className="relative">
                      <select
                        value={filterCourtType}
                        onChange={(e) => setFilterCourtType(e.target.value)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCourtType !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo loại sân"
                      >
                        <option value="ALL">🏟️ Loại sân: Tất cả</option>
                        {categoryList.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.ten_loai}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 2: THEO SÂN BÓNG */}
                    <div className="relative">
                      <select
                        value={filterCourtId}
                        onChange={(e) => setFilterCourtId(e.target.value)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCourtId !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo từng sân bóng"
                      >
                        <option value="ALL">⚽ Sân: Tất cả</option>
                        {courtList
                          .filter((c) => filterCourtType === 'ALL' || String(c.ma_loai_san) === String(filterCourtType))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.ten_san}
                            </option>
                          ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 3: PHƯƠNG THỨC */}
                    <div className="relative">
                      <select
                        value={filterPaymentMethod}
                        onChange={(e) => setFilterPaymentMethod(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterPaymentMethod !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo phương thức thanh toán"
                      >
                        <option value="ALL">💳 Phương thức: Tất cả</option>
                        <option value="TIEN_MAT">💵 Tiền Mặt</option>
                        <option value="CHUYEN_KHOAN">📱 Chuyển Khoản</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 4: TRẠNG THÁI */}
                    <div className="relative">
                      <select
                        value={filterBookingStatus}
                        onChange={(e) => setFilterBookingStatus(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterBookingStatus !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo trạng thái đơn"
                      >
                        <option value="ALL">⚡ Trạng thái: Tất cả</option>
                        <option value="DA_THANH_TOAN">✅ Đã thanh toán</option>
                        <option value="DA_COC">🔵 Đã cọc</option>
                        <option value="CHUA_THANH_TOAN">⏳ Chưa thanh toán</option>
                        <option value="DA_HUY">❌ Đã hủy</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* LỌC 5: KHÁCH LẺ QUẦY */}
                    <div className="relative">
                      <select
                        value={filterCustomerType}
                        onChange={(e) => setFilterCustomerType(e.target.value as any)}
                        className={`text-xs font-semibold pl-2.5 pr-7 py-1.5 rounded-lg border transition-all cursor-pointer outline-none appearance-none ${
                          filterCustomerType !== 'ALL'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400 font-bold'
                            : isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-emerald-500'
                            : 'bg-white border-slate-300 text-slate-700 shadow-sm hover:border-emerald-500'
                        }`}
                        title="Lọc theo loại khách hàng"
                      >
                        <option value="ALL">👥 Khách: Tất cả</option>
                        <option value="KHACH_LE">🏪 Khách lẻ quầy</option>
                        <option value="KHACH_DAT">⚽ Khách đặt sân</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>

                    {/* Nút Đặt Lại Bộ Lọc */}
                    {(filterCourtType !== 'ALL' || filterCourtId !== 'ALL' || filterPaymentMethod !== 'ALL' || filterBookingStatus !== 'ALL' || filterCustomerType !== 'ALL') && (
                      <button
                        onClick={() => {
                          setFilterCourtType('ALL');
                          setFilterCourtId('ALL');
                          setFilterPaymentMethod('ALL');
                          setFilterBookingStatus('ALL');
                          setFilterCustomerType('ALL');
                        }}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Đặt lại toàn bộ bộ lọc"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Đặt lại</span>
                      </button>
                    )}

                    {/* Nút Thêm Đơn & Thanh Toán */}
                    <button
                      onClick={() => {
                        const initSan = courtList[0]?.id || 1;
                        const initStart = '17:00';
                        const initEnd = '18:30';
                        const initPrice = calculateBookingPitchPrice(initSan, initStart, initEnd) || 350000;
                        setBookingModal({
                          isOpen: true,
                          mode: 'ADD',
                          data: {
                            ma_san: initSan,
                            danh_sach_ma_san: [initSan],
                            che_do_gio: 'CHUNG',
                            chi_tiet_san: [{
                              ma_san: initSan,
                              ngay_da: selectedDate,
                              gio_bat_dau: initStart,
                              gio_ket_thuc: initEnd,
                              tien_san: initPrice
                            }],
                            ma_nguoi_dung: userList[0]?.id || 1,
                            ngay_da: selectedDate,
                            gio_bat_dau: initStart,
                            gio_ket_thuc: initEnd,
                            tien_san: initPrice,
                            tong_tien: initPrice,
                            trang_thai: 'CHO_THANH_TOAN',
                            phuong_thuc: 'TIEN_MAT',
                            loai_thanh_toan: '',
                            so_tien: 0,
                            trang_thai_gd: 'DANG_CHO',
                            thu_ho_web: false,
                            ghi_chu: 'Đặt trực tiếp tại quầy',
                            dich_vu_list: [],
                            ma_voucher: '',
                            tien_giam_gia: 0
                          }
                        });
                      }}
                      className="text-xs font-bold px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Đơn & Thanh Toán
                    </button>
                  </div>
                </div>
                {/* MOBILE CARD LIST CHO CHỦ SÂN (< 768px) */}
                {portalMode === 'CHU_SAN' && (
                  <div className="md:hidden p-3 space-y-3">
                    {filteredBookingList.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 italic text-xs font-medium">
                        🔍 Không tìm thấy đơn đặt sân hoặc giao dịch nào phù hợp với bộ lọc đã chọn.
                      </div>
                    ) : (
                      pagedData.items.map((b) => {
                        const servicesUsed = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
                          ? b.dich_vu_da_dung
                          : (b.chi_tiet_dich_vu && b.chi_tiet_dich_vu.length > 0 ? b.chi_tiet_dich_vu : []);
                        const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
                        const tongTien = Number(b.tong_tien || b.tien_san || 0);
                        const raw = String(b.trang_thai || '').toUpperCase();
                        const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
                        const isChoXacNhan = !isCancelled && (raw === 'CHO_XAC_NHAN' || raw.includes('XAC_NHAN') || (b.ghi_chu && b.ghi_chu.includes('CẢNH BÁO')));
                        const isFullyPaid = !isCancelled && !isChoXacNhan && ((tongTien > 0 && soTienDaTra >= tongTien) || raw === 'DA_THANH_TOAN' || raw === 'HOAN_THANH' || raw.includes('DA_THANH_TOAN') || raw.includes('ĐÃ THANH TOÁN'));
                        const isDeposit = !isCancelled && !isChoXacNhan && !isFullyPaid && ((soTienDaTra > 0 && soTienDaTra < tongTien) || raw === 'DA_COC' || raw.includes('COC') || raw.includes('CỌC'));

                        return (
                          <div
                            key={`m-booking-${b.id}`}
                            className={`rounded-2xl border p-3.5 space-y-2.5 shadow-sm ${
                              isDarkMode ? 'bg-[#070d1e] border-emerald-900/50 text-white' : 'bg-slate-50/70 border-slate-200 text-slate-900'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="font-black text-sm truncate">{b.ten_khach_hang || 'Khách Hàng'}</div>
                                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{b.so_dien_thoai || '—'}</div>
                              </div>
                              {isCancelled ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 shrink-0">Đã hủy</span>
                              ) : isChoXacNhan ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">Chờ xác nhận</span>
                              ) : isFullyPaid ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">Đã thanh toán</span>
                              ) : isDeposit ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/30 shrink-0">Đã cọc</span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">Chưa thanh toán</span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-200 dark:border-emerald-900/30">
                              <div className="space-y-1">
                                <div className="font-bold text-emerald-600 dark:text-emerald-400">⚽ {b.ten_san}</div>
                                <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                  📅 {formatVNDate(b.ngay_da)} • ⏰ {b.gio_bat_dau} - {b.gio_ket_thuc}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono">
                                  {tongTien.toLocaleString('vi-VN')} đ
                                </div>
                                <div className="text-[10px] font-bold text-slate-500">
                                  {b.phuong_thuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản' : 'Tiền mặt'}
                                </div>
                              </div>
                            </div>

                            {servicesUsed.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {servicesUsed.map((dv: any, sIdx: number) => (
                                  <span
                                    key={sIdx}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
                                  >
                                    🥤 {dv.ten_dich_vu} x{dv.so_luong}
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-slate-200 dark:border-emerald-900/30">
                              <button
                                type="button"
                                onClick={() => openEditBooking(b)}
                                className="flex-1 py-2 px-3 rounded-xl bg-slate-200/80 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Sửa / Chi tiết
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDonDatThanhToan(b.id)}
                                className="py-2 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                <div className={`${portalMode === 'CHU_SAN' ? 'hidden md:block ' : ''}overflow-x-auto custom-scrollbar`}>
                  <table className="w-full text-left text-[10px] md:text-xs lg:text-sm min-w-[1050px] border-collapse">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[10px] md:text-xs tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4 whitespace-nowrap">KHÁCH HÀNG / SĐT</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">SÂN BÓNG</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">NGÀY & GIỜ ĐÁ</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">DỊCH VỤ ĐÃ DÙNG</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TỔNG TIỀN</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">PHƯƠNG THỨC</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">GHI CHÚ</th>
                        <th className="p-3 md:p-4 text-right whitespace-nowrap">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                      {filteredBookingList.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-slate-400 italic font-medium">
                            🔍 Không tìm thấy đơn đặt sân hoặc giao dịch nào phù hợp với bộ lọc đã chọn.
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((b) => {
                          const servicesUsed = (b.dich_vu_da_dung && b.dich_vu_da_dung.length > 0)
                            ? b.dich_vu_da_dung
                            : (b.chi_tiet_dich_vu && b.chi_tiet_dich_vu.length > 0 ? b.chi_tiet_dich_vu : []);
                          const totalDvPrice = servicesUsed.reduce((sum: number, item: any) => sum + (Number(item.so_luong || 0) * Number(item.gia_luc_ban || item.don_gia || 0)), 0);

                          return (
                            <tr key={b.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-black text-sm text-[#0f172a] dark:text-white">{b.ten_khach_hang || 'Khách Hàng'}</div>
                                <div className="text-[11px] text-slate-700 dark:text-slate-400 font-medium font-mono mt-0.5">{b.so_dien_thoai}</div>
                              </td>
                              <td className="p-4 whitespace-nowrap font-bold text-[#0f172a] dark:text-white">
                                {b.ten_san}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-bold text-[#0f172a] dark:text-slate-100 flex items-center gap-1.5 text-xs">
                                  <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>{formatVNDate(b.ngay_da)}</span>
                                </div>
                                <div className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-black flex items-center gap-1.5 mt-1 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 rounded-md w-fit border border-emerald-300 dark:border-emerald-500/20">
                                  <Clock className="w-3 h-3 shrink-0" />
                                  <span>{b.gio_bat_dau} - {b.gio_ket_thuc}</span>
                                </div>
                              </td>
                              <td className="p-4 min-w-[200px]">
                                {servicesUsed.length > 0 ? (
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap gap-1">
                                      {servicesUsed.map((dv: any, sIdx: number) => (
                                        <span
                                          key={sIdx}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50"
                                        >
                                          <span>🥤 {dv.ten_dich_vu}</span>
                                          <span className="font-black text-emerald-600 dark:text-emerald-400">x{dv.so_luong}</span>
                                        </span>
                                      ))}
                                    </div>
                                    <div className="text-[10px] font-bold text-slate-700 dark:text-slate-400 font-medium">
                                      Tiền DV: <span className="text-emerald-600 dark:text-emerald-400 font-black">{totalDvPrice.toLocaleString('vi-VN')} đ</span>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic text-[11px]">— Chưa dùng —</span>
                                )}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <div className="font-black text-sm text-emerald-600 dark:text-emerald-400">
                                  {Number(b.tong_tien || b.tien_san || 0).toLocaleString('vi-VN')} đ
                                </div>
                                {b.ma_voucher && (
                                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-300 dark:border-amber-800/60 mt-0.5">
                                    <span>🎟️ {b.ma_voucher}</span>
                                    {Number(b.tien_giam_gia || 0) > 0 && (
                                      <span className="font-mono">(-{Number(b.tien_giam_gia).toLocaleString('vi-VN')}đ)</span>
                                    )}
                                  </div>
                                )}
                                {totalDvPrice > 0 && (
                                  <div className="text-[10px] text-slate-700 dark:text-slate-400 font-medium mt-0.5">
                                    <span>Sân: {Number(b.tien_san || 0).toLocaleString('vi-VN')} đ</span>
                                  </div>
                                )}
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                <span className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${b.phuong_thuc === 'CHUYEN_KHOAN' ? 'bg-blue-500/15 text-blue-500 border border-blue-500/30' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                  }`}>
                                  {b.phuong_thuc === 'CHUYEN_KHOAN' ? 'Chuyển Khoản' : 'Tiền Mặt'}
                                </span>
                              </td>
                              <td className="p-4 whitespace-nowrap">
                                {(() => {
                                  const soTienDaTra = Number(b.so_tien_da_tra || b.tien_coc_da_tra || 0);
                                  const tongTien = Number(b.tong_tien || b.tien_san || 0);
                                  const raw = String(b.trang_thai || '').toUpperCase();

                                  const isCancelled = raw === 'DA_HUY' || raw.includes('HUY') || raw.includes('HỦY');
                                  if (isCancelled) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                        Đã hủy
                                      </span>
                                    );
                                  }

                                  const isChoXacNhan = raw === 'CHO_XAC_NHAN' || raw.includes('XAC_NHAN') || (b.ghi_chu && b.ghi_chu.includes('CẢNH BÁO'));
                                  if (isChoXacNhan) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30" title={b.ghi_chu}>
                                        Chờ xác nhận (Sai ND)
                                      </span>
                                    );
                                  }

                                  const isFullyPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                                    raw === 'DA_THANH_TOAN' ||
                                    raw === 'HOAN_THANH' ||
                                    raw.includes('DA_THANH_TOAN') ||
                                    raw.includes('ĐÃ THANH TOÁN') ||
                                    raw.includes('ĐÃ_THANH_TOÁN');

                                  const isDeposit = !isFullyPaid && (
                                    (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                                    raw === 'DA_COC' ||
                                    raw.includes('COC') ||
                                    raw.includes('CỌC')
                                  );

                                  if (isFullyPaid) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                        Đã thanh toán
                                      </span>
                                    );
                                  }
                                  if (isDeposit) {
                                    return (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/30">
                                        Đã cọc
                                      </span>
                                    );
                                  }
                                  return (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                      Chưa thanh toán
                                    </span>
                                  );
                                })()}
                              </td>
                              <td className="p-4 text-slate-700 dark:text-slate-400 font-medium text-[11px] max-w-[150px] truncate">
                                {b.ghi_chu || '—'}
                              </td>
                              <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                <button
                                  onClick={() => openEditBooking(b)}
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteDonDatThanhToan(b.id)}
                                  className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Xóa
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('DON_DAT_THANH_TOAN', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: LICH_CO_DINH - QUẢN LÝ HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED / RECURRING)
                ================================================================= */}
            {activeTab === 'LICH_CO_DINH' && (() => {
              let rawList = fixedScheduleList || [];
              if (fixedScheduleCourtFilter && fixedScheduleCourtFilter !== 'ALL') {
                rawList = rawList.filter((item) => String(item.ma_san) === fixedScheduleCourtFilter);
              }
              if (fixedScheduleStatusFilter && fixedScheduleStatusFilter !== 'ALL') {
                rawList = rawList.filter((item) => (item.trang_thai || '').toUpperCase() === fixedScheduleStatusFilter);
              }
              if (fixedScheduleSearch.trim()) {
                const q = fixedScheduleSearch.trim().toLowerCase();
                rawList = rawList.filter((item) =>
                  (item.ten_doi_bong || '').toLowerCase().includes(q) ||
                  (item.so_dien_thoai || '').includes(q) ||
                  (item.ten_san || '').toLowerCase().includes(q) ||
                  (item.ghi_chu || '').toLowerCase().includes(q) ||
                  String(item.id).includes(q)
                );
              }

              const pagedData = getPaginatedData(rawList, 'LICH_CO_DINH', 10);

              // Thống kê KPI Lịch cố định
              const totalContracts = (fixedScheduleList || []).length;
              const activeContracts = (fixedScheduleList || []).filter((i) => i.trang_thai === 'DANG_HOAT_DONG').length;
              const totalSessions = (fixedScheduleList || []).reduce((sum, i) => sum + (Number(i.tong_so_buoi) || 0), 0);
              const totalContractValue = (fixedScheduleList || []).reduce((sum, i) => sum + (Number(i.tong_tien) || 0), 0);

              return (
                <div className="space-y-6">
                  {/* 1. KPI WIDGETS TỔNG QUAN LỊCH CỐ ĐỊNH */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng Hợp Đồng</p>
                        <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{totalContracts}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <CalendarClock className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Đang Hiệu Lực</p>
                        <p className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">{activeContracts}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Tổng Số Buổi Đã Sinh</p>
                        <p className="text-xl sm:text-2xl font-black text-amber-500 mt-1">{totalSessions} buổi</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                        <Repeat className="w-5 h-5" />
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl border shadow-md flex items-center justify-between ${
                      isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Doanh Thu Dự Kiến</p>
                        <p className="text-xl sm:text-2xl font-black text-emerald-500 mt-1">{totalContractValue.toLocaleString('vi-VN')} đ</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                        <DollarSign className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  {/* 2. BẢNG DỮ LIỆU HỢP ĐỒNG LỊCH CỐ ĐỊNH */}
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${
                    isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'
                  }`}>
                    {/* Header Bảng & Bộ Lọc Nhanh */}
                    <div className={`px-4 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b ${
                      isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'
                    }`}>
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <h3 className="text-sm sm:text-base font-black flex items-center gap-2 whitespace-nowrap">
                          <CalendarClock className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          Thuê Sân Cố Định (Lịch Tháng)
                        </h3>

                        {(() => {
                          const targetCoSo =
                            activeOwnerCoSo ||
                            ownerCoSoList?.find((c: any) => Number(c.id) === Number(selectedOwnerCoSoId)) ||
                            ownerCoSoList?.[0];
                          const targetCoSoId = Number(targetCoSo?.id || selectedOwnerCoSoId || 0);
                          if (!targetCoSoId) return null;
                          const isEnabled = Number(targetCoSo?.cho_phep_dat_lich_co_dinh ?? 1) === 1;
                          return (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isEnabled}
                              disabled={isTogglingFixedBooking}
                              onClick={() => handleToggleFixedBooking(targetCoSoId, !isEnabled)}
                              title={isEnabled ? 'Nhấn để tắt đặt sân lịch cố định cho cơ sở này' : 'Nhấn để bật đặt sân lịch cố định cho cơ sở này'}
                              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                                isEnabled
                                  ? isDarkMode
                                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                    : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                  : isDarkMode
                                    ? 'bg-slate-800 border-slate-700 text-slate-400'
                                    : 'bg-slate-100 border-slate-300 text-slate-500'
                              }`}
                            >
                              <span
                                className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full transition-colors ${
                                  isEnabled ? 'bg-emerald-500' : 'bg-slate-400 dark:bg-slate-600'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                                    isEnabled ? 'translate-x-4' : 'translate-x-1'
                                  }`}
                                />
                              </span>
                              <span>{isEnabled ? 'Bật đặt lịch cố định' : 'Đã tắt lịch cố định'}</span>
                            </button>
                          );
                        })()}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* Thanh Tìm Kiếm Thu Gọn (Bấm icon mới hiện ô nhập) */}
                        {isFixedSearchOpen || fixedScheduleSearch ? (
                          <div className="relative w-48 sm:w-56">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                              type="text"
                              autoFocus
                              value={fixedScheduleSearch}
                              onChange={(e) => {
                                setFixedScheduleSearch(e.target.value);
                                setTabPage('LICH_CO_DINH', 1);
                              }}
                              onBlur={() => {
                                if (!fixedScheduleSearch.trim()) setIsFixedSearchOpen(false);
                              }}
                              placeholder="Tìm đội bóng, SĐT, sân..."
                              className={`w-full pl-8 pr-7 py-2 rounded-xl text-xs font-semibold outline-none border transition-all ${
                                isDarkMode
                                  ? 'bg-[#070d1e] border-emerald-500 text-emerald-200 placeholder-slate-500'
                                  : 'bg-white border-emerald-500 text-slate-700 shadow-sm placeholder-slate-400'
                              }`}
                            />
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                setFixedScheduleSearch('');
                                setTabPage('LICH_CO_DINH', 1);
                                setIsFixedSearchOpen(false);
                              }}
                              title="Đóng tìm kiếm"
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsFixedSearchOpen(true)}
                            title="Tìm đội bóng, SĐT, sân"
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-300 hover:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-600 shadow-xs hover:border-emerald-500 hover:text-emerald-600'
                            }`}
                          >
                            <Search className="w-4 h-4" />
                          </button>
                        )}

                        {/* Lọc Trạng Thái Hợp Đồng */}
                        <div className="relative min-w-[135px]">
                          <select
                            value={fixedScheduleStatusFilter}
                            onChange={(e) => {
                              setFixedScheduleStatusFilter(e.target.value);
                              setTabPage('LICH_CO_DINH', 1);
                            }}
                            className={`w-full text-xs font-bold pl-3 pr-7 py-2 rounded-xl border transition-all cursor-pointer outline-none appearance-none ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500 focus:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-700 shadow-xs hover:border-emerald-500 focus:border-emerald-500'
                            }`}
                          >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="DANG_HOAT_DONG">Đang hoạt động</option>
                            <option value="TAM_DUNG">Tạm dừng</option>
                            <option value="DA_KET_THUC">Đã kết thúc</option>
                            <option value="DA_HUY">Đã hủy</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                        </div>

                        {/* Lọc Theo Sân Bóng */}
                        <div className="relative min-w-[120px]">
                          <select
                            value={fixedScheduleCourtFilter}
                            onChange={(e) => {
                              setFixedScheduleCourtFilter(e.target.value);
                              setTabPage('LICH_CO_DINH', 1);
                            }}
                            className={`w-full text-xs font-bold pl-3 pr-7 py-2 rounded-xl border transition-all cursor-pointer outline-none appearance-none ${
                              isDarkMode
                                ? 'bg-[#070d1e] border-emerald-900/60 text-emerald-200 hover:border-emerald-500 focus:border-emerald-500'
                                : 'bg-white border-slate-300 text-slate-700 shadow-xs hover:border-emerald-500 focus:border-emerald-500'
                            }`}
                          >
                            <option value="ALL">Tất cả sân</option>
                            {courtList.map((c) => (
                              <option key={c.id} value={String(c.id)}>
                                {c.ten_san}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                        </div>

                        {/* Nút Thêm Lịch Cố Định Mới (Chỉ hiện dấu +) */}
                        <button
                          type="button"
                          onClick={handleOpenAddFixedScheduleModal}
                          title="Thêm Lịch Cố Định"
                          aria-label="Thêm Lịch Cố Định"
                          className="w-9 h-9 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-black flex items-center justify-center shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                        </button>
                      </div>
                    </div>

                    {/* Danh Sách Hợp Đồng Cố Định */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={`border-b text-[10px] md:text-xs font-black uppercase tracking-wider ${
                            isDarkMode ? 'border-emerald-900/30 bg-[#070d1e] text-emerald-400' : 'border-slate-200 bg-slate-100 text-slate-700'
                          }`}>
                            <th className="p-3 md:p-4 whitespace-nowrap">MÃ HĐ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">ĐỘI BÓNG / LIÊN HỆ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">SÂN BÓNG</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">THỨ ĐÁ TRONG TUẦN</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">GIỜ ĐÁ</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">THỜI HẠN</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TIẾN ĐỘ BUỔI</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TỔNG TIỀN / CỌC</th>
                            <th className="p-3 md:p-4 whitespace-nowrap">TRẠNG THÁI</th>
                            <th className={`p-3 md:p-4 text-center whitespace-nowrap sticky right-0 z-10 ${
                              isDarkMode ? 'bg-[#070d1e] text-emerald-400' : 'bg-slate-100 text-slate-700'
                            }`}>THAO TÁC</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                          {pagedData.items.length === 0 ? (
                            <tr>
                              <td colSpan={10} className="p-8 text-center text-slate-400 italic font-medium">
                                Không tìm thấy lịch cố định nào phù hợp với bộ lọc!
                              </td>
                            </tr>
                          ) : (
                            pagedData.items.map((lcd: any) => {
                              const daysList = (lcd.cac_thu_trong_tuan || '').split(',').map((d: string) => d.trim());
                              const isPaused = lcd.trang_thai === 'TAM_DUNG';
                              const isCancelled = lcd.trang_thai === 'DA_HUY';
                              const isCompleted = lcd.trang_thai === 'DA_KET_THUC';

                              const daDa = Number(lcd.so_buoi_da_da || 0);
                              const tongBuoi = Number(lcd.tong_so_buoi || 1);
                              const progressPercent = Math.min(100, Math.round((daDa / tongBuoi) * 100));

                              return (
                                <tr key={lcd.id} className={isDarkMode ? 'hover:bg-slate-800/30 transition-colors' : 'hover:bg-slate-50 transition-colors'}>
                                  <td className="p-3 md:p-4 font-mono font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                                    #LCD{lcd.id}
                                  </td>
                                  <td className="p-3 md:p-4">
                                    <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                                      {lcd.ten_doi_bong}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                                      <Phone className="w-3 h-3 text-emerald-500" />
                                      {lcd.so_dien_thoai}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="font-bold text-slate-900 dark:text-emerald-300">
                                      {lcd.ten_san || `Sân #${lcd.ma_san}`}
                                    </div>
                                    {lcd.ten_loai_san && (
                                      <span className="text-[10px] text-slate-400 font-semibold">
                                        {lcd.ten_loai_san}
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-3 md:p-4">
                                    <div className="flex items-center gap-1 flex-wrap max-w-[160px]">
                                      {daysList.map((d: string) => {
                                        const label = d === 'CN' || d === '8' || d === '1' ? 'CN' : `T${d}`;
                                        return (
                                          <span
                                            key={d}
                                            className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30"
                                          >
                                            {label}
                                          </span>
                                        );
                                      })}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 font-mono font-bold whitespace-nowrap">
                                    {lcd.gio_bat_dau} - {lcd.gio_ket_thuc}
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap text-[11px]">
                                    <div className="font-semibold text-slate-700 dark:text-slate-300">
                                      {lcd.tu_ngay ? new Date(lcd.tu_ngay).toLocaleDateString('vi-VN') : '—'}
                                    </div>
                                    <div className="text-slate-400 font-medium">
                                      đến {lcd.den_ngay ? new Date(lcd.den_ngay).toLocaleDateString('vi-VN') : '—'}
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                                      <span>Đã đá {daDa}/{tongBuoi}</span>
                                      <span className="text-slate-400">{progressPercent}%</span>
                                    </div>
                                    <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                                        style={{ width: `${progressPercent}%` }}
                                      />
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    <div className="font-black text-emerald-600 dark:text-emerald-400">
                                      {Number(lcd.tong_tien || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                    <div className="text-[10px] font-semibold text-slate-400">
                                      Cọc: {Number(lcd.tien_coc || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                  </td>
                                  <td className="p-3 md:p-4 whitespace-nowrap">
                                    {isCancelled ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                        Đã hủy
                                      </span>
                                    ) : isCompleted ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30">
                                        Đã kết thúc
                                      </span>
                                    ) : isPaused ? (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                        Tạm dừng
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                        Đang hiệu lực
                                      </span>
                                    )}
                                  </td>
                                  <td className={`p-3 md:p-4 text-center space-x-1.5 whitespace-nowrap sticky right-0 z-10 ${
                                    isDarkMode ? 'bg-[#0b132b]/95' : 'bg-white/95'
                                  } backdrop-blur-xs shadow-[-6px_0_12px_-4px_rgba(0,0,0,0.15)]`}>
                                    {/* Xem danh sách buổi đá */}
                                    <button
                                      type="button"
                                      onClick={() => handleViewScheduleSessions(lcd)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Xem danh sách các buổi thi đấu đã sinh"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Buổi Đá</span>
                                    </button>

                                    {/* Sửa hợp đồng */}
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditFixedSchedule(lcd)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/60 dark:hover:bg-sky-900 text-sky-700 dark:text-sky-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Chỉnh sửa thông tin hợp đồng"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Sửa</span>
                                    </button>

                                    {/* Bật / Tắt trạng thái */}
                                    {!isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleStatusFixedSchedule(lcd.id, lcd.trang_thai)}
                                        className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                          isPaused
                                            ? 'bg-teal-100 hover:bg-teal-200 dark:bg-teal-950/60 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300'
                                            : 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900 text-amber-700 dark:text-amber-300'
                                        }`}
                                        title={isPaused ? 'Kích hoạt lại hợp đồng' : 'Tạm dừng hợp đồng'}
                                      >
                                        <Repeat className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">{isPaused ? 'Kích Hoạt' : 'Tạm Dừng'}</span>
                                      </button>
                                    )}

                                    {/* Hủy hợp đồng */}
                                    {!isCancelled && (
                                      <button
                                        type="button"
                                        onClick={() => handleCancelFixedSchedule(lcd.id, lcd.ten_doi_bong)}
                                        className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900 text-amber-700 dark:text-amber-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                        title="Hủy hợp đồng và giải phóng các ca đá tương lai"
                                      >
                                        <XCircle className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Hủy HĐ</span>
                                      </button>
                                    )}

                                    {/* Xóa vĩnh viễn */}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteFixedSchedulePermanent(lcd.id, lcd.ten_doi_bong)}
                                      className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900 text-rose-700 dark:text-rose-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                                      title="Xóa vĩnh viễn hợp đồng khỏi hệ thống"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Xóa</span>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Phân Trang Cho Bảng Lịch Cố Định */}
                    <TablePagination
                      currentPage={pagedData.currentPage}
                      totalItems={pagedData.totalItems}
                      pageSize={10}
                      onPageChange={(p) => setTabPage('LICH_CO_DINH', p)}
                      isDarkMode={isDarkMode}
                    />
                  </div>
                </div>
              );
            })()}

            {/* =================================================================
                TAB: HOAN_TIEN - HỦY SÂN VÀ ĐỔI SÂN (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'HOAN_TIEN' && (() => {
              const pagedData = getPaginatedData(refundList, 'HOAN_TIEN', 10);
              const filteredExchanges = exchangeList.filter((e) => {
                if (!exchangeSearch.trim()) return true;
                const q = exchangeSearch.toLowerCase();
                return (
                  (e.ten_khach_hang && e.ten_khach_hang.toLowerCase().includes(q)) ||
                  (e.so_dien_thoai && e.so_dien_thoai.includes(q)) ||
                  (e.ma_don_dat && String(e.ma_don_dat).includes(q)) ||
                  (e.ten_san_cu && e.ten_san_cu.toLowerCase().includes(q)) ||
                  (e.ten_san_moi && e.ten_san_moi.toLowerCase().includes(q)) ||
                  (e.ly_do_doi && e.ly_do_doi.toLowerCase().includes(q))
                );
              });
              const pagedExchange = getPaginatedData(filteredExchanges, 'DOI_SAN', 10);

              return (
                <div className="space-y-4">
                  {/* Thanh Chuyển Đổi Tab Con: Đơn Hủy Sân vs Lịch Sử Đổi Sân */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setCancelExchangeSubTab('HUY_SAN')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        cancelExchangeSubTab === 'HUY_SAN'
                          ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 ring-2 ring-rose-500/50'
                          : isDarkMode
                          ? 'bg-[#101c3d] text-slate-400 hover:text-white border border-emerald-900/40'
                          : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                      }`}
                    >
                      <RefreshCw className="w-4 h-4 text-rose-300" />
                      <span>Đơn Hủy Sân & Hoàn Tiền</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/20 font-mono font-bold">
                        {refundList.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setCancelExchangeSubTab('DOI_SAN')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                        cancelExchangeSubTab === 'DOI_SAN'
                          ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-500/50'
                          : isDarkMode
                          ? 'bg-[#101c3d] text-slate-400 hover:text-white border border-emerald-900/40'
                          : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-300'
                      }`}
                    >
                      <ArrowLeftRight className="w-4 h-4 text-emerald-300" />
                      <span>Lịch Sử Đổi Sân & Dời Giờ</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/20 font-mono font-bold">
                        {exchangeList.length}
                      </span>
                    </button>
                  </div>

                  {/* SUBTAB 1: ĐƠN HỦY SÂN & HOÀN TIỀN */}
                  {cancelExchangeSubTab === 'HUY_SAN' && (
                    <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                      <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                        <div>
                          <h3 className="text-base font-black flex items-center gap-2">
                            <RefreshCw className="w-5 h-5 text-rose-500" /> Bảng Lịch Sử Hoàn Tiền Khi Hủy Sân
                          </h3>
                        </div>
                        <button
                          onClick={() => {
                            setRefundSelectedCustomerPhone('');
                            setRefundIsChoosingCustomer(true);
                            setRefundIsChoosingOrder(false);
                            setRefundCustomerSearch('');
                            setRefundModal({
                              isOpen: true,
                              mode: 'ADD',
                              data: { ty_le_hoan: 100, ly_do_huy: 'Báo hủy trước 24h theo quy định' }
                            });
                          }}
                          className="px-4 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" /> Thêm Phiếu Hoàn
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[750px]">
                          <thead>
                            <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                              <th className="p-4">ĐƠN / KHÁCH HÀNG</th>
                              <th className="p-4">TIỀN HOÀN</th>
                              <th className="p-4">TỶ LỆ</th>
                              <th className="p-4">THÔNG TIN NHẬN TIỀN</th>
                              <th className="p-4">TRẠNG THÁI</th>
                              <th className="p-4">LÝ DO HỦY</th>
                              <th className="p-4">NGÀY TẠO</th>
                              <th className="p-4 text-right">THAO TÁC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                            {pagedData.items.map((h) => (
                              <tr key={h.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                                <td className="p-4 font-black">
                                  <div>{h.ten_khach_hang || 'Khách Đặt'}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    Đơn #{h.ma_don_dat} {h.ten_san ? `• ${h.ten_san}` : ''}
                                  </div>
                                  {h.so_dien_thoai && (
                                    <div className="text-[10px] text-slate-400 font-mono">{h.so_dien_thoai}</div>
                                  )}
                                </td>
                                <td className="p-4 font-black text-rose-600 dark:text-rose-400 text-sm">
                                  {Number(h.so_tien_hoan).toLocaleString('vi-VN')} đ
                                </td>
                                <td className="p-4 font-black">
                                  <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-500">{h.ty_le_hoan}%</span>
                                </td>
                                <td className="p-4">
                                  {h.so_tai_khoan ? (
                                    <div className="space-y-0.5">
                                      <div className="font-mono font-bold text-cyan-500">{h.so_tai_khoan}</div>
                                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">{h.ten_ngan_hang}</div>
                                      {h.ten_chu_tai_khoan && (
                                        <div className="text-[10px] text-slate-400 uppercase font-bold">{h.ten_chu_tai_khoan}</div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 italic">Chưa có STK</span>
                                  )}
                                </td>
                                <td className="p-4">
                                  {h.trang_thai_hoan === 'DA_HOAN' ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                      <Check className="w-3 h-3" /> Đã hoàn tiền
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30 animate-pulse">
                                      <Clock className="w-3 h-3" /> Chờ chuyển tiền
                                    </span>
                                  )}
                                </td>
                                <td className="p-4 text-slate-600 dark:text-slate-300">{h.ly_do_huy}</td>
                                <td className="p-4 font-mono text-slate-600 dark:text-slate-300 font-bold">{formatVNDate(h.ngay_hoan)}</td>
                                <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                  {h.trang_thai_hoan !== 'DA_HOAN' && Number(h.so_tien_hoan) > 0 && h.so_tai_khoan && h.so_tai_khoan !== 'TIEN_MAT' && (
                                    <button
                                      onClick={() => setAdminRefundQRModal(h)}
                                      className="p-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-400 border border-cyan-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Mở mã VietQR chuyển khoản nhanh cho khách"
                                    >
                                      <QrCode className="w-3.5 h-3.5" /> VietQR
                                    </button>
                                  )}
                                  {h.trang_thai_hoan !== 'DA_HOAN' && (
                                    <button
                                      onClick={() => handleConfirmRefundPaid(h)}
                                      className="p-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Xác nhận đã chuyển khoản hoàn tất"
                                    >
                                      <Check className="w-3.5 h-3.5" /> Đã chuyển
                                    </button>
                                  )}
                                  {h.trang_thai_hoan === 'DA_HOAN' && (
                                    <button
                                      onClick={() => handleOpenRevertModal(h)}
                                      className="p-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm"
                                      title="Hoàn tác về trạng thái Chờ chuyển tiền nếu Quản lý bấm nhầm hoặc chưa thực chuyển"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" /> Hoàn tác
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setRefundModal({ isOpen: true, mode: 'EDIT', data: h })}
                                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" /> Sửa
                                  </button>
                                  <button
                                    onClick={() => handleDeleteRefund(h.id)}
                                    className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <TablePagination
                        currentPage={pagedData.currentPage}
                        totalItems={pagedData.totalItems}
                        pageSize={10}
                        onPageChange={(p) => setTabPage('HOAN_TIEN', p)}
                        isDarkMode={isDarkMode}
                      />
                    </div>
                  )}

                  {/* SUBTAB 2: LỊCH SỬ ĐỔI SÂN & DỜI GIỜ (CÓ ĐỦ THÊM SỬA XÓA) */}
                  {cancelExchangeSubTab === 'DOI_SAN' && (
                    <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                      <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                        <div>
                          <h3 className="text-base font-black flex items-center gap-2">
                            <ArrowLeftRight className="w-5 h-5 text-emerald-500" /> Bảng Lịch Sử Đổi Sân & Dời Giờ Thi Đấu
                          </h3>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={exchangeSearch}
                              onChange={(e) => setExchangeSearch(e.target.value)}
                              placeholder="Tìm khách, sân, đơn..."
                              className={`pl-8 pr-3 py-2 rounded-xl text-xs font-medium border ${
                                isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                              }`}
                            />
                          </div>
                          <button
                            onClick={() => {
                              const firstBooking = bookingList[0];
                              setExchangeModal({
                                isOpen: true,
                                mode: 'ADD',
                                data: {
                                  ma_don_dat: firstBooking?.id || 101,
                                  ma_san_cu: firstBooking?.ma_san || 1,
                                  ma_san_moi: courtList[0]?.id || 1,
                                  ngay_da_cu: firstBooking?.ngay_da ? String(firstBooking.ngay_da).split('T')[0] : '',
                                  gio_bat_dau_cu: firstBooking?.gio_bat_dau ? String(firstBooking.gio_bat_dau).substring(0, 5) : '17:00',
                                  gio_ket_thuc_cu: firstBooking?.gio_ket_thuc ? String(firstBooking.gio_ket_thuc).substring(0, 5) : '18:30',
                                  ngay_da_moi: new Date().toISOString().split('T')[0],
                                  gio_bat_dau_moi: '17:00',
                                  gio_ket_thuc_moi: '18:30',
                                  tien_san_cu: Number(firstBooking?.tien_san || firstBooking?.tong_tien || 0),
                                  tien_san_moi: Number(courtList[0]?.don_gia_phut ? courtList[0].don_gia_phut * 60 : 0),
                                  tien_chenh_lech: 0,
                                  hinh_thuc_xu_ly: 'NHAN_TAI_QUAY',
                                  ly_do_doi: 'Khách yêu cầu đổi sân / dời giờ'
                                }
                              });
                            }}
                            className="px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                          >
                            <Plus className="w-4 h-4 stroke-[3]" /> Thêm Đơn Đổi Sân
                          </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[900px]">
                          <thead>
                            <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                              <th className="p-4">ĐƠN / KHÁCH HÀNG</th>
                              <th className="p-4">SÂN CŨ ➔ SÂN MỚI</th>
                              <th className="p-4">NGÀY & THỜI GIAN SỬ DỤNG</th>
                              <th className="p-4">TIỀN SÂN & CHÊNH LỆCH</th>
                              <th className="p-4">XỬ LÝ CHÊNH LỆCH</th>
                              <th className="p-4">LÝ DO ĐỔI</th>
                              <th className="p-4">NGÀY ĐỔI</th>
                              <th className="p-4 text-right">THAO TÁC</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                            {pagedExchange.items.length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                                  Chưa có bản ghi đổi sân nào. Bấm nút "+ Thêm Đơn Đổi Sân" để tạo mới.
                                </td>
                              </tr>
                            ) : (
                              pagedExchange.items.map((ex) => (
                                <tr key={ex.id} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                                  <td className="p-4 font-black">
                                    <div className="text-sm">{ex.ten_khach_hang || 'Khách đặt'}</div>
                                    <div className="text-[11px] text-slate-500 font-mono">
                                      Đơn #{ex.ma_don_dat} • Ghi nhận #{ex.id}
                                    </div>
                                    {ex.so_dien_thoai && (
                                      <div className="text-[10px] text-slate-400 font-mono">{ex.so_dien_thoai}</div>
                                    )}
                                  </td>
                                  <td className="p-4">
                                    <div className="flex items-center gap-1.5 font-bold">
                                      <span className="text-slate-400 line-through">{ex.ten_san_cu || `Sân ${ex.ma_san_cu}`}</span>
                                      <span className="text-emerald-500">➔</span>
                                      <span className="text-emerald-400">{ex.ten_san_moi || `Sân ${ex.ma_san_moi}`}</span>
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div className="text-[11px] text-slate-400 line-through">
                                      {formatVNDate(ex.ngay_da_cu)} ({formatTimeSlot(ex.gio_bat_dau_cu)} - {formatTimeSlot(ex.gio_ket_thuc_cu)})
                                    </div>
                                    <div className="text-xs font-bold text-emerald-400 mt-0.5">
                                      {formatVNDate(ex.ngay_da_moi)} ({formatTimeSlot(ex.gio_bat_dau_moi)} - {formatTimeSlot(ex.gio_ket_thuc_moi)})
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div className="text-[11px] text-slate-400">
                                      Cũ: {Number(ex.tien_san_cu || 0).toLocaleString('vi-VN')} đ ➔ Mới: {Number(ex.tien_san_moi || 0).toLocaleString('vi-VN')} đ
                                    </div>
                                    <div className="mt-1">
                                      {Number(ex.tien_chenh_lech) > 0 ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/15 text-amber-500 border border-amber-500/30">
                                          +{Number(ex.tien_chenh_lech).toLocaleString('vi-VN')} đ (Bù thêm)
                                        </span>
                                      ) : Number(ex.tien_chenh_lech) < 0 ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                                          -{Number(Math.abs(ex.tien_chenh_lech || 0)).toLocaleString('vi-VN')} đ (Hoàn thừa)
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-slate-500/15 text-slate-400 border border-slate-500/30">
                                          0 đ (Cùng giá)
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-4">
                                    <div>
                                      {ex.hinh_thuc_xu_ly === 'HOAN_TIEN_NGAN_HANG' ? (
                                        <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-400 font-bold text-[11px]">
                                          🏦 Chuyển khoản ngân hàng
                                        </span>
                                      ) : ex.hinh_thuc_xu_ly === 'THANH_TOAN_BU' ? (
                                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-bold text-[11px]">
                                          💳 Thanh toán bù trên web
                                        </span>
                                      ) : ex.hinh_thuc_xu_ly === 'KHONG_DOI_TIEN' ? (
                                        <span className="px-2 py-0.5 rounded bg-slate-500/15 text-slate-400 font-bold text-[11px]">
                                          ⚖️ Bằng giá không đổi tiền
                                        </span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold text-[11px]">
                                          💵 Tại quầy
                                        </span>
                                      )}
                                    </div>
                                    {ex.so_tai_khoan_nhan && (
                                      <div className="mt-1 space-y-0.5 text-[11px]">
                                        <div className="font-mono font-bold text-cyan-400">{ex.so_tai_khoan_nhan}</div>
                                        <div className="text-slate-400">{ex.ngan_hang_nhan} {ex.ten_chu_tai_khoan ? `• ${ex.ten_chu_tai_khoan}` : ''}</div>
                                      </div>
                                    )}
                                  </td>
                                  <td className="p-4 text-slate-600 dark:text-slate-300 max-w-[200px]">
                                    <div className="line-clamp-2" title={ex.ly_do_doi}>{ex.ly_do_doi || '---'}</div>
                                    {ex.ghi_chu && <div className="text-[10px] text-slate-500 italic mt-0.5">{ex.ghi_chu}</div>}
                                  </td>
                                  <td className="p-4">
                                    <div className="font-mono font-bold text-slate-600 dark:text-slate-300">
                                      {formatVNDate(ex.ngay_doi)}
                                    </div>
                                  </td>
                                  <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                    <button
                                      onClick={() => setExchangeModal({ isOpen: true, mode: 'EDIT', data: ex })}
                                      className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" /> Sửa
                                    </button>
                                    <button
                                      onClick={() => handleDeleteExchangeOrder(ex.id, `Đơn #${ex.ma_don_dat}`)}
                                      className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Xóa
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      <TablePagination
                        currentPage={pagedExchange.currentPage}
                        totalItems={pagedExchange.totalItems}
                        pageSize={10}
                        onPageChange={(p) => setTabPage('DOI_SAN', p)}
                        isDarkMode={isDarkMode}
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            {/* =================================================================
                TAB: KHUNG_GIO - BẢNG KHUNG GIỜ (CHỈ ADMIN SÀN QUẢN LÝ)
                ================================================================= */}
            {activeTab === 'KHUNG_GIO' && portalMode === 'ADMIN' && (() => {
              const pagedData = getPaginatedData(khungGioList, 'KHUNG_GIO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      Bảng Khung Giờ Hoạt Động
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetKhungGio}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-black bg-slate-700 hover:bg-slate-600 text-slate-100 shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Nạp Mặc Định (27 Mốc)
                    </button>
                    <button
                      type="button"
                      onClick={() => setKhungGioModal({
                        isOpen: true,
                        mode: 'ADD',
                        data: {
                          gio_bat_dau: '19:30',
                          gio_ket_thuc: '20:00',
                          nhan_hien_thi: '19h30',
                          thu_tu: (khungGioList.length || 27) + 1,
                          trang_thai: true
                        }
                      })}
                      className="px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Khung Giờ
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">NHÃN HIỂN THỊ</th>
                        <th className="p-4">GIỜ BẮT ĐẦU</th>
                        <th className="p-4">GIỜ KẾT THÚC</th>
                        <th className="p-4">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((k, index) => (
                        <tr key={k.id || index} className={isDarkMode ? 'hover:bg-emerald-950/20' : 'hover:bg-slate-50'}>
                          <td className="p-4">
                            <span className="font-black text-sm text-emerald-600 dark:text-emerald-400 font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                              {k.nhan_hien_thi}
                            </span>
                          </td>
                          <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">{k.gio_bat_dau}</td>
                          <td className="p-4 font-mono font-bold text-slate-900 dark:text-slate-100 text-sm">{k.gio_ket_thuc}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${k.trang_thai !== false ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-gray-500/20 text-gray-400'
                              }`}>
                              {k.trang_thai !== false ? '● Đang Sử Dụng' : '○ Tạm Khóa'}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => setKhungGioModal({ isOpen: true, mode: 'EDIT', data: k })}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Sửa
                            </button>
                            <button
                              onClick={() => handleDeleteKhungGio(k.id)}
                              className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('KHUNG_GIO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

    </>
  );
}
