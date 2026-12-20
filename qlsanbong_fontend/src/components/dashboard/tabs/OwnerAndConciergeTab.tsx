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

export default function OwnerAndConciergeTab({ ctx }: { ctx: DashboardCtx }) {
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
            {(activeTab === 'CHU_SAN_CO_SO' || activeTab === 'YEU_CAU_DAT_HO') && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                {/* 1. Thống kê Sàn */}
                {activeTab === 'CHU_SAN_CO_SO' && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-emerald-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-emerald-500">Tổng Chủ Sân Đối Tác</span>
                    <div className="text-2xl font-black mt-1">{adminSanStats?.tong_chu_san ?? adminChuSanList.length}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-sky-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-sky-400">Cơ Sở Đặt Online (Nhóm 1)</span>
                    <div className="text-2xl font-black mt-1">{adminSanStats?.tong_co_so_doi_tac ?? 4}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-amber-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-amber-400">Yêu Cầu Chủ Sân Chờ Duyệt</span>
                    <div className="text-2xl font-black mt-1">{adminYeuCauChuSan.filter((y) => ['CHO_DUYET', 'CHO_DUYET_CO_SO', 'CHO_MUA_GOI', 'CHO_THANH_TOAN'].includes(y.trang_thai)).length}</div>
                  </div>
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#101c3d] border-purple-500/30' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <span className="text-[11px] font-black uppercase text-purple-400">Tài Khoản Chủ Sân</span>
                    <div className="text-2xl font-black mt-1">{adminChuSanList.length}</div>
                  </div>
                </div>
                )}

                {/* 2. Bảng Yêu cầu Chủ sân (Nhóm 2 - Cách 3) */}
                {activeTab === 'CHU_SAN_CO_SO' && (
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      Yêu Cầu Đăng Ký Chủ Sân / Cơ Sở Mới
                    </h3>
                    <span className="text-xs font-bold text-slate-400">{adminYeuCauChuSan.length} yêu cầu</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Cơ sở sân</th>
                          <th className="p-3 font-black">Người đăng ký</th>
                          <th className="p-3 font-black">Liên hệ</th>
                          <th className="p-3 font-black">Gói đề xuất</th>
                          <th className="p-3 font-black">Thông tin xác minh</th>
                          <th className="p-3 font-black">Trạng thái</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminYeuCauChuSan.length === 0 ? (
                          <tr><td colSpan={7} className="p-6 text-center text-slate-400">Chưa có yêu cầu nhận quyền chủ sân nào.</td></tr>
                        ) : adminYeuCauChuSan.map((yc) => {
                          const activePackages = goiDichVuList.filter((g) => Number(g.trang_thai) === 1);
                          const pkg2 = activePackages.find((g) => g.ma_goi === 'GOI_2_TIEU_CHUAN') || activePackages[1] || activePackages[0];
                          const isTrialRequest = Number(yc.la_dung_thu) === 1;
                          const isNewFacilityRequest = yc.loai_yeu_cau === 'CO_SO_MOI';
                          const needsFacilityApproval = yc.trang_thai === 'CHO_DUYET_CO_SO';
                          const isPurchaseRequest = Number(yc.bat_buoc_thanh_toan) === 1;
                          const defaultPkgId = Number((isTrialRequest ? pkg2?.id : yc.ma_goi_dich_vu) || pkg2?.id || 2);
                          const selectedPkg = claimSelectedPackages[yc.id] || { ma_goi_dich_vu: defaultPkgId, so_thang: isTrialRequest ? -30 : 1 };
                          const selPkg = isTrialRequest
                            ? { ma_goi_dich_vu: defaultPkgId, so_thang: -30 }
                            : selectedPkg;
                          return (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-bold">
                              {yc.ten_co_so}
                              <div className="text-[11px] text-slate-400 font-normal">{yc.dia_chi}{yc.tinh_thanh ? `, ${yc.tinh_thanh}` : ''}</div>
                              {isNewFacilityRequest && <div className="text-[10px] text-cyan-400 font-black mt-1">CƠ SỞ MỚI</div>}
                            </td>
                            <td className="p-3 font-bold">{yc.ho_ten}</td>
                            <td className="p-3">{yc.so_dien_thoai}<div className="text-[11px] text-slate-400">{yc.email}</div></td>
                            <td className="p-3">
                              {isTrialRequest ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                  <Crown className="w-3 h-3" /> Gói 2 - Dùng thử 30 ngày
                                </span>
                              ) : yc.ten_goi ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                  <Crown className="w-3 h-3" /> {yc.ten_goi}
                                </span>
                              ) : (
                                <span className="text-slate-400 text-[11px]">Chưa chọn gói</span>
                              )}
                              {isPurchaseRequest && (
                                <div className={`mt-1 text-[10px] font-black ${yc.da_thanh_toan ? 'text-emerald-500' : 'text-amber-500'}`}>
                                  {yc.da_thanh_toan ? 'PayOS đã thanh toán' : 'Yêu cầu mua gói'}
                                </div>
                              )}
                            </td>
                            <td className="p-3 max-w-xs truncate">{yc.ghi_chu_xac_minh || '—'}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                yc.trang_thai === 'DA_DUYET' ? 'bg-emerald-500/20 text-emerald-400' :
                                yc.trang_thai === 'TU_CHOI' ? 'bg-rose-500/20 text-rose-400' :
                                yc.trang_thai === 'CHO_THANH_TOAN' ? 'bg-orange-500/20 text-orange-400' : 'bg-amber-500/20 text-amber-400'
                              }`}>{yc.trang_thai}</span>
                              {yc.ten_dang_nhap_chu_san && <div className="mt-1 text-[10px] text-slate-400">Tài khoản: {yc.ten_dang_nhap_chu_san}</div>}
                            </td>
                            <td className="p-3 text-right whitespace-nowrap">
                              <AdminActionMenu isDarkMode={isDarkMode} label={`Thao tác yêu cầu ${yc.ten_co_so || yc.id}`}>
                              {needsFacilityApproval && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveNewFacility(yc.id, 'DA_DUYET')}
                                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
                                  >
                                    Duyệt cơ sở & gửi email
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveNewFacility(yc.id, 'TU_CHOI')}
                                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                  >
                                    Từ chối
                                  </button>
                                </>
                              )}
                              {yc.trang_thai === 'CHO_DUYET' && (
                                <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                                  {!isTrialRequest && !isPurchaseRequest && activePackages.length > 0 && (
                                    <select
                                      value={selPkg.ma_goi_dich_vu}
                                      onChange={(e) => setClaimSelectedPackages((p) => ({
                                        ...p,
                                        [yc.id]: { ...selPkg, ma_goi_dich_vu: Number(e.target.value) }
                                      }))}
                                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                      {goiDichVuList
                                        .filter((g) => Number(g.trang_thai) === 1 || Number(g.id) === Number(selPkg.ma_goi_dich_vu))
                                        .map((g) => (
                                          <option key={g.id} value={g.id} disabled={Number(g.trang_thai) !== 1}>{g.ten_goi}</option>
                                        ))}
                                    </select>
                                  )}
                                  {!isTrialRequest && !isPurchaseRequest && (
                                    <select
                                      value={selPkg.so_thang}
                                      onChange={(e) => setClaimSelectedPackages((p) => ({
                                        ...p,
                                        [yc.id]: { ...selPkg, so_thang: Number(e.target.value) }
                                      }))}
                                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                      <option value={1}>1 tháng</option>
                                      <option value={3}>3 tháng</option>
                                      <option value={6}>6 tháng</option>
                                      <option value={12}>12 tháng</option>
                                      <option value={0}>Vĩnh viễn</option>
                                    </select>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setOwnerApprovalModal({
                                      claim: yc,
                                      ma_goi_dich_vu: selPkg.ma_goi_dich_vu,
                                      so_thang: selPkg.so_thang,
                                      ten_dang_nhap: '',
                                      mat_khau: '',
                                      isSaving: false
                                    })}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                  >
                                    {isTrialRequest ? 'Duyệt & Cấp Gói 2 (30 ngày)' : 'Duyệt & Cấp Tài Khoản'}
                                  </button>
                                  {!(isPurchaseRequest && yc.da_thanh_toan) && (
                                    <button onClick={() => handleApproveClaimOwner(yc.id, 'TU_CHOI')} className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer">Từ chối</button>
                                  )}
                                </div>
                              )}
                              {yc.trang_thai !== 'DA_DUYET' && !needsFacilityApproval && !isPurchaseRequest && (!isNewFacilityRequest || Boolean(yc.ma_co_so)) && yc.trang_thai !== 'CHO_THANH_TOAN' && yc.trang_thai !== 'CHO_MUA_GOI' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => setClaimEditModal({
                                      ...yc,
                                      la_dung_thu: Number(yc.la_dung_thu) === 1,
                                      ma_goi_dich_vu: Number(yc.ma_goi_dich_vu || pkg2?.id || 0),
                                      isSaving: false
                                    })}
                                    className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-300' : 'bg-slate-100 hover:bg-slate-200 text-blue-700'}`}
                                  >
                                    <Edit2 className="w-3 h-3" /> Xem / sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteOwnerClaim(yc)}
                                    className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Xóa
                                  </button>
                                </>
                              )}
                              {yc.trang_thai === 'DA_DUYET' && (
                                <button
                                  type="button"
                                  onClick={() => deleteOwnerClaim(yc)}
                                  className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" /> Xóa
                                </button>
                              )}
                              </AdminActionMenu>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                )}

                {/* 3. Bảng Yêu cầu Đặt Hộ (Nhóm 2 - Cách 2) */}
                {activeTab === 'YEU_CAU_DAT_HO' && (
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <Send className="w-4 h-4 text-amber-400" />
                      Hộp Thư Yêu Cầu Đặt Hộ Từ Bản Đồ
                    </h3>
                    <span className="text-xs font-bold text-slate-400">
                      {pendingConciergeRequestCount} chờ xử lý / {adminYeuCauDatHo.length} yêu cầu
                    </span>
                  </div>
                  <p className="px-4 pt-3 text-xs text-slate-400">
                    Tạo đơn đặt sân thực tế từ yêu cầu sẽ tự động chuyển yêu cầu sang trạng thái đã xử lý.
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Cơ sở sân</th>
                          <th className="p-3 font-black">Khách hàng</th>
                          <th className="p-3 font-black">Lịch muốn đá</th>
                          <th className="p-3 font-black">Ghi chú</th>
                          <th className="p-3 font-black">Trạng thái</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminYeuCauDatHo.length === 0 ? (
                          <tr><td colSpan={6} className="p-6 text-center text-slate-400">Chưa có yêu cầu đặt hộ nào.</td></tr>
                        ) : adminYeuCauDatHo.map((yc) => {
                          const isFacilityVisible = (yc as any).trang_thai_co_so === undefined ? true : Boolean(Number((yc as any).trang_thai_co_so));
                          const createdBooking = bookingList.find((booking) =>
                            String(booking.ghi_chu || '').includes(`Tạo từ yêu cầu đặt hộ #${yc.id}`)
                          );
                          return (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-bold">
                              {yc.ten_co_so}
                              <div className="text-[11px] text-slate-400 font-normal flex items-center gap-1.5 flex-wrap">
                                <span>{yc.tinh_thanh}</span>
                                {!isFacilityVisible && (
                                  <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500 font-bold text-[10px]">
                                    Đang ẩn trên web
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-3 font-bold">{yc.ten_khach_hang}<div className="text-[11px] text-slate-400 font-normal">{yc.sdt_khach}</div></td>
                            <td className="p-3 font-mono">{String(yc.ngay_da).substring(0, 10)} • {yc.gio_bat_dau} ({yc.thoi_luong_phut}p)</td>
                            <td className="p-3 max-w-xs truncate" title={yc.ghi_chu || ''}>{yc.ghi_chu || '—'}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                yc.trang_thai === 'DA_DAT_THANH_CONG'
                                  ? 'bg-emerald-500/20 text-emerald-500'
                                  : yc.trang_thai === 'KHONG_DAT_DUOC'
                                    ? 'bg-rose-500/20 text-rose-500'
                                    : 'bg-amber-500/20 text-amber-400'
                              }`}>
                                {yc.trang_thai === 'KHONG_DAT_DUOC' ? 'KHÔNG ĐẶT ĐƯỢC' : yc.trang_thai}
                              </span>
                            </td>
                            <td className="p-3 text-right whitespace-nowrap">
                              <AdminActionMenu isDarkMode={isDarkMode} label="Thao tác đặt hộ">
                                {yc.trang_thai === 'CHO_XU_LY' && (
                                  <>
                                    {createdBooking ? (
                                      <span className="text-[10px] font-bold text-emerald-500 px-2.5 py-1.5">Đã tạo đơn #{createdBooking.id}</span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleCreateBookingFromConciergeRequest(yc)}
                                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                      >
                                        Tạo đơn
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateConciergeRequest(yc.id, 'DA_DAT_THANH_CONG')}
                                      className="bg-slate-600 hover:bg-slate-500 text-white font-bold cursor-pointer"
                                      title={createdBooking ? 'Cập nhật trạng thái yêu cầu sau khi tạo đơn' : 'Đánh dấu đã xử lý bên ngoài hệ thống'}
                                    >
                                      Đã xử lý
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRejectConciergeModal({
                                        isOpen: true,
                                        item: yc,
                                        reason: 'Chủ sân không nhận đặt hộ / Kín lịch',
                                        isSubmitting: false
                                      })}
                                      className="bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                                    >
                                      Không đặt được
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  disabled={busyConciergeId === yc.id}
                                  onClick={() => handleToggleConciergeFacilityVisibility(yc)}
                                  className={`${isFacilityVisible ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 hover:bg-amber-500/25' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25'} font-bold cursor-pointer`}
                                >
                                  {isFacilityVisible ? 'Ẩn cơ sở khỏi web' : 'Hiện cơ sở trên web'}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyConciergeId === yc.id}
                                  onClick={() => setDeleteConciergeModal({ isOpen: true, item: yc, isSubmitting: false })}
                                  className="bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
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
                </div>
                )}

                {rejectConciergeModal.isOpen && rejectConciergeModal.item && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (rejectConciergeModal.isSubmitting) return;
                        setRejectConciergeModal((p) => ({ ...p, isSubmitting: true }));
                        try {
                          const reasonText = rejectConciergeModal.reason.trim() || 'Không đặt được sân';
                          const oldNote = String(rejectConciergeModal.item.ghi_chu || '').trim();
                          const nextNote = oldNote ? `${oldNote} | Lý do không đặt được: ${reasonText}` : `Lý do không đặt được: ${reasonText}`;
                          await handleUpdateConciergeRequest(rejectConciergeModal.item.id, 'KHONG_DAT_DUOC', nextNote);
                          setRejectConciergeModal({ isOpen: false, item: null, reason: '', isSubmitting: false });
                        } finally {
                          setRejectConciergeModal((p) => ({ ...p, isSubmitting: false }));
                        }
                      }}
                      className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-rose-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-black text-rose-500">Xác nhận không đặt được sân</h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {rejectConciergeModal.item.ten_co_so} • Khách: {rejectConciergeModal.item.ten_khach_hang} ({rejectConciergeModal.item.sdt_khach})
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRejectConciergeModal({ isOpen: false, item: null, reason: '', isSubmitting: false })}
                          className="p-1.5 rounded-lg hover:bg-slate-700/40 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Lý do không đặt được</label>
                        <textarea
                          rows={3}
                          required
                          value={rejectConciergeModal.reason}
                          onChange={(e) => setRejectConciergeModal((p) => ({ ...p, reason: e.target.value }))}
                          placeholder="Ví dụ: Chủ sân không nhận đặt hộ, sân đã kín giờ..."
                          className={`w-full px-3 py-2 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRejectConciergeModal({ isOpen: false, item: null, reason: '', isSubmitting: false })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={rejectConciergeModal.isSubmitting}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                        >
                          {rejectConciergeModal.isSubmitting ? 'Đang lưu...' : 'Xác nhận'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {deleteConciergeModal.isOpen && deleteConciergeModal.item && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-rose-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center shrink-0">
                            <Trash2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-rose-500">Xác nhận xóa yêu cầu đặt hộ</h3>
                            <p className="text-[11px] text-slate-400">Hành động này không thể hoàn tác</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={deleteConciergeModal.isSubmitting}
                          onClick={() => setDeleteConciergeModal({ isOpen: false, item: null, isSubmitting: false })}
                          className="p-1.5 rounded-lg hover:bg-slate-700/40 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Bạn có chắc chắn muốn xóa yêu cầu đặt hộ <strong>#{deleteConciergeModal.item.id}</strong> của khách{' '}
                        <strong>{deleteConciergeModal.item.ten_khach_hang}</strong> ({deleteConciergeModal.item.ten_co_so}) không?
                      </p>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={deleteConciergeModal.isSubmitting}
                          onClick={() => setDeleteConciergeModal({ isOpen: false, item: null, isSubmitting: false })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={deleteConciergeModal.isSubmitting}
                          onClick={handleConfirmDeleteConciergeRequest}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                        >
                          {deleteConciergeModal.isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. Danh sách Tài Khoản Chủ Sân đang hoạt động */}
                {activeTab === 'CHU_SAN_CO_SO' && (
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex items-center justify-between">
                    <h3 className="text-sm font-black flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Danh Sách Tài Khoản Chủ Sân
                    </h3>
                    <span className="text-[11px] text-slate-400">Xóa sẽ vô hiệu hóa cơ sở; lịch sử giao dịch và tài khoản khách vẫn được giữ.</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Chủ sân</th>
                          <th className="p-3 font-black">Email & SĐT</th>
                          <th className="p-3 font-black">Vai trò</th>
                          <th className="p-3 font-black">Số cơ sở / sân</th>
                          <th className="p-3 font-black text-right">Tổng doanh thu</th>
                          <th className="p-3 font-black text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {adminChuSanList.map((cs) => (
                          <tr key={cs.ma_chu_san} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-black">{cs.ten_chu_san}</td>
                            <td className="p-3">
                              {cs.email || '—'}
                              <div className="text-[11px] text-slate-400">{cs.so_dien_thoai}</div>
                              <div className="text-[11px] text-slate-400">Đăng nhập: {cs.ten_dang_nhap || '—'}</div>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${cs.tai_khoan_bi_vo_hieu_hoa ? 'bg-slate-500/15 text-slate-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                                {cs.tai_khoan_bi_vo_hieu_hoa ? 'ĐÃ VÔ HIỆU HÓA' : cs.TenVaiTro}
                              </span>
                            </td>
                            <td className="p-3 font-bold">{cs.so_luong_co_so} cơ sở • {cs.so_luong_san} sân</td>
                            <td className="p-3 text-right font-black text-emerald-400">{Number(cs.tong_doanh_thu || 0).toLocaleString('vi-VN')} đ</td>
                            <td className="p-3 text-right whitespace-nowrap">
                              {!cs.tai_khoan_bi_vo_hieu_hoa && String(cs.TenVaiTro || '').toUpperCase() === 'CHU_SAN' && (
                                <AdminActionMenu isDarkMode={isDarkMode} label={`Thao tác chủ sân ${cs.ten_chu_san}`}>
                                  <button
                                    type="button"
                                    onClick={() => setOwnerEditModal({
                                      ...cs,
                                      mat_khau: '',
                                      isSaving: false
                                    })}
                                    className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-300' : 'bg-slate-100 hover:bg-slate-200 text-blue-700'}`}
                                  >
                                    <Edit2 className="w-3 h-3" /> Sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteOwnerAccount(cs)}
                                    className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1"
                                  >
                                    <Trash2 className="w-3 h-3" /> Xóa
                                  </button>
                                </AdminActionMenu>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                )}

              </div>
            )}

            {portalMode === 'ADMIN' && ownerApprovalModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        submitOwnerApproval();
                      }}
                      className={`w-full max-w-lg rounded-2xl border p-5 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">Duyệt và tạo tài khoản Chủ sân</h3>
                          <p className="text-xs text-slate-400 mt-1">{ownerApprovalModal.claim.ten_co_so}</p>
                        </div>
                        <button type="button" disabled={ownerApprovalModal.isSaving} onClick={() => setOwnerApprovalModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className={`rounded-xl border p-3 text-xs ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                        Tài khoản mới độc lập với tài khoản khách. Thông tin đăng nhập sẽ được gửi đến {ownerApprovalModal.claim.email}.
                        {Number(ownerApprovalModal.claim.la_dung_thu) === 1 && <div className="mt-1 font-bold">Gói 2 dùng thử 30 ngày.</div>}
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Tên đăng nhập *</span>
                        <input
                          required
                          minLength={4}
                          maxLength={100}
                          pattern="[A-Za-z0-9._\x2d]{4,100}"
                          autoComplete="off"
                          value={ownerApprovalModal.ten_dang_nhap}
                          onChange={(event) => setOwnerApprovalModal((current: any) => ({ ...current, ten_dang_nhap: event.target.value }))}
                          className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          placeholder="Chỉ dùng chữ, số, dấu chấm, gạch dưới hoặc gạch ngang"
                        />
                      </label>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Mật khẩu ban đầu *</span>
                        <input
                          required
                          minLength={8}
                          maxLength={72}
                          autoComplete="new-password"
                          type="password"
                          value={ownerApprovalModal.mat_khau}
                          onChange={(event) => setOwnerApprovalModal((current: any) => ({ ...current, mat_khau: event.target.value }))}
                          className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          placeholder="Tối thiểu 8 ký tự"
                        />
                      </label>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={ownerApprovalModal.isSaving} onClick={() => setOwnerApprovalModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">
                          Hủy
                        </button>
                        <button type="submit" disabled={ownerApprovalModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">
                          {ownerApprovalModal.isSaving ? 'Đang tạo tài khoản...' : 'Duyệt và gửi Gmail'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {portalMode === 'ADMIN' && claimEditModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveOwnerClaim();
                      }}
                      className={`w-full max-w-2xl my-auto rounded-2xl border p-5 shadow-2xl space-y-3 ${isDarkMode ? 'bg-[#0b132b] border-blue-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">Chi tiết / sửa yêu cầu Chủ sân</h3>
                          <p className="text-xs text-slate-400 mt-1">Sau khi lưu, yêu cầu sẽ trở lại trạng thái chờ duyệt.</p>
                        </div>
                        <button type="button" disabled={claimEditModal.isSaving} onClick={() => setClaimEditModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {[
                          ['ten_co_so', 'Tên cơ sở'],
                          ['dia_chi', 'Địa chỉ cơ sở'],
                          ['ho_ten', 'Họ tên người đăng ký'],
                          ['so_dien_thoai', 'Số điện thoại'],
                          ['email', 'Email nhận tài khoản']
                        ].map(([field, label]) => (
                          <label key={field} className="font-bold space-y-1.5">
                            <span>{label} *</span>
                            <input
                              required
                              type={field === 'email' ? 'email' : 'text'}
                              value={claimEditModal[field] || ''}
                              onChange={(event) => setClaimEditModal((current: any) => ({ ...current, [field]: event.target.value }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                            />
                          </label>
                        ))}
                        <label className="font-bold space-y-1.5">
                          <span>Gói dịch vụ</span>
                          <select
                            disabled={claimEditModal.la_dung_thu}
                            value={claimEditModal.ma_goi_dich_vu}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, ma_goi_dich_vu: Number(event.target.value) }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          >
                            {goiDichVuList
                              .filter((item) => Number(item.trang_thai) === 1 || Number(item.id) === Number(claimEditModal.ma_goi_dich_vu))
                              .map((item) => (
                                <option key={item.id} value={item.id} disabled={Number(item.trang_thai) !== 1}>{item.ten_goi}</option>
                              ))}
                          </select>
                        </label>
                        <label className="sm:col-span-2 flex items-center gap-2 font-bold">
                          <input
                            type="checkbox"
                            checked={claimEditModal.la_dung_thu}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, la_dung_thu: event.target.checked }))}
                          />
                          Dùng thử Gói 2 trong 30 ngày
                        </label>
                        <label className="sm:col-span-2 font-bold space-y-1.5">
                          <span>Thông tin xác minh</span>
                          <textarea
                            rows={3}
                            maxLength={500}
                            value={claimEditModal.ghi_chu_xac_minh || ''}
                            onChange={(event) => setClaimEditModal((current: any) => ({ ...current, ghi_chu_xac_minh: event.target.value }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                          />
                        </label>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={claimEditModal.isSaving} onClick={() => setClaimEditModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">
                          Đóng
                        </button>
                        <button type="submit" disabled={claimEditModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">
                          {claimEditModal.isSaving ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {activeTab === 'CHU_SAN_CO_SO' && ownerEditModal && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveOwnerAccount();
                      }}
                      className={`w-full max-w-lg my-auto rounded-2xl border p-5 shadow-2xl space-y-3 ${isDarkMode ? 'bg-[#0b132b] border-blue-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-lg font-black">{ownerEditModal.isNew ? 'Cấp tài khoản Chủ sân' : 'Sửa tài khoản Chủ sân'}</h3>
                          <p className="text-xs text-slate-400 mt-1">{ownerEditModal.isNew ? `Tài khoản sẽ được gắn với ${ownerEditModal.ten_co_so}.` : 'Để trống mật khẩu mới nếu không muốn đổi.'}</p>
                        </div>
                        <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Họ tên *</span>
                        <input required value={ownerEditModal.ten_chu_san || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ten_chu_san: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Tên đăng nhập *</span>
                        <input required minLength={4} maxLength={100} pattern="[A-Za-z0-9._\x2d]{4,100}" value={ownerEditModal.ten_dang_nhap || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ten_dang_nhap: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>Gmail / Email {ownerEditModal.isNew ? '*' : ''}</span>
                        <input required={Boolean(ownerEditModal.isNew)} type="email" maxLength={255} value={ownerEditModal.email || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, email: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block text-xs font-bold space-y-1.5">
                          <span>Số điện thoại</span>
                          <input value={ownerEditModal.so_dien_thoai || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, so_dien_thoai: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                        </label>
                        <label className="block text-xs font-bold space-y-1.5">
                          <span>Địa chỉ</span>
                          <input value={ownerEditModal.dia_chi || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, dia_chi: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                        </label>
                      </div>
                      <label className="block text-xs font-bold space-y-1.5">
                        <span>{ownerEditModal.isNew ? 'Mật khẩu ban đầu *' : 'Mật khẩu mới'}</span>
                        <input required={Boolean(ownerEditModal.isNew)} type="password" minLength={8} maxLength={72} autoComplete="new-password" value={ownerEditModal.mat_khau || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, mat_khau: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                      </label>
                      <div className="flex justify-end gap-2 pt-1">
                        <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">Hủy</button>
                        <button type="submit" disabled={ownerEditModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">{ownerEditModal.isSaving ? 'Đang lưu...' : ownerEditModal.isNew ? 'Cấp tài khoản' : 'Lưu tài khoản'}</button>
                      </div>
                    </form>
                  </div>
                )}

            {/* =================================================================
                TAB ADMIN: QUẢN LÝ CƠ SỞ & RÀ SOÁT VỊ TRÍ BẢN ĐỒ
                ================================================================= */}
    </>
  );
}
