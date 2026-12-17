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

export default function SystemAndContentTabs({ ctx }: { ctx: DashboardCtx }) {
  const {
    isDarkMode,
    portalMode,
    activeTab,
    ownerCoSoList,
    selectedOwnerCoSoId,
    currentAdminUser,
    userList,
    roleList,
    configList,
    isUpdatingConfig,
    bannerList,
    lienHeList,
    loaiTinList,
    faqList,
    newsList,
    aboutUsData,
    setAboutUsData,
    isSavingAboutUs,
    setBannerModal,
    setLoaiTinModal,
    setNewsModal,
    setLienHeDetailModal,
    setReplyLienHeModal,
    voucherList,
    voucherSearch,
    setVoucherSearch,
    voucherFilterStatus,
    setVoucherFilterStatus,
    setVoucherModal,
    setToastMessage,
    setUserModal,
    setRoleModal,
    userRoleFilter,
    setUserRoleFilter,
    setTabPage,
    getPaginatedData,
    loadAllDataFromBackend,
    openOwnerPackageModal,
    handleDeleteUser,
    handleToggleConfig,
    handleDeleteRole,
    handleDeleteBanner,
    handleToggleBannerStatus,
    handleDeleteVoucher,
    handleToggleVoucherStatus,
    handleDeleteLienHe,
    handleToggleLoaiTinStatus,
    handleDeleteLoaiTin,
    setFaqModal,
    handleToggleFaqStatus,
    handleToggleFaqFeatured,
    handleDeleteFaq,
    handleToggleTinTucStatus,
    handleDeleteTinTuc,
    handleSaveAboutUs,
    activeOwnerCoSo,
    activeOwnerPkgExpired,
    activeOwnerHasPos,
    activeOwnerHasVoucher
  } = ctx;

  const [faqFeaturedFilter, setFaqFeaturedFilter] = useState<'ALL' | 'FEATURED' | 'NORMAL'>('ALL');
  const [faqStatusFilter, setFaqStatusFilter] = useState<'ALL' | 'ACTIVE' | 'HIDDEN'>('ALL');
  const [isQuickUrlModalOpen, setIsQuickUrlModalOpen] = useState(false);
  const [quickNewsUrl, setQuickNewsUrl] = useState('');
  const [isExtractingNewsUrl, setIsExtractingNewsUrl] = useState(false);
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<string>('ALL');

  const handleExtractNewsFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loaiTinList.length === 0) {
      setToastMessage({ type: 'error', message: '⚠️ Vui lòng tạo ít nhất 1 Loại tin tức trước khi viết bài!' });
      return;
    }
    const trimmedUrl = quickNewsUrl.trim();
    if (!trimmedUrl) {
      setToastMessage({ type: 'error', message: 'Vui lòng dán đường link bài viết tin tức!' });
      return;
    }

    try {
      setIsExtractingNewsUrl(true);
      const res = await contentService.extractTinTucFromUrl(trimmedUrl);
      if (!res?.success || !res?.data) {
        setToastMessage({ type: 'error', message: res?.message || 'Không thể trích xuất thông tin từ đường link này!' });
        return;
      }

      const extracted = res.data;
      setIsQuickUrlModalOpen(false);
      setQuickNewsUrl('');
      setNewsModal({
        isOpen: true,
        mode: 'ADD',
        data: {
          ma_loai_tin: loaiTinList[0]?.id,
          tieu_de: extracted.tieu_de || '',
          tom_tat: extracted.tom_tat || '',
          noi_dung: extracted.noi_dung || '',
          hinh_anh: extracted.hinh_anh || '',
          trang_thai: 1
        }
      });
      setToastMessage({
        type: 'success',
        message: '✅ Đã lấy thông tin bài viết! Vui lòng kiểm tra lại rồi bấm Xác nhận để lưu.'
      });
    } catch (error: any) {
      setToastMessage({
        type: 'error',
        message: error?.response?.data?.message || error?.message || 'Lỗi khi phân tích đường link bài viết!'
      });
    } finally {
      setIsExtractingNewsUrl(false);
    }
  };

  return (
    <>
            {/* =================================================================
                TAB 11: BẢNG 10 - NGUOI_DUNG (CÓ ĐỦ THÊM SỬA XÓA, ẢNH, MẬT KHẨU, LỌC VAI TRÒ)
                ================================================================= */}
            {activeTab === 'NGUOI_DUNG' && (() => {
              if (portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerHasPos) {
                return (
                  <div className={`rounded-2xl border p-8 text-center shadow-xl max-w-2xl mx-auto my-6 ${isDarkMode ? 'bg-[#0b132b] border-amber-500/30 text-white' : 'bg-white border-amber-200 text-slate-900'}`}>
                    <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 border border-amber-500/30 flex items-center justify-center mx-auto mb-4">
                      <Lock className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black mb-2">
                      {activeOwnerPkgExpired
                        ? `Gói phần mềm của cơ sở "${activeOwnerCoSo.ten_co_so}" đã hết hạn`
                        : 'Quản Lý Nhân Viên & Màn Hình Quầy POS Cần Gói 2 - Tiêu Chuẩn Trở Lên'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-5">
                      Cơ sở <strong>{activeOwnerCoSo.ten_co_so}</strong> hiện đang sử dụng{' '}
                      <strong className="text-amber-500">{activeOwnerCoSo.ten_goi || 'Gói 1 - Cơ Bản'}</strong>.{' '}
                      {activeOwnerPkgExpired
                        ? 'Vui lòng gia hạn gói với Quản trị viên để tiếp tục sử dụng tính năng nhân viên & màn hình quầy.'
                        : 'Tính năng tạo tài khoản Nhân viên và Màn hình quầy thu ngân POS chỉ được mở từ Gói 2 - Tiêu Chuẩn hoặc Gói 3 - Toàn Diện.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal(2)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-300" /> Gia Hạn / Nâng Cấp Gói (Ví / QR PayOS)
                    </button>
                  </div>
                );
              }
              const resolveRoleKey = (u: NguoiDung): 'ADMIN' | 'CHU_SAN' | 'NHAN_VIEN' | 'KHACH_HANG' => {
                const roleNorm = (u.vai_tro || u.TenVaiTro || '').toUpperCase().replace(/\s+/g, '_');
                if (roleNorm === 'ADMIN' || u.MaVaiTro === 1) return 'ADMIN';
                if (roleNorm === 'CHU_SAN' || roleNorm === 'CHUSAN' || u.MaVaiTro === 4) return 'CHU_SAN';
                if (roleNorm === 'NHAN_VIEN' || roleNorm === 'NHANVIEN' || roleNorm === 'STAFF' || u.MaVaiTro === 2) return 'NHAN_VIEN';
                return 'KHACH_HANG';
              };

              // Portal Admin quản lý ADMIN, CHU_SAN, KHACH_HANG (không có Nhân Viên); Portal Chủ Sân chỉ quản lý NHAN_VIEN
              const scopedUsers = userList.filter((u) => {
                const r = resolveRoleKey(u);
                return portalMode === 'ADMIN'
                  ? (r === 'ADMIN' || r === 'CHU_SAN' || r === 'KHACH_HANG')
                  : (r === 'NHAN_VIEN');
              });

              const roleFilterTabs = portalMode === 'ADMIN'
                ? ([
                    { key: 'ALL', label: 'Tất cả' },
                    { key: 'ADMIN', label: '🛡️ Admin' },
                    { key: 'CHU_SAN', label: '🏟️ Chủ sân' },
                    { key: 'KHACH_HANG', label: '⚽ Khách hàng' },
                  ] as const)
                : ([
                    { key: 'ALL', label: '💼 Nhân viên sân' },
                  ] as const);

              const activeFilterKey = roleFilterTabs.some((t) => t.key === userRoleFilter) ? userRoleFilter : 'ALL';
              const filteredUsers = scopedUsers.filter((u) => activeFilterKey === 'ALL' || resolveRoleKey(u) === activeFilterKey);
              const pagedData = getPaginatedData(filteredUsers, 'NGUOI_DUNG', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <User className="w-5 h-5 text-emerald-600" />
                      {portalMode === 'CHU_SAN' ? 'Quản Lý Nhân Viên Sân' : 'Danh Sách Tài Khoản Người Dùng'}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Bộ lọc vai trò theo portal */}
                    {portalMode === 'ADMIN' && (
                      <div className="flex flex-wrap items-center bg-slate-200/70 dark:bg-[#070d1e] p-1 rounded-xl gap-1 text-xs">
                        {roleFilterTabs.map((tab) => (
                          <button
                            key={tab.key}
                            onClick={() => setUserRoleFilter(tab.key)}
                            className={`px-3 py-1.5 rounded-lg font-black transition-all cursor-pointer ${activeFilterKey === tab.key
                              ? 'bg-emerald-600 text-white shadow-md'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-emerald-900/40'
                              }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    )}
                    <button
                      onClick={() => {
                        const defaultRole = portalMode === 'ADMIN' ? 'KHACH_HANG' : 'NHAN_VIEN';
                        const ownerId = portalMode === 'CHU_SAN'
                          ? (ownerCoSoList.find((c: any) => c.id === selectedOwnerCoSoId)?.ma_chu_san || currentAdminUser?.id || null)
                          : null;
                        setUserModal({
                          isOpen: true,
                          mode: 'ADD',
                          data: {
                            vai_tro: defaultRole,
                            mat_khau: '123456',
                            ma_chu_san_quan_ly: ownerId ? Number(ownerId) : null
                          }
                        });
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> {portalMode === 'CHU_SAN' ? 'Thêm Nhân Viên' : 'Thêm Tài Khoản'}
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[11px] tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">ẢNH & HỌ TÊN</th>
                        <th className="p-4">TÊN ĐĂNG NHẬP / GMAIL</th>
                        <th className="p-4">SỐ ĐIỆN THOẠI</th>
                        <th className="p-4">MẬT KHẨU</th>
                        <th className="p-4">VAI TRÒ</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 transition-colors">
                            <td className="p-4 font-black text-sm whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                {u.anh_dai_dien ? (
                                  <img
                                    src={u.anh_dai_dien}
                                    alt={u.ho_ten}
                                    className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-md ring-2 ring-emerald-500/20"
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(u.ho_ten || 'User') + '&background=059669&color=fff';
                                    }}
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-full bg-emerald-600/15 border-2 border-emerald-500/60 text-emerald-600 dark:text-emerald-300 font-black flex items-center justify-center text-sm shadow-inner">
                                    {(u.ho_ten || 'U').charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <div>
                                  <div className="font-black text-slate-900 dark:text-white text-sm">{u.ho_ten}</div>
                                  <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                                    <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-[#070d1e] rounded border border-slate-200 dark:border-emerald-900/50">ID #{u.id}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-slate-600 dark:text-slate-300 font-semibold whitespace-nowrap">
                              <div className="space-y-1">
                                {u.ten_dang_nhap && (
                                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-300 border border-blue-500/30 text-[11px] font-black">
                                    @{u.ten_dang_nhap}
                                  </div>
                                )}
                                <div className="text-xs">
                                  {u.email ? u.email : <span className="italic text-amber-500/90 text-[11px]">Chưa có Gmail (điền sau)</span>}
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">{u.so_dien_thoai || '—'}</td>
                            <td className="p-4 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 font-mono text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-[#070d1e] border border-slate-200 dark:border-emerald-950 px-2.5 py-1 rounded-lg text-xs font-black shadow-inner">
                                <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                                ••••••••
                              </span>
                            </td>
                            <td className="p-4 whitespace-nowrap">
                              {(() => {
                                const roleNorm = (u.vai_tro || u.TenVaiTro || '').toUpperCase().replace(/\s+/g, '_');
                                const ownerMatch = u.ma_chu_san_quan_ly
                                  ? userList.find((cs) => cs.id === Number(u.ma_chu_san_quan_ly))
                                  : null;
                                if (roleNorm === 'ADMIN' || u.MaVaiTro === 1) {
                                  return (
                                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-400/40">
                                      <span>🛡️</span>
                                      <span>ADMIN</span>
                                    </span>
                                  );
                                }
                                if (roleNorm === 'CHU_SAN' || roleNorm === 'CHUSAN' || u.MaVaiTro === 4) {
                                  return (
                                    <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-400/40">
                                      <span>🏟️</span>
                                      <span>CHỦ SÂN</span>
                                    </span>
                                  );
                                }
                                if (roleNorm === 'NHAN_VIEN' || roleNorm === 'NHANVIEN' || roleNorm === 'STAFF' || u.MaVaiTro === 2) {
                                  return (
                                    <div className="inline-flex flex-col gap-1">
                                      <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-400/40">
                                        <span>💼</span>
                                        <span>NHÂN VIÊN</span>
                                      </span>
                                      {ownerMatch && (
                                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1">
                                          🏟️ Thuộc: {ownerMatch.ho_ten}
                                        </span>
                                      )}
                                    </div>
                                  );
                                }
                                return (
                                  <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-black text-xs shadow-sm tracking-wide border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-400/40">
                                    <span>⚽</span>
                                    <span>KHÁCH HÀNG</span>
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right whitespace-nowrap space-x-2">
                              <button
                                onClick={() => setUserModal({ isOpen: true, mode: 'EDIT', data: { ...u, mat_khau: '' } })}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-[#101c3d] dark:hover:bg-emerald-900/50 dark:text-emerald-200 border border-slate-200 dark:border-emerald-900/40 cursor-pointer shadow-sm transition-all"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              {Number(u.id) !== 1 && <button
                                onClick={() => handleDeleteUser(u.id, u.ho_ten)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50 cursor-pointer shadow-sm transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </button>}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                  {filteredUsers.length === 0 && (
                    <div className="p-8 text-center text-slate-400 font-bold">
                      Không có người dùng nào thuộc vai trò này.
                    </div>
                  )}
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('NGUOI_DUNG', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 12: BẢNG 11 - VAI_TRO (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'VAI_TRO' && (() => {
              const pagedData = getPaginatedData(roleList, 'VAI_TRO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" /> Phân Quyền & Vai Trò
                    </h3>
                  </div>
                  <button onClick={() => setRoleModal({ isOpen: true, mode: 'ADD', data: {} })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Vai Trò
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">TÊN VAI TRÒ</th>
                        <th className="p-4">MÔ TẢ QUYỀN HẠN</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((r) => (
                        <tr key={r.MaVaiTro}>
                          <td className="p-4 font-black text-sm text-purple-700 dark:text-purple-300">🛡️ {r.TenVaiTro}</td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">{r.MoTa}</td>
                          <td className="p-4 text-right space-x-2">
                            <button onClick={() => setRoleModal({ isOpen: true, mode: 'EDIT', data: r })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteRole(r.MaVaiTro)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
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
                  onPageChange={(p) => setTabPage('VAI_TRO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            

            {/* =================================================================
                TAB: CHUC_NANG - QUẢN LÝ BẬT / TẮT CHỨC NĂNG HỆ THỐNG
                ================================================================= */}
            {activeTab === 'CHUC_NANG' && (
              <div className="space-y-6 animate-fade-in w-full max-w-full min-w-0">
                <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                  <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                    <div>
                      <h3 className="text-base font-black flex items-center gap-2">
                        <SlidersHorizontal className="w-5 h-5 text-emerald-600" /> Quản Lý Chức Năng Hệ Thống (Feature Flags)
                      </h3>
                    </div>
                    <button
                      onClick={() => loadAllDataFromBackend(true)}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <RefreshCw className="w-4 h-4 stroke-[2.5]" /> Làm Mới Cấu Hình
                    </button>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Banner hướng dẫn an toàn */}
                    <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs leading-relaxed ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
                      <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-bold">Cơ chế bảo vệ & điều khiển thông minh:</strong>
                        <p className="mt-1">
                          Khi bạn <strong className="text-rose-700 dark:text-rose-400">TẮT</strong> chức năng gửi Gmail, toàn bộ kết nối tới Google SMTP sẽ bị ngắt 100% để bảo vệ an toàn khỏi spam và bot. Hệ thống tự động chuyển sang chế độ <strong className="text-emerald-700 dark:text-emerald-400">Giả lập OTP thử nghiệm</strong> (mã OTP được hiển thị trực tiếp cho người dùng), giúp bạn thoải mái chấm thi và thuyết trình đồ án mà không bao giờ bị lỗi hoặc bị Google khóa hòm thư!
                        </p>
                      </div>
                    </div>

                    {/* Danh sách các card cấu hình chức năng */}
                    <div className="grid grid-cols-1 gap-4">
                      {configList.map((cfg) => {
                        const isEnabled = cfg.gia_tri === '1' || cfg.gia_tri === 'true';
                        const isUpdating = isUpdatingConfig === cfg.ma_cau_hinh;

                        return (
                          <div
                            key={cfg.ma_cau_hinh}
                            className={`p-5 rounded-2xl border transition-all ${
                              isDarkMode
                                ? 'bg-[#101c3d]/80 border-emerald-900/50 hover:border-emerald-600/60'
                                : 'bg-slate-50/80 border-slate-200 hover:border-emerald-300'
                            } flex flex-col md:flex-row md:items-center justify-between gap-5`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                  isEnabled
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                                    : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400'
                                }`}>
                                  <Mail className="w-5 h-5" />
                                </div>
                                <div>
                                  <h4 className="text-sm font-black flex items-center gap-2">
                                    {cfg.ten_cau_hinh}
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      isEnabled
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 ring-1 ring-emerald-500/30'
                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 ring-1 ring-rose-500/30'
                                    }`}>
                                      {isEnabled ? '● ĐANG BẬT' : '○ ĐANG TẮT'}
                                    </span>
                                  </h4>
                                  <p className="text-xs text-slate-700 dark:text-slate-400 font-medium">
                                    {cfg.mo_ta || 'Cấu hình hệ thống'}
                                  </p>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                                <span className="font-mono bg-slate-200/60 dark:bg-black/30 px-2 py-0.5 rounded font-bold">
                                  Key: {cfg.ma_cau_hinh}
                                </span>
                                <span>• Bảng: <strong className="text-emerald-700 dark:text-emerald-400">Cau_Hinh_He_Thong</strong></span>
                                <span>• Cập nhật: {cfg.ngay_cap_nhat ? new Date(cfg.ngay_cap_nhat).toLocaleTimeString('vi-VN') + ' ' + new Date(cfg.ngay_cap_nhat).toLocaleDateString('vi-VN') : 'Mặc định'}</span>
                              </div>
                            </div>

                            {/* NÚT GẠT BẬT / TẮT (TOGGLE SWITCH) */}
                            <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleToggleConfig(cfg.ma_cau_hinh, cfg.gia_tri)}
                                className={`relative inline-flex h-9 w-20 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  isEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-700'
                                } ${isUpdating ? 'opacity-60 cursor-wait' : ''}`}
                              >
                                <span className="sr-only">Bật tắt cấu hình</span>
                                <span
                                  className={`pointer-events-none inline-flex items-center justify-center h-8 w-8 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                                    isEnabled ? 'translate-x-11' : 'translate-x-0'
                                  }`}
                                >
                                  {isUpdating ? (
                                    <RefreshCw className="w-4 h-4 text-slate-500 animate-spin" />
                                  ) : isEnabled ? (
                                    <Check className="w-4 h-4 text-emerald-600 stroke-[3]" />
                                  ) : (
                                    <X className="w-4 h-4 text-rose-500 stroke-[3]" />
                                  )}
                                </span>
                              </button>

                              <span className={`text-xs font-black min-w-[65px] ${
                                isEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                              }`}>
                                {isEnabled ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Bảng chi tiết trạng thái nghiệp vụ khi Bật / Tắt */}
                    <div className={`p-4 rounded-xl border text-xs space-y-2 ${isDarkMode ? 'bg-[#070d1e] border-emerald-900/40 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                      <div className="font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" /> Bảng đối chiếu trạng thái hoạt động:
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                        <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5">
                          <strong className="text-emerald-700 dark:text-emerald-400 font-bold block mb-1">🟢 KHI BẬT GMAIL SMTP (Giá trị: 1):</strong>
                          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-400">
                            <li>Gửi mã OTP thật tới hộp thư Gmail của khách hàng.</li>
                            <li>Gửi thông báo liên hệ mới tới hòm thư của Admin.</li>
                            <li>Gửi phản hồi thư giải đáp thắc mắc tới email khách.</li>
                          </ul>
                        </div>
                        <div className="p-3 rounded-lg border border-rose-500/20 bg-rose-500/5">
                          <strong className="text-rose-700 dark:text-rose-400 font-bold block mb-1">🛡️ KHI TẮT GMAIL SMTP (Giá trị: 0):</strong>
                          <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-400">
                            <li>Ngắt kết nối SMTP Google, chống spam và bot 100%.</li>
                            <li>Mã OTP thử nghiệm hiển thị trực tiếp cho khách / dev test.</li>
                            <li>Các chức năng Đặt sân, VietQR PayOS, Real-time chạy bình thường.</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =================================================================
                TAB: ABOUT_US - QUẢN LÝ THÔNG TIN VỀ CHÚNG TÔI
                ================================================================= */}
            {activeTab === 'ABOUT_US' && (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-emerald-500" /> Quản Lý Thông Tin Về Chúng Tôi (About Us)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href="/about-us"
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-700 hover:bg-slate-600 text-slate-200 shadow-sm flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Xem Trang Thực Tế
                    </a>
                    <button
                      type="submit"
                      form="form-about-us-manage"
                      disabled={isSavingAboutUs}
                      className="px-5 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02] disabled:opacity-60"
                    >
                      {isSavingAboutUs ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>{isSavingAboutUs ? 'Đang lưu...' : 'Lưu Thay Đổi'}</span>
                    </button>
                  </div>
                </div>

                <form id="form-about-us-manage" onSubmit={handleSaveAboutUs} className="p-6 space-y-6 text-xs">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* CỘT TRÁI: THÔNG TIN CƠ BẢN & LIÊN HỆ */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b pb-2 border-slate-200 dark:border-emerald-900/40">
                        <MapPin className="w-4 h-4" /> Thông Tin Cơ Bản & Kênh Liên Hệ
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Tên Trung Tâm Thể Thao <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutUsData.ten_trung_tam || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, ten_trung_tam: e.target.value })}
                          placeholder="Ví dụ: Trung Tâm Thể Thao Sport247"
                          className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Hotline Đặt Sân <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={aboutUsData.hotline || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, hotline: e.target.value })}
                            placeholder="0816344504"
                            className={`w-full p-2.5 rounded-xl border font-bold font-mono ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Email Hỗ Trợ
                          </label>
                          <input
                            type="email"
                            value={aboutUsData.email || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, email: e.target.value })}
                            placeholder="sinhvienxoan@gmail.com"
                            className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Địa Chỉ Cụm Sân <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={aboutUsData.dia_chi || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, dia_chi: e.target.value })}
                          placeholder="Biên Hòa - Đồng Nai"
                          className={`w-full p-2.5 rounded-xl border font-bold ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Link Facebook Fanpage
                          </label>
                          <input
                            type="text"
                            value={aboutUsData.link_facebook || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, link_facebook: e.target.value })}
                            placeholder="https://facebook.com/sport247"
                            className={`w-full p-2.5 rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                        <div>
                          <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                            Link Zalo Tư Vấn
                          </label>
                          <input
                            type="text"
                            value={aboutUsData.link_zalo || ''}
                            onChange={(e) => setAboutUsData({ ...aboutUsData, link_zalo: e.target.value })}
                            placeholder="https://zalo.me/0816344504"
                            className={`w-full p-2.5 rounded-xl border font-medium ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300 flex items-center justify-between">
                          <span>Đường Dẫn / Mã Nhúng Google Maps (iframe hoặc URL)</span>
                          <span className="text-[10px] lowercase text-emerald-500 font-normal">Tự động nhận diện thẻ &lt;iframe&gt;</span>
                        </label>
                        <input
                          type="text"
                          value={aboutUsData.link_map || ''}
                          onChange={(e) => {
                            let val = e.target.value;
                            const match = val.match(/src=["']([^"']+)["']/i);
                            if (match && match[1]) {
                              val = match[1];
                            }
                            setAboutUsData({ ...aboutUsData, link_map: val });
                          }}
                          placeholder="Dán mã <iframe src=...> hoặc link embed Google Maps..."
                          className={`w-full p-2.5 rounded-xl border font-mono text-[11px] ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                        {aboutUsData.link_map && (
                          <div className="mt-2 rounded-xl overflow-hidden border border-slate-700 h-32 bg-slate-900">
                            <iframe
                              title="Xem trước bản đồ"
                              src={aboutUsData.link_map}
                              width="100%"
                              height="100%"
                              style={{ border: 0 }}
                              allowFullScreen={false}
                              loading="lazy"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* CỘT PHẢI: NỘI DUNG GIỚI THIỆU CHI TIẾT */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 border-b pb-2 border-slate-200 dark:border-emerald-900/40">
                        <FileText className="w-4 h-4" /> Nội Dung Giới Thiệu & Bài Viết
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Lời Giới Thiệu Ngắn (Summary)
                        </label>
                        <textarea
                          rows={3}
                          value={aboutUsData.gioi_thieu_ngan || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, gioi_thieu_ngan: e.target.value })}
                          placeholder="Mô tả tóm tắt ngắn gọn về trung tâm thể thao..."
                          className={`w-full p-2.5 rounded-xl border font-medium resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div>
                        <label className="block font-black uppercase mb-1 text-slate-600 dark:text-slate-300">
                          Bài Viết Giới Thiệu Chi Tiết (About Us Main Content)
                        </label>
                        <textarea
                          rows={7}
                          value={aboutUsData.bai_viet_about_us || ''}
                          onChange={(e) => setAboutUsData({ ...aboutUsData, bai_viet_about_us: e.target.value })}
                          placeholder="Nhập toàn bộ nội dung giới thiệu cơ sở vật chất, mặt sân cỏ, giàn đèn, dịch vụ tiện ích của Sport247..."
                          className={`w-full p-2.5 rounded-xl border font-medium resize-none ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                        />
                      </div>

                      <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#070d1e]/60 border-emerald-800/40' : 'bg-slate-50 border-slate-200'} space-y-2`}>
                        <div className="font-bold text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Đồng bộ thời gian thực
                        </div>
                        <p className="text-[11px] text-slate-700 dark:text-slate-400 font-medium leading-relaxed">
                          Khi bạn bấm <strong className="text-emerald-600 dark:text-emerald-400">&quot;Lưu Thay Đổi&quot;</strong>, toàn bộ thông tin này sẽ được cập nhật tức thì vào CSDL qua Stored Procedure và tự động hiển thị ra trang <strong>About Us</strong> và <strong>Chân trang (Footer)</strong> của website.
                        </p>
                      </div>
                    </div>

                  </div>

                  {/* NÚT LƯU CUỐI TRANG */}
                  <div className="flex justify-end pt-4 border-t border-slate-200 dark:border-emerald-900/40">
                    <button
                      type="submit"
                      disabled={isSavingAboutUs}
                      className="px-6 py-2.5 rounded-xl text-xs font-black bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-500/20 flex items-center gap-2 cursor-pointer transition-all hover:scale-[1.02] disabled:opacity-60"
                    >
                      {isSavingAboutUs ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>{isSavingAboutUs ? 'Đang lưu...' : 'Lưu Thông Tin About Us'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =================================================================
                TAB 13: BANNER QUẢNG CÁO (BANNER)
                ================================================================= */}
            {activeTab === 'BANNER' && (() => {
              const pagedData = getPaginatedData(bannerList, 'BANNER', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-emerald-600" /> Quản Lý Banner Quảng Cáo Trang Chủ
                    </h3>
                  </div>
                  <button
                    onClick={() => setBannerModal({ isOpen: true, mode: 'ADD', data: { loai_banner: 'IMAGE', thu_tu: bannerList.length + 1, trang_thai: 1 } })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Banner Mới
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-28">HÌNH ẢNH / VIDEO</th>
                        <th className="p-4">TIÊU ĐỀ & LIÊN KẾT</th>
                        <th className="p-4 text-center">LOẠI</th>
                        <th className="p-4 text-center">THỨ TỰ</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {bannerList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">Chưa có banner nào. Hãy bấm &quot;Thêm Banner Mới&quot; để tạo.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-4">
                              {b.hinh_anh ? (
                                <img src={b.hinh_anh} alt={b.tieu_de || 'Banner'} className="w-24 h-14 object-cover rounded-lg border border-slate-200 dark:border-emerald-800 shadow-sm" />
                              ) : b.video_url ? (
                                <video src={b.video_url} className="w-24 h-14 object-cover rounded-lg border border-purple-500/40 bg-black" muted />
                              ) : (
                                <div className="w-24 h-14 rounded-lg bg-slate-200 dark:bg-emerald-950 flex items-center justify-center text-slate-400 font-bold text-[10px]">No Media</div>
                              )}
                            </td>
                            <td className="p-4">
                              <div className="font-black text-sm text-slate-900 dark:text-white">{b.tieu_de || '(Không có tiêu đề)'}</div>
                              {(b.link_dieu_huong || b.lien_ket) && (
                                <a href={b.link_dieu_huong || b.lien_ket} target="_blank" rel="noreferrer" className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-0.5">
                                  🔗 {b.link_dieu_huong || b.lien_ket}
                                </a>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${b.loai_banner === 'VIDEO' ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300' : 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                }`}>
                                {b.loai_banner === 'VIDEO' ? '🎥 Video' : '🖼️ Hình Ảnh'}
                              </span>
                            </td>
                            <td className="p-4 text-center font-bold text-slate-700 dark:text-slate-200">
                              #{b.thu_tu ?? 1}
                            </td>
                            <td className="p-4 text-center">
                              {(() => {
                                const isBannerActive = (b.trang_thai as any) == 1 || (b.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleBannerStatus(b)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isBannerActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 hover:bg-rose-200 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                      }`}
                                    title="Bấm để bật/tắt hiển thị trên trang chủ"
                                  >
                                    {isBannerActive ? '● Đang hiển thị' : '○ Tạm ẩn'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button
                                onClick={() => setBannerModal({
                                  isOpen: true,
                                  mode: 'EDIT',
                                  data: {
                                    ...b,
                                    link_dieu_huong: b.link_dieu_huong || b.lien_ket || '',
                                    trang_thai: ((b.trang_thai as any) == 1 || (b.trang_thai as any) === true) ? 1 : 0
                                  }
                                })}
                                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                              >
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button onClick={() => handleDeleteBanner(b.id, b.tieu_de)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1">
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
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('BANNER', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 14: LIÊN HỆ & PHẢN HỒI (LIEN_HE)
                ================================================================= */}
            {activeTab === 'LIEN_HE' && (() => {
              const pagedData = getPaginatedData(lienHeList, 'LIEN_HE', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Mail className="w-5 h-5 text-emerald-600" /> Quản Lý Phản Hồi & Thắc Mắc Từ Khách Hàng
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      Chưa xử lý: {lienHeList.filter(l => (l.trang_thai_xu_ly || l.trang_thai) !== 'DA_XU_LY').length}
                    </span>
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                      Tổng: {lienHeList.length}
                    </span>
                  </div>
                </div>
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-[10px] md:text-xs lg:text-sm min-w-[700px] border-collapse">
                    <thead>
                      <tr className={`border-b font-black uppercase text-[10px] md:text-xs tracking-wider ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4 whitespace-nowrap">NGƯỜI GỬI</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">THÔNG TIN LIÊN HỆ</th>
                        <th className="p-3 md:p-4 whitespace-nowrap">TIÊU ĐỀ & NỘI DUNG</th>
                        <th className="p-3 md:p-4 text-center whitespace-nowrap">NGÀY GỬI</th>
                        <th className="p-3 md:p-4 text-center whitespace-nowrap">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 text-right whitespace-nowrap">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30 text-[10px] md:text-xs lg:text-sm">
                      {lienHeList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">Chưa có phản hồi liên hệ nào từ khách hàng.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((lh) => (
                          <tr key={lh.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-3 md:p-4 whitespace-nowrap">
                              <div className="font-black text-xs md:text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                                <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="truncate max-w-[120px] md:max-w-[160px]">{lh.ho_ten}</span>
                              </div>
                            </td>
                            <td className="p-3 md:p-4 whitespace-nowrap space-y-0.5">
                              {lh.email && (
                                <div className="text-slate-600 dark:text-slate-300 font-mono text-[10px] md:text-xs max-w-[140px] md:max-w-[180px] lg:max-w-[220px] truncate" title={lh.email}>
                                  ✉️ {lh.email}
                                </div>
                              )}
                              {lh.so_dien_thoai && (
                                <div className="font-mono text-emerald-700 dark:text-emerald-400 font-bold text-[10px] md:text-xs">
                                  📞 {lh.so_dien_thoai}
                                </div>
                              )}
                            </td>
                            <td className="p-3 md:p-4 whitespace-nowrap max-w-[160px] md:max-w-[240px] lg:max-w-xs">
                              <div className="font-black text-slate-900 dark:text-white truncate" title={lh.tieu_de || ''}>
                                {lh.tieu_de || '(Không có tiêu đề)'}
                              </div>
                              <div className="text-slate-700 dark:text-slate-400 font-medium truncate text-[10px] md:text-[11px] mt-0.5" title={lh.noi_dung}>
                                {lh.noi_dung}
                              </div>
                            </td>
                            <td className={`p-3 md:p-4 text-center font-mono whitespace-nowrap text-[10px] md:text-xs font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                              {lh.ngay_gui ? formatVNDate(lh.ngay_gui) : '---'}
                            </td>
                            <td className="p-3 md:p-4 text-center whitespace-nowrap">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-black select-none ${(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY')
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse'
                                  }`}
                              >
                                {(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY') ? '✓ Đã xử lý' : '⏳ Chưa xử lý'}
                              </span>
                            </td>
                            <td className="p-3 md:p-4 text-right space-x-1.5 whitespace-nowrap">
                              {!(lh.trang_thai_xu_ly === 'DA_XU_LY' || lh.trang_thai === 'DA_XU_LY' || lh.noi_dung_tra_loi) && (
                                <button
                                  onClick={() => setReplyLienHeModal({
                                    isOpen: true,
                                    data: lh,
                                    tieu_de_tra_loi: `Phản hồi yêu cầu: ${lh.tieu_de || 'Đặt sân / Dịch vụ Sport247'}`,
                                    noi_dung_tra_loi: '',
                                    isSubmitting: false,
                                  })}
                                  className="p-1.5 md:p-2 rounded-lg bg-blue-100 hover:bg-blue-200 dark:bg-blue-950/70 dark:hover:bg-blue-900 text-blue-800 dark:text-blue-200 cursor-pointer font-bold inline-flex items-center gap-1 shadow-sm text-[10px] md:text-xs"
                                  title="Soạn thư trả lời khách hàng"
                                >
                                  <MessageSquareReply className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Trả lời
                                </button>
                              )}
                              <button onClick={() => setLienHeDetailModal({ isOpen: true, data: lh })} className="p-1.5 md:p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs">
                                <Eye className="w-3.5 h-3.5" /> Xem
                              </button>
                              <button onClick={() => handleDeleteLienHe(lh.id, lh.ho_ten)} className="p-1.5 md:p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs">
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
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('LIEN_HE', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: QUẢN LÝ VOUCHER & KHUYẾN MÃI (VOUCHER)
                ================================================================= */}
            {activeTab === 'VOUCHER' && (() => {
              if (portalMode === 'CHU_SAN' && activeOwnerCoSo && !activeOwnerHasVoucher) {
                return (
                  <div className={`rounded-2xl border p-8 text-center shadow-xl max-w-2xl mx-auto my-6 ${isDarkMode ? 'bg-[#0b132b] border-purple-500/30 text-white' : 'bg-white border-purple-200 text-slate-900'}`}>
                    <div className="w-16 h-16 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center mx-auto mb-4">
                      <Ticket className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black mb-2">
                      {activeOwnerPkgExpired
                        ? `Gói phần mềm của cơ sở "${activeOwnerCoSo.ten_co_so}" đã hết hạn`
                        : 'Kho Voucher & Khuyến Mãi Dành Riêng Cho Gói 3 - Toàn Diện'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed mb-5">
                      Cơ sở <strong>{activeOwnerCoSo.ten_co_so}</strong> hiện đang sử dụng{' '}
                      <strong className="text-amber-500">{activeOwnerCoSo.ten_goi || 'gói chưa hỗ trợ Voucher'}</strong>.{' '}
                      {activeOwnerPkgExpired
                        ? 'Vui lòng liên hệ Quản trị viên gia hạn gói để tiếp tục phát hành mã giảm giá.'
                        : 'Hãy nâng cấp cơ sở lên Gói 3 - Toàn Diện để tạo mã giảm giá theo %, tiền mặt và mở khóa không giới hạn sân.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => openOwnerPackageModal(3)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-amber-300" /> Nâng Cấp Gói 3 (Ví Thu Hộ / QR PayOS)
                    </button>
                  </div>
                );
              }
              const filteredVouchers = voucherList.filter((v) => {
                const matchSearch = !voucherSearch.trim() ||
                  v.ma_code.toLowerCase().includes(voucherSearch.toLowerCase()) ||
                  v.tieu_de.toLowerCase().includes(voucherSearch.toLowerCase()) ||
                  (v.mo_ta && v.mo_ta.toLowerCase().includes(voucherSearch.toLowerCase()));
                const isActive = (v.trang_thai as any) == 1 || (v.trang_thai as any) === true;
                const matchStatus = voucherFilterStatus === 'ALL' ||
                  (voucherFilterStatus === 'ACTIVE' && isActive) ||
                  (voucherFilterStatus === 'INACTIVE' && !isActive);
                return matchSearch && matchStatus;
              });
              const pagedData = getPaginatedData(filteredVouchers, 'VOUCHER', 10);

              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                {/* Header Toolbar */}
                <div className={`p-4 md:p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Ticket className="w-5 h-5 text-emerald-600" /> Quản Lý Mã Giảm Giá & Kho Voucher
                    </h3>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                      Tạo mã khuyến mãi bạn mới, ưu đãi giờ vàng, giảm giá theo % hoặc tiền mặt
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={voucherSearch}
                        onChange={(e) => {
                          setVoucherSearch(e.target.value);
                          setTabPage('VOUCHER', 1);
                        }}
                        placeholder="Tìm mã hoặc tên..."
                        className={`pl-8 pr-3 py-1.5 rounded-xl border text-xs font-bold ${
                          isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>
                    {/* Filter Status */}
                    <select
                      value={voucherFilterStatus}
                      onChange={(e) => {
                        setVoucherFilterStatus(e.target.value);
                        setTabPage('VOUCHER', 1);
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold ${
                        isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      <option value="ALL">Tất Cả Trạng Thái</option>
                      <option value="ACTIVE">Đang Kích Hoạt</option>
                      <option value="INACTIVE">Đã Tắt / Tạm Dừng</option>
                    </select>

                    <button
                      onClick={() => setVoucherModal({
                        isOpen: true,
                        mode: 'ADD',
                        data: {
                          ma_code: '',
                          tieu_de: '',
                          mo_ta: '',
                          loai_giam: 'PHAN_TRAM',
                          gia_tri_giam: 10,
                          giam_toi_da: 50000,
                          don_toi_thieu: 0,
                          chi_danh_cho_khach_moi: 0,
                          gio_bat_dau: '',
                          gio_ket_thuc: '',
                          thu_trong_tuan: '',
                          so_luong: '' as any,
                          trang_thai: 1,
                          ma_co_so: portalMode === 'CHU_SAN' ? (selectedOwnerCoSoId || null) : null
                        }
                      })}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Voucher
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-3 md:p-4">MÃ CODE & TIÊU ĐỀ</th>
                        <th className="p-3 md:p-4">MỨC GIẢM</th>
                        <th className="p-3 md:p-4">ĐIỀU KIỆN ÁP DỤNG</th>
                        <th className="p-3 md:p-4 text-center">SỐ LƯỢNG / ĐÃ DÙNG</th>
                        <th className="p-3 md:p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-3 md:p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {filteredVouchers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                            Chưa có voucher nào phù hợp. Hãy bấm &quot;Thêm Voucher&quot; để tạo mới.
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((v) => {
                          const isActive = (v.trang_thai as any) == 1 || (v.trang_thai as any) === true;
                          const isKhachMoi = (v.chi_danh_cho_khach_moi as any) == 1 || (v.chi_danh_cho_khach_moi as any) === true;
                          const isChiNhapMa = (v.chi_nhap_ma as any) == 1 || (v.chi_nhap_ma as any) === true;

                          return (
                            <tr key={v.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                              {/* Cột 1: Mã code & Tiêu đề */}
                              <td className="p-3 md:p-4">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-mono font-black text-xs px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 tracking-wider">
                                    {v.ma_code}
                                  </span>
                                  {isKhachMoi && (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-black bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                      Bạn Mới
                                    </span>
                                  )}
                                  {isChiNhapMa && (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-black bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-500/30" title="Ẩn khỏi danh sách gợi ý thanh toán, chỉ áp dụng khi khách nhập đúng mã">
                                      🔒 Nhập mã
                                    </span>
                                  )}
                                  {v.thu_trong_tuan && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded font-bold bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30">
                                      T{v.thu_trong_tuan.split(',').join('-T')}
                                    </span>
                                  )}
                                  {v.ten_co_so ? (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 truncate max-w-[180px]" title={v.ten_co_so}>
                                      {v.ten_co_so}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30">
                                      Toàn hệ thống
                                    </span>
                                  )}
                                </div>
                                <div className="font-black text-sm text-slate-900 dark:text-white">{v.tieu_de}</div>
                                {v.mo_ta && (
                                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5 max-w-sm truncate" title={v.mo_ta}>
                                    {v.mo_ta}
                                  </div>
                                )}
                              </td>

                              {/* Cột 2: Mức giảm */}
                              <td className="p-3 md:p-4">
                                <div className="font-black text-emerald-600 dark:text-emerald-400 text-sm font-mono">
                                  {v.loai_giam === 'PHAN_TRAM' ? `${v.gia_tri_giam}%` : `${Number(v.gia_tri_giam).toLocaleString('vi-VN')} đ`}
                                </div>
                                {v.loai_giam === 'PHAN_TRAM' && v.giam_toi_da ? (
                                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                                    Tối đa: <span className="font-mono text-emerald-700 dark:text-emerald-400 font-black">{Number(v.giam_toi_da).toLocaleString('vi-VN')} đ</span>
                                  </div>
                                ) : (
                                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                                    {v.loai_giam === 'PHAN_TRAM' ? 'Không giới hạn tối đa' : 'Giảm trực tiếp'}
                                  </div>
                                )}
                              </td>

                              {/* Cột 3: Điều kiện áp dụng */}
                              <td className="p-3 md:p-4 space-y-1">
                                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                  {Number(v.don_toi_thieu) > 0 ? (
                                    <span>Đơn từ: <strong className="font-mono text-emerald-700 dark:text-emerald-400 font-black">{Number(v.don_toi_thieu).toLocaleString('vi-VN')} đ</strong></span>
                                  ) : (
                                    <span className="text-slate-700 dark:text-slate-300 font-semibold">Không yêu cầu đơn tối thiểu</span>
                                  )}
                                </div>
                                {v.gio_bat_dau && v.gio_ket_thuc && (
                                  <div className="text-xs font-black text-amber-700 dark:text-amber-400 font-mono flex items-center gap-1 mt-0.5 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-500/30 w-fit">
                                    <span>⏰ Khung giờ: {v.gio_bat_dau} - {v.gio_ket_thuc}</span>
                                  </div>
                                )}
                              </td>

                              {/* Cột 4: Số lượng & Đã dùng */}
                              <td className="p-3 md:p-4 text-center">
                                <div className="font-mono font-bold text-xs flex items-center justify-center gap-1">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-black">{v.so_luong_da_dung || 0}</span>
                                  {v.so_luong && Number(v.so_luong) > 0 ? (
                                    <span className="text-slate-700 dark:text-slate-300 font-bold"> / {v.so_luong}</span>
                                  ) : (
                                    <span className="text-amber-600 dark:text-amber-400 font-sans font-black text-[10px] ml-1 bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/30">
                                      ∞ Vô hạn
                                    </span>
                                  )}
                                </div>
                                {v.so_luong && Number(v.so_luong) > 0 ? (
                                  <div className="w-20 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mx-auto mt-1 overflow-hidden">
                                    <div
                                      className="bg-emerald-500 h-full rounded-full"
                                      style={{ width: `${Math.min(100, Math.round(((v.so_luong_da_dung || 0) / Number(v.so_luong)) * 100))}%` }}
                                    />
                                  </div>
                                ) : (
                                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">Không giới hạn</div>
                                )}
                              </td>

                              {/* Cột 5: Trạng thái */}
                              <td className="p-3 md:p-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleToggleVoucherStatus(v)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all hover:scale-105 ${
                                    isActive
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                                  }`}
                                  title="Bấm để Đổi Trạng Thái Bật/Tắt"
                                >
                                  {isActive ? '✓ Đang Bật' : '✕ Đã Tắt'}
                                </button>
                              </td>

                              {/* Cột 6: Thao tác */}
                              <td className="p-3 md:p-4 text-right space-x-1.5 whitespace-nowrap">
                                <button
                                  onClick={() => setVoucherModal({
                                    isOpen: true,
                                    mode: 'EDIT',
                                    data: {
                                      ...v,
                                      chi_danh_cho_khach_moi: isKhachMoi ? 1 : 0,
                                      trang_thai: isActive ? 1 : 0
                                    }
                                  })}
                                  className="p-1.5 md:p-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs"
                                  title="Chỉnh sửa voucher"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteVoucher(v.id, v.ma_code)}
                                  className="p-1.5 md:p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1 text-[10px] md:text-xs"
                                  title="Xóa voucher"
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

                {/* Pagination */}
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('VOUCHER', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 15: LOẠI TIN TỨC (LOAI_TIN_TUC)
                ================================================================= */}
            {activeTab === 'LOAI_TIN_TUC' && (() => {
              const pagedData = getPaginatedData(loaiTinList, 'LOAI_TIN_TUC', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <FolderTree className="w-5 h-5 text-emerald-600" /> Quản Lý Loại / Danh Mục Tin Tức
                    </h3>
                  </div>
                  <button
                    onClick={() => setLoaiTinModal({ isOpen: true, mode: 'ADD', data: { ten_loai: '', trang_thai: 1 } })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Loại Tin
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-24">MÃ LOẠI</th>
                        <th className="p-4">TÊN LOẠI TIN TỨC</th>
                        <th className="p-4 text-center">SỐ BÀI VIẾT</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {loaiTinList.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-bold">Chưa có loại tin tức nào.</td>
                        </tr>
                      ) : (
                        pagedData.items.map((lt) => {
                          const articleCount = newsList.filter((n) => Number(n.ma_loai_tin) === Number(lt.id)).length;
                          return (
                          <tr key={lt.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className={`p-4 font-mono font-black ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>#{lt.id}</td>
                            <td className="p-4 font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                              📁 {lt.ten_loai}
                            </td>
                            <td className="p-4 text-center">
                              <span className={`px-2.5 py-1 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border ${
                                articleCount > 0
                                  ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900/40'
                                  : 'bg-slate-50 dark:bg-[#070d1e] text-slate-400 border-slate-200 dark:border-slate-800'
                              }`}>
                                📄 {articleCount} bài viết
                              </span>
                            </td>
                            <td className="p-4 text-center">`;
                              {(() => {
                                const isLoaiActive = (lt.trang_thai as any) == 1 || (lt.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleLoaiTinStatus(lt)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isLoaiActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                      }`}
                                    title="Bấm để kích hoạt hoặc tạm ẩn"
                                  >
                                    {isLoaiActive ? '● Hoạt động' : '○ Tạm ẩn'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right space-x-2">
                              <button onClick={() => setLoaiTinModal({
                                isOpen: true,
                                mode: 'EDIT',
                                data: {
                                  ...lt,
                                  trang_thai: ((lt.trang_thai as any) == 1 || (lt.trang_thai as any) === true) ? 1 : 0
                                }
                              })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1">
                                <Edit2 className="w-3.5 h-3.5" /> Sửa
                              </button>
                              <button onClick={() => handleDeleteLoaiTin(lt.id, lt.ten_loai)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1">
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
                  onPageChange={(p) => setTabPage('LOAI_TIN_TUC', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 15B: CÂU HỎI THƯỜNG GẶP (CAU_HOI)
                ================================================================= */}
            {activeTab === 'CAU_HOI' && (() => {
              const filteredFaqList = faqList.filter((faq) => {
                const isActive = (faq.trang_thai as any) == 1 || (faq.trang_thai as any) === true;
                const isFeatured = (faq.tieu_bieu as any) == 1 || (faq.tieu_bieu as any) === true;
                if (faqFeaturedFilter === 'FEATURED' && !isFeatured) return false;
                if (faqFeaturedFilter === 'NORMAL' && isFeatured) return false;
                if (faqStatusFilter === 'ACTIVE' && !isActive) return false;
                if (faqStatusFilter === 'HIDDEN' && isActive) return false;
                return true;
              });
              const pagedData = getPaginatedData(filteredFaqList, 'CAU_HOI', 10);
              const faqFeaturedOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Tiêu biểu: Tất cả' },
                { value: 'FEATURED', label: '★ Tiêu biểu' },
                { value: 'NORMAL', label: '☆ Chỉ khi tìm' }
              ];
              const faqStatusOptions: FacilityFilterDropdownOption[] = [
                { value: 'ALL', label: 'Trạng thái: Tất cả' },
                { value: 'ACTIVE', label: '● Hiển thị' },
                { value: 'HIDDEN', label: '○ Tạm ẩn' }
              ];
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <HelpCircle className="w-5 h-5 text-emerald-600" /> Quản Lý Câu Hỏi Thường Gặp (FAQ)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Đồng bộ trực tiếp với mục &ldquo;Câu hỏi thường gặp của người chơi&rdquo; trên trang Liên hệ.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <FacilityFilterDropdown
                      label="Tiêu biểu"
                      icon={<Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                      value={faqFeaturedFilter}
                      options={faqFeaturedOptions}
                      onChange={(val) => {
                        setFaqFeaturedFilter(val as 'ALL' | 'FEATURED' | 'NORMAL');
                        setTabPage('CAU_HOI', 1);
                      }}
                      isDarkMode={isDarkMode}
                    />
                    <FacilityFilterDropdown
                      label="Trạng thái"
                      icon={<Filter className="w-3.5 h-3.5 text-emerald-500" />}
                      value={faqStatusFilter}
                      options={faqStatusOptions}
                      onChange={(val) => {
                        setFaqStatusFilter(val as 'ALL' | 'ACTIVE' | 'HIDDEN');
                        setTabPage('CAU_HOI', 1);
                      }}
                      isDarkMode={isDarkMode}
                    />
                    <button
                      onClick={() => setFaqModal({ isOpen: true, mode: 'ADD', data: { nhan: 'Đặt sân', cau_hoi: '', cau_tra_loi: '', thu_tu: (faqList.length || 0) + 1, trang_thai: 1, tieu_bieu: 1 } })}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Thêm Câu Hỏi
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-20 text-center">THỨ TỰ</th>
                        <th className="p-4 w-32">NHÃN</th>
                        <th className="p-4">CÂU HỎI &amp; CÂU TRẢ LỜI</th>
                        <th className="p-4 w-32 text-center">TIÊU BIỂU</th>
                        <th className="p-4 w-32 text-center">TRẠNG THÁI</th>
                        <th className="p-4 w-44 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {filteredFaqList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                            {faqList.length === 0 ? 'Chưa có câu hỏi thường gặp nào.' : 'Không có câu hỏi nào khớp với bộ lọc đang chọn.'}
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((faq) => {
                          const isActive = (faq.trang_thai as any) == 1 || (faq.trang_thai as any) === true;
                          const isFeatured = (faq.tieu_bieu as any) == 1 || (faq.tieu_bieu as any) === true;
                          return (
                            <tr key={faq.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                              <td className={`p-4 text-center font-mono font-black ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                #{faq.thu_tu}
                              </td>
                              <td className="p-4">
                                <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  isDarkMode
                                    ? 'bg-slate-800 text-slate-200 border-slate-700'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}>
                                  {faq.nhan || 'Chung'}
                                </span>
                              </td>
                              <td className="p-4 max-w-xl">
                                <div className="font-black text-sm text-slate-900 dark:text-white leading-snug">
                                  {faq.cau_hoi}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                  {faq.cau_tra_loi}
                                </div>
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  onClick={() => handleToggleFaqFeatured(faq)}
                                  className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isFeatured
                                    ? 'bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                                  }`}
                                  title="Tiêu biểu: hiện mặc định. Thường: chỉ hiện khi khách tìm kiếm"
                                >
                                  {isFeatured ? '★ Tiêu biểu' : '☆ Chỉ khi tìm'}
                                </button>
                              </td>
                              <td className="p-4 text-center">
                                <button
                                  onClick={() => handleToggleFaqStatus(faq)}
                                  className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isActive
                                    ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                  }`}
                                  title="Bấm để hiển thị hoặc tạm ẩn"
                                >
                                  {isActive ? '● Hiển thị' : '○ Tạm ẩn'}
                                </button>
                              </td>
                              <td className="p-4 text-right space-x-2 whitespace-nowrap">
                                <button
                                  onClick={() => setFaqModal({
                                    isOpen: true,
                                    mode: 'EDIT',
                                    data: { ...faq, trang_thai: isActive ? 1 : 0 }
                                  })}
                                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-slate-800 dark:text-slate-200 cursor-pointer font-bold inline-flex items-center gap-1"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Sửa
                                </button>
                                <button
                                  onClick={() => handleDeleteFaq(faq.id, faq.cau_hoi)}
                                  className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 cursor-pointer font-bold inline-flex items-center gap-1"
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
                  onPageChange={(p) => setTabPage('CAU_HOI', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 16: TIN TỨC & BÀI VIẾT (TIN_TUC)
                ================================================================= */}
            {activeTab === 'TIN_TUC' && (() => {
              const filteredNewsList = newsCategoryFilter === 'ALL'
                ? newsList
                : newsList.filter((nw) => String(nw.ma_loai_tin) === newsCategoryFilter);
              const pagedData = getPaginatedData(filteredNewsList, 'TIN_TUC', 10);
              return (
              <div className={`rounded-2xl border overflow-visible shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex flex-wrap items-center justify-between gap-3 border-b rounded-t-2xl ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <FileText className="w-5 h-5 text-emerald-600" /> Quản Lý Tin Tức & Bài Viết
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold shadow-sm ${
                      isDarkMode ? 'bg-[#070d1e] border-emerald-800/50 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
                    }`}>
                      <Filter className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <select
                        aria-label="Lọc theo loại tin tức"
                        value={newsCategoryFilter}
                        onChange={(e) => {
                          setNewsCategoryFilter(e.target.value);
                          setTabPage('TIN_TUC', 1);
                        }}
                        className="bg-transparent outline-none cursor-pointer font-bold text-xs pr-1"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                          Tất cả loại tin ({newsList.length})
                        </option>
                        {loaiTinList.map((lt) => (
                          <option key={lt.id} value={String(lt.id)} className={isDarkMode ? 'bg-[#0b132b] text-white' : 'bg-white text-slate-900'}>
                            {lt.ten_loai}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (loaiTinList.length === 0) {
                          setToastMessage({ type: 'error', message: '⚠️ Vui lòng tạo ít nhất 1 Loại tin tức trước khi viết bài!' });
                          return;
                        }
                        setQuickNewsUrl('');
                        setIsQuickUrlModalOpen(true);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-black border shadow-sm flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02] ${
                        isDarkMode
                          ? 'bg-[#070d1e] border-sky-500/50 text-sky-300 hover:bg-sky-950/50'
                          : 'bg-sky-50 border-sky-300 text-sky-700 hover:bg-sky-100'
                      }`}
                    >
                      <Sparkles className="w-4 h-4" /> Thêm Nhanh Từ Link
                    </button>
                    <button
                      onClick={() => {
                        if (loaiTinList.length === 0) {
                          setToastMessage({ type: 'error', message: '⚠️ Vui lòng tạo ít nhất 1 Loại tin tức trước khi viết bài!' });
                          return;
                        }
                        setNewsModal({
                          isOpen: true,
                          mode: 'ADD',
                          data: {
                            ma_loai_tin: loaiTinList[0]?.id,
                            tieu_de: '',
                            tom_tat: '',
                            noi_dung: '',
                            hinh_anh: '',
                            trang_thai: 1
                          }
                        });
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" /> Viết Tin Tức Mới
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto lg:overflow-visible">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4 w-28">HÌNH ẢNH</th>
                        <th className="p-4">TIÊU ĐỀ & TÓM TẮT</th>
                        <th className="p-4">DANH MỤC</th>
                        <th className="p-4 text-center">LƯỢT XEM</th>
                        <th className="p-4 text-center">NGÀY ĐĂNG</th>
                        <th className="p-4 text-center">TRẠNG THÁI</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {filteredNewsList.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-slate-400 font-bold">
                            {newsList.length === 0
                              ? 'Chưa có bài viết tin tức nào. Hãy bấm "Viết Tin Tức Mới" để tạo bài viết đầu tiên.'
                              : 'Không có bài viết nào thuộc loại tin tức đã chọn.'}
                          </td>
                        </tr>
                      ) : (
                        pagedData.items.map((nw, idx) => (
                          <tr key={nw.id} className="hover:bg-slate-50/50 dark:hover:bg-emerald-950/20 transition-colors">
                            <td className="p-4">
                              {nw.hinh_anh ? (
                                <img src={nw.hinh_anh} alt={nw.tieu_de} className="w-24 h-16 object-cover rounded-xl border border-slate-200 dark:border-emerald-800 shadow-sm" />
                              ) : (
                                <div className="w-24 h-16 rounded-xl bg-slate-200 dark:bg-emerald-950 flex items-center justify-center text-slate-400 font-bold text-[10px]">No Image</div>
                              )}
                            </td>
                            <td className="p-4 max-w-sm">
                              <div className="font-black text-sm text-slate-900 dark:text-white line-clamp-1">{nw.tieu_de}</div>
                              <div className="text-slate-700 dark:text-slate-400 font-medium line-clamp-2 text-[11px] mt-0.5">{nw.tom_tat}</div>
                            </td>
                            <td className="p-4 font-bold text-emerald-700 dark:text-emerald-400">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900/40 text-[11px]">
                                {nw.ten_loai || 'Chung'}
                              </span>
                            </td>
                            <td className="p-4 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                              👁️ {nw.luot_xem ?? 0}
                            </td>
                            <td className={`p-4 text-center font-mono font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                              {nw.ngay_dang ? formatVNDate(nw.ngay_dang) : '---'}
                            </td>
                            <td className="p-4 text-center">
                              {(() => {
                                const isNewsActive = (nw.trang_thai as any) == 1 || (nw.trang_thai as any) === true;
                                return (
                                  <button
                                    onClick={() => handleToggleTinTucStatus(nw)}
                                    className={`px-3 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${isNewsActive
                                      ? 'bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                                      }`}
                                    title="Bấm để xuất bản hoặc chuyển về bản nháp"
                                  >
                                    {isNewsActive ? '● Đã xuất bản' : '○ Bản nháp'}
                                  </button>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right">
                              <div className="relative inline-block group text-left">
                                <button
                                  type="button"
                                  aria-label="Thao tác bài viết"
                                  className={`p-2 rounded-xl border transition-all cursor-pointer inline-flex items-center justify-center ${
                                    isDarkMode
                                      ? 'bg-[#070d1e] border-emerald-800/50 text-slate-200 group-hover:border-emerald-500 group-hover:text-emerald-300'
                                      : 'bg-slate-100 border-slate-200 text-slate-700 group-hover:bg-slate-200 group-hover:border-slate-300'
                                  }`}
                                >
                                  <Menu className="w-4 h-4" />
                                </button>
                                <div
                                  className={`absolute right-0 z-30 w-36 opacity-0 invisible pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto transition-all duration-150 ${
                                    idx === pagedData.items.length - 1 && pagedData.items.length >= 2 ? 'bottom-full pb-1.5' : 'top-full pt-1.5'
                                  }`}
                                >
                                  <div className={`rounded-2xl border p-1.5 shadow-xl space-y-1 ${
                                    isDarkMode ? 'bg-[#0b132b] border-emerald-800/60' : 'bg-white border-slate-200'
                                  }`}>
                                    <a
                                      href={`/tin-tuc?id=${nw.id}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors"
                                    >
                                      <Eye className="w-3.5 h-3.5" /> Xem
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => setNewsModal({
                                        isOpen: true,
                                        mode: 'EDIT',
                                        data: {
                                          ...nw,
                                          trang_thai: ((nw.trang_thai as any) == 1 || (nw.trang_thai as any) === true) ? 1 : 0
                                        }
                                      })}
                                      className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" /> Sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTinTuc(nw.id, nw.tieu_de)}
                                      className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" /> Xóa
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  currentPage={pagedData.currentPage}
                  totalItems={pagedData.totalItems}
                  pageSize={10}
                  onPageChange={(p) => setTabPage('TIN_TUC', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* Modal Dán Link Thêm Nhanh Tin Tức */}
            {isQuickUrlModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
                <div className={`w-full max-w-lg p-5 sm:p-6 rounded-3xl border shadow-2xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/60 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-emerald-900/40 mb-4">
                    <h3 className="font-black text-sm sm:text-base flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-sky-500" />
                      <span>Thêm Nhanh Tin Tức Từ Đường Link</span>
                    </h3>
                    <button
                      type="button"
                      disabled={isExtractingNewsUrl}
                      onClick={() => setIsQuickUrlModalOpen(false)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleExtractNewsFromUrl} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-black uppercase mb-1.5 text-slate-400">
                        Đường link bài viết (URL) *
                      </label>
                      <input
                        type="url"
                        required
                        autoFocus
                        disabled={isExtractingNewsUrl}
                        value={quickNewsUrl}
                        onChange={(e) => setQuickNewsUrl(e.target.value)}
                        placeholder="https://vnexpress.net/..."
                        className={`w-full px-3.5 py-2.5 rounded-xl border font-mono text-xs ${isDarkMode ? 'bg-[#070d1e] border-emerald-800/40 text-white' : 'bg-white border-slate-300 text-[#0f172a]'}`}
                      />
                      <p className="mt-2 text-[11px] text-slate-400 leading-relaxed">
                        Hệ thống sẽ tự động lấy tiêu đề, tóm tắt, ảnh đại diện và nội dung bài viết rồi mở form chi tiết để bạn xem trước, chỉnh sửa và xác nhận lưu vào CSDL.
                      </p>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        disabled={isExtractingNewsUrl}
                        onClick={() => setIsQuickUrlModalOpen(false)}
                        className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                      >
                        Hủy
                      </button>
                      <button
                        type="submit"
                        disabled={isExtractingNewsUrl || !quickNewsUrl.trim()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isExtractingNewsUrl ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                        {isExtractingNewsUrl ? 'Đang lấy thông tin...' : 'Lấy Thông Tin & Xem Trước'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
    </>
  );
}
