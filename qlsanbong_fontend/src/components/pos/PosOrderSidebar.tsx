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

export default function PosOrderSidebar({ ctx }: { ctx: PosCtx }) {
  const {
    currentDate,
    setCurrentDate,
    activeTab,
    sanBongList,
    loaiSanList,
    gridSlots,
    lockedSlots,
    rawBookings,
    isLoadingData,
    coSoList,
    selectedCoSoId,
    setSelectedCoSoId,
    isFilterCoSoOpen,
    setIsFilterCoSoOpen,
    filterLoaiSan,
    setFilterLoaiSan,
    filterSanId,
    setFilterSanId,
    isFilterLoaiSanOpen,
    setIsFilterLoaiSanOpen,
    isFilterSanOpen,
    setIsFilterSanOpen,
    historyBookings,
    setSelectedSlotDetail,
    selectedSlots,
    selectedPitches,
    selectedServices,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    appliedVoucher,
    loadedBookingState,
    paymentMethod,
    setPaymentMethod,
    editingInvoiceId,
    setSelectedInvoiceDetail,
    orderSidebarWidth,
    setOrderSidebarWidth,
    isOrderSidebarCollapsed,
    setIsOrderSidebarCollapsed,
    setIsResizingSidebar,
    syncOrders,
    isDarkMode,
    filterCoSoRef,
    filterLoaiSanRef,
    filterSanRef,
    showToast,
    formattedDateISO,
    formatVietnameseDate,
    handlePrevDay,
    handleNextDay,
    currentCoSoName,
    filteredSanList,
    availableTimeSlots,
    calculateMinutesDiff,
    addMinutesToTimeStr,
    getNextBookingStartTime,
    handleToggleSlotFromMatrix,
    handleUpdatePitchTime,
    handleQuickExtendPitch,
    handleRemovePitch,
    handleUpdateServiceQuantity,
    handleRemoveService,
    handleClearOrder,
    totalPitchPrice,
    totalServicePrice,
    discountAmount,
    grandTotal,
    isOrderFullyPaid,
    amountDueToPay,
    handleRemoveVoucher,
    hasAddedExtraServices,
    handleCheckInPitch,
    handleSaveOrder,
    handlePayOrder
  } = ctx;

  const [isMobileOrderOpen, setIsMobileOrderOpen] = useState(false);

  return (
    <>

          {/* ----------------- CỘT PHẢI (CO GIÃN / RESIZABLE) - CHỈ HIỂN THỊ Ở TAB HOME, DỊCH VỤ & GIẢM GIÁ ----------------- */}
          {(activeTab === 'home' || activeTab === 'services' || activeTab === 'discounts') && (
            <>
              {!isOrderSidebarCollapsed ? (
                <aside
                  style={{ ['--order-sidebar-w' as any]: `${orderSidebarWidth}px` }}
                  className={`border-l flex-col justify-between p-2.5 sm:p-3 select-none shadow-2xl shrink-0 transition-[width] duration-75 overflow-hidden ${
                    isMobileOrderOpen
                      ? 'fixed inset-0 z-50 flex w-full h-[100dvh]'
                      : 'hidden md:flex md:w-[var(--order-sidebar-w)] h-full relative z-30'
                  } ${isDarkMode ? 'bg-[#0f172a] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-xl'
                    }`}
                >
                  {/* THANH KÉO CO GIÃN CHIỀU RỘNG (RESIZE HANDLE) */}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsResizingSidebar(true);
                    }}
                    className="hidden md:flex absolute top-0 -left-1.5 bottom-0 w-3 cursor-col-resize z-40 hover:bg-emerald-500/40 active:bg-emerald-500/60 transition-colors group items-center justify-center select-none"
                    title="Kéo chuột sang trái để mở rộng, kéo sang phải để thu nhỏ cột Order"
                  >
                    <div className="w-1 h-12 rounded-full bg-slate-600/80 group-hover:bg-emerald-400 group-active:bg-emerald-300 transition-colors shadow-sm" />

                    {/* Nút bấm nhanh thu gọn cột Order */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsOrderSidebarCollapsed(true);
                      }}
                      className={`absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-11 rounded-l-xl border-y border-l hover:border-emerald-500 hover:text-white hover:bg-emerald-600 flex items-center justify-center shadow-lg transition-all cursor-pointer opacity-80 hover:opacity-100 ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                        }`}
                      title="Thu gọn cột Order"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* 1. Header Order Sidebar */}
                  <div className={`flex items-center justify-between pb-3 border-b mb-2.5 shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black shadow-inner ${isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'}`}>
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className={`font-extrabold text-sm tracking-wide leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>
                          Thông tin Order
                        </h3>
                        <p className={`text-[10px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>POS Quầy Thu Ngân</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {(selectedPitches.length > 0 || selectedServices.length > 0 || customerName) && (
                        <button
                          type="button"
                          onClick={handleClearOrder}
                          className={`text-[11px] px-2 py-1 rounded-lg font-bold flex items-center gap-1 transition-colors cursor-pointer border ${isDarkMode ? 'text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border-rose-500/20' : 'text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border-rose-200'}`}
                        >
                          <Trash2 className="w-3 h-3" /> Xóa hết
                        </button>
                      )}
                      {isMobileOrderOpen && (
                        <button
                          type="button"
                          onClick={() => setIsMobileOrderOpen(false)}
                          className={`md:hidden p-1.5 rounded-xl border transition-colors cursor-pointer ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-800'}`}
                          aria-label="Đóng bảng Order"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 2. Scrollable Body: Danh sách sân + Dịch vụ + Form khách + Phương thức thanh toán */}
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0 custom-scrollbar text-xs">

                    {/* --- A. KHỐI SÂN BÓNG ĐÃ CHỌN --- */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-0.5">
                        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                          <LandPlot className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} /> Sân đã chọn ({selectedPitches.length})
                        </span>
                        <span className={`text-xs font-mono font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {totalPitchPrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      {selectedPitches.length === 0 ? (
                        selectedServices.length > 0 ? (
                          <div className={`p-3 rounded-2xl border text-center space-y-1 ${isDarkMode ? 'bg-emerald-950/40 border-emerald-500/40' : 'bg-emerald-50 border-emerald-300 shadow-sm'}`}>
                            <div className={`flex items-center justify-center gap-1.5 font-black text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-800'}`}>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>🥤 ĐƠN BÁN LẺ DỊCH VỤ TẠI QUẦY</span>
                            </div>
                            <p className={`text-[10px] leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                              Đơn bán tại quầy không đặt sân. Bấm <strong className={isDarkMode ? 'text-white' : 'text-slate-950'}>THANH TOÁN LẺ</strong> để thu tiền.
                            </p>
                          </div>
                        ) : (
                          <div className={`p-3 rounded-2xl border text-center space-y-1 ${isDarkMode ? 'bg-slate-900/60 border-slate-700/60' : 'bg-slate-50 border-slate-200 shadow-sm'}`}>
                            <div className={`flex items-center justify-center gap-1.5 font-bold text-xs ${isDarkMode ? 'text-amber-400' : 'text-amber-700 font-black'}`}>
                              <Clock className="w-3.5 h-3.5" />
                              <span>Chưa chọn sân & giờ đá</span>
                            </div>
                            <p className={`text-[10.5px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              Nhấn vào ô giờ trống trên bảng lịch để chọn sân, hoặc sang tab <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Dịch vụ</strong> để bán lẻ nước tại quầy.
                            </p>
                          </div>
                        )
                      ) : (
                        <div className="space-y-2.5">
                          {selectedPitches.map((item, pIdx) => {
                            const isMainLoadedPitch = Boolean(loadedBookingState && pIdx === 0);
                            const maxAvail = getNextBookingStartTime(item.pitch.id, item.startTime, editingInvoiceId);
                            const hasNextBooking = maxAvail !== '23:59';

                            return (
                              <div
                                key={`${item.pitch.id}-${pIdx}`}
                                className={`p-2.5 rounded-2xl border space-y-2 shadow-md transition-all ${isDarkMode ? 'bg-slate-900/95 border-emerald-500/50 shadow-emerald-950/20' : 'bg-slate-50/90 border-emerald-400 shadow-sm'
                                  }`}
                              >
                                {/* Tên sân + Loại + Huy hiệu / Nút xóa */}
                                <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-700/80' : 'border-slate-200'}`}>
                                  <div className="flex items-center gap-1.5 overflow-hidden">
                                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                                    <span className={`font-black text-xs truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{item.pitch.ten_san}</span>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-800 bg-emerald-100 border-emerald-300'}`}>
                                      {item.pitch.ten_loai || 'Sân bóng'}
                                    </span>
                                  </div>

                                  {isMainLoadedPitch ? (
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0 border ${isDarkMode ? 'text-amber-400 bg-amber-500/10 border-amber-500/30' : 'text-amber-800 bg-amber-100 border-amber-300 font-extrabold'}`}>
                                      <Clock className="w-2.5 h-2.5" /> Sân hiện tại
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-emerald-800 bg-emerald-100 border-emerald-300 font-bold'}`}>
                                        + Sân đá tiếp
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleRemovePitch(item.pitch.id)}
                                        className="text-rose-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                                        title="Xóa sân này khỏi đơn"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {/* Ô nhập/chọn Giờ bắt đầu & Giờ kết thúc bất kỳ chuẩn 24h */}
                                 <PitchTimeInputs
                                   item={item}
                                   isMainLoadedPitch={isMainLoadedPitch}
                                   maxAvail={maxAvail}
                                   isDarkMode={isDarkMode}
                                   onUpdatePitchTime={handleUpdatePitchTime}
                                   showToast={showToast}
                                   calculateMinutesDiff={calculateMinutesDiff}
                                   addMinutesToTimeStr={addMinutesToTimeStr}
                                 />

                                 {/* Nút Thêm Giờ Đá Nhanh (+15p, +30p, +60p) */}
                                <div className="flex items-center gap-1.5 pt-1">
                                  <span className={`text-[9px] font-bold flex items-center gap-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700'}`}>
                                    <Clock className="w-2.5 h-2.5 text-amber-500" /> +Giờ đá:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 15)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 15 phút"
                                  >
                                    +15p
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 30)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 30 phút"
                                  >
                                    +30p
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickExtendPitch(item.pitch.id, 60)}
                                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-[10px] border transition-all cursor-pointer active:scale-95 ${isDarkMode ? 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border-amber-500/30' : 'bg-amber-100 hover:bg-amber-500 text-amber-800 hover:text-white border-amber-300'}`}
                                    title="Thêm 60 phút (1 tiếng)"
                                  >
                                    +60p
                                  </button>
                                </div>

                                {/* Thông báo tình trạng lịch trống */}
                                {isMainLoadedPitch && (
                                  <div className={`text-[9.5px] font-mono px-2 py-1 rounded-lg border flex items-center justify-between ${isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-100 border-slate-200'}`}>
                                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>Trống đến:</span>
                                    <span className={`font-bold ${hasNextBooking ? (isDarkMode ? 'text-amber-400' : 'text-amber-700') : (isDarkMode ? 'text-emerald-400' : 'text-emerald-700')}`}>
                                      {hasNextBooking ? `${maxAvail} (Có khách sau đó)` : 'Cả ngày (Không giới hạn)'}
                                    </span>
                                  </div>
                                )}

                                {/* Thời lượng & Tiền sân tính tự động */}
                                <div className={`flex items-center justify-between pt-1 border-t text-[10px] font-bold ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-bold'}`}>
                                    Thời lượng: <span className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>{item.durationMin} phút</span>
                                  </span>
                                  <span className={`font-mono font-black text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {item.price.toLocaleString('vi-VN')}đ
                                  </span>
                                </div>
                              </div>
                            );
                          })}

                          {/* Gợi ý Đặt thêm sân khác */}
                          <div className={`p-2 rounded-xl border border-dashed text-center space-y-0.5 ${isDarkMode ? 'bg-slate-950/60 border-emerald-500/40 text-slate-400' : 'bg-emerald-50/70 border-emerald-300 text-slate-700'}`}>
                            <p className={`text-[10px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-800'}`}>
                              👉 <strong className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>Đổi / Đặt thêm sân khác:</strong>
                            </p>
                            <p className={`text-[9.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                              Nhấn vào sân khác trên bảng lịch, giờ bắt đầu sân mới sẽ <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>tự động nối tiếp</strong> giờ kết thúc của sân trước.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* --- B. KHỐI DỊCH VỤ / NƯỚC UỐNG ĐÃ CHỌN --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <div className="flex items-center justify-between px-0.5">
                        <span className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                          <Shirt className={`w-3.5 h-3.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} /> Dịch vụ ({selectedServices.length})
                        </span>
                        <span className={`text-xs font-mono font-black ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {totalServicePrice.toLocaleString('vi-VN')}đ
                        </span>
                      </div>

                      {selectedServices.length === 0 ? (
                        <div className={`p-2.5 rounded-xl border text-center text-[11px] flex items-center justify-center gap-1.5 ${isDarkMode ? 'bg-slate-900/60 border-slate-700/50 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600 font-medium'}`}>
                          <ShoppingBag className={`w-3.5 h-3.5 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`} />
                          <span>Chưa thêm dịch vụ (Bấm tab <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>Dịch vụ</strong> để chọn)</span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {selectedServices.map((item) => {
                            const initialMatch = loadedBookingState?.initialServices?.find((s: any) => s.id === item.id);
                            const paidQty = Number(initialMatch?.so_luong_da_tra ?? (isOrderFullyPaid ? initialMatch?.so_luong : 0) ?? 0);
                            const isPaidItem = paidQty > 0;
                            const isMinReached = Boolean(isPaidItem && item.so_luong <= paidQty);

                            return (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between p-2 rounded-xl border transition-colors ${isDarkMode ? 'bg-slate-900/90 border-slate-700/90 hover:border-emerald-500/40' : 'bg-slate-50 border-slate-200 hover:border-emerald-400 shadow-sm'}`}
                              >
                                <div className="overflow-hidden pr-2 flex-1">
                                  <div className={`font-bold truncate text-xs flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>
                                    <span>{item.ten_dich_vu}</span>
                                    {isPaidItem && (
                                      <span className={`text-[9px] px-1.5 py-0.2 rounded border font-mono font-bold ${isDarkMode ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-emerald-100 text-emerald-800 border-emerald-300'}`}>
                                        ✓ Đã trả {paidQty}
                                      </span>
                                    )}
                                  </div>
                                  <div className={`text-[10px] font-mono mt-0.5 flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>
                                    <span>{item.don_gia.toLocaleString('vi-VN')}đ/{item.don_vi}</span>
                                    <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>= {(item.don_gia * item.so_luong).toLocaleString('vi-VN')}đ</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {/* Nút giảm */}
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateServiceQuantity(item.id, -1)}
                                    disabled={isMinReached}
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-black border transition-all ${isMinReached ? 'opacity-30 cursor-not-allowed' : (isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm')}`}
                                    title={isMinReached ? 'Số lượng đã thanh toán, không thể giảm tiếp' : 'Giảm số lượng'}
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  {/* Số lượng */}
                                  <span className={`w-5 text-center font-black font-mono text-xs ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {item.so_luong}
                                  </span>
                                  {/* Nút tăng */}
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateServiceQuantity(item.id, 1)}
                                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-black cursor-pointer border active:scale-95 transition-all ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600' : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-300 shadow-sm'}`}
                                    title="Tăng số lượng"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  {/* Nút xóa */}
                                  {!isPaidItem && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveService(item.id)}
                                      className="text-slate-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer ml-0.5"
                                      title="Xóa dịch vụ này"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* --- C. THÔNG TIN KHÁCH HÀNG --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <span className={`text-[11px] font-bold uppercase tracking-wider block px-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-extrabold'}`}>
                        Khách hàng:
                      </span>
                      <div className="relative">
                        <User className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          disabled={Boolean(isOrderFullyPaid && loadedBookingState)}
                          placeholder="Tên khách hàng..."
                          className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 font-medium ${isDarkMode
                            ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500'
                            : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm'
                            } ${isOrderFullyPaid && loadedBookingState ? 'opacity-70 cursor-not-allowed' : ''}`}
                        />
                      </div>
                      <div className="relative">
                        <Phone className={`w-3.5 h-3.5 absolute left-2.5 top-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} />
                        <input
                          type="text"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          disabled={Boolean(isOrderFullyPaid && loadedBookingState)}
                          placeholder="Số điện thoại..."
                          className={`w-full pl-8 pr-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 font-medium font-mono ${isDarkMode
                            ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-500'
                            : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 shadow-sm'
                            } ${isOrderFullyPaid && loadedBookingState ? 'opacity-70 cursor-not-allowed' : ''}`}
                        />
                      </div>
                    </div>

                    {/* --- D. HÌNH THỨC THANH TOÁN (2 NÚT TO RÕ RÀNG: TIỀN MẶT & CHUYỂN KHOẢN) --- */}
                    <div className={`space-y-1.5 pt-1 border-t ${isDarkMode ? 'border-slate-700/60' : 'border-slate-200'}`}>
                      <div className={`flex items-center justify-between text-[11px] font-bold uppercase tracking-wider px-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Phương thức thanh toán:</span>
                        <span className={paymentMethod === 'TIEN_MAT' ? (isDarkMode ? 'text-emerald-400 font-black' : 'text-emerald-700 font-black') : 'text-blue-600 font-black'}>
                          {paymentMethod === 'TIEN_MAT' ? '💵 Tiền mặt' : '📱 Chuyển khoản QR'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {/* Nút Tiền mặt */}
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('TIEN_MAT')}
                          className={`py-2.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMethod === 'TIEN_MAT'
                            ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25 ring-2 ring-emerald-400 scale-[1.02]'
                            : isDarkMode
                              ? 'bg-slate-900/90 text-slate-300 border border-slate-700 hover:bg-slate-800 hover:text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 font-bold'
                            }`}
                        >
                          <Banknote className="w-4 h-4 shrink-0" />
                          <span>Tiền mặt</span>
                        </button>

                        {/* Nút Chuyển khoản */}
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('CHUYEN_KHOAN')}
                          className={`py-2.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${paymentMethod === 'CHUYEN_KHOAN'
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25 ring-2 ring-blue-400 scale-[1.02]'
                            : isDarkMode
                              ? 'bg-slate-900/90 text-slate-300 border border-slate-700 hover:bg-slate-800 hover:text-white'
                              : 'bg-slate-100 text-slate-700 border border-slate-300 hover:bg-slate-200 font-bold'
                            }`}
                          title="Thanh toán quét mã VietQR tự động"
                        >
                          <Smartphone className="w-4 h-4 shrink-0 text-cyan-300" />
                          <span>Chuyển khoản</span>
                        </button>
                      </div>
                    </div>

                  </div>

                  {/* 3. Footer Cột Phải: Tổng tiền & Nút Thao Tác (LƯU & THANH TOÁN / VÀO SÂN) */}
                  <div className={`pt-3 border-t space-y-2.5 shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                    <div className="space-y-1.5 text-xs">
                      <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Tiền sân:</span>
                        <div className="flex items-center gap-1.5">
                          {isOrderFullyPaid && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-md border ${isDarkMode ? 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' : 'text-emerald-800 bg-emerald-100 border-emerald-300'}`}>
                              ✓ Đã thanh toán
                            </span>
                          )}
                          <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{totalPitchPrice.toLocaleString('vi-VN')}đ</span>
                        </div>
                      </div>

                      <div className={`flex justify-between items-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>
                        <span>Tiền dịch vụ:</span>
                        <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{totalServicePrice.toLocaleString('vi-VN')}đ</span>
                      </div>

                      {appliedVoucher && discountAmount > 0 && (
                        <div className="flex justify-between items-center text-amber-500 font-bold bg-amber-500/10 px-2 py-1 rounded-lg">
                          <span className="flex items-center gap-1 text-[11px]">
                            <Tag className="w-3.5 h-3.5" /> Giảm giá ({appliedVoucher.ma_code}):
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black">-{discountAmount.toLocaleString('vi-VN')}đ</span>
                            <button
                              type="button"
                              onClick={handleRemoveVoucher}
                              className="text-rose-500 hover:text-rose-600 font-bold text-xs cursor-pointer ml-1"
                              title="Hủy áp dụng mã giảm giá"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      )}

                      <div className={`flex justify-between items-center font-bold pt-1 border-t ${isDarkMode ? 'border-slate-700/60 text-slate-300' : 'border-slate-200 text-slate-800'}`}>
                        <span>Tổng tiền hóa đơn:</span>
                        <span className={`font-mono font-black ${isDarkMode ? 'text-white' : 'text-slate-950 text-sm'}`}>{grandTotal.toLocaleString('vi-VN')}đ</span>
                      </div>

                      {/* Hiển thị số tiền đã trả rồi */}
                      {Number(loadedBookingState?.so_tien_da_tra || 0) > 0 && (
                        <div className={`flex justify-between items-center font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                          <span className="flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Tiền đã trả rồi:
                          </span>
                          <span className="font-mono font-black">
                            -{Number(loadedBookingState?.so_tien_da_tra).toLocaleString('vi-VN')}đ
                          </span>
                        </div>
                      )}

                      <div className={`flex justify-between items-center text-sm font-black pt-1.5 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                        <span className={`uppercase tracking-wider text-xs flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {isOrderFullyPaid
                            ? 'CẦN THANH TOÁN (DỊCH VỤ):'
                            : (Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? 'CẦN THANH TOÁN (CÒN LẠI):' : 'TỔNG TIỀN PHẢI TRẢ:')}
                        </span>
                        <span className={`font-mono text-lg font-black tracking-tight drop-shadow-md ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                          {amountDueToPay.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    </div>

                    {/* Nếu khách đã thanh toán đủ, chưa vào sân và không mua thêm dịch vụ mới -> Hiển thị nút VÀO SÂN */}
                    {isOrderFullyPaid && !hasAddedExtraServices && (!loadedBookingState || !loadedBookingState.da_vao_san) ? (
                      <div className="pt-1 space-y-1.5">
                        <button
                          type="button"
                          onClick={handleCheckInPitch}
                          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 active:scale-98 text-slate-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer ring-2 ring-emerald-400/50"
                          title="Khách đã thanh toán đủ -> Bấm để cho khách nhận sân và bắt đầu đá"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          <span>⚽ VÀO SÂN</span>
                        </button>
                        <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          ✓ Đơn đã thanh toán đủ 100%. Nhấn "VÀO SÂN" để bắt đầu trận đấu.
                        </p>
                      </div>
                    ) : (
                      /* Ngược lại (có dịch vụ phát sinh hoặc cọc 30%): Hiển thị LƯU & THANH TOÁN, và VÀO SÂN nếu chưa vào sân */
                      <div className="space-y-1.5 pt-0.5">
                        {hasAddedExtraServices && (
                          <div className={`text-[10px] text-center font-bold py-1 px-2 rounded-lg border flex items-center justify-center gap-1 ${isDarkMode ? 'text-amber-300 bg-amber-500/15 border-amber-500/30' : 'text-amber-900 bg-amber-50 border-amber-300'}`}>
                            <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                            <span>Có dịch vụ phát sinh thêm! Vui lòng lưu dịch vụ hoặc thanh toán.</span>
                          </div>
                        )}

                        {selectedPitches.length === 0 && selectedServices.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => handlePayOrder()}
                            className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer ring-2 ring-emerald-400/40"
                            title="Thanh toán đơn bán lẻ dịch vụ tại quầy"
                          >
                            <CreditCard className="w-4 h-4" />
                            <span>THANH TOÁN LẺ</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={handleSaveOrder}
                                className="w-full py-3 px-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-98 text-white font-black text-xs uppercase tracking-wider shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                title="Lưu dịch vụ vào đơn đặt sân (ca đặt vẫn ở danh sách Chờ vào sân)"
                              >
                                <Save className="w-4 h-4" />
                                <span>
                                  {hasAddedExtraServices || editingInvoiceId ? 'LƯU DỊCH VỤ' : 'LƯU'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handlePayOrder()}
                                className="w-full py-3 px-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                                title="Thanh toán số tiền tương ứng (chọn Tiền mặt hoặc Chuyển khoản QR)"
                              >
                                <CreditCard className="w-4 h-4" />
                                <span>
                                  {hasAddedExtraServices || editingInvoiceId ? 'THANH TOÁN' : 'THANH TOÁN'}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}

                        {Number(loadedBookingState?.so_tien_da_tra || 0) > 0 ? (
                          <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                            ℹ Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"LƯU DỊCH VỤ"</strong> để lưu vào ca đặt (ca đặt vẫn ở danh sách Chờ vào sân).
                          </p>
                        ) : (loadedBookingState && !isOrderFullyPaid) ? (
                          <p className={`text-[10px] text-center font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                            ℹ Đơn chưa thanh toán tiền sân. Nhấn <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"THANH TOÁN"</strong> để thu tiền khách ({amountDueToPay.toLocaleString('vi-VN')}đ) hoặc <strong className={isDarkMode ? 'text-white' : 'text-slate-900'}>"LƯU"</strong> để giữ ca đặt.
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>

                </aside>
              ) : (
                /* Nút mở rộng lại Cột Order khi đang thu gọn */
                <button
                  type="button"
                  onClick={() => {
                    setIsOrderSidebarCollapsed(false);
                    if (orderSidebarWidth < 280) setOrderSidebarWidth(370);
                  }}
                  className="hidden md:flex fixed right-0 top-1/2 -translate-y-1/2 z-40 py-4 px-2.5 rounded-l-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-2xl flex-col items-center gap-2.5 transition-all cursor-pointer border-y border-l border-emerald-400/50 animate-in slide-in-from-right duration-200 group"
                  title="Nhấn để mở rộng lại Cột Thông tin Order"
                >
                  <ChevronLeft className="w-5 h-5 animate-pulse group-hover:-translate-x-0.5 transition-transform" />
                  <span className="[writing-mode:vertical-lr] tracking-widest font-black uppercase text-[10px] text-slate-100">
                    Thông tin Order {selectedServices.length > 0 || selectedPitches.length > 0 ? `(${selectedServices.length + selectedPitches.length})` : ''}
                  </span>
                  <ShoppingBag className="w-4 h-4 text-emerald-200" />
                </button>
              )}

              {/* THANH ORDER NỔI TRÊN ĐIỆN THOẠI (< 768px) */}
              {!isMobileOrderOpen && (
                <div
                  className={`md:hidden fixed bottom-16 left-0 right-0 z-30 border-t px-3 py-2 flex items-center justify-between gap-2 shadow-2xl backdrop-blur-xl ${
                    isDarkMode ? 'bg-[#0f172a]/95 border-slate-800 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold flex items-center gap-1.5 truncate">
                      <ShoppingBag className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {selectedPitches.length} sân • {selectedServices.reduce((s, sv) => s + (sv.so_luong || 1), 0)} dịch vụ
                      </span>
                    </div>
                    <div className="text-xs font-black text-emerald-500 font-mono">
                      Tổng: {amountDueToPay.toLocaleString('vi-VN')}đ
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isOrderSidebarCollapsed) setIsOrderSidebarCollapsed(false);
                      setIsMobileOrderOpen(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md shrink-0 cursor-pointer"
                  >
                    Mở Order / Thanh toán
                  </button>
                </div>
              )}
            </>
          )}
    </>
  );
}
