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

export default function FacilityAndCourtModals({ ctx }: { ctx: DashboardCtx }) {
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

                  {/* Hàng 3: Hình Ảnh Sân Bóng (Cloudinary) - Ẩn trên Dashboard Chủ sân */}
                  {portalMode !== 'CHU_SAN' && (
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
                  )}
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
