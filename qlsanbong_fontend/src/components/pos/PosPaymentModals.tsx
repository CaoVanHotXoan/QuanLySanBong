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

export default function PosPaymentModals({ ctx }: { ctx: PosCtx }) {
  const {
    customerName,
    customerPhone,
    setPaymentMethod,
    isCashCalculatorModalOpen,
    setIsCashCalculatorModalOpen,
    cashAmountDue,
    cashReceivedInput,
    isQRPaymentModalOpen,
    setIsQRPaymentModalOpen,
    qrAmountDue,
    qrTransferContent,
    qrImageData,
    qrBankInfo,
    pendingQRPaymentInvoice,
    pendingQRPaymentAction,
    setPendingQRPaymentAction,
    qrOrderDetails,
    isDarkMode,
    handleNumpadPress,
    handleConfirmCashPayment,
    handleCopyText,
    handleDownloadQRCode,
    handleConfirmQRPayment,
    handlePayOrder
  } = ctx;

  return (
    <>
      {/* ========================================================================= */}
      {/* MODAL MÁY TÍNH TIỀN MẶT & TÍNH TIỀN THỪA (CASH CALCULATOR) */}
      {/* ========================================================================= */}
      {isCashCalculatorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/40 shadow-2xl shadow-emerald-950/50 overflow-hidden flex flex-col">

            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-white text-base">Thanh Toán Tiền Mặt</h3>
                  <p className="text-[11px] text-slate-400">Nhập tiền khách đưa để tự động tính tiền thừa thối lại</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCashCalculatorModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 CỘT: TIỀN ĐÃ NHẬN - TIỀN CẦN TRẢ - TIỀN THỪA */}
            <div className="p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                {/* Cột 1: Tiền đã nhận */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-emerald-500/40 text-center flex flex-col justify-between shadow-inner">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền đã nhận</span>
                  <div className="text-base sm:text-lg font-mono font-black text-emerald-400 my-1 truncate">
                    {Number(cashReceivedInput || 0).toLocaleString('vi-VN')} <span className="text-[10px]">đ</span>
                  </div>
                  <span className="text-[9px] text-slate-500">Khách đưa</span>
                </div>

                {/* Cột 2: Tiền cần trả */}
                <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 text-center flex flex-col justify-between shadow-inner">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền cần trả</span>
                  <div className="text-base sm:text-lg font-mono font-black text-amber-400 my-1 truncate">
                    {cashAmountDue.toLocaleString('vi-VN')} <span className="text-[10px]">đ</span>
                  </div>
                  <span className="text-[9px] text-slate-500">Tổng hóa đơn</span>
                </div>

                {/* Cột 3: Tiền thừa */}
                {(() => {
                  const received = Number(cashReceivedInput || 0);
                  const change = received - cashAmountDue;
                  const isEnough = change >= 0;
                  return (
                    <div className={`p-3 rounded-2xl bg-slate-950 border text-center flex flex-col justify-between shadow-inner ${isEnough ? 'border-emerald-500/50' : 'border-rose-500/50'}`}>
                      <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Tiền thừa</span>
                      <div className={`text-base sm:text-lg font-mono font-black my-1 truncate ${isEnough ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isEnough ? `${change.toLocaleString('vi-VN')} đ` : `-${Math.abs(change).toLocaleString('vi-VN')} đ`}
                      </div>
                      <span className={`text-[9px] font-bold ${isEnough ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {isEnough ? 'Thối lại khách' : 'Chưa đủ tiền'}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* MỆNH GIÁ NHANH */}
              <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleNumpadPress('EXACT')}
                  className="py-1.5 px-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 font-black text-[11px] border border-emerald-500/30 transition-all cursor-pointer"
                >
                  Đủ tiền
                </button>
                {['+10K', '+20K', '+50K', '+100K', '+200K', '+500K'].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleNumpadPress(amt)}
                    className="py-1.5 px-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono font-bold text-[11px] border border-slate-700 hover:border-slate-600 transition-all cursor-pointer"
                  >
                    {amt}
                  </button>
                ))}
              </div>

              {/* BÀN PHÍM SỐ (NUMPAD) */}
              <div className="grid grid-cols-4 gap-2 pt-1">
                {['7', '8', '9'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('C')}
                  className="h-12 rounded-2xl bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white font-bold text-sm border border-rose-500/30 transition-all active:scale-95 cursor-pointer"
                >
                  Xóa hết
                </button>

                {['4', '5', '6'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('BACK')}
                  className="h-12 rounded-2xl bg-amber-500/20 hover:bg-amber-500 text-amber-400 hover:text-slate-950 font-bold text-sm border border-amber-500/30 transition-all active:scale-95 cursor-pointer flex items-center justify-center"
                >
                  ⌫
                </button>

                {['1', '2', '3'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumpadPress(n)}
                    className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleNumpadPress('00')}
                  className="h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-base border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  00
                </button>

                <button
                  type="button"
                  onClick={() => handleNumpadPress('0')}
                  className="col-span-2 h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-lg border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => handleNumpadPress('000')}
                  className="col-span-2 h-12 rounded-2xl bg-slate-800/90 hover:bg-slate-700 text-white font-mono font-bold text-base border border-slate-700/80 transition-all active:scale-95 cursor-pointer"
                >
                  000
                </button>
              </div>
            </div>

            {/* Footer: 2 nút HỦY và THANH TOÁN */}
            <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/60 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsCashCalculatorModalOpen(false)}
                className="py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm border border-slate-700 transition-all cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleConfirmCashPayment}
                disabled={Number(cashReceivedInput || 0) < cashAmountDue}
                className={`py-3 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-all ${Number(cashReceivedInput || 0) >= cashAmountDue
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25 cursor-pointer'
                  : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-50'
                  }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Xác Nhận Thanh Toán</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL MÃ QR CHUYỂN KHOẢN VIETQR (POS QUẦY THU NGÂN) */}
      {/* ========================================================================= */}
      {isQRPaymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all ${
            isDarkMode 
              ? 'bg-slate-900 border-blue-500/40 shadow-blue-950/50 text-white' 
              : 'bg-white border-blue-300 shadow-slate-300/60 text-slate-900'
          }`}>

            {/* Header */}
            <div className={`p-4 sm:p-5 border-b flex items-center justify-between ${
              isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/30">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`font-extrabold text-base flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    <span>Quét Mã QR Chuyển Khoản</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-blue-500/20 text-blue-400 border border-blue-500/30">VietQR</span>
                  </h3>
                  <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                    {qrBankInfo?.ten_co_so || 'Cơ sở'} • Tiền chuyển vào tài khoản Chủ sân
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPendingQRPaymentAction(null);
                  setIsQRPaymentModalOpen(false);
                }}
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-600 hover:text-slate-900'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nội dung chính cuộn nếu màn hình nhỏ */}
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              
              {/* KHỐI HIỂN THỊ MÃ QR */}
              <div className="text-center">
                <div className="p-3 bg-white rounded-2xl border-2 border-blue-500/40 shadow-xl inline-block relative">
                  <img
                    src={qrImageData}
                    alt={`Mã QR VietQR ${qrBankInfo?.ten_ngan_hang || ''}`}
                    className="w-44 h-44 sm:w-52 sm:h-52 object-contain rounded-xl mx-auto"
                  />
                  <div className="mt-1 flex items-center justify-center gap-2">
                    <span className="text-[10px] font-bold text-slate-600">{qrBankInfo?.ten_ngan_hang} • {qrBankInfo?.ten_chu_tai_khoan}</span>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadQRCode(
                      qrImageData,
                      `VietQR_CoSo_${qrBankInfo?.ma_co_so}_${qrTransferContent}.png`
                    )}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border shadow-sm ${
                      isDarkMode
                        ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border-slate-700 hover:border-blue-500/40'
                        : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Tải ảnh mã QR</span>
                  </button>
                </div>
              </div>

              {/* THÔNG TIN THANH TOÁN CHI TIẾT */}
              <div className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                {/* Số tiền cần thanh toán */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Số tiền cần trả:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-lg text-emerald-500">
                      {qrAmountDue.toLocaleString('vi-VN')} VNĐ
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(String(qrAmountDue), 'Số tiền')}
                      className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400 transition-colors cursor-pointer"
                      title="Sao chép số tiền"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Ngân hàng */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Ngân hàng thụ hưởng:</span>
                  <span className="font-bold flex items-center gap-1">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-blue-600 text-white">BANK</span>
                    <span>{qrBankInfo?.ten_ngan_hang}</span>
                  </span>
                </div>

                {/* Số tài khoản */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Số tài khoản:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-black tracking-wider text-cyan-400 text-sm">
                      {qrBankInfo?.so_tai_khoan}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(qrBankInfo?.so_tai_khoan || '', 'Số tài khoản')}
                      className="p-1 rounded hover:bg-cyan-500/20 text-cyan-400 transition-colors cursor-pointer"
                      title="Sao chép số tài khoản"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Chủ tài khoản */}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Chủ tài khoản:</span>
                  <span className="font-bold tracking-wide">{qrBankInfo?.ten_chu_tai_khoan}</span>
                </div>

                {/* Nội dung chuyển khoản */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/40">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600'}>Nội dung CK:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs">
                      {qrTransferContent}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText(qrTransferContent, 'Nội dung chuyển khoản')}
                      className="p-1 rounded hover:bg-amber-500/20 text-amber-400 transition-colors cursor-pointer"
                      title="Sao chép nội dung chuyển khoản"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* TÓM TẮT ĐƠN HÀNG */}
              {qrOrderDetails && (
                <div className={`p-3 rounded-2xl border text-[11px] space-y-1 ${
                  isDarkMode ? 'bg-slate-950/40 border-slate-800/80 text-slate-300' : 'bg-slate-100/70 border-slate-200 text-slate-700'
                }`}>
                  <div className="flex items-center justify-between">
                    <span>Khách hàng:</span>
                    <span className="font-bold">{qrOrderDetails.customerName} {qrOrderDetails.customerPhone ? `(${qrOrderDetails.customerPhone})` : ''}</span>
                  </div>
                  {qrOrderDetails.pitchName && (
                    <div className="flex items-center justify-between">
                      <span>Sân bóng:</span>
                      <span className="font-bold text-emerald-400">{qrOrderDetails.pitchName}</span>
                    </div>
                  )}
                  {qrOrderDetails.timeSlot && (
                    <div className="flex items-center justify-between">
                      <span>Khung giờ:</span>
                      <span className="font-mono font-semibold">{qrOrderDetails.timeSlot}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Hướng dẫn thu ngân */}
              <div className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs ${
                isDarkMode ? 'bg-blue-950/30 border-blue-500/30 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}>
                <Sparkles className="w-4 h-4 text-blue-400 shrink-0 animate-pulse" />
                <span>
                  Yêu cầu khách quét mã QR để chuyển khoản. Sau khi tiền đã vào tài khoản, nhấn <strong>"Xác Nhận Đã Nhận Tiền"</strong>.
                </span>
              </div>

            </div>

            {/* Footer */}
            <div className={`p-4 sm:p-5 border-t space-y-2.5 ${
              isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPendingQRPaymentAction(null);
                    setIsQRPaymentModalOpen(false);
                  }}
                  className={`py-3 px-4 rounded-2xl font-bold text-sm border transition-all cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  Hủy / Đóng
                </button>

                <button
                  type="button"
                  onClick={handleConfirmQRPayment}
                  className="py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác Nhận Đã Nhận Tiền</span>
                </button>
              </div>

              {!pendingQRPaymentAction && <button
                type="button"
                onClick={() => {
                  setIsQRPaymentModalOpen(false);
                  setPaymentMethod('TIEN_MAT');
                  const currentInvoice = pendingQRPaymentInvoice;
                  setTimeout(() => {
                    handlePayOrder(currentInvoice, true, false);
                  }, 100);
                }}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  isDarkMode ? 'bg-slate-900 hover:bg-slate-800 text-amber-400 border-slate-800 hover:border-amber-500/40' : 'bg-white hover:bg-amber-50 text-amber-700 border-slate-200 hover:border-amber-300'
                }`}
              >
                <Banknote className="w-3.5 h-3.5 text-amber-500" />
                <span>Khách đổi ý trả Tiền Mặt? Bấm để chuyển sang tính tiền mặt</span>
              </button>}
            </div>

          </div>
        </div>
      )}
    </>
  );
}
