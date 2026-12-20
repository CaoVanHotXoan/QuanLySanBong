"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import io from 'socket.io-client';
import {
  Search,
  MapPin,
  Clock,
  Phone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  X,
  ShoppingBag,
  Tag,
  QrCode,
  ArrowRight,
  RefreshCw,
  Building2,
  Mail,
  Sparkles,
  Plus,
  Trash2,
  Download
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import { getSportIcon } from '@/components/VietnamMap';
import FacilityDetailModal from '@/components/FacilityDetailModal';

import { API_BASE_URL, LoaiSanItem, SanConItem, formatVietnameseDate, toLocalDateISO } from '../../../hooks/pages/useDatSanPage';
import type { DatSanPageCtx } from '../../../hooks/pages/useDatSanPage';

export default function DatSanMainView({ ctx }: { ctx: DatSanPageCtx }) {
  const {
    detailRef,
    listSectionRef,
    socketRef,
    currentUser,
    loaiSanList,
    tinhList,
    coSoList,
    coSoPage,
    setCoSoPage,
    coSoTotal,
    coSoTotalPages,
    isLoadingCoSo,
    filterBarRef,
    openFilterMenu,
    setOpenFilterMenu,
    tinhSearch,
    setTinhSearch,
    phuongXaSearch,
    setPhuongXaSearch,
    searchKeyword,
    setSearchKeyword,
    selectedTinh,
    setSelectedTinh,
    selectedPhuongXa,
    setSelectedPhuongXa,
    phuongXaList,
    isLoadingPhuongXa,
    selectedSport,
    setSelectedSport,
    onlyOnline,
    setOnlyOnline,
    selectedCoSo,
    childCourts,
    isLoadingDetail,
    isMobileDetailModalOpen,
    setIsMobileDetailModalOpen,
    setIsFacilityDetailModalOpen,
    selectedDate,
    setSelectedDate,
    courtFilterId,
    setCourtFilterId,
    onlyEmptySlots,
    setOnlyEmptySlots,
    timeSlots,
    setLockedSlots,
    cart,
    addMonthsISO,
    formatDateDMY,
    bookingMode,
    setBookingMode,
    monthlyForm,
    setMonthlyForm,
    monthlyPreview,
    setMonthlyPreview,
    monthlySuggestions,
    setMonthlySuggestions,
    isLoadingMonthlySuggestions,
    setIsLoadingMonthlySuggestions,
    monthlyQrModal,
    setMonthlyQrModal,
    setMonthlyHoldSecondsLeft,
    setMonthlyHoldKeys,
    toast,
    showToast,
    handleSelectCoSo,
    facilityCloseMin,
    facilityTimeSlots,
    visibleCourts,
    getSlotStatus,
    visibleTimeSlots,
    minutesToTimeStr,
    isMonthlyRangeLocked,
    isAuthExpiredResponse,
    handleExpiredSession,
    handleToggleSlot,
    shiftDate,
    isSelectedOnline,
    isDarkMode
  } = ctx;

  return (
    <>
      <Head>
        <title>Đặt Sân Thể Thao Trực Tuyến | Sport247</title>
        <meta name="description" content="Tìm kiếm, lọc theo tỉnh thành và môn thể thao để xem thông tin chi tiết cơ sở và đặt sân trực tuyến 24/7." />
      </Head>

      <HeaderNav activeTab="schedule" />

      {/* Toast */}
      {toast && (
        <div className="fixed top-24 right-4 z-[9999] max-w-sm">
          <div className={`px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold backdrop-blur-xl ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : toast.type === 'error'
                ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
                : 'bg-slate-900/95 border-blue-500/50 text-blue-200'
          }`}>
            {toast.message}
          </div>
        </div>
      )}

      <main className="flex-1 pt-24 lg:pt-[120px] pb-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* 1. TIÊU ĐỀ & 4 BỘ LỌC NẰM CÙNG 1 HÀNG TINH GỌN */}
        <section className={`rounded-2xl border p-3.5 sm:p-4 shadow-lg ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black tracking-tight">
                Tìm & Đặt Sân Thể Thao
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[10px] font-black">
                <Sparkles className="w-3 h-3" /> 24/7
              </span>
            </div>
            <Link
              href="/ban-do"
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" /> Bản Đồ 34 Tỉnh, Thành
            </Link>
          </div>

          {/* 5 nút: Tìm kiếm | Lọc tỉnh | Lọc phường/xã | Lọc môn thể thao | Hiện đặt online trên cùng 1 hàng */}
          <div ref={filterBarRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2">
            {/* 1. Tìm kiếm */}
            <div className={`lg:col-span-3 h-10 flex items-center gap-2 px-3 rounded-xl border ${
              isDarkMode ? 'bg-slate-950 border-slate-800 focus-within:border-emerald-500' : 'bg-slate-50 border-slate-300 focus-within:border-emerald-500'
            }`}>
              <Search className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCoSoPage(1);
                }}
                placeholder="Tìm cơ sở, tên sân, quận/huyện..."
                className="w-full bg-transparent text-xs font-semibold outline-none placeholder:text-slate-400"
              />
              {searchKeyword && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchKeyword('');
                    setCoSoPage(1);
                  }}
                  className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* 2. Lọc tỉnh (Popover đẹp & tìm nhanh tỉnh) */}
            {(() => {
              const activeTinh = tinhList.find((t) => t.ten_ngan === selectedTinh);
              const filteredTinhs = tinhList.filter((t) =>
                !tinhSearch.trim() ||
                t.ten_tinh.toLowerCase().includes(tinhSearch.trim().toLowerCase()) ||
                t.ten_ngan.toLowerCase().includes(tinhSearch.trim().toLowerCase())
              );
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterMenu((m) => (m === 'TINH' ? null : 'TINH'))}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      selectedTinh !== 'ALL'
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500'
                        : isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60'
                          : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="truncate">
                        {activeTinh ? `${activeTinh.ten_tinh} (${activeTinh.so_co_so_trong_tinh})` : 'Tất cả 34 Tỉnh/TP'}
                      </span>
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'TINH' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'TINH' && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-80 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border mb-2 ${
                        isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={tinhSearch}
                          onChange={(e) => setTinhSearch(e.target.value)}
                          placeholder="Tìm nhanh tỉnh / thành phố..."
                          autoFocus
                          className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                        />
                        {tinhSearch && (
                          <button type="button" onClick={() => setTinhSearch('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTinh('ALL');
                            setSelectedPhuongXa('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedTinh === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span>📍 Tất cả 34 Tỉnh / Thành phố</span>
                          {selectedTinh === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {filteredTinhs.map((t) => {
                          const isCurrent = selectedTinh === t.ten_ngan;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => {
                                setSelectedTinh(t.ten_ngan);
                                setSelectedPhuongXa('ALL');
                                setCoSoPage(1);
                                setOpenFilterMenu(null);
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white font-bold'
                                  : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span className="truncate">{t.ten_tinh}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                                isCurrent
                                  ? 'bg-white/20 text-white'
                                  : isDarkMode ? 'bg-slate-800 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                              }`}>
                                {t.so_co_so_trong_tinh} sân
                              </span>
                            </button>
                          );
                        })}
                        {filteredTinhs.length === 0 && (
                          <div className="py-4 text-center text-xs text-slate-400">Không tìm thấy tỉnh phù hợp</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 2b. Lọc Phường / Xã (chọn sau khi đã chọn Tỉnh/TP) */}
            {(() => {
              const filteredWards = phuongXaList.filter(
                (w) =>
                  !phuongXaSearch.trim() ||
                  w.phuong_xa.toLowerCase().includes(phuongXaSearch.trim().toLowerCase()) ||
                  w.ten_phuong_xa.toLowerCase().includes(phuongXaSearch.trim().toLowerCase())
              );
              const isDisabled = selectedTinh === 'ALL';
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setOpenFilterMenu((m) => (m === 'PHUONG' ? null : 'PHUONG'))}
                    title={isDisabled ? 'Vui lòng chọn Tỉnh/TP trước' : 'Lọc theo Phường / Xã'}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 transition-all ${
                      isDisabled
                        ? isDarkMode
                          ? 'bg-slate-950/40 border-slate-800/70 text-slate-500 cursor-not-allowed opacity-60'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-70'
                        : selectedPhuongXa !== 'ALL'
                          ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500 cursor-pointer'
                          : isDarkMode
                            ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60 cursor-pointer'
                            : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60 cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">
                        {isDisabled
                          ? 'Phường / Xã'
                          : isLoadingPhuongXa
                            ? 'Đang tải...'
                            : selectedPhuongXa !== 'ALL'
                              ? selectedPhuongXa
                              : 'Tất cả Phường/Xã'}
                      </span>
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'PHUONG' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'PHUONG' && !isDisabled && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-72 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border mb-2 ${
                        isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="text"
                          value={phuongXaSearch}
                          onChange={(e) => setPhuongXaSearch(e.target.value)}
                          placeholder="Tìm nhanh phường / xã..."
                          autoFocus
                          className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
                        />
                        {phuongXaSearch && (
                          <button type="button" onClick={() => setPhuongXaSearch('')} className="text-slate-400 hover:text-rose-400 cursor-pointer">
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto space-y-0.5 pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPhuongXa('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedPhuongXa === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span>🏘️ Tất cả Phường / Xã</span>
                          {selectedPhuongXa === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {isLoadingPhuongXa ? (
                          <div className="py-4 text-center text-xs text-slate-400">Đang tải phường/xã...</div>
                        ) : filteredWards.length === 0 ? (
                          <div className="py-4 text-center text-xs text-slate-400">Không tìm thấy phường/xã phù hợp</div>
                        ) : (
                          filteredWards.map((w) => {
                            const isCurrent = selectedPhuongXa === w.phuong_xa;
                            return (
                              <button
                                key={w.phuong_xa}
                                type="button"
                                onClick={() => {
                                  setSelectedPhuongXa(w.phuong_xa);
                                  setCoSoPage(1);
                                  setOpenFilterMenu(null);
                                }}
                                className={`w-full px-2.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                  isCurrent
                                    ? 'bg-emerald-600 text-white font-bold'
                                    : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                                }`}
                              >
                                <span className="truncate">{w.phuong_xa}</span>
                                {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 3. Lọc môn thể thao (Popover gọn đẹp cùng hàng) */}
            {(() => {
              const activeSportObj = loaiSanList.find(
                (l) => l.ten_loai.toLowerCase() === selectedSport.toLowerCase()
              );
              const renderSportIcon = (loai?: LoaiSanItem | null, nameFallback?: string) => {
                const name = loai?.ten_loai || nameFallback || '';
                const rawIcon = (loai?.icon || '').trim();
                const isImg =
                  rawIcon.startsWith('http://') ||
                  rawIcon.startsWith('https://') ||
                  rawIcon.startsWith('/') ||
                  rawIcon.startsWith('data:image');
                if (isImg) {
                  return <img src={rawIcon} alt={name} className="w-3.5 h-3.5 object-contain rounded-sm shrink-0" />;
                }
                return <span className="shrink-0">{rawIcon && !rawIcon.includes('-') ? rawIcon : getSportIcon(name)}</span>;
              };
              return (
                <div className="lg:col-span-2 relative">
                  <button
                    type="button"
                    onClick={() => setOpenFilterMenu((m) => (m === 'SPORT' ? null : 'SPORT'))}
                    className={`w-full h-10 px-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-all ${
                      selectedSport !== 'ALL'
                        ? 'border-emerald-500/70 bg-emerald-500/10 text-emerald-500'
                        : isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-slate-200 hover:border-emerald-500/60'
                          : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-emerald-500/60'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {selectedSport === 'ALL' ? (
                        <>
                          <span className="shrink-0">🏅</span>
                          <span className="truncate">Tất cả môn thể thao</span>
                        </>
                      ) : (
                        <>
                          {renderSportIcon(activeSportObj, selectedSport)}
                          <span className="truncate">{activeSportObj?.ten_loai || selectedSport}</span>
                        </>
                      )}
                    </span>
                    <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${openFilterMenu === 'SPORT' ? 'rotate-180' : ''}`} />
                  </button>

                  {openFilterMenu === 'SPORT' && (
                    <div className={`absolute left-0 top-full mt-1.5 w-full sm:w-72 z-50 rounded-2xl border shadow-2xl p-2 ${
                      isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 pb-1.5">
                        Chọn môn thể thao
                      </div>
                      <div className="grid grid-cols-1 gap-1 max-h-72 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSport('ALL');
                            setCoSoPage(1);
                            setOpenFilterMenu(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors ${
                            selectedSport === 'ALL'
                              ? 'bg-emerald-600 text-white'
                              : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span>🏅</span>
                            <span>Tất cả môn thể thao</span>
                          </span>
                          {selectedSport === 'ALL' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                        {loaiSanList.map((loai) => {
                          const isCurrent = selectedSport.toLowerCase() === loai.ten_loai.toLowerCase();
                          return (
                            <button
                              key={loai.id}
                              type="button"
                              onClick={() => {
                                setSelectedSport(loai.ten_loai);
                                setCoSoPage(1);
                                setOpenFilterMenu(null);
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-emerald-600 text-white'
                                  : isDarkMode ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                {renderSportIcon(loai)}
                                <span className="truncate">{loai.ten_loai}</span>
                              </span>
                              {isCurrent && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 4. Hiện đặt online */}
            <div className="lg:col-span-2">
              <button
                type="button"
                aria-pressed={onlyOnline}
                onClick={() => {
                  setOnlyOnline((v) => !v);
                  setCoSoPage(1);
                }}
                className={`w-full h-10 px-3 rounded-xl border text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                  onlyOnline
                    ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
                    : isDarkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-emerald-500'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:border-emerald-500'
                }`}
              >
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${onlyOnline ? 'text-white' : 'text-emerald-500'}`} />
                <span>Hiện đặt online</span>
              </button>
            </div>
          </div>
        </section>

        {/* 2. DANH SÁCH CƠ SỞ PHÙ HỢP */}
        <section ref={listSectionRef} className="space-y-3 scroll-mt-24">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-base sm:text-lg font-black">
              {isLoadingCoSo ? 'Đang tìm cơ sở...' : `Danh Sách Cơ Sở (${coSoTotal} kết quả)`}
            </h2>
            {(selectedTinh !== 'ALL' || selectedSport !== 'ALL' || searchKeyword || onlyOnline) && (
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword('');
                  setSelectedTinh('ALL');
                  setSelectedSport('ALL');
                  setOnlyOnline(false);
                  setCoSoPage(1);
                }}
                className="text-xs font-bold text-emerald-500 hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {!isLoadingCoSo && coSoList.length === 0 ? (
            <div className={`p-10 rounded-3xl border text-center text-sm ${
              isDarkMode ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
            }`}>
              Không tìm thấy cơ sở thể thao phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {coSoList.map((cs) => {
                  const isPartner = Boolean(cs.da_lien_ket || cs.ma_chu_san);
                  const isSelected = selectedCoSo?.id === cs.id;
                  return (
                    <div
                      key={cs.id}
                      onClick={() => handleSelectCoSo(cs.id, true)}
                      className={`rounded-2xl border p-4 cursor-pointer transition-all flex flex-col justify-between hover:-translate-y-0.5 ${
                        isSelected
                          ? 'border-emerald-500 ring-2 ring-emerald-500/25 bg-emerald-500/5 shadow-xl'
                          : isDarkMode
                            ? 'bg-slate-900/80 border-slate-800 hover:border-emerald-500/50'
                            : 'bg-white border-slate-200 hover:border-emerald-500 shadow-sm'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            isPartner ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-500/15 text-slate-400'
                          }`}>
                            {isPartner ? '✅ Đặt Online' : '📍 Sân Tham Khảo'}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            {getSportIcon(cs.loai_san_chinh)} {cs.loai_san_chinh || 'Bóng Đá'}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-black line-clamp-1">{cs.ten_co_so}</h3>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <span>{cs.dia_chi}</span>
                        </p>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-800/30 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-400">
                          {cs.so_luong_san && cs.so_luong_san > 0
                            ? `${cs.so_luong_san} sân • Từ ${Number(cs.gia_thap_nhat || 0).toLocaleString('vi-VN')}đ/h`
                            : cs.tinh_thanh || 'Việt Nam'}
                        </span>
                        <span className="font-black text-emerald-500 flex items-center gap-1">
                          <span>{isSelected ? 'Đang xem' : 'Chọn cơ sở'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Thanh phân trang danh sách cơ sở (10 sân / trang) */}
              {coSoTotal > 0 && (() => {
                const startIdx = (coSoPage - 1) * 10 + 1;
                const endIdx = Math.min((coSoPage - 1) * 10 + coSoList.length, coSoTotal);
                const pageItems: (number | '...')[] = [];
                if (coSoTotalPages <= 7) {
                  for (let p = 1; p <= coSoTotalPages; p++) pageItems.push(p);
                } else {
                  pageItems.push(1);
                  if (coSoPage > 3) pageItems.push('...');
                  const fromP = Math.max(2, coSoPage - 1);
                  const toP = Math.min(coSoTotalPages - 1, coSoPage + 1);
                  for (let p = fromP; p <= toP; p++) pageItems.push(p);
                  if (coSoPage < coSoTotalPages - 2) pageItems.push('...');
                  pageItems.push(coSoTotalPages);
                }
                const goToPage = (target: number) => {
                  const next = Math.max(1, Math.min(coSoTotalPages, target));
                  if (next === coSoPage) return;
                  setCoSoPage(next);
                  setTimeout(() => {
                    listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 60);
                };

                return (
                  <div className={`mt-4 pt-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    isDarkMode ? 'border-slate-800/80' : 'border-slate-200'
                  }`}>
                    <div className="text-xs font-bold text-slate-400">
                      Hiển thị <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{startIdx}–{endIdx}</span> trên tổng <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{coSoTotal}</span> cơ sở • Trang <span className="text-emerald-500">{coSoPage}/{coSoTotalPages}</span>
                    </div>

                    {coSoTotalPages > 1 && (
                      <div className="flex items-center gap-1.5 flex-wrap justify-center">
                        <button
                          type="button"
                          onClick={() => goToPage(coSoPage - 1)}
                          disabled={coSoPage <= 1}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-all ${
                            coSoPage <= 1
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer hover:border-emerald-500'
                          } ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'}`}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Trước</span>
                        </button>

                        {pageItems.map((item, idx) =>
                          item === '...' ? (
                            <span key={`dots-${idx}`} className="px-2 text-xs font-bold text-slate-500">
                              ...
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => goToPage(item)}
                              className={`min-w-[34px] h-8 px-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                                item === coSoPage
                                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-600/20'
                                  : isDarkMode
                                    ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-emerald-500'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-500'
                              }`}
                            >
                              {item}
                            </button>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() => goToPage(coSoPage + 1)}
                          disabled={coSoPage >= coSoTotalPages}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 transition-all ${
                            coSoPage >= coSoTotalPages
                              ? 'opacity-40 cursor-not-allowed'
                              : 'cursor-pointer hover:border-emerald-500'
                          } ${isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'}`}
                        >
                          <span>Sau</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </section>

        {/* 3. THÔNG TIN CHI TIẾT CƠ SỞ ĐANG CHỌN & LỊCH ĐẶT SÂN TRỰC TUYẾN (Modal trên điện thoại, Inline trên Desktop) */}
        <div
          ref={detailRef}
          id="chi-tiet-co-so"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMobileDetailModalOpen(false);
          }}
          className={`scroll-mt-28 ${
            isMobileDetailModalOpen
              ? 'fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-end justify-center p-0 md:static md:inset-auto md:z-auto md:bg-transparent md:backdrop-blur-none md:block md:p-0'
              : 'hidden md:block'
          }`}
        >
          <div className={isMobileDetailModalOpen ? 'w-full max-h-[94dvh] overflow-y-auto rounded-t-3xl md:max-h-none md:overflow-visible md:rounded-none' : ''}>
          {isLoadingDetail ? (
            <div className={`p-10 md:p-12 rounded-t-3xl md:rounded-3xl border text-center ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              <RefreshCw className="w-7 h-7 animate-spin text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-400">Đang tải thông tin cơ sở & lịch sân...</p>
            </div>
          ) : selectedCoSo ? (
            <section className={`rounded-t-3xl md:rounded-3xl border overflow-hidden shadow-2xl ${
              cart.length > 0 ? 'pb-32 md:pb-0' : ''
            } ${
              isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {/* Thanh tiêu đề gọn cố định trên Mobile Modal */}
              <div className={`md:hidden sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-3 border-b backdrop-blur-md ${
                isDarkMode ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'
              }`}>
                <div className="min-w-0 flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${isSelectedOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <button
                    type="button"
                    onClick={() => setIsFacilityDetailModalOpen(true)}
                    className="text-sm font-black truncate underline decoration-emerald-500/60 underline-offset-2 hover:text-emerald-400"
                    aria-label={`Xem thông tin và đánh giá ${selectedCoSo.ten_co_so}`}
                  >
                    {selectedCoSo.ten_co_so}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileDetailModalOpen(false)}
                  aria-label="Đóng chi tiết cơ sở"
                  className={`p-1.5 rounded-xl border shrink-0 cursor-pointer ${
                    isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Header Thông Tin Cơ Sở */}
              <div className={`p-3 sm:p-5 md:p-7 border-b grid grid-cols-1 lg:grid-cols-12 gap-2.5 md:gap-5 items-center ${
                isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}>
                <div className="lg:col-span-8 space-y-1.5 md:space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                    <span className={`px-2 py-0.5 md:px-3 md:py-1 rounded-full text-[11px] md:text-xs font-black ${
                      isSelectedOnline ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {isSelectedOnline ? '✅ Đặt Sân Online' : '📍 Sân Tham Khảo'}
                    </span>
                    <span className="px-2 py-0.5 md:px-3 md:py-1 rounded-full bg-blue-500/15 text-blue-400 text-[11px] md:text-xs font-bold">
                      {getSportIcon(selectedCoSo.loai_san_chinh)} {selectedCoSo.loai_san_chinh || 'Đa môn'}
                    </span>
                    {childCourts.length > 0 && (
                      <span className="md:hidden px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 text-[11px] font-black">
                        {childCourts.length} sân
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFacilityDetailModalOpen(true)}
                    className="hidden md:inline-flex text-left text-xl sm:text-2xl font-black underline decoration-emerald-500/60 underline-offset-4 hover:text-emerald-400 transition-colors cursor-pointer"
                    aria-label={`Xem thông tin và đánh giá ${selectedCoSo.ten_co_so}`}
                    title="Xem thông tin và đánh giá cơ sở"
                  >
                    {selectedCoSo.ten_co_so}
                  </button>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] md:text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-rose-400 shrink-0" />
                      <span className="line-clamp-1 md:line-clamp-none">{selectedCoSo.dia_chi}</span>
                    </span>
                    <span className="hidden md:flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400 shrink-0" />
                      <span>{selectedCoSo.gio_mo_cua || '06:00'} – {selectedCoSo.gio_dong_cua || '23:00'}</span>
                    </span>
                    {selectedCoSo.so_dien_thoai && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 md:w-4 md:h-4 text-blue-400 shrink-0" />
                        <span className="font-mono font-bold">{selectedCoSo.so_dien_thoai}</span>
                      </span>
                    )}
                  </div>
                  {selectedCoSo.mo_ta && (
                    <p className="hidden md:block text-xs text-slate-400 pt-1">{selectedCoSo.mo_ta}</p>
                  )}
                </div>

                <div className="hidden lg:flex lg:col-span-4 flex-wrap lg:justify-end gap-2">
                  {childCourts.length > 0 && (
                    <div className={`px-4 py-3 rounded-2xl border text-right ${
                      isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                    }`}>
                      <div className="text-[11px] text-slate-400 font-bold">Số sân hoạt động</div>
                      <div className="text-lg font-black text-emerald-500">{childCourts.length} sân</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Nội dung đặt sân trực tiếp HOẶC nút liên hệ / chủ sân */}
              {isSelectedOnline ? (() => {
                const isMonthlyEnabled = Number((selectedCoSo as any)?.cho_phep_dat_lich_co_dinh ?? 1) === 1;
                const effectiveBookingMode = isMonthlyEnabled ? bookingMode : 'DAILY';
                return (
                <div className="p-3 sm:p-5 md:p-7 space-y-3 md:space-y-5">
                  {/* Nút chuyển chế độ Đặt theo ngày / Đặt theo tháng */}
                  <div className="inline-flex rounded-xl border p-1 gap-1 bg-slate-500/10 border-slate-500/20">
                    <button
                      type="button"
                      onClick={() => setBookingMode('DAILY')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                        effectiveBookingMode === 'DAILY'
                          ? 'bg-emerald-600 text-white shadow'
                          : isDarkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      Đặt theo ngày (Lẻ)
                    </button>
                    {isMonthlyEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          setBookingMode('MONTHLY');
                          if (monthlyForm.ma_san_list.length === 0 && childCourts.length > 0) {
                            setMonthlyForm((p) => ({ ...p, ma_san_list: [String(childCourts[0].id)] }));
                          }
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                          effectiveBookingMode === 'MONTHLY'
                            ? 'bg-indigo-600 text-white shadow'
                            : isDarkMode ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-white'
                        }`}
                      >
                        Đặt theo tháng (Cố định)
                      </button>
                    )}
                  </div>

                  {effectiveBookingMode === 'DAILY' ? (
                  <>
                  {/* Thanh điều khiển ngày & lọc sân con (kiểu layout đặt sân chuẩn) */}
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => shiftDate(-1)}
                        className={`p-1.5 sm:p-2 rounded-xl border cursor-pointer shrink-0 ${
                          isDarkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <div className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl font-black text-[11px] sm:text-sm whitespace-nowrap ${
                        isDarkMode ? 'bg-slate-800 text-white' : 'bg-slate-800 text-white'
                      }`}>
                        {formatVietnameseDate(selectedDate)}
                      </div>
                      <button
                        type="button"
                        onClick={() => shiftDate(1)}
                        className={`p-1.5 sm:p-2 rounded-xl border cursor-pointer shrink-0 ${
                          isDarkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-slate-100 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                      <div className={`relative flex-1 min-w-0 sm:flex-initial inline-flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold ${
                        isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                      }`}>
                        <span>{formatDateDMY(selectedDate)}</span>
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <input
                          type="date"
                          value={selectedDate}
                          min={toLocalDateISO()}
                          onClick={(e) => (e.currentTarget as any).showPicker?.()}
                          onChange={(e) => {
                            if (e.target.value) setSelectedDate(e.target.value);
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={courtFilterId}
                        onChange={(e) => setCourtFilterId(e.target.value)}
                        className={`flex-1 min-w-0 sm:flex-initial px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold outline-none cursor-pointer ${
                          isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                        }`}
                      >
                        <option value="ALL">Sân: Tất cả ({childCourts.length} sân)</option>
                        {childCourts.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.ten_san} ({s.ten_loai})
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => setOnlyEmptySlots((v) => !v)}
                        className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          onlyEmptySlots
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : isDarkMode ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Chỉ hiện ca trống</span>
                      </button>
                    </div>
                  </div>

                  {/* Chú thích màu trạng thái & Giờ hoạt động cơ sở */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[10px] sm:text-[11px] font-bold text-slate-400">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-4">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-indigo-600 inline-block" /> Trống</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-600 inline-block" /> Đã đặt</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-500 inline-block" /> Đang giữ (2h)</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-green-500 inline-block" /> Đang chọn</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-500 inline-block" /> Khóa sân</span>
                    </div>
                    <div className="text-emerald-400 font-black">
                      ⏰ Mở cửa: {selectedCoSo?.gio_mo_cua || '06:00'} – Đóng cửa: {selectedCoSo?.gio_dong_cua || '23:00'}
                    </div>
                  </div>

                  {/* Ma trận Lịch Giờ: Mobile giữ nguyên (cột sân), Tablet/PC xoay ngang (sân cột đứng, giờ hàng ngang, ô vuông) */}
                  <div className={`md:hidden rounded-2xl border overflow-x-auto ${
                    isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
                  }`}>
                    <table className="w-full text-center border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-slate-50'}`}>
                          {visibleCourts.map((san) => (
                            <th key={san.id} className="p-2 min-w-[115px]">
                              <div className="text-xs font-black flex items-center justify-center gap-1">
                                <span>{getSportIcon(san.ten_loai)}</span>
                                <span className="truncate">{san.ten_san}</span>
                                {san.trang_thai !== 'SAN_SANG' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] shrink-0">🔒 Khóa</span>
                                )}
                              </div>
                              <div className="text-[10px] font-bold text-slate-400 mt-0.5 whitespace-nowrap">
                                {san.ten_loai} • {Number((san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/20">
                        {onlyEmptySlots && visibleTimeSlots.length === 0 ? (
                          <tr>
                            <td colSpan={visibleCourts.length} className="p-6 text-center text-xs font-semibold text-slate-400">
                              Không còn ca trống trong khung giờ đang hiển thị.
                            </td>
                          </tr>
                        ) : visibleTimeSlots.map((slot) => (
                          <tr key={slot.start} className="hover:bg-slate-500/5">
                            {visibleCourts.map((san) => {
                              const st = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);
                              const cls =
                                st === 'SELECTED'
                                  ? 'bg-green-500 hover:bg-green-400 text-white ring-2 ring-green-300 shadow-md shadow-green-500/30'
                                  : st === 'LOCKED_PITCH'
                                    ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                                    : st === 'BOOKED'
                                      ? 'bg-rose-600/80 text-white cursor-not-allowed opacity-85'
                                      : st === 'LOCKED_OTHER'
                                        ? 'bg-amber-500/80 text-slate-950 cursor-not-allowed'
                                        : st === 'PAST' || st === 'CLOSED'
                                          ? isDarkMode
                                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm';
                              const label =
                                st === 'SELECTED'
                                  ? `✓ ${slot.label}`
                                  : st === 'LOCKED_PITCH'
                                    ? '🔒 Khóa sân'
                                    : st === 'BOOKED'
                                      ? 'Đã đặt'
                                      : st === 'LOCKED_OTHER'
                                        ? 'Đang giữ'
                                        : slot.label;

                              return (
                                <td key={san.id} className="p-1">
                                  <button
                                    type="button"
                                    disabled={st === 'LOCKED_PITCH' || st === 'BOOKED' || st === 'PAST' || st === 'CLOSED' || st === 'LOCKED_OTHER'}
                                    onClick={() => handleToggleSlot(san, slot)}
                                    className={`w-full py-1.5 px-2 rounded-full text-[11px] font-black whitespace-nowrap transition-all ${cls}`}
                                  >
                                    {label}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tablet & PC: Tên sân cột đứng bên trái, thời gian cột ngang bên trên, ô vuông từng khung giờ */}
                  <div className={`hidden md:block rounded-2xl border overflow-x-auto ${
                    isDarkMode ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-white'
                  }`}>
                    <table className="w-full text-center border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? 'border-slate-800 bg-slate-900/80' : 'border-slate-200 bg-slate-50'}`}>
                          <th className={`p-3 text-left text-xs font-black min-w-[190px] sticky left-0 z-20 border-r ${
                            isDarkMode ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}>
                            Sân / Giờ (GMT+7)
                          </th>
                          {visibleTimeSlots.map((slot) => (
                            <th key={slot.start} className="px-1.5 py-2.5 min-w-[68px]">
                              <div className={`text-xs font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                                {slot.label}
                              </div>
                              <div className="text-[10px] font-semibold text-slate-400">
                                {slot.start}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/20">
                        {onlyEmptySlots && visibleTimeSlots.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="p-6 text-center text-xs font-semibold text-slate-400">
                              Không còn ca trống trong khung giờ đang hiển thị.
                            </td>
                          </tr>
                        ) : visibleCourts.map((san) => (
                          <tr key={san.id} className="hover:bg-slate-500/5">
                            <td className={`p-3 text-left sticky left-0 z-10 border-r ${
                              isDarkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
                            }`}>
                              <div className="text-xs sm:text-sm font-black flex items-center gap-1.5">
                                <span>{getSportIcon(san.ten_loai)}</span>
                                <span className="truncate max-w-[130px]">{san.ten_san}</span>
                                {san.trang_thai !== 'SAN_SANG' && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] shrink-0">🔒 Khóa</span>
                                )}
                              </div>
                              <div className="text-[11px] font-bold text-slate-400 mt-0.5 whitespace-nowrap">
                                {san.ten_loai} • {Number((san.don_gia_phut || 5000) * 60).toLocaleString('vi-VN')} đ/h
                              </div>
                            </td>
                            {visibleTimeSlots.map((slot) => {
                              const st = getSlotStatus(san.id, slot.start, slot.end, san.trang_thai);
                              const cls =
                                st === 'SELECTED'
                                  ? 'bg-green-500 hover:bg-green-400 text-white ring-2 ring-green-300 shadow-md shadow-green-500/30'
                                  : st === 'LOCKED_PITCH'
                                    ? 'bg-slate-700/70 text-slate-400 cursor-not-allowed'
                                    : st === 'BOOKED'
                                      ? 'bg-rose-600/80 text-white cursor-not-allowed opacity-85'
                                      : st === 'LOCKED_OTHER'
                                        ? 'bg-amber-500/80 text-slate-950 cursor-not-allowed'
                                        : st === 'PAST' || st === 'CLOSED'
                                          ? isDarkMode
                                            ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer shadow-sm';
                              const label =
                                st === 'SELECTED'
                                  ? `✓ ${slot.label}`
                                  : st === 'LOCKED_PITCH'
                                    ? '🔒'
                                    : st === 'BOOKED'
                                      ? 'Đã đặt'
                                      : st === 'LOCKED_OTHER'
                                        ? 'Giữ'
                                        : slot.label;

                              return (
                                <td key={slot.start} className="p-1.5">
                                  <button
                                    type="button"
                                    title={`${san.ten_san} • ${slot.start}–${slot.end}`}
                                    disabled={st === 'LOCKED_PITCH' || st === 'BOOKED' || st === 'PAST' || st === 'CLOSED' || st === 'LOCKED_OTHER'}
                                    onClick={() => handleToggleSlot(san, slot)}
                                    className={`w-14 h-12 mx-auto rounded-xl text-[11px] font-black flex items-center justify-center leading-tight transition-all ${cls}`}
                                  >
                                    {label}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  </>
                  ) : (() => {
                    const toMinutes = (hhmm: string) => {
                      if (!hhmm) return -1;
                      const [h, m] = hhmm.split(':').map(Number);
                      return (h || 0) * 60 + (m || 0);
                    };
                    const resetMonthlyPreview = () =>
                      setMonthlyPreview({ isLoading: false, error: '', tong_quan: null, chi_tiet_ngay: [] });

                    const selectedCourtIds = monthlyForm.ma_san_list.length > 0
                      ? monthlyForm.ma_san_list
                      : (childCourts[0] ? [String(childCourts[0].id)] : []);
                    const selectedCourts = childCourts.filter((c) => selectedCourtIds.includes(String(c.id)));
                    const startMin = toMinutes(monthlyForm.gio_bat_dau);
                    const endMin = toMinutes(monthlyForm.gio_ket_thuc);
                    const durationHours = startMin >= 0 && endMin > startMin ? (endMin - startMin) / 60 : 1;
                    const getCourtSessionPrice = (c: SanConItem) => {
                      const hr = Number(c.don_gia_gio || (c.don_gia_phut ? c.don_gia_phut * 60 : 60000));
                      return Math.round(hr * durationHours);
                    };

                    const runMonthlyCheck = async (overrideTime?: { gio_bat_dau: string; gio_ket_thuc: string }) => {
                      const f = monthlyForm;
                      const checkStart = overrideTime?.gio_bat_dau || f.gio_bat_dau;
                      const checkEnd = overrideTime?.gio_ket_thuc || f.gio_ket_thuc;
                      if (selectedCourts.length === 0) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn ít nhất 1 sân.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (f.weekdays.length === 0) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn ít nhất 1 thứ trong tuần.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (!checkStart) {
                        setMonthlyPreview({ isLoading: false, error: 'Vui lòng chọn thời gian bắt đầu trước.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      if (!checkEnd || toMinutes(checkEnd) <= toMinutes(checkStart)) {
                        setMonthlyPreview({ isLoading: false, error: 'Thời gian kết thúc phải lớn hơn thời gian bắt đầu.', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                        return;
                      }
                      setMonthlyPreview((prev) => ({ ...prev, isLoading: true, error: '' }));
                      try {
                        const durationRatio = Math.max(0.5, (toMinutes(checkEnd) - toMinutes(checkStart)) / 60);
                        const responses = await Promise.all(
                          selectedCourts.map(async (c) => {
                            const perSession = Math.round(Number(c.don_gia_gio || c.don_gia_phut * 60 || 0) * durationRatio);
                            const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/kiem-tra`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                ma_san: Number(c.id),
                                cac_thu_trong_tuan: f.weekdays.join(','),
                                gio_bat_dau: checkStart,
                                gio_ket_thuc: checkEnd,
                                tu_ngay: f.tu_ngay,
                                den_ngay: f.den_ngay,
                                don_gia_moi_buoi: perSession
                              })
                            });
                            const json = await res.json();
                            if (!res.ok || !json.success) throw new Error(json.message || `Không thể kiểm tra lịch sân ${c.ten_san}.`);
                            return { court: c, perSession, tq: json.data?.tong_quan || {}, details: json.data?.chi_tiet_ngay || [] };
                          })
                        );
                        const agg = responses.reduce(
                          (acc, r) => ({
                            tong_so_buoi_du_kien: acc.tong_so_buoi_du_kien + Number(r.tq.tong_so_buoi_du_kien || 0),
                            so_buoi_hop_le: acc.so_buoi_hop_le + Number(r.tq.so_buoi_hop_le || 0),
                            so_buoi_bi_trung: acc.so_buoi_bi_trung + Number(r.tq.so_buoi_bi_trung || 0),
                            tong_tien_du_kien: acc.tong_tien_du_kien + Number(r.tq.tong_tien_du_kien || 0),
                            per_court: [
                              ...acc.per_court,
                              {
                                id: r.court.id,
                                ten_san: r.court.ten_san,
                                perSession: r.perSession,
                                hop_le: Number(r.tq.so_buoi_hop_le || 0),
                                bi_trung: Number(r.tq.so_buoi_bi_trung || 0),
                                tong_tien: Number(r.tq.tong_tien_du_kien || 0)
                              }
                            ]
                          }),
                          { tong_so_buoi_du_kien: 0, so_buoi_hop_le: 0, so_buoi_bi_trung: 0, tong_tien_du_kien: 0, per_court: [] as any[] }
                        );
                        setMonthlyPreview({
                          isLoading: false,
                          error: '',
                          tong_quan: agg,
                          chi_tiet_ngay: responses.flatMap((r) =>
                            (r.details || []).map((d: any) => ({
                              ...d,
                              ma_san: r.court.id,
                              ten_san: d.ten_san || r.court.ten_san,
                              gio_bat_dau: d.gio_bat_dau || checkStart,
                              gio_ket_thuc: d.gio_ket_thuc || checkEnd,
                            }))
                          )
                        });
                        if (agg.so_buoi_bi_trung > 0) {
                          setIsLoadingMonthlySuggestions(true);
                          fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/goi-y`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              danh_sach_ma_san: selectedCourts.map((c) => Number(c.id)),
                              cac_thu_trong_tuan: f.weekdays.join(','),
                              gio_bat_dau: checkStart,
                              gio_ket_thuc: checkEnd,
                              tu_ngay: f.tu_ngay,
                              den_ngay: f.den_ngay
                            })
                          })
                            .then((r) => r.json())
                            .then((sugJson) => {
                              if (sugJson?.success && Array.isArray(sugJson.data)) {
                                setMonthlySuggestions(sugJson.data);
                              } else {
                                setMonthlySuggestions([]);
                              }
                            })
                            .catch(() => setMonthlySuggestions([]))
                            .finally(() => setIsLoadingMonthlySuggestions(false));
                        } else {
                          setMonthlySuggestions([]);
                        }
                      } catch (err: any) {
                        setMonthlyPreview({ isLoading: false, error: err.message || 'Lỗi kiểm tra lịch', tong_quan: null, chi_tiet_ngay: [] });
                        setMonthlySuggestions([]);
                      }
                    };

                    const handleCreateMonthlyQr = async (e: React.FormEvent) => {
                      e.preventDefault();
                      if (!currentUser?.id) {
                        showToast('error', 'Vui lòng đăng nhập tài khoản trước khi đặt sân theo tháng!');
                        return;
                      }
                      if (selectedCourts.length === 0) {
                        showToast('error', 'Vui lòng chọn ít nhất 1 sân.');
                        return;
                      }
                      if (monthlyForm.weekdays.length === 0) {
                        showToast('error', 'Vui lòng chọn ít nhất 1 thứ trong tuần.');
                        return;
                      }
                      if (!monthlyForm.gio_bat_dau || !monthlyForm.gio_ket_thuc || toMinutes(monthlyForm.gio_ket_thuc) <= toMinutes(monthlyForm.gio_bat_dau)) {
                        showToast('error', 'Vui lòng chọn giờ bắt đầu và giờ kết thúc hợp lệ (giờ kết thúc > giờ bắt đầu).');
                        return;
                      }
                      if (!monthlyPreview.tong_quan) {
                        showToast('error', 'Vui lòng nhấn "Kiểm tra lịch trống" trước khi thanh toán.');
                        return;
                      }
                      if (!monthlyForm.ten_doi_bong.trim() || !monthlyForm.so_dien_thoai.trim()) {
                        showToast('error', 'Vui lòng nhập tên đội / người đặt và số điện thoại.');
                        return;
                      }
                      setMonthlyQrModal({ isOpen: true, isCreating: true, isChecking: false, isPaid: false, data: null, error: '' });
                      try {
                        const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
                        const res = await fetch(`${API_BASE_URL}/dat-san/lich-co-dinh/tao-qr`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            ...(token ? { Authorization: `Bearer ${token}` } : {})
                          },
                          body: JSON.stringify({
                            ma_nguoi_dung: currentUser.id,
                            courts: selectedCourts.map((c) => ({
                              ma_san: Number(c.id),
                              don_gia_moi_buoi: getCourtSessionPrice(c)
                            })),
                            ten_doi_bong: monthlyForm.ten_doi_bong.trim(),
                            so_dien_thoai: monthlyForm.so_dien_thoai.trim(),
                            cac_thu_trong_tuan: monthlyForm.weekdays.join(','),
                            gio_bat_dau: monthlyForm.gio_bat_dau,
                            gio_ket_thuc: monthlyForm.gio_ket_thuc,
                            tu_ngay: monthlyForm.tu_ngay,
                            den_ngay: monthlyForm.den_ngay,
                            loai_thanh_toan: monthlyForm.loai_thanh_toan,
                            bo_qua_ngay_trung: monthlyForm.bo_qua_ngay_trung
                          })
                        });
                        const json = await res.json();
                        if (isAuthExpiredResponse(res.status, json?.message)) {
                          handleExpiredSession();
                          return;
                        }
                        if (!res.ok || !json.success) throw new Error(json.message || 'Không thể tạo mã thanh toán.');
                        const rawValidCourtDates: Array<{ ma_san: number; dates: string[] }> = Array.isArray(json.data?.valid_court_dates) && json.data.valid_court_dates.length > 0
                          ? json.data.valid_court_dates
                          : selectedCourts.map((c) => ({
                              ma_san: Number(c.id),
                              dates: (monthlyPreview.chi_tiet_ngay || [])
                                .filter((d: any) => !d.bi_trung && d.ngay_da)
                                .map((d: any) => String(d.ngay_da).slice(0, 10))
                            }));
                        const slotStartsToHold = timeSlots
                          .filter((t) => toMinutes(t.start) >= toMinutes(monthlyForm.gio_bat_dau) && toMinutes(t.start) < toMinutes(monthlyForm.gio_ket_thuc))
                          .map((t) => t.start);
                        const newHoldKeys: string[] = [];
                        for (const vc of rawValidCourtDates) {
                          for (const dStr of vc.dates) {
                            for (const st of slotStartsToHold) {
                              newHoldKeys.push(`${dStr}_${vc.ma_san}_${st}`);
                            }
                          }
                        }
                        if (newHoldKeys.length > 0) {
                          socketRef.current?.emit('lock_slots', newHoldKeys);
                          setLockedSlots((prev) => Array.from(new Set([...prev, ...newHoldKeys])));
                        }
                        setMonthlyHoldKeys(newHoldKeys);
                        setMonthlyHoldSecondsLeft(600);
                        setMonthlyQrModal({
                          isOpen: true,
                          isCreating: false,
                          isChecking: false,
                          isPaid: false,
                          data: {
                            ...json.data,
                            ten_san: selectedCourts.map((c) => c.ten_san).join(', '),
                            co_so: selectedCoSo?.ten_co_so
                          },
                          error: ''
                        });
                      } catch (err: any) {
                        setMonthlyQrModal({ isOpen: false, isCreating: false, isChecking: false, isPaid: false, data: null, error: '' });
                        showToast('error', err.message || 'Không thể tạo thanh toán đặt tháng.');
                      }
                    };

                    const weekdayOptions = [
                      { id: '2', label: 'T2' },
                      { id: '3', label: 'T3' },
                      { id: '4', label: 'T4' },
                      { id: '5', label: 'T5' },
                      { id: '6', label: 'T6' },
                      { id: '7', label: 'T7' },
                      { id: 'CN', label: 'CN' }
                    ];
                    const tq = monthlyPreview.tong_quan;
                    const totalEst = tq ? Number(tq.tong_tien_du_kien || 0) : 0;
                    const payNow = monthlyForm.loai_thanh_toan === 'TOAN_BO' ? totalEst : Math.round(totalEst * 0.3);

                    return (
                      <form onSubmit={handleCreateMonthlyQr} className="space-y-4 text-xs">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="block font-bold">1. Chọn sân (có thể chọn nhiều sân) *</label>
                              {childCourts.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const allSelected = selectedCourts.length === childCourts.length;
                                    setMonthlyForm({
                                      ...monthlyForm,
                                      ma_san_list: allSelected ? [String(childCourts[0].id)] : childCourts.map((c) => String(c.id))
                                    });
                                    resetMonthlyPreview();
                                  }}
                                  className="text-[11px] font-bold text-indigo-400 hover:underline cursor-pointer"
                                >
                                  {selectedCourts.length === childCourts.length ? 'Bỏ chọn bớt' : 'Chọn tất cả sân'}
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {childCourts.map((s) => {
                                const active = selectedCourtIds.includes(String(s.id));
                                const rate = Number(s.don_gia_gio || (s.don_gia_phut ? s.don_gia_phut * 60 : 60000));
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                      const idStr = String(s.id);
                                      const nextList = active
                                        ? (selectedCourtIds.length > 1 ? selectedCourtIds.filter((x) => x !== idStr) : selectedCourtIds)
                                        : [...selectedCourtIds, idStr];
                                      setMonthlyForm({ ...monthlyForm, ma_san_list: nextList });
                                      resetMonthlyPreview();
                                    }}
                                    className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                      active
                                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400 font-black'
                                        : isDarkMode ? 'border-slate-700 bg-slate-950/60 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <div>{active ? '✓ ' : ''}{s.ten_san}</div>
                                    <div className="text-[10px] opacity-80">{s.ten_loai} • {rate.toLocaleString('vi-VN')} đ/h</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold mb-1.5">2. Thời hạn gói tháng *</label>
                            <div className="flex flex-wrap gap-2 mb-2">
                              {([1, 2, 3] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setMonthlyForm({ ...monthlyForm, months: m, den_ngay: addMonthsISO(monthlyForm.tu_ngay, m) });
                                    resetMonthlyPreview();
                                  }}
                                  className={`px-3 py-1.5 rounded-xl border font-bold cursor-pointer ${
                                    monthlyForm.months === m
                                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                                      : isDarkMode ? 'border-slate-700 text-slate-300' : 'border-slate-300 text-slate-600'
                                  }`}
                                >
                                  {m} tháng
                                </button>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div className={`relative flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                                <span>{formatDateDMY(monthlyForm.tu_ngay)}</span>
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <input
                                  type="date"
                                  value={monthlyForm.tu_ngay}
                                  min={toLocalDateISO()}
                                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                                  onChange={(e) => {
                                    setMonthlyForm({ ...monthlyForm, tu_ngay: e.target.value, den_ngay: addMonthsISO(e.target.value, monthlyForm.months) });
                                    resetMonthlyPreview();
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                              </div>
                              <div className={`relative flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border font-bold ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'}`}>
                                <span>{formatDateDMY(monthlyForm.den_ngay)}</span>
                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <input
                                  type="date"
                                  value={monthlyForm.den_ngay}
                                  min={monthlyForm.tu_ngay}
                                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                                  onChange={(e) => {
                                    setMonthlyForm({ ...monthlyForm, den_ngay: e.target.value });
                                    resetMonthlyPreview();
                                  }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block font-bold mb-1.5">3. Chọn các thứ lặp lại trong tuần *</label>
                            <div className="flex flex-wrap gap-1.5">
                              {weekdayOptions.map((d) => {
                                const active = monthlyForm.weekdays.includes(d.id);
                                return (
                                  <button
                                    key={d.id}
                                    type="button"
                                    onClick={() => {
                                      const nextDays = active
                                        ? monthlyForm.weekdays.filter((x) => x !== d.id)
                                        : [...monthlyForm.weekdays, d.id];
                                      setMonthlyForm({ ...monthlyForm, weekdays: nextDays });
                                      resetMonthlyPreview();
                                    }}
                                    className={`px-3 py-1.5 rounded-xl border font-black cursor-pointer ${
                                      active
                                        ? 'border-indigo-500 bg-indigo-600 text-white'
                                        : isDarkMode ? 'border-slate-700 bg-slate-950 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    {d.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <label className="block font-bold mb-1.5">4. Khung giờ cố định *</label>
                            <div className="space-y-2">
                              <select
                                value={monthlyForm.gio_bat_dau}
                                onChange={(e) => {
                                  const newStart = e.target.value;
                                  if (!newStart) {
                                    setMonthlyForm({ ...monthlyForm, gio_bat_dau: '', gio_ket_thuc: '' });
                                    resetMonthlyPreview();
                                    return;
                                  }
                                  const prevDiff =
                                    monthlyForm.gio_bat_dau && monthlyForm.gio_ket_thuc
                                      ? toMinutes(monthlyForm.gio_ket_thuc) - toMinutes(monthlyForm.gio_bat_dau)
                                      : 0;
                                  const startMin = toMinutes(newStart);
                                  const closeMin = facilityCloseMin;
                                  const candidateDurations = [60, 90, 120];
                                  let nextEnd = '';
                                  if ([60, 90, 120].includes(prevDiff)) {
                                    const candMin = startMin + prevDiff;
                                    const candStr = minutesToTimeStr(candMin);
                                    if (candMin <= closeMin && !isMonthlyRangeLocked(newStart, candStr)) {
                                      nextEnd = candStr;
                                    }
                                  }
                                  if (!nextEnd) {
                                    for (const dMins of candidateDurations) {
                                      const candMin = startMin + dMins;
                                      const candStr = minutesToTimeStr(candMin);
                                      if (candMin <= closeMin && !isMonthlyRangeLocked(newStart, candStr)) {
                                        nextEnd = candStr;
                                        break;
                                      }
                                    }
                                  }
                                  setMonthlyForm({ ...monthlyForm, gio_bat_dau: newStart, gio_ket_thuc: nextEnd });
                                  resetMonthlyPreview();
                                }}
                                className={`w-full px-3 py-2 rounded-xl border font-bold outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                              >
                                <option value="">-- Chọn giờ bắt đầu --</option>
                                {facilityTimeSlots
                                  .filter((t) => toMinutes(t.start) + 60 <= facilityCloseMin)
                                  .map((t) => {
                                    const minEndStr = minutesToTimeStr(toMinutes(t.start) + 60);
                                    const locked = isMonthlyRangeLocked(t.start, minEndStr);
                                    return (
                                      <option key={t.start} value={t.start} disabled={locked}>
                                        {locked ? `🔒 ${t.start} (Đã khóa)` : t.start}
                                      </option>
                                    );
                                  })}
                              </select>

                              {monthlyForm.gio_bat_dau ? (() => {
                                const startMin = toMinutes(monthlyForm.gio_bat_dau);
                                const closeMin = facilityCloseMin;
                                const currentDiff = monthlyForm.gio_ket_thuc ? toMinutes(monthlyForm.gio_ket_thuc) - startMin : 0;
                                const durations = [
                                  { mins: 60, label: '1h' },
                                  { mins: 90, label: '1h30' },
                                  { mins: 120, label: '2h' }
                                ];
                                return (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-[11px] font-bold text-slate-400">Thời gian sử dụng:</span>
                                    {durations.map((d) => {
                                      const endMin = startMin + d.mins;
                                      const endStr = minutesToTimeStr(endMin);
                                      const exceedsClose = endMin > closeMin;
                                      const slotLocked = isMonthlyRangeLocked(monthlyForm.gio_bat_dau, endStr);
                                      const disabled = exceedsClose || slotLocked;
                                      const active = currentDiff === d.mins;
                                      return (
                                        <button
                                          key={d.mins}
                                          type="button"
                                          disabled={disabled}
                                          onClick={() => {
                                            setMonthlyForm({ ...monthlyForm, gio_ket_thuc: endStr });
                                            resetMonthlyPreview();
                                          }}
                                          className={`px-3 py-1.5 rounded-xl border font-black text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                            active
                                              ? 'border-indigo-500 bg-indigo-600 text-white shadow'
                                              : isDarkMode ? 'border-slate-700 bg-slate-950 text-slate-300 hover:border-indigo-500/60' : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-400'
                                          }`}
                                        >
                                          {d.label}{' '}
                                          {slotLocked && !exceedsClose ? (
                                            <span className="opacity-80 font-normal">(🔒 Khóa)</span>
                                          ) : !exceedsClose ? (
                                            <span className="opacity-75 font-normal">({endStr})</span>
                                          ) : null}
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })() : (
                                <div className="text-[11px] text-slate-400 italic">
                                  Chọn giờ bắt đầu trước để chọn thời gian sử dụng (1h / 1h30 / 2h)
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block font-bold mb-1">Tên đội / Người đặt *</label>
                            <input
                              required
                              value={monthlyForm.ten_doi_bong}
                              onChange={(e) => setMonthlyForm((p) => ({ ...p, ten_doi_bong: e.target.value }))}
                              placeholder="VD: FC Lạc Hồng"
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1">Số điện thoại *</label>
                            <input
                              required
                              value={monthlyForm.so_dien_thoai}
                              onChange={(e) => setMonthlyForm((p) => ({ ...p, so_dien_thoai: e.target.value }))}
                              placeholder="09xxxxxxxx"
                              className={`w-full px-3 py-2 rounded-xl border outline-none ${isDarkMode ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300'}`}
                            />
                          </div>
                        </div>

                        <div className={`rounded-2xl border p-4 space-y-2.5 ${isDarkMode ? 'bg-slate-950/70 border-indigo-500/30' : 'bg-indigo-50/60 border-indigo-200'}`}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-black text-indigo-400">Xem trước lịch & Chi phí tháng</span>
                            <button
                              type="button"
                              onClick={() => runMonthlyCheck()}
                              className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-400 font-bold hover:bg-indigo-500/25 cursor-pointer"
                            >
                              {monthlyPreview.isLoading ? 'Đang kiểm tra...' : 'Kiểm tra lịch trống'}
                            </button>
                          </div>

                          {monthlyPreview.error && <p className="text-rose-500 font-bold">{monthlyPreview.error}</p>}

                          {tq ? (
                            <div className="space-y-2">
                              <div className="flex flex-wrap gap-4">
                                <span>Tổng dự kiến: <strong>{tq.tong_so_buoi_du_kien} buổi</strong></span>
                                <span className="text-emerald-500">Hợp lệ: <strong>{tq.so_buoi_hop_le} buổi</strong></span>
                                {Number(tq.so_buoi_bi_trung) > 0 && (
                                  <span className="text-red-500 font-bold">Bị trùng: <strong>{tq.so_buoi_bi_trung} buổi</strong></span>
                                )}
                              </div>
                              {Number(tq.so_buoi_bi_trung) > 0 && (() => {
                                const conflictSessions = (monthlyPreview.chi_tiet_ngay || []).filter((d: any) => Boolean(d.bi_trung));
                                const formatDurationLabel = (mins: number) => {
                                  if (mins === 60) return '1h';
                                  if (mins === 90) return '1h30';
                                  if (mins === 120) return '2h';
                                  const h = Math.floor(mins / 60);
                                  const m = mins % 60;
                                  return m > 0 ? `${h}h${m}` : `${h}h`;
                                };
                                return (
                                  <div className="space-y-2.5">
                                    {/* Cách 1: Tự động bỏ qua các buổi bị trùng lịch */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-red-500">
                                        <input
                                          type="checkbox"
                                          checked={monthlyForm.bo_qua_ngay_trung}
                                          onChange={(e) => setMonthlyForm((p) => ({ ...p, bo_qua_ngay_trung: e.target.checked }))}
                                        />
                                        <span>Cách 1: Tự động bỏ qua {tq.so_buoi_bi_trung} buổi bị trùng lịch (đặt {tq.so_buoi_hop_le} buổi)</span>
                                      </label>
                                      {!monthlyForm.bo_qua_ngay_trung && (
                                        <button
                                          type="button"
                                          onClick={() => setMonthlyForm((p) => ({ ...p, bo_qua_ngay_trung: true }))}
                                          className="px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-500 text-[11px] font-bold cursor-pointer transition-colors"
                                        >
                                          Áp dụng Cách 1
                                        </button>
                                      )}
                                    </div>

                                    {conflictSessions.length > 0 && (
                                      <div className={`rounded-xl border p-2.5 space-y-1.5 max-h-44 overflow-y-auto ${
                                        isDarkMode ? 'bg-red-950/30 border-red-500/30' : 'bg-red-50 border-red-200'
                                      }`}>
                                        <div className="text-[11px] font-black text-red-500 uppercase tracking-wide">
                                          Chi tiết buổi bị trùng ({conflictSessions.length} buổi):
                                        </div>
                                        <div className="space-y-1">
                                          {conflictSessions.map((d: any, idx: number) => {
                                            const rawDate = d.ngay_da ? String(d.ngay_da).slice(0, 10) : '';
                                            const parts = rawDate.split('-');
                                            const dmy = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : rawDate;
                                            const timeRange = `${d.gio_bat_dau || monthlyForm.gio_bat_dau} - ${d.gio_ket_thuc || monthlyForm.gio_ket_thuc}`;
                                            return (
                                              <div
                                                key={`${d.ma_san || idx}-${rawDate}-${idx}`}
                                                className={`text-xs px-2.5 py-1.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 ${
                                                  isDarkMode
                                                    ? 'bg-red-950/40 border-red-500/20 text-red-200'
                                                    : 'bg-white border-red-200 text-red-700'
                                                }`}
                                              >
                                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-semibold">
                                                  <span className="font-black text-red-500">{d.ten_san || 'Sân đã chọn'}</span>
                                                  <span>• {d.thu_tieng_viet || ''}</span>
                                                  <span>• Ngày {dmy}</span>
                                                  <span>• {timeRange}</span>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {/* Cách 2: Gợi ý khung giờ & thời gian sử dụng không bị trùng */}
                                    <div className={`rounded-xl border p-2.5 space-y-2 ${
                                      isDarkMode ? 'bg-indigo-950/30 border-indigo-500/30' : 'bg-indigo-50/80 border-indigo-200'
                                    }`}>
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-black text-indigo-400 uppercase tracking-wide">
                                          Cách 2: Gợi ý khung giờ &amp; thời gian sử dụng trống 100%
                                        </span>
                                        {isLoadingMonthlySuggestions && (
                                          <span className="text-[11px] text-indigo-400 font-semibold">Đang tìm khung giờ...</span>
                                        )}
                                      </div>
                                      {!isLoadingMonthlySuggestions && monthlySuggestions.length === 0 ? (
                                        <p className="text-[11px] text-slate-400">
                                          Không có khung giờ nào trống hoàn toàn cả tháng cho tất cả sân đã chọn. Bạn có thể dùng Cách 1 để bỏ qua buổi trùng.
                                        </p>
                                      ) : (
                                        <div className="flex flex-wrap gap-1.5">
                                          {monthlySuggestions.map((sug) => (
                                            <button
                                              key={`${sug.gio_bat_dau}-${sug.thoi_luong_phut}`}
                                              type="button"
                                              onClick={() => {
                                                setMonthlyForm((p) => ({
                                                  ...p,
                                                  gio_bat_dau: sug.gio_bat_dau,
                                                  gio_ket_thuc: sug.gio_ket_thuc,
                                                  bo_qua_ngay_trung: false
                                                }));
                                                void runMonthlyCheck({
                                                  gio_bat_dau: sug.gio_bat_dau,
                                                  gio_ket_thuc: sug.gio_ket_thuc
                                                });
                                              }}
                                              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
                                                isDarkMode
                                                  ? 'bg-slate-900 hover:bg-indigo-600 text-indigo-300 hover:text-white border-indigo-500/40'
                                                  : 'bg-white hover:bg-indigo-600 text-indigo-700 hover:text-white border-indigo-300 shadow-xs'
                                              }`}
                                              title={`Chọn khung ${sug.gio_bat_dau} - ${sug.gio_ket_thuc} (${formatDurationLabel(sug.thoi_luong_phut)}) — trống đủ ${sug.so_buoi_hop_le} buổi/sân`}
                                            >
                                              {sug.gio_bat_dau} - {sug.gio_ket_thuc} ({formatDurationLabel(sug.thoi_luong_phut)})
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })()}
                              {Array.isArray(tq.per_court) && tq.per_court.length > 1 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {tq.per_court.map((pc: any) => (
                                    <span key={pc.id} className="px-2 py-1 rounded-lg bg-indigo-500/10 text-[11px] font-semibold">
                                      {pc.ten_san}: {pc.hop_le} buổi ({Number(pc.tong_tien).toLocaleString('vi-VN')} đ)
                                    </span>
                                  ))}
                                </div>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-500/20">
                                <div>
                                  <span className="text-slate-400">Tổng tiền ({selectedCourts.length} sân): </span>
                                  <strong className="text-sm">{totalEst.toLocaleString('vi-VN')} đ</strong>
                                </div>
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                                  <button
                                    type="button"
                                    onClick={() => setMonthlyForm((p) => ({ ...p, loai_thanh_toan: 'COC_30' }))}
                                    className={`w-full sm:w-auto px-3 py-2 sm:py-1 rounded-lg border font-bold text-center cursor-pointer transition-colors ${monthlyForm.loai_thanh_toan === 'COC_30' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-600 text-slate-400'}`}
                                  >
                                    Đặt cọc 30% ({Math.round(totalEst * 0.3).toLocaleString('vi-VN')} đ)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setMonthlyForm((p) => ({ ...p, loai_thanh_toan: 'TOAN_BO' }))}
                                    className={`w-full sm:w-auto px-3 py-2 sm:py-1 rounded-lg border font-bold text-center cursor-pointer transition-colors ${monthlyForm.loai_thanh_toan === 'TOAN_BO' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500' : 'border-slate-600 text-slate-400'}`}
                                  >
                                    Trả 100% ({totalEst.toLocaleString('vi-VN')} đ)
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="text-slate-400">Nhấn "Kiểm tra lịch trống" hoặc chọn thứ/giờ để xem số buổi hợp lệ và tổng tiền.</p>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={monthlyQrModal.isCreating}
                          className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                        >
                          <QrCode className="w-4 h-4" />
                          <span>
                            {monthlyQrModal.isCreating
                              ? 'Đang tạo mã PayOS...'
                              : `Thanh toán ${tq ? `(${payNow.toLocaleString('vi-VN')} đ) ` : ''}& Tạo hợp đồng tháng`}
                          </span>
                        </button>
                      </form>
                    );
                  })()}
                </div>
                );
              })() : (
                <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="text-xs sm:text-sm text-slate-400 max-w-xl">
                    Cơ sở này chưa kích hoạt lịch đặt sân trực tuyến tự động. Bạn có thể gửi yêu cầu để đội ngũ Sport247 đặt hộ miễn phí, hoặc xác nhận quyền sở hữu nếu bạn là chủ sân.
                  </div>
                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <Link
                      href={`/lien-he?co_so_id=${selectedCoSo.id}&ten_co_so=${encodeURIComponent(selectedCoSo.ten_co_so)}&tinh=${encodeURIComponent(selectedCoSo.tinh_thanh || '')}&dia_chi=${encodeURIComponent(selectedCoSo.dia_chi || '')}`}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center gap-2"
                    >
                      <Mail className="w-4 h-4" /> Liên Hệ Đặt Hộ
                    </Link>
                    <Link
                      href={`/phan-mem?co_so_id=${selectedCoSo.id}&ten_co_so=${encodeURIComponent(selectedCoSo.ten_co_so)}&dia_chi=${encodeURIComponent(selectedCoSo.dia_chi || '')}#dang-ky-dung-thu`}
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black flex items-center gap-2"
                    >
                      <Building2 className="w-4 h-4" /> Bạn Là Chủ Sân
                    </Link>
                  </div>
                </div>
              )}
            </section>
          ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
