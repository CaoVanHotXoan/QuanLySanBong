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

export default function UsersAndRolesTab({ ctx }: { ctx: DashboardCtx }) {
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
                            <td className="p-4 text-right whitespace-nowrap">
                              <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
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
                              </AdminActionMenu>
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
                          <td className="p-4 text-right">
                            <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
                            <button onClick={() => setRoleModal({ isOpen: true, mode: 'EDIT', data: r })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteRole(r.MaVaiTro)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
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
    </>
  );
}
