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

export default function PosDetailModals({ ctx }: { ctx: PosCtx }) {
  const {
    currentDate,
    setActiveTab,
    selectedSlotDetail,
    setSelectedSlotDetail,
    setCustomerName,
    setCustomerPhone,
    setCustomerSearchAlert,
    selectedCustomerForHistory,
    isCustomerHistoryModalOpen,
    setIsCustomerHistoryModalOpen,
    selectedInvoiceDetail,
    setSelectedInvoiceDetail,
    selectedHistoryOrder,
    setSelectedHistoryOrder,
    isExtendingModalOpen,
    setIsExtendingModalOpen,
    extendingBooking,
    extendMinutes,
    extendCheckResult,
    isCheckingExtend,
    selectedAlternativePitch,
    setSelectedAlternativePitch,
    extendPayNow,
    setExtendPayNow,
    extendPaymentMethod,
    setExtendPaymentMethod,
    isFinishMatchModalOpen,
    setIsFinishMatchModalOpen,
    matchToFinish,
    setMatchToFinish,
    isFinishingMatch,
    isConfirmVaoSanModalOpen,
    setIsConfirmVaoSanModalOpen,
    bookingToVaoSan,
    setBookingToVaoSan,
    isProcessingVaoSan,
    isDarkMode,
    formattedDateISO,
    formatVietnameseDate,
    customerHistoryList,
    handleSelectCustomerHistoryBookingToOrder,
    isBookingPaid,
    handleToggleSlotFromMatrix,
    handleConfirmVaoSan,
    handlePayOrder,
    handleChangeExtendMinutes,
    handleConfirmExtendSamePitch,
    handleConfirmSwitchPitch,
    handleConfirmFinishMatch
  } = ctx;

  return (
    <>
        {/* ==================== 3. MODAL CHI TIẾT SLOT LỊCH CŨ ==================== */}
        {selectedSlotDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center font-black text-xs">
                    <CalendarCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className={`font-black text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedSlotDetail.san.ten_san}</h3>
                    <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>{formatVietnameseDate(currentDate)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlotDetail(null)}
                  className={`p-1 rounded-lg cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="my-4 space-y-2.5 text-xs">
                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{selectedSlotDetail.slot.start} - {selectedSlotDetail.slot.end} ({selectedSlotDetail.slot.label})</strong>
                </div>

                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Trạng thái:</span>
                  {selectedSlotDetail.slotData?.trang_thai === 'DA_CHOT' ? (
                    <span className="px-2.5 py-0.5 rounded-full font-black text-rose-500 bg-rose-500/15 border border-rose-500/30">
                      ĐÃ ĐẶT SÂN
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
                      SÂN TRỐNG (KHẢ DỤNG)
                    </span>
                  )}
                </div>

                {selectedSlotDetail.slotData?.trang_thai === 'DA_CHOT' && (
                  <>
                    <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                      <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tên khách hàng:</span>
                      <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>{selectedSlotDetail.slotData.ten_khach_hang}</strong>
                    </div>
                    {selectedSlotDetail.slotData.so_dien_thoai && (
                      <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                        <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                        <strong className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{selectedSlotDetail.slotData.so_dien_thoai}</strong>
                      </div>
                    )}
                    {selectedSlotDetail.slotData.ma_don_dat && (
                      <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                        <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Mã đơn đặt:</span>
                        <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>#{selectedSlotDetail.slotData.ma_don_dat}</strong>
                      </div>
                    )}
                  </>
                )}

                <div className={`flex items-center justify-between p-2.5 rounded-xl border ${isDarkMode ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Đơn giá áp dụng:</span>
                  <span className={`font-bold font-mono ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>
                    {Number(selectedSlotDetail.san.don_gia_phut * 30).toLocaleString('vi-VN')}đ / 30 phút
                  </span>
                </div>
              </div>

              <div className={`flex items-center gap-2 pt-2 border-t ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => setSelectedSlotDetail(null)}
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs cursor-pointer border ${isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-300 hover:bg-slate-200 text-slate-800'}`}
                >
                  Đóng
                </button>
                {selectedSlotDetail.slotData?.trang_thai !== 'DA_CHOT' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleSlotFromMatrix(selectedSlotDetail.san, selectedSlotDetail.slot, selectedSlotDetail.slotData);
                      setSelectedSlotDetail(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/25 cursor-pointer"
                  >
                    + Chọn Vào Giỏ POS
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== 4. MODAL CHI TIẾT & XÁC NHẬN THANH TOÁN (SLIDE-IN FROM RIGHT) ==================== */}
        {selectedInvoiceDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/75 backdrop-blur-md animate-[fadeIn_0.2s_ease-out]">
            {/* Định nghĩa Keyframes trực tiếp trong thẻ <style> (Không cần cấu hình tailwind.config.js) */}
            <style>{`
              @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0.8; }
                to { transform: translateX(0); opacity: 1; }
              }
              @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
            `}</style>

            {/* Khung Drawer trượt từ mép phải màn hình vào */}
            <div className="h-full w-full max-w-md sm:max-w-lg bg-[#0f172a] text-white p-6 shadow-2xl border-l border-slate-700 flex flex-col justify-between overflow-y-auto animate-[slideInRight_0.3s_ease-out_forwards]">

              <div>
                {/* Header Modal */}
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center font-black">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-black text-base leading-tight">Chi Tiết Hóa Đơn #{selectedInvoiceDetail.ma_don_dat}</h3>
                      <p className="text-[11px] text-slate-400">Ngày tạo: {new Date(selectedInvoiceDetail.ngay_tao).toLocaleString('vi-VN')}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedInvoiceDetail(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Nội dung chi tiết đơn */}
                <div className="my-4 space-y-2.5 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Khách hàng:</span>
                      <strong className="text-white font-bold">{selectedInvoiceDetail.ten_khach_hang}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Số điện thoại:</span>
                      <strong className="text-emerald-400 font-mono">{selectedInvoiceDetail.so_dien_thoai}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sân đặt:</span>
                      <strong className="text-white">{selectedInvoiceDetail.ten_san}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Khung giờ đá:</span>
                      <strong className="text-amber-400 font-mono">{selectedInvoiceDetail.gio_bat_dau} - {selectedInvoiceDetail.gio_ket_thuc} ({formatDateDMY(selectedInvoiceDetail.ngay_da_dmy || selectedInvoiceDetail.ngay_da)})</strong>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">Dịch Vụ Khách Đã Gọi:</h4>
                    {selectedInvoiceDetail.dich_vu.length === 0 ? (
                      <div className="p-3.5 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-slate-500 italic">
                        Chưa có dịch vụ nào được gọi.
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-slate-800 overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-900 border-b border-slate-800 text-slate-400">
                            <tr>
                              <th className="p-2.5">Tên món</th>
                              <th className="p-2.5 text-center">SL</th>
                              <th className="p-2.5 text-right">Đơn giá</th>
                              <th className="p-2.5 text-right">Thành tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60">
                            {selectedInvoiceDetail.dich_vu.map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/40">
                                <td className="p-2.5 font-bold text-white">{item.ten_dich_vu}</td>
                                <td className="p-2.5 text-center font-mono font-bold text-emerald-400">x{item.so_luong}</td>
                                <td className="p-2.5 text-right font-mono text-slate-300">{item.don_gia.toLocaleString('vi-VN')}đ</td>
                                <td className="p-2.5 text-right font-mono font-bold text-emerald-400">{item.thanh_tien.toLocaleString('vi-VN')}đ</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between text-sm">
                    <span className="font-black text-slate-300">TỔNG TIỀN THANH TOÁN:</span>
                    <span className="font-black text-emerald-400 font-mono text-lg">{selectedInvoiceDetail.tong_tien.toLocaleString('vi-VN')} VNĐ</span>
                  </div>
                </div>
              </div>

              {/* Footer Nút Thao Tác */}
              <div className="pt-4 border-t border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePayOrder(selectedInvoiceDetail)}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>THANH TOÁN</span>
                </button>
              </div>

            </div>
          </div>
        )}

        {/* ==================== 6. MODAL CHI TIẾT HÓA ĐƠN LỊCH SỬ (READ-ONLY) ==================== */}
        {selectedHistoryOrder && (() => {
          const soTienDaTra = Number(selectedHistoryOrder.so_tien_da_tra || selectedHistoryOrder.tien_coc_da_tra || 0);
          const orderTotal = Number(selectedHistoryOrder.tong_tien || selectedHistoryOrder.tien_san || 0);
          const rawStatus = (selectedHistoryOrder.trang_thai || '').toUpperCase().replace(/\s+/g, '_');
          const isCancelled = rawStatus.includes('HUY');
          const isPaid = (orderTotal > 0 && soTienDaTra >= orderTotal) ||
            rawStatus.includes('DA_THANH_TOAN') ||
            rawStatus === 'HOAN_THANH' ||
            rawStatus.includes('ĐÃ_THANH_TOÁN');
          const isDeposit = !isPaid && (
            (soTienDaTra > 0 && soTienDaTra < orderTotal) ||
            rawStatus.includes('COC') ||
            rawStatus.includes('CỌC')
          );

          const tienDaNhan = soTienDaTra > 0 ? soTienDaTra : (isPaid ? orderTotal : 0);
          const tienConThieu = Math.max(0, orderTotal - tienDaNhan);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
              <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 text-white p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 select-none">

                {/* Header Modal */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-black">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-white">
                        Chi tiết Hóa đơn #{selectedHistoryOrder.ma_don_dat || selectedHistoryOrder.id}
                      </h3>
                      {isCancelled ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30">
                          ✕ ĐÃ HỦY
                        </span>
                      ) : isPaid ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          ✓ ĐÃ THANH TOÁN
                        </span>
                      ) : isDeposit ? (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-500/20 text-sky-400 border border-sky-500/30">
                          💳 ĐÃ CỌC
                        </span>
                      ) : (
                        <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 text-amber-400 border border-amber-500/30">
                          CHƯA THANH TOÁN
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryOrder(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Nội dung thông tin (Read-only) */}
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1 text-xs">

                  {/* Thông tin Khách hàng & Ngày giờ */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-400" /> Khách hàng:
                      </span>
                      <strong className="text-white font-bold text-sm">
                        {selectedHistoryOrder.ten_khach_hang || 'Khách vãng lai'}
                      </strong>
                    </div>
                    {selectedHistoryOrder.so_dien_thoai && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-400" /> Số điện thoại:
                        </span>
                        <strong className="text-emerald-400 font-mono">
                          {selectedHistoryOrder.so_dien_thoai}
                        </strong>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <CalendarCheck className="w-3.5 h-3.5 text-emerald-400" /> Ngày đá:
                      </span>
                      <strong className="text-slate-200 font-mono">
                        {formatDateDMY(selectedHistoryOrder.ngay_da_dmy || selectedHistoryOrder.ngay_da) || formatDateDMY(formattedDateISO)}
                      </strong>
                    </div>
                  </div>

                  {/* Thông tin Sân bóng */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                    <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                      <LandPlot className="w-3.5 h-3.5 text-emerald-400" /> Sân bóng đặt
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <div className="font-bold text-white text-sm">
                          {selectedHistoryOrder.ten_san || 'Sân bóng'}
                        </div>
                        <div className="text-slate-400 text-[11px] font-mono mt-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-400" />
                          Ca đá: {selectedHistoryOrder.gio_bat_dau?.substring(0, 5)} - {selectedHistoryOrder.gio_ket_thuc?.substring(0, 5)}
                        </div>
                      </div>
                      <span className="text-emerald-400 font-mono font-bold text-sm">
                        {selectedHistoryOrder.tien_san ? Number(selectedHistoryOrder.tien_san).toLocaleString('vi-VN') + 'đ' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Thông tin Dịch vụ đã dùng (nếu có) */}
                  {selectedHistoryOrder.dich_vu && selectedHistoryOrder.dich_vu.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
                      <div className="font-bold text-slate-400 uppercase tracking-wider text-[10px] flex items-center gap-1">
                        <Shirt className="w-3.5 h-3.5 text-emerald-400" /> Dịch vụ đi kèm ({selectedHistoryOrder.dich_vu.length})
                      </div>
                      <div className="divide-y divide-slate-800/80">
                        {selectedHistoryOrder.dich_vu.map((dv: any, idx: number) => (
                          <div key={dv.id || idx} className="py-2 flex items-center justify-between text-xs">
                            <div>
                              <div className="font-bold text-white">{dv.ten_dich_vu}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {dv.don_gia?.toLocaleString('vi-VN')}đ × {dv.so_luong}
                              </div>
                            </div>
                            <span className="text-emerald-400 font-mono font-bold">
                              {(dv.thanh_tien || dv.don_gia * dv.so_luong).toLocaleString('vi-VN')}đ
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Chi tiết thanh toán */}
                  <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-slate-300 text-xs">TỔNG TIỀN ĐƠN:</span>
                      <span className="font-black text-amber-400 font-mono text-base">
                        {orderTotal.toLocaleString('vi-VN')} VNĐ
                      </span>
                    </div>
                    {tienDaNhan > 0 && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-400">Số tiền đã trả:</span>
                        <span className="font-bold text-emerald-400 font-mono">
                          {tienDaNhan.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    )}
                    {tienConThieu > 0 && !isCancelled && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-rose-400">Còn lại chưa thanh toán:</span>
                        <span className="font-bold text-rose-400 font-mono">
                          {tienConThieu.toLocaleString('vi-VN')} VNĐ
                        </span>
                      </div>
                    )}
                    {isPaid && (
                      <div className="text-[11px] text-emerald-400 font-bold text-right pt-0.5">
                        ✓ Đã thanh toán đầy đủ
                      </div>
                    )}
                    {isCancelled && (
                      <div className="text-[11px] text-rose-400 font-bold text-right pt-0.5">
                        ✕ Đơn đặt đã bị hủy
                      </div>
                    )}
                  </div>

                </div>

                {/* Footer */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedHistoryOrder(null)}
                    className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition-all cursor-pointer shadow-sm"
                  >
                    ĐÓNG
                  </button>
                </div>

              </div>
            </div>
          );
        })()}

        {/* ==================== 7. MODAL LỊCH SỬ ĐẶT SÂN CỦA KHÁCH HÀNG (KHI TÌM KIẾM/CHỌN GỢI Ý) ==================== */}
        {isCustomerHistoryModalOpen && selectedCustomerForHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-[#0f172a] text-white p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">

              {/* Header Modal */}
              <div className="flex items-start justify-between pb-3.5 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-black text-lg shadow-lg shadow-emerald-500/20 shrink-0">
                    {selectedCustomerForHistory.anh_dai_dien ? (
                      <img
                        src={selectedCustomerForHistory.anh_dai_dien}
                        alt={selectedCustomerForHistory.ho_ten}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                          const next = e.currentTarget.nextElementSibling;
                          if (next) (next as HTMLElement).style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <span className={`${selectedCustomerForHistory.anh_dai_dien ? 'hidden' : 'flex'} w-full h-full items-center justify-center`}>
                      {selectedCustomerForHistory.ho_ten?.charAt(0)?.toUpperCase() || <User className="w-6 h-6" />}
                    </span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                        Lịch Sử Đặt Sân: {selectedCustomerForHistory.ho_ten}
                      </h3>
                      {selectedCustomerForHistory.vai_tro && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                          {selectedCustomerForHistory.vai_tro}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                      {selectedCustomerForHistory.so_dien_thoai ? (
                        <span className="font-mono text-emerald-400 flex items-center gap-1 font-bold">
                          <Phone className="w-3 h-3" />
                          {selectedCustomerForHistory.so_dien_thoai}
                        </span>
                      ) : (
                        <span className="italic text-slate-500 text-[11px]">Chưa có số điện thoại</span>
                      )}
                      <span>•</span>
                      <span>Tổng cộng: <strong className="text-amber-400 font-bold">{customerHistoryList.length}</strong> đơn đặt</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsCustomerHistoryModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Đóng modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Danh sách các đơn đặt của khách hàng */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {customerHistoryList.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 text-center space-y-3">
                    <CalendarCheck className="w-12 h-12 text-slate-500 mx-auto opacity-50" />
                    <div>
                      <h4 className="font-bold text-white text-sm">Chưa có lịch sử đặt sân trước đây</h4>
                      <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                        Khách hàng <strong>{selectedCustomerForHistory.ho_ten}</strong> chưa có dữ liệu đơn đặt nào trong hệ thống.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerName(selectedCustomerForHistory.ho_ten);
                        setCustomerPhone(selectedCustomerForHistory.so_dien_thoai || '');
                        setIsCustomerHistoryModalOpen(false);
                        setActiveTab('home');
                        setCustomerSearchAlert(`✓ Đã điền thông tin khách hàng ${selectedCustomerForHistory.ho_ten} vào Order!`);
                        setTimeout(() => setCustomerSearchAlert(null), 3500);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Bắt đầu tạo đơn mới cho khách này</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Chọn một đơn/ca đá bên dưới để tự động điền thông tin vào Order POS:</span>
                    </p>

                    {customerHistoryList.map((item, idx) => {
                      const isExpired = isBookingExpired(item);
                      const isPaid = (
                        item.trang_thai === 'Đã thanh toán' ||
                        item.trang_thai === 'DA_CHOT' ||
                        item.trang_thai === 'Đã chốt'
                      );
                      const isPending = (
                        item.trang_thai === 'Chờ thanh toán' ||
                        item.trang_thai === 'CHO_XAC_NHAN'
                      );

                      return (
                        <div
                          key={item.id || item.ma_don_dat || idx}
                          onClick={!isExpired ? () => handleSelectCustomerHistoryBookingToOrder(item) : undefined}
                          className={`p-4 rounded-2xl border transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm ${isExpired
                            ? 'bg-slate-950/60 border-slate-800/80 opacity-60 cursor-not-allowed'
                            : 'border-slate-800 bg-slate-900/80 hover:bg-slate-850 hover:border-emerald-500/60 cursor-pointer group'
                            }`}
                        >
                          <div className="space-y-1.5 overflow-hidden">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`font-extrabold text-sm ${isExpired ? 'text-slate-400' : 'text-white group-hover:text-emerald-300 transition-colors'}`}>
                                {item.ten_san || 'Sân bóng'}
                              </span>
                              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                #{item.ma_don_dat || item.id || idx + 1}
                              </span>

                              {isExpired ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-rose-400" /> Đã qua giờ / Hết hạn
                                </span>
                              ) : isPaid ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" /> Đã thanh toán
                                </span>
                              ) : isPending ? (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> Chờ thanh toán
                                </span>
                              ) : (
                                <span className="text-[10px] px-2 py-0.2 rounded-full font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                  {item.trang_thai || 'Đang xử lý'}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                              <span className={`flex items-center gap-1 font-mono ${isExpired ? 'text-slate-500 line-through' : 'text-slate-300'}`}>
                                <CalendarIcon className="w-3 h-3 text-emerald-400" />
                                {formatDateDMY(item.ngay_da_dmy || item.ngay_da) || formatDateDMY(formattedDateISO)}
                              </span>
                              <span className={`flex items-center gap-1 font-mono font-bold ${isExpired ? 'text-slate-500 line-through' : 'text-emerald-400'}`}>
                                <Clock className="w-3 h-3" />
                                {item.gio_bat_dau?.substring(0, 5)} - {item.gio_ket_thuc?.substring(0, 5)}
                              </span>
                            </div>

                            {/* Dịch vụ nếu có */}
                            {item.dich_vu && item.dich_vu.length > 0 && (
                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 flex-wrap pt-0.5">
                                <Shirt className="w-3 h-3 text-emerald-400 shrink-0" />
                                <span>Dịch vụ:</span>
                                {item.dich_vu.map((dv: any, dvIdx: number) => (
                                  <span key={dvIdx} className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
                                    {dv.ten_dich_vu} (x{dv.so_luong})
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-800">
                            <div className="text-right">
                              <div className="text-[10px] text-slate-400">Tổng tiền:</div>
                              <div className={`text-sm sm:text-base font-black font-mono leading-tight ${isExpired ? 'text-slate-500' : 'text-amber-400'}`}>
                                {Number(item.tong_tien || item.tien_san || 0).toLocaleString('vi-VN')} VNĐ
                              </div>
                            </div>

                            {isExpired ? (
                              <button
                                type="button"
                                disabled
                                className="px-3 py-1.5 rounded-xl bg-slate-800/80 text-slate-500 font-bold text-xs border border-slate-700/60 cursor-not-allowed flex items-center gap-1"
                              >
                                <span>⌛ Đã hết hạn</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectCustomerHistoryBookingToOrder(item);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <span>⚡ Điền vào Order</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer Modal */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setCustomerName(selectedCustomerForHistory.ho_ten);
                    setCustomerPhone(selectedCustomerForHistory.so_dien_thoai || '');
                    setIsCustomerHistoryModalOpen(false);
                    setActiveTab('home');
                    setCustomerSearchAlert(`✓ Đã điền thông tin khách hàng ${selectedCustomerForHistory.ho_ten} vào Order!`);
                    setTimeout(() => setCustomerSearchAlert(null), 3500);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tạo đơn mới với khách này</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCustomerHistoryModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 transition-all cursor-pointer"
                >
                  ĐÓNG
                </button>
              </div>

            </div>
          </div>
        )}




        {/* ==================== MODAL XÁC NHẬN CHO KHÁCH VÀO SÂN ==================== */}
        {isConfirmVaoSanModalOpen && bookingToVaoSan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center gap-3 pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center justify-center font-black shrink-0 shadow-inner">
                  <LandPlot className="w-6 h-6 text-emerald-500" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Xác Nhận Cho Khách Vào Sân</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Đưa đơn đặt vào danh sách Sân đang đá trực tiếp</p>
                </div>
              </div>

              {/* Thông tin đơn đặt */}
              <div className={`my-4 p-4 rounded-2xl border space-y-2.5 text-xs ${isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Mã đơn đặt:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>#{bookingToVaoSan.ma_don_dat || bookingToVaoSan.id}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng:</span>
                  <strong className={`font-bold text-sm ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{bookingToVaoSan.ten_san || 'Sân bóng'}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ đá:</span>
                  <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{(bookingToVaoSan.gio_bat_dau || '').substring(0, 5)} - {(bookingToVaoSan.gio_ket_thuc || '').substring(0, 5)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                  <strong className={`${isDarkMode ? 'text-white' : 'text-slate-900 font-black'}`}>{bookingToVaoSan.ten_khach_hang || 'Khách đặt sân'}</strong>
                </div>
                {bookingToVaoSan.so_dien_thoai && (
                  <div className="flex items-center justify-between">
                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{bookingToVaoSan.so_dien_thoai}</span>
                  </div>
                )}
                <div className={`flex items-center justify-between pt-2 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-300'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Thanh toán:</span>
                  {isBookingPaid(bookingToVaoSan) ? (
                    <span className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>✓ Đã thanh toán ({Number(bookingToVaoSan.tong_tien || 0).toLocaleString('vi-VN')} đ)</span>
                  ) : (
                    <span className={`font-bold font-mono ${isDarkMode ? 'text-rose-400' : 'text-rose-600 font-black'}`}>
                      Chưa thanh toán: {Math.max(0, Number(bookingToVaoSan.tong_tien || 0) - Number(bookingToVaoSan.so_tien_da_tra || 0)).toLocaleString('vi-VN')} đ
                    </span>
                  )}
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed mb-5 ${isDarkMode ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-50 border-blue-300 text-blue-950 font-semibold shadow-sm'}`}>
                ⚽ <strong>Xác nhận:</strong> Bạn có đồng ý cho khách nhận sân và bắt đầu tính giờ thi đấu không? Đơn này sẽ xuất hiện tại mục <strong>Sân đang đá</strong>.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirmVaoSanModalOpen(false);
                    setBookingToVaoSan(null);
                  }}
                  disabled={isProcessingVaoSan}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300'}`}
                >
                  Hủy bỏ
                </button>

                <button
                  type="button"
                  onClick={handleConfirmVaoSan}
                  disabled={isProcessingVaoSan}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingVaoSan ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đồng ý Vào Sân</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 5.6 MODAL XÁC NHẬN KẾT THÚC TRẬN ĐẤU & GIẢI PHÓNG SÂN ==================== */}
        {isFinishMatchModalOpen && matchToFinish && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center gap-3 pb-3 border-b ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center font-black shrink-0 shadow-inner">
                  <CheckCircle2 className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Xác Nhận Kết Thúc Trận Đấu</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>Giải phóng sân và mở lại các ô thời gian trên lịch</p>
                </div>
              </div>

              {/* Thông tin trận đấu */}
              <div className={`my-4 p-4 rounded-2xl border space-y-2.5 text-xs ${isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng:</span>
                  <strong className={`font-bold text-sm ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{matchToFinish.san?.ten_san || 'Sân bóng'}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ đá:</span>
                  <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{matchToFinish.gio_bat_dau} - {matchToFinish.gio_ket_thuc}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                  <strong className={`${isDarkMode ? 'text-white' : 'text-slate-950 font-black'}`}>{matchToFinish.ten_khach_hang || 'Khách lẻ quầy'}</strong>
                </div>
                {matchToFinish.so_dien_thoai && (
                  <div className="flex items-center justify-between">
                    <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Số điện thoại:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{matchToFinish.so_dien_thoai}</span>
                  </div>
                )}
                <div className={`flex items-center justify-between pt-2 border-t ${isDarkMode ? 'border-slate-800/80' : 'border-slate-300'}`}>
                  <span className={`${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Tổng tiền đơn:</span>
                  <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-600 font-black'}`}>
                    {(Number(matchToFinish.tong_tien || matchToFinish.booking?.tong_tien || 0)).toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              </div>

              <div className={`p-3 rounded-xl border text-[11px] leading-relaxed mb-5 ${isDarkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-950 font-semibold shadow-sm'}`}>
                ⚠️ <strong>Lưu ý:</strong> Khi xác nhận kết thúc, trận đấu này sẽ hoàn tất và các ô thời gian của sân sẽ được tự động mở lại trạng thái <strong>TRỐNG</strong> trên lịch để đón lượt khách tiếp theo.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsFinishMatchModalOpen(false);
                    setMatchToFinish(null);
                  }}
                  disabled={isFinishingMatch}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-xs transition-all cursor-pointer disabled:opacity-50 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300'}`}
                >
                  Hủy bỏ
                </button>

                <button
                  type="button"
                  onClick={handleConfirmFinishMatch}
                  disabled={isFinishingMatch}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-98 text-white font-black text-xs shadow-lg shadow-rose-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isFinishingMatch ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đồng ý Kết Thúc</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* ==================== 5.5 MODAL GIA HẠN THỜI GIAN ĐÁ HOẶC ĐỔI SÂN ==================== */}
        {isExtendingModalOpen && extendingBooking && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div className={`w-full max-w-xl rounded-3xl border p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col ${isDarkMode ? 'bg-[#0f172a] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
              {/* Header Modal */}
              <div className={`flex items-center justify-between pb-3 border-b shrink-0 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/30">
                    <Clock className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <h3 className={`font-extrabold text-base ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Gia Hạn / Đổi Sân Đá Tiếp</h3>
                    <p className={`text-[11px] font-bold ${isDarkMode ? 'text-amber-400' : 'text-amber-700'}`}>
                      {extendingBooking.ten_san || 'Sân đang đá'} • {extendingBooking.ten_khach_hang}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExtendingModalOpen(false)}
                  className={`p-1.5 rounded-xl transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-900'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body Modal */}
              <div className="flex-1 overflow-y-auto my-4 space-y-4 pr-1 custom-scrollbar text-xs">
                {/* 1. Thông tin giờ đá hiện tại */}
                <div className={`p-3.5 rounded-2xl border grid grid-cols-2 sm:grid-cols-3 gap-3 ${isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100/90 border-slate-300 shadow-sm'}`}>
                  <div>
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Sân bóng hiện tại:</span>
                    <strong className={`text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{extendingBooking.ten_san}</strong>
                  </div>
                  <div>
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khách hàng:</span>
                    <strong className={`font-bold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700 font-black'}`}>{extendingBooking.ten_khach_hang}</strong>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <span className={`block text-[10.5px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Khung giờ hiện tại:</span>
                    <strong className={`font-mono font-bold ${isDarkMode ? 'text-amber-300' : 'text-amber-700 font-black'}`}>
                      {extendingBooking.gio_bat_dau?.slice(0, 5)} - {extendingBooking.gio_ket_thuc?.slice(0, 5)}
                    </strong>
                  </div>
                </div>

                {/* 2. Chọn số phút muốn đá thêm */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      <Clock className="w-3.5 h-3.5 text-amber-500" /> Chọn thời gian muốn đá thêm:
                    </span>
                    <span className="text-amber-500 dark:text-amber-400 font-mono font-black text-sm">+{extendMinutes} phút</span>
                  </div>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[15, 30, 45, 60, 90].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => handleChangeExtendMinutes(mins)}
                        className={`py-2 px-1 rounded-xl font-bold text-xs transition-all cursor-pointer text-center ${extendMinutes === mins
                          ? 'bg-amber-500 text-slate-950 font-black shadow-lg shadow-amber-500/25 ring-2 ring-amber-400 scale-[1.03]'
                          : isDarkMode
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold'
                          }`}
                      >
                        +{mins}p
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Tình trạng kiểm tra lịch */}
                {isCheckingExtend ? (
                  <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
                    <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-slate-400 text-xs font-medium">Đang kiểm tra lịch trống của sân và các sân khác...</p>
                  </div>
                ) : extendCheckResult ? (
                  <div className="space-y-3">
                    {/* TRƯỜNG HỢP 1: SÂN NÀY CÒN TRỐNG LỊCH -> CHO PHÉP GIA HẠN TẠI CHỖ */}
                    {extendCheckResult.co_the_gia_han === 1 ? (
                      <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/50 space-y-3">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-extrabold text-sm text-emerald-300">
                              ✓ Sân {extendingBooking.ten_san} hoàn toàn trống lịch!
                            </h4>
                            <p className="text-slate-300 text-xs mt-0.5 leading-relaxed">
                              Khách có thể tiếp tục thi đấu trực tiếp trên sân này đến{' '}
                              <strong className="text-white font-mono">{extendCheckResult.gio_ket_thuc_moi}</strong>.
                            </p>
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/20 flex items-center justify-between">
                          <span className="text-slate-400">Tiền sân thêm ({extendMinutes} phút):</span>
                          <span className="text-emerald-400 font-mono font-black text-sm">
                            +{Number(extendCheckResult.tien_san_them || 0).toLocaleString('vi-VN')} VNĐ
                          </span>
                        </div>

                        {/* Tùy chọn thanh toán */}
                        <div className="space-y-2 pt-1 border-t border-emerald-500/20">
                          <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={extendPayNow}
                              onChange={(e) => setExtendPayNow(e.target.checked)}
                              className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                            />
                            <span>Khách muốn thanh toán luôn số tiền giờ đá thêm này</span>
                          </label>

                          {extendPayNow && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setExtendPaymentMethod('TIEN_MAT')}
                                className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'TIEN_MAT'
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md ring-2 ring-emerald-400'
                                  : 'bg-slate-900 text-slate-300 border border-slate-700'
                                  }`}
                              >
                                <Banknote className="w-3.5 h-3.5" />
                                <span>Tiền mặt</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setExtendPaymentMethod('CHUYEN_KHOAN')}
                                className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'CHUYEN_KHOAN'
                                  ? 'bg-blue-600 text-white font-black shadow-md ring-2 ring-blue-400'
                                  : 'bg-slate-900 text-slate-300 border border-slate-700'
                                  }`}
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                                <span>Chuyển khoản QR</span>
                              </button>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleConfirmExtendSamePitch}
                          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>⚽ Xác Nhận Gia Hạn Thêm {extendMinutes} Phút (Sân Này)</span>
                        </button>
                      </div>
                    ) : (
                      /* TRƯỜNG HỢP 2: SÂN NÀY BỊ TRÙNG LỊCH -> YÊU CẦU ĐỔI SANG SÂN KHÁC */
                      <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/50 space-y-3">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-extrabold text-sm text-rose-300">
                              ⚠️ Sân {extendingBooking.ten_san} đã có người đặt lúc {extendCheckResult.trung_luc}!
                            </h4>
                            <p className="text-slate-300 text-xs mt-0.5 leading-relaxed">
                              Không thể gia hạn trực tiếp trên sân này. Vui lòng chuyển khách sang sân khác còn trống để đá tiếp ({extendCheckResult.gio_ket_thuc_cu} - {extendCheckResult.gio_ket_thuc_moi}).
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 pt-1 border-t border-rose-500/20">
                          <span className="font-bold text-slate-300 uppercase tracking-wider text-[11px] block">
                            Danh sách sân khác còn trống trong khung giờ này:
                          </span>

                          {!extendCheckResult.san_thay_the || extendCheckResult.san_thay_the.length === 0 ? (
                            <div className="p-3 rounded-xl bg-slate-900/80 text-center text-slate-400">
                              Rất tiếc! Hiện không có sân nào khác còn trống trong khung giờ này.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {extendCheckResult.san_thay_the.map((pitch: any) => {
                                const isSelected = selectedAlternativePitch?.ma_san === pitch.ma_san;
                                return (
                                  <div
                                    key={pitch.ma_san}
                                    onClick={() => setSelectedAlternativePitch(pitch)}
                                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${isSelected
                                      ? 'bg-blue-950/70 border-blue-400 ring-2 ring-blue-500 shadow-md'
                                      : 'bg-slate-900/90 border-slate-700/80 hover:border-slate-500'
                                      }`}
                                  >
                                    <div className="flex items-center gap-2.5">
                                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${isSelected ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                                        }`}>
                                        <LandPlot className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="font-black text-white text-xs">{pitch.ten_san}</div>
                                        <div className="text-[10.5px] text-slate-400">{pitch.ten_loai || 'Sân bóng'} • {Number(pitch.gia_co_ban).toLocaleString('vi-VN')}đ/h</div>
                                      </div>
                                    </div>

                                    <div className="text-right">
                                      <div className="text-emerald-400 font-mono font-black text-xs">
                                        +{Number(pitch.tien_san_du_kien || 0).toLocaleString('vi-VN')}đ
                                      </div>
                                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${isSelected ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-400'
                                        }`}>
                                        {isSelected ? '✓ Đã chọn sân này' : 'Bấm để chọn'}
                                      </span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {selectedAlternativePitch && (
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            {/* Tùy chọn thanh toán */}
                            <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-300">
                              <input
                                type="checkbox"
                                checked={extendPayNow}
                                onChange={(e) => setExtendPayNow(e.target.checked)}
                                className="rounded border-slate-700 bg-slate-900 text-emerald-500 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                              />
                              <span>Khách thanh toán luôn tiền sân mới (Ngược lại: thanh toán sau khi đá xong)</span>
                            </label>

                            {extendPayNow && (
                              <div className="grid grid-cols-2 gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setExtendPaymentMethod('TIEN_MAT')}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'TIEN_MAT'
                                    ? 'bg-emerald-500 text-slate-950 font-black shadow-md ring-2 ring-emerald-400'
                                    : 'bg-slate-900 text-slate-300 border border-slate-700'
                                    }`}
                                >
                                  <Banknote className="w-3.5 h-3.5" />
                                  <span>Tiền mặt</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setExtendPaymentMethod('CHUYEN_KHOAN')}
                                  className={`py-2 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${extendPaymentMethod === 'CHUYEN_KHOAN'
                                    ? 'bg-blue-600 text-white font-black shadow-md ring-2 ring-blue-400'
                                    : 'bg-slate-900 text-slate-300 border border-slate-700'
                                    }`}
                                >
                                  <Smartphone className="w-3.5 h-3.5" />
                                  <span>Chuyển khoản QR</span>
                                </button>
                              </div>
                            )}

                            <button
                              type="button"
                              onClick={handleConfirmSwitchPitch}
                              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                              <span>🔄 Chuyển Khách Sang {selectedAlternativePitch.ten_san} Đá Tiếp (Tạo Đơn Mới)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Footer Modal */}
              <div className="pt-3 border-t border-slate-700 flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsExtendingModalOpen(false)}
                  className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition-all cursor-pointer"
                >
                  HỦY BỎ
                </button>
              </div>
            </div>
          </div>
        )}
    </>
  );
}
