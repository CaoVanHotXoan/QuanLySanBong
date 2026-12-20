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
import AdminActionMenu from '../AdminActionMenu';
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

export default function AdminFacilitiesTab({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    portalMode,
    activeTab,
    setActiveTab,
    adminSanStats,
    adminChuSanList,
    adminYeuCauChuSan,
    adminYeuCauDatHo,
    adminFacilityLocations,
    isLoadingAdminFacilityList,
    facilitySearch,
    setFacilitySearch,
    isFacilitySearchExpanded,
    setIsFacilitySearchExpanded,
    facilityTypeFilter,
    setFacilityTypeFilter,
    facilityStatusFilter,
    setFacilityStatusFilter,
    facilityOnlineFilter,
    setFacilityOnlineFilter,
    facilityPage,
    setFacilityPage,
    facilityEditModal,
    setFacilityEditModal,
    facilityCoordinateModal,
    setFacilityCoordinateModal,
    ownerApprovalModal,
    setOwnerApprovalModal,
    ownerEditModal,
    setOwnerEditModal,
    partnerActionsMenu,
    claimEditModal,
    setClaimEditModal,
    goiDichVuList,
    adminCoSoPackages,
    adminAvailablePartnerFacilities,
    isLoadingPartnerFacilities,
    partnerFacilitiesLoadError,
    packageSearch,
    setPackageSearch,
    isOwnerRequestsModalOpen,
    setIsOwnerRequestsModalOpen,
    ownerRequestsFilter,
    setOwnerRequestsFilter,
    ownerRequestsSearch,
    setOwnerRequestsSearch,
    partnerFacilitySportFilter,
    setPartnerFacilitySportFilter,
    partnerFacilityProvinceFilter,
    setPartnerFacilityProvinceFilter,
    claimSelectedPackages,
    setClaimSelectedPackages,
    editGoiModal,
    setEditGoiModal,
    deleteGoiModal,
    setDeleteGoiModal,
    assignCoSoPackageModal,
    setAssignCoSoPackageModal,
    bookingList,
    partnerFacilityDropdownRef,
    handleSaveGoiDichVu,
    handleDeleteGoiDichVu,
    handleAssignCoSoPackage,
    handleApproveClaimOwner,
    handleApproveNewFacility,
    submitOwnerApproval,
    saveOwnerClaim,
    deleteOwnerClaim,
    deleteOwnerAccount,
    deactivateFacility,
    permanentlyDeleteFacility,
    clearPartnerActionsCloseTimer,
    openPartnerActionsMenu,
    closePartnerActionsMenuSoon,
    closePartnerActionsMenu,
    saveOwnerAccount,
    handleUpdateConciergeRequest,
    handleCreateBookingFromConciergeRequest,
    handleSaveAdminFacilityCoordinates,
    openAdminFacilityForm,
    updateAdminFacilityField,
    handleSaveAdminFacility,
    pendingConciergeRequestCount,
    boundarySyncStatus,
    isSyncingBoundaries,
    handleSyncBoundariesNow,
    handleUpdateBoundarySyncConfig,
    setToastMessage,
    loadAllDataFromBackend
  } = ctx;

  const [rejectConciergeModal, setRejectConciergeModal] = useState<{
    isOpen: boolean;
    item: any | null;
    reason: string;
    isSubmitting: boolean;
  }>({ isOpen: false, item: null, reason: '', isSubmitting: false });
  const [deleteConciergeModal, setDeleteConciergeModal] = useState<{
    isOpen: boolean;
    item: any | null;
    isSubmitting: boolean;
  }>({ isOpen: false, item: null, isSubmitting: false });
  const [busyConciergeId, setBusyConciergeId] = useState<number | null>(null);
  const [partnerPackageFilter, setPartnerPackageFilter] = useState<string>('ALL');
  const [partnerCurrentPage, setPartnerCurrentPage] = useState<number>(1);
  const PARTNER_PAGE_SIZE = 6;

  useEffect(() => {
    setPartnerCurrentPage(1);
  }, [packageSearch, partnerPackageFilter]);

  const handleToggleConciergeFacilityVisibility = async (yc: any) => {
    if (!yc?.ma_co_so || busyConciergeId === yc.id) return;
    const isCurrentlyVisible = (yc as any).trang_thai_co_so === undefined ? true : Boolean(Number((yc as any).trang_thai_co_so));
    const nextVisible = !isCurrentlyVisible;
    setBusyConciergeId(yc.id);
    try {
      const res = await fetch(`${API_BASE}/co-so/${yc.ma_co_so}/trang-thai-hien-thi`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ trang_thai: nextVisible ? 1 : 0 })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể cập nhật hiển thị cơ sở!' });
        return;
      }
      setToastMessage({ type: 'success', message: json.message || (nextVisible ? 'Đã bật hiển thị cơ sở trên web!' : 'Đã ẩn cơ sở khỏi web!') });
      await loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối máy chủ!' });
    } finally {
      setBusyConciergeId(null);
    }
  };

  const handleConfirmDeleteConciergeRequest = async () => {
    const yc = deleteConciergeModal.item;
    if (!yc?.id || deleteConciergeModal.isSubmitting) return;
    setDeleteConciergeModal((p) => ({ ...p, isSubmitting: true }));
    setBusyConciergeId(yc.id);
    try {
      const res = await fetch(`${API_BASE}/co-so/yeu-cau-dat-ho/${yc.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể xóa yêu cầu đặt hộ!' });
        return;
      }
      setToastMessage({ type: 'success', message: '🗑️ Đã xóa yêu cầu đặt hộ!' });
      setDeleteConciergeModal({ isOpen: false, item: null, isSubmitting: false });
      await loadAllDataFromBackend(false);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối máy chủ!' });
    } finally {
      setBusyConciergeId(null);
      setDeleteConciergeModal((p) => ({ ...p, isSubmitting: false }));
    }
  };

  const [facilityProvinceFilter, setFacilityProvinceFilter] = useState<string>('ALL');
  const [modalProvinceOptions, setModalProvinceOptions] = useState<string[]>([]);
  const [modalWardOptions, setModalWardOptions] = useState<string[]>([]);
  const [isLoadingModalWards, setIsLoadingModalWards] = useState<boolean>(false);
  const [isModalProvinceOpen, setIsModalProvinceOpen] = useState<boolean>(false);
  const [isModalWardOpen, setIsModalWardOpen] = useState<boolean>(false);
  const [modalProvinceSearch, setModalProvinceSearch] = useState<string>('');
  const [modalWardSearch, setModalWardSearch] = useState<string>('');

  const modalSelectedProvince = facilityEditModal.facility?.tinh_thanh || '';

  useEffect(() => {
    if (!facilityEditModal.isOpen || modalProvinceOptions.length > 0) return;
    fetch(`${API_BASE}/co-so/ban-do/thong-ke`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.success && Array.isArray(res.data?.tinhThanh)) {
          setModalProvinceOptions(
            res.data.tinhThanh
              .map((t: any) => String(t.ten_ngan || t.ten_tinh || '').trim())
              .filter(Boolean)
              .sort((a: string, b: string) => a.localeCompare(b, 'vi'))
          );
        }
      })
      .catch(() => {});
  }, [facilityEditModal.isOpen, modalProvinceOptions.length]);

  useEffect(() => {
    if (!facilityEditModal.isOpen) {
      setIsModalProvinceOpen(false);
      setIsModalWardOpen(false);
      setModalProvinceSearch('');
      setModalWardSearch('');
      return;
    }
    const cleanTinh = modalSelectedProvince.trim();
    if (!cleanTinh) {
      setModalWardOptions([]);
      return;
    }
    setIsLoadingModalWards(true);
    fetch(`${API_BASE}/co-so/ban-do/phuong-xa?tinh_thanh=${encodeURIComponent(cleanTinh)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setModalWardOptions(
            res.data
              .map((w: any) => String(w.phuong_xa || w.ten_phuong_xa || '').trim())
              .filter(Boolean)
          );
        } else {
          setModalWardOptions([]);
        }
      })
      .catch(() => setModalWardOptions([]))
      .finally(() => setIsLoadingModalWards(false));
  }, [facilityEditModal.isOpen, modalSelectedProvince]);

  return (
    <>
            {activeTab === 'QUAN_LY_CO_SO' && portalMode === 'ADMIN' && (() => {
              const normalizedFacilitySearch = facilitySearch.trim().toLowerCase();
              const facilityTypeCounts = new Map<string, { label: string; count: number }>();
              adminFacilityLocations.forEach((facility) => {
                const label = facility.loai_san_chinh?.trim() || 'Chưa phân loại';
                const key = label.toLocaleLowerCase();
                const current = facilityTypeCounts.get(key);
                facilityTypeCounts.set(key, {
                  label: current?.label || label,
                  count: (current?.count || 0) + 1
                });
              });
              const facilityTypeStats = Array.from(facilityTypeCounts.values())
                .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'vi'));
              const facilityProvinceCounts = new Map<string, { label: string; count: number }>();
              adminFacilityLocations.forEach((facility) => {
                const label = facility.tinh_thanh?.trim() || 'Chưa rõ tỉnh';
                const key = label.toLocaleLowerCase('vi');
                const current = facilityProvinceCounts.get(key);
                facilityProvinceCounts.set(key, {
                  label: current?.label || label,
                  count: (current?.count || 0) + 1
                });
              });
              const facilityProvinceOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Tỉnh: Tất cả' },
                ...Array.from(facilityProvinceCounts.values())
                  .sort((a, b) => a.label.localeCompare(b.label, 'vi'))
                  .map((stat) => ({
                    value: stat.label.toLocaleLowerCase('vi'),
                    label: `${stat.label} (${stat.count})`
                  }))
              ];
              const filteredMapFacilities = adminFacilityLocations.filter((facility) => {
                const facilityProvince = (facility.tinh_thanh?.trim() || 'Chưa rõ tỉnh').toLocaleLowerCase('vi');
                if (facilityProvinceFilter !== 'ALL' && facilityProvince !== facilityProvinceFilter) return false;
                const facilityType = (facility.loai_san_chinh?.trim() || 'Chưa phân loại').toLocaleLowerCase();
                if (facilityTypeFilter !== 'ALL' && facilityType !== facilityTypeFilter) return false;
                const facilityStatus = Number(facility.trang_thai) === 1 ? 'ACTIVE' : 'INACTIVE';
                if (facilityStatusFilter !== 'ALL' && facilityStatus !== facilityStatusFilter) return false;
                const isOnline = Number(facility.da_lien_ket) === 1;
                if (facilityOnlineFilter === 'ONLINE' && !isOnline) return false;
                if (facilityOnlineFilter === 'OFFLINE' && isOnline) return false;
                if (!normalizedFacilitySearch) return true;

                const packageInfo = adminCoSoPackages.find((item) => Number(item.ma_co_so) === Number(facility.id));
                return [
                  facility.ten_co_so,
                  facility.dia_chi,
                  facility.tinh_thanh,
                  packageInfo?.ten_chu_san,
                  packageInfo?.ten_goi,
                  facility.ten_chu_san
                ].some((value) => String(value || '').toLocaleLowerCase('vi').includes(normalizedFacilitySearch));
              });
              const facilityPageSize = 10;
              const facilityTotalPages = Math.max(1, Math.ceil(filteredMapFacilities.length / facilityPageSize));
              const currentFacilityPage = Math.min(facilityPage, facilityTotalPages);
              const facilityPageStartIndex = (currentFacilityPage - 1) * facilityPageSize;
              const paginatedMapFacilities = filteredMapFacilities.slice(
                facilityPageStartIndex,
                facilityPageStartIndex + facilityPageSize
              );
              const firstVisiblePage = Math.max(1, Math.min(currentFacilityPage - 2, facilityTotalPages - 4));
              const visiblePages = Array.from(
                { length: Math.min(5, facilityTotalPages) },
                (_, index) => firstVisiblePage + index
              );
              const paidRequestsWithoutFacility = adminYeuCauChuSan.filter((request) =>
                Number(request.da_thanh_toan) === 1 && !Number(request.ma_co_so)
              );
              const facilityFilterButtonClass = (active: boolean) =>
                `inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300'
                    : isDarkMode
                      ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                }`;
              const facilityTypeOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Loại sân: Tất cả' },
                ...facilityTypeStats.map((stat) => ({
                  value: stat.label.toLocaleLowerCase(),
                  label: `${stat.label} (${stat.count})`
                }))
              ];
              const facilityStatusOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Trạng thái: Tất cả' },
                { value: 'ACTIVE', label: 'Đang hoạt động' },
                { value: 'INACTIVE', label: 'Chưa hoạt động' }
              ];
              const facilityOnlineOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Đặt online: Tất cả' },
                { value: 'ONLINE', label: 'Đặt online' },
                { value: 'OFFLINE', label: 'Chưa đặt online' }
              ];
              const facilityPageButtonClass = (active: boolean) =>
                `inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-bold transition-colors ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : isDarkMode
                      ? 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                }`;

              return (
                <div className="space-y-5 animate-fade-in">
                  <div className={`rounded-2xl border p-5 ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-base font-black flex items-center gap-2">
                          <MapPin className="w-5 h-5 text-emerald-500" /> Quản Lý Cơ Sở &amp; Bản Đồ
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          Rà soát cơ sở đối tác, thông tin chủ sân và vị trí ghim. Có thể kéo ghim hoặc chọn điểm mới trên bản đồ rồi lưu tọa độ.
                        </p>
                      </div>

                      {/* Khối trạng thái & điều khiển đồng bộ định kỳ 34 tỉnh/thành & phường/xã */}
                      <div className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center gap-3 text-xs ${
                        isDarkMode ? 'bg-[#0b132b] border-blue-800/50' : 'bg-blue-50/70 border-blue-200'
                      }`}>
                        <div>
                          <div className="font-black text-blue-600 dark:text-blue-300 flex items-center gap-1.5">
                            <span>🌐 Địa giới: {boundarySyncStatus?.so_tinh ?? 34} tỉnh • {(boundarySyncStatus?.so_phuong_xa ?? 3321).toLocaleString('vi-VN')} phường/xã</span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {boundarySyncStatus?.lan_dong_bo_gan_nhat
                              ? `Đồng bộ gần nhất: ${new Date(boundarySyncStatus.lan_dong_bo_gan_nhat).toLocaleString('vi-VN', { timeZone: 'UTC' })} (${boundarySyncStatus.trang_thai === 'THANH_CONG' ? 'Thành công' : 'Lỗi API - giữ dữ liệu cũ'})`
                              : 'Đã nạp dữ liệu chuẩn từ API mở vào SQL Server'}
                          </div>
                        </div>

                        <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(boundarySyncStatus?.tu_dong ?? true)}
                            onChange={(e) =>
                              handleUpdateBoundarySyncConfig(
                                e.target.checked,
                                Number(boundarySyncStatus?.chu_ky_ngay || 7)
                              )
                            }
                            className="w-3.5 h-3.5 accent-blue-600 cursor-pointer"
                          />
                          <span>Tự động</span>
                        </label>

                        <select
                          value={Number(boundarySyncStatus?.chu_ky_ngay || 7)}
                          onChange={(e) =>
                            handleUpdateBoundarySyncConfig(
                              Boolean(boundarySyncStatus?.tu_dong ?? true),
                              Number(e.target.value)
                            )
                          }
                          className={`px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                            isDarkMode ? 'bg-[#070d1e] border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'
                          }`}
                        >
                          <option value={7}>7 ngày/lần</option>
                          <option value={14}>14 ngày/lần</option>
                          <option value={30}>30 ngày/lần</option>
                        </select>

                        <button
                          type="button"
                          disabled={isSyncingBoundaries}
                          onClick={handleSyncBoundariesNow}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-black text-[11px] inline-flex items-center gap-1.5 cursor-pointer transition-all"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingBoundaries ? 'animate-spin' : ''}`} />
                          <span>{isSyncingBoundaries ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mt-4">
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                        <div className="text-[10px] uppercase font-black text-emerald-500">Tổng cơ sở</div>
                        <div className="text-xl font-black mt-1">{adminFacilityLocations.length}</div>
                      </div>
                      {facilityTypeStats.map((stat) => (
                        <div
                          key={stat.label.toLocaleLowerCase()}
                          className={`rounded-xl border p-3 ${isDarkMode ? 'bg-[#0b132b] border-slate-700' : 'bg-slate-50 border-slate-200'}`}
                        >
                          <div className="text-[10px] uppercase font-black text-slate-400">Cơ sở theo loại sân</div>
                          <div className="mt-1 flex items-baseline justify-between gap-2">
                            <span className="text-xl font-black text-emerald-500">{stat.count}</span>
                            <span className="truncate text-xs font-bold" title={stat.label}>{stat.label}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {paidRequestsWithoutFacility.length > 0 && (
                    <div className={`rounded-2xl border p-4 ${isDarkMode ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'}`}>
                      <h3 className="text-sm font-black text-amber-500">Đã thanh toán nhưng chưa gắn cơ sở ({paidRequestsWithoutFacility.length})</h3>
                      <div className="mt-2 space-y-1">
                        {paidRequestsWithoutFacility.map((request) => (
                          <div key={request.id} className="text-xs">
                            {request.ten_co_so} — {request.ho_ten} — {request.ten_goi || 'Chưa rõ gói'} ({request.trang_thai})
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('GOI_DICH_VU')}
                        className="mt-3 text-xs font-black text-emerald-600 hover:underline"
                      >
                        Mở hồ sơ Chủ Sân & Duyệt Yêu Cầu
                      </button>
                    </div>
                  )}

                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200/60 dark:border-slate-800/60">
                      <div className="min-w-0">
                        <h3 className="text-sm font-black">Danh Sách Cơ Sở & Vị Trí ({filteredMapFacilities.length})</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                        <FacilityFilterDropdown
                          label="Lọc theo tỉnh/thành"
                          value={facilityProvinceFilter}
                          options={facilityProvinceOptions}
                          icon={<MapPin className="h-3.5 w-3.5 text-slate-400" />}
                          isDarkMode={isDarkMode}
                          onChange={(value) => {
                            setFacilityProvinceFilter(value);
                            setFacilityPage(1);
                          }}
                        />
                        <FacilityFilterDropdown
                          label="Lọc theo loại sân"
                          value={facilityTypeFilter}
                          options={facilityTypeOptions}
                          icon={<Filter className="h-3.5 w-3.5 text-slate-400" />}
                          isDarkMode={isDarkMode}
                          onChange={setFacilityTypeFilter}
                        />
                        <FacilityFilterDropdown
                          label="Lọc theo trạng thái cơ sở"
                          value={facilityStatusFilter}
                          options={facilityStatusOptions}
                          icon={<CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />}
                          isDarkMode={isDarkMode}
                          onChange={(value) => {
                            if (value === 'ALL' || value === 'ACTIVE' || value === 'INACTIVE') {
                              setFacilityStatusFilter(value);
                            }
                          }}
                        />
                        <FacilityFilterDropdown
                          label="Lọc theo đặt sân online"
                          value={facilityOnlineFilter}
                          options={facilityOnlineOptions}
                          icon={<ExternalLink className="h-3.5 w-3.5 text-slate-400" />}
                          isDarkMode={isDarkMode}
                          onChange={(value) => {
                            if (value === 'ALL' || value === 'ONLINE' || value === 'OFFLINE') {
                              setFacilityOnlineFilter(value);
                            }
                          }}
                        />
                        <div className={`flex items-center gap-1 ${isFacilitySearchExpanded ? 'w-full sm:w-auto' : ''}`}>
                          {isFacilitySearchExpanded ? (
                            <>
                              <input
                                autoFocus
                                type="search"
                                value={facilitySearch}
                                onChange={(event) => setFacilitySearch(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Escape') {
                                    setFacilitySearch('');
                                    setIsFacilitySearchExpanded(false);
                                  }
                                }}
                                placeholder="Tìm cơ sở, chủ sân, tỉnh/thành..."
                                className={`w-full sm:w-64 rounded-xl border px-3 py-2 text-xs outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                              />
                              <button
                                type="button"
                                aria-label="Đóng tìm kiếm"
                                title="Đóng tìm kiếm"
                                onClick={() => {
                                  setFacilitySearch('');
                                  setIsFacilitySearchExpanded(false);
                                }}
                                className={facilityFilterButtonClass(false)}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              aria-label="Mở tìm kiếm"
                              aria-expanded={false}
                              title="Tìm kiếm cơ sở"
                              onClick={() => setIsFacilitySearchExpanded(true)}
                              className={facilityFilterButtonClass(false)}
                            >
                              <Search className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openAdminFacilityForm()}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Plus className="w-4 h-4" /> Thêm cơ sở
                        </button>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[900px]">
                        <thead>
                          <tr className={`${isDarkMode ? 'bg-slate-900/60 text-slate-400' : 'bg-slate-50 text-slate-600'}`}>
                            <th className="p-3 font-black">Cơ sở / Địa chỉ</th>
                            <th className="p-3 font-black">Chủ sân</th>
                            <th className="p-3 font-black">Gói</th>
                            <th className="p-3 font-black">Vị trí ghim</th>
                            <th className="p-3 font-black text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/40">
                          {isLoadingAdminFacilityList ? (
                            <tr><td colSpan={5} className="p-6 text-center text-slate-400">Đang tải danh sách cơ sở...</td></tr>
                          ) : filteredMapFacilities.length === 0 ? (
                            <tr><td colSpan={5} className="p-6 text-center text-slate-400">Không tìm thấy cơ sở nào.</td></tr>
                          ) : paginatedMapFacilities.map((facility) => {
                            const packageInfo = adminCoSoPackages.find((item) => Number(item.ma_co_so) === Number(facility.id));
                            const isFacilityActive = Number(facility.trang_thai) === 1;
                            const hasCoordinates = Number.isFinite(Number(facility.vi_do)) && Number.isFinite(Number(facility.kinh_do)) &&
                              Number(facility.vi_do) !== 0 && Number(facility.kinh_do) !== 0;
                            const mapUrl = hasCoordinates
                              ? `https://www.google.com/maps/search/?api=1&query=${facility.vi_do},${facility.kinh_do}`
                              : '';
                            return (
                              <tr key={facility.id} className="hover:bg-emerald-500/5">
                                <td className="p-3">
                                  <div className="font-black flex flex-wrap items-center gap-1.5">
                                    <span>{facility.ten_co_so}</span>
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${isFacilityActive ? 'bg-emerald-500/15 text-emerald-600' : 'bg-slate-500/15 text-slate-500'}`}>
                                      {isFacilityActive ? 'Đang hoạt động' : 'Tạm ngừng'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-400">{facility.dia_chi}{facility.tinh_thanh ? `, ${facility.tinh_thanh}` : ''}</div>
                                </td>
                                <td className="p-3 font-bold">{packageInfo?.ten_chu_san || facility.ten_chu_san || 'Chưa liên kết'}</td>
                                <td className="p-3">{packageInfo?.ten_goi || facility.ten_goi || 'Chưa gán gói'}</td>
                                <td className="p-3">
                                  {hasCoordinates ? (
                                    <>
                                      <div className="font-mono text-[10px]">{Number(facility.vi_do).toFixed(6)}, {Number(facility.kinh_do).toFixed(6)}</div>
                                      <a href={mapUrl} target="_blank" rel="noreferrer" className="text-[10px] text-sky-500 hover:underline">Mở vị trí trên bản đồ</a>
                                    </>
                                  ) : <span className="font-bold text-amber-500">Chưa có tọa độ</span>}
                                </td>
                                <td className="p-3 text-right">
                                  <AdminActionMenu isDarkMode={isDarkMode} label={`Thao tác cơ sở ${facility.ten_co_so}`}>
                                    <button
                                      type="button"
                                      onClick={() => setFacilityCoordinateModal({
                                        isOpen: true,
                                        facility,
                                        vi_do: facility.vi_do ?? '',
                                        kinh_do: facility.kinh_do ?? '',
                                        isSaving: false
                                      })}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black"
                                    >
                                      Vị trí
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openAdminFacilityForm(facility)}
                                      className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-black"
                                    >
                                      Sửa
                                    </button>
                                    {isFacilityActive && (
                                      <button
                                        type="button"
                                        onClick={() => deactivateFacility({ ...facility, ma_co_so: facility.id })}
                                        className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black"
                                      >
                                        Tạm ngừng
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      title="Xóa vĩnh viễn cơ sở và dữ liệu liên quan"
                                      onClick={() => permanentlyDeleteFacility({ ...facility, ma_co_so: facility.id })}
                                      className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black"
                                    >
                                      Xóa
                                    </button>
                                  </AdminActionMenu>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {filteredMapFacilities.length > 0 && (
                      <div className={`flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <div className="text-xs text-slate-400">
                          Hiển thị {facilityPageStartIndex + 1}–{Math.min(facilityPageStartIndex + facilityPageSize, filteredMapFacilities.length)} trong {filteredMapFacilities.length} cơ sở
                        </div>
                        {facilityTotalPages > 1 && (
                          <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="Phân trang danh sách cơ sở">
                            <button
                              type="button"
                              aria-label="Trang trước"
                              disabled={currentFacilityPage <= 1}
                              onClick={() => setFacilityPage(currentFacilityPage - 1)}
                              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${facilityPageButtonClass(false)}`}
                            >
                              <ChevronLeft className="h-4 w-4" /> Trước
                            </button>
                            {firstVisiblePage > 1 && (
                              <>
                                <button
                                  type="button"
                                  aria-label="Trang 1"
                                  onClick={() => setFacilityPage(1)}
                                  className={facilityPageButtonClass(false)}
                                >
                                  1
                                </button>
                                {firstVisiblePage > 2 && <span className="px-1 text-slate-400" aria-hidden="true">…</span>}
                              </>
                            )}
                            {visiblePages.map((page) => (
                              <button
                                key={page}
                                type="button"
                                aria-label={`Trang ${page}`}
                                aria-current={currentFacilityPage === page ? 'page' : undefined}
                                onClick={() => setFacilityPage(page)}
                                className={facilityPageButtonClass(currentFacilityPage === page)}
                              >
                                {page}
                              </button>
                            ))}
                            {currentFacilityPage < facilityTotalPages - 2 && (
                              <>
                                {currentFacilityPage < facilityTotalPages - 3 && <span className="px-1 text-slate-400" aria-hidden="true">…</span>}
                                <button
                                  type="button"
                                  aria-label={`Trang ${facilityTotalPages}`}
                                  onClick={() => setFacilityPage(facilityTotalPages)}
                                  className={facilityPageButtonClass(false)}
                                >
                                  {facilityTotalPages}
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              aria-label="Trang tiếp theo"
                              disabled={currentFacilityPage >= facilityTotalPages}
                              onClick={() => setFacilityPage(currentFacilityPage + 1)}
                              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${facilityPageButtonClass(false)}`}
                            >
                              Sau <ChevronRight className="h-4 w-4" />
                            </button>
                          </nav>
                        )}
                      </div>
                    )}
                  </div>

                  {facilityCoordinateModal.isOpen && facilityCoordinateModal.facility && (
                    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                      <form
                        onSubmit={handleSaveAdminFacilityCoordinates}
                        className={`w-full max-w-3xl my-auto rounded-2xl border p-4 sm:p-5 shadow-2xl space-y-3 ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-black">Rà soát vị trí: {facilityCoordinateModal.facility.ten_co_so}</h3>
                            <p className="text-xs text-slate-400 mt-1">{facilityCoordinateModal.facility.dia_chi}</p>
                          </div>
                          <button type="button" disabled={facilityCoordinateModal.isSaving} onClick={() => setFacilityCoordinateModal((current) => ({ ...current, isOpen: false }))} className="p-2 rounded-lg hover:bg-slate-700/40">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <LocationPickerMap
                          key={facilityCoordinateModal.facility.id}
                          viDo={facilityCoordinateModal.vi_do}
                          kinhDo={facilityCoordinateModal.kinh_do}
                          diaChi={facilityCoordinateModal.facility.dia_chi || ''}
                          quanHuyen={facilityCoordinateModal.facility.quan_huyen || ''}
                          tinhThanh={facilityCoordinateModal.facility.tinh_thanh || ''}
                          tenCoSo={facilityCoordinateModal.facility.ten_co_so}
                          isDarkMode={isDarkMode}
                          apiBase={API_BASE}
                          onChange={(latitude, longitude) => setFacilityCoordinateModal((current) => ({
                            ...current,
                            vi_do: latitude,
                            kinh_do: longitude
                          }))}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <label className="text-xs font-bold">
                            Vĩ độ
                            <input readOnly value={facilityCoordinateModal.vi_do} className={`mt-1 w-full px-3 py-2 rounded-lg border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                          </label>
                          <label className="text-xs font-bold">
                            Kinh độ
                            <input readOnly value={facilityCoordinateModal.kinh_do} className={`mt-1 w-full px-3 py-2 rounded-lg border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                          </label>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button type="button" disabled={facilityCoordinateModal.isSaving} onClick={() => setFacilityCoordinateModal((current) => ({ ...current, isOpen: false }))} className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-500/15">Hủy</button>
                          <button type="submit" disabled={facilityCoordinateModal.isSaving} className="px-4 py-2 rounded-lg text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">
                            {facilityCoordinateModal.isSaving ? 'Đang lưu...' : 'Lưu tọa độ'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {facilityEditModal.isOpen && facilityEditModal.facility && (
                    <div className="fixed inset-0 z-[125] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
                      <form
                        role="dialog"
                        aria-modal="true"
                        onSubmit={handleSaveAdminFacility}
                        className={`w-full max-w-4xl max-h-[92vh] overflow-y-auto my-auto rounded-2xl border p-4 sm:p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-black">
                              {facilityEditModal.facility.id ? 'Sửa thông tin cơ sở' : 'Thêm cơ sở mới'}
                            </h3>
                            <p className="mt-1 text-xs text-slate-400">
                              Thông tin được lưu vào cơ sở dữ liệu và sử dụng trên bản đồ/đặt sân.
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Đóng biểu mẫu cơ sở"
                            disabled={facilityEditModal.isSaving}
                            onClick={() => setFacilityEditModal({ isOpen: false, facility: null, isSaving: false })}
                            className="p-2 rounded-lg hover:bg-slate-700/40 disabled:opacity-50"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <label className="font-bold">
                            Tên cơ sở *
                            <input
                              required
                              maxLength={150}
                              value={facilityEditModal.facility.ten_co_so}
                              onChange={(event) => updateAdminFacilityField('ten_co_so', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                          <label className="font-bold">
                            Số điện thoại
                            <input
                              maxLength={20}
                              value={facilityEditModal.facility.so_dien_thoai}
                              onChange={(event) => updateAdminFacilityField('so_dien_thoai', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                          <label className="md:col-span-2 font-bold">
                            Địa chỉ *
                            <input
                              required
                              maxLength={255}
                              value={facilityEditModal.facility.dia_chi}
                              onChange={(event) => updateAdminFacilityField('dia_chi', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                          <div className="font-bold relative">
                            <span>Phường / xã</span>
                            {(() => {
                              const normTxt = (s: string) =>
                                s
                                  .normalize('NFD')
                                  .replace(/[\u0300-\u036f]/g, '')
                                  .replace(/đ/g, 'd')
                                  .replace(/Đ/g, 'D')
                                  .toLowerCase()
                                  .trim();
                              const wq = normTxt(modalWardSearch);
                              const filteredWards = modalWardOptions.filter(
                                (w) => !wq || normTxt(w).includes(wq)
                              );
                              return (
                                <div className="relative mt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsModalWardOpen((prev) => !prev);
                                      setIsModalProvinceOpen(false);
                                    }}
                                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                      isDarkMode
                                        ? 'bg-slate-900 border-slate-700 text-white'
                                        : 'bg-slate-50 border-slate-300 text-slate-900'
                                    }`}
                                  >
                                    <span className={facilityEditModal.facility.quan_huyen ? 'truncate' : 'truncate text-slate-400 font-normal'}>
                                      {facilityEditModal.facility.quan_huyen ||
                                        (modalSelectedProvince ? 'Chọn phường / xã...' : 'Chọn tỉnh/thành trước...')}
                                    </span>
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  </button>

                                  {isModalWardOpen && (
                                    <div
                                      className={`absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border shadow-xl p-2 space-y-1.5 ${
                                        isDarkMode
                                          ? 'bg-[#070d1e] border-slate-700 text-white'
                                          : 'bg-white border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <input
                                        type="text"
                                        autoFocus
                                        value={modalWardSearch}
                                        onChange={(e) => setModalWardSearch(e.target.value)}
                                        placeholder="Tìm phường / xã..."
                                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                                          isDarkMode
                                            ? 'bg-slate-900 border-slate-700 text-white'
                                            : 'bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                      />
                                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                        {isLoadingModalWards ? (
                                          <div className="p-2.5 text-center text-[11px] text-slate-400">
                                            Đang tải danh sách phường / xã...
                                          </div>
                                        ) : filteredWards.length === 0 ? (
                                          <div className="p-2.5 text-center text-[11px] text-slate-400">
                                            {modalSelectedProvince
                                              ? 'Không tìm thấy phường / xã phù hợp.'
                                              : 'Vui lòng chọn Tỉnh / thành phố trước.'}
                                          </div>
                                        ) : (
                                          filteredWards.map((w) => (
                                            <button
                                              key={w}
                                              type="button"
                                              onClick={() => {
                                                updateAdminFacilityField('quan_huyen', w);
                                                setIsModalWardOpen(false);
                                                setModalWardSearch('');
                                              }}
                                              className={`w-full text-left px-2.5 py-2 text-xs rounded-lg cursor-pointer transition-colors ${
                                                facilityEditModal.facility?.quan_huyen === w
                                                  ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                                              }`}
                                            >
                                              {w}
                                            </button>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <div className="font-bold relative">
                            <span>Tỉnh / thành phố</span>
                            {(() => {
                              const normTxt = (s: string) =>
                                s
                                  .normalize('NFD')
                                  .replace(/[\u0300-\u036f]/g, '')
                                  .replace(/đ/g, 'd')
                                  .replace(/Đ/g, 'D')
                                  .toLowerCase()
                                  .trim();
                              const pq = normTxt(modalProvinceSearch);
                              const filteredProvinces = modalProvinceOptions.filter(
                                (p) => !pq || normTxt(p).includes(pq)
                              );
                              return (
                                <div className="relative mt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsModalProvinceOpen((prev) => !prev);
                                      setIsModalWardOpen(false);
                                    }}
                                    className={`w-full px-3 py-2 rounded-lg border text-left flex items-center justify-between gap-2 cursor-pointer ${
                                      isDarkMode
                                        ? 'bg-slate-900 border-slate-700 text-white'
                                        : 'bg-slate-50 border-slate-300 text-slate-900'
                                    }`}
                                  >
                                    <span className={facilityEditModal.facility.tinh_thanh ? 'truncate' : 'truncate text-slate-400 font-normal'}>
                                      {facilityEditModal.facility.tinh_thanh || 'Chọn tỉnh / thành phố...'}
                                    </span>
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  </button>

                                  {isModalProvinceOpen && (
                                    <div
                                      className={`absolute left-0 right-0 top-full mt-1 z-50 rounded-xl border shadow-xl p-2 space-y-1.5 ${
                                        isDarkMode
                                          ? 'bg-[#070d1e] border-slate-700 text-white'
                                          : 'bg-white border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <input
                                        type="text"
                                        autoFocus
                                        value={modalProvinceSearch}
                                        onChange={(e) => setModalProvinceSearch(e.target.value)}
                                        placeholder="Tìm tỉnh / thành phố..."
                                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                                          isDarkMode
                                            ? 'bg-slate-900 border-slate-700 text-white'
                                            : 'bg-slate-50 border-slate-300 text-slate-900'
                                        }`}
                                      />
                                      <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                                        {filteredProvinces.length === 0 ? (
                                          <div className="p-2.5 text-center text-[11px] text-slate-400">
                                            Không tìm thấy tỉnh / thành phố phù hợp.
                                          </div>
                                        ) : (
                                          filteredProvinces.map((p) => (
                                            <button
                                              key={p}
                                              type="button"
                                              onClick={() => {
                                                updateAdminFacilityField('tinh_thanh', p);
                                                updateAdminFacilityField('quan_huyen', '');
                                                setIsModalProvinceOpen(false);
                                                setModalProvinceSearch('');
                                              }}
                                              className={`w-full text-left px-2.5 py-2 text-xs rounded-lg cursor-pointer transition-colors ${
                                                facilityEditModal.facility?.tinh_thanh === p
                                                  ? 'bg-emerald-500/15 text-emerald-500 font-black'
                                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
                                              }`}
                                            >
                                              {p}
                                            </button>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                          <label className="font-bold">
                            Môn thể thao chính
                            {(() => {
                              const defaultSports = ['Bóng Đá', 'Pickleball', 'Quần Vợt', 'Bóng Chuyền', 'Cầu Lông', 'Bóng Rổ', 'Bóng Bàn'];
                              const existingLabels = facilityTypeStats
                                .map((s) => s.label)
                                .filter((l) => l && l !== 'Chưa phân loại');
                              const curVal = facilityEditModal.facility?.loai_san_chinh?.trim() || '';
                              const sportOptions = Array.from(new Set([...defaultSports, ...existingLabels, ...(curVal ? [curVal] : [])]));
                              return (
                                <select
                                  value={curVal}
                                  onChange={(event) => updateAdminFacilityField('loai_san_chinh', event.target.value)}
                                  className={`mt-1 w-full px-3 py-2 rounded-lg border cursor-pointer ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                                >
                                  <option value="">Chọn môn thể thao...</option>
                                  {sportOptions.map((sp) => (
                                    <option key={sp} value={sp}>
                                      {sp}
                                    </option>
                                  ))}
                                </select>
                              );
                            })()}
                          </label>
                          <label className="font-bold">
                            Chủ sân
                            <select
                              value={facilityEditModal.facility.ma_chu_san}
                              onChange={(event) => updateAdminFacilityField('ma_chu_san', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                            >
                              <option value="">Chưa liên kết chủ sân</option>
                              {adminChuSanList.map((owner) => (
                                <option key={owner.ma_chu_san} value={String(owner.ma_chu_san)}>
                                  {owner.ten_chu_san}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="font-bold">
                              Giờ mở cửa
                              <select
                                value={facilityEditModal.facility.gio_mo_cua}
                                onChange={(event) => updateAdminFacilityField('gio_mo_cua', event.target.value)}
                                className={`mt-1 w-full px-3 py-2 rounded-lg border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                              >
                                {TIME_OPTIONS_24H.filter((time) => time !== '24:00').map((time) => (
                                  <option key={time} value={time}>{time}</option>
                                ))}
                              </select>
                            </label>
                            <label className="font-bold">
                              Giờ đóng cửa
                              <select
                                value={facilityEditModal.facility.gio_dong_cua}
                                onChange={(event) => updateAdminFacilityField('gio_dong_cua', event.target.value)}
                                className={`mt-1 w-full px-3 py-2 rounded-lg border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                              >
                                {TIME_OPTIONS_24H.filter((time) => time !== '00:00').map((time) => (
                                  <option key={time} value={time}>{time}</option>
                                ))}
                              </select>
                            </label>
                          </div>
                          <div className="md:col-span-2 flex flex-wrap gap-4">
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={facilityEditModal.facility.da_lien_ket}
                                onChange={(event) => updateAdminFacilityField('da_lien_ket', event.target.checked)}
                                className="accent-emerald-500"
                              />
                              Cho phép đặt sân trực tuyến
                            </label>
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={facilityEditModal.facility.trang_thai}
                                onChange={(event) => updateAdminFacilityField('trang_thai', event.target.checked)}
                                className="accent-emerald-500"
                              />
                              Cơ sở đang hoạt động
                            </label>
                          </div>
                          <label className="md:col-span-2 font-bold">
                            URL ảnh cơ sở
                            <input
                              maxLength={500}
                              value={facilityEditModal.facility.hinh_anh}
                              onChange={(event) => updateAdminFacilityField('hinh_anh', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                          <label className="md:col-span-2 font-bold">
                            Tiện ích
                            <textarea
                              rows={2}
                              value={facilityEditModal.facility.tien_ich}
                              onChange={(event) => updateAdminFacilityField('tien_ich', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                          <label className="md:col-span-2 font-bold">
                            Mô tả
                            <textarea
                              rows={3}
                              value={facilityEditModal.facility.mo_ta}
                              onChange={(event) => updateAdminFacilityField('mo_ta', event.target.value)}
                              className={`mt-1 w-full px-3 py-2 rounded-lg border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </label>
                        </div>

                        <div className="space-y-2">
                          <div className="text-xs font-black">Vị trí ghim trên bản đồ</div>
                          <LocationPickerMap
                            key={facilityEditModal.facility.id || 'new-admin-facility'}
                            viDo={facilityEditModal.facility.vi_do || ''}
                            kinhDo={facilityEditModal.facility.kinh_do || ''}
                            diaChi={facilityEditModal.facility.dia_chi}
                            quanHuyen={facilityEditModal.facility.quan_huyen}
                            tinhThanh={facilityEditModal.facility.tinh_thanh}
                            tenCoSo={facilityEditModal.facility.ten_co_so}
                            isDarkMode={isDarkMode}
                            apiBase={API_BASE}
                            onChange={(latitude, longitude) => {
                              updateAdminFacilityField('vi_do', String(latitude));
                              updateAdminFacilityField('kinh_do', String(longitude));
                            }}
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <label className="text-xs font-bold">
                              Vĩ độ
                              <input
                                type="number"
                                step="any"
                                min="-90"
                                max="90"
                                value={facilityEditModal.facility.vi_do}
                                onChange={(event) => updateAdminFacilityField('vi_do', event.target.value)}
                                className={`mt-1 w-full px-3 py-2 rounded-lg border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              />
                            </label>
                            <label className="text-xs font-bold">
                              Kinh độ
                              <input
                                type="number"
                                step="any"
                                min="-180"
                                max="180"
                                value={facilityEditModal.facility.kinh_do}
                                onChange={(event) => updateAdminFacilityField('kinh_do', event.target.value)}
                                className={`mt-1 w-full px-3 py-2 rounded-lg border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              />
                            </label>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            disabled={facilityEditModal.isSaving}
                            onClick={() => setFacilityEditModal({ isOpen: false, facility: null, isSaving: false })}
                            className="px-4 py-2 rounded-lg text-xs font-bold bg-slate-500/15 disabled:opacity-50"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={facilityEditModal.isSaving}
                            className="px-4 py-2 rounded-lg text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50"
                          >
                            {facilityEditModal.isSaving ? 'Đang lưu...' : 'Lưu cơ sở'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* =================================================================
                TAB ADMIN: QUẢN LÝ GÓI PHẦN MỀM CHỦ SÂN THEO TỪNG CƠ SỞ (GOI_DICH_VU)
                ================================================================= */}
    </>
  );
}
