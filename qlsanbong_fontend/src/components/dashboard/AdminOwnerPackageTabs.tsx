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

export default function AdminOwnerPackageTabs({ ctx }: { ctx: DashboardCtx }) {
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
    handleUpdateBoundarySyncConfig
  } = ctx;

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
            {/* =================================================================
                TAB ADMIN: QUẢN LÝ CHỦ SÂN & DUYỆT YÊU CẦU (CHU_SAN_CO_SO)
                ================================================================= */}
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
                            <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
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
                              </div>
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
                        ) : adminYeuCauDatHo.map((yc) => (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3 font-bold">{yc.ten_co_so}<div className="text-[11px] text-slate-400 font-normal">{yc.tinh_thanh}</div></td>
                            <td className="p-3 font-bold">{yc.ten_khach_hang}<div className="text-[11px] text-slate-400 font-normal">{yc.sdt_khach}</div></td>
                            <td className="p-3 font-mono">{String(yc.ngay_da).substring(0, 10)} • {yc.gio_bat_dau} ({yc.thoi_luong_phut}p)</td>
                            <td className="p-3 max-w-xs truncate">{yc.ghi_chu || '—'}</td>
                            <td className="p-3"><span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black">{yc.trang_thai}</span></td>
                            <td className="p-3 text-right whitespace-nowrap space-x-1">
                              {yc.trang_thai === 'CHO_XU_LY' && (
                                (() => {
                                  const createdBooking = bookingList.find((booking) =>
                                    String(booking.ghi_chu || '').includes(`Tạo từ yêu cầu đặt hộ #${yc.id}`)
                                  );
                                  return (
                                    <div className="inline-flex items-center gap-1.5">
                                      {createdBooking ? (
                                        <span className="text-[10px] font-bold text-emerald-500">Đã tạo đơn #{createdBooking.id}</span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleCreateBookingFromConciergeRequest(yc)}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                                        >
                                          Tạo đơn
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleUpdateConciergeRequest(yc.id, 'DA_DAT_THANH_CONG')}
                                        className="px-2.5 py-1 rounded-lg bg-slate-600 hover:bg-slate-500 text-white font-bold cursor-pointer"
                                        title={createdBooking ? 'Cập nhật trạng thái yêu cầu sau khi tạo đơn' : 'Đánh dấu đã xử lý bên ngoài hệ thống'}
                                      >
                                        Đã xử lý
                                      </button>
                                    </div>
                                  );
                                })()
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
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
                                <div className="inline-flex items-center gap-1.5">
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
                                </div>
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
                                  <div className="flex flex-wrap justify-end gap-1.5">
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
                                  </div>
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
            {activeTab === 'GOI_DICH_VU' && portalMode === 'ADMIN' && (() => {
              const filteredFacilities = adminCoSoPackages.filter((cs) => {
                if (!packageSearch.trim()) return true;
                const q = packageSearch.toLowerCase();
                return (
                  (cs.ten_co_so || '').toLowerCase().includes(q) ||
                  (cs.ten_chu_san || '').toLowerCase().includes(q) ||
                  (cs.tinh_thanh || '').toLowerCase().includes(q) ||
                  (cs.ten_goi || '').toLowerCase().includes(q)
                );
              });

              return (
                <div className="space-y-6 animate-fade-in">
                  {/* Banner đầu trang */}
                  <div className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg ${isDarkMode ? 'bg-gradient-to-r from-[#0b132b] via-[#101c3d] to-[#0f2416] border-emerald-500/30' : 'bg-gradient-to-r from-emerald-50 to-amber-50 border-emerald-200'}`}>
                    <div>
                      <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                        <Crown className="w-5 h-5 text-amber-500" />
                        Quản Lý Chủ Sân & Gói Phần Mềm
                      </h3>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-300 mt-1">
                        Quản lý gói dịch vụ, đối tác chủ sân và tài khoản gắn với từng cơ sở.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditGoiModal({
                          isOpen: true,
                          isNew: true,
                          data: {
                            ma_goi: '',
                            ten_goi: '',
                            mo_ta_ngan: '',
                            gia_thang: 0,
                            so_san_toi_da: '',
                            co_dashboard_chu_san: 1,
                            co_bao_cao_doanh_thu: 1,
                            co_man_hinh_quay_pos: 0,
                            co_voucher: 0,
                            features_text: '',
                            noi_bat: 0,
                            thu_tu: Math.max(0, ...goiDichVuList.map((item) => Number(item.thu_tu) || 0)) + 1,
                            trang_thai: 1
                          }
                        })}
                        className="px-3.5 py-2 rounded-xl text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 shadow flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm Gói
                      </button>
                      <a
                        href="/phan-mem#bang-gia"
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Xem Trang Bảng Giá Công Khai
                      </a>
                    </div>
                  </div>

                  {/* 1. Danh sách và cấu hình gói dịch vụ */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {goiDichVuList.map((g) => {
                      const isFeatured = Number(g.noi_bat) === 1;
                      const isActive = Number(g.trang_thai) === 1;
                      return (
                        <div
                          key={g.id}
                          className={`rounded-2xl border p-5 flex flex-col justify-between shadow-lg transition-all ${
                            isFeatured
                              ? isDarkMode
                                ? 'bg-[#101c3d] border-emerald-500/50 ring-1 ring-emerald-500/30'
                                : 'bg-emerald-50/70 border-emerald-400 ring-1 ring-emerald-300'
                              : isDarkMode
                                ? 'bg-[#0b132b] border-emerald-900/40'
                                : 'bg-white border-slate-200'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-500">
                                {g.ma_goi}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${isActive ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                                {isActive ? 'ĐANG BÁN' : 'ĐÃ NGỪNG'}
                              </span>
                            </div>
                            <h4 className="text-base font-black">{g.ten_goi}</h4>
                            <p className="text-xs text-slate-400 mt-1 line-clamp-2">{g.mo_ta_ngan}</p>
                            <div className="mt-3 text-xl font-black text-emerald-500">
                              {Number(g.gia_thang || 0).toLocaleString('vi-VN')}đ
                              <span className="text-xs font-bold text-slate-400"> / tháng</span>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Số sân tối đa</span>
                                <span className="font-black">
                                  {g.so_san_toi_da ? `Tối đa ${g.so_san_toi_da} sân` : 'Không giới hạn'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Dashboard Chủ Sân & Doanh thu</span>
                                <span className={`font-black ${Number(g.co_dashboard_chu_san) === 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {Number(g.co_dashboard_chu_san) === 1 ? '✅ Có' : '❌ Không'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Báo cáo doanh thu</span>
                                <span className={`font-black ${Number(g.co_bao_cao_doanh_thu) === 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
                                  {Number(g.co_bao_cao_doanh_thu) === 1 ? '✅ Có' : '❌ Không'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Màn hình quầy POS & Nhân viên</span>
                                <span className={`font-black ${Number(g.co_man_hinh_quay_pos) === 1 ? 'text-emerald-500' : 'text-slate-400'}`}>
                                  {Number(g.co_man_hinh_quay_pos) === 1 ? '✅ Đã mở' : '🔒 Khóa'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-slate-400">Kho Voucher & Khuyến mãi</span>
                                <span className={`font-black ${Number(g.co_voucher) === 1 ? 'text-emerald-500' : 'text-slate-400'}`}>
                                  {Number(g.co_voucher) === 1 ? '✅ Đã mở' : '🔒 Khóa'}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="mt-4 pt-3 border-t border-slate-200/60 dark:border-slate-800 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setEditGoiModal({
                                isOpen: true,
                                isNew: false,
                                data: {
                                  ...g,
                                  features_text: Array.isArray(g.tinh_nang_list) ? g.tinh_nang_list.join('\n') : ''
                                }
                              })}
                              className={`flex-1 px-3 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-emerald-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Sửa gói
                            </button>
                            <button
                              type="button"
                              disabled={!isActive}
                              onClick={() => setDeleteGoiModal({ isOpen: true, data: g, isDeleting: false })}
                              className="flex-1 px-3 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> {isActive ? 'Xóa gói' : 'Đã ngừng'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 2. Danh sách Cơ sở đối tác và Gói phần mềm đang sử dụng */}
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 border-b border-slate-200/60 dark:border-slate-800/60 space-y-3">
                      <div>
                        <h3 className="text-sm font-black flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-emerald-500" />
                          Danh Sách Cơ Sở Đối Tác & Gói Đang Áp Dụng ({filteredFacilities.length})
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Cấp gói mới, nâng cấp hoặc gia hạn thời gian sử dụng cho từng cơ sở cụ thể
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="relative w-full sm:w-72">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={packageSearch}
                            onChange={(e) => setPackageSearch(e.target.value)}
                            placeholder="Tìm cơ sở, chủ sân, gói..."
                            className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs font-semibold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                          <button
                            type="button"
                            onClick={() => setIsOwnerRequestsModalOpen(true)}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black shadow cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
                            <span>Xem & duyệt yêu cầu</span>
                            {(() => {
                              const pendingCnt = adminYeuCauChuSan.filter((y) => ['CHO_DUYET', 'CHO_DUYET_CO_SO', 'CHO_MUA_GOI', 'CHO_THANH_TOAN'].includes(y.trang_thai)).length;
                              return pendingCnt > 0 ? (
                                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-slate-950 text-amber-400 text-[10px] font-black">
                                  {pendingCnt}
                                </span>
                              ) : null;
                            })()}
                          </button>
                          <button
                            type="button"
                            onClick={() => setOwnerEditModal({
                              isNew: true,
                              isNewFacility: false,
                              isPartnerFlow: true,
                              ma_co_so: '',
                              ten_co_so_search: '',
                              showFacilitySuggestions: false,
                              ten_co_so_moi: '',
                              dia_chi_co_so: '',
                              tinh_thanh: 'Đồng Nai',
                              ma_goi_dich_vu: '',
                              so_thang: 1,
                              ten_chu_san: '',
                              ten_dang_nhap: '',
                              email: '',
                              so_dien_thoai: '',
                              dia_chi: '',
                              mat_khau: '',
                              isSaving: false
                            })}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow cursor-pointer"
                          >
                            <Plus className="w-4 h-4" /> Thêm đối tác
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                            <th className="p-3 font-black">Cơ sở sân</th>
                            <th className="p-3 font-black">Chủ sân</th>
                            <th className="p-3 font-black">Gói đang dùng</th>
                            <th className="p-3 font-black">Số sân (Dùng / Tối đa)</th>
                            <th className="p-3 font-black">Quyền POS & Voucher</th>
                            <th className="p-3 font-black">Hết hạn & Trạng thái</th>
                            <th className="p-3 font-black text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/40">
                          {filteredFacilities.length === 0 ? (
                            <tr><td colSpan={7} className="p-6 text-center text-slate-400">Không tìm thấy cơ sở đối tác nào.</td></tr>
                          ) : filteredFacilities.map((cs, index) => {
                            const overQuota = cs.so_san_toi_da && Number(cs.so_san_hien_tai) >= Number(cs.so_san_toi_da);
                            return (
                              <tr key={cs.ma_co_so} className="hover:bg-emerald-500/5">
                                <td className="p-3 font-black">
                                  {cs.ten_co_so}
                                  <div className="text-[11px] font-normal text-slate-400">{cs.tinh_thanh} • ID #{cs.ma_co_so}</div>
                                </td>
                                <td className="p-3">
                                  <div className="font-bold">{cs.ten_chu_san}</div>
                                  <div className="text-[11px] text-slate-400">{cs.sdt_chu_san || cs.email_chu_san || '—'}</div>
                                  {Number(cs.tai_khoan_bi_vo_hieu_hoa) === 1 && <div className="text-[10px] font-black text-rose-500">TÀI KHOẢN ĐÃ VÔ HIỆU HÓA</div>}
                                </td>
                                <td className="p-3">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-black text-[11px]">
                                    <Crown className="w-3 h-3" /> {cs.ten_goi}
                                  </span>
                                </td>
                                <td className="p-3 font-bold">
                                  <span className={overQuota ? 'text-amber-500 font-black' : 'text-emerald-500 font-black'}>
                                    {cs.so_san_hien_tai}
                                  </span>
                                  <span className="text-slate-400"> / {cs.so_san_toi_da ? `${cs.so_san_toi_da} sân` : '∞ không giới hạn'}</span>
                                </td>
                                <td className="p-3 space-x-1 whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${Number(cs.co_man_hinh_quay_pos) === 1 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-slate-500/15 text-slate-400'}`}>
                                    POS: {Number(cs.co_man_hinh_quay_pos) === 1 ? 'Bật' : 'Khóa'}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${Number(cs.co_voucher) === 1 ? 'bg-purple-500/15 text-purple-400' : 'bg-slate-500/15 text-slate-400'}`}>
                                    Voucher: {Number(cs.co_voucher) === 1 ? 'Bật' : 'Khóa'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="font-mono text-[11px]">
                                    {cs.ngay_het_han_goi ? String(cs.ngay_het_han_goi).substring(0, 10) : 'Vĩnh viễn'}
                                  </div>
                                  <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                    cs.trang_thai_goi === 'HET_HAN'
                                      ? 'bg-rose-500/20 text-rose-400'
                                      : cs.trang_thai_goi === 'SAP_HET_HAN'
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : 'bg-emerald-500/20 text-emerald-400'
                                  }`}>
                                    {cs.trang_thai_goi === 'KHONG_GIOI_HAN' ? 'Không thời hạn'
                                      : cs.trang_thai_goi === 'HET_HAN' ? 'Đã hết hạn'
                                      : cs.trang_thai_goi === 'SAP_HET_HAN' ? 'Sắp hết hạn'
                                      : cs.trang_thai_goi === 'CHUA_GAN' ? 'Chưa gán gói'
                                      : 'Đang hiệu lực'}
                                  </span>
                                </td>
                                <td className="p-3 text-right whitespace-nowrap">
                                  <div
                                    className="relative inline-block"
                                    onMouseEnter={(event) => {
                                      const trigger = event.currentTarget.querySelector<HTMLButtonElement>('button');
                                      if (trigger) openPartnerActionsMenu(cs, trigger);
                                    }}
                                    onMouseLeave={closePartnerActionsMenuSoon}
                                  >
                                    <button
                                      type="button"
                                      aria-label={`Thao tác cơ sở ${cs.ten_co_so}`}
                                      aria-expanded={partnerActionsMenu?.ma_co_so === Number(cs.ma_co_so)}
                                      onClick={(event) => openPartnerActionsMenu(cs, event.currentTarget)}
                                      className={`p-2 rounded-lg border transition-colors ${isDarkMode ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-200 hover:bg-slate-100'}`}
                                    >
                                      <Menu className="w-4 h-4" />
                                    </button>
                                    {partnerActionsMenu?.ma_co_so === Number(cs.ma_co_so) && typeof document !== 'undefined' && createPortal(
                                      <div
                                        role="menu"
                                        onMouseEnter={clearPartnerActionsCloseTimer}
                                        onMouseLeave={closePartnerActionsMenuSoon}
                                        style={{ top: partnerActionsMenu.top, left: partnerActionsMenu.left }}
                                        className={`fixed z-[9999] flex min-w-48 flex-col rounded-xl border p-1.5 text-left shadow-2xl ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'}`}
                                      >
                                      {!cs.ma_chu_san || Number(cs.tai_khoan_bi_vo_hieu_hoa) === 1 ? (
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            closePartnerActionsMenu();
                                            setOwnerEditModal({
                                              isNew: true,
                                              ma_co_so: cs.ma_co_so,
                                              ten_co_so: cs.ten_co_so,
                                              ten_chu_san: '',
                                              ten_dang_nhap: '',
                                              email: '',
                                              so_dien_thoai: cs.so_dien_thoai_chu_san || '',
                                              dia_chi: cs.dia_chi || '',
                                              mat_khau: '',
                                              isSaving: false
                                            });
                                          }}
                                          className="w-full px-3 py-2 rounded-lg text-xs font-bold text-left hover:bg-emerald-500/10"
                                        >
                                          {cs.ma_chu_san ? 'Cấp tài khoản chủ sân mới' : 'Cấp tài khoản chủ sân'}
                                        </button>
                                      ) : !Number(cs.tai_khoan_bi_vo_hieu_hoa) ? (
                                        <>
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              closePartnerActionsMenu();
                                              setOwnerEditModal({
                                                ...cs,
                                                ma_chu_san: cs.ma_chu_san,
                                                ten_chu_san: cs.ten_chu_san,
                                                ten_dang_nhap: cs.ten_dang_nhap_chu_san || '',
                                                email: cs.email_chu_san || '',
                                                so_dien_thoai: cs.sdt_chu_san || '',
                                                dia_chi: cs.dia_chi_chu_san || '',
                                                mat_khau: '',
                                                isSaving: false
                                              });
                                            }}
                                            className="w-full px-3 py-2 rounded-lg text-xs font-bold text-left hover:bg-blue-500/10"
                                          >
                                            Sửa tài khoản / đặt lại mật khẩu
                                          </button>
                                          <button
                                            type="button"
                                            role="menuitem"
                                            onClick={() => {
                                              closePartnerActionsMenu();
                                              deleteOwnerAccount({
                                                ma_chu_san: cs.ma_chu_san,
                                                ten_chu_san: cs.ten_chu_san
                                              });
                                            }}
                                            className={`w-full px-3 py-2 rounded-lg text-xs font-bold text-left hover:bg-rose-500/10 ${isDarkMode ? 'text-rose-300' : 'text-rose-600'}`}
                                          >
                                            Vô hiệu hóa tài khoản
                                          </button>
                                        </>
                                      ) : (
                                        <div className={`px-3 py-2 text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>Tài khoản đã vô hiệu hóa</div>
                                      )}
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          closePartnerActionsMenu();
                                          setAssignCoSoPackageModal({
                                            isOpen: true,
                                            coSo: cs,
                                            ma_goi_dich_vu: Number(cs.ma_goi_dich_vu || goiDichVuList[0]?.id || 1),
                                            so_thang: 1,
                                            gia_thuc_thu: '',
                                            ghi_chu: ''
                                          });
                                        }}
                                        className="w-full px-3 py-2 rounded-lg text-xs font-bold text-left hover:bg-amber-500/10"
                                      >
                                        Cấp / đổi gói
                                      </button>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          closePartnerActionsMenu();
                                          deactivateFacility(cs);
                                        }}
                                        className={`w-full px-3 py-2 rounded-lg text-xs font-bold text-left hover:bg-rose-500/10 ${isDarkMode ? 'text-rose-300' : 'text-rose-600'}`}
                                      >
                                        Vô hiệu hóa cơ sở
                                      </button>
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          closePartnerActionsMenu();
                                          permanentlyDeleteFacility(cs);
                                        }}
                                        className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-bold hover:bg-rose-500/10 ${isDarkMode ? 'text-rose-300' : 'text-rose-600'}`}
                                      >
                                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                        Xóa vĩnh viễn
                                      </button>
                                      </div>,
                                      document.body
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Modal Chỉnh Sửa Cấu Hình Gói Dịch Vụ */}
                  {editGoiModal.isOpen && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <form
                        onSubmit={handleSaveGoiDichVu}
                        className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                          <h4 className="text-base font-black flex items-center gap-2">
                            <Crown className="w-5 h-5 text-amber-500" />
                            {editGoiModal.isNew ? 'Thêm Gói Phần Mềm' : `Chỉnh Sửa ${editGoiModal.data.ten_goi}`}
                          </h4>
                          <button type="button" onClick={() => setEditGoiModal({ isOpen: false, isNew: false, data: {} })} className="p-1 rounded-lg hover:bg-slate-200/20 cursor-pointer">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="font-bold block mb-1">Mã gói *</label>
                            <input
                              type="text"
                              required
                              maxLength={30}
                              pattern="[A-Za-z0-9_-]+"
                              placeholder="Ví dụ: GOI_4_NANG_CAO"
                              value={editGoiModal.data.ma_goi || ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, ma_goi: e.target.value.toUpperCase() } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none uppercase ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Tên gói</label>
                            <input
                              type="text"
                              required
                              value={editGoiModal.data.ten_goi || ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, ten_goi: e.target.value } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Giá thuê / tháng (VNĐ)</label>
                            <input
                              type="number"
                              min={0}
                              required
                              value={editGoiModal.data.gia_thang ?? 0}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, gia_thang: e.target.value } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                            <label className="font-bold block mb-1">Số sân tối đa (để trống = ∞)</label>
                            <input
                              type="number"
                              min={1}
                              placeholder="Không giới hạn"
                              value={editGoiModal.data.so_san_toi_da ?? ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, so_san_toi_da: e.target.value ? Number(e.target.value) : null } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                            <div>
                              <label className="font-bold block mb-1">Thứ tự hiển thị</label>
                              <input
                                type="number"
                                min={1}
                                required
                                value={editGoiModal.data.thu_tu ?? 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, thu_tu: Number(e.target.value) } }))}
                                className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              />
                            </div>
                            <div className="flex flex-col justify-center gap-2 pt-2">
                              <label className="flex items-center gap-2 font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Number(editGoiModal.data.trang_thai) === 1}
                                  onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, trang_thai: e.target.checked ? 1 : 0 } }))}
                                />
                                Đang hoạt động
                              </label>
                              <label className="flex items-center gap-2 font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Number(editGoiModal.data.noi_bat) === 1}
                                  onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, noi_bat: e.target.checked ? 1 : 0 } }))}
                                />
                                Gói nổi bật
                              </label>
                            </div>
                          </div>
                          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_dashboard_chu_san) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_dashboard_chu_san: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở Dashboard Chủ Sân
                            </label>
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_bao_cao_doanh_thu) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_bao_cao_doanh_thu: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở báo cáo doanh thu
                            </label>
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_man_hinh_quay_pos) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_man_hinh_quay_pos: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở Màn hình quầy POS & Nhân viên
                            </label>
                            <label className="flex items-center gap-2 font-bold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Number(editGoiModal.data.co_voucher) === 1}
                                onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, co_voucher: e.target.checked ? 1 : 0 } }))}
                              />
                              Mở Kho Voucher & Khuyến mãi
                            </label>
                          </div>
                          <div className="sm:col-span-2 text-xs">
                            <label className="font-bold block mb-1">Mô tả ngắn</label>
                          <textarea
                            rows={2}
                            value={editGoiModal.data.mo_ta_ngan || ''}
                            onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, mo_ta_ngan: e.target.value } }))}
                            className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                          </div>
                          <div className="sm:col-span-2 text-xs">
                            <label className="font-bold block mb-1">Danh sách tính năng (mỗi dòng một tính năng)</label>
                            <textarea
                              rows={5}
                              value={editGoiModal.data.features_text || ''}
                              onChange={(e) => setEditGoiModal((p) => ({ ...p, data: { ...p.data, features_text: e.target.value } }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button type="button" onClick={() => setEditGoiModal({ isOpen: false, isNew: false, data: {} })} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-500/20 cursor-pointer">Hủy</button>
                          <button type="submit" disabled={editGoiModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer">
                            {editGoiModal.isSaving ? 'Đang lưu...' : (editGoiModal.isNew ? 'Thêm Gói' : 'Lưu Thay Đổi')}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {deleteGoiModal.isOpen && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-rose-900/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-xl bg-rose-500/15 text-rose-500"><Trash2 className="w-5 h-5" /></div>
                          <div>
                            <h4 className="font-black">Xóa gói {deleteGoiModal.data?.ten_goi}?</h4>
                            <p className="text-xs text-slate-400 mt-1">
                              Gói sẽ ngừng được áp dụng mới. Các cơ sở đang dùng gói và lịch sử thanh toán vẫn được giữ nguyên.
                            </p>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={deleteGoiModal.isDeleting}
                            onClick={() => setDeleteGoiModal({ isOpen: false, data: null, isDeleting: false })}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-500/20 disabled:opacity-50"
                          >
                            Hủy
                          </button>
                          <button
                            type="button"
                            disabled={deleteGoiModal.isDeleting}
                            onClick={handleDeleteGoiDichVu}
                            className="px-4 py-2 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50"
                          >
                            {deleteGoiModal.isDeleting ? 'Đang xóa...' : 'Xóa gói'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Modal Cấp / Đổi / Gia Hạn Gói Cho Cơ Sở */}
                  {assignCoSoPackageModal.isOpen && assignCoSoPackageModal.coSo && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <form
                        onSubmit={handleAssignCoSoPackage}
                        className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
                          <h4 className="text-base font-black flex items-center gap-2">
                            <Crown className="w-5 h-5 text-amber-500" /> Cấp / Đổi Gói Cho Cơ Sở
                          </h4>
                          <button
                            type="button"
                            onClick={() => setAssignCoSoPackageModal((p) => ({ ...p, isOpen: false, coSo: null }))}
                            className="p-1 rounded-lg hover:bg-slate-200/20 cursor-pointer"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                        <div className={`p-3 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                          <div className="font-black text-sm">{assignCoSoPackageModal.coSo.ten_co_so}</div>
                          <div className="text-slate-400 mt-0.5">
                            Chủ sân: {assignCoSoPackageModal.coSo.ten_chu_san} • Đang có {assignCoSoPackageModal.coSo.so_san_hien_tai} sân
                          </div>
                        </div>
                        <div className="space-y-3 text-xs">
                          <div>
                            <label className="font-bold block mb-1">Chọn Gói Phần Mềm</label>
                            <select
                              value={assignCoSoPackageModal.ma_goi_dich_vu}
                              onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, ma_goi_dich_vu: Number(e.target.value) }))}
                              className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            >
                              {goiDichVuList
                                .filter((g) => Number(g.trang_thai) === 1 || Number(g.id) === Number(assignCoSoPackageModal.ma_goi_dich_vu))
                                .map((g) => (
                                <option key={g.id} value={g.id} disabled={Number(g.trang_thai) !== 1}>
                                  {g.ten_goi}{Number(g.trang_thai) === 1 ? '' : ' (Đã ngừng)'} ({Number(g.gia_thang || 0).toLocaleString('vi-VN')}đ/tháng)
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="font-bold block mb-1">Thời hạn gia hạn</label>
                              <select
                                value={assignCoSoPackageModal.so_thang}
                                onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, so_thang: Number(e.target.value) }))}
                                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              >
                                <option value={1}>1 tháng</option>
                                <option value={3}>3 tháng</option>
                                <option value={6}>6 tháng</option>
                                <option value={12}>12 tháng</option>
                                <option value={0}>Không giới hạn (Vĩnh viễn)</option>
                              </select>
                            </div>
                            <div>
                              <label className="font-bold block mb-1">Số tiền thực thu (VNĐ)</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="Mặc định theo giá gói"
                                value={assignCoSoPackageModal.gia_thuc_thu}
                                onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, gia_thuc_thu: e.target.value }))}
                                className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                              />
                            </div>
                          </div>
                          <div>
                            <label className="font-bold block mb-1">Ghi chú thanh toán / cấp gói</label>
                            <input
                              type="text"
                              placeholder="VD: Chuyển khoản gia hạn Gói 2..."
                              value={assignCoSoPackageModal.ghi_chu}
                              onChange={(e) => setAssignCoSoPackageModal((p) => ({ ...p, ghi_chu: e.target.value }))}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setAssignCoSoPackageModal((p) => ({ ...p, isOpen: false, coSo: null }))}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-500/20 cursor-pointer"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={assignCoSoPackageModal.isSaving}
                            className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                          >
                            {assignCoSoPackageModal.isSaving ? 'Đang xử lý...' : 'Xác Nhận Cấp Gói'}
                          </button>
                        </div>
                      </form>
                    </div>
                  )}
                  {isOwnerRequestsModalOpen && (() => {
                    const pendingStatuses = ['CHO_DUYET', 'CHO_DUYET_CO_SO', 'CHO_MUA_GOI', 'CHO_THANH_TOAN'];
                    const activePackages = goiDichVuList.filter((g) => Number(g.trang_thai) === 1);
                    const pkg2 = activePackages.find((g) => g.ma_goi === 'GOI_2_TIEU_CHUAN') || activePackages[1] || activePackages[0];
                    const filteredRequests = adminYeuCauChuSan.filter((yc) => {
                      if (ownerRequestsFilter === 'PENDING' && !pendingStatuses.includes(yc.trang_thai)) return false;
                      if (ownerRequestsFilter === 'DA_DUYET' && yc.trang_thai !== 'DA_DUYET') return false;
                      if (ownerRequestsFilter === 'TU_CHOI' && yc.trang_thai !== 'TU_CHOI') return false;
                      const q = ownerRequestsSearch.trim().toLowerCase();
                      if (!q) return true;
                      return `${yc.ten_co_so || ''} ${yc.ho_ten || ''} ${yc.email || ''} ${yc.so_dien_thoai || ''} ${yc.tinh_thanh || ''}`.toLowerCase().includes(q);
                    });
                    return (
                      <div
                        className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
                        onClick={(event) => {
                          if (event.target === event.currentTarget) setIsOwnerRequestsModalOpen(false);
                        }}
                      >
                        <div className={`w-full max-w-6xl max-h-[90vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${isDarkMode ? 'bg-[#0b132b] border-amber-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                          <div className={`p-4 sm:p-5 border-b flex flex-wrap items-center justify-between gap-3 ${isDarkMode ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'}`}>
                            <div>
                              <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                                <FileText className="w-5 h-5 text-amber-500" />
                                Danh Sách Yêu Cầu Đăng Ký & Dùng Thử ({filteredRequests.length})
                              </h3>
                              <p className="text-xs text-slate-400 mt-0.5">
                                Xem, chỉnh sửa hoặc phê duyệt yêu cầu dùng thử Gói 2 và nhận quyền quản lý cơ sở
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsOwnerRequestsModalOpen(false)}
                              className={`p-2 rounded-xl transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-600'}`}
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </div>

                          <div className={`px-4 sm:px-5 py-3 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {[
                                { id: 'ALL', label: `Tất cả (${adminYeuCauChuSan.length})` },
                                { id: 'PENDING', label: `Chờ duyệt (${adminYeuCauChuSan.filter((y) => pendingStatuses.includes(y.trang_thai)).length})` },
                                { id: 'DA_DUYET', label: `Đã duyệt (${adminYeuCauChuSan.filter((y) => y.trang_thai === 'DA_DUYET').length})` },
                                { id: 'TU_CHOI', label: `Từ chối (${adminYeuCauChuSan.filter((y) => y.trang_thai === 'TU_CHOI').length})` }
                              ].map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setOwnerRequestsFilter(tab.id as any)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                    ownerRequestsFilter === tab.id
                                      ? 'bg-amber-500 text-slate-950 font-black'
                                      : isDarkMode
                                        ? 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>
                            <div className="relative w-full sm:w-72">
                              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                              <input
                                type="text"
                                value={ownerRequestsSearch}
                                onChange={(e) => setOwnerRequestsSearch(e.target.value)}
                                placeholder="Tìm cơ sở, họ tên, email, SĐT..."
                                className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs font-semibold outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900'}`}
                              />
                            </div>
                          </div>

                          <div className="flex-1 overflow-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead className="sticky top-0 z-10">
                                <tr className={`border-b ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                                  <th className="p-3 font-black">Cơ sở sân</th>
                                  <th className="p-3 font-black">Người đăng ký</th>
                                  <th className="p-3 font-black">Liên hệ</th>
                                  <th className="p-3 font-black">Gói đề xuất</th>
                                  <th className="p-3 font-black">Ghi chú</th>
                                  <th className="p-3 font-black">Trạng thái</th>
                                  <th className="p-3 font-black text-right">Thao tác</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200/50 dark:divide-slate-800/50">
                                {filteredRequests.length === 0 ? (
                                  <tr>
                                    <td colSpan={7} className="p-8 text-center text-slate-400">
                                      Không có yêu cầu nào phù hợp.
                                    </td>
                                  </tr>
                                ) : filteredRequests.map((yc) => {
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
                                    <tr key={yc.id} className="hover:bg-amber-500/5">
                                      <td className="p-3 font-bold">
                                        {yc.ten_co_so}
                                        <div className="text-[11px] text-slate-400 font-normal">
                                          {yc.dia_chi}{yc.tinh_thanh ? `, ${yc.tinh_thanh}` : ''}
                                        </div>
                                        {isNewFacilityRequest && (
                                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-500 text-[10px] font-black">
                                            CƠ SỞ MỚI
                                          </span>
                                        )}
                                      </td>
                                      <td className="p-3 font-bold">{yc.ho_ten}</td>
                                      <td className="p-3">
                                        {yc.so_dien_thoai}
                                        <div className="text-[11px] text-slate-400">{yc.email}</div>
                                      </td>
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
                                      <td className="p-3 max-w-[180px] truncate">{yc.ghi_chu_xac_minh || '—'}</td>
                                      <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                          yc.trang_thai === 'DA_DUYET' ? 'bg-emerald-500/20 text-emerald-500' :
                                          yc.trang_thai === 'TU_CHOI' ? 'bg-rose-500/20 text-rose-500' :
                                          yc.trang_thai === 'CHO_THANH_TOAN' ? 'bg-orange-500/20 text-orange-500' : 'bg-amber-500/20 text-amber-500'
                                        }`}>{yc.trang_thai}</span>
                                        {yc.ten_dang_nhap_chu_san && (
                                          <div className="mt-1 text-[10px] text-slate-400">Tài khoản: {yc.ten_dang_nhap_chu_san}</div>
                                        )}
                                      </td>
                                      <td className="p-3 text-right whitespace-nowrap">
                                        <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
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
                                                <button
                                                  type="button"
                                                  onClick={() => handleApproveClaimOwner(yc.id, 'TU_CHOI')}
                                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                                >
                                                  Từ chối
                                                </button>
                                              )}
                                            </div>
                                          )}
                                          {yc.trang_thai !== 'DA_DUYET' && !needsFacilityApproval && !isPurchaseRequest && (!isNewFacilityRequest || Boolean(yc.ma_co_so)) && yc.trang_thai !== 'CHO_THANH_TOAN' && yc.trang_thai !== 'CHO_MUA_GOI' && (
                                            <button
                                              type="button"
                                              onClick={() => setClaimEditModal({
                                                ...yc,
                                                la_dung_thu: Number(yc.la_dung_thu) === 1,
                                                ma_goi_dich_vu: Number(yc.ma_goi_dich_vu || pkg2?.id || 0),
                                                isSaving: false
                                              })}
                                              className={`px-2 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-300' : 'bg-slate-100 hover:bg-slate-200 text-blue-700'}`}
                                            >
                                              <Edit2 className="w-3 h-3" /> Xem / sửa
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => deleteOwnerClaim(yc)}
                                            className="px-2 py-1 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            <Trash2 className="w-3 h-3" /> Xóa
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                  {ownerEditModal && (
                    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          saveOwnerAccount();
                        }}
                        className={`w-full ${ownerEditModal.isPartnerFlow ? 'max-w-4xl max-h-[92vh] overflow-y-auto' : 'max-w-lg'} my-auto rounded-2xl border p-5 shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-blue-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="text-lg font-black">
                              {ownerEditModal.isPartnerFlow ? 'Thêm đối tác & cơ sở' : ownerEditModal.isNew ? 'Cấp tài khoản Chủ sân' : 'Sửa tài khoản Chủ sân'}
                            </h3>
                            <p className="text-xs text-slate-400 mt-1">
                              {ownerEditModal.isPartnerFlow
                                ? 'Chọn cơ sở đã có hoặc tạo mới; có thể gán gói ngay hoặc bổ sung sau.'
                                : ownerEditModal.isNew
                                  ? `Tài khoản sẽ được gắn với ${ownerEditModal.ten_co_so}.`
                                  : 'Để trống mật khẩu mới nếu không muốn đổi.'}
                            </p>
                          </div>
                          <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="p-2 rounded-lg hover:bg-slate-700/50">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className={ownerEditModal.isPartnerFlow ? 'grid grid-cols-1 md:grid-cols-2 gap-3 mt-4' : 'space-y-3 mt-4'}>
                          {ownerEditModal.isPartnerFlow && !ownerEditModal.isNewFacility && (() => {
                            const sportOptions = Array.from(new Set([
                              'Bóng Đá', 'Quần Vợt', 'Cầu Lông', 'Bóng Rổ', 'Bóng Bàn', 'Pickleball', 'Bóng Chuyền',
                              ...adminAvailablePartnerFacilities.map((f) => String(f.loai_san_chinh || 'Bóng Đá').trim()).filter(Boolean)
                            ]));
                            const provinceOptions = Array.from(
                              new Set(adminAvailablePartnerFacilities.map((f) => String(f.tinh_thanh || '').trim()).filter(Boolean))
                            ).sort((a, b) => a.localeCompare(b, 'vi'));
                            const filteredBySportAndProvince = adminAvailablePartnerFacilities.filter((f) => {
                              const fSport = String(f.loai_san_chinh || 'Bóng Đá').trim();
                              const fProv = String(f.tinh_thanh || '').trim();
                              if (partnerFacilitySportFilter !== 'ALL' && fSport !== partnerFacilitySportFilter) return false;
                              if (partnerFacilityProvinceFilter !== 'ALL' && fProv !== partnerFacilityProvinceFilter) return false;
                              return true;
                            });
                            const selectedFacilityId = Number(ownerEditModal.ma_co_so);
                            const searchText = selectedFacilityId ? '' : String(ownerEditModal.ten_co_so_search || '').trim().toLocaleLowerCase('vi');
                            const matchingFacilities = filteredBySportAndProvince.filter((facility) =>
                              `${facility.ten_co_so || ''} ${facility.dia_chi || ''} ${facility.tinh_thanh || ''}`
                                .toLocaleLowerCase('vi')
                                .includes(searchText)
                            );
                            return (
                            <div className={`md:col-span-2 space-y-3 rounded-xl border p-3 ${isDarkMode ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-bold">Loại sân thể thao</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-400">Lọc tỉnh:</span>
                                    <select
                                      value={partnerFacilityProvinceFilter}
                                      onChange={(e) => {
                                        setPartnerFacilityProvinceFilter(e.target.value);
                                        setOwnerEditModal((current: any) => ({
                                          ...current,
                                          ma_co_so: '',
                                          ten_co_so_search: '',
                                          showFacilitySuggestions: true
                                        }));
                                      }}
                                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold outline-none cursor-pointer ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-800'}`}
                                    >
                                      <option value="ALL">Tất cả tỉnh ({adminAvailablePartnerFacilities.length})</option>
                                      {provinceOptions.map((prov) => (
                                        <option key={prov} value={prov}>{prov}</option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {['ALL', ...sportOptions].map((sport) => {
                                    const isAll = sport === 'ALL';
                                    const active = partnerFacilitySportFilter === sport;
                                    return (
                                      <button
                                        key={sport}
                                        type="button"
                                        onClick={() => {
                                          setPartnerFacilitySportFilter(sport);
                                          setOwnerEditModal((current: any) => ({
                                            ...current,
                                            ma_co_so: '',
                                            ten_co_so_search: '',
                                            showFacilitySuggestions: true
                                          }));
                                        }}
                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                                          active
                                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                            : isDarkMode
                                              ? 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                                              : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                                        }`}
                                      >
                                        {isAll ? 'Tất cả môn' : sport}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] items-end gap-3">
                              <div ref={partnerFacilityDropdownRef} className="block min-w-0 text-xs font-bold">
                                <div className="mb-1.5 flex items-center justify-between gap-2">
                                  <label htmlFor="partner-facility-search" className="block">Chọn cơ sở đã có *</label>
                                  <span className="text-[11px] font-semibold text-slate-400">
                                    {matchingFacilities.length}/{adminAvailablePartnerFacilities.length} cơ sở phù hợp
                                  </span>
                                </div>
                                <div className="relative">
                                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                  <input
                                    id="partner-facility-search"
                                    type="text"
                                    role="combobox"
                                    aria-autocomplete="list"
                                    aria-expanded={Boolean(ownerEditModal.showFacilitySuggestions)}
                                    aria-controls="partner-facility-suggestions"
                                    autoComplete="off"
                                    placeholder="Tìm hoặc chọn tên cơ sở..."
                                    value={ownerEditModal.ten_co_so_search || ''}
                                    onFocus={() => setOwnerEditModal((current: any) => ({ ...current, showFacilitySuggestions: true }))}
                                    onBlur={() => setOwnerEditModal((current: any) => ({ ...current, showFacilitySuggestions: false }))}
                                    onChange={(event) => setOwnerEditModal((current: any) => ({
                                      ...current,
                                      ma_co_so: '',
                                      ten_co_so_search: event.target.value,
                                      showFacilitySuggestions: true
                                    }))}
                                    className={`w-full rounded-xl border py-2.5 pl-10 pr-10 outline-none transition focus:ring-2 focus:ring-emerald-500/30 ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'}`}
                                  />
                                  <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform ${ownerEditModal.showFacilitySuggestions ? 'rotate-180' : ''}`} />
                                  {ownerEditModal.showFacilitySuggestions && (
                                    <div
                                      id="partner-facility-suggestions"
                                      role="listbox"
                                      className={`absolute left-0 right-0 top-full z-[130] mt-2 max-h-56 overflow-y-auto rounded-xl border p-1.5 shadow-2xl ${isDarkMode ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-white'}`}
                                    >
                                      {isLoadingPartnerFacilities ? (
                                        <p className="px-3 py-2.5 text-xs font-medium text-slate-400">Đang tải danh sách cơ sở...</p>
                                      ) : partnerFacilitiesLoadError ? (
                                        <p className="px-3 py-2.5 text-xs font-medium text-rose-500">{partnerFacilitiesLoadError}</p>
                                      ) : matchingFacilities.length === 0 ? (
                                        <p className="px-3 py-2.5 text-xs font-medium text-slate-400">Không có cơ sở phù hợp với bộ lọc; thử đổi môn/tỉnh hoặc tạo cơ sở mới.</p>
                                      ) : matchingFacilities.map((facility) => (
                                          <button
                                            key={facility.ma_co_so}
                                            type="button"
                                            role="option"
                                            aria-selected={selectedFacilityId === Number(facility.ma_co_so)}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={() => setOwnerEditModal((current: any) => ({
                                              ...current,
                                              ma_co_so: String(facility.ma_co_so),
                                              ten_co_so_search: facility.ten_co_so,
                                              showFacilitySuggestions: false
                                            }))}
                                            className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors ${selectedFacilityId === Number(facility.ma_co_so) ? 'bg-emerald-500/10 text-emerald-500' : isDarkMode ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'}`}
                                          >
                                            <div className="min-w-0">
                                              <div className="truncate font-bold">{facility.ten_co_so}</div>
                                              {facility.dia_chi && <div className="truncate text-[10px] text-slate-400">{facility.dia_chi}</div>}
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                              <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-500 text-[10px] font-bold">
                                                {facility.loai_san_chinh || 'Bóng Đá'}
                                              </span>
                                              {facility.tinh_thanh && (
                                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                                                  {facility.tinh_thanh}
                                                </span>
                                              )}
                                              {selectedFacilityId === Number(facility.ma_co_so) && <Check className="h-4 w-4 shrink-0" />}
                                            </div>
                                          </button>
                                        ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setOwnerEditModal((current: any) => ({ ...current, isNewFacility: true }))}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
                              >
                                <Plus className="w-4 h-4" /> Thêm cơ sở mới
                              </button>
                              </div>
                            </div>
                            );
                          })()}
                          {ownerEditModal.isPartnerFlow && ownerEditModal.isNewFacility && (
                            <div className={`md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3 rounded-xl border p-3 ${isDarkMode ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-emerald-200 bg-emerald-50/50'}`}>
                              <div className="md:col-span-3 flex items-center justify-between gap-2">
                                <p className="text-[11px] font-black uppercase tracking-wide text-emerald-500">Thông tin cơ sở mới</p>
                                <button
                                  type="button"
                                  onClick={() => setOwnerEditModal((current: any) => ({ ...current, isNewFacility: false }))}
                                  className="text-[11px] font-black text-emerald-500 hover:text-emerald-400"
                                >
                                  Chọn cơ sở đã có
                                </button>
                              </div>
                              <label className="block text-xs font-bold space-y-1.5">
                                <span>Tên cơ sở *</span>
                                <input required maxLength={150} value={ownerEditModal.ten_co_so_moi || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ten_co_so_moi: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                              </label>
                              <label className="block text-xs font-bold space-y-1.5">
                                <span>Địa chỉ cơ sở *</span>
                                <input required maxLength={255} value={ownerEditModal.dia_chi_co_so || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, dia_chi_co_so: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                              </label>
                              <label className="block text-xs font-bold space-y-1.5">
                                <span>Tỉnh / Thành phố *</span>
                                <input required maxLength={100} value={ownerEditModal.tinh_thanh || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, tinh_thanh: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                              </label>
                            </div>
                          )}
                          {ownerEditModal.isPartnerFlow && (
                            <div className={`md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border p-3 ${isDarkMode ? 'border-slate-700 bg-slate-900/50' : 'border-slate-200 bg-slate-50'}`}>
                              <p className="sm:col-span-2 text-[11px] font-black uppercase tracking-wide text-blue-500">Gói phần mềm *</p>
                              <label className="block text-xs font-bold space-y-1.5">
                                <span>Gói ban đầu *</span>
                                <select
                                  required
                                  value={ownerEditModal.ma_goi_dich_vu || ''}
                                  onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, ma_goi_dich_vu: event.target.value, so_thang: 1 }))}
                                  className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                                >
                                  <option value="">-- Chọn gói phần mềm * --</option>
                                  {goiDichVuList.filter((item) => Number(item.trang_thai) === 1).map((item) => (
                                    <option key={item.id} value={item.id}>
                                      {item.ten_goi} · {Number(item.gia_thang || 0).toLocaleString('vi-VN')} đ/tháng
                                    </option>
                                  ))}
                                </select>
                              </label>
                              {ownerEditModal.ma_goi_dich_vu ? (
                                <label className="block text-xs font-bold space-y-1.5">
                                  <span>Thời hạn gói</span>
                                  <select
                                    value={ownerEditModal.so_thang || 1}
                                    onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, so_thang: Number(event.target.value) }))}
                                    className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                                  >
                                    {[1, 3, 6, 12].map((months) => <option key={months} value={months}>{months} tháng</option>)}
                                  </select>
                                </label>
                              ) : (
                                <p className="self-center text-[11px] text-amber-500 font-semibold">Vui lòng chọn gói phần mềm để áp dụng cho đối tác.</p>
                              )}
                              {ownerEditModal.ma_goi_dich_vu && (
                                <p className="sm:col-span-2 text-[11px] text-slate-400">
                                Tạm tính theo giá niêm yết: {(
                                  Number(goiDichVuList.find((item) => Number(item.id) === Number(ownerEditModal.ma_goi_dich_vu))?.gia_thang || 0)
                                  * Number(ownerEditModal.so_thang || 1)
                                ).toLocaleString('vi-VN')} đ.
                                </p>
                              )}
                            </div>
                          )}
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
                            <input
                              required={Boolean(ownerEditModal.isNew)}
                              type="text"
                              inputMode="email"
                              maxLength={255}
                              placeholder="Nhập tên gmail (tự thêm @gmail.com)..."
                              value={ownerEditModal.email || ''}
                              onChange={(event) => {
                                const val = event.target.value;
                                if (val.endsWith('@') && val.indexOf('@') === val.length - 1 && val.length > 1) {
                                  const next = `${val}gmail.com`;
                                  setOwnerEditModal((current: any) => ({ ...current, email: next }));
                                  return;
                                }
                                setOwnerEditModal((current: any) => ({ ...current, email: val }));
                              }}
                              onBlur={(event) => {
                                const val = event.target.value.trim();
                                if (val && !val.includes('@')) {
                                  setOwnerEditModal((current: any) => ({ ...current, email: `${val}@gmail.com` }));
                                }
                              }}
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                            />
                          </label>
                          <label className="block text-xs font-bold space-y-1.5">
                            <span>Số điện thoại</span>
                            <input maxLength={20} value={ownerEditModal.so_dien_thoai || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, so_dien_thoai: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                          </label>
                          <label className="block text-xs font-bold space-y-1.5">
                            <span>Địa chỉ</span>
                            <input maxLength={255} value={ownerEditModal.dia_chi || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, dia_chi: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                          </label>
                          <label className="block text-xs font-bold space-y-1.5">
                            <span>{ownerEditModal.isNew ? 'Mật khẩu ban đầu *' : 'Mật khẩu mới'}</span>
                            <input required={Boolean(ownerEditModal.isNew)} type="password" minLength={8} maxLength={72} autoComplete="new-password" value={ownerEditModal.mat_khau || ''} onChange={(event) => setOwnerEditModal((current: any) => ({ ...current, mat_khau: event.target.value }))} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
                          </label>
                        </div>
                        <div className={`flex justify-end gap-2 pt-3 ${ownerEditModal.isPartnerFlow ? 'border-t border-slate-200/20 mt-3' : ''}`}>
                          <button type="button" disabled={ownerEditModal.isSaving} onClick={() => setOwnerEditModal(null)} className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-600/20 hover:bg-slate-600/30">Hủy</button>
                          <button type="submit" disabled={ownerEditModal.isSaving} className="px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">{ownerEditModal.isSaving ? 'Đang lưu...' : ownerEditModal.isPartnerFlow ? 'Tạo đối tác' : ownerEditModal.isNew ? 'Cấp tài khoản' : 'Lưu tài khoản'}</button>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })()}

    </>
  );
}
