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

export default function ServiceAndInventoryModals({ ctx }: { ctx: DashboardCtx }) {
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

              {/* HÌNH ẢNH DỊCH VỤ / SẢN PHẨM - Ẩn trên Dashboard Chủ sân */}
              {portalMode !== 'CHU_SAN' && (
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
              )}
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
    </>
  );
}
