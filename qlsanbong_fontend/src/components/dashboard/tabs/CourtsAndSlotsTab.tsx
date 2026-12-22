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
const LocationPickerMap = dynamic(() => import('../../LocationPickerMap'), { ssr: false });
import SoccerLoader from '../../SoccerLoader';
import { AuthUser } from '../../../pages/Login/login';
import { contentService, BannerItem, LienHePayload, LoaiTinTuc, TinTucItem, AboutUsData, VoucherAdminItem } from '../../../services/contentService';
import SwaggerApiDocs from '../../SwaggerApiDocs';
import SoccerBallIcon from '../SoccerBallIcon';
import TablePagination from '../TablePagination';
import AdminActionMenu from '../AdminActionMenu';
import type { DashboardCtx } from '../../../hooks/useDashboardWorkspace';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../../../types/dashboard';

export default function CourtsAndSlotsTab({ ctx }: { ctx: DashboardCtx }) {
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
    activeOwnerCanAddCourt,
    loadAllDataFromBackend
  } = ctx;

  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    cho_phep_huy_san: true,
    cho_phep_doi_san: true,
    gio_huy_hoan_100: '5',
    ty_le_hoan_som: '100',
    gio_huy_hoan_mot_phan: '1',
    ty_le_hoan_muon: '50',
    phut_toi_thieu_doi_san: '30',
    so_lan_doi_toi_da: '1',
    chinh_sach_huy_doi: ''
  });

  const getCurrentFacilityPolicy = (cs: any) => ({
    cho_phep_huy_san: cs?.cho_phep_huy_san === undefined ? true : Boolean(Number(cs.cho_phep_huy_san)),
    cho_phep_doi_san: cs?.cho_phep_doi_san === undefined ? true : Boolean(Number(cs.cho_phep_doi_san)),
    gio_huy_hoan_100: String(cs?.gio_huy_hoan_100 ?? 5),
    ty_le_hoan_som: String(cs?.ty_le_hoan_som ?? 100),
    gio_huy_hoan_mot_phan: String(cs?.gio_huy_hoan_mot_phan ?? 1),
    ty_le_hoan_muon: String(cs?.ty_le_hoan_muon ?? 50),
    phut_toi_thieu_doi_san: String(cs?.phut_toi_thieu_doi_san ?? 30),
    so_lan_doi_toi_da: String(cs?.so_lan_doi_toi_da ?? 1),
    chinh_sach_huy_doi: String(cs?.chinh_sach_huy_doi || '')
  });

  const saveFacilityPolicy = async (payload: typeof policyForm, successMsg: string) => {
    if (!activeOwnerCoSo?.id || isSavingPolicy) return;
    setIsSavingPolicy(true);
    try {
      const normalizedPayload = {
        ...payload,
        gio_huy_hoan_100: payload.gio_huy_hoan_100 === '' ? 0 : Math.max(0, Number(payload.gio_huy_hoan_100)),
        ty_le_hoan_som: payload.ty_le_hoan_som === '' ? 0 : Math.min(100, Math.max(0, Number(payload.ty_le_hoan_som))),
        gio_huy_hoan_mot_phan: payload.gio_huy_hoan_mot_phan === '' ? 0 : Math.max(0, Number(payload.gio_huy_hoan_mot_phan)),
        ty_le_hoan_muon: payload.ty_le_hoan_muon === '' ? 0 : Math.min(100, Math.max(0, Number(payload.ty_le_hoan_muon))),
        phut_toi_thieu_doi_san: payload.phut_toi_thieu_doi_san === '' ? 0 : Math.max(0, Number(payload.phut_toi_thieu_doi_san)),
        so_lan_doi_toi_da: payload.so_lan_doi_toi_da === '' ? 1 : Math.max(1, Number(payload.so_lan_doi_toi_da)),
      };
      const res = await fetch(`${API_BASE}/co-so/${activeOwnerCoSo.id}/chinh-sach-huy-doi`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(normalizedPayload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể cập nhật chính sách cơ sở!' });
        return;
      }
      setToastMessage({ type: 'success', message: successMsg });
      setIsPolicyModalOpen(false);
      await loadAllDataFromBackend(true, activeOwnerCoSo.id);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối khi cập nhật chính sách!' });
    } finally {
      setIsSavingPolicy(false);
    }
  };

  return (
    <>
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
                        {portalMode !== 'CHU_SAN' && <th className="p-4 w-20">HÌNH ẢNH</th>}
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
                          <td colSpan={portalMode === 'CHU_SAN' ? 5 : 6} className="p-8 text-center">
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
                          {portalMode !== 'CHU_SAN' && (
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
                          )}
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
                          <td className="p-4 text-right whitespace-nowrap">
                            <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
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
                            </AdminActionMenu>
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
                              <td className="p-4 text-right">
                                <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
                                <button onClick={() => setLoaiSanModal({ isOpen: true, mode: 'EDIT', data: l })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1" title="Sửa loại sân"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                                <button onClick={() => handleDeleteLoaiSan(l.id, l.ten_loai)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1" title="Xóa loại sân"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
                                </AdminActionMenu>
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
                          <td className="p-4 text-right whitespace-nowrap">
                            <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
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
                            </AdminActionMenu>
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
