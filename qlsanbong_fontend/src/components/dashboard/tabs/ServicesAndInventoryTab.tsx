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

export default function ServicesAndInventoryTab({ ctx }: { ctx: DashboardCtx }) {
  const [isFixedSearchOpen, setIsFixedSearchOpen] = useState(false);
  const {
    isDarkMode,
    portalMode,
    activeTab,
    courtList,
    categoryList,
    bookingList,
    fixedScheduleList,
    fixedScheduleSearch,
    setFixedScheduleSearch,
    fixedScheduleStatusFilter,
    setFixedScheduleStatusFilter,
    fixedScheduleCourtFilter,
    setFixedScheduleCourtFilter,
    serviceList,
    inventoryList,
    paymentList,
    refundList,
    exchangeList,
    cancelExchangeSubTab,
    setCancelExchangeSubTab,
    exchangeSearch,
    setExchangeSearch,
    setExchangeModal,
    setAdminRefundQRModal,
    khungGioList,
    userList,
    filterCourtType,
    setFilterCourtType,
    filterCourtId,
    setFilterCourtId,
    filterPaymentMethod,
    setFilterPaymentMethod,
    filterBookingStatus,
    setFilterBookingStatus,
    filterCustomerType,
    setFilterCustomerType,
    selectedDate,
    setToastMessage,
    setCourtModal,
    courtCategoryFilter,
    setCourtCategoryFilter,
    courtStatusFilter,
    setCourtStatusFilter,
    isCourtCategoryDropdownOpen,
    setIsCourtCategoryDropdownOpen,
    isCourtStatusDropdownOpen,
    setIsCourtStatusDropdownOpen,
    setLoaiSanModal,
    setServiceModal,
    setImportStockModal,
    setBookingModal,
    setRefundModal,
    setKhungGioModal,
    setRefundCustomerSearch,
    setRefundSelectedCustomerPhone,
    setRefundIsChoosingCustomer,
    setRefundIsChoosingOrder,
    setTabPage,
    selectedOwnerCoSoId,
    ownerCoSoList,
    isTogglingFixedBooking,
    handleToggleFixedBooking,
    getPaginatedData,
    getSportIcon,
    filteredBookingList,
    handleDeleteCourt,
    handleDeleteLoaiSan,
    handleDeleteService,
    handleDeleteInventory,
    calculateBookingPitchPrice,
    handleDeleteDonDatThanhToan,
    handleConfirmRefundPaid,
    handleOpenRevertModal,
    handleDeleteRefund,
    handleDeleteExchangeOrder,
    handleDeleteKhungGio,
    handleResetKhungGio,
    handleOpenAddFixedScheduleModal,
    handleToggleStatusFixedSchedule,
    handleCancelFixedSchedule,
    handleViewScheduleSessions,
    handleOpenEditFixedSchedule,
    handleDeleteFixedSchedulePermanent,
    handleToggleCourtLock,
    activeOwnerCoSo,
    activeOwnerPkgExpired,
    activeOwnerMaxCourts,
    activeOwnerCanAddCourt,
    loadAllDataFromBackend
  } = ctx;

  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [policyForm, setPolicyForm] = useState({
    cho_phep_huy_san: true,
    cho_phep_doi_san: true,
    gio_huy_hoan_100: '5',
    ty_le_hoan_som: '100',
    gio_huy_hoan_mot_phan: '1',
    ty_le_hoan_muon: '50',
    phut_toi_thieu_doi_san: '30',
    so_lan_doi_toi_da: '1',
    chinh_sach_huy_doi: ''
  });

  const getCurrentFacilityPolicy = (cs: any) => ({
    cho_phep_huy_san: cs?.cho_phep_huy_san === undefined ? true : Boolean(Number(cs.cho_phep_huy_san)),
    cho_phep_doi_san: cs?.cho_phep_doi_san === undefined ? true : Boolean(Number(cs.cho_phep_doi_san)),
    gio_huy_hoan_100: String(cs?.gio_huy_hoan_100 ?? 5),
    ty_le_hoan_som: String(cs?.ty_le_hoan_som ?? 100),
    gio_huy_hoan_mot_phan: String(cs?.gio_huy_hoan_mot_phan ?? 1),
    ty_le_hoan_muon: String(cs?.ty_le_hoan_muon ?? 50),
    phut_toi_thieu_doi_san: String(cs?.phut_toi_thieu_doi_san ?? 30),
    so_lan_doi_toi_da: String(cs?.so_lan_doi_toi_da ?? 1),
    chinh_sach_huy_doi: String(cs?.chinh_sach_huy_doi || '')
  });

  const saveFacilityPolicy = async (payload: typeof policyForm, successMsg: string) => {
    if (!activeOwnerCoSo?.id || isSavingPolicy) return;
    setIsSavingPolicy(true);
    try {
      const normalizedPayload = {
        ...payload,
        gio_huy_hoan_100: payload.gio_huy_hoan_100 === '' ? 0 : Math.max(0, Number(payload.gio_huy_hoan_100)),
        ty_le_hoan_som: payload.ty_le_hoan_som === '' ? 0 : Math.min(100, Math.max(0, Number(payload.ty_le_hoan_som))),
        gio_huy_hoan_mot_phan: payload.gio_huy_hoan_mot_phan === '' ? 0 : Math.max(0, Number(payload.gio_huy_hoan_mot_phan)),
        ty_le_hoan_muon: payload.ty_le_hoan_muon === '' ? 0 : Math.min(100, Math.max(0, Number(payload.ty_le_hoan_muon))),
        phut_toi_thieu_doi_san: payload.phut_toi_thieu_doi_san === '' ? 0 : Math.max(0, Number(payload.phut_toi_thieu_doi_san)),
        so_lan_doi_toi_da: payload.so_lan_doi_toi_da === '' ? 1 : Math.max(1, Number(payload.so_lan_doi_toi_da)),
      };
      const res = await fetch(`${API_BASE}/co-so/${activeOwnerCoSo.id}/chinh-sach-huy-doi`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(normalizedPayload)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setToastMessage({ type: 'error', message: json?.message || 'Không thể cập nhật chính sách cơ sở!' });
        return;
      }
      setToastMessage({ type: 'success', message: successMsg });
      setIsPolicyModalOpen(false);
      await loadAllDataFromBackend(true, activeOwnerCoSo.id);
    } catch (err: any) {
      setToastMessage({ type: 'error', message: err?.message || 'Lỗi kết nối khi cập nhật chính sách!' });
    } finally {
      setIsSavingPolicy(false);
    }
  };

  return (
    <>
            {activeTab === 'DICH_VU' && (() => {
              const pagedData = getPaginatedData(serviceList, 'DICH_VU', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <PackagePlus className="w-5 h-5 text-emerald-600" /> Danh Mục Dịch Vụ & Sản Phẩm
                    </h3>
                  </div>
                  <button
                    onClick={() => setServiceModal({
                      isOpen: true,
                      mode: 'ADD',
                      data: {
                        don_vi_tinh: 'Chai',
                        ton_kho: 0,
                        hinh_anh: '',
                        tao_phieu_nhap: true,
                        so_luong_nhap: 50,
                        gia_nhap: 10000,
                        ngay_nhap: new Date().toISOString().split('T')[0]
                      }
                    })}
                    className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" /> Thêm Mặt Hàng
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        {portalMode !== 'CHU_SAN' && <th className="p-4 w-20 text-center">HÌNH ẢNH</th>}
                        <th className="p-4">TÊN DỊCH VỤ / SẢN PHẨM</th>
                        <th className="p-4">ĐƠN VỊ TÍNH</th>
                        <th className="p-4">ĐƠN GIÁ BÁN</th>
                        <th className="p-4">TỒN KHO</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                          {portalMode !== 'CHU_SAN' && (
                          <td className="p-4 text-center">
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 mx-auto shadow-sm flex items-center justify-center bg-slate-100 dark:bg-slate-800">
                              {s.hinh_anh ? (
                                <img
                                  src={s.hinh_anh}
                                  alt={s.ten_dich_vu}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.currentTarget as HTMLImageElement).onerror = null;
                                    (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=200&q=80';
                                  }}
                                />
                              ) : (
                                <Coffee className="w-5 h-5 text-slate-400 opacity-60" />
                              )}
                            </div>
                          </td>
                          )}
                          <td className="p-4 font-black text-sm text-slate-900 dark:text-white">{s.ten_dich_vu}</td>
                          <td className="p-4 font-bold">{s.don_vi_tinh}</td>
                          <td className="p-4 font-black text-emerald-700">{Number(s.don_gia).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4"><span className={`px-2.5 py-1 rounded-full font-black ${s.ton_kho > 20 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>{s.ton_kho} {s.don_vi_tinh}</span></td>
                          <td className="p-4 text-right">
                            <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
                            <button onClick={() => setServiceModal({ isOpen: true, mode: 'EDIT', data: s })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteService(s.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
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
                  onPageChange={(p) => setTabPage('DICH_VU', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB 8: BẢNG 7 - PHIEU_NHAP_KHO (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
            {activeTab === 'PHIEU_NHAP_KHO' && (() => {
              const pagedData = getPaginatedData(inventoryList, 'PHIEU_NHAP_KHO', 10);
              return (
              <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'bg-[#0b132b] border-emerald-900/40 text-white' : 'bg-white border-slate-300 shadow-md text-[#0f172a]'}`}>
                <div className={`p-5 flex items-center justify-between border-b ${isDarkMode ? 'border-emerald-900/40 bg-[#101c3d]' : 'border-slate-200 bg-slate-50'}`}>
                  <div>
                    <h3 className="text-base font-black flex items-center gap-2">
                      <Download className="w-5 h-5 text-emerald-600" /> Quản Lý Nhập Kho
                    </h3>
                  </div>
                  <button onClick={() => setImportStockModal({ isOpen: true, mode: 'ADD', data: { ma_dich_vu: serviceList[0]?.id || 1, so_luong_nhap: 50, gia_nhap: 12000, ngay_nhap: new Date().toISOString().split('T')[0] } })} className="px-4 py-2 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-1.5 cursor-pointer">
                    <Plus className="w-4 h-4 stroke-[3]" /> Tạo Phiếu Nhập Kho
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b font-black uppercase ${isDarkMode ? 'bg-[#070d1e] text-emerald-300' : 'bg-slate-100 text-[#0f172a]'}`}>
                        <th className="p-4">MẶT HÀNG NHẬP</th>
                        <th className="p-4">SỐ LƯỢNG NHẬP</th>
                        <th className="p-4">GIÁ VỐN NHẬP</th>
                        <th className="p-4">TỔNG TIỀN NHẬP</th>
                        <th className="p-4">NGÀY NHẬP</th>
                        <th className="p-4 text-right">THAO TÁC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-emerald-900/30">
                      {pagedData.items.map((p) => (
                        <tr key={p.id}>
                          <td className="p-4 font-black">📦 {p.ten_dich_vu}</td>
                          <td className="p-4 font-black text-emerald-700">{p.so_luong_nhap} {p.don_vi_tinh}</td>
                          <td className="p-4">{Number(p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-black text-emerald-800">{Number(p.tong_tien_nhap || p.so_luong_nhap * p.gia_nhap).toLocaleString('vi-VN')} đ</td>
                          <td className="p-4 font-mono font-bold text-slate-600 dark:text-slate-300">{formatVNDate(p.ngay_nhap)}</td>
                          <td className="p-4 text-right">
                            <AdminActionMenu isDarkMode={isDarkMode} enabled={portalMode === 'ADMIN'}>
                            <button onClick={() => setImportStockModal({ isOpen: true, mode: 'EDIT', data: p })} className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer font-bold inline-flex items-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Sửa</button>
                            <button onClick={() => handleDeleteInventory(p.id)} className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer font-bold inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Xóa</button>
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
                  onPageChange={(p) => setTabPage('PHIEU_NHAP_KHO', p)}
                  isDarkMode={isDarkMode}
                />
              </div>
              );
            })()}

            {/* =================================================================
                TAB: DON_DAT_THANH_TOAN - ĐƠN ĐẶT SÂN & THANH TOÁN (CÓ ĐỦ THÊM SỬA XÓA)
                ================================================================= */}
    </>
  );
}
