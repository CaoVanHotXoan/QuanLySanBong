"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useAppTheme } from '@/hooks/useAppTheme';
import { io, Socket } from 'socket.io-client';
import { downloadOrderInvoicePdf } from '@/utils/exportInvoicePdf';
import {
  History as HistoryIcon,
  Calendar,
  Clock,
  ArrowLeft,
  Receipt,
  CheckCircle2,
  Clock3,
  TrendingUp,
  CreditCard,
  Coffee,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
  Plus,
  Minus,
  X,
  QrCode,
  Copy,
  Download,
  Check,
  ChevronRight,
  Sparkles,
  ExternalLink,
  DollarSign,
  Eye,
  FileText,
  Sun,
  Moon,
  Lock,
  XCircle,
  Landmark,
  CalendarClock,
  RotateCcw,
  Filter,
  ArrowLeftRight,
  ArrowRight,
  Search,
  ChevronDown,
  Ban,
  Menu,
  Building2,
  MapPin,
  Star
} from 'lucide-react';

// 1. Định nghĩa Interface đơn đặt sân lấy từ CSDL SQL Server
export interface IDonDatSan {
  id: number;
  ma_don: string;
  ma_san: number;
  ma_co_so?: number;
  ten_co_so?: string;
  dia_chi_co_so?: string;
  ten_san: string;
  ten_loai?: string;
  ngay_da: string;
  gio_bat_dau: string;
  gio_ket_thuc: string;
  tien_san: number;
  tong_tien: number;
  phuong_thuc: string;
  ghi_chu?: string;
  trang_thai: string;
  ngay_tao?: string;
  ten_khach_hang?: string;
  sdt_khach_hang?: string;
  tien_coc?: number;
  tien_da_nhan?: number;
  tien_thieu?: number;
  trang_thai_hoan?: string;
  so_tien_hoan?: number;
  ty_le_hoan?: number;
  ten_ngan_hang?: string;
  so_tai_khoan?: string;
  ten_chu_tai_khoan?: string;
  ngay_chuyen_khoan?: string;
  da_doi_san?: number;
  so_lan_doi?: number;
  ten_san_cu?: string;
  ngay_da_cu?: string;
  ngay_da_cu_dmy?: string;
  gio_bat_dau_cu?: string;
  gio_ket_thuc_cu?: string;
  tien_san_cu?: number;
  chenh_lech_doi_san?: number;
  ngay_doi_san?: string;
  ly_do_doi_san?: string;
  da_danh_gia?: number | boolean;
  danh_gia_id?: number | null;
  danh_gia_so_sao?: number | null;
  danh_gia_noi_dung?: string | null;
  chi_tiet_dich_vu?: Array<{
    ma_dich_vu: number;
    ten_dich_vu: string;
    don_vi_tinh?: string;
    so_luong: number;
    don_gia?: number;
    tongtien_dichvu: number;
  }>;
}

// Interface Mặt hàng Dịch vụ
export interface IDichVuItem {
  id: number;
  ten_dich_vu: string;
  don_gia: number;
  don_vi_tinh: string;
  ton_kho: number;
}

// Interface Dữ liệu trả về từ Cổng thanh toán PayOS (MB Bank VietQR)
import { BankSelectDropdown , toUpperCaseNoAccents, formatDateDMY, formatCurrency } from '../../../hooks/pages/useHistoryPage';
import type { HistoryPageCtx } from '../../../hooks/pages/useHistoryPage';

