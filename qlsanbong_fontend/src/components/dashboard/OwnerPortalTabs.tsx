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
import AdminActionMenu from './AdminActionMenu';
import SoccerBallIcon from './SoccerBallIcon';
import TablePagination from './TablePagination';
import OwnerTimeSlotManager from './OwnerTimeSlotManager';
import type { DashboardCtx } from '../../hooks/useDashboardWorkspace';
import {
  TabType, ConciergeRequest, AdminFacilityLocation, FacilityFilterDropdownOption,
  FacilityFilterDropdownProps, FacilityFilterDropdown, AdminFacilityForm, TIME_OPTIONS_24H,
  parseCleanNumberInput, SanBong, LoaiSan, KhungGio, DonDatSan, ChiTietDichVu, DichVu,
  PhieuNhapKho, ThanhToan, LichSuHoanTien, LichSuDoiSan, NguoiDung, CauHinhHeThong,
  VaiTro, API_BASE, getAuthHeaders, formatVNDate, formatTimeSlot, SidebarItem,
  SidebarGroup, ADMIN_SIDEBAR_GROUPS, CHU_SAN_SIDEBAR_GROUPS
} from '../../types/dashboard';

export default function OwnerPortalTabs({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    portalMode,
    activeTab,
    ownerCoSoList,
    selectedOwnerCoSoId,
    chuSanCustomers,
    customerSearchKeyword,
    setCustomerSearchKeyword,
    coSoEditForm,
    setCoSoEditForm,
    isSavingCoSo,
    ownerPackageModal,
    bankList,
    paymentConfigForm,
    setPaymentConfigForm,
    isSavingPaymentCfg,
    payoutOverview,
    payoutNote,
    setPayoutNote,
    isCreatingPayoutReq,
    adminCoSoPayConfigs,
    setPayoutProcessModal,
    isUploadingCoSoImage,
    handleUploadCoSoImage,
    loadPaymentAndPayoutData,
    openOwnerPackageModal,
    handleToggleAutoRenew,
    handleSaveCoSoInfo,
    handleSavePaymentConfig,
    handleCreatePayoutRequest,
    handleAdminUpdateFeePercent,
    activeOwnerCoSo,
    activeOwnerLostPkg,
    activeOwnerPkgExpired,
    setToastMessage
  } = ctx;

  const [payoutStatusFilter, setPayoutStatusFilter] = useState<'ALL' | 'CHO_DUYET' | 'DA_CHUYEN_KHOAN' | 'TU_CHOI'>('ALL');
  const [payConfigProvinceFilter, setPayConfigProvinceFilter] = useState<string>('ALL');
  const [payConfigPage, setPayConfigPage] = useState<number>(1);

  const payConfigProvinces = useMemo(() => {
    const set = new Set<string>();
    adminCoSoPayConfigs.forEach((cfg) => {
      const p = String(cfg.tinh_thanh || '').trim();
      if (p) set.add(p);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [adminCoSoPayConfigs]);

  const filteredAdminCoSoPayConfigs = useMemo(() => {
    if (payConfigProvinceFilter === 'ALL') return adminCoSoPayConfigs;
    return adminCoSoPayConfigs.filter(
      (cfg) => String(cfg.tinh_thanh || '').trim() === payConfigProvinceFilter
    );
  }, [adminCoSoPayConfigs, payConfigProvinceFilter]);

  const payConfigPageSize = 10;
  const payConfigTotalPages = Math.max(1, Math.ceil(filteredAdminCoSoPayConfigs.length / payConfigPageSize));

  useEffect(() => {
    if (payConfigPage > payConfigTotalPages) {
      setPayConfigPage(payConfigTotalPages);
    }
  }, [payConfigPage, payConfigTotalPages]);

  const paginatedAdminCoSoPayConfigs = useMemo(() => {
    const start = (payConfigPage - 1) * payConfigPageSize;
    return filteredAdminCoSoPayConfigs.slice(start, start + payConfigPageSize);
  }, [filteredAdminCoSoPayConfigs, payConfigPage]);
  const [editPayoutModal, setEditPayoutModal] = useState<{
    isOpen: boolean;
    id: number | null;
    ten_ngan_hang: string;
    so_tai_khoan: string;
    ten_chu_tai_khoan: string;
    trang_thai: 'CHO_DUYET' | 'DA_CHUYEN_KHOAN' | 'TU_CHOI';
    ma_giao_dich_chi: string;
    ghi_chu_admin: string;
    isSubmitting: boolean;
  }>({
    isOpen: false,
    id: null,
    ten_ngan_hang: '',
    so_tai_khoan: '',
    ten_chu_tai_khoan: '',
    trang_thai: 'CHO_DUYET',
    ma_giao_dich_chi: '',
    ghi_chu_admin: '',
    isSubmitting: false
  });
  const [deletePayoutModal, setDeletePayoutModal] = useState<{
    isOpen: boolean;
    item: any | null;
    isSubmitting: boolean;
  }>({ isOpen: false, item: null, isSubmitting: false });

  const filteredPayoutRequests = payoutStatusFilter === 'ALL'
    ? payoutOverview.requests
    : payoutOverview.requests.filter((r) => r.trang_thai === payoutStatusFilter);

  const handleSaveEditPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPayoutModal.id || editPayoutModal.isSubmitting) return;
    setEditPayoutModal((p) => ({ ...p, isSubmitting: true }));
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien/${editPayoutModal.id}/sua`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ten_ngan_hang: editPayoutModal.ten_ngan_hang,
          so_tai_khoan: editPayoutModal.so_tai_khoan,
          ten_chu_tai_khoan: editPayoutModal.ten_chu_tai_khoan,
          trang_thai: editPayoutModal.trang_thai,
          ma_giao_dich_chi: editPayoutModal.ma_giao_dich_chi,
          ghi_chu_admin: editPayoutModal.ghi_chu_admin
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể sửa yêu cầu rút tiền!' });
        return;
      }
      setToastMessage({ type: 'success', message: '✅ Đã cập nhật yêu cầu rút tiền!' });
      setEditPayoutModal((p) => ({ ...p, isOpen: false, isSubmitting: false }));
      await loadPaymentAndPayoutData();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối máy chủ!' });
    } finally {
      setEditPayoutModal((p) => ({ ...p, isSubmitting: false }));
    }
  };

  const handleConfirmDeletePayout = async () => {
    const item = deletePayoutModal.item;
    if (!item?.id || deletePayoutModal.isSubmitting) return;
    setDeletePayoutModal((p) => ({ ...p, isSubmitting: true }));
    try {
      const res = await fetch(`${API_BASE}/thanh-toan/rut-tien/${item.id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể xóa yêu cầu rút tiền!' });
        return;
      }
      setToastMessage({ type: 'success', message: '🗑️ Đã xóa yêu cầu rút tiền!' });
      setDeletePayoutModal({ isOpen: false, item: null, isSubmitting: false });
      await loadPaymentAndPayoutData();
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối máy chủ!' });
    } finally {
      setDeletePayoutModal((p) => ({ ...p, isSubmitting: false }));
    }
  };

  return (
    <>
            {/* =================================================================
                TAB CHỦ SÂN: THÔNG TIN CƠ SỞ SÂN CỦA TÔI (CO_SO_CUA_TOI)
                ================================================================= */}
            {activeTab === 'CO_SO_CUA_TOI' && coSoEditForm && (
              <div className="max-w-3xl space-y-6 animate-fade-in">
                {activeOwnerCoSo && (
                  <div className={`rounded-2xl border p-5 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    activeOwnerPkgExpired
                      ? isDarkMode ? 'bg-rose-950/25 border-rose-500/40' : 'bg-rose-50 border-rose-300'
                      : isDarkMode ? 'bg-[#0b132b] border-amber-500/30' : 'bg-amber-50/70 border-amber-200'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Crown className="w-4 h-4 text-amber-400" />
                        <span className="text-sm font-black">
                          {activeOwnerLostPkg ? 'Đã mất gói phần mềm (Hết hạn gia hạn)' : (activeOwnerCoSo.ten_goi || 'Chưa có gói')}
                        </span>
                        {activeOwnerPkgExpired && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">
                            CẦN GIA HẠN
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {activeOwnerCoSo.ngay_het_han_goi
                          ? `Hạn dùng: ${String(activeOwnerCoSo.ngay_het_han_goi).substring(0, 10)} • `
                          : ''}
                        Số dư Ví Thu Hộ hiện tại:{' '}
                        <strong className="text-emerald-400">{Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ</strong>
                      </div>
                      <label className="inline-flex items-center gap-2 text-[11px] font-bold pt-1 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Number(activeOwnerCoSo.tu_dong_gia_han ?? 1) === 1}
                          disabled={ownerPackageModal.isTogglingAutoRenew}
                          onChange={(e) => handleToggleAutoRenew(e.target.checked)}
                          className="rounded border-slate-600 accent-emerald-500"
                        />
                        <span>Tự động gia hạn bằng Số dư Thu Hộ khi tới ngày hết hạn (nếu thiếu tiền sẽ mất gói)</span>
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal()}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg shrink-0 cursor-pointer"
                    >
                      <Crown className="w-4 h-4" />
                      <span>{activeOwnerPkgExpired ? 'Gia Hạn / Mua Lại Gói' : 'Gia Hạn / Nâng Cấp Gói'}</span>
                    </button>
                  </div>
                )}
                <form onSubmit={handleSaveCoSoInfo} className={`rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between border-b border-slate-800/40 pb-3">
                    <div>
                      <h3 className="text-base font-black">
                        {coSoEditForm.id ? 'Hồ Sơ Cơ Sở Thể Thao' : 'Đăng Ký Cơ Sở Thể Thao Đầu Tiên'}
                      </h3>
                      <p className="text-xs text-slate-400">Thông tin hiển thị trực tiếp trên Bản Đồ & Trang Đặt Sân cho khách hàng</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${
                      coSoEditForm.id ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {coSoEditForm.id ? '✅ Đối tác Đặt Online' : '🆕 Chưa có cơ sở'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-bold mb-1">Tên cơ sở sân *</label>
                      <input type="text" required value={coSoEditForm.ten_co_so || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, ten_co_so: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Hotline cơ sở *</label>
                      <input type="text" value={coSoEditForm.so_dien_thoai || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, so_dien_thoai: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-bold mb-1">Địa chỉ chi tiết *</label>
                      <input type="text" required value={coSoEditForm.dia_chi || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, dia_chi: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div className={`md:col-span-2 p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-950/60 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
                      <label className="block font-bold mb-2">Ảnh đại diện cơ sở</label>
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        <div className={`w-full sm:w-56 h-32 rounded-xl border overflow-hidden flex items-center justify-center ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                          {coSoEditForm.hinh_anh ? (
                            <img
                              src={coSoEditForm.hinh_anh}
                              alt={`Ảnh ${coSoEditForm.ten_co_so || 'cơ sở'}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-slate-400">
                              <ImageIcon className="w-6 h-6" />
                              <span className="text-[11px]">Chưa có ảnh cơ sở</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 w-full space-y-2.5">
                          <div>
                            <input
                              type="url"
                              value={coSoEditForm.hinh_anh || ''}
                              onChange={(e) => setCoSoEditForm({ ...coSoEditForm, hinh_anh: e.target.value })}
                              placeholder="Dán link ảnh (https://...) hoặc tải ảnh từ máy..."
                              className={`w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none transition-all ${
                                isDarkMode
                                  ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                                  : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600'
                              }`}
                            />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <label className={`px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer ${isUploadingCoSoImage ? 'opacity-60 pointer-events-none' : ''}`}>
                              {isUploadingCoSoImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                              <span>{isUploadingCoSoImage ? 'Đang tải ảnh...' : 'Tải ảnh cơ sở lên'}</span>
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isUploadingCoSoImage}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) void handleUploadCoSoImage(file);
                                  e.currentTarget.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                            {coSoEditForm.hinh_anh && (
                              <button
                                type="button"
                                onClick={() => setCoSoEditForm({ ...coSoEditForm, hinh_anh: '' })}
                                className="px-3 py-2 rounded-xl border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 text-xs font-bold flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                                Xóa ảnh
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Bạn có thể dán link ảnh trực tiếp hoặc tải ảnh từ máy; hệ thống sẽ tự lưu lên Cloudinary khi bạn cập nhật thông tin cơ sở.
                          </p>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Quận / Huyện</label>
                      <input type="text" value={coSoEditForm.quan_huyen || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, quan_huyen: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Tỉnh / Thành phố</label>
                      <input type="text" value={coSoEditForm.tinh_thanh || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, tinh_thanh: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                    <LocationPickerMap
                      viDo={coSoEditForm.vi_do}
                      kinhDo={coSoEditForm.kinh_do}
                      diaChi={coSoEditForm.dia_chi}
                      quanHuyen={coSoEditForm.quan_huyen}
                      tinhThanh={coSoEditForm.tinh_thanh}
                      tenCoSo={coSoEditForm.ten_co_so}
                      isDarkMode={isDarkMode}
                      apiBase={API_BASE}
                      onChange={(lat, lng) => setCoSoEditForm((prev: any) => ({ ...prev, vi_do: lat, kinh_do: lng }))}
                    />
                    {/* Tiện ích cơ sở */}
                    <div className={`md:col-span-2 p-4 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      {(() => {
                        const parseFacilityAmenities = (raw: unknown): string[] => {
                          if (!raw) return [];
                          if (Array.isArray(raw)) return raw.map((x) => String(x));
                          const str = String(raw).trim();
                          if (!str) return [];
                          if (str.startsWith('[') && str.endsWith(']')) {
                            try {
                              const arr = JSON.parse(str);
                              if (Array.isArray(arr)) return arr.map((x) => String(x));
                            } catch {}
                          }
                          if (str.includes('\n')) return str.split('\n').map((s) => s.trim().replace(/^[-*•]\s*/, '')).filter(Boolean);
                          if (str.includes(';')) return str.split(';').map((s) => s.trim()).filter(Boolean);
                          if (str.includes(',')) return str.split(',').map((s) => s.trim()).filter(Boolean);
                          return [str];
                        };
                        const amenities = parseFacilityAmenities(coSoEditForm.tien_ich);
                        const commitAmenities = (nextList: string[]) => {
                          setCoSoEditForm((prev: any) => ({
                            ...prev,
                            tien_ich: nextList.length > 0 ? JSON.stringify(nextList) : ''
                          }));
                        };
                        const quickSuggestions = [
                          'Bãi đỗ xe ô tô & xe máy rộng rãi',
                          'Wifi tốc độ cao miễn phí',
                          'Căn tin & Nước uống giải khát',
                          'Hệ thống đèn LED chuẩn thi đấu',
                          'Phòng thay đồ & Tắm nóng lạnh',
                          'Cho thuê bóng, giày, áo tập'
                        ];
                        return (
                          <>
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                              <div>
                                <label className="font-black text-xs uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                                  <Sparkles className="w-3.5 h-3.5" />
                                  Tiện ích cơ sở ({amenities.filter((s) => s.trim()).length} mục)
                                </label>
                                <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                  Hiển thị cho khách hàng khi xem chi tiết cơ sở và đặt sân
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => commitAmenities([...amenities, ''])}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" /> Thêm tiện ích
                              </button>
                            </div>

                            {amenities.length === 0 ? (
                              <div className={`py-5 px-4 text-center rounded-xl border border-dashed ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-300 text-slate-500'}`}>
                                <p className="text-xs">Chưa có tiện ích nào cho cơ sở này.</p>
                              </div>
                            ) : (
                              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                {amenities.map((item, idx) => (
                                  <div key={idx} className="flex items-center gap-2">
                                    <span className="w-6 text-center text-[11px] font-bold text-slate-400 shrink-0">#{idx + 1}</span>
                                    <input
                                      type="text"
                                      value={item}
                                      onChange={(e) => {
                                        const next = [...amenities];
                                        next[idx] = e.target.value;
                                        commitAmenities(next);
                                      }}
                                      placeholder={`Tiện ích #${idx + 1} (VD: Bãi đỗ xe rộng, Wifi miễn phí...)`}
                                      className={`flex-1 px-3 py-2 rounded-xl border outline-none text-xs ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => commitAmenities(amenities.filter((_, i) => i !== idx))}
                                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                                      title="Xóa tiện ích này"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                              <p className={`text-[11px] font-bold mb-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>⚡ Gợi ý thêm nhanh:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {quickSuggestions.map((suggest) => {
                                  const exists = amenities.some((a) => a.trim().toLowerCase() === suggest.toLowerCase());
                                  return (
                                    <button
                                      key={suggest}
                                      type="button"
                                      disabled={exists}
                                      onClick={() => commitAmenities([...amenities.filter((a) => a.trim() !== ''), suggest])}
                                      className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                                        exists
                                          ? 'opacity-40 cursor-not-allowed border-slate-300 dark:border-slate-700'
                                          : isDarkMode
                                            ? 'border-slate-700 hover:border-emerald-500/60 text-slate-300 hover:text-emerald-400 bg-slate-900/60 cursor-pointer'
                                            : 'border-slate-300 hover:border-emerald-500 text-slate-700 hover:text-emerald-700 bg-white cursor-pointer'
                                      }`}
                                    >
                                      + {suggest}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <div className="md:col-span-2">
                      <label className="block font-bold mb-1">Mô tả giới thiệu</label>
                      <textarea rows={3} value={coSoEditForm.mo_ta || ''} onChange={(e) => setCoSoEditForm({ ...coSoEditForm, mo_ta: e.target.value })} className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`} />
                    </div>
                  </div>
                  <div className="pt-2 flex justify-end">
                    <button type="submit" disabled={isSavingCoSo} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 cursor-pointer">
                      <Save className="w-4 h-4" />
                      <span>{isSavingCoSo ? 'Đang lưu...' : (coSoEditForm.id ? 'Lưu Thông Tin Cơ Sở' : 'Tạo Cơ Sở Mới')}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =================================================================
                TAB CHỦ SÂN: QUẢN LÝ KHUNG GIỜ (QUAN_LY_KHUNG_GIO)
                ================================================================= */}
            {activeTab === 'QUAN_LY_KHUNG_GIO' && (
              <OwnerTimeSlotManager ctx={ctx} />
            )}

            {/* =================================================================
                TAB CHỦ SÂN: KHÁCH HÀNG ĐẶT SÂN (KHACH_HANG_SAN)
                ================================================================= */}
            {activeTab === 'KHACH_HANG_SAN' && (
              <div className="space-y-4 animate-fade-in">
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black">
                        Khách Hàng Đã Đặt Sân Tại Cơ Sở
                        {selectedOwnerCoSoId && ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ten_co_so
                          ? ` — ${ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ten_co_so}`
                          : ''}
                      </h3>
                      <p className="text-xs text-slate-400">Hiển thị những khách hàng đã đặt sân ở cơ sở đang chọn (chỉ xem, quyền thêm/sửa tài khoản khách hàng thuộc Dashboard Admin)</p>
                    </div>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={customerSearchKeyword}
                        onChange={(e) => setCustomerSearchKeyword(e.target.value)}
                        placeholder="Tìm tên, SĐT, email..."
                        className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                      />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'}`}>
                          <th className="p-3 font-black">Khách hàng</th>
                          <th className="p-3 font-black">Số điện thoại</th>
                          <th className="p-3 font-black">Email</th>
                          <th className="p-3 font-black text-center">Số đơn đặt</th>
                          <th className="p-3 font-black text-right">Tổng chi tiêu</th>
                          <th className="p-3 font-black text-right">Đặt gần nhất</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {chuSanCustomers
                          .filter((c) => !customerSearchKeyword.trim() ||
                            (c.ho_ten || '').toLowerCase().includes(customerSearchKeyword.toLowerCase()) ||
                            (c.so_dien_thoai || '').includes(customerSearchKeyword) ||
                            (c.email || '').toLowerCase().includes(customerSearchKeyword.toLowerCase()))
                          .map((c) => (
                            <tr key={c.id} className="hover:bg-emerald-500/5">
                              <td className="p-3 font-bold flex items-center gap-2.5">
                                {c.anh_dai_dien ? (
                                  <img src={c.anh_dai_dien} alt={c.ho_ten} className="w-7 h-7 rounded-full object-cover" />
                                ) : (
                                  <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black">
                                    {(c.ho_ten || 'K').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span>{c.ho_ten}</span>
                              </td>
                              <td className="p-3 font-mono">{c.so_dien_thoai || '—'}</td>
                              <td className="p-3 text-slate-400">{c.email || '—'}</td>
                              <td className="p-3 text-center font-black">{c.so_don_dat}</td>
                              <td className="p-3 text-right font-black text-emerald-400">{Number(c.tong_chi_tieu || 0).toLocaleString('vi-VN')} đ</td>
                              <td className="p-3 text-right font-mono text-slate-400">{c.lan_dat_gan_nhat ? formatVNDate(String(c.lan_dat_gan_nhat).substring(0, 10)) : '—'}</td>
                            </tr>
                          ))}
                        {chuSanCustomers.length === 0 && (
                          <tr><td colSpan={6} className="p-8 text-center text-slate-400">Chưa có khách hàng nào đặt sân tại cơ sở này.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB TÀI CHÍNH CHỦ SÂN: TÀI KHOẢN NGÂN HÀNG & ĐỐI SOÁT RÚT TIỀN
                ================================================================= */}
            {activeTab === 'DOI_SOAT_RUT_TIEN' && (
              <div className="space-y-6 animate-fade-in">
                {/* KPI SỐ DƯ & KÊNH THU */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-blue-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-blue-400">Tiền Về Trực Tiếp Chủ Sân</div>
                    <div className="text-xl font-black mt-1">{Number(payoutOverview.summary.doanh_thu_truc_tiep || 0).toLocaleString('vi-VN')} đ</div>
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-emerald-400">Số Dư Thu Hộ Khả Dụng</div>
                    <div className="text-xl font-black text-emerald-400 mt-1">{Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">{payoutOverview.summary.so_giao_dich_chua_rut || 0} giao dịch Sàn thu hộ chưa rút</div>
                    {portalMode === 'CHU_SAN' && activeOwnerCoSo && (
                      <button
                        type="button"
                        onClick={() => openOwnerPackageModal()}
                        className="mt-2.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Crown className="w-3 h-3" />
                        <span>Gia hạn gói bằng Số dư / QR</span>
                      </button>
                    )}
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-amber-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-amber-400">Đang Chờ Chi Trả</div>
                    <div className="text-xl font-black text-amber-400 mt-1">{Number(payoutOverview.summary.dang_cho_chi_tra || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">Yêu cầu rút đang chờ chuyển khoản</div>
                  </div>
                  <div className={`p-4 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-[#0b132b] border-purple-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="text-[11px] font-black uppercase text-purple-400">Đã Chi Trả Về Ngân Hàng</div>
                    <div className="text-xl font-black mt-1">{Number(payoutOverview.summary.da_chi_tra || 0).toLocaleString('vi-VN')} đ</div>
                    <div className="text-[11px] text-slate-400 mt-1">Tổng phí sàn: {Number(payoutOverview.summary.tong_phi_san || 0).toLocaleString('vi-VN')} đ</div>
                  </div>
                </div>

                {/* PHẦN DÀNH CHO CHỦ SÂN: CẤU HÌNH NGÂN HÀNG & CHẾ ĐỘ NHẬN TIỀN + TẠO LỆNH RÚT */}
                {portalMode === 'CHU_SAN' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <form onSubmit={handleSavePaymentConfig} className={`lg:col-span-7 rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                      <div className="border-b border-slate-800/40 pb-3">
                        <h3 className="text-base font-black flex items-center gap-2">
                          <CreditCard className="w-5 h-5 text-emerald-500" /> Tài Khoản Ngân Hàng Nhận Tiền
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Thanh toán online được thu hộ qua Sport247; số dư có thể rút về tài khoản ngân hàng bên dưới.
                        </p>
                      </div>

                      <div className={`rounded-2xl border p-3.5 text-xs ${isDarkMode ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                        <div className="font-black text-emerald-400">🛡️ Thanh toán trực tuyến qua Sport247</div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Khách thanh toán qua cổng thu hộ của Sàn. Tiền được ghi nhận vào ví thu hộ để Chủ sân gửi yêu cầu rút.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="sm:col-span-2">
                          <label className="block font-bold mb-1">Ngân hàng nhận tiền *</label>
                          <select
                            value={paymentConfigForm.ma_bin_ngan_hang || ''}
                            onChange={(e) => {
                              const bin = e.target.value;
                              const b = bankList.find((x) => String(x.bin) === String(bin));
                              setPaymentConfigForm((p: any) => ({
                                ...p,
                                ma_bin_ngan_hang: bin,
                                ten_ngan_hang: b ? `${b.shortName} - ${b.name}` : p.ten_ngan_hang
                              }));
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          >
                            <option value="">-- Chọn ngân hàng Việt Nam (VietQR) --</option>
                            {bankList.map((b) => (
                              <option key={b.bin || b.code} value={b.bin}>
                                {b.shortName} ({b.code}) - {b.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Số tài khoản nhận tiền *</label>
                          <input
                            type="text"
                            value={paymentConfigForm.so_tai_khoan || ''}
                            onChange={(e) => setPaymentConfigForm((p: any) => ({ ...p, so_tai_khoan: e.target.value }))}
                            placeholder="VD: 0123456789"
                            className={`w-full px-3 py-2 rounded-xl border font-mono outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Tên chủ tài khoản (Không dấu) *</label>
                          <input
                            type="text"
                            value={paymentConfigForm.ten_chu_tai_khoan || ''}
                            onChange={(e) => setPaymentConfigForm((p: any) => ({ ...p, ten_chu_tai_khoan: e.target.value.toUpperCase() }))}
                            placeholder="VD: NGUYEN VAN A"
                            className={`w-full px-3 py-2 rounded-xl border uppercase outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="submit"
                          disabled={isSavingPaymentCfg}
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-2 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>{isSavingPaymentCfg ? 'Đang lưu...' : 'Lưu Tài Khoản Ngân Hàng'}</span>
                        </button>
                      </div>
                    </form>

                    {/* Cột phải: Gửi Yêu Cầu Rút Tiền từ Ví Thu Hộ Sàn */}
                    <div className={`lg:col-span-5 rounded-2xl border p-6 shadow-xl space-y-4 ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                      <div className="border-b border-slate-800/40 pb-3">
                        <h3 className="text-base font-black flex items-center gap-2">
                          <DollarSign className="w-5 h-5 text-emerald-500" /> Rút Tiền Từ Ví Thu Hộ Sàn
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Chuyển số dư Sàn đã thu hộ về đúng tài khoản ngân hàng của cơ sở bạn.
                        </p>
                      </div>
                      <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50 border-emerald-200'}`}>
                        <div className="text-xs text-slate-400 font-bold">Số dư có thể rút ngay:</div>
                        <div className="text-2xl font-black text-emerald-400 mt-1">
                          {Number(payoutOverview.summary.so_du_kha_dung || 0).toLocaleString('vi-VN')} đ
                        </div>
                        <div className="text-[11px] text-slate-400 mt-2 space-y-0.5">
                          <div>Ngân hàng nhận: <b>{paymentConfigForm.ten_ngan_hang || 'Chưa cấu hình'}</b></div>
                          <div>Số TK: <b className="font-mono">{paymentConfigForm.so_tai_khoan || '—'}</b> • <b>{paymentConfigForm.ten_chu_tai_khoan || '—'}</b></div>
                        </div>
                      </div>
                      <div className="text-xs">
                        <label className="block font-bold mb-1">Ghi chú cho Admin (tùy chọn)</label>
                        <input
                          type="text"
                          value={payoutNote}
                          onChange={(e) => setPayoutNote(e.target.value)}
                          placeholder="VD: Rút doanh thu đặt sân tuần này..."
                          className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'}`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleCreatePayoutRequest}
                        disabled={isCreatingPayoutReq || Number(payoutOverview.summary.so_du_kha_dung || 0) <= 0}
                        className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>{isCreatingPayoutReq ? 'Đang gửi...' : 'Gửi Yêu Cầu Rút Tiền Về Ngân Hàng'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* BẢNG YÊU CẦU RÚT TIỀN / CHI TRẢ (CHUNG CHO CẢ CHỦ SÂN & ADMIN) */}
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                  <div className="p-4 border-b border-slate-800/40 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black">
                        {portalMode === 'ADMIN' ? 'Danh Sách Yêu Cầu Rút Tiền & Chi Trả Chủ Sân' : 'Lịch Sử Yêu Cầu Rút Tiền Về Ngân Hàng'}
                      </h3>
                      <p className="text-xs text-slate-400">Theo dõi toàn bộ lệnh đối soát và chuyển khoản chi trả từ Sàn về tài khoản Chủ sân</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold ${
                        isDarkMode ? 'bg-[#070d1e] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                      }`}>
                        <Filter className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <select
                          aria-label="Lọc theo trạng thái rút tiền"
                          value={payoutStatusFilter}
                          onChange={(e) => setPayoutStatusFilter(e.target.value as any)}
                          className="bg-transparent outline-none cursor-pointer font-bold text-xs"
                        >
                          <option value="ALL" className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                            Tất cả trạng thái ({payoutOverview.requests.length})
                          </option>
                          <option value="CHO_DUYET" className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                            ⏳ Chờ Chi Trả
                          </option>
                          <option value="DA_CHUYEN_KHOAN" className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                            ✅ Đã Chuyển Khoản
                          </option>
                          <option value="TU_CHOI" className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                            ❌ Từ Chối
                          </option>
                        </select>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadPaymentAndPayoutData()}
                        className="px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Làm mới
                      </button>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-slate-900/70 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                          <th className="p-3">Mã / Ngày</th>
                          <th className="p-3">Chủ Sân & Cơ Sở</th>
                          <th className="p-3">Tài Khoản Nhận Tiền</th>
                          <th className="p-3 text-right">Thực Nhận</th>
                          <th className="p-3 text-center">Trạng Thái</th>
                          {portalMode === 'ADMIN' && <th className="p-3 text-right">Thao Tác</th>}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/30">
                        {filteredPayoutRequests.map((yc) => (
                          <tr key={yc.id} className="hover:bg-emerald-500/5">
                            <td className="p-3">
                              <div className="font-black">#YCRT-{yc.id}</div>
                              <div className="text-[11px] text-slate-400">{yc.ngay_tao ? new Date(yc.ngay_tao).toLocaleDateString('vi-VN') : ''}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold">{yc.ten_chu_san || `Chủ sân #${yc.ma_chu_san}`}</div>
                              <div className="text-[11px] text-slate-400">{yc.ten_co_so || 'Tất cả cơ sở'}</div>
                            </td>
                            <td className="p-3">
                              <div className="font-bold">{yc.ten_ngan_hang}</div>
                              <div className="font-mono text-emerald-400">{yc.so_tai_khoan} • {yc.ten_chu_tai_khoan}</div>
                            </td>
                            <td className="p-3 text-right">
                              <div className="font-black text-emerald-400">{Number(yc.so_tien_rut || 0).toLocaleString('vi-VN')} đ</div>
                              {Number(yc.phi_san || 0) > 0 && (
                                <div className="text-[10px] text-slate-400">Phí sàn: {Number(yc.phi_san).toLocaleString('vi-VN')} đ</div>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                                yc.trang_thai === 'DA_CHUYEN_KHOAN'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : yc.trang_thai === 'TU_CHOI'
                                    ? 'bg-rose-500/20 text-rose-400'
                                    : 'bg-amber-500/20 text-amber-400'
                              }`}>
                                {yc.trang_thai === 'DA_CHUYEN_KHOAN' ? '✅ Đã Chuyển Khoản' : yc.trang_thai === 'TU_CHOI' ? '❌ Từ Chối' : '⏳ Chờ Chi Trả'}
                              </span>
                              {yc.ma_giao_dich_chi && (
                                <div className="text-[10px] font-mono text-slate-400 mt-1">GD: {yc.ma_giao_dich_chi}</div>
                              )}
                            </td>
                            {portalMode === 'ADMIN' && (
                              <td className="p-3 text-right">
                                <AdminActionMenu isDarkMode={isDarkMode} label={`Thao tác yêu cầu #${yc.id}`}>
                                  {yc.trang_thai === 'CHO_DUYET' && (
                                    <button
                                      type="button"
                                      onClick={() => setPayoutProcessModal({ isOpen: true, item: yc, ma_giao_dich_chi: '', ghi_chu_admin: '' })}
                                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <QrCode className="w-3.5 h-3.5" /> Quét QR & Chi Trả
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setEditPayoutModal({
                                      isOpen: true,
                                      id: yc.id,
                                      ten_ngan_hang: yc.ten_ngan_hang || '',
                                      so_tai_khoan: yc.so_tai_khoan || '',
                                      ten_chu_tai_khoan: yc.ten_chu_tai_khoan || '',
                                      trang_thai: (yc.trang_thai as any) || 'CHO_DUYET',
                                      ma_giao_dich_chi: yc.ma_giao_dich_chi || '',
                                      ghi_chu_admin: yc.ghi_chu_admin || '',
                                      isSubmitting: false
                                    })}
                                    className="bg-slate-600 hover:bg-slate-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" /> Sửa
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeletePayoutModal({ isOpen: true, item: yc, isSubmitting: false })}
                                    className="bg-rose-600 hover:bg-rose-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" /> Xóa
                                  </button>
                                </AdminActionMenu>
                              </td>
                            )}
                          </tr>
                        ))}
                        {filteredPayoutRequests.length === 0 && (
                          <tr><td colSpan={portalMode === 'ADMIN' ? 6 : 5} className="p-8 text-center text-slate-400">Chưa có yêu cầu rút tiền nào.</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* BẢNG CẤU HÌNH THANH TOÁN TỪNG CƠ SỞ (CHỈ ADMIN XEM & ĐIỀU CHỈNH PHÍ SÀN) */}
                {portalMode === 'ADMIN' && (
                  <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40' : 'bg-white border-slate-200'}`}>
                    <div className="p-4 border-b border-slate-800/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-black">Cấu Hình Kênh Nhận Tiền & Ngân Hàng Các Cơ Sở Đối Tác</h3>
                        <p className="text-xs text-slate-400">Theo dõi tài khoản ngân hàng nhận tiền và điều chỉnh % phí sàn cho từng cơ sở</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                        <select
                          value={payConfigProvinceFilter}
                          onChange={(e) => {
                            setPayConfigProvinceFilter(e.target.value);
                            setPayConfigPage(1);
                          }}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold outline-none transition-all cursor-pointer ${
                            isDarkMode
                              ? 'bg-slate-900 border-emerald-900/50 text-white focus:border-emerald-500'
                              : 'bg-slate-50 border-slate-300 text-slate-800 focus:border-emerald-600'
                          }`}
                        >
                          <option value="ALL">Tất cả tỉnh/thành ({adminCoSoPayConfigs.length})</option>
                          {payConfigProvinces.map((prov) => (
                            <option key={prov} value={prov}>{prov}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="sticky top-0 z-10">
                          <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'}`}>
                            <th className="p-3">Cơ Sở Thể Thao</th>
                            <th className="p-3">Chủ Sân</th>
                            <th className="p-3">Chế Độ Thu Tiền</th>
                            <th className="p-3">Tài Khoản Ngân Hàng</th>
                            <th className="p-3 text-right">Phí Sàn (%)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/30">
                          {paginatedAdminCoSoPayConfigs.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="p-6 text-center text-slate-400 italic">
                                Không có cơ sở nào thuộc tỉnh/thành đã chọn.
                              </td>
                            </tr>
                          ) : (
                            paginatedAdminCoSoPayConfigs.map((cfg) => (
                            <tr key={cfg.ma_co_so} className="hover:bg-emerald-500/5">
                              <td className="p-3">
                                <div className="font-bold">{cfg.ten_co_so}</div>
                                <div className="text-[11px] text-slate-400">{cfg.tinh_thanh}</div>
                              </td>
                              <td className="p-3">{cfg.ten_chu_san || '—'}</td>
                              <td className="p-3">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-black ${
                                  cfg.che_do_thanh_toan === 'PAYOS_RIENG'
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-emerald-500/20 text-emerald-400'
                                }`}>
                                  {cfg.che_do_thanh_toan === 'PAYOS_RIENG'
                                    ? '⚠️ PayOS riêng cũ (đã ngừng)'
                                    : '🛡️ Thu Hộ Sàn'}
                                </span>
                              </td>
                              <td className="p-3">
                                {cfg.so_tai_khoan ? (
                                  <div>
                                    <div className="font-bold">{cfg.ten_ngan_hang}</div>
                                    <div className="font-mono text-emerald-400">{cfg.so_tai_khoan} • {cfg.ten_chu_tai_khoan}</div>
                                  </div>
                                ) : (
                                  <span className="italic text-slate-400">Chưa khai báo STK</span>
                                )}
                              </td>
                              <td className="p-3 text-right">
                                <select
                                  value={Number(cfg.ty_le_phi_san || 0)}
                                  onChange={(e) => handleAdminUpdateFeePercent(cfg, Number(e.target.value))}
                                  className={`px-2 py-1 rounded-lg border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                                >
                                  {[0, 2, 3, 5, 8, 10].map((fee) => (
                                    <option key={fee} value={fee}>{fee}%</option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <TablePagination
                      currentPage={payConfigPage}
                      totalItems={filteredAdminCoSoPayConfigs.length}
                      pageSize={payConfigPageSize}
                      onPageChange={setPayConfigPage}
                      isDarkMode={isDarkMode}
                    />
                  </div>
                )}
                {/* MODAL SỬA YÊU CẦU RÚT TIỀN */}
                {editPayoutModal.isOpen && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <form
                      onSubmit={handleSaveEditPayout}
                      className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-3.5 text-xs ${isDarkMode ? 'bg-[#0b132b] border-emerald-800/50 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                        <h3 className="text-sm font-black">✏️ Sửa Yêu Cầu Rút Tiền #YCRT-{editPayoutModal.id}</h3>
                        <button
                          type="button"
                          disabled={editPayoutModal.isSubmitting}
                          onClick={() => setEditPayoutModal((p) => ({ ...p, isOpen: false }))}
                          className="p-1 rounded-lg hover:bg-slate-700/40 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Ngân hàng *</label>
                        <input
                          type="text"
                          required
                          value={editPayoutModal.ten_ngan_hang}
                          onChange={(e) => setEditPayoutModal((p) => ({ ...p, ten_ngan_hang: e.target.value }))}
                          className={`w-full px-3 py-2 rounded-xl border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-bold mb-1">Số tài khoản *</label>
                          <input
                            type="text"
                            required
                            value={editPayoutModal.so_tai_khoan}
                            onChange={(e) => setEditPayoutModal((p) => ({ ...p, so_tai_khoan: e.target.value }))}
                            className={`w-full px-3 py-2 rounded-xl border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Chủ tài khoản *</label>
                          <input
                            type="text"
                            required
                            value={editPayoutModal.ten_chu_tai_khoan}
                            onChange={(e) => setEditPayoutModal((p) => ({ ...p, ten_chu_tai_khoan: e.target.value.toUpperCase() }))}
                            className={`w-full px-3 py-2 rounded-xl border uppercase ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-bold mb-1">Trạng thái *</label>
                          <select
                            value={editPayoutModal.trang_thai}
                            onChange={(e) => setEditPayoutModal((p) => ({ ...p, trang_thai: e.target.value as any }))}
                            className={`w-full px-3 py-2 rounded-xl border font-bold ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                          >
                            <option value="CHO_DUYET">Chờ Chi Trả</option>
                            <option value="DA_CHUYEN_KHOAN">Đã Chuyển Khoản</option>
                            <option value="TU_CHOI">Từ Chối</option>
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold mb-1">Mã giao dịch chi</label>
                          <input
                            type="text"
                            value={editPayoutModal.ma_giao_dich_chi}
                            onChange={(e) => setEditPayoutModal((p) => ({ ...p, ma_giao_dich_chi: e.target.value }))}
                            placeholder="VD: FT26..."
                            className={`w-full px-3 py-2 rounded-xl border font-mono ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-bold mb-1">Ghi chú Admin</label>
                        <input
                          type="text"
                          value={editPayoutModal.ghi_chu_admin}
                          onChange={(e) => setEditPayoutModal((p) => ({ ...p, ghi_chu_admin: e.target.value }))}
                          className={`w-full px-3 py-2 rounded-xl border ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          disabled={editPayoutModal.isSubmitting}
                          onClick={() => setEditPayoutModal((p) => ({ ...p, isOpen: false }))}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={editPayoutModal.isSubmitting}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black cursor-pointer disabled:opacity-50"
                        >
                          {editPayoutModal.isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* MODAL XÁC NHẬN XÓA YÊU CẦU RÚT TIỀN */}
                {deletePayoutModal.isOpen && deletePayoutModal.item && (
                  <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 text-xs ${isDarkMode ? 'bg-[#0b132b] border-rose-500/30 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 flex items-center justify-center shrink-0">
                            <Trash2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-rose-500">Xác nhận xóa yêu cầu rút tiền</h3>
                            <p className="text-[11px] text-slate-400">Mã #YCRT-{deletePayoutModal.item.id}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={deletePayoutModal.isSubmitting}
                          onClick={() => setDeletePayoutModal({ isOpen: false, item: null, isSubmitting: false })}
                          className="p-1.5 rounded-lg hover:bg-slate-700/40 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className={`leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        Bạn có chắc chắn muốn xóa yêu cầu rút tiền <strong>#YCRT-{deletePayoutModal.item.id}</strong> ({Number(deletePayoutModal.item.so_tien_rut || 0).toLocaleString('vi-VN')} đ) của{' '}
                        <strong>{deletePayoutModal.item.ten_chu_san || `Chủ sân #${deletePayoutModal.item.ma_chu_san}`}</strong> không?
                      </p>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={deletePayoutModal.isSubmitting}
                          onClick={() => setDeletePayoutModal({ isOpen: false, item: null, isSubmitting: false })}
                          className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          disabled={deletePayoutModal.isSubmitting}
                          onClick={handleConfirmDeletePayout}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black cursor-pointer disabled:opacity-50"
                        >
                          {deletePayoutModal.isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

    </>
  );
}
