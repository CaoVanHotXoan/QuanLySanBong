import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { io, Socket } from 'socket.io-client';
import { VietQR } from 'vietqr';
import {
  List,
  LayoutGrid,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Calendar as CalendarIcon,
  Settings,
  Home,
  Receipt,
  Book,
  LandPlot,
  Shirt,
  LogIn,
  LogOut,
  X,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock as LockIcon,
  CalendarCheck,
  User as UserIcon,
  ArrowRight,
  Search,
  Filter,
  Users,
  Activity,
  Sparkles,
  TrendingUp,
  CircleDot,
  RefreshCw,
  AlertCircle,
  XCircle,
  Zap,
  Phone,
  SlidersHorizontal,
  DollarSign,
  Globe,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  User,
  Save,
  CreditCard,
  PlusCircle,
  FileText,
  Check,
  Bell,
  QrCode,
  Copy,
  Download,
  Banknote,
  Smartphone,
  ArrowRightLeft,
  AlertTriangle,
  Tag,
  Ticket,
  Percent,
  Crown,
} from 'lucide-react';
import Login, { AuthUser } from '../../pages/Login/login';
import { useBookingSync } from '../../hooks/useBookingSync';
import { useAppTheme } from '../../hooks/useAppTheme';

import {
  LoaiSan,
  SanBong,
  TrangThaiSlot,
  SlotLichSan,
  KhungGioItem,
  TIME_OPTIONS_24H,
  SelectedSlotItem,
  SelectedPitchOrder,
  SelectedServiceItem,
  ServiceItemOrder,
  DonDatSanPOS,
  POSNotification,
  DEFAULT_TIME_SLOTS,
  DichVuCSDL,
  API_BASE_URL,
  SOCKET_URL,
  isTimeOverlapping,
  formatDateToISO,
  parseBookingDateISO,
  formatDateDMY,
  isWaitingBookingExpired,
  isBookingExpired,
  playNotificationChime,
  PitchTimeInputsProps,
  PitchTimeInputs
} from '../../utils/posHelpers';
import type { PosCtx } from '../../hooks/usePosSystem';