export default function HistoryOrderModals({ ctx }: { ctx: HistoryPageCtx }) {
  const {
    isAddingService,
    selectedOrderForPayment,
    selectedOrderForDetail,
    setSelectedOrderForDetail,
    payOSData,
    isCreatingPayOS,
    isCheckingPayOS,
    isPaymentSuccess,
    payOSAlertMessage,
    cancelModalOrder,
    setCancelModalOrder,
    cancelBankName,
    setCancelBankName,
    cancelBankAccount,
    setCancelBankAccount,
    cancelAccountHolder,
    setCancelAccountHolder,
    cancelReason,
    setCancelReason,
    isSubmittingCancel,
    cancelModalError,
    setCancelModalError,
    realBankList,
    filterType,
    setFilterType,
    customStartDate,
    setCustomStartDate,
    customEndDate,
    setCustomEndDate,
    isTimeFilterModalOpen,
    setIsTimeFilterModalOpen,
    calculateCancelRefund,
    handleOpenCancelModal,
    handleConfirmCancelOrder,
    canExchangeOrder,
    handleOpenExchangeModal,
    isOrderPastTime,
    resetFilter,
    danhSachDonFiltered,
    handleCopyText,
    handleDownloadQRCode,
    handleUpdateServiceQuantity,
    calculateAddedServicesTotal,
    handleConfirmAddServices,
    handleOpenVietQRPayment,
    checkPayOSStatus,
    handleCloseQRModal,
    renderStatusBadge,
    isDarkMode,
    setToastMessage,
    selectedOrderForService,
    setSelectedOrderForService,
    availableServices,
    serviceCart,
  } = ctx;

  return (
    <>

      {/* ========================================================================= */}
      {/* MODAL 1: THÊM DỊCH VỤ VÀO HÓA ĐƠN */}
      {/* ========================================================================= */}
      {selectedOrderForService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`border rounded-2xl sm:rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            
            {/* Modal Header */}
            <div className={`px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className={`p-1.5 sm:p-2 rounded-xl border shrink-0 ${
                  isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                }`}>
                  <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className={`text-sm sm:text-lg font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Thêm Dịch Vụ Vào Đơn Hàng</h3>
                  <p className={`text-[11px] sm:text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    Đơn: <span className="font-mono text-emerald-500 font-bold">{selectedOrderForService.ma_don || `DDS-${selectedOrderForService.id}`}</span> • {selectedOrderForService.ten_san}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrderForService(null)}
                className={`p-1.5 sm:p-2 rounded-xl transition-colors shrink-0 ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body - Danh sách dịch vụ */}
            <div className="p-3.5 sm:p-6 overflow-y-auto space-y-3 sm:space-y-4 flex-1">
              <div className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800/80' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Tổng tiền hiện tại của đơn:</span>
                  <span className={`font-bold ml-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(selectedOrderForService.tong_tien)}</span>
                </div>
                <div>
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Đã trả:</span>
                  <span className="font-bold text-emerald-500 ml-2">{formatCurrency(selectedOrderForService.tien_da_nhan || 0)}</span>
                </div>
              </div>

              <div className={`text-xs font-bold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                Chọn nước uống, phụ kiện thêm vào sân:
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {availableServices.map((service) => {
                  const currentQty = serviceCart[service.id] || 0;
                  return (
                    <div
                      key={service.id}
                      className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                        currentQty > 0
                          ? isDarkMode ? 'bg-emerald-500/10 border-emerald-500/40 shadow-sm' : 'bg-emerald-50/80 border-emerald-300 shadow-sm'
                          : isDarkMode ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className={`font-bold text-xs flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          <Coffee className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{service.ten_dich_vu}</span>
                        </div>
                        <div className="text-xs font-semibold text-emerald-500">
                          {formatCurrency(service.don_gia)} <span className={`text-[10px] font-normal ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-semibold'}`}>/ {service.don_vi_tinh}</span>
                        </div>
                        <div className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>
                          Còn lại trong kho: {service.ton_kho}
                        </div>
                      </div>

                      {/* Bộ tăng giảm số lượng */}
                      <div className={`flex items-center gap-2 px-2 py-1 rounded-xl border ${
                        isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                      }`}>
                        <button
                          type="button"
                          onClick={() => handleUpdateServiceQuantity(service.id, -1)}
                          disabled={currentQty <= 0}
                          className={`w-6 h-6 rounded-lg disabled:opacity-30 flex items-center justify-center cursor-pointer transition-colors ${
                            isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          }`}
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className={`w-6 text-center font-mono font-bold text-xs ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                          {currentQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateServiceQuantity(service.id, 1)}
                          disabled={currentQty >= service.ton_kho}
                          className="w-6 h-6 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 text-slate-950 font-bold flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Footer */}
            <div className={`p-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 ${
              isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
            }`}>
              <div>
                <div className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Tiền dịch vụ đã chọn:</div>
                <div className="text-lg font-black text-emerald-500">
                  {formatCurrency(calculateAddedServicesTotal())}
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForService(null)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors w-full sm:w-auto cursor-pointer ${
                    isDarkMode ? 'border-slate-800 text-slate-300 hover:bg-slate-900' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAddServices}
                  disabled={isAddingService}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 w-full sm:w-auto cursor-pointer"
                >
                  {isAddingService ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Xác nhận lưu dịch vụ</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: THANH TOÁN VIETQR PAYOS (MB BANK) */}
      {/* ========================================================================= */}
      {selectedOrderForPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`border rounded-2xl sm:rounded-3xl w-full max-w-md max-h-[92vh] overflow-hidden shadow-2xl flex flex-col my-auto transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            
            {/* Header VietQR */}
            <div className={`px-4 sm:px-5 py-3 border-b flex items-center justify-between shrink-0 ${
              isDarkMode ? 'border-slate-800 bg-slate-950/90' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`p-1.5 rounded-lg border ${
                  isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                }`}>
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    Thanh Toán Số Tiền Còn Thiếu
                  </h3>
                  <p className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    Đơn đặt: <span className="text-emerald-500 font-mono font-bold">{selectedOrderForPayment.ma_don || `DDS-${selectedOrderForPayment.id}`}</span>
                    <span className="ml-1.5 text-amber-500 font-bold">• VietQR MB Bank</span>
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseQRModal}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nội dung thanh toán hoặc màn hình thành công */}
            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
              {isPaymentSuccess ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-14 h-14 bg-emerald-500/20 text-emerald-500 rounded-full flex items-center justify-center mx-auto border-2 border-emerald-500/40 animate-pulse">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Thanh Toán Thành Công!</h4>
                    <p className={`text-xs mt-1 max-w-xs mx-auto ${isDarkMode ? 'text-slate-300' : 'text-slate-700 font-medium'}`}>
                      Hệ thống MB Bank đã xác nhận khoản thanh toán. Đơn hàng của bạn đã hoàn tất thanh toán!
                    </p>
                  </div>
                  <button
                    onClick={handleCloseQRModal}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 cursor-pointer hover:from-emerald-400 hover:to-teal-400 transition-all"
                  >
                    Hoàn tất & Đóng
                  </button>
                </div>
              ) : isCreatingPayOS ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>Đang khởi tạo mã VietQR MB Bank...</p>
                </div>
              ) : payOSData ? (
                <>
                  {/* Mã QR code quét bằng App ngân hàng */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="p-2.5 bg-white rounded-2xl border border-slate-200 shadow-xl inline-block relative">
                      <img
                        src={`https://img.vietqr.io/image/${payOSData.bin || '970422'}-${payOSData.accountNumber || 'VQRQAMLAF1810'}-compact2.png?amount=${payOSData.amount}&addInfo=${encodeURIComponent(payOSData.description)}&accountName=${encodeURIComponent(payOSData.accountName || 'CAO VAN HOT XOAN')}`}
                        alt="Mã VietQR MB Bank"
                        className="w-40 h-40 sm:w-44 sm:h-44 object-contain rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadQRCode(
                        `https://img.vietqr.io/image/${payOSData.bin || '970422'}-${payOSData.accountNumber || 'VQRQAMLAF1810'}-compact2.png?amount=${payOSData.amount}&addInfo=${encodeURIComponent(payOSData.description)}&accountName=${encodeURIComponent(payOSData.accountName || 'CAO VAN HOT XOAN')}`,
                        `Sport247_VietQR_${payOSData.orderCode || 'MBBank'}.png`
                      )}
                      className={`mt-2.5 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer active:scale-95 shadow-sm ${
                        isDarkMode
                          ? 'bg-slate-900 hover:bg-slate-800 text-emerald-400 border-emerald-500/30'
                          : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                      title="Tải ảnh mã QR về máy"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-500 stroke-[2.5]" />
                      <span>Tải ảnh mã QR</span>
                    </button>
                    <p className={`text-[10px] mt-1.5 text-center ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                      Quét mã bằng App ngân hàng bất kỳ để thanh toán tự động
                    </p>
                  </div>

                  {/* Thông tin chuyển khoản chi tiết */}
                  <div className={`rounded-xl p-3 sm:p-3.5 border space-y-2 text-[11px] sm:text-xs ${
                    isDarkMode ? 'bg-slate-950 border-slate-800/90' : 'bg-slate-50 border-slate-200'
                  }`}>
                    <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Ngân hàng:</span>
                      <span className={`font-bold text-right ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{payOSData.bankName || 'MB Bank (Quân Đội)'}</span>
                    </div>

                    <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Chủ tài khoản:</span>
                      <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{payOSData.accountName || 'CAO VAN HOT XOAN'}</span>
                    </div>

                    <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tài khoản:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{payOSData.accountNumber}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(payOSData.accountNumber, 'Số tài khoản')}
                          className={`p-1 rounded cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600 hover:text-slate-900'}`}
                          title="Sao chép"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className={`flex items-center justify-between pb-1.5 border-b ${isDarkMode ? 'border-slate-800/70' : 'border-slate-200'}`}>
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tiền thanh toán:</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono font-black text-xs sm:text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                          {formatCurrency(payOSData.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(String(payOSData.amount), 'Số tiền')}
                          className={`p-1 rounded cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600 hover:text-slate-900'}`}
                          title="Sao chép"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Nội dung:</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`font-mono font-bold px-2 py-0.5 rounded border ${
                          isDarkMode ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        }`}>
                          {payOSData.description}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(payOSData.description, 'Nội dung')}
                          className={`p-1 rounded cursor-pointer ${isDarkMode ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600 hover:text-slate-900'}`}
                          title="Sao chép"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Cảnh báo khi Sport 247 chưa nhận được tiền */}
                  {payOSAlertMessage && (
                    <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-rose-300 text-xs flex items-start gap-2.5 shadow-md animate-fade-in">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                      <span className="leading-relaxed font-medium">{payOSAlertMessage}</span>
                    </div>
                  )}

                  {/* Nút kiểm tra trạng thái */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => checkPayOSStatus(payOSData.orderCode, true)}
                      disabled={isCheckingPayOS}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        isDarkMode
                          ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
                      }`}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCheckingPayOS ? 'animate-spin text-emerald-400' : ''}`} />
                      <span>{isCheckingPayOS ? 'Đang kiểm tra đối soát...' : 'Tôi đã chuyển khoản'}</span>
                    </button>
                  </div>
                </>
              ) : null}
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: XEM CHI TIẾT HÓA ĐƠN & ĐƠN ĐẶT SÂN */}
      {/* ========================================================================= */}
      {selectedOrderForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className={`border rounded-2xl sm:rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col my-auto max-h-[90vh] transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            
            {/* Header Modal */}
            <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
              isDarkMode ? 'border-slate-800 bg-slate-950/80' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl border ${
                  isDarkMode ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' : 'bg-cyan-50 text-cyan-600 border-cyan-200'
                }`}>
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`text-base font-bold flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    <span>Chi Tiết Hóa Đơn Đặt Sân</span>
                    {isOrderPastTime(selectedOrderForDetail) && (
                      <span className={`text-[10px] font-normal px-2 py-0.5 rounded border ${
                        isDarkMode ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-700 font-bold border-slate-300'
                      }`}>
                        Đã qua giờ
                      </span>
                    )}
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>
                    Mã đơn: <span className="font-mono text-emerald-500 font-bold">{selectedOrderForDetail.ma_don || `DDS-${selectedOrderForDetail.id}`}</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrderForDetail(null)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nội dung chi tiết hóa đơn */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Thông tin sân & trận đấu */}
              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800/80 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <div className={`font-bold uppercase tracking-wider text-[11px] pb-1 border-b ${
                  isDarkMode ? 'text-slate-300 border-slate-800/60' : 'text-slate-700 border-slate-200'
                }`}>
                  Thông Tin Trận Đấu
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {selectedOrderForDetail.ten_co_so && (
                    <div className="col-span-2">
                      <span className={`block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Cơ sở sân:</span>
                      <span className="font-bold text-sm text-emerald-500 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{selectedOrderForDetail.ten_co_so}</span>
                      </span>
                      {selectedOrderForDetail.dia_chi_co_so && (
                        <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span>{selectedOrderForDetail.dia_chi_co_so}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <div>
                    <span className={`block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Sân bóng:</span>
                    <span className={`font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedOrderForDetail.ten_san}</span>
                    {selectedOrderForDetail.ten_loai && (
                      <span className={`text-[11px] block ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>({selectedOrderForDetail.ten_loai})</span>
                    )}
                  </div>
                  <div>
                    <span className={`block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Sân đặt ngày:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-500">{formatDateDMY(selectedOrderForDetail.ngay_da)}</span>
                  </div>
                  <div>
                    <span className={`block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Khung giờ đá:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedOrderForDetail.gio_bat_dau} - {selectedOrderForDetail.gio_ket_thuc}</span>
                  </div>
                  <div>
                    <span className={`block ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}`}>Trạng thái:</span>
                    <span className="mt-0.5 block">{renderStatusBadge(selectedOrderForDetail.trang_thai, selectedOrderForDetail.tien_thieu || 0, selectedOrderForDetail.tien_da_nhan || 0, selectedOrderForDetail.tong_tien, selectedOrderForDetail)}</span>
                  </div>
                </div>

                {/* Khối thông báo hủy đơn & hoàn tiền (nếu đã hủy) */}
                {selectedOrderForDetail.trang_thai?.includes('HUY') && (
                  <div className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                    selectedOrderForDetail.trang_thai_hoan === 'DA_HOAN'
                      ? isDarkMode ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                      : isDarkMode ? 'bg-amber-950/40 border-amber-800/50 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold text-sm">
                      {selectedOrderForDetail.trang_thai_hoan === 'DA_HOAN' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          <span>Đã chuyển khoản hoàn tiền thành công</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 text-amber-500 animate-pulse" />
                          <span>Đơn đã hủy • Đang chờ Ban Quản Lý chuyển khoản hoàn tiền</span>
                        </>
                      )}
                    </div>
                    <div><strong>Số tiền hoàn:</strong> {formatCurrency(selectedOrderForDetail.so_tien_hoan || 0)} ({selectedOrderForDetail.ty_le_hoan || 0}%)</div>
                    {selectedOrderForDetail.so_tai_khoan && (
                      <div><strong>Tài khoản nhận:</strong> {selectedOrderForDetail.so_tai_khoan} - {selectedOrderForDetail.ten_ngan_hang} (Chủ TK: {selectedOrderForDetail.ten_chu_tai_khoan || selectedOrderForDetail.ten_khach_hang})</div>
                    )}
                    {selectedOrderForDetail.ngay_chuyen_khoan && (
                      <div><strong>Thời gian chuyển:</strong> {new Date(selectedOrderForDetail.ngay_chuyen_khoan).toLocaleString('vi-VN')}</div>
                    )}
                  </div>
                )}

                {/* Khối thông tin lịch sử đổi sân (nếu đã đổi) */}
                {selectedOrderForDetail.da_doi_san === 1 && (
                  <div className={`p-4 rounded-2xl border text-xs space-y-1.5 ${
                    isDarkMode ? 'bg-indigo-950/40 border-indigo-800/50 text-indigo-300' : 'bg-indigo-50 border-indigo-300 text-indigo-900'
                  }`}>
                    <div className="flex items-center gap-2 font-bold text-sm">
                      <ArrowLeftRight className="w-4 h-4 text-indigo-500" />
                      <span>Đơn này đã đổi sân 1 lần (Quy định: mỗi đơn đổi tối đa 1 lần)</span>
                    </div>
                    {selectedOrderForDetail.ten_san_cu && (
                      <div><strong>Sân ban đầu:</strong> {selectedOrderForDetail.ten_san_cu} ({selectedOrderForDetail.gio_bat_dau_cu || ''} - {selectedOrderForDetail.gio_ket_thuc_cu || ''} ngày {selectedOrderForDetail.ngay_da_cu_dmy || selectedOrderForDetail.ngay_da_cu})</div>
                    )}
                    {selectedOrderForDetail.tien_san_cu !== undefined && (
                      <div><strong>Tiền sân cũ:</strong> {formatCurrency(selectedOrderForDetail.tien_san_cu)}</div>
                    )}
                    {selectedOrderForDetail.chenh_lech_doi_san !== undefined && Number(selectedOrderForDetail.chenh_lech_doi_san) !== 0 && (
                      <div><strong>Chênh lệch đổi sân:</strong> {formatCurrency(Math.abs(Number(selectedOrderForDetail.chenh_lech_doi_san)))} ({Number(selectedOrderForDetail.chenh_lech_doi_san) > 0 ? 'Bù thêm' : 'Hoàn lại'})</div>
                    )}
                    {selectedOrderForDetail.ngay_doi_san && (
                      <div><strong>Thời gian thực hiện đổi:</strong> {new Date(selectedOrderForDetail.ngay_doi_san).toLocaleString('vi-VN')}</div>
                    )}
                    {selectedOrderForDetail.ly_do_doi_san && (
                      <div><strong>Lý do đổi:</strong> {selectedOrderForDetail.ly_do_doi_san}</div>
                    )}
                  </div>
                )}

              </div>

              {/* Thông tin khách hàng & đặt sân */}
              <div className={`p-3.5 rounded-2xl border space-y-2 ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800/80 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <div className={`font-bold uppercase tracking-wider text-[11px] pb-1 border-b ${
                  isDarkMode ? 'text-slate-300 border-slate-800/60' : 'text-slate-700 border-slate-200'
                }`}>
                  Thông Tin Người Đặt
                </div>
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Khách hàng:</span>
                  <span className={`font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{selectedOrderForDetail.ten_khach_hang || 'Khách vãng lai'}</span>
                </div>
                {selectedOrderForDetail.sdt_khach_hang && (
                  <div className="flex items-center justify-between">
                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Số điện thoại:</span>
                    <span className={`font-mono font-bold ${isDarkMode ? 'text-slate-200' : 'text-slate-900'}`}>{selectedOrderForDetail.sdt_khach_hang}</span>
                  </div>
                )}
                {selectedOrderForDetail.ngay_tao && (
                  <div className="flex items-center justify-between">
                    <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Thời gian tạo đơn:</span>
                    <span className={`font-mono text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-medium'}`}>{new Date(selectedOrderForDetail.ngay_tao).toLocaleString('vi-VN')}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-semibold'}>Phương thức:</span>
                  <span className={`font-semibold ${isDarkMode ? 'text-slate-300' : 'text-slate-900'}`}>{selectedOrderForDetail.phuong_thuc === 'CHUYEN_KHOAN' ? 'Chuyển khoản (VietQR)' : 'Tiền mặt tại quầy'}</span>
                </div>
              </div>

              {/* Chi tiết chi phí */}
              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800/80' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className={`font-bold uppercase tracking-wider text-[11px] pb-1 border-b ${
                  isDarkMode ? 'text-slate-300 border-slate-800/60' : 'text-slate-700 border-slate-200'
                }`}>
                  Bảng Chi Phí & Dịch Vụ
                </div>

                <div className={`flex items-center justify-between ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  <span>Tiền thuê sân bóng:</span>
                  <span className={`font-bold font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{formatCurrency(selectedOrderForDetail.tien_san || selectedOrderForDetail.tong_tien)}</span>
                </div>

                {/* Danh sách dịch vụ nếu có */}
                {selectedOrderForDetail.chi_tiet_dich_vu && selectedOrderForDetail.chi_tiet_dich_vu.length > 0 ? (
                  <div className={`pt-2 border-t space-y-1.5 ${isDarkMode ? 'border-slate-800/60' : 'border-slate-200'}`}>
                    <div className={`text-[11px] font-semibold ${isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}`}>Dịch vụ / Nước uống đã gọi:</div>
                    {selectedOrderForDetail.chi_tiet_dich_vu.map((dv, idx) => (
                      <div key={idx} className={`flex items-center justify-between text-[11px] pl-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                        <span>• {dv.ten_dich_vu} <span className={isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}>(x{dv.so_luong})</span>:</span>
                        <span className="font-mono text-emerald-500">{formatCurrency(dv.tongtien_dichvu)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Tổng kết tài chính */}
                <div className={`pt-2.5 border-t space-y-1.5 ${isDarkMode ? 'border-slate-800/80' : 'border-slate-200'}`}>
                  <div className="flex items-center justify-between text-sm font-bold">
                    <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>Tổng tiền thanh toán:</span>
                    <span className="text-emerald-500 font-mono text-base">{formatCurrency(selectedOrderForDetail.tong_tien)}</span>
                  </div>
                  <div className={`flex items-center justify-between text-xs ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>
                    <span>Tiền cọc quy định:</span>
                    <span className="font-mono font-semibold">{formatCurrency(selectedOrderForDetail.tien_coc ?? Math.round(selectedOrderForDetail.tong_tien * 0.3))}</span>
                  </div>
                  {(() => {
                    const isFullyPaid = (selectedOrderForDetail.trang_thai === 'DA_THANH_TOAN' || selectedOrderForDetail.trang_thai === 'HOAN_THANH' || selectedOrderForDetail.trang_thai === 'KET_THUC');
                    const modalDaNhan = isFullyPaid ? selectedOrderForDetail.tong_tien : (selectedOrderForDetail.tien_da_nhan || 0);
                    const modalThieu = isFullyPaid ? 0 : (selectedOrderForDetail.tien_thieu || Math.max(0, (selectedOrderForDetail.tong_tien || 0) - modalDaNhan));
                    return (
                      <>
                        <div className={`flex items-center justify-between text-xs ${isDarkMode ? 'text-slate-300' : 'text-slate-800 font-semibold'}`}>
                          <span>Đã nhận / Đã thanh toán:</span>
                          <span className="font-mono font-bold text-emerald-500">{formatCurrency(modalDaNhan)}</span>
                        </div>
                        {modalThieu > 0 && (
                          <div className={`flex items-center justify-between text-xs font-bold pt-1 border-t ${isDarkMode ? 'border-slate-800/50' : 'border-slate-200'}`}>
                            <span className={isDarkMode ? 'text-slate-400' : 'text-slate-700 font-bold'}>Số tiền còn thiếu:</span>
                            <span className={`font-mono text-sm ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                              {formatCurrency(modalThieu)}
                            </span>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className={`p-4 border-t flex items-center justify-end gap-2 ${
              isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
            }`}>
              {(() => {
                const isFullyPaid = (selectedOrderForDetail.trang_thai === 'DA_THANH_TOAN' || selectedOrderForDetail.trang_thai === 'HOAN_THANH' || selectedOrderForDetail.trang_thai === 'KET_THUC');
                const modalDaNhan = isFullyPaid ? Number(selectedOrderForDetail.tong_tien || 0) : Number(selectedOrderForDetail.tien_da_nhan || 0);
                const modalThieu = isFullyPaid ? 0 : Number(selectedOrderForDetail.tien_thieu || Math.max(0, (selectedOrderForDetail.tong_tien || 0) - modalDaNhan));
                if (modalThieu > 0 && selectedOrderForDetail.trang_thai !== 'DA_HUY') {
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        const orderToPay = selectedOrderForDetail;
                        setSelectedOrderForDetail(null);
                        handleOpenVietQRPayment(orderToPay);
                      }}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400 transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/20 hover:scale-105"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Thanh toán VietQR ({formatCurrency(modalThieu)})</span>
                    </button>
                  );
                }
                return null;
              })()}
              {selectedOrderForDetail.da_doi_san === 1 && (
                <div className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                  isDarkMode ? 'bg-indigo-950/40 border-indigo-800/60 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                }`}>
                  <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Đã đổi sân 1 lần</span>
                </div>
              )}
              {!isOrderPastTime(selectedOrderForDetail) && !selectedOrderForDetail.trang_thai?.includes('HUY') && selectedOrderForDetail.trang_thai !== 'HOAN_THANH' && (() => {
                const exCheck = canExchangeOrder(selectedOrderForDetail);
                if (!exCheck.allowed) return null;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      const orderToExchange = selectedOrderForDetail;
                      setSelectedOrderForDetail(null);
                      handleOpenExchangeModal(orderToExchange);
                    }}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Đổi sân này</span>
                  </button>
                );
              })()}
              {!isOrderPastTime(selectedOrderForDetail) && !selectedOrderForDetail.trang_thai?.includes('HUY') && selectedOrderForDetail.trang_thai !== 'HOAN_THANH' && (
                <button
                  type="button"
                  onClick={() => {
                    const orderToCancel = selectedOrderForDetail;
                    setSelectedOrderForDetail(null);
                    handleOpenCancelModal(orderToCancel);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-all flex items-center gap-1.5 cursor-pointer hover:scale-105"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-500" />
                  <span>Hủy sân này</span>
                </button>
              )}
              {isOrderPastTime(selectedOrderForDetail) && (
                <button
                  type="button"
                  onClick={() => downloadOrderInvoicePdf(selectedOrderForDetail)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400 transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/20 hover:scale-105"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Xuất hóa đơn</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrderForDetail(null)}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                }`}
              >
                Đóng
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: HỦY ĐƠN ĐẶT SÂN & HOÀN TIỀN */}
      {/* ========================================================================= */}
      {cancelModalOrder && (() => {
        const { hoursLeft, refundRate, refundAmount, totalPaid } = calculateCancelRefund(cancelModalOrder);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
            <div className={`border rounded-2xl sm:rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] transition-colors ${
              isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}>
              {/* Header */}
              <div className={`px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between transition-colors ${
                isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
              }`}>
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="p-1.5 sm:p-2 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/30 shrink-0">
                    <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm sm:text-base text-rose-500 truncate">Xác Nhận Hủy Đặt Sân</h3>
                    <p className={`text-[11px] sm:text-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                      Mã đơn #{cancelModalOrder.id} • {cancelModalOrder.ten_san}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setCancelModalOrder(null);
                    setCancelModalError(null);
                    setToastMessage(null);
                  }}
                  disabled={isSubmittingCancel}
                  className={`p-1.5 sm:p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                    isDarkMode ? 'border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white' : 'border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="p-3.5 sm:p-6 overflow-y-auto space-y-3.5 sm:space-y-4 text-xs">
                {/* Thông tin đơn */}
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sân bóng:</span>
                    <span className="font-bold">{cancelModalOrder.ten_san}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Thời gian đá:</span>
                    <span className="font-mono font-bold">{formatDateDMY(cancelModalOrder.ngay_da)} ({cancelModalOrder.gio_bat_dau} - {cancelModalOrder.gio_ket_thuc})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Số tiền bạn đã trả:</span>
                    <span className="font-bold text-sm text-cyan-400">{formatCurrency(totalPaid)}</span>
                  </div>
                </div>

                {/* Chính sách hoàn tiền */}
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  refundRate === 100
                    ? isDarkMode ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : refundRate === 50
                    ? isDarkMode ? 'bg-amber-950/40 border-amber-800/60 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-900'
                    : isDarkMode ? 'bg-rose-950/40 border-rose-800/60 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}>
                  <div className="flex items-center justify-between font-bold">
                    <span className="text-sm">Chính Sách Hoàn Tiền:</span>
                    <span className="text-sm px-2.5 py-0.5 rounded-full font-black bg-black/20 border border-current">
                      Tỷ lệ hoàn: {refundRate}%
                    </span>
                  </div>
                  <div className="text-[11px] leading-relaxed">
                    {hoursLeft >= 5 ? (
                      <span>✅ Bạn đang hủy trước giờ đá <strong>{hoursLeft.toFixed(1)} giờ</strong> (&ge; 5 tiếng), được hoàn đủ <strong>100%</strong> số tiền đã thanh toán/cọc.</span>
                    ) : hoursLeft >= 1 ? (
                      <span>⚠️ Bạn đang hủy trước giờ đá <strong>{hoursLeft.toFixed(1)} giờ</strong> (từ 1 đến dưới 5 tiếng trước giờ đá / &ge; 60 phút), được hoàn <strong>50%</strong> số tiền đã thanh toán/cọc.</span>
                    ) : (
                      <span>❌ Bạn đang hủy trước giờ đá <strong>{hoursLeft.toFixed(1)} giờ</strong> (&lt; 1 tiếng / dưới 60 phút). Theo thể lệ quy định, đơn hủy không được hoàn tiền.</span>
                    )}
                  </div>

                  {/* Bảng quy định thể lệ rõ ràng */}
                  <div className={`p-2.5 rounded-xl border text-[10px] space-y-1 ${
                    isDarkMode ? 'bg-black/30 border-white/10 text-slate-300' : 'bg-white/80 border-black/10 text-slate-700'
                  }`}>
                    <div className="font-bold uppercase tracking-wider text-[10px]">📋 Thể lệ hủy sân & hoàn tiền:</div>
                    <div className="flex items-center justify-between">
                      <span>• Hủy trước từ 5 tiếng trở lên:</span>
                      <strong className="text-emerald-500 font-bold">Hoàn 100%</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>• Hủy từ 1 đến 4 tiếng trước giờ (từ 60 phút):</span>
                      <strong className="text-amber-500 font-bold">Hoàn 50%</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>• Dưới 1 tiếng (dưới 60 phút):</span>
                      <strong className="text-rose-500 font-bold">Không hoàn tiền (0%)</strong>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-current/20 flex items-center justify-between">
                    <span className="font-bold uppercase tracking-wider text-[11px]">Số tiền hoàn thực tế:</span>
                    <span className="font-black text-base">{formatCurrency(refundAmount)}</span>
                  </div>
                </div>

                {/* Form thông tin ngân hàng nhận hoàn tiền */}
                {refundRate > 0 && (
                  <div className={`p-4 rounded-2xl border space-y-3 ${
                    isDarkMode ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50/80 border-slate-200'
                  }`}>
                    <div className="font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 text-cyan-400">
                      <Landmark className="w-3.5 h-3.5" />
                      <span>Thông Tin Nhận Tiền Hoàn</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="block text-[11px] font-semibold text-slate-400">Hình thức nhận:</label>
                        <span className="text-[10px] text-cyan-500 font-medium">Dữ liệu ngân hàng thật (VietQR / Napas)</span>
                      </div>
                      <BankSelectDropdown
                        value={cancelBankName}
                        onChange={(val) => {
                          setCancelBankName(val);
                          if (cancelModalError) setCancelModalError(null);
                        }}
                        banks={realBankList}
                        isDarkMode={isDarkMode}
                        cashLabel="Nhận tiền mặt tại quầy"
                      />
                    </div>

                    {cancelBankName !== 'Nhận tiền mặt tại quầy' && (
                      <>
                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-400">
                            Số tài khoản thụ hưởng: <span className="text-rose-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="Nhập số tài khoản ngân hàng..."
                            value={cancelBankAccount}
                            onChange={(e) => {
                              setCancelBankAccount(e.target.value);
                              if (cancelModalError) setCancelModalError(null);
                            }}
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-mono font-bold outline-none transition-all ${
                              cancelModalError && !cancelBankAccount.trim()
                                ? 'border-rose-500 bg-rose-500/10 text-white focus:border-rose-400 ring-2 ring-rose-500/30'
                                : isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:border-cyan-500' : 'bg-white border-slate-300 text-slate-900 focus:border-cyan-600'
                            }`}
                          />
                          {cancelModalError && !cancelBankAccount.trim() && (
                            <p className="text-[10px] text-rose-400 font-semibold flex items-center gap-1 mt-0.5 animate-pulse">
                              <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>Vui lòng nhập số tài khoản ngân hàng</span>
                            </p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className="block text-[11px] font-semibold text-slate-400">
                            Tên chủ tài khoản: <span className="text-rose-500 font-bold">*</span>
                          </label>
                          <input
                            type="text"
                            placeholder="NGUYEN VAN A (IN HOA KHÔNG DẤU)..."
                            value={cancelAccountHolder}
                            onChange={(e) => {
                              setCancelAccountHolder(toUpperCaseNoAccents(e.target.value));
                              if (cancelModalError) setCancelModalError(null);
                            }}
                            className={`w-full px-3 py-2 rounded-xl border text-xs font-bold uppercase outline-none transition-all ${
                              cancelModalError && !cancelAccountHolder.trim()
                                ? 'border-rose-500 bg-rose-500/10 text-white focus:border-rose-400 ring-2 ring-rose-500/30'
                                : isDarkMode ? 'bg-slate-900 border-slate-700 text-white focus:border-cyan-500' : 'bg-white border-slate-300 text-slate-900 focus:border-cyan-600'
                            }`}
                          />
                          {cancelModalError && !cancelAccountHolder.trim() && (
                            <p className="text-[10px] text-rose-400 font-semibold flex items-center gap-1 mt-0.5 animate-pulse">
                              <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />
                              <span>Vui lòng nhập tên chủ tài khoản (in hoa không dấu)</span>
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {cancelBankName === 'Nhận tiền mặt tại quầy' && (
                      <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[11px]">
                        ℹ️ Quý khách vui lòng đến quầy lễ tân sân bóng đọc mã đơn <strong>#{cancelModalOrder.id}</strong> để nhân viên gửi lại tiền mặt trực tiếp.
                      </div>
                    )}
                  </div>
                )}

                {/* Banner cảnh báo lỗi hiển thị trực tiếp trên modal */}
                {cancelModalError && (
                  <div className="p-3 sm:p-3.5 rounded-2xl border border-rose-500/60 bg-rose-500/15 text-rose-300 text-xs flex items-center gap-2.5 animate-bounce shadow-lg shadow-rose-950/40">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span className="font-bold leading-relaxed">{cancelModalError}</span>
                  </div>
                )}

                {/* Lý do hủy */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-400">Lý do hủy đơn:</label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-medium outline-none transition-all ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value="Bận việc đột xuất">Bận việc đột xuất</option>
                    <option value="Thời tiết xấu / Mưa to">Thời tiết xấu / Mưa to</option>
                    <option value="Đội bóng thiếu người">Đội bóng thiếu người</option>
                    <option value="Thay đổi kế hoạch thi đấu">Thay đổi kế hoạch thi đấu</option>
                    <option value="Khác">Lý do khác</option>
                  </select>
                </div>

                <div className="text-[11px] text-amber-500/90 italic">
                  * Sau khi bạn bấm xác nhận, khung giờ đặt sân sẽ được giải phóng ngay lập tức. Phiếu hoàn tiền sẽ được chuyển tới Ban Quản Lý để hoàn tất chuyển tiền.
                </div>
              </div>

              {/* Footer */}
              <div className={`p-4 border-t flex items-center justify-end gap-2 ${
                isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
              }`}>
                <button
                  type="button"
                  onClick={() => {
                    setCancelModalOrder(null);
                    setCancelModalError(null);
                    setToastMessage(null);
                  }}
                  disabled={isSubmittingCancel}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                  }`}
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancelOrder}
                  disabled={isSubmittingCancel}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/20 disabled:opacity-50"
                >
                  {isSubmittingCancel ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang xử lý hủy...</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Xác Nhận Hủy Sân</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL 5: LỌC THỜI GIAN ĐẶT SÂN */}
      {/* ========================================================================= */}
      {isTimeFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className={`border rounded-2xl sm:rounded-3xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[90vh] transition-colors ${
            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            {/* Header */}
            <div className={`px-4 sm:px-5 py-3.5 border-b flex items-center justify-between transition-colors ${
              isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'
            }`}>
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl border shrink-0 ${
                  isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                }`}>
                  <CalendarClock className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h3 className={`text-base font-bold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Lọc Theo Thời Gian</h3>
                  <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-600 font-medium'}`}>Chọn mốc thời gian lọc lịch sử đơn đặt sân</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTimeFilterModalOpen(false)}
                className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
              {/* Quick Presets */}
              <div>
                <div className={`font-bold uppercase tracking-wider text-[11px] mb-2.5 ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  Mốc thời gian nhanh:
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { key: 'ALL', label: 'Tất cả thời gian', desc: 'Toàn bộ lịch sử' },
                    { key: 'TODAY', label: 'Hôm nay', desc: 'Trận đá hôm nay' },
                    { key: 'TOMORROW', label: 'Ngày mai', desc: 'Trận đá ngày mai' },
                    { key: 'THIS_WEEK', label: 'Tuần này', desc: '7 ngày trong tuần' },
                    { key: 'THIS_MONTH', label: 'Tháng này', desc: 'Trong tháng hiện tại' },
                    { key: 'UPCOMING', label: 'Sắp diễn ra', desc: 'Chưa thi đấu' },
                    { key: 'PAST', label: 'Đã qua giờ', desc: 'Các trận đã qua' },
                  ].map((preset) => {
                    const isSelected = filterType === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => {
                          setFilterType(preset.key as any);
                          setCustomStartDate('');
                          setCustomEndDate('');
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? isDarkMode
                              ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 font-bold shadow-sm'
                              : 'bg-emerald-50 border-emerald-400 text-emerald-800 font-bold shadow-sm'
                            : isDarkMode
                            ? 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-semibold text-xs flex items-center justify-between">
                          <span>{preset.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                        </div>
                        <div className={`text-[10px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                          {preset.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tùy chọn khoảng ngày cụ thể */}
              <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
                isDarkMode ? 'bg-slate-950/70 border-slate-800/80' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className={`font-bold uppercase tracking-wider text-[11px] ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}>
                  Hoặc chọn khoảng ngày cụ thể:
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={`block text-[11px] mb-1 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Từ ngày:</label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => {
                        setCustomStartDate(e.target.value);
                        setFilterType('CUSTOM');
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] mb-1 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>Đến ngày:</label>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => {
                        setCustomEndDate(e.target.value);
                        setFilterType('CUSTOM');
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Thống kê đơn phù hợp */}
              <div className={`p-2.5 rounded-xl border text-center font-medium ${
                danhSachDonFiltered.length > 0
                  ? isDarkMode ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : isDarkMode ? 'bg-amber-950/20 border-amber-500/30 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                Tìm thấy <strong>{danhSachDonFiltered.length}</strong> đơn đặt sân phù hợp
              </div>
            </div>

            {/* Footer */}
            <div className={`p-4 border-t flex items-center justify-between gap-2 ${
              isDarkMode ? 'border-slate-800 bg-slate-950' : 'border-slate-200 bg-slate-50'
            }`}>
              <button
                type="button"
                onClick={resetFilter}
                className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isDarkMode ? 'border-slate-800 text-slate-400 hover:text-white' : 'border-slate-300 text-slate-600 hover:text-slate-900'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại</span>
              </button>
              <button
                type="button"
                onClick={() => setIsTimeFilterModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-bold shadow-lg shadow-emerald-500/20 cursor-pointer transition-all"
              >
                Áp dụng bộ lọc
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: BƯỚC 1 - ĐỔI SÂN & CHỌN MÔN THỂ THAO / XEM SO SÁNH GIÁ */}
      {/* ========================================================================= */}
    </>
  );
}
