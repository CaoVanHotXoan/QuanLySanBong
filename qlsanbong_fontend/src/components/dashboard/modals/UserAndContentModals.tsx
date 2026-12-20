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

export default function UserAndContentModals({ ctx }: { ctx: DashboardCtx }) {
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
  const [isExtractingBannerVideo, setIsExtractingBannerVideo] = useState(false);

  const isPinterestOrIframeVideo = (val?: string) => {
    const t = (val || '').trim();
    if (!t) return false;
    if (/<iframe\b/i.test(t)) return true;
    return /^https?:\/\/([^/]+\.)?(pinterest\.com|pin\.it|pinimg\.com)\b/i.test(t) && !/\.mp4(\?|$)/i.test(t);
  };

  const handleExtractBannerVideo = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed || isExtractingBannerVideo) return;
    try {
      setIsExtractingBannerVideo(true);
      const res = await contentService.extractBannerVideoUrl(trimmed);
      if (res?.success && res?.data?.video_url) {
        const extractedUrl = res.data.video_url;
        setBannerModal((prev) => ({
          ...prev,
          data: { ...prev.data, video_url: extractedUrl }
        }));
        setToastMessage({ type: 'success', message: '✅ Đã bóc tách được link video .mp4!' });
      } else {
        setToastMessage({ type: 'error', message: res?.message || 'Không thể lấy file .mp4 từ đường dẫn này!' });
      }
    } catch (err: any) {
      setToastMessage({
        type: 'error',
        message: err?.response?.data?.message || err?.message || 'Không thể lấy file .mp4 từ link/iframe này!'
      });
    } finally {
      setIsExtractingBannerVideo(false);
    }
  };

  return (
    <>
      {userModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-600" />
                {userModal.mode === 'ADD'
                  ? 'Thêm Tài Khoản Mới'
                  : Number(userModal.data.id) === 1
                    ? 'Đổi Mật Khẩu Quản Trị Hệ Thống'
                    : 'Cập Nhật Tài Khoản Người Dùng'}
              </h3>
              <button onClick={() => setUserModal({ isOpen: false, mode: 'ADD', data: {} })} className="cursor-pointer text-slate-400 hover:text-slate-600 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              {Number(userModal.data.id) !== 1 && (<>
              {/* Preview & Avatar URL */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 flex items-center gap-4">
                <div className="shrink-0">
                  {userModal.data.anh_dai_dien ? (
                    <img
                      src={userModal.data.anh_dai_dien}
                      alt="Preview"
                      className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500 shadow-md"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(userModal.data.ho_ten || 'User') + '&background=059669&color=fff';
                      }}
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-600/20 border-2 border-emerald-500 text-emerald-600 dark:text-emerald-300 font-black flex items-center justify-center text-lg shadow-inner">
                      {(userModal.data.ho_ten || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <label className="block font-black uppercase mb-1">Đường Dẫn Ảnh Đại Diện (Avatar URL)</label>
                  <input
                    type="url"
                    placeholder="https://images.unsplash.com/... hoặc link ảnh"
                    value={userModal.data.anh_dai_dien || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, anh_dai_dien: e.target.value } })}
                    className={`w-full p-2 rounded-xl border font-mono text-[11px] ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <span className="text-[10px] text-slate-400">Có thể dán link ảnh từ Unsplash, Imgur hoặc Google</span>
                </div>
              </div>

              <div>
                <label className="block font-black uppercase mb-1">Họ Và Tên *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={userModal.data.ho_ten || ''}
                  onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, ho_ten: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Tên Đăng Nhập (Hoặc dùng Gmail)</label>
                  <input
                    type="text"
                    placeholder="VD: chusan_longbinh"
                    value={userModal.data.ten_dang_nhap || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, ten_dang_nhap: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Gmail / Email (Điền sau nếu chưa có)</label>
                  <input
                    type="email"
                    placeholder="user@gmail.com (không bắt buộc nếu có tên ĐN)"
                    value={userModal.data.email || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, email: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Số Điện Thoại</label>
                  <input
                    type="text"
                    placeholder="0987654321"
                    value={userModal.data.so_dien_thoai || ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, so_dien_thoai: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Vai Trò Hệ Thống</label>
                  <select
                    value={userModal.data.vai_tro || (portalMode === 'ADMIN' ? 'CHU_SAN' : 'NHAN_VIEN')}
                    onChange={(e) => setUserModal({
                      ...userModal,
                      data: {
                        ...userModal.data,
                        vai_tro: e.target.value as any,
                        ma_chu_san_quan_ly: e.target.value === 'NHAN_VIEN' ? userModal.data.ma_chu_san_quan_ly : null
                      }
                    })}
                    className={`w-full p-2.5 rounded-xl border font-black ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    {portalMode === 'ADMIN' ? (
                      <>
                        <option value="ADMIN">🛡️ ADMIN (Toàn quyền)</option>
                        <option value="CHU_SAN">🏟️ CHỦ SÂN (Đối tác quản lý sân)</option>
                        <option value="KHACH_HANG">⚽ KHÁCH HÀNG</option>
                      </>
                    ) : (
                      <option value="NHAN_VIEN">💼 NHÂN VIÊN (Quản lý sân)</option>
                    )}
                  </select>
                </div>
              </div>

              {portalMode === 'ADMIN' && userModal.data.vai_tro === 'NHAN_VIEN' && (
                <div>
                  <label className="block font-black uppercase mb-1">Thuộc Chủ Sân Quản Lý (Tùy chọn)</label>
                  <select
                    value={userModal.data.ma_chu_san_quan_ly ? String(userModal.data.ma_chu_san_quan_ly) : ''}
                    onChange={(e) => setUserModal({
                      ...userModal,
                      data: {
                        ...userModal.data,
                        ma_chu_san_quan_ly: e.target.value ? Number(e.target.value) : null
                      }
                    })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="">— Không gán / Nhân viên trực thuộc Sàn —</option>
                    {userList
                      .filter((cs) => cs.vai_tro === 'CHU_SAN' || cs.MaVaiTro === 4)
                      .map((cs) => (
                        <option key={cs.id} value={cs.id}>
                          🏟️ {cs.ho_ten} ({cs.email})
                        </option>
                      ))}
                  </select>
                </div>
              )}
              </>)}

              <div>
                <label className="block font-black uppercase mb-1">
                  {Number(userModal.data.id) === 1
                    ? 'Mật khẩu mới của tài khoản quản trị hệ thống *'
                    : `Mật Khẩu ${userModal.mode === 'EDIT' ? '(Để trống nếu giữ nguyên)' : '* (Mặc định: 123456)'}`}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    placeholder={Number(userModal.data.id) === 1
                      ? 'Nhập mật khẩu mới...'
                      : userModal.mode === 'EDIT' ? 'Nhập mật khẩu mới nếu muốn đổi...' : 'Nhập mật khẩu...'}
                    value={userModal.data.mat_khau !== undefined ? userModal.data.mat_khau : ''}
                    onChange={(e) => setUserModal({ ...userModal, data: { ...userModal.data, mat_khau: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button type="button" onClick={() => setUserModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg">
                  {Number(userModal.data.id) === 1 ? 'Đổi Mật Khẩu' : 'Lưu Tài Khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. Modal Vai Trò (Vai_Tro) */}
      {roleModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{roleModal.mode === 'ADD' ? '🛡️ Thêm Vai Trò Mới' : '✏️ Cập Nhật Vai Trò'}</h3>
              <button onClick={() => setRoleModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveRole} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Vai Trò (Ví dụ: QUAN_LY, KE_TOAN) *</label>
                <input
                  type="text"
                  value={roleModal.data.TenVaiTro || ''}
                  onChange={(e) => setRoleModal({ ...roleModal, data: { ...roleModal.data, TenVaiTro: e.target.value } })}
                  placeholder="QUAN_LY"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Mô Tả Quyền Hạn</label>
                <input
                  type="text"
                  value={roleModal.data.MoTa || ''}
                  onChange={(e) => setRoleModal({ ...roleModal, data: { ...roleModal.data, MoTa: e.target.value } })}
                  placeholder="Quản lý sân bóng và nhân sự quầy"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setRoleModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Vai Trò</button>
              </div>
            </form>
          </div>
        </div>
      )}


      {bannerModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl max-h-[calc(100vh-1.5rem)] overflow-y-auto p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-emerald-600" />
                <span>{bannerModal.mode === 'ADD' ? '🖼️ Thêm Banner Quảng Cáo' : '✏️ Cập Nhật Banner'}</span>
              </h3>
              <button
                onClick={() => setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBanner} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tiêu Đề Banner</label>
                <input
                  type="text"
                  value={bannerModal.data.tieu_de || ''}
                  onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, tieu_de: e.target.value } })}
                  placeholder="Ví dụ: Siêu Khuyến Mãi Giờ Vàng Mùa Hè"
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Loại Banner *</label>
                  <select
                    value={bannerModal.data.loai_banner || 'IMAGE'}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === 'IMAGE' || value === 'VIDEO') {
                        setBannerModal((current) => ({ ...current, data: { ...current.data, loai_banner: value } }));
                      }
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="IMAGE">🖼️ Hình Ảnh (Image)</option>
                    <option value="VIDEO">🎥 Video MP4 / WebM</option>
                  </select>
                </div>
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Thứ Tự Hiển Thị</label>
                  <input
                    type="number"
                    min="1"
                    value={bannerModal.data.thu_tu !== undefined && bannerModal.data.thu_tu !== null ? bannerModal.data.thu_tu : ''}
                    onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, thu_tu: parseCleanNumberInput(e.target.value) } })}
                    placeholder="Ví dụ: 1"
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              {/* 1. TẢI FILE ẢNH BANNER HOẶC DÁN LINK URL (CHỈ HIỂN THỊ KHI CHỌN LOẠI HÌNH ẢNH) */}
              {bannerModal.data.loai_banner !== 'VIDEO' && (
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Hình Ảnh Banner (Tải File từ máy hoặc Nhập URL) *</label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      required
                      value={bannerModal.data.hinh_anh || ''}
                      onChange={(e) => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, hinh_anh: e.target.value } })}
                      placeholder="https://... hoặc bấm nút Tải File Ảnh"
                      className={`w-full min-w-0 flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                    />
                    <label className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploadingImage}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadBannerFile(file, 'IMAGE');
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                  {bannerModal.data.hinh_anh && (
                    <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                      <img src={bannerModal.data.hinh_anh} alt="Preview" className="w-24 h-14 object-cover rounded-lg border border-slate-200 shadow-sm" />
                      <span className="text-[11px] text-slate-400 font-bold">✓ Ảnh xem trước hợp lệ</span>
                    </div>
                  )}
                </div>
              )}

              {/* 2. TẢI FILE VIDEO BANNER HOẶC DÁN LINK URL (CHỈ HIỂN THỊ KHI CHỌN LOẠI VIDEO) */}
              {bannerModal.data.loai_banner === 'VIDEO' && (
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">File Video Banner (Tải File, URL .mp4, Link Pinterest hoặc Mã &lt;iframe&gt;) *</label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      required
                      disabled={isExtractingBannerVideo}
                      value={bannerModal.data.video_url || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBannerModal({ ...bannerModal, data: { ...bannerModal.data, video_url: val } });
                        if (isPinterestOrIframeVideo(val)) {
                          handleExtractBannerVideo(val);
                        }
                      }}
                      placeholder="https://... (.mp4, link Pinterest, hoặc mã <iframe ...>)"
                      className={`w-full min-w-0 flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                    />
                    {isPinterestOrIframeVideo(bannerModal.data.video_url) && (
                      <button
                        type="button"
                        disabled={isExtractingBannerVideo}
                        onClick={() => handleExtractBannerVideo(bannerModal.data.video_url || '')}
                        className="px-3.5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all disabled:opacity-60"
                      >
                        {isExtractingBannerVideo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        <span>{isExtractingBannerVideo ? 'Đang lấy .mp4...' : 'Lấy .mp4'}</span>
                      </button>
                    )}
                    <label className="px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Video'}</span>
                      <input
                        type="file"
                        accept="video/mp4,video/webm,video/ogg,video/quicktime,video/x-msvideo,video/*"
                        disabled={isUploadingImage}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleUploadBannerFile(file, 'VIDEO');
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  </div>
                  {isExtractingBannerVideo && (
                    <div className="mt-2 p-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-500 dark:text-sky-300 flex items-center gap-2 text-[11px] font-bold">
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      <span>Đang tự động bóc tách file video .mp4 từ đường dẫn/iframe...</span>
                    </div>
                  )}
                  {bannerModal.data.video_url && !isExtractingBannerVideo && !isPinterestOrIframeVideo(bannerModal.data.video_url) && (
                    <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                      <video src={bannerModal.data.video_url} className="w-24 h-14 object-cover rounded-lg bg-black" muted autoPlay loop />
                      <span className="text-[11px] text-purple-400 font-bold">✓ Video xem trước hợp lệ</span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Link Điều Hướng (Khi khách bấm vào)</label>
                <input
                  type="text"
                  value={bannerModal.data.link_dieu_huong ?? bannerModal.data.lien_ket ?? ''}
                  onChange={(e) => setBannerModal((current) => ({ ...current, data: { ...current.data, link_dieu_huong: e.target.value } }))}
                  placeholder="/dat-san hoặc /tin-tuc hoặc https://..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="banner_status"
                      checked={Number(bannerModal.data.trang_thai) === 1}
                      onChange={() => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Hiển Thị Trên Trang Chủ</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="banner_status"
                      checked={Number(bannerModal.data.trang_thai) === 0}
                      onChange={() => setBannerModal({ ...bannerModal, data: { ...bannerModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Tạm Ẩn</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setBannerModal({ isOpen: false, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: 1, trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 14. Modal Chi Tiết Liên Hệ (Lien_He - Bố cục Ngang Gọn Gàng) */}
      {lienHeDetailModal.isOpen && lienHeDetailModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4 shrink-0">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <Mail className="w-5 h-5 text-emerald-600" />
                <span>Chi Tiết Phản Hồi Từ #{lienHeDetailModal.data.ho_ten}</span>
              </h3>
              <button
                onClick={() => setLienHeDetailModal({ isOpen: false, data: null })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto custom-scrollbar flex-1 pr-1 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* CỘT 1: THÔNG TIN VÀ NỘI DUNG YÊU CẦU CỦA KHÁCH */}
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-900/40 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Họ & tên:</span>
                      <span className="font-black text-sm text-slate-900 dark:text-white">{lienHeDetailModal.data.ho_ten}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Email:</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400 truncate max-w-[200px]">{lienHeDetailModal.data.email || '(Không có)'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Số điện thoại:</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{lienHeDetailModal.data.so_dien_thoai || '(Không có)'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400 font-bold">Ngày gửi:</span>
                      <span className="font-mono">{lienHeDetailModal.data.ngay_gui ? formatVNDate(lienHeDetailModal.data.ngay_gui) : '---'}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-emerald-900/30">
                      <span className="text-slate-400 font-bold">Trạng thái:</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${(lienHeDetailModal.data.trang_thai === 'DA_XU_LY' || (lienHeDetailModal.data as any).trang_thai_xu_ly === 'DA_XU_LY')
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                        {(lienHeDetailModal.data.trang_thai === 'DA_XU_LY' || (lienHeDetailModal.data as any).trang_thai_xu_ly === 'DA_XU_LY') ? '✓ Đã xử lý' : '⏳ Chưa xử lý'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-black uppercase text-[11px] text-slate-400 mb-1">Tiêu Đề Thư</label>
                    <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-[#070d1e] font-black text-slate-900 dark:text-white text-xs">
                      {lienHeDetailModal.data.tieu_de || '(Không có tiêu đề)'}
                    </div>
                  </div>

                  <div>
                    <label className="block font-black uppercase text-[11px] text-slate-400 mb-1">Nội Dung Tin Nhắn</label>
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-[#070d1e] text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                      {lienHeDetailModal.data.noi_dung}
                    </div>
                  </div>
                </div>

                {/* CỘT 2: NỘI DUNG ĐÃ PHẢN HỒI (NẾU CÓ) */}
                <div className="flex flex-col">
                  {lienHeDetailModal.data.noi_dung_tra_loi ? (
                    <div className="h-full flex flex-col">
                      <label className="block font-black uppercase text-[11px] text-emerald-600 dark:text-emerald-400 mb-1 flex items-center justify-between">
                        <span>✉️ Nội Dung Đã Phản Hồi Khách Hàng</span>
                        <span className="font-mono text-[10px] text-slate-500 font-normal">
                          {lienHeDetailModal.data.ngay_tra_loi ? formatVNDate(lienHeDetailModal.data.ngay_tra_loi) : ''}
                        </span>
                      </label>
                      <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200 whitespace-pre-wrap leading-relaxed flex-1 overflow-y-auto max-h-[300px]">
                        {lienHeDetailModal.data.noi_dung_tra_loi}
                      </div>
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 text-center">
                      <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div className="font-bold text-slate-700 dark:text-slate-300 text-xs">Yêu cầu này chưa được phản hồi</div>
                      <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                        Bạn có thể đóng cửa sổ này và bấm nút <strong>[Trả lời]</strong> ở danh sách ngoài để gửi email phản hồi trực tiếp tới khách hàng.
                      </p>
                    </div>
                  )}
                </div>

              </div>
            </div>

            <div className="flex justify-end items-center pt-3 border-t border-slate-200 dark:border-emerald-900/40 mt-4 shrink-0">
              <button
                type="button"
                onClick={() => setLienHeDetailModal({ isOpen: false, data: null })}
                className="px-6 py-2 rounded-xl font-black bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14.1. Modal Soạn Thư Trả Lời Liên Hệ (Gửi Gmail cho Khách hoặc Fallback về Admin) */}
      {replyLienHeModal.isOpen && replyLienHeModal.data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-7 rounded-3xl border shadow-2xl my-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2 text-blue-600 dark:text-blue-400">
                  <MessageSquareReply className="w-5 h-5" />
                  <span>Soạn Thư Phản Hồi Khách Hàng</span>
                </h3>
              </div>
              <button
                onClick={() => setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReplyLienHeSubmit} className="space-y-4 text-xs">
              {/* Thông tin người nhận */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-[#070d1e] border border-blue-200/80 dark:border-blue-900/40 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Người nhận:</span>
                  <span className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1 mt-0.5">
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    {replyLienHeModal.data.ho_ten}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Địa chỉ Email:</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 truncate block mt-0.5">
                    {replyLienHeModal.data.email ? `✉️ ${replyLienHeModal.data.email}` : '⚠️ (Khách không có email)'}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block font-bold">Số điện thoại:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    📞 {replyLienHeModal.data.so_dien_thoai || '---'}
                  </span>
                </div>
              </div>

              {/* Tóm tắt nội dung câu hỏi ban đầu */}
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-bold text-slate-700 dark:text-slate-400 font-medium">📌 Yêu cầu ban đầu:</span>
                  <span className="font-black text-slate-700 dark:text-slate-300">{replyLienHeModal.data.tieu_de || 'Đặt sân / Dịch vụ'}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 italic line-clamp-2">
                  "{replyLienHeModal.data.noi_dung}"
                </p>
              </div>

              {/* Mẫu trả lời nhanh */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-700 dark:text-slate-400 font-medium mb-1.5">
                  💡 Chọn Mẫu Trả Lời Nhanh (Gợi ý)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nSport247 đã tiếp nhận yêu cầu đặt sân sự kiện của bạn. Chúng tôi hiện còn các khung giờ thi đấu phù hợp. Bạn vui lòng chuẩn bị số lượng đội tham gia và liên hệ Hotline 0816344504 để ban quản lý giữ sân nhé!\n\nTrân trọng,\nBan Quản Lý Sport247.`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-emerald-100 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    ⚽ Đặt sân sự kiện / Giải đấu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nCảm ơn bạn đã quan tâm. Về bảng giá thuê sân theo tháng và các ưu đãi giờ vàng, Sport247 đang có chính sách giảm 20% cho hợp đồng định kỳ. Bạn có thể kiểm tra lịch trống trực tiếp trên trang chủ hoặc liên hệ Hotline để làm hợp đồng giữ sân nhé!\n\nTrân trọng,\nBan Quản Lý Sport247.`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    💰 Bảng giá thuê sân tháng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyLienHeModal(prev => ({
                        ...prev,
                        noi_dung_tra_loi: `Chào bạn ${prev.data?.ho_ten},\n\nSport247 chân thành cảm ơn ý kiến đóng góp quý báu của bạn để nâng cao chất lượng dịch vụ cụm sân. Ban quản lý đã ghi nhận và sẽ kiểm tra, cải thiện ngay trong tuần này.\n\nChúc bạn có những phút giây thi đấu tuyệt vời cùng Sport247!`
                      }));
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 hover:bg-purple-100 dark:bg-slate-800 dark:hover:bg-purple-950/60 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    🤝 Tiếp thu góp ý dịch vụ
                  </button>
                </div>
              </div>

              {/* Tiêu đề phản hồi */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Tiêu Đề Email Phản Hồi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={replyLienHeModal.tieu_de_tra_loi}
                  onChange={(e) => setReplyLienHeModal({ ...replyLienHeModal, tieu_de_tra_loi: e.target.value })}
                  placeholder="Nhập tiêu đề thư..."
                  className={`w-full p-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* Nội dung phản hồi */}
              <div>
                <label className="block font-black uppercase text-[11px] text-slate-600 dark:text-slate-300 mb-1">
                  Nội Dung Thư Trả Lời <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={6}
                  value={replyLienHeModal.noi_dung_tra_loi}
                  onChange={(e) => setReplyLienHeModal({ ...replyLienHeModal, noi_dung_tra_loi: e.target.value })}
                  placeholder="Kính gửi quý khách... (Nhập chi tiết thông tin phản hồi, hướng dẫn hoặc giải đáp yêu cầu của khách hàng)"
                  className={`w-full p-3 rounded-xl border font-medium text-xs leading-relaxed resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* Chú thích thông minh */}
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>Cơ chế tự động:</strong> Thư sẽ được gửi đến hòm thư của khách hàng. Nếu Gmail khách hàng không tồn tại hoặc lỗi, hệ thống sẽ tự động chuyển tiếp bản sao về Gmail của bạn (<strong>xoancao2.0@gmail.com</strong>) kèm số điện thoại để bạn gọi điện trực tiếp cho khách!
                </span>
              </div>

              {/* Nút hành động */}
              <div className="flex justify-between items-center pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  disabled={replyLienHeModal.isSubmitting}
                  onClick={() => setReplyLienHeModal({ isOpen: false, data: null, tieu_de_tra_loi: '', noi_dung_tra_loi: '', isSubmitting: false })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer disabled:opacity-50"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  disabled={replyLienHeModal.isSubmitting}
                  className="px-6 py-2.5 rounded-xl font-black bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white cursor-pointer shadow-lg shadow-blue-600/20 flex items-center gap-2 disabled:opacity-60"
                >
                  {replyLienHeModal.isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang Gửi Email...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Gửi Phản Hồi Ngay</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 15. Modal Loại Tin Tức (Loai_Tin_Tuc) */}
      {loaiTinModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-5 sm:p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <FolderTree className="w-5 h-5 text-emerald-600" />
                <span>{loaiTinModal.mode === 'ADD' ? '📁 Thêm Loại Tin Tức Mới' : '✏️ Cập Nhật Loại Tin Tức'}</span>
              </h3>
              <button
                onClick={() => setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLoaiTin} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tên Loại Tin Tức *</label>
                <input
                  type="text"
                  required
                  value={loaiTinModal.data.ten_loai || ''}
                  onChange={(e) => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, ten_loai: e.target.value } })}
                  placeholder="Ví dụ: Tin Giải Đấu, Khuyến Mãi Sân, Cẩm Nang..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="loaitin_status"
                      checked={(loaiTinModal.data.trang_thai as any) == 1 || (loaiTinModal.data.trang_thai as any) === true}
                      onChange={() => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Hoạt Động</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="loaitin_status"
                      checked={(loaiTinModal.data.trang_thai as any) == 0 || (loaiTinModal.data.trang_thai as any) === false}
                      onChange={() => setLoaiTinModal({ ...loaiTinModal, data: { ...loaiTinModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Tạm Ẩn</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setLoaiTinModal({ isOpen: false, mode: 'ADD', data: { trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Loại Tin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 15B. Modal Câu Hỏi Thường Gặp (Cau_Hoi_Thuong_Gap) */}
      {faqModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-xl p-5 sm:p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-emerald-600" />
                <span>{faqModal.mode === 'ADD' ? '➕ Thêm Câu Hỏi Thường Gặp' : '✏️ Cập Nhật Câu Hỏi'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setFaqModal({ isOpen: false, mode: 'ADD', data: { nhan: 'Đặt sân', thu_tu: 1, trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFaq} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Nhãn / Chủ Đề *</label>
                  <input
                    type="text"
                    required
                    list="faq-tag-suggestions"
                    value={faqModal.data.nhan || ''}
                    onChange={(e) => setFaqModal({ ...faqModal, data: { ...faqModal.data, nhan: e.target.value } })}
                    placeholder="VD: Đặt sân, Thanh toán, Sự cố..."
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <datalist id="faq-tag-suggestions">
                    <option value="Đặt sân" />
                    <option value="Thanh toán" />
                    <option value="Sự cố" />
                    <option value="Chi phí" />
                    <option value="Hóa đơn" />
                    <option value="Chung" />
                  </datalist>
                </div>
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Thứ Tự Hiển Thị</label>
                  <input
                    type="number"
                    min={1}
                    value={faqModal.data.thu_tu ?? 1}
                    onChange={(e) => setFaqModal({ ...faqModal, data: { ...faqModal.data, thu_tu: Number(e.target.value || 1) } })}
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Câu Hỏi *</label>
                <input
                  type="text"
                  required
                  value={faqModal.data.cau_hoi || ''}
                  onChange={(e) => setFaqModal({ ...faqModal, data: { ...faqModal.data, cau_hoi: e.target.value } })}
                  placeholder="Nhập nội dung câu hỏi hiển thị cho người chơi..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Câu Trả Lời *</label>
                <textarea
                  required
                  rows={4}
                  value={faqModal.data.cau_tra_loi || ''}
                  onChange={(e) => setFaqModal({ ...faqModal, data: { ...faqModal.data, cau_tra_loi: e.target.value } })}
                  placeholder="Nhập nội dung giải đáp chi tiết..."
                  className={`w-full px-3 py-2.5 rounded-xl border font-medium text-xs leading-relaxed ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái</label>
                  <div className="flex gap-4 items-center">
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="faq_status"
                        checked={(faqModal.data.trang_thai as any) == 1 || (faqModal.data.trang_thai as any) === true || faqModal.data.trang_thai === undefined}
                        onChange={() => setFaqModal({ ...faqModal, data: { ...faqModal.data, trang_thai: 1 } })}
                      />
                      <span className="text-emerald-500">Hiển Thị</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="radio"
                        name="faq_status"
                        checked={(faqModal.data.trang_thai as any) == 0 || (faqModal.data.trang_thai as any) === false}
                        onChange={() => setFaqModal({ ...faqModal, data: { ...faqModal.data, trang_thai: 0 } })}
                      />
                      <span className="text-slate-400">Tạm Ẩn</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Hiển Thị Trên Web</label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="checkbox"
                      checked={(faqModal.data.tieu_bieu as any) == 1 || (faqModal.data.tieu_bieu as any) === true}
                      onChange={(e) => setFaqModal({ ...faqModal, data: { ...faqModal.data, tieu_bieu: e.target.checked ? 1 : 0 } })}
                      className="w-4 h-4 accent-amber-500 cursor-pointer"
                    />
                    <span className="text-amber-500">★ Câu hỏi tiêu biểu (mặc định)</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setFaqModal({ isOpen: false, mode: 'ADD', data: { nhan: 'Đặt sân', thu_tu: 1, trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Câu Hỏi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 16. Modal Soạn Thảo Tin Tức & Bài Viết (Tin_Tuc) */}
      {newsModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-3xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <span>{newsModal.mode === 'ADD' ? '📝 Soạn Thảo Bài Viết Tin Tức Mới' : '✏️ Cập Nhật Bài Viết Tin Tức'}</span>
              </h3>
              <button
                onClick={() => setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: 1, trang_thai: 1 } })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTinTuc} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block font-black uppercase mb-1 text-slate-400">Tiêu Đề Bài Viết *</label>
                  <input
                    type="text"
                    required
                    value={newsModal.data.tieu_de || ''}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, tieu_de: e.target.value } })}
                    placeholder="Nhập tiêu đề hấp dẫn cho bài viết..."
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1 text-slate-400">Danh Mục Loại Tin *</label>
                  <select
                    value={newsModal.data.ma_loai_tin || (loaiTinList[0]?.id ?? 1)}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, ma_loai_tin: parseInt(e.target.value) } })}
                    className={`w-full px-3 py-2.5 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    {loaiTinList.map((lt) => (
                      <option key={lt.id} value={lt.id}>📁 {lt.ten_loai}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* TẢI ẢNH ĐẠI DIỆN TIN TỨC HOẶC DÁN LINK */}
              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Ảnh Đại Diện (Tải File từ máy hoặc Nhập URL)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newsModal.data.hinh_anh || ''}
                    onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, hinh_anh: e.target.value } })}
                    placeholder="https://... hoặc bấm nút Tải File Ảnh"
                    className={`flex-1 px-3 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <label className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md transition-all hover:scale-105">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingImage ? 'Đang tải...' : 'Tải File Ảnh'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploadingImage}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadNewsImageFile(file);
                      }}
                    />
                  </label>
                </div>
                {newsModal.data.hinh_anh && (
                  <div className="mt-2 p-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#070d1e] flex items-center gap-3">
                    <img src={newsModal.data.hinh_anh} alt="Preview" className="w-24 h-14 object-cover rounded-lg border border-slate-200 shadow-sm" />
                    <span className="text-[11px] text-slate-400 font-bold">✓ Ảnh đại diện hợp lệ</span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Tóm Tắt Ngắn Gọn</label>
                <textarea
                  rows={2}
                  value={newsModal.data.tom_tat || ''}
                  onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, tom_tat: e.target.value } })}
                  placeholder="Đoạn mô tả ngắn gọn nội dung hiển thị ở danh sách bài viết..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Nội Dung Chi Tiết Bài Viết *</label>
                <textarea
                  rows={8}
                  required
                  value={newsModal.data.noi_dung || ''}
                  onChange={(e) => setNewsModal({ ...newsModal, data: { ...newsModal.data, noi_dung: e.target.value } })}
                  placeholder="Nhập toàn bộ nội dung bài viết tin tức tại đây..."
                  className={`w-full p-3 rounded-xl border text-xs font-normal leading-relaxed ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              <div>
                <label className="block font-black uppercase mb-1 text-slate-400">Trạng Thái Bài Viết</label>
                <div className="flex gap-4 items-center">
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="news_status"
                      checked={(newsModal.data.trang_thai as any) == 1 || (newsModal.data.trang_thai as any) === true}
                      onChange={() => setNewsModal({ ...newsModal, data: { ...newsModal.data, trang_thai: 1 } })}
                    />
                    <span className="text-emerald-500">Đăng Xuất Bản Ngay</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="news_status"
                      checked={(newsModal.data.trang_thai as any) == 0 || (newsModal.data.trang_thai as any) === false}
                      onChange={() => setNewsModal({ ...newsModal, data: { ...newsModal.data, trang_thai: 0 } })}
                    />
                    <span className="text-slate-400">Lưu Bản Nháp</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setNewsModal({ isOpen: false, mode: 'ADD', data: { ma_loai_tin: 1, trang_thai: 1 } })}
                  className="px-4 py-2.5 rounded-xl font-bold bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2.5 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer shadow-lg shadow-emerald-600/30 flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Lưu Bài Viết
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL VOUCHER
          ===================================================================== */}

      {voucherModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-4xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-3.5">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <Ticket className="w-5 h-5" />
                  <span>{voucherModal.mode === 'ADD' ? 'Thêm Mã Giảm Giá & Voucher Mới' : 'Cập Nhật Thông Tin Voucher'}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Cấu hình chiết khấu, đối tượng khách hàng và điều kiện sử dụng mã ưu đãi
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVoucherModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVoucher} className="space-y-3.5 text-xs">
              {/* Lưới 2 cột nằm ngang cân đối (Landscape 2-Column Grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {/* CỘT TRÁI: THÔNG TIN VOUCHER & MỨC CHIẾT KHẤU */}
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-900/40' : 'bg-slate-50/80 border-slate-200'}`}>
                  <div className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pb-1 border-b border-slate-200 dark:border-emerald-900/30">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Thông tin Voucher & Mức giảm</span>
                  </div>

                  {portalMode === 'CHU_SAN' && ownerCoSoList.length > 0 && (
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">CƠ SỞ ÁP DỤNG *</label>
                      <select
                        value={voucherModal.data.ma_co_so || selectedOwnerCoSoId || ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, ma_co_so: e.target.value ? Number(e.target.value) : null }
                        }))}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      >
                        {ownerCoSoList.map((cs: any) => (
                          <option key={cs.id} value={cs.id}>
                            {cs.ten_co_so}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Mã code & Hình thức giảm */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">MÃ CODE VOUCHER *</label>
                      <input
                        type="text"
                        required
                        value={voucherModal.data.ma_code || ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, ma_code: e.target.value.toUpperCase() }
                        }))}
                        placeholder="VD: SOCCER247NEW"
                        className={`w-full px-3 py-2 rounded-xl border font-mono font-black uppercase text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-400' : 'bg-white border-slate-300 text-emerald-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">HÌNH THỨC GIẢM *</label>
                      <select
                        value={voucherModal.data.loai_giam || 'PHAN_TRAM'}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, loai_giam: e.target.value as any }
                        }))}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      >
                        <option value="PHAN_TRAM">Phần trăm (%)</option>
                        <option value="SO_TIEN">Số tiền cố định (VNĐ)</option>
                      </select>
                    </div>
                  </div>

                  {/* Tiêu đề voucher */}
                  <div>
                    <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">TIÊU ĐỀ VOUCHER *</label>
                    <input
                      type="text"
                      required
                      value={voucherModal.data.tieu_de || ''}
                      onChange={(e) => setVoucherModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, tieu_de: e.target.value }
                      }))}
                      placeholder="VD: Giảm 50% cho bạn mới đặt sân lần đầu"
                      className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                      }`}
                    />
                  </div>

                  {/* Mô tả chi tiết */}
                  <div>
                    <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">MÔ TẢ CHI TIẾT</label>
                    <textarea
                      rows={2}
                      value={voucherModal.data.mo_ta || ''}
                      onChange={(e) => setVoucherModal((prev) => ({
                        ...prev,
                        data: { ...prev.data, mo_ta: e.target.value }
                      }))}
                      placeholder="Mô tả quyền lợi hoặc ghi chú hướng dẫn khách áp dụng mã..."
                      className={`w-full px-3 py-1.5 rounded-xl border font-medium text-xs resize-none ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                      }`}
                    />
                  </div>

                  {/* Mức giảm & Giảm tối đa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">
                        {voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'MỨC GIẢM (%) *' : 'SỐ TIỀN GIẢM (VNĐ) *'}
                      </label>
                      <input
                        type="number"
                        min={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 1 : 0}
                        max={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 100 : undefined}
                        step="any"
                        required
                        value={voucherModal.data.gia_tri_giam !== undefined && voucherModal.data.gia_tri_giam !== null ? voucherModal.data.gia_tri_giam : ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, gia_tri_giam: parseCleanNumberInput(e.target.value) as any }
                        }))}
                        placeholder={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'VD: 20' : 'VD: 50000'}
                        className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-400' : 'bg-white border-slate-300 text-emerald-600'
                        }`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">
                        GIẢM TỐI ĐA (VNĐ)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={voucherModal.data.loai_giam !== 'PHAN_TRAM'}
                        value={voucherModal.data.giam_toi_da !== undefined && voucherModal.data.giam_toi_da !== null ? voucherModal.data.giam_toi_da : ''}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, giam_toi_da: e.target.value ? parseCleanNumberInput(e.target.value) as any : null }
                        }))}
                        placeholder={voucherModal.data.loai_giam === 'PHAN_TRAM' ? 'VD: 150000 (Trống: Ko GH)' : 'Không áp dụng'}
                        className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs disabled:opacity-40 disabled:cursor-not-allowed ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* CỘT PHẢI: ĐIỀU KIỆN ÁP DỤNG & SỐ LƯỢNG */}
                <div className={`p-3.5 sm:p-4 rounded-2xl border space-y-3 flex flex-col justify-between ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-900/40' : 'bg-slate-50/80 border-slate-200'}`}>
                  <div className="space-y-3">
                    <div className="text-[11px] font-black uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 pb-1 border-b border-slate-200 dark:border-emerald-900/30">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Điều kiện áp dụng & Số lượng</span>
                    </div>

                    {/* Đơn tối thiểu & Tổng số lượng (Để trống = vô hạn) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">ĐƠN TỐI THIỂU (VNĐ)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={voucherModal.data.don_toi_thieu !== undefined && voucherModal.data.don_toi_thieu !== null ? voucherModal.data.don_toi_thieu : ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, don_toi_thieu: parseCleanNumberInput(e.target.value) as any }
                          }))}
                          placeholder="0 = Không yêu cầu"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block font-black uppercase text-slate-400 text-[11px]">TỔNG SỐ LƯỢNG</label>
                          <span className="text-[10px] text-amber-500 dark:text-amber-400 font-bold">Trống = Vô hạn</span>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={voucherModal.data.so_luong !== undefined && voucherModal.data.so_luong !== null ? voucherModal.data.so_luong : ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, so_luong: e.target.value !== '' ? parseCleanNumberInput(e.target.value) as any : '' }
                          }))}
                          placeholder="Để trống = Không giới hạn"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>
                    </div>

                    {/* Khung giờ & Các thứ áp dụng */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">GIỜ BẮT ĐẦU</label>
                        <input
                          type="text"
                          value={voucherModal.data.gio_bat_dau || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, gio_bat_dau: e.target.value }
                          }))}
                          placeholder="11:00"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">GIỜ KẾT THÚC</label>
                        <input
                          type="text"
                          value={voucherModal.data.gio_ket_thuc || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, gio_ket_thuc: e.target.value }
                          }))}
                          placeholder="14:00"
                          className={`w-full px-3 py-2 rounded-xl border font-bold font-mono text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">CÁC THỨ ÁP DỤNG</label>
                        <input
                          type="text"
                          value={voucherModal.data.thu_trong_tuan || ''}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, thu_trong_tuan: e.target.value }
                          }))}
                          placeholder="2,3,4,5,6 (Trống: Cả tuần)"
                          className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tùy chọn Bạn Mới, Chỉ Nhập Mã & Trạng Thái */}
                  <div className={`p-2.5 rounded-xl border flex flex-col gap-2.5 mt-2 ${
                    isDarkMode ? 'bg-[#070d1e] border-emerald-900/40' : 'bg-white border-slate-200'
                  }`}>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(voucherModal.data.chi_danh_cho_khach_moi)}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, chi_danh_cho_khach_moi: e.target.checked ? 1 : 0 }
                          }))}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div>
                          <span className="font-bold text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1">
                            ⭐ Dành riêng cho Bạn Mới
                          </span>
                          <p className="text-[10px] text-slate-400">Chỉ áp dụng cho đơn đầu tiên của tài khoản mới</p>
                        </div>
                      </label>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-bold text-slate-400">Trạng thái:</span>
                        <select
                          value={(voucherModal.data.trang_thai as any) == 1 || (voucherModal.data.trang_thai as any) === true ? 1 : 0}
                          onChange={(e) => setVoucherModal((prev) => ({
                            ...prev,
                            data: { ...prev.data, trang_thai: Number(e.target.value) }
                          }))}
                          className={`px-3 py-1.5 rounded-xl border font-bold text-xs ${
                            isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'
                          }`}
                        >
                          <option value={1}>Bật Kích Hoạt</option>
                          <option value={0}>Tạm Ẩn / Tắt</option>
                        </select>
                      </div>
                    </div>

                    <label className={`flex items-center gap-2 cursor-pointer select-none pt-2 border-t ${
                      isDarkMode ? 'border-emerald-900/30' : 'border-slate-100'
                    }`}>
                      <input
                        type="checkbox"
                        checked={Boolean(voucherModal.data.chi_nhap_ma)}
                        onChange={(e) => setVoucherModal((prev) => ({
                          ...prev,
                          data: { ...prev.data, chi_nhap_ma: e.target.checked ? 1 : 0 }
                        }))}
                        className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 cursor-pointer"
                      />
                      <div>
                        <span className="font-bold text-xs text-sky-600 dark:text-sky-400 flex items-center gap-1">
                          🔒 Chỉ áp dụng khi nhập mã
                        </span>
                        <p className="text-[10px] text-slate-400">Ẩn khỏi danh sách gợi ý ở modal thanh toán, khách phải nhập đúng mã code mới dùng được</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setVoucherModal((prev) => ({ ...prev, isOpen: false }))}
                  className="px-4 py-2 rounded-xl font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={voucherModal.isSubmitting}
                  className="px-5 py-2 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer shadow-lg shadow-emerald-500/20 inline-flex items-center gap-1.5 disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-95"
                >
                  {voucherModal.isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang lưu...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>{voucherModal.mode === 'ADD' ? 'Tạo Mã Voucher' : 'Lưu Cập Nhật'}</span>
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