export default function PosOperationTabs({ ctx, activePosCoSo, isDiscountLockedByPkg }: { ctx: PosCtx; activePosCoSo: any; isDiscountLockedByPkg: boolean }) {
  const {
    currentDate,
    setCurrentDate,
    activeTab,
    setActiveTab,
    sanBongList,
    dichVuList,
    rawBookings,
    serverPosAccess,
    historyBookings,
    isLoadingHistory,
    historyFilterStatus,
    setHistoryFilterStatus,
    historySearchKeyword,
    setHistorySearchKeyword,
    historyFilterDate,
    setHistoryFilterDate,
    selectedPitches,
    selectedServices,
    playingViewMode,
    setPlayingViewMode,
    customerName,
    appliedVoucher,
    voucherList,
    customVoucherInput,
    setCustomVoucherInput,
    isCheckingVoucher,
    historyFilterPaymentMethod,
    setHistoryFilterPaymentMethod,
    invoicesFilterPaymentMethod,
    setInvoicesFilterPaymentMethod,
    editingInvoiceId,
    setSelectedInvoiceDetail,
    setSelectedHistoryOrder,
    isDarkMode,
    formattedDateISO,
    formatVietnameseDate,
    fetchVouchers,
    fetchHistory,
    isBookingPaid,
    currentlyPlayingPitches,
    allTodayBookings,
    filteredHistoryList,
    pendingInvoices,
    fetchLichSan,
    handleAddServiceToCart,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    handleApplyVoucherFromList,
    handleApplyCustomCode,
    handleApplyQuickDiscount,
    handleRemoveVoucher,
    handleOpenVaoSanModal,
    handleOpenFinishMatchModal,
    handleSelectBookingToOrder
  } = ctx;

  return (
    <>
            {/* TAB 1: SÂN ĐANG ĐÁ (CURRENTLY PLAYING PITCHES) */}
            {activeTab === 'pitch' && (() => {
              return (
                <div className="space-y-5 animate-in fade-in duration-300">
                  {/* Header Tab */}
                  <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center font-black shrink-0 relative shadow-inner">
                          <Activity className="w-6 h-6 animate-pulse" />
                          {currentlyPlayingPitches.length > 0 && (
                            <span className="absolute -top-1 -right-1 w-3 h-3 bg-rose-500 rounded-full animate-ping" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                              Danh Sách Sân Đang Đá & Ca Đặt Trong Ngày
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                              {currentlyPlayingPitches.length} Sân đang đá trực tiếp
                            </span>
                          </div>
                          <p className={`text-xs mt-0.5 flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                            <span>Ngày: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}>{formatVietnameseDate(currentDate)}</strong></span>
                            <span>•</span>
                            <span>Thời gian hiện tại: <strong className={`font-mono ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-bold'}`}>{new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</strong></span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Nút chuyển đổi Dạng Danh Sách (List) vs Dạng Lưới (Grid) */}
                        <div className={`flex items-center p-1 rounded-xl border ${isDarkMode ? 'bg-slate-950/80 border-slate-700/80' : 'bg-slate-100 border-slate-200'}`}>
                          <button
                            type="button"
                            onClick={() => setPlayingViewMode('list')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${playingViewMode === 'list'
                              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                              : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900 font-semibold'
                              }`}
                            title="Hiển thị dạng bảng danh sách"
                          >
                            <List className="w-3.5 h-3.5" />
                            <span>Danh sách</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPlayingViewMode('grid')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${playingViewMode === 'grid'
                              ? 'bg-emerald-500 text-slate-950 font-black shadow-md shadow-emerald-500/20'
                              : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900 font-semibold'
                              }`}
                            title="Hiển thị dạng lưới thẻ"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Lưới thẻ</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => fetchLichSan(formattedDateISO, sanBongList)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Cập nhật</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            handleClearOrder();
                            setActiveTab('home');
                          }}
                          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
                        >
                          <CalendarCheck className="w-4 h-4" />
                          <span>Xem Lịch Đặt Sân (Home)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 1. KHỐI SÂN ĐANG ĐÁ TRỰC TIẾP */}
                  {currentlyPlayingPitches.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black text-rose-400 uppercase tracking-wider flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                          Trận đấu đang diễn ra trực tiếp ({currentlyPlayingPitches.length})
                        </h3>
                      </div>

                      {playingViewMode === 'list' ? (
                        /* DẠNG LIST CHO SÂN ĐANG ĐÁ */
                        <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'border-rose-500/30 bg-slate-900/90 shadow-rose-950/10' : 'border-rose-200 bg-white shadow-sm'}`}>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className={`border-b text-[11px] font-black uppercase tracking-wider ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                                  <th className="py-3 px-4">Sân Bóng</th>
                                  <th className="py-3 px-4">Khung Giờ</th>
                                  <th className="py-3 px-4">Tiến Độ Trận Đấu</th>
                                  <th className="py-3 px-4">Khách Hàng</th>
                                  <th className="py-3 px-4 text-center">Thanh Toán</th>
                                  <th className="py-3 px-4 text-center">Thao Tác</th>
                                </tr>
                              </thead>
                              <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                                {currentlyPlayingPitches.map((item, idx) => {
                                  const latestBooking = [...rawBookings, ...historyBookings].find((r: any) => {
                                    const rId = String(r.id || r.ma_don_dat || '');
                                    const targetId = String(item.ma_don_dat || item.booking?.id || item.booking?.ma_don_dat || '');
                                    return rId === targetId && rId !== '';
                                  }) || item.booking || item;
                                  const isPaid = isBookingPaid(latestBooking);
                                  const soTienDaTra = Number(latestBooking?.so_tien_da_tra || 0);
                                  const tongTien = Number(latestBooking?.tong_tien || item.tong_tien || item.booking?.tong_tien || 0);
                                  const unpaidAmount = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                                  return (
                                    <tr
                                      key={`${item.ma_don_dat}-${item.booking?.id || idx}`}
                                      onClick={() => handleSelectBookingToOrder(item.booking || item)}
                                      className={`cursor-pointer transition-colors group ${isDarkMode ? 'hover:bg-rose-500/10' : 'hover:bg-rose-50/50'}`}
                                      title="Nhấn vào để nạp thông tin sân và dịch vụ vào Order"
                                    >
                                      <td className="py-3 px-4">
                                        <div className={`font-bold text-sm transition-colors ${isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'}`}>{item.san.ten_san}</div>
                                        <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{item.san.ten_loai || 'Sân bóng'}</span>
                                      </td>
                                      <td className="py-3 px-4">
                                        <div className={`font-mono font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                          <Clock className="w-3.5 h-3.5 text-rose-500" />
                                          <span>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                                        </div>
                                      </td>
                                      <td className="py-3 px-4 min-w-[200px]">
                                        <div className="space-y-1">
                                          <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                            <div
                                              className="bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 h-full rounded-full transition-all duration-500"
                                              style={{ width: `${item.phan_tram_tien_do}%` }}
                                            />
                                          </div>
                                          <div className={`flex items-center justify-between text-[10px] font-mono font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                            <span>Đã đá: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{item.phut_da_da}p</strong></span>
                                            <span>Còn lại: <strong className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>{item.phut_con_lai}p</strong></span>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="py-3 px-4">
                                        <div className={`font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                                          <span>{item.ten_khach_hang}</span>
                                        </div>
                                        {item.so_dien_thoai && (
                                          <span className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>
                                            <Phone className="w-3 h-3" /> {item.so_dien_thoai}
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-3 px-4 text-center">
                                        {isPaid ? (
                                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                            Đã thanh toán
                                          </span>
                                        ) : (
                                          <div className="flex flex-col items-center gap-0.5">
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                              Chưa thanh toán
                                            </span>
                                            <span className="text-xs font-mono font-black text-amber-400">
                                              {unpaidAmount.toLocaleString('vi-VN')} đ
                                            </span>
                                            {soTienDaTra > 0 && (
                                              <span className="text-[9px] text-slate-400 font-mono">
                                                (Đã cọc: {soTienDaTra.toLocaleString('vi-VN')} đ)
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </td>
                                      <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-center">
                                          <button
                                            type="button"
                                            onClick={() => handleOpenFinishMatchModal(item)}
                                            className="py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md flex items-center gap-1 cursor-pointer"
                                            title="Kết thúc trận đấu và giải phóng sân"
                                          >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>Kết Thúc</span>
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
                      ) : (
                        /* DẠNG GRID CHO SÂN ĐANG ĐÁ */
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {currentlyPlayingPitches.map((item, idx) => {
                            const latestBooking = [...rawBookings, ...historyBookings].find((r: any) => {
                              const rId = String(r.id || r.ma_don_dat || '');
                              const targetId = String(item.ma_don_dat || item.booking?.id || item.booking?.ma_don_dat || '');
                              return rId === targetId && rId !== '';
                            }) || item.booking || item;
                            const isPaid = isBookingPaid(latestBooking);
                            const soTienDaTra = Number(latestBooking?.so_tien_da_tra || 0);
                            const tongTien = Number(latestBooking?.tong_tien || item.tong_tien || item.booking?.tong_tien || 0);
                            const unpaidAmount = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                            return (
                              <div
                                key={`${item.ma_don_dat}-${item.booking?.id || idx}`}
                                onClick={() => handleSelectBookingToOrder(item.booking || item)}
                                className={`p-5 rounded-2xl border transition-all duration-200 shadow-xl relative overflow-hidden cursor-pointer group hover:scale-[1.01] ${isDarkMode
                                  ? 'bg-slate-900/90 border-rose-500/40 hover:border-rose-500/70 shadow-rose-950/20'
                                  : 'bg-white border-rose-300 hover:border-rose-400 shadow-sm'
                                  }`}
                                title="Nhấn vào để nạp thông tin sân và dịch vụ vào Order"
                              >
                                <div className="flex items-start justify-between gap-2 mb-3">
                                  <div>
                                    <div className="flex items-center gap-1.5 mb-1">
                                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                                      <span className="text-[10px] font-black uppercase tracking-wider text-rose-400">
                                        Đang Đá Trực Tiếp
                                      </span>
                                    </div>
                                    <h3 className={`font-extrabold text-base transition-colors ${isDarkMode ? 'text-white group-hover:text-emerald-400' : 'text-slate-900 group-hover:text-emerald-600'}`}>{item.san.ten_san}</h3>
                                    <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{item.san.ten_loai || 'Sân bóng'}</span>
                                  </div>

                                  {isPaid ? (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-black border bg-emerald-500/20 text-emerald-500 border-emerald-500/30">
                                      Đã thanh toán
                                    </span>
                                  ) : (
                                    <div className="text-right">
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-black border bg-rose-500/20 text-rose-500 border-rose-500/30">
                                        Chưa thanh toán
                                      </span>
                                      <div className={`text-xs font-mono font-black mt-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                        {unpaidAmount.toLocaleString('vi-VN')} đ
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className={`my-3 p-3 rounded-xl space-y-2 border ${isDarkMode ? 'bg-slate-950/60 border-slate-800/80' : 'bg-slate-100 border-slate-200'}`}>
                                  <div className="flex items-center justify-between text-[11px] font-bold">
                                    <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                      <Clock className="w-3.5 h-3.5 text-rose-500" /> Khung giờ:
                                    </span>
                                    <span className={`font-mono text-xs ${isDarkMode ? 'text-white' : 'text-slate-900 font-bold'}`}>{item.gio_bat_dau} - {item.gio_ket_thuc}</span>
                                  </div>

                                  <div className={`w-full h-2 rounded-full overflow-hidden ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`}>
                                    <div
                                      className="bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500 h-full rounded-full transition-all duration-500"
                                      style={{ width: `${item.phan_tram_tien_do}%` }}
                                    />
                                  </div>

                                  <div className={`flex items-center justify-between text-[10px] font-mono font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    <span>Đã đá: <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{item.phut_da_da} phút</strong></span>
                                    <span>Còn lại: <strong className={isDarkMode ? 'text-rose-400' : 'text-rose-600'}>{item.phut_con_lai} phút</strong></span>
                                  </div>
                                </div>

                                <div className={`space-y-1.5 py-2 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                                  <div className="flex items-center justify-between">
                                    <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                      <UserIcon className="w-3.5 h-3.5 text-emerald-500" /> Khách hàng:
                                    </span>
                                    <strong className={`truncate max-w-[150px] ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.ten_khach_hang}</strong>
                                  </div>

                                  {item.so_dien_thoai && (
                                    <div className="flex items-center justify-between">
                                      <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                                        <Phone className="w-3.5 h-3.5 text-emerald-500" /> Số điện thoại:
                                      </span>
                                      <strong className={`font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>{item.so_dien_thoai}</strong>
                                    </div>
                                  )}
                                </div>

                                <div className="mt-3.5 flex items-center" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenFinishMatchModal(item)}
                                    className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs transition-all shadow-md flex items-center justify-center gap-1 cursor-pointer"
                                    title="Kết thúc trận đấu và giải phóng sân"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Kết Thúc</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {currentlyPlayingPitches.length === 0 && (
                    <div className={`p-10 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <Clock className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-60" />
                      <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Hiện tại chưa có ca đặt sân nào đang thi đấu</h3>
                      <p className={`text-xs mt-1 max-w-md mx-auto ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                        Bạn có thể chọn một ca đặt bên dưới để cho khách vào sân thi đấu.
                      </p>
                    </div>
                  )}

                  {/* 2. KHỐI CÁC CA ĐÃ ĐẶT VÀO NGÀY HÔM NAY / THEO NGÀY CHỌN */}
                  <div className={`space-y-3 pt-4 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                          <CalendarCheck className="w-4 h-4 text-amber-500" />
                          {formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? `Danh sách các khách đã đặt vào ngày hôm nay (${formatVietnameseDate(currentDate)}) - Chờ vào sân (${allTodayBookings.length})`
                            : `Danh sách các khách đã đặt ngày ${formatVietnameseDate(currentDate)} - Chờ vào sân (${allTodayBookings.length})`}
                        </h3>
                        <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                          👉 <strong>Nhấn vào một ca đặt</strong> để nạp sang <strong>Thông tin Order (mục Home)</strong> (Thanh toán đủ: bấm "VÀO SÂN" • Mới cọc 30%: bấm "LƯU" để vào sân trước trả sau hoặc "THANH TOÁN"), hoặc thao tác nhanh bằng nút bấm bên dưới. <em>Ca đặt sau khi vào sân sẽ tự động biến mất khỏi danh sách này.</em>
                        </p>
                      </div>

                      {/* Bộ điều hướng & Lịch chọn ngày cho Danh sách đã đặt */}
                      <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                        <div className={`flex items-center rounded-xl border p-1 shadow-sm ${isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate((prev) => {
                                const newDate = new Date(prev);
                                newDate.setDate(newDate.getDate() - 1);
                                return newDate;
                              });
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'}`}
                            title="Xem danh sách ca đặt ngày hôm trước"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate(new Date());
                            }}
                            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${formatDateToISO(currentDate) === formatDateToISO(new Date())
                              ? 'bg-amber-500 text-slate-950 font-black shadow-sm'
                              : isDarkMode ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                              }`}
                            title="Trở về danh sách ca đặt hôm nay"
                          >
                            Hôm nay
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              handleClearOrder();
                              setCurrentDate((prev) => {
                                const newDate = new Date(prev);
                                newDate.setDate(newDate.getDate() + 1);
                                return newDate;
                              });
                            }}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-300 hover:text-white' : 'hover:bg-slate-200 text-slate-700 hover:text-slate-900'}`}
                            title="Xem danh sách ca đặt ngày tiếp theo"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Ô chọn ngày trực tiếp trên Lịch (Date Picker) */}
                        <div className="relative flex items-center">
                          <label
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-all shadow-sm ${isDarkMode
                              ? 'bg-slate-900/90 border-slate-700/80 text-amber-400 hover:border-amber-500 hover:bg-slate-800/80'
                              : 'bg-white border-slate-300 text-amber-800 hover:border-amber-500 hover:bg-amber-50/50'
                              }`}
                            title="Nhấp để mở lịch và chọn sang bất kỳ ngày nào khác"
                          >
                            <CalendarIcon className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>{formatVietnameseDate(currentDate)}</span>
                            <input
                              type="date"
                              value={formattedDateISO}
                              onChange={(e) => {
                                if (e.target.value) {
                                  handleClearOrder();
                                  const selected = new Date(e.target.value + 'T00:00:00');
                                  setCurrentDate(selected);
                                }
                              }}
                              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            />
                          </label>
                        </div>

                        {/* Nút Làm mới dữ liệu */}
                        <button
                          type="button"
                          onClick={() => {
                            fetchLichSan(formattedDateISO, sanBongList);
                            fetchHistory();
                          }}
                          className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'}`}
                          title="Tải lại danh sách ca đặt ngày này"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
                        </button>
                      </div>
                    </div>

                    {allTodayBookings.length === 0 ? (
                      <div className={`p-8 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                        <CalendarCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2 opacity-80" />
                        <p className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          {formatDateToISO(currentDate) === formatDateToISO(new Date())
                            ? 'Tất cả ca đặt hôm nay đã vào sân thi đấu hoặc chưa có ca đặt mới.'
                            : `Không có ca đặt sân nào vào ngày ${formatVietnameseDate(currentDate)} chờ vào sân hoặc chưa có ca đặt mới.`}
                        </p>
                      </div>
                    ) : (
                      <div className={`rounded-2xl border overflow-hidden shadow-xl ${isDarkMode ? 'border-slate-800 bg-slate-900/90' : 'border-slate-200 bg-white'}`}>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className={`border-b text-[11px] font-black uppercase tracking-wider ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-700'}`}>
                                <th className="py-3 px-4">Khách Hàng</th>
                                <th className="py-3 px-4">Sân Bóng</th>
                                <th className="py-3 px-4">Khung Giờ</th>
                                <th className="py-3 px-4 text-right">Thanh Toán</th>
                                <th className="py-3 px-4 text-center">Trạng Thái</th>
                                <th className="py-3 px-4 text-center">Thao Tác</th>
                              </tr>
                            </thead>
                            <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/80' : 'divide-slate-200'}`}>
                              {allTodayBookings.map((b, idx) => {
                                const bId = b.ma_don_dat || b.id || `POS-${idx + 1}`;
                                const isSelected = editingInvoiceId === bId;
                                const isPaid = isBookingPaid(b);
                                const soTienDaTra = Number(b.so_tien_da_tra || 0);
                                const tongTien = Number(b.tong_tien || b.tien_san || 0);
                                const unpaid = isPaid ? 0 : Math.max(0, tongTien - soTienDaTra);
                                const isPlaying = b.trang_thai === 'DANG_DA' || b.da_vao_san === 1 || b.da_vao_san === true;

                                return (
                                  <tr
                                    key={bId}
                                    onClick={() => {
                                      handleSelectBookingToOrder(b, 'home');
                                    }}
                                    className={`transition-colors cursor-pointer ${isSelected
                                      ? 'bg-emerald-500/10 border-l-4 border-l-emerald-500'
                                      : isDarkMode ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'
                                      }`}
                                    title="Nhấn để nạp thông tin đơn sang cột Thông tin Order bên mục Home"
                                  >
                                    <td className="py-3 px-4">
                                      <div className={`font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                                        <span>{b.ten_khach_hang || 'Khách đặt sân'}</span>
                                      </div>
                                      {b.so_dien_thoai && (
                                        <span className={`text-[10px] font-mono flex items-center gap-1 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-bold'}`}>
                                          <Phone className="w-3 h-3" /> {b.so_dien_thoai}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{b.ten_san}</div>
                                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{b.ten_loai || 'Sân bóng'}</span>
                                    </td>
                                    <td className="py-3 px-4">
                                      <div className={`font-mono font-bold flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        <Clock className={`w-3.5 h-3.5 ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`} />
                                        <span>{(b.gio_bat_dau || '').substring(0, 5)} - {(b.gio_ket_thuc || '').substring(0, 5)}</span>
                                      </div>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      {isPaid || unpaid === 0 ? (
                                        <div className="flex flex-col items-end gap-0.5">
                                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 inline-flex items-center gap-1">
                                            ✓ Đã thanh toán
                                          </span>
                                          <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
                                            ({tongTien.toLocaleString('vi-VN')}đ)
                                          </span>
                                        </div>
                                      ) : (
                                        <div className="flex flex-col items-end gap-0.5">
                                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-500/20 text-rose-500 border border-rose-500/30 inline-flex items-center gap-1">
                                            Chưa thanh toán
                                          </span>
                                          <span className="text-[11px] text-rose-500 font-mono font-black">
                                            Còn nợ: {unpaid.toLocaleString('vi-VN')}đ
                                          </span>
                                          {soTienDaTra > 0 && (
                                            <span className={`text-[10px] font-mono ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-bold'}`}>
                                              (Đã cọc: {soTienDaTra.toLocaleString('vi-VN')}đ)
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      {isPlaying ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-500 border border-rose-500/30 animate-pulse inline-flex items-center gap-1">
                                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                          Đang trong sân
                                        </span>
                                      ) : (
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${isDarkMode ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-300'}`}>
                                          Chưa vào sân
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4 text-center">
                                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                                        {!isPlaying && (
                                          isPaid || unpaid === 0 ? (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenVaoSanModal(b);
                                              }}
                                              className="py-1.5 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs transition-all shadow flex items-center gap-1.5 cursor-pointer"
                                              title="Xác nhận cho khách vào sân trực tiếp"
                                            >
                                              <span>⚽ Vào sân</span>
                                            </button>
                                          ) : (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleOpenVaoSanModal(b);
                                              }}
                                              className="py-1.5 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs transition-all shadow flex items-center gap-1.5 cursor-pointer"
                                              title="Xác nhận lưu đơn vào Sân đang đá để khách đá trước thanh toán sau"
                                            >
                                              <Save className="w-3.5 h-3.5" />
                                              <span>Lưu vào sân</span>
                                            </button>
                                          )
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
                  </div>
                </div>
              );
            })()}

            {/* TAB 2: DỊCH VỤ (SERVICES TỪ CSDL) */}
            {activeTab === 'services' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black shrink-0">
                        <Shirt className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Dịch Vụ Đi Kèm & Bán Nước Lẻ</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Quản lý nước uống, phụ kiện, thuê trang phục thi đấu từ cơ sở dữ liệu.</p>
                      </div>
                    </div>

                    {/* Nút thoát / chuyển tab nhanh */}
                    {editingInvoiceId ? (
                      <button
                        type="button"
                        onClick={() => setActiveTab('pitch')}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-blue-500/15 hover:bg-blue-500 text-blue-400 hover:text-white border-blue-500/30' : 'bg-blue-100 hover:bg-blue-600 hover:text-white text-blue-800 border-blue-300'}`}
                      >
                        <LandPlot className="w-3.5 h-3.5" />
                        <span>Quay lại Sân Đang Đá</span>
                      </button>
                    ) : (
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-800 bg-emerald-50 border-emerald-300'}`}>
                        🥤 Bán Lẻ Nước Tại Quầy
                      </span>
                    )}
                  </div>

                  {/* Banner hướng dẫn chi tiết theo ngữ cảnh */}
                  {editingInvoiceId ? (
                    <div className={`mt-4 p-3.5 rounded-xl border flex items-start gap-3 ${isDarkMode ? 'bg-blue-950/40 border-blue-500/30' : 'bg-blue-50/90 border-blue-300 shadow-sm'}`}>
                      <Sparkles className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkMode ? 'text-cyan-400' : 'text-blue-700'}`} />
                      <div className="text-xs space-y-1">
                        <div className={`font-black ${isDarkMode ? 'text-cyan-300' : 'text-blue-950 text-sm'}`}>
                          Đang gọi thêm dịch vụ cho: <span className={`${isDarkMode ? 'text-white' : 'text-blue-900 font-black'}`}>{selectedPitches[0]?.pitch?.ten_san || 'Sân đang đá'}</span> (Khách: <span className={`${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{customerName || 'Khách đá sân'}</span> - Đơn #{editingInvoiceId})
                        </div>
                        <p className={`${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'} leading-relaxed`}>
                          Chọn các món bên dưới để thêm vào cột Order. Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"LƯU DỊCH VỤ"</strong> khi khách chưa cần thanh toán ngay (sẽ thanh toán khi kết thúc trận), hoặc nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"THANH TOÁN DỊCH VỤ"</strong> để thu tiền ngay (chọn Tiền mặt hoặc Chuyển khoản QR).
                        </p>
                      </div>
                    </div>
                  ) : selectedPitches.length === 0 ? (
                    <div className={`mt-4 p-3.5 rounded-xl border flex items-start gap-3 ${isDarkMode ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/90 border-emerald-300 shadow-sm'}`}>
                      <ShoppingBag className={`w-5 h-5 shrink-0 mt-0.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} />
                      <div className="text-xs space-y-1">
                        <div className={`font-black ${isDarkMode ? 'text-emerald-300' : 'text-emerald-950 text-sm'}`}>
                          Chế độ Bán lẻ Dịch vụ / Nước uống tại quầy (Không cần đặt sân bóng)
                        </div>
                        <p className={`${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-medium'} leading-relaxed`}>
                          Khách vãng lai mua nước uống hoặc phụ kiện lẻ: Chọn các món bên dưới, điều chỉnh số lượng ở cột bên phải rồi nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"LƯU ĐƠN LẺ"</strong> hoặc <strong className={isDarkMode ? 'text-white' : 'text-slate-950 font-bold'}>"THANH TOÁN BÁN LẺ"</strong>.
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>

                {dichVuList.length === 0 ? (
                  <div className={`p-16 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <Shirt className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-60" />
                    <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Chưa có dịch vụ nào trong CSDL</h3>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Vui lòng kiểm tra lại bảng Dich_Vu trên hệ thống SQL Server.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {dichVuList.map((item) => (
                      <div key={item.id} className={`p-4 rounded-2xl border flex flex-col justify-between ${isDarkMode ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/40' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{item.don_vi_tinh || 'Phần'}</span>
                            {item.ton_kho !== undefined && (
                              <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Kho: {item.ton_kho}</span>
                            )}
                          </div>
                          <h4 className={`font-bold text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.ten_dich_vu}</h4>
                          <div className={`font-extrabold text-sm mb-3 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                            {Number(item.don_gia).toLocaleString('vi-VN')} VNĐ
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddServiceToCart(item)}
                          className={`w-full py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${isDarkMode ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400' : 'bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-800 border border-emerald-300 shadow-sm'}`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Thêm Vào Giỏ Hàng POS</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: GIẢM GIÁ (DISCOUNTS & VOUCHER TỪ CSDL) */}
            {activeTab === 'discounts' && isDiscountLockedByPkg && (
              <div className="max-w-xl mx-auto my-8 p-8 rounded-3xl border border-purple-500/30 bg-slate-900/95 text-center text-white shadow-2xl space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center justify-center mx-auto">
                  <LockIcon className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black">Tính Năng Giảm Giá & Voucher Đang Bị Khóa</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Cơ sở <strong>{activePosCoSo?.ten_co_so || 'hiện tại'}</strong> đang sử dụng{' '}
                  <strong className="text-amber-400">{activePosCoSo?.ten_goi || serverPosAccess.packageName || 'Gói 2 - Tiêu Chuẩn'}</strong>.{' '}
                  Tính năng <strong>Voucher & Giảm giá tại quầy</strong> chỉ được mở ở <strong>Gói 3 - Toàn Diện</strong>.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('home')}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Quay Lại Lịch Sân
                  </button>
                  <a
                    href="/phan-mem#bang-gia"
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5"
                  >
                    <Crown className="w-4 h-4" /> Nâng Cấp Lên Gói 3
                  </a>
                </div>
              </div>
            )}

            {activeTab === 'discounts' && !isDiscountLockedByPkg && (
              <div className="space-y-5 animate-in fade-in duration-300">
                {/* Header Banner */}
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center font-black shrink-0">
                        <Tag className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          Chính Sách Giảm Giá & Voucher Ưu Đãi
                        </h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                          Áp dụng mã voucher ưu đãi từ CSDL SQL Server hoặc chiết khấu trực tiếp tại quầy cho đơn đặt sân.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('home')}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'}`}
                      >
                        <Home className="w-3.5 h-3.5" />
                        <span>Xem Lịch Đặt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fetchVouchers()}
                        className={`py-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${isDarkMode ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border-emerald-500/30' : 'bg-emerald-100 hover:bg-emerald-600 hover:text-white text-emerald-800 border-emerald-300'}`}
                        title="Tải lại danh sách voucher từ CSDL"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Làm mới</span>
                      </button>
                    </div>
                  </div>

                  {/* Trạng thái đơn hàng hiện tại */}
                  <div className={`mt-4 p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    (totalPitchPrice + totalServicePrice) > 0
                      ? isDarkMode ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/90 border-emerald-300'
                      : isDarkMode ? 'bg-amber-950/30 border-amber-500/30' : 'bg-amber-50/90 border-amber-300'
                  }`}>
                    <div className="flex items-center gap-2.5 text-xs">
                      <Sparkles className={`w-4 h-4 shrink-0 ${ (totalPitchPrice + totalServicePrice) > 0 ? 'text-emerald-400' : 'text-amber-500' }`} />
                      <div>
                        {(totalPitchPrice + totalServicePrice) > 0 ? (
                          <span className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>
                            Đơn hiện tại: <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>{selectedPitches.length} sân</strong>,{' '}
                            <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>{selectedServices.length} món nước/dịch vụ</strong>. Tổng tạm tính:{' '}
                            <strong className="text-emerald-500 font-black">{(totalPitchPrice + totalServicePrice).toLocaleString('vi-VN')} VNĐ</strong>
                          </span>
                        ) : (
                          <span className={isDarkMode ? 'text-amber-300' : 'text-amber-900 font-medium'}>
                            Chưa có sân hoặc dịch vụ nào trong đơn. Bạn vẫn có thể chọn voucher trước rồi sang tab <strong>Home</strong> chọn sân!
                          </span>
                        )}
                      </div>
                    </div>

                    {appliedVoucher && (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 flex items-center gap-1 shadow-sm">
                          <Check className="w-3.5 h-3.5" /> Đã áp dụng: {appliedVoucher.ma_code} (-{discountAmount.toLocaleString('vi-VN')}đ)
                        </span>
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="text-xs text-rose-500 hover:text-rose-600 font-bold underline cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Khối nhập mã thủ công & Chiết khấu trực tiếp */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Cột 1: Nhập mã Voucher */}
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Ticket className="w-4 h-4 text-emerald-400" />
                      <h3 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Nhập Mã Voucher Khuyến Mãi
                      </h3>
                    </div>
                    <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Nhập mã giảm giá do hệ thống phát hành (VD: SOCCER247NEW, HAPPYHOUR, CUOITUAN50...)
                    </p>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={customVoucherInput}
                          onChange={(e) => setCustomVoucherInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomCode()}
                          placeholder="Nhập mã voucher..."
                          className={`w-full py-2.5 px-3 rounded-xl border text-xs font-mono font-bold uppercase transition-all outline-none ${
                            isDarkMode
                              ? 'bg-slate-800/80 border-slate-700 text-white placeholder-slate-500 focus:border-emerald-500'
                              : 'bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white'
                          }`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCustomCode}
                        disabled={isCheckingVoucher || !customVoucherInput.trim()}
                        className={`py-2.5 px-4 rounded-xl font-black text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm ${
                          isCheckingVoucher || !customVoucherInput.trim()
                            ? 'opacity-50 cursor-not-allowed bg-slate-700 text-slate-400'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 active:scale-98'
                        }`}
                      >
                        {isCheckingVoucher ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Đang kiểm tra...</span>
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Áp Dụng</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Cột 2: Chiết khấu nhanh tại quầy */}
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <Percent className="w-4 h-4 text-amber-500" />
                      <h3 className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Chiết Khấu Nhanh Tại Quầy POS
                      </h3>
                    </div>
                    <p className={`text-xs mb-3 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Dành cho thu ngân/quản trị viên áp dụng giảm giá trực tiếp cho khách quen hoặc sự kiện đặc biệt:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[5, 10, 15, 20].map((pct) => (
                        <button
                          key={`pct_${pct}`}
                          type="button"
                          onClick={() => handleApplyQuickDiscount(pct, true)}
                          className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            appliedVoucher?.ma_code === `GIAM_${pct}%`
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md ring-2 ring-amber-400/50'
                              : isDarkMode
                                ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border-amber-500/30'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          -{pct}%
                        </button>
                      ))}
                      {[20000, 50000, 100000].map((amt) => (
                        <button
                          key={`amt_${amt}`}
                          type="button"
                          onClick={() => handleApplyQuickDiscount(amt, false)}
                          className={`py-2 px-3 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            appliedVoucher?.ma_code === `GIAM_${amt / 1000}K`
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md ring-2 ring-emerald-400/50'
                              : isDarkMode
                                ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'
                          }`}
                        >
                          -{(amt / 1000)}k
                        </button>
                      ))}
                      {appliedVoucher && (
                        <button
                          type="button"
                          onClick={handleRemoveVoucher}
                          className="py-2 px-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 transition-all cursor-pointer"
                        >
                          Hủy giảm giá
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Danh sách Voucher từ CSDL SQL Server */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-emerald-400" />
                      <h3 className={`text-sm font-black uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                        Mã Giảm Giá Khả Dụng ({voucherList.length})
                      </h3>
                    </div>
                    <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Dữ liệu thời gian thực từ CSDL
                    </span>
                  </div>

                  {voucherList.length === 0 ? (
                    <div className={`p-12 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                      <Ticket className="w-12 h-12 text-slate-500 mx-auto mb-3 opacity-50" />
                      <h4 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        Hiện chưa có mã giảm giá nào trong CSDL
                      </h4>
                      <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        Bạn có thể sử dụng các nút Chiết khấu nhanh ở trên hoặc nạp thêm mã vào bảng Khuyen_Mai.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {voucherList.map((v: any, idx: number) => {
                        const code = v.ma_code || v.ma_voucher || `VC${idx}`;
                        const isCurrent = appliedVoucher?.ma_code === code;
                        const isPercent = v.loai_giam === 'PHAN_TRAM' || Boolean(v.phan_tram_giam);
                        const discountVal = v.gia_tri_giam || v.phan_tram_giam || v.so_tien_giam || 0;
                        const minOrder = Number(v.don_toi_thieu || v.gia_tri_don_hang_toi_thieu || 0);

                        return (
                          <div
                            key={v.id || code || idx}
                            className={`p-4 rounded-2xl border flex flex-col justify-between transition-all duration-200 ${
                              isCurrent
                                ? isDarkMode
                                  ? 'bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/40 shadow-xl'
                                  : 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/30 shadow-md'
                                : isDarkMode
                                  ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className={`text-[11px] font-mono font-black py-0.5 px-2 rounded-lg border uppercase tracking-wider ${
                                  isCurrent
                                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                    : isDarkMode
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                }`}>
                                  {code}
                                </span>
                                {isCurrent && (
                                  <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                                    <Check className="w-3 h-3" /> Đang dùng
                                  </span>
                                )}
                              </div>

                              <h4 className={`font-black text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {v.tieu_de || v.ten_khuyen_mai || 'Ưu Đãi Đặc Biệt'}
                              </h4>

                              <div className="flex items-baseline gap-1 my-2">
                                <span className="text-xl font-black text-amber-500">
                                  {isPercent ? `-${discountVal}%` : `-${Number(discountVal).toLocaleString('vi-VN')}đ`}
                                </span>
                                {isPercent && v.giam_toi_da && (
                                  <span className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                    (Tối đa {Number(v.giam_toi_da).toLocaleString('vi-VN')}đ)
                                  </span>
                                )}
                              </div>

                              {v.mo_ta && (
                                <p className={`text-xs line-clamp-2 mb-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                                  {v.mo_ta}
                                </p>
                              )}

                              <div className={`text-[11px] space-y-0.5 pt-2 border-t ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-600'}`}>
                                <div>• Đơn tối thiểu: <strong>{minOrder > 0 ? `${minOrder.toLocaleString('vi-VN')} VNĐ` : 'Không giới hạn'}</strong></div>
                                {v.ngay_ket_thuc && (
                                  <div>• HSD: <strong>{new Date(v.ngay_ket_thuc).toLocaleDateString('vi-VN')}</strong></div>
                                )}
                              </div>
                            </div>

                            <div className="mt-4 pt-2">
                              {isCurrent ? (
                                <button
                                  type="button"
                                  onClick={handleRemoveVoucher}
                                  className="w-full py-2 rounded-xl text-xs font-bold text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-all cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Hủy Áp Dụng Mã Này</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleApplyVoucherFromList(v)}
                                  className={`w-full py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm ${
                                    isDarkMode
                                      ? 'bg-emerald-500/15 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                  }`}
                                >
                                  <Tag className="w-3.5 h-3.5" />
                                  <span>Áp Dụng Cho Đơn Này</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: HÓA ĐƠN (INVOICES - CHỜ THANH TOÁN TỪ CSDL) */}
            {activeTab === 'invoices' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-black shrink-0">
                        <Receipt className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Quản Lý Hóa Đơn Chờ Thanh Toán</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Bấm vào thẻ hóa đơn để mở Khung Chi Tiết, thêm dịch vụ và thanh toán.</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                        <CreditCard className="w-3.5 h-3.5 text-emerald-500" />
                        <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Hình thức:</span>
                        <select
                          value={invoicesFilterPaymentMethod}
                          onChange={(e) => setInvoicesFilterPaymentMethod(e.target.value)}
                          className="bg-transparent font-bold text-emerald-500 focus:outline-none cursor-pointer"
                        >
                          <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                          <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                          <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                        </select>
                      </div>

                      <span className="text-xs font-bold text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
                        {pendingInvoices.length} Đơn chờ thanh toán
                      </span>
                    </div>
                  </div>
                </div>

                {pendingInvoices.length === 0 ? (
                  <div className={`p-16 rounded-2xl border text-center ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-white border-slate-200'}`}>
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3 opacity-80" />
                    <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Không có hóa đơn chờ thanh toán</h3>
                    <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Tất cả các đơn đặt sân và dịch vụ đều đã được thanh toán hoàn tất.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingInvoices.map((inv) => (
                      <div
                        key={inv.id || inv.ma_don_dat}
                        onClick={() => setSelectedInvoiceDetail(inv)}
                        className={`p-5 rounded-2xl border transition-all hover:scale-[1.01] cursor-pointer shadow-lg space-y-3 relative group select-none ${isDarkMode ? 'border-slate-800 bg-slate-900/80 hover:border-amber-500/60' : 'border-slate-200 bg-white hover:border-amber-500 shadow-sm'}`}
                      >
                        <div className={`flex items-center justify-between pb-2 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>#{inv.ma_don_dat || inv.id}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-500 border border-amber-500/30">
                            Chờ thanh toán
                          </span>
                        </div>

                        <div className={`space-y-1.5 text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><Clock className="w-3.5 h-3.5 text-emerald-500" /> Giờ đặt / Ca:</span>
                            <strong className={`font-mono ${isDarkMode ? 'text-white' : 'text-slate-900 font-bold'}`}>{inv.gio_bat_dau} - {inv.gio_ket_thuc}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><User className="w-3.5 h-3.5 text-emerald-500" /> Khách hàng:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{inv.ten_khach_hang || 'Khách vãng lai'} {inv.so_dien_thoai ? `(${inv.so_dien_thoai})` : ''}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}><LandPlot className="w-3.5 h-3.5 text-emerald-500" /> Sân:</span>
                            <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{inv.ten_san || 'Sân bóng'}</span>
                          </div>
                        </div>

                        <div className={`pt-2.5 border-t flex items-center justify-between ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                          <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tổng tiền:</span>
                          <span className={`text-base font-black font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                            {Number(inv.tong_tien || inv.tien_san || 0).toLocaleString('vi-VN')} VNĐ
                          </span>
                        </div>

                        <div className={`text-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                          👉 Bấm để xem chi tiết & thanh toán
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: LỊCH SỬ (HISTORY - ĐỒNG BỘ CSDL SQL SERVER) */}
            {activeTab === 'history' && (
              <div className="space-y-5 animate-in fade-in duration-300">
                <div className={`p-5 rounded-2xl border shadow-lg ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black shrink-0">
                        <Book className="w-6 h-6" />
                      </div>
                      <div>
                        <h2 className={`text-base sm:text-lg font-black leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Lịch Sử Đặt Sân Toàn Hệ Thống</h2>
                        <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>
                          Hiển thị <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{filteredHistoryList.length}</strong> đơn đặt • Dữ liệu CSDL SQL Server
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={fetchHistory}
                      disabled={isLoadingHistory}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${isDarkMode ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 shadow-sm'
                        }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin text-emerald-400' : isDarkMode ? 'text-slate-400' : 'text-slate-600'}`} />
                      Làm mới
                    </button>
                  </div>

                  {/* Bộ lọc */}
                  <div className={`flex flex-wrap items-center gap-2 mt-4 pt-3 border-t ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Filter className="w-3.5 h-3.5 text-emerald-500" />
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Trạng thái:</span>
                      <select
                        value={historyFilterStatus}
                        onChange={(e) => setHistoryFilterStatus(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="CHUA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Chưa thanh toán</option>
                        <option value="DA_COC" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã cọc</option>
                        <option value="DA_THANH_TOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã thanh toán</option>
                        <option value="DA_HUY" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Đã hủy</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Ngày:</span>
                      <input
                        type="date"
                        value={historyFilterDate}
                        onChange={(e) => setHistoryFilterDate(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer text-xs"
                      />
                      {historyFilterDate && (
                        <span className="text-emerald-400 font-bold font-mono text-xs">({formatDateDMY(historyFilterDate)})</span>
                      )}
                      {historyFilterDate && (
                        <button type="button" onClick={() => setHistoryFilterDate('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-slate-400">Hình thức:</span>
                      <select
                        value={historyFilterPaymentMethod}
                        onChange={(e) => setHistoryFilterPaymentMethod(e.target.value)}
                        className="bg-transparent font-bold text-emerald-400 focus:outline-none cursor-pointer"
                      >
                        <option value="ALL" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>Tất cả</option>
                        <option value="TIEN_MAT" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>💵 Tiền mặt</option>
                        <option value="CHUYEN_KHOAN" className={isDarkMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}>📱 Chuyển khoản (VietQR)</option>
                      </select>
                    </div>

                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <Search className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Tìm tên khách, SĐT..."
                        value={historySearchKeyword}
                        onChange={(e) => setHistorySearchKeyword(e.target.value)}
                        className="bg-transparent focus:outline-none text-xs w-32 sm:w-40 text-white placeholder:text-slate-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Danh sách lịch sử hiển thị dạng LIST (TABLE LIST VIEW) */}
                <div className={`rounded-2xl border shadow-xl backdrop-blur-xl overflow-hidden ${isDarkMode ? 'border-slate-800 bg-[#0f172a]/90' : 'border-slate-200 bg-white'
                  }`}>
                  {filteredHistoryList.length === 0 ? (
                    <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                      <AlertCircle className="w-10 h-10 text-amber-500/80 mb-1" />
                      <p className={`text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>Không tìm thấy đơn đặt sân nào phù hợp với bộ lọc!</p>
                      <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Hãy thử xóa bộ lọc trạng thái, ngày hoặc từ khóa tìm kiếm.</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-950/80 text-slate-400' : 'border-slate-200 bg-slate-100/90 text-slate-800 font-bold'
                            }`}>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[200px]">Khách Hàng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Sân Bóng</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[160px]">Thời Gian Đá</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[130px] text-right">Tổng Tiền</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] min-w-[140px] text-center">Trạng Thái</th>
                            <th className="py-3.5 px-4 font-black uppercase tracking-wider text-[11px] w-28 text-center">Thao Tác</th>
                          </tr>
                        </thead>

                        <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800/60' : 'divide-slate-200'}`}>
                          {filteredHistoryList.map((item, idx) => {
                            const maDon = item.ma_don_dat || item.id || `HD-${idx + 1}`;
                            const soTienDaTra = Number(item.so_tien_da_tra || item.tien_coc_da_tra || 0);
                            const tongTien = Number(item.tong_tien || item.tien_san || 0);
                            const rawStatus = (item.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
                            const isCancelled = rawStatus.includes('HUY');
                            const isPaid = (tongTien > 0 && soTienDaTra >= tongTien) ||
                              rawStatus.includes('DA_THANH_TOAN') ||
                              rawStatus === 'HOAN_THANH' ||
                              rawStatus.includes('ĐÃ_THANH_TOÁN');
                            const isDeposit = !isPaid && (
                              (soTienDaTra > 0 && soTienDaTra < tongTien) ||
                              rawStatus.includes('COC') ||
                              rawStatus.includes('CỌC')
                            );

                            return (
                              <tr
                                key={item.id || `${maDon}_${idx}`}
                                onClick={() => setSelectedHistoryOrder(item)}
                                className={`group transition-all cursor-pointer ${isDarkMode
                                  ? 'hover:bg-slate-800/50 active:bg-slate-800/70'
                                  : 'hover:bg-slate-50 active:bg-slate-100'
                                  }`}
                              >
                                {/* Khách hàng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-colors">
                                      {item.ten_khach_hang?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />}
                                    </div>
                                    <div className="overflow-hidden">
                                      <div className={`font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                        {item.ten_khach_hang || 'Khách vãng lai'}
                                      </div>
                                      <div className={`text-[11px] font-mono mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                        <Phone className="w-2.5 h-2.5 text-emerald-500" />
                                        {item.so_dien_thoai || 'Chưa có SĐT'}
                                      </div>
                                    </div>
                                  </div>
                                </td>

                                {/* Sân bóng */}
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-1.5 font-bold">
                                    <LandPlot className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>
                                      {item.ten_san || 'Sân bóng'}
                                    </span>
                                  </div>
                                </td>

                                {/* Thời gian & Ngày đá */}
                                <td className="py-3 px-4">
                                  <div className={`font-mono font-bold text-xs flex items-center gap-1 ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>
                                    <Clock className="w-3 h-3 text-emerald-500" />
                                    <span>
                                      {(item.gio_bat_dau || '').substring(0, 5)} - {(item.gio_ket_thuc || '').substring(0, 5)}
                                    </span>
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                    <CalendarCheck className="w-2.5 h-2.5 text-slate-400" />
                                    <span>{formatDateDMY(item.ngay_da_dmy || item.ngay_da)}</span>
                                  </div>
                                </td>

                                {/* Tổng tiền */}
                                <td className="py-3 px-4 text-right">
                                  <span className={`font-mono font-black text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                                    {Number(item.tong_tien || 0).toLocaleString('vi-VN')}đ
                                  </span>
                                </td>

                                {/* Trạng thái */}
                                <td className="py-3 px-4 text-center">
                                  {isCancelled ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                      ✕ Đã hủy
                                    </span>
                                  ) : isPaid ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                      ✓ Đã thanh toán
                                    </span>
                                  ) : isDeposit ? (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-400 border border-sky-500/30">
                                      💳 Đã cọc
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                      Chưa thanh toán
                                    </span>
                                  )}
                                </td>

                                {/* Thao tác */}
                                <td className="py-3 px-4 text-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedHistoryOrder(item);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500 hover:text-slate-950 text-emerald-400 border border-emerald-500/20 text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer active:scale-95 shadow-sm"
                                  >
                                    <span>Chi tiết</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
    </>
  );
}
