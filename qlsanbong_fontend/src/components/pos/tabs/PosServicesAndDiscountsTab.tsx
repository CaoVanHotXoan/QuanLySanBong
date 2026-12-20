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

export default function PosServicesAndDiscountsTab({ ctx, activePosCoSo, isDiscountLockedByPkg }: { ctx: PosCtx; activePosCoSo: any; isDiscountLockedByPkg: boolean }) {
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
    </>
  );
}
