"use client";

import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import {
  Search,
  MapPin,
  LocateFixed,
  PanelLeftClose,
  PanelLeftOpen,
  Calendar,
  Mail,
  Building2,
  X,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import { useAppTheme } from '@/hooks/useAppTheme';
import type { CoSoMapItem, VungMienCluster, TinhThanhCluster } from '@/components/VietnamMap';
import { getSportIcon } from '@/components/VietnamMap';

const VietnamMap = dynamic(() => import('@/components/VietnamMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-950/80 text-emerald-400 text-sm font-bold">
      <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Đang tải bản đồ Việt Nam...
    </div>
  )
});

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const SPORT_CHIPS = [
  { key: 'ALL', label: 'Tất cả môn', icon: '🏅' },
  { key: 'Bóng Đá', label: 'Bóng đá', icon: '⚽' },
  { key: 'Cầu Lông', label: 'Cầu lông', icon: '🏸' },
  { key: 'Pickleball', label: 'Pickleball', icon: '🏓' },
  { key: 'Tennis', label: 'Tennis', icon: '🎾' },
  { key: 'Bóng Rổ', label: 'Bóng rổ', icon: '🏀' },
  { key: 'Bóng Chuyền', label: 'Bóng chuyền', icon: '🏐' }
];

export default function BanDoSanPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);

  const [coSoList, setCoSoList] = useState<CoSoMapItem[]>([]);
  const [vungMienList, setVungMienList] = useState<VungMienCluster[]>([]);
  const [tinhList, setTinhList] = useState<TinhThanhCluster[]>([]);
  const [sportCounts, setSportCounts] = useState<{ loai_san_chinh: string; so_co_so: number }[]>([]);
  const [loaiSanList, setLoaiSanList] = useState<{ id: number; ten_loai: string; icon?: string }[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Bộ lọc bản đồ tinh giản
  const [selectedVung, setSelectedVung] = useState<string>('ALL');
  const [selectedTinh, setSelectedTinh] = useState<string>('ALL');
  const [selectedSport, setSelectedSport] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<'ALL' | 'ONLINE'>('ALL');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [showSidebar, setShowSidebar] = useState<boolean>(true);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Tọa độ & Zoom điều khiển bản đồ (mặc định zoom nhỏ 5.5 thấy trọn 3 miền Bắc - Trung - Nam)
  const [focusCenter, setFocusCenter] = useState<[number, number]>([16.05, 106.1]);
  const [focusZoom, setFocusZoom] = useState<number>(5.5);
  const [focusTrigger, setFocusTrigger] = useState<number>(0);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  // Modal nhỏ khi nhấn vào địa điểm trên bản đồ / danh sách
  const [modalCoSo, setModalCoSo] = useState<CoSoMapItem | null>(null);

  // Dropdown gọn cho Toàn quốc (3 miền) & Thể thao + trạng thái mở ô tìm kiếm
  const [openDropdown, setOpenDropdown] = useState<'REGION' | 'SPORT' | null>(null);
  const [isSearchExpanded, setIsSearchExpanded] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
        setIsSearchExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Tải thống kê 3 miền + 34 tỉnh/thành + môn thể thao
  const fetchMapSummary = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedSport !== 'ALL') params.set('loai_san_chinh', selectedSport);
      if (filterMode === 'ONLINE') params.set('da_lien_ket', '1');
      const res = await fetch(`${API_BASE_URL}/co-so/ban-do/thong-ke?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setVungMienList(json.data.vungMien || []);
        setTinhList(json.data.tinhThanh || []);
        setSportCounts(json.data.monTheThao || []);
      }
    } catch (e) {
      console.error('Lỗi tải thống kê bản đồ:', e);
    }
  }, [selectedSport, filterMode]);

  useEffect(() => {
    fetchMapSummary();
  }, [fetchMapSummary]);

  // Nạp danh sách Loại sân (do Admin quản lý)
  useEffect(() => {
    fetch(`${API_BASE_URL}/dat-san/loai-san`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setLoaiSanList(res.data.filter((l: any) => !String(l.ten_loai || '').toLowerCase().includes('dự bị')));
        }
      })
      .catch(() => {});
  }, []);

  // Áp dụng tham số URL (?tinh=..., ?sport=..., ?gps=1) nếu có
  useEffect(() => {
    if (!router.isReady) return;
    const qTinh = router.query.tinh as string | undefined;
    const qSport = router.query.sport as string | undefined;
    const qGps = router.query.gps as string | undefined;

    if (qTinh) {
      setSelectedTinh(qTinh);
      setFocusZoom(11);
      setFocusTrigger((n) => n + 1);
    }
    if (qSport) setSelectedSport(qSport);
    if (qGps === '1') handleLocateUser();
  }, [router.isReady, router.query.tinh, router.query.sport, router.query.gps]);

  // Tải danh sách cơ sở sân từ SQL Server (sp_LayDanhSachCoSo)
  const fetchCoSo = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedTinh !== 'ALL') params.set('tinh_thanh', selectedTinh);
      if (selectedSport !== 'ALL') params.set('loai_san_chinh', selectedSport);
      if (filterMode === 'ONLINE') params.set('da_lien_ket', '1');
      if (searchKeyword.trim()) params.set('tu_khoa', searchKeyword.trim());
      if (userLocation) {
        params.set('vi_do_khach', String(userLocation[0]));
        params.set('kinh_do_khach', String(userLocation[1]));
      }

      const res = await fetch(`${API_BASE_URL}/co-so?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCoSoList(json.data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách sân bản đồ:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedTinh, selectedSport, filterMode, searchKeyword, userLocation]);

  useEffect(() => {
    fetchCoSo();
  }, [fetchCoSo]);

  // Nếu có tìm từ khóa hoặc chọn tỉnh từ dropdown -> tự điều chỉnh tâm bản đồ
  const handleSelectTinhDropdown = (tinhVal: string) => {
    setSelectedTinh(tinhVal);
    if (tinhVal === 'ALL') {
      setSelectedVung('ALL');
      setFocusCenter([16.05, 106.1]);
      setFocusZoom(5.5);
      setFocusTrigger((n) => n + 1);
      return;
    }
    const found = tinhList.find((t) => t.ten_ngan === tinhVal || t.ten_tinh === tinhVal);
    if (found?.vi_do && found?.kinh_do) {
      setSelectedVung(found.vung_mien || 'ALL');
      setFocusCenter([Number(found.vi_do), Number(found.kinh_do)]);
      setFocusZoom(11);
      setFocusTrigger((n) => n + 1);
    }
  };

  // Chọn Miền (từ chip hoặc khi bấm cụm Bắc / Trung / Nam trên bản đồ)
  const handleSelectRegion = (vungMien: string) => {
    setSelectedVung(vungMien);
    setSelectedTinh('ALL');
    if (vungMien === 'ALL') {
      setFocusCenter([16.05, 106.1]);
      setFocusZoom(5.5);
      setFocusTrigger((n) => n + 1);
      return;
    }
    const found = vungMienList.find((v) => v.vung_mien === vungMien);
    if (found) {
      setFocusCenter([Number(found.vi_do), Number(found.kinh_do)]);
      setFocusZoom(8);
      setFocusTrigger((n) => n + 1);
    }
  };

  // Chọn Tỉnh trực tiếp khi bấm cụm Tỉnh trên bản đồ
  const handleSelectProvinceFromMap = (tinh: TinhThanhCluster) => {
    setSelectedVung(tinh.vung_mien || 'ALL');
    setSelectedTinh(tinh.ten_ngan);
    setFocusCenter([Number(tinh.vi_do), Number(tinh.kinh_do)]);
    setFocusZoom(11);
    setFocusTrigger((n) => n + 1);
  };

  // Chọn 1 sân cụ thể -> Zoom vào sân & mở Modal nhỏ
  const handleSelectCoSo = useCallback((cs: CoSoMapItem) => {
    setModalCoSo(cs);
    if (cs.vi_do && cs.kinh_do) {
      setFocusCenter([Number(cs.vi_do), Number(cs.kinh_do)]);
      setFocusZoom(14);
      setFocusTrigger((n) => n + 1);
    }
  }, []);

  // GPS Tìm gần tôi
  const handleLocateUser = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const clampedLat = Math.max(8.5, Math.min(23.3, lat));
        const clampedLng = Math.max(102.2, Math.min(109.45, lng));
        setUserLocation([clampedLat, clampedLng]);
        setSelectedTinh('ALL');
        setSelectedVung('ALL');
        setFocusCenter([clampedLat, clampedLng]);
        setFocusZoom(13);
        setFocusTrigger((n) => n + 1);
        setIsLocating(false);
      },
      () => setIsLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const totalCount = useMemo(
    () => vungMienList.reduce((acc, v) => acc + Number(v.so_co_so || 0), 0) || coSoList.length,
    [vungMienList, coSoList.length]
  );

  // Lọc danh sách hiển thị theo miền nếu người dùng đang xem theo miền
  const displayedCoSoList = useMemo(() => {
    if (selectedTinh !== 'ALL' || selectedVung === 'ALL') return coSoList;
    const tinhsInRegion = new Set(
      tinhList
        .filter((t) => t.vung_mien === selectedVung)
        .map((t) => t.ten_ngan.toLowerCase())
    );
    return coSoList.filter((cs) => {
      const t = (cs.tinh_thanh || '').toLowerCase();
      for (const name of tinhsInRegion) {
        if (t.includes(name)) return true;
      }
      return false;
    });
  }, [coSoList, selectedTinh, selectedVung, tinhList]);

  // Các tỉnh hiển thị khi đang ở cấp Miền
  const filteredTinhClusters = useMemo(() => {
    if (selectedVung === 'ALL') return tinhList;
    return tinhList.filter((t) => t.vung_mien === selectedVung);
  }, [tinhList, selectedVung]);

  return (
    <div className={`h-screen flex flex-col overflow-hidden pt-16 lg:pt-[110px] transition-colors duration-300 ${
      isDarkMode ? 'bg-[#091526] text-slate-100' : 'bg-[#dce8f0] text-slate-900'
    }`}>
      <Head>
        <title>Bản Đồ Sân Thể Thao Việt Nam - Sport247</title>
        <meta name="description" content="Tìm kiếm sân thể thao theo 3 miền Bắc - Trung - Nam và 34 tỉnh, thành phố Việt Nam trên bản đồ Sport247." />
      </Head>

      <HeaderNav activeTab="map" />

      {/* KHUNG BẢN ĐỒ TOÀN MÀN HÌNH TINH GIẢN */}
      <main className="relative flex-1 w-full overflow-hidden">
        {/* Bản đồ Leaflet làm nền toàn khung */}
        <VietnamMap
          coSoList={displayedCoSoList}
          vungMienList={vungMienList}
          tinhThanhList={filteredTinhClusters}
          selectedCoSo={modalCoSo}
          onSelectCoSo={handleSelectCoSo}
          onSelectRegion={handleSelectRegion}
          onSelectProvince={handleSelectProvinceFromMap}
          onResetOverview={() => {
            setSelectedVung('ALL');
            setSelectedTinh('ALL');
          }}
          focusCenter={focusCenter}
          focusZoom={focusZoom}
          focusTrigger={focusTrigger}
          userLocation={userLocation}
          onLocateUser={handleLocateUser}
          isLocating={isLocating}
          isDarkMode={isDarkMode}
        />

        {/* THANH CÔNG CỤ NỔI HIỆN ĐẠI: ICON TÌM KIẾM + THỂ THAO + TOÀN QUỐC TRÊN 1 HÀNG */}
        <div
          ref={toolbarRef}
          className={`pointer-events-none absolute top-3 left-3 right-3 z-30 flex items-center gap-1.5 sm:gap-2 ${
            isSearchExpanded || searchKeyword ? 'flex-wrap sm:flex-nowrap' : 'flex-nowrap'
          }`}
        >
          {/* Nút tìm kiếm chỉ hiện icon, nhấn vào mới mở rộng ô nhập */}
          {isSearchExpanded || searchKeyword ? (
            <div className={`pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-full border shadow-lg backdrop-blur-xl w-full sm:w-64 transition-all ${
              isDarkMode
                ? 'bg-slate-900/95 border-slate-700/80 text-white'
                : 'bg-white/95 border-slate-200 text-slate-900'
            }`}>
              <Search className="w-4 h-4 text-emerald-500 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && displayedCoSoList.length > 0 && displayedCoSoList[0].vi_do) {
                    setFocusCenter([Number(displayedCoSoList[0].vi_do), Number(displayedCoSoList[0].kinh_do)]);
                    setFocusZoom(12);
                    setFocusTrigger((n) => n + 1);
                  } else if (e.key === 'Escape') {
                    setSearchKeyword('');
                    setIsSearchExpanded(false);
                  }
                }}
                placeholder="Tìm kiếm sân..."
                className="w-full bg-transparent text-xs font-semibold outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => {
                  if (displayedCoSoList.length > 0 && displayedCoSoList[0].vi_do) {
                    setFocusCenter([Number(displayedCoSoList[0].vi_do), Number(displayedCoSoList[0].kinh_do)]);
                    setFocusZoom(12);
                    setFocusTrigger((n) => n + 1);
                  }
                }}
                className="text-[11px] font-black text-emerald-500 hover:text-emerald-400 shrink-0 cursor-pointer"
              >
                Tìm
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchKeyword('');
                  setIsSearchExpanded(false);
                }}
                className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                title="Đóng tìm kiếm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsSearchExpanded(true);
                setTimeout(() => searchInputRef.current?.focus(), 40);
              }}
              title="Tìm kiếm sân"
              aria-label="Mở tìm kiếm sân"
              className={`pointer-events-auto w-9 h-9 rounded-full border shadow-lg backdrop-blur-xl flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                isDarkMode
                  ? 'bg-slate-900/95 border-slate-700/80 text-emerald-400 hover:border-emerald-500'
                  : 'bg-white/95 border-slate-200 text-emerald-600 hover:border-emerald-500'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {/* Nút lọc Thể thao dạng dropdown đổ xuống */}
          <div className="pointer-events-auto relative">
            <button
              type="button"
              onClick={() => setOpenDropdown((d) => (d === 'SPORT' ? null : 'SPORT'))}
              className={`px-3 py-2 rounded-full border text-[11px] font-black flex items-center gap-1.5 shadow-md backdrop-blur-xl cursor-pointer transition-all whitespace-nowrap ${
                selectedSport !== 'ALL'
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : isDarkMode
                    ? 'bg-slate-900/95 border-slate-700/80 hover:border-emerald-500 text-slate-100'
                    : 'bg-white/95 border-slate-200 hover:border-emerald-500 text-slate-800'
              }`}
            >
              <span>
                {selectedSport === 'ALL'
                  ? '🏅 Thể thao'
                  : `${getSportIcon(selectedSport)} ${selectedSport}`}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDropdown === 'SPORT' ? 'rotate-180' : ''}`} />
            </button>

            {openDropdown === 'SPORT' && (
              <div className={`absolute left-0 mt-1.5 w-52 rounded-2xl border shadow-2xl p-1.5 z-40 max-h-80 overflow-y-auto ${
                isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
              }`}>
                {(() => {
                  const dynamicList = loaiSanList.length > 0
                    ? [
                        { key: 'ALL', label: 'Tất cả môn', icon: '🏅' },
                        ...loaiSanList.map((ls) => ({
                          key: ls.ten_loai,
                          label: ls.ten_loai,
                          icon: ls.icon && !String(ls.icon).includes('-') && !String(ls.icon).startsWith('http')
                            ? ls.icon
                            : getSportIcon(ls.ten_loai)
                        }))
                      ]
                    : SPORT_CHIPS;
                  return dynamicList.map((sp) => {
                    const matchedCount =
                      sp.key === 'ALL'
                        ? totalCount
                        : sportCounts.find((s) =>
                            s.loai_san_chinh.toLowerCase() === sp.key.toLowerCase() ||
                            (sp.key.toLowerCase() === 'quần vợt' && s.loai_san_chinh.toLowerCase() === 'tennis') ||
                            (sp.key.toLowerCase() === 'tennis' && s.loai_san_chinh.toLowerCase() === 'quần vợt')
                          )?.so_co_so || 0;
                    const active = selectedSport === sp.key;
                    return (
                      <button
                        key={sp.key}
                        type="button"
                        onClick={() => {
                          setSelectedSport(sp.key);
                          setOpenDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between cursor-pointer mt-0.5 first:mt-0 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                        }`}
                      >
                        <span>{sp.icon} {sp.key === 'ALL' ? 'Tất cả môn' : sp.label}</span>
                        <span className="opacity-80">{matchedCount}</span>
                      </button>
                    );
                  });
                })()}
              </div>
            )}
          </div>

          {/* Nhóm lọc Vùng / Tỉnh + Ẩn/Hiện danh sách */}
          <div className="pointer-events-auto flex items-center gap-1.5 ml-auto">
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((d) => (d === 'REGION' ? null : 'REGION'))}
                className={`px-3 py-2 rounded-full border text-[11px] font-black flex items-center gap-1 shadow-md backdrop-blur-xl cursor-pointer transition-all whitespace-nowrap ${
                  selectedVung !== 'ALL' && selectedTinh === 'ALL'
                    ? 'bg-emerald-600 text-white border-emerald-500'
                    : isDarkMode
                      ? 'bg-slate-900/95 border-slate-700/80 hover:border-emerald-500 text-slate-100'
                      : 'bg-white/95 border-slate-200 hover:border-emerald-500 text-slate-800'
                }`}
              >
                <span>
                  {selectedVung === 'ALL'
                    ? `🇻🇳 Toàn quốc (${totalCount})`
                    : `${selectedVung} (${vungMienList.find((v) => v.vung_mien === selectedVung)?.so_co_so ?? 0})`}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${openDropdown === 'REGION' ? 'rotate-180' : ''}`} />
              </button>

              {openDropdown === 'REGION' && (
                <div className={`absolute right-0 mt-1.5 w-48 rounded-2xl border shadow-2xl p-1.5 z-40 ${
                  isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                }`}>
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectRegion('ALL');
                      setOpenDropdown(null);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-black flex items-center justify-between cursor-pointer ${
                      selectedVung === 'ALL' && selectedTinh === 'ALL'
                        ? 'bg-emerald-600 text-white'
                        : isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                    }`}
                  >
                    <span>🇻🇳 Toàn quốc</span>
                    <span className="opacity-80">{totalCount}</span>
                  </button>
                  {[
                    { name: 'Miền Bắc', icon: '🏔️' },
                    { name: 'Miền Trung', icon: '🏖️' },
                    { name: 'Miền Nam', icon: '🌴' }
                  ].map((r) => {
                    const count = vungMienList.find((v) => v.vung_mien === r.name)?.so_co_so ?? 0;
                    const active = selectedVung === r.name && selectedTinh === 'ALL';
                    return (
                      <button
                        key={r.name}
                        type="button"
                        onClick={() => {
                          handleSelectRegion(r.name);
                          setOpenDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-bold flex items-center justify-between cursor-pointer mt-0.5 ${
                          active
                            ? 'bg-emerald-600 text-white'
                            : isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                        }`}
                      >
                        <span>{r.icon} {r.name}</span>
                        <span className="opacity-80">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <select
              value={selectedTinh}
              onChange={(e) => handleSelectTinhDropdown(e.target.value)}
              className={`hidden lg:block px-3 py-2 rounded-full border text-[11px] font-bold outline-none shadow-md backdrop-blur-xl cursor-pointer max-w-[145px] ${
                isDarkMode
                  ? 'bg-slate-900/95 border-slate-700/80 text-white'
                  : 'bg-white/95 border-slate-200 text-slate-900'
              }`}
            >
              <option value="ALL">📍 34 tỉnh, thành ({totalCount})</option>
              {tinhList.map((t) => (
                <option key={t.id} value={t.ten_ngan}>
                  {t.ten_ngan} ({t.so_co_so_trong_tinh})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* DANH SÁCH CỤM SÂN: NGANG Ở DƯỚI TRÊN ĐIỆN THOẠI, DỌC BÊN TRÁI TRÊN DESKTOP */}
        {showSidebar && (
          <aside className={`absolute bottom-3 left-3 z-20 flex flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-xl md:left-3 md:right-auto ${
            isSidebarCollapsed
              ? 'right-auto w-auto md:top-auto md:bottom-12 md:w-auto'
              : 'right-14 max-h-[38vh] md:max-h-none md:top-16 md:bottom-12 md:w-[300px]'
          } ${
            isDarkMode
              ? 'bg-slate-900/92 border-slate-700/80 text-white'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}>
            <div className={`flex items-center justify-between gap-2 ${
              isSidebarCollapsed
                ? 'px-3 py-2'
                : `border-b px-2.5 py-2 md:px-4 md:py-3 ${isDarkMode ? 'border-slate-800' : 'border-slate-200'}`
            }`}>
              <div>
                <div className="text-xs font-black md:text-sm whitespace-nowrap">
                  {isLoading ? 'Đang tải...' : `${displayedCoSoList.length} cụm sân`}
                </div>
                {!isSidebarCollapsed && (
                  <div className="hidden text-[11px] text-slate-400 md:block">
                    {selectedTinh !== 'ALL'
                      ? `Khu vực: ${selectedTinh}`
                      : selectedVung !== 'ALL'
                        ? `Vùng: ${selectedVung}`
                        : 'Nhấn vào cụm trên bản đồ hoặc chọn sân'}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {!isSidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => setFilterMode((m) => (m === 'ALL' ? 'ONLINE' : 'ALL'))}
                    aria-pressed={filterMode === 'ONLINE'}
                    className={`cursor-pointer whitespace-nowrap rounded-lg border px-2 py-1 text-[9px] font-black md:px-2.5 md:text-[10px] ${
                      filterMode === 'ONLINE'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                        : isDarkMode
                          ? 'border-slate-700 text-slate-300 hover:border-emerald-500'
                          : 'border-slate-300 text-slate-700 hover:border-emerald-500'
                    }`}
                  >
                    {filterMode === 'ONLINE' ? '★ Đặt Online' : 'Đặt Online'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
                  aria-label={isSidebarCollapsed ? 'Mở rộng danh sách cơ sở' : 'Thu gọn danh sách cơ sở'}
                  aria-expanded={!isSidebarCollapsed}
                  title={isSidebarCollapsed ? 'Mở rộng danh sách' : 'Thu gọn danh sách'}
                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border ${
                    isDarkMode
                      ? 'border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400'
                      : 'border-slate-300 text-slate-600 hover:border-emerald-500 hover:text-emerald-600'
                  }`}
                >
                  {isSidebarCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {!isSidebarCollapsed && (
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2 md:space-y-2 md:p-2.5">
                {!isLoading && displayedCoSoList.length === 0 ? (
                  <div className="w-full p-4 text-center text-xs text-slate-400">
                    Không có cụm sân phù hợp bộ lọc.
                  </div>
                ) : (
                  displayedCoSoList.slice(0, 60).map((cs) => {
                    const isPartner = Boolean(cs.da_lien_ket || cs.ma_chu_san);
                    const isSelected = modalCoSo?.id === cs.id;
                    return (
                      <button
                        key={cs.id}
                        type="button"
                        onClick={() => handleSelectCoSo(cs)}
                        className={`flex w-full cursor-pointer items-start gap-2 rounded-xl border p-2 text-left transition-all md:gap-2.5 md:p-3 ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500/10'
                            : isDarkMode
                              ? 'bg-slate-950/60 border-slate-800 hover:border-slate-600'
                              : 'bg-slate-50 border-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm md:h-9 md:w-9 md:rounded-xl md:text-lg ${
                          isPartner ? 'bg-emerald-500/20' : 'bg-blue-500/15'
                        }`}>
                          {getSportIcon(cs.loai_san_chinh)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-[10px] font-black md:text-xs">{cs.ten_co_so}</span>
                            {isPartner && (
                              <span className="shrink-0 rounded bg-emerald-500/20 px-1 text-[8px] font-black text-emerald-400 md:px-1.5 md:text-[9px]">
                                Online
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-[9px] text-slate-400 md:text-[11px]">
                            <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
                            <span>{cs.dia_chi}</span>
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </aside>
        )}

        {/* MODAL NHỎ KHI NHẤN VÀO ĐỊA ĐIỂM SÂN THỂ THAO (MỌI HÀNH ĐỘNG CHUYỂN SANG TRANG KHÁC) */}
        {modalCoSo && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={() => setModalCoSo(null)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl border p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
                isDarkMode
                  ? 'bg-slate-900 border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                    (modalCoSo.da_lien_ket || modalCoSo.ma_chu_san)
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-blue-500/15 text-blue-400'
                  }`}>
                    {getSportIcon(modalCoSo.loai_san_chinh)}
                  </div>
                  <div className="min-w-0">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                      (modalCoSo.da_lien_ket || modalCoSo.ma_chu_san)
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-slate-500/15 text-slate-400'
                    }`}>
                      {(modalCoSo.da_lien_ket || modalCoSo.ma_chu_san) ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Có Đặt Online
                        </>
                      ) : (
                        'Sân Tham Khảo'
                      )}
                    </span>
                    <h3 className="text-base font-black leading-snug mt-1">{modalCoSo.ten_co_so}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalCoSo(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-800/60 cursor-pointer shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-400 mt-2.5 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                <span>{modalCoSo.dia_chi}</span>
              </p>

              {/* CÁC NÚT THAO TÁC CHUYỂN SANG TRANG KHÁC */}
              <div className="mt-4 pt-3 border-t border-slate-800/30 flex flex-col gap-2">
                {(modalCoSo.da_lien_ket || modalCoSo.ma_chu_san) ? (
                  <Link
                    href={`/dat-san?co_so_id=${modalCoSo.id}`}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg transition-all"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Đặt Sân</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href={`/lien-he?co_so_id=${modalCoSo.id}&ten_co_so=${encodeURIComponent(modalCoSo.ten_co_so)}&tinh=${encodeURIComponent(modalCoSo.tinh_thanh || '')}&dia_chi=${encodeURIComponent(modalCoSo.dia_chi || '')}`}
                      className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-lg transition-all"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Liên Hệ</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </Link>
                    <Link
                      href={`/phan-mem?co_so_id=${modalCoSo.id}&ten_co_so=${encodeURIComponent(modalCoSo.ten_co_so)}&dia_chi=${encodeURIComponent(modalCoSo.dia_chi || '')}#dang-ky-dung-thu`}
                      className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        isDarkMode
                          ? 'border-purple-500/40 bg-purple-950/30 hover:bg-purple-900/40 text-purple-300'
                          : 'border-purple-300 bg-purple-50 hover:bg-purple-100 text-purple-800'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>Bạn là chủ sân</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
