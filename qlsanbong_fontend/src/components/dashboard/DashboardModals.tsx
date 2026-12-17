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

export default function DashboardModals({ ctx }: { ctx: DashboardCtx }) {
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
      {/* =====================================================================
          CÁC MODAL THÊM / SỬA CHO 11 BẢNG
          ===================================================================== */}

      {/* 1. Modal Sân Bóng (San_Bong) - Giao diện hình chữ nhật ngang nhỏ gọn */}
      {courtModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className={`w-full max-w-2xl p-5 sm:p-6 rounded-3xl border shadow-2xl my-auto ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/60 dark:border-emerald-900/40 mb-4">
              <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                <span>{courtModal.mode === 'ADD' ? '⚽ Thêm Sân Mới' : '✏️ Cập Nhật Sân'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setCourtModal({ isOpen: false, mode: 'ADD', data: {} })}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourt} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-5">

                {/* THÔNG TIN CƠ BẢN VÀ HÌNH ẢNH SÂN */}
                <div className="space-y-3">
                  {/* Hàng 1: Tên Sân Bóng & Loại Sân */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Tên Sân *</label>
                      <input
                        type="text"
                        required
                        value={courtModal.data.ten_san || ''}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, ten_san: e.target.value } })}
                        placeholder="Ví dụ: Sân 5D Sân VIP"
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Loại Sân *</label>
                      <select
                        value={courtModal.data.ma_loai_san || categoryList[0]?.id || 1}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, ma_loai_san: Number(e.target.value) } })}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      >
                        {categoryList.map((l) => (
                          <option key={l.id} value={l.id}>{l.ten_loai}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Hàng 2: Đơn Giá Theo Phút & Trạng Thái Vận Hành */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Đơn Giá (VNĐ/phút) *</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        required
                        value={courtModal.data.don_gia_phut !== undefined && courtModal.data.don_gia_phut !== null ? courtModal.data.don_gia_phut : ''}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, don_gia_phut: parseCleanNumberInput(e.target.value, true) } })}
                        placeholder="Ví dụ: 5000"
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                      <div className="text-[10px] text-slate-500 mt-1 font-medium">
                        💡 {Number(courtModal.data.don_gia_phut || 0).toLocaleString('vi-VN')} đ/phút = {(Number(courtModal.data.don_gia_phut || 0) * 60).toLocaleString('vi-VN')} đ/giờ
                      </div>
                    </div>

                    <div>
                      <label className="block font-black uppercase mb-1 text-slate-400 text-[11px]">Trạng Thái Vận Hành</label>
                      <select
                        value={courtModal.data.trang_thai || 'SAN_SANG'}
                        onChange={(e) => setCourtModal({ ...courtModal, data: { ...courtModal.data, trang_thai: e.target.value as any } })}
                        className={`w-full px-3 py-2 rounded-xl border font-bold text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      >
                        <option value="SAN_SANG">Sẵn Sàng Vận Hành</option>
                        <option value="KHOA_SAN">🔒 Khóa Sân (Tạm Ngưng Đặt Online)</option>
                        <option value="BAO_TRI">Bảo Trì / Sửa Chữa</option>
                      </select>
                    </div>
                  </div>

                  {/* Hàng 3: Hình Ảnh Sân Bóng (Cloudinary) */}
                  <div className={`p-3 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/80 border-emerald-900/40' : 'bg-slate-50 border-slate-200'}`}>
                    <label className="block font-black uppercase mb-1.5 text-slate-400 text-[11px]">Hình Ảnh Sân (Cloudinary)</label>

                    {/* Xem trước ảnh */}
                    {courtModal.data.hinh_anh ? (
                      <div className="relative w-full h-24 sm:h-28 rounded-xl overflow-hidden border border-emerald-500/40 bg-slate-900 group shadow-sm mb-2">
                        <img
                          src={courtModal.data.hinh_anh}
                          alt="Ảnh sân bóng"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1529900240041-dd2c1bb50c1e?w=300';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setPendingCourtImageFile(null);
                            setCourtModal({ ...courtModal, data: { ...courtModal.data, hinh_anh: '' } });
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white shadow-md cursor-pointer transition-colors"
                          title="Xóa ảnh này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <div className="absolute bottom-1 left-1.5 text-[9px] text-emerald-300 bg-black/85 px-2 py-0.5 rounded font-mono truncate max-w-[85%] border border-emerald-500/30">
                          {pendingCourtImageFile
                            ? '📁 File máy tính (Lưu để Up)'
                            : (courtModal.data.hinh_anh.includes('cloudinary.com')
                              ? '☁️ Cloudinary'
                              : '🔗 Link chờ Lưu & Up')}
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-20 sm:h-24 rounded-xl border border-dashed border-slate-700 bg-slate-950/40 flex flex-col items-center justify-center text-slate-500 gap-1 mb-2">
                        <Upload className="w-5 h-5 text-slate-600" />
                        <span className="text-[10px]">Chưa có hình ảnh sân</span>
                      </div>
                    )}

                    {/* Dán link & Nút chọn file */}
                    <div className="space-y-1">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={pendingCourtImageFile ? `[File máy tính]: ${pendingCourtImageFile.name}` : (courtModal.data.hinh_anh || '')}
                          onChange={(e) => {
                            setPendingCourtImageFile(null);
                            setCourtModal({ ...courtModal, data: { ...courtModal.data, hinh_anh: e.target.value } });
                          }}
                          placeholder="Dán link ảnh hoặc chọn file..."
                          className={`flex-1 px-2.5 py-1.5 text-xs rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />

                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold text-xs cursor-pointer transition-all shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{pendingCourtImageFile ? 'Đổi file' : 'Chọn file'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setPendingCourtImageFile(file);
                                const previewUrl = URL.createObjectURL(file);
                                setCourtModal((prev) => ({ ...prev, data: { ...prev.data, hinh_anh: previewUrl } }));
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* Footer Modal: Nút Hủy & Lưu Sân Bóng */}
              <div className="flex justify-end items-center gap-2.5 pt-3 border-t border-slate-800/60 dark:border-emerald-900/40">
                <button
                  type="button"
                  onClick={() => setCourtModal({ isOpen: false, mode: 'ADD', data: {} })}
                  className="px-4 py-2 rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer text-xs transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isUploadingImage}
                  className="px-5 py-2 rounded-xl font-black bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer disabled:opacity-50 text-xs shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                >
                  {isUploadingImage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>{isUploadingImage ? 'Đang tải ảnh...' : 'Lưu Sân'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Admin Quét VietQR Chi Trả Rút Tiền Chủ Sân (Cách 1) */}
      {payoutProcessModal.isOpen && payoutProcessModal.item && (() => {
        const yc = payoutProcessModal.item;
        const binCode = yc.ma_bin_ngan_hang || '970422';
        const qrUrl = `https://img.vietqr.io/image/${binCode}-${yc.so_tai_khoan}-compact2.png?amount=${Math.round(Number(yc.so_tien_rut || 0))}&addInfo=${encodeURIComponent(`CHITRA_YCRT${yc.id}`)}&accountName=${encodeURIComponent(yc.ten_chu_tai_khoan || '')}`;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm">
            <div className={`w-full max-w-md max-h-[calc(100vh-3rem)] overflow-y-auto p-4 sm:p-5 rounded-3xl border shadow-2xl space-y-3 text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/40">
                <h3 className="font-black text-base">💸 Chi Trả Rút Tiền #YCRT-{yc.id}</h3>
                <button type="button" onClick={() => setPayoutProcessModal({ isOpen: false, item: null, ma_giao_dich_chi: '', ghi_chu_admin: '' })}><X className="w-5 h-5" /></button>
              </div>
              <div className="text-center space-y-2">
                <div className="p-2 bg-white rounded-2xl inline-block border-2 border-emerald-500/40">
                  <img src={qrUrl} alt="VietQR Chi Trả Chủ Sân" className="w-40 h-40 object-contain" />
                </div>
                <div className="text-base font-black text-emerald-400">{Number(yc.so_tien_rut || 0).toLocaleString('vi-VN')} đ</div>
                <div className={`rounded-xl px-3 py-2 border space-y-0.5 ${isDarkMode ? 'bg-slate-900/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                  <div className="text-[11px] font-semibold">{yc.ten_ngan_hang}</div>
                  <div className="text-xs">
                    <b className={`font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{yc.so_tai_khoan}</b>
                    <span className="mx-1.5 opacity-50">•</span>
                    <span className={`font-black uppercase ${isDarkMode ? 'text-emerald-300' : 'text-slate-800'}`}>{yc.ten_chu_tai_khoan}</span>
                  </div>
                </div>
              </div>
              <div className="space-y-2.5">
                <div>
                  <label className="block font-bold mb-1">Mã giao dịch ngân hàng (tùy chọn)</label>
                  <input
                    type="text"
                    value={payoutProcessModal.ma_giao_dich_chi}
                    onChange={(e) => setPayoutProcessModal((p) => ({ ...p, ma_giao_dich_chi: e.target.value }))}
                    placeholder="VD: FT26336123456"
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Ghi chú Admin</label>
                  <input
                    type="text"
                    value={payoutProcessModal.ghi_chu_admin}
                    onChange={(e) => setPayoutProcessModal((p) => ({ ...p, ghi_chu_admin: e.target.value }))}
                    placeholder="VD: Đã chuyển khoản đối soát"
                    className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  disabled={isProcessingPayout}
                  onClick={() => handleAdminProcessPayout('TU_CHOI')}
                  className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 font-black cursor-pointer"
                >
                  Từ Chối
                </button>
                <button
                  type="button"
                  disabled={isProcessingPayout}
                  onClick={() => handleAdminProcessPayout('DA_CHUYEN_KHOAN')}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer"
                >
                  {isProcessingPayout ? 'Đang xử lý...' : '✅ Xác Nhận Đã Chuyển Khoản'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Modal Loại Sân (Loai_San - Chỉ Admin Sàn) */}
      {loaiSanModal.isOpen && portalMode === 'ADMIN' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{loaiSanModal.mode === 'ADD' ? '🏟️ Thêm Loại Sân' : '✏️ Cập Nhật Loại Sân'}</h3>
              <button onClick={() => setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveLoaiSan} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Loại Sân *</label>
                <input
                  type="text"
                  required
                  value={loaiSanModal.data.ten_loai || ''}
                  onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, ten_loai: e.target.value } })}
                  placeholder="Ví dụ: Sân 5 người, Sân 7 người, Sân 11..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-black uppercase text-[11px]">Icon / Biểu Tượng Môn Thể Thao</label>
                  <label className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                    isUploadingLoaiSanIcon ? 'opacity-50 pointer-events-none' : 'hover:scale-105 active:scale-95'
                  } ${isDarkMode ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-900/60' : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'}`}>
                    <span>{isUploadingLoaiSanIcon ? '⏳ Đang tải lên Cloudinary...' : '☁️ Tải ảnh / SVG'}</span>
                    <input
                      type="file"
                      accept=".png,.svg,.webp,.jpg,.jpeg"
                      className="hidden"
                      disabled={isUploadingLoaiSanIcon}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setToastMessage({ type: 'error', message: 'Kích thước file tối đa là 5MB!' });
                          return;
                        }
                        setIsUploadingLoaiSanIcon(true);
                        try {
                          const formData = new FormData();
                          formData.append('image', file);
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                            body: formData,
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setLoaiSanModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, icon: data.url },
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh icon lên Cloudinary thành công!' });
                          } else {
                            setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
                          }
                        } catch (err: any) {
                          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối upload Cloudinary' });
                        } finally {
                          setIsUploadingLoaiSanIcon(false);
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={loaiSanModal.data.icon || ''}
                    onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: e.target.value } })}
                    onBlur={async (e) => {
                      const url = e.target.value.trim();
                      if (url && (url.startsWith('http://') || url.startsWith('https://')) && !url.includes('cloudinary.com')) {
                        setIsUploadingLoaiSanIcon(true);
                        try {
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ url })
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setLoaiSanModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, icon: data.url }
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh từ link và lưu lên Cloudinary!' });
                          }
                        } catch (err) {
                          console.warn('Lỗi auto upload link sang Cloudinary:', err);
                        } finally {
                          setIsUploadingLoaiSanIcon(false);
                        }
                      }
                    }}
                    placeholder="Dán link ảnh (https://...) hoặc chọn Emoji..."
                    className={`flex-1 p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl border overflow-hidden shrink-0 shadow-inner ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'}`}>
                    <span>{getSportIcon(loaiSanModal.data.ten_loai, loaiSanModal.data.icon)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1 flex-wrap">
                  <span className={`text-[10px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Gợi ý nhanh:</span>
                  <div className="flex flex-wrap gap-1">
                    {['⚽', '🎾', '🏸', '🏀', '🏓', '🏐', '🟡', '🏟️'].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: emoji } })}
                        className="px-2 py-1 rounded-lg text-sm bg-slate-800/60 hover:bg-slate-700 border border-slate-700/80 cursor-pointer transition-all"
                      >
                        {emoji}
                      </button>
                    ))}
                    {loaiSanModal.data.icon && (
                      <button
                        type="button"
                        onClick={() => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, icon: '' } })}
                        className="px-2 py-1 rounded-lg text-[10px] font-bold text-rose-400 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 cursor-pointer transition-all"
                        title="Xóa icon để dùng tự động theo tên sân"
                      >
                        Xóa
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Mô Tả Chi Tiết</label>
                <textarea
                  rows={3}
                  value={loaiSanModal.data.mo_ta || ''}
                  onChange={(e) => setLoaiSanModal({ ...loaiSanModal, data: { ...loaiSanModal.data, mo_ta: e.target.value } })}
                  placeholder="Mô tả chất liệu mặt cỏ, tiêu chuẩn thi đấu..."
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setLoaiSanModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Loại Sân</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Modal Dịch Vụ (Dich_Vu) */}
      {serviceModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-lg p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{serviceModal.mode === 'ADD' ? '🥤 Thêm Dịch Vụ Mới' : '✏️ Cập Nhật Dịch Vụ'}</h3>
              <button onClick={() => setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveService} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Tên Dịch Vụ / Nước Uống *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nước khoáng Lavie 500ml"
                  value={serviceModal.data.ten_dich_vu || ''}
                  onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, ten_dich_vu: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>

              {/* HÌNH ẢNH DỊCH VỤ / SẢN PHẨM */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-black uppercase text-[11px]">Hình Ảnh Sản Phẩm / Dịch Vụ</label>
                  <label className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                    isUploadingServiceImage ? 'opacity-50 pointer-events-none' : 'hover:scale-105 active:scale-95'
                  } ${isDarkMode ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/60 hover:bg-emerald-900/60' : 'bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-emerald-100'}`}>
                    <span>{isUploadingServiceImage ? '⏳ Đang tải lên Cloudinary...' : '☁️ Tải ảnh lên'}</span>
                    <input
                      type="file"
                      accept=".png,.webp,.jpg,.jpeg,.svg"
                      className="hidden"
                      disabled={isUploadingServiceImage}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > 5 * 1024 * 1024) {
                          setToastMessage({ type: 'error', message: 'Kích thước file tối đa là 5MB!' });
                          return;
                        }
                        setIsUploadingServiceImage(true);
                        try {
                          const formData = new FormData();
                          formData.append('image', file);
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: { Authorization: `Bearer ${token}` },
                            body: formData,
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setServiceModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, hinh_anh: data.url },
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã tải ảnh lên Cloudinary thành công!' });
                          } else {
                            setToastMessage({ type: 'error', message: data.message || 'Lỗi tải ảnh lên Cloudinary' });
                          }
                        } catch (err: any) {
                          setToastMessage({ type: 'error', message: err.message || 'Lỗi kết nối upload Cloudinary' });
                        } finally {
                          setIsUploadingServiceImage(false);
                        }
                      }}
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={serviceModal.data.hinh_anh || ''}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, hinh_anh: e.target.value } })}
                    onBlur={async (e) => {
                      const url = e.target.value.trim();
                      if (url && (url.startsWith('http://') || url.startsWith('https://')) && !url.includes('cloudinary.com')) {
                        setIsUploadingServiceImage(true);
                        try {
                          const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') || '' : '';
                          const res = await fetch(`${API_BASE}/upload`, {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify({ url })
                          });
                          const data = await res.json();
                          if (data.success && data.url) {
                            setServiceModal((prev) => ({
                              ...prev,
                              data: { ...prev.data, hinh_anh: data.url }
                            }));
                            setToastMessage({ type: 'success', message: '☁️ Đã lưu ảnh từ link lên Cloudinary thành công!' });
                          }
                        } catch (err) {
                          console.warn('Lỗi auto upload link sang Cloudinary:', err);
                        } finally {
                          setIsUploadingServiceImage(false);
                        }
                      }
                    }}
                    placeholder="Dán link ảnh (https://...) hoặc tải ảnh từ máy tính"
                    className={`flex-1 p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                  {serviceModal.data.hinh_anh ? (
                    <div className="relative group shrink-0">
                      <img
                        src={serviceModal.data.hinh_anh}
                        alt="Preview"
                        className="w-10 h-10 object-cover rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).onerror = null;
                          (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, hinh_anh: '' } })}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[10px] font-black cursor-pointer shadow hover:bg-rose-600"
                        title="Xóa ảnh"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 opacity-40 ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'}`}>
                      <ImageIcon className="w-5 h-5 text-slate-400" />
                    </div>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Đơn Giá Bán (VNĐ) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="Ví dụ: 15000"
                    value={serviceModal.data.don_gia !== undefined && serviceModal.data.don_gia !== null ? serviceModal.data.don_gia : ''}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_gia: parseCleanNumberInput(e.target.value) } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-black uppercase text-[11px]">Đơn Vị Tính *</label>
                    <div className="flex items-center gap-1">
                      {['Chai', 'Lon', 'Bộ', 'Đôi', 'Gói'].map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_vi_tinh: unit } })}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-all cursor-pointer ${
                            serviceModal.data.don_vi_tinh === unit
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Chai, Lon, Gói, Bộ..."
                    value={serviceModal.data.don_vi_tinh !== undefined ? serviceModal.data.don_vi_tinh : 'Chai'}
                    onChange={(e) => setServiceModal({ ...serviceModal, data: { ...serviceModal.data, don_vi_tinh: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>

              {/* TÙY CHỌN TẠO PHIẾU NHẬP KHO BAN ĐẦU KHI THÊM DỊCH VỤ MỚI */}
              {serviceModal.mode === 'ADD' && (
                <div className={`p-3.5 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40' : 'bg-emerald-50/60 border-emerald-200'} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 font-black text-xs cursor-pointer select-none text-emerald-700 dark:text-emerald-400">
                      <input
                        type="checkbox"
                        checked={serviceModal.data.tao_phieu_nhap ?? true}
                        onChange={(e) => setServiceModal({
                          ...serviceModal,
                          data: { ...serviceModal.data, tao_phieu_nhap: e.target.checked }
                        })}
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span className="flex items-center gap-1.5 font-black">
                        📦 Nhập kho ban đầu (Tạo phiếu nhập)
                      </span>
                    </label>
                    {(serviceModal.data.tao_phieu_nhap ?? true) && (
                      <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                        Tổng vốn: {Number((serviceModal.data.so_luong_nhap ?? 50) * (serviceModal.data.gia_nhap ?? 10000)).toLocaleString('vi-VN')} đ
                      </span>
                    )}
                  </div>

                  {(serviceModal.data.tao_phieu_nhap ?? true) && (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Số Lượng Nhập Ban Đầu *</label>
                          <input
                            type="number"
                            min="1"
                            value={serviceModal.data.so_luong_nhap !== undefined && serviceModal.data.so_luong_nhap !== null ? serviceModal.data.so_luong_nhap : ''}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, so_luong_nhap: parseCleanNumberInput(e.target.value) }
                            })}
                            className={`w-full p-2 rounded-xl border font-bold ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Đơn Giá Vốn Nhập (VNĐ) *</label>
                          <input
                            type="number"
                            min="0"
                            value={serviceModal.data.gia_nhap !== undefined && serviceModal.data.gia_nhap !== null ? serviceModal.data.gia_nhap : ''}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, gia_nhap: parseCleanNumberInput(e.target.value) }
                            })}
                            className={`w-full p-2 rounded-xl border font-bold ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-black uppercase mb-1 text-[10px] text-slate-700 dark:text-slate-400 font-medium">Ngày Nhập Kho *</label>
                        <div className={`relative flex items-center justify-between p-2 rounded-xl border font-bold cursor-pointer transition-colors ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/40 text-white hover:border-emerald-500' : 'bg-white border-slate-300 text-[#0f172a] hover:border-emerald-600'}`}>
                          <span className="font-bold text-xs tracking-wide">
                            {formatVNDate(serviceModal.data.ngay_nhap || new Date().toISOString().split('T')[0])}
                          </span>
                          <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 pointer-events-none" />
                          <input
                            type="date"
                            value={serviceModal.data.ngay_nhap || new Date().toISOString().split('T')[0]}
                            onClick={(e) => {
                              try {
                                (e.target as any).showPicker?.();
                              } catch (_) { }
                            }}
                            onChange={(e) => setServiceModal({
                              ...serviceModal,
                              data: { ...serviceModal.data, ngay_nhap: e.target.value }
                            })}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setServiceModal({ isOpen: false, mode: 'ADD', data: { don_vi_tinh: 'Chai', ton_kho: 0 } })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Dịch Vụ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Modal Nhập Kho (Phieu_Nhap_Kho) */}
      {importStockModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{importStockModal.mode === 'ADD' ? '📦 Tạo Phiếu Nhập Kho' : '✏️ Cập Nhật Phiếu Nhập'}</h3>
              <button onClick={() => setImportStockModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveImportStock} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Mặt Hàng Dịch Vụ *</label>
                <select
                  value={importStockModal.data.ma_dich_vu || 1}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, ma_dich_vu: Number(e.target.value) } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                >
                  {serviceList.map((s) => (
                    <option key={s.id} value={s.id}>{s.ten_dich_vu} ({s.don_vi_tinh})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Số Lượng Nhập *</label>
                <input
                  type="number"
                  min="1"
                  value={importStockModal.data.so_luong_nhap !== undefined && importStockModal.data.so_luong_nhap !== null ? importStockModal.data.so_luong_nhap : ''}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, so_luong_nhap: parseCleanNumberInput(e.target.value) } })}
                  placeholder="Ví dụ: 50"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div>
                <label className="block font-black uppercase mb-1">Đơn Giá Vốn Nhập (VNĐ) *</label>
                <input
                  type="number"
                  min="0"
                  value={importStockModal.data.gia_nhap !== undefined && importStockModal.data.gia_nhap !== null ? importStockModal.data.gia_nhap : ''}
                  onChange={(e) => setImportStockModal({ ...importStockModal, data: { ...importStockModal.data, gia_nhap: parseCleanNumberInput(e.target.value) } })}
                  placeholder="Ví dụ: 12000"
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setImportStockModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer">Lưu Phiếu Nhập</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Modal Đơn Đặt Sân & Thanh Toán (Don_Dat_San & Thanh_Toan) - Thiết kế giao diện ngang rộng rãi & hiện đại */}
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

      {/* 6b. Modal Khung Giờ (Khung_Gio - Chỉ Admin Sàn) */}
      {khungGioModal.isOpen && portalMode === 'ADMIN' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
            <div className="flex items-center justify-between pb-3 border-b mb-4">
              <h3 className="font-black text-base">{khungGioModal.mode === 'ADD' ? '⏰ Thêm Khung Giờ Mới' : '✏️ Cập Nhật Khung Giờ'}</h3>
              <button onClick={() => setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} })}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveKhungGio} className="space-y-4 text-xs">
              <div>
                <label className="block font-black uppercase mb-1">Nhãn Hiển Thị (Ví dụ: 6h, 6h30, 19h30...) *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 19h30"
                  value={khungGioModal.data.nhan_hien_thi || ''}
                  onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, nhan_hien_thi: e.target.value } })}
                  className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Giờ Bắt Đầu (HH:mm) *</label>
                  <input
                    type="text"
                    required
                    placeholder="19:30"
                    value={khungGioModal.data.gio_bat_dau || ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, gio_bat_dau: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Giờ Kết Thúc (HH:mm) *</label>
                  <input
                    type="text"
                    required
                    placeholder="20:00"
                    value={khungGioModal.data.gio_ket_thuc || ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, gio_ket_thuc: e.target.value } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-black uppercase mb-1">Thứ Tự Sắp Xếp</label>
                  <input
                    type="number"
                    min="1"
                    value={khungGioModal.data.thu_tu !== undefined && khungGioModal.data.thu_tu !== null ? khungGioModal.data.thu_tu : ''}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, thu_tu: parseCleanNumberInput(e.target.value) } })}
                    placeholder="Ví dụ: 1"
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  />
                </div>
                <div>
                  <label className="block font-black uppercase mb-1">Trạng Thái</label>
                  <select
                    value={khungGioModal.data.trang_thai === false ? '0' : '1'}
                    onChange={(e) => setKhungGioModal({ ...khungGioModal, data: { ...khungGioModal.data, trang_thai: e.target.value === '1' } })}
                    className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                  >
                    <option value="1">🟢 Hoạt động (Hiển thị)</option>
                    <option value="0">🔴 Tạm tắt (Ẩn)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button type="button" onClick={() => setKhungGioModal({ isOpen: false, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl font-bold bg-slate-200 text-slate-800 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-black bg-emerald-600 text-white cursor-pointer hover:bg-emerald-500">Lưu Khung Giờ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Modal Hoàn Tiền (Lich_Su_Hoan_Tien) - GIAO DIỆN NGANG GỌN GÀNG CHO CẢ THÊM VÀ SỬA */}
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
          17. MODAL TẠO HỢP ĐỒNG LỊCH CỐ ĐỊNH (FIXED RECURRING CONTRACT MODAL)
          ===================================================================== */}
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
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1 text-slate-700 dark:text-slate-300">
                    Đến Ngày <span className="text-rose-500">*</span>
                  </label>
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
                    className={`w-full p-2.5 rounded-xl border font-bold outline-none ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-900/60 text-white' : 'bg-white border-slate-300'
                    }`}
                  />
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

      {/* MODAL CHỦ SÂN: GIA HẠN / NÂNG CẤP GÓI BẰNG VÍ THU HỘ (CÁCH 3) HOẶC MÃ QR PAYOS (CÁCH 1) — BỐ CỤC NẰM NGANG TINH GỌN */}
      {portalMode === 'CHU_SAN' && ownerPackageModal.isOpen && activeOwnerCoSo && (() => {
        const selectedGoi = goiDichVuList.find((g: any) => Number(g.id) === Number(ownerPackageModal.ma_goi_dich_vu)) || goiDichVuList[0];
        const unitPrice = Number(selectedGoi?.gia_thang || 0);
        const totalCost = unitPrice * Number(ownerPackageModal.so_thang || 1);
        const walletBalance = Number(payoutOverview.summary.so_du_kha_dung || 0);
        const isWalletEnough = totalCost > 0 && walletBalance >= totalCost;
        const shortfall = Math.max(0, totalCost - walletBalance);

        return (
          <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
            <div className={`w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
              {/* Header tinh gọn */}
              <div className="px-5 py-3 border-b border-slate-800/40 flex items-center justify-between bg-gradient-to-r from-amber-500/10 to-emerald-500/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Crown className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-black truncate">Gia Hạn & Thanh Toán Gói Phần Mềm</h3>
                    <p className="text-[11px] text-slate-400 truncate">
                      {activeOwnerCoSo.ten_co_so} •{' '}
                      {activeOwnerLostPkg ? <span className="text-rose-400 font-bold">Đã mất gói</span> : (activeOwnerCoSo.ten_goi || 'Chưa có gói')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOwnerPackageModal((p) => ({ ...p, isOpen: false, qrData: null }))}
                  className="p-1.5 rounded-xl hover:bg-slate-800/40 text-slate-400 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Nội dung chia 2 cột nằm ngang */}
              <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 text-xs items-stretch">
                {/* Cột trái: Ví Thu Hộ + Chọn Gói + Thời hạn + Nút */}
                <div className="md:col-span-7 flex flex-col justify-between gap-3">
                  {/* Số dư ví & Auto-renew */}
                  <div className={`px-3.5 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'bg-slate-900/70 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                    <div>
                      <span className="text-[10px] font-black uppercase text-emerald-500 block">Số dư Ví Thu Hộ</span>
                      <span className="text-base font-black text-emerald-500">{walletBalance.toLocaleString('vi-VN')} đ</span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Number(activeOwnerCoSo.tu_dong_gia_han ?? 1) === 1}
                        disabled={ownerPackageModal.isTogglingAutoRenew}
                        onChange={(e) => handleToggleAutoRenew(e.target.checked)}
                        className="rounded accent-emerald-500"
                      />
                      <span>Tự gia hạn khi hết hạn</span>
                    </label>
                  </div>

                  {/* Chọn gói 3 cột gọn */}
                  <div className="grid grid-cols-3 gap-2">
                    {goiDichVuList.map((g: any) => {
                      const active = Number(ownerPackageModal.ma_goi_dich_vu) === Number(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setOwnerPackageModal((p) => ({ ...p, ma_goi_dich_vu: Number(g.id), qrData: null }))}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-500/15 ring-2 ring-emerald-500/30'
                              : isDarkMode ? 'border-slate-700 bg-slate-900/40 hover:border-slate-600' : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                          }`}
                        >
                          <div className="font-black text-[11px] leading-tight">{g.ten_goi}</div>
                          <div className="text-xs font-black text-amber-500 mt-1">{Number(g.gia_thang || 0).toLocaleString('vi-VN')} đ/th</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                            {g.so_san_toi_da ? `Tối đa ${g.so_san_toi_da} sân` : 'Không GH sân'}
                            {Number(g.co_man_hinh_quay_pos || 0) === 1 ? ' • POS' : ''}
                            {Number(g.co_voucher || 0) === 1 ? ' • Voucher' : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Thời hạn & Tổng tiền */}
                  <div className={`px-3 py-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${isDarkMode ? 'border-slate-700/60 bg-slate-900/30' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex items-center gap-1.5">
                      {[1, 3, 6, 12].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setOwnerPackageModal((p) => ({ ...p, so_thang: m, qrData: null }))}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black cursor-pointer ${
                            ownerPackageModal.so_thang === m
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'bg-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {m} tháng
                        </button>
                      ))}
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 mr-1.5">Tổng:</span>
                      <span className="text-sm font-black text-amber-500">{totalCost.toLocaleString('vi-VN')} đ</span>
                    </div>
                  </div>

                  {!isWalletEnough && totalCost > 0 && (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 text-[11px] font-bold">
                      ⚠️ Ví Thu Hộ thiếu <strong>{shortfall.toLocaleString('vi-VN')} đ</strong> — vui lòng tạo & quét mã QR PayOS bên cạnh.
                    </div>
                  )}

                  {/* 2 nút thanh toán song song */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      disabled={!isWalletEnough || ownerPackageModal.isSubmittingWallet}
                      onClick={handleOwnerRenewByWallet}
                      className={`py-2.5 px-3 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 transition-all ${
                        isWalletEnough
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md cursor-pointer'
                          : 'bg-slate-700/30 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Wallet className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {ownerPackageModal.isSubmittingWallet
                          ? 'Đang trừ ví...'
                          : isWalletEnough
                            ? `Trả Bằng Ví (${totalCost.toLocaleString('vi-VN')} đ)`
                            : 'Ví Không Đủ'}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={ownerPackageModal.isCreatingQR || totalCost <= 0}
                      onClick={handleOwnerCreatePackageQR}
                      className="py-2.5 px-3 rounded-xl font-black text-[11px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5 shrink-0" />
                      <span>{ownerPackageModal.isCreatingQR ? 'Đang tạo QR...' : 'Tạo Mã QR PayOS'}</span>
                    </button>
                  </div>
                </div>

                {/* Cột phải: Khung QR PayOS nằm ngang tinh gọn */}
                <div className={`md:col-span-5 rounded-2xl border p-3.5 flex flex-col items-center justify-center text-center ${
                  ownerPackageModal.qrData
                    ? isDarkMode ? 'bg-slate-950/90 border-blue-500/40' : 'bg-blue-50/70 border-blue-200'
                    : isDarkMode ? 'bg-slate-900/40 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  {ownerPackageModal.qrData ? (
                    <div className="space-y-2 w-full flex flex-col items-center">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-500 text-[10px] font-black">
                        <RefreshCw className="w-3 h-3 animate-spin" /> CHỜ QUÉT QR • TỰ KÍCH HOẠT
                      </div>
                      <div className="bg-white p-2 rounded-xl shadow-sm inline-block">
                        {ownerPackageModal.qrData.qrCode ? (
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(ownerPackageModal.qrData.qrCode)}`}
                            alt="QR Thanh Toán PayOS"
                            className="w-36 h-36 object-contain"
                          />
                        ) : (
                          <img
                            src={`https://img.vietqr.io/image/${ownerPackageModal.qrData.bin || '970422'}-${ownerPackageModal.qrData.accountNumber || 'VQRQAMKSW8778'}-compact2.png?amount=${ownerPackageModal.qrData.amount}&addInfo=${encodeURIComponent(ownerPackageModal.qrData.description || '')}&accountName=${encodeURIComponent(ownerPackageModal.qrData.accountName || '')}`}
                            alt="VietQR PayOS"
                            className="w-36 h-36 object-contain"
                          />
                        )}
                      </div>
                      <div className="w-full text-left space-y-0.5 text-[11px] font-mono bg-white/60 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                        <div className="font-sans font-black text-xs text-slate-800 dark:text-white">
                          {ownerPackageModal.qrData.ten_goi} ({ownerPackageModal.qrData.so_thang} tháng)
                        </div>
                        <div>NH: <strong>{ownerPackageModal.qrData.bankName}</strong></div>
                        <div className="truncate">STK: <strong>{ownerPackageModal.qrData.accountNumber}</strong></div>
                        <div>Chủ TK: <strong>{ownerPackageModal.qrData.accountName}</strong></div>
                        <div>Số tiền: <strong className="text-emerald-500">{Number(ownerPackageModal.qrData.amount || 0).toLocaleString('vi-VN')} đ</strong></div>
                        <div>Nội dung: <strong className="text-amber-500">{ownerPackageModal.qrData.description}</strong></div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 px-2 py-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-500/15 text-blue-500 flex items-center justify-center mx-auto">
                        <QrCode className="w-6 h-6" />
                      </div>
                      <div className="font-black text-xs">Thanh Toán QR PayOS</div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Chọn gói & thời hạn bên trái rồi nhấn <strong>Tạo Mã QR PayOS</strong> để hiển thị mã chuyển khoản tức thì tại đây.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

    </>
  );
}
