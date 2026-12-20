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
import Login, { AuthUser } from '../../../pages/Login/login';
import { useBookingSync } from '../../../hooks/useBookingSync';
import { useAppTheme } from '../../../hooks/useAppTheme';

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
} from '../../../utils/posHelpers';
import type { PosCtx } from '../../../hooks/usePosSystem';

export default function PosPitchTab({ ctx, activePosCoSo, isDiscountLockedByPkg }: { ctx: PosCtx; activePosCoSo: any; isDiscountLockedByPkg: boolean }) {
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
    </>
  );
}
