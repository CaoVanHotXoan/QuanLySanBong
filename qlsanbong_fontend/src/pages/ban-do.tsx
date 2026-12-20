"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
import {
  Search,
  MapPin,
  LocateFixed,
  Calendar,
  Mail,
  Building2,
  X,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  ChevronDown,
  ShieldCheck,
  Navigation,
  Clock,
  SlidersHorizontal
} from 'lucide-react';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import { useRealtimeCms } from '@/hooks/useRealtimeAndLazy';
import type { CoSoMapItem, TinhThanhCluster } from '@/components/VietnamMap';
import { getSportIcon } from '@/components/VietnamMap';

const NearbyRadiusMap = dynamic(() => import('@/components/NearbyRadiusMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900 text-emerald-600 text-sm font-bold">
      <RefreshCw className="w-5 h-5 animate-spin mr-2" /> Đang tải bản đồ khu vực...
    </div>
  ),
});

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const RADIUS_OPTIONS = [1, 2, 3, 5, 7, 10, 15, 20, 0];

const SPORT_CHIPS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'Bóng Đá', label: 'Bóng đá' },
  { key: 'Cầu Lông', label: 'Cầu lông' },
  { key: 'Pickleball', label: 'Pickleball' },
  { key: 'Tennis', label: 'Tennis' },
  { key: 'Bóng Rổ', label: 'Bóng rổ' },
  { key: 'Bóng Chuyền', label: 'Bóng chuyền' },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistanceText(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  return `${km.toFixed(1)} km`;
}

export default function SanGanBanPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);

  const [coSoList, setCoSoList] = useState<CoSoMapItem[]>([]);
  const [tinhList, setTinhList] = useState<TinhThanhCluster[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  // Luồng 4 bước: chưa xác nhận vị trí -> hiện màn hình chào; đã xác nhận -> hiện danh sách + bản đồ bán kính
  const [hasConfirmedLocation, setHasConfirmedLocation] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationLabel, setLocationLabel] = useState<string>('');
  const [locationAccuracyM, setLocationAccuracyM] = useState<number | null>(null);
  const [saveLocationToProfile, setSaveLocationToProfile] = useState<boolean>(false);

  // Modal lấy vị trí GPS (Bước 2 & 3)
  const [gpsModalOpen, setGpsModalOpen] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<'LOADING' | 'SUCCESS' | 'ERROR'>('LOADING');
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string>('');
  const [pendingCoords, setPendingCoords] = useState<[number, number] | null>(null);
  const [pendingAddress, setPendingAddress] = useState<string>('');
  const [pendingAccuracy, setPendingAccuracy] = useState<number | null>(null);

  // Modal nhập địa chỉ / chọn khu vực khác ("Bạn muốn tìm sân quanh đâu?")
  const [manualModalOpen, setManualModalOpen] = useState<boolean>(false);
  const [locationModalTab, setLocationModalTab] = useState<'SEARCH' | 'PROVINCE'>('SEARCH');
  const [addressQuery, setAddressQuery] = useState<string>('');
  const [addressResults, setAddressResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [isSearchingAddress, setIsSearchingAddress] = useState<boolean>(false);
  const [selectedProvinceForModal, setSelectedProvinceForModal] = useState<string>('');
  const [isProvinceDropdownOpen, setIsProvinceDropdownOpen] = useState<boolean>(false);
  const [wardSearchQuery, setWardSearchQuery] = useState<string>('');
  const [wardListForProvince, setWardListForProvince] = useState<Array<{ phuong_xa: string; so_co_so: number; vi_do: number; kinh_do: number }>>([]);
  const [isLoadingWards, setIsLoadingWards] = useState<boolean>(false);

  // Bộ lọc kết quả (Bước 4)
  const [activeSubTab, setActiveSubTab] = useState<'ALL' | 'ONLINE'>('ALL');
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [selectedSport, setSelectedSport] = useState<string>('ALL');
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [sortBy, setSortBy] = useState<'NEAREST' | 'NAME_ASC'>('NEAREST');
  const [selectedFacility, setSelectedFacility] = useState<CoSoMapItem | null>(null);
  const [modalCoSo, setModalCoSo] = useState<(CoSoMapItem & { distanceKm?: number }) | null>(null);
  const [mobileViewMode, setMobileViewMode] = useState<'LIST' | 'MAP'>('LIST');

  // Tải danh sách toàn bộ cơ sở & danh sách 34 tỉnh/thành
  const loadFacilitiesAndProvinces = useCallback(() => {
    setIsLoading(true);
    setLoadError('');
    Promise.all([
      fetch(`${API_BASE_URL}/co-so`).then((r) => r.json()).catch(() => null),
      fetch(`${API_BASE_URL}/co-so/ban-do/thong-ke`).then((r) => r.json()).catch(() => null),
    ])
      .then(([coSoRes, statsRes]) => {
        if (coSoRes?.success && Array.isArray(coSoRes.data)) {
          setCoSoList(coSoRes.data);
        } else {
          setLoadError('Không tải được dữ liệu sân từ máy chủ. Vui lòng kiểm tra Backend và thử lại.');
        }
        if (statsRes?.success && statsRes.data?.tinhThanh) {
          setTinhList(statsRes.data.tinhThanh);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    loadFacilitiesAndProvinces();
  }, [loadFacilitiesAndProvinces]);

  useRealtimeCms(['facility', 'court'], loadFacilitiesAndProvinces, true);

  // Nạp danh sách Phường/Xã khi chọn Tỉnh/Thành phố trong modal
  useEffect(() => {
    if (!selectedProvinceForModal) {
      setWardListForProvince([]);
      return;
    }
    setIsLoadingWards(true);
    setWardSearchQuery('');
    fetch(`${API_BASE_URL}/co-so/ban-do/phuong-xa?tinh_thanh=${encodeURIComponent(selectedProvinceForModal)}`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data)) {
          setWardListForProvince(res.data);
        } else {
          setWardListForProvince([]);
        }
      })
      .catch(() => setWardListForProvince([]))
      .finally(() => setIsLoadingWards(false));
  }, [selectedProvinceForModal]);

  // Đọc tham số URL (?sport=..., ?tinh=..., ?gps=1) nếu đi từ trang khác sang
  useEffect(() => {
    if (!router.isReady) return;
    const qSport = router.query.sport as string | undefined;
    const qGps = router.query.gps as string | undefined;
    if (qSport) setSelectedSport(qSport);
    if (qGps === '1') {
      handleStartGpsLocate();
    }
  }, [router.isReady, router.query.sport, router.query.gps]);

  // Bước 2 & 3: Yêu cầu quyền GPS và dịch ngược địa chỉ
  const handleStartGpsLocate = useCallback(() => {
    setGpsModalOpen(true);
    setGpsStatus('LOADING');
    setGpsErrorMsg('');
    setPendingAddress('');
    setPendingCoords(null);
    setPendingAccuracy(null);

    if (!navigator.geolocation) {
      setGpsStatus('ERROR');
      setGpsErrorMsg('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Math.round(pos.coords.accuracy || 0);
        setPendingCoords([lat, lng]);
        setPendingAccuracy(acc);

        let resolved = `Tọa độ ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        try {
          const resp = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=vi`
          );
          const geo = await resp.json();
          if (geo?.display_name) {
            const parts = String(geo.display_name)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);
            resolved = parts.slice(0, 4).join(', ');
          }
        } catch (_) {
          // Giữ tọa độ fallback nếu reverse geocode bị giới hạn mạng
        }

        setPendingAddress(resolved);
        setGpsStatus('SUCCESS');
      },
      (err) => {
        setGpsStatus('ERROR');
        if (err.code === err.PERMISSION_DENIED) {
          setGpsErrorMsg('Bạn đã từ chối quyền truy cập vị trí. Hãy cấp quyền hoặc nhập khu vực thủ công.');
        } else {
          setGpsErrorMsg('Không thể lấy được vị trí GPS hiện tại. Vui lòng thử lại hoặc chọn khu vực khác.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  // Xác nhận "Đúng, tìm sân quanh đây" -> Chuyển sang Bước 4 (và cập nhật địa chỉ vào Hồ sơ cá nhân nếu đã tích)
  const handleConfirmGpsLocation = async () => {
    if (!pendingCoords) return;
    const resolvedAddress = (pendingAddress || 'Vị trí hiện tại của bạn').trim();
    setUserLocation(pendingCoords);
    setLocationLabel(resolvedAddress);
    setLocationAccuracyM(pendingAccuracy);
    setGpsModalOpen(false);
    setHasConfirmedLocation(true);

    if (saveLocationToProfile) {
      try {
        localStorage.setItem(
          'sport247_saved_location',
          JSON.stringify({ coords: pendingCoords, label: resolvedAddress })
        );

        const savedAuth = localStorage.getItem('auth_user');
        const savedProfile = localStorage.getItem('soccer_current_user');
        const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
        const parsed = savedAuth ? JSON.parse(savedAuth) : savedProfile ? JSON.parse(savedProfile) : null;

        if (parsed) {
          const updatedUser = {
            ...parsed,
            dia_chi: resolvedAddress,
            diaChi: resolvedAddress,
          };

          if (parsed.id && token) {
            const resp = await fetch(`${API_BASE_URL}/auth/users/${parsed.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                ho_ten: parsed.ho_ten || parsed.hoTen || '',
                email: parsed.email || '',
                so_dien_thoai: parsed.so_dien_thoai || parsed.soDienThoai || '',
                dia_chi: resolvedAddress,
                diaChi: resolvedAddress,
                anh_dai_dien: parsed.anh_dai_dien || parsed.avatarUrl || '',
                vai_tro: parsed.vai_tro || undefined,
              }),
            });
            const resJson = await resp.json().catch(() => null);
            if (resp.ok && resJson?.success && resJson?.data) {
              Object.assign(updatedUser, resJson.data, {
                dia_chi: resJson.data.dia_chi || resolvedAddress,
                diaChi: resJson.data.dia_chi || resolvedAddress,
              });
            }
          }

          localStorage.setItem('auth_user', JSON.stringify(updatedUser));
          if (savedProfile) {
            const parsedProfile = JSON.parse(savedProfile);
            localStorage.setItem(
              'soccer_current_user',
              JSON.stringify({ ...parsedProfile, diaChi: resolvedAddress, dia_chi: resolvedAddress })
            );
          }
          window.dispatchEvent(new CustomEvent('app:user-updated', { detail: updatedUser }));
          window.dispatchEvent(new Event('storage'));
        }
      } catch (_) {}
    }
  };

  // Tìm kiếm địa chỉ thủ công qua OpenStreetMap Nominatim
  const handleSearchManualAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = addressQuery.trim();
    if (!q) return;
    setIsSearchingAddress(true);
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=6&accept-language=vi&q=${encodeURIComponent(q)}`
      );
      const data = await resp.json();
      setAddressResults(Array.isArray(data) ? data : []);
    } catch (_) {
      setAddressResults([]);
    } finally {
      setIsSearchingAddress(false);
    }
  };

  const applyManualLocation = (coords: [number, number], label: string) => {
    setUserLocation(coords);
    setLocationLabel(label);
    setLocationAccuracyM(null);
    setManualModalOpen(false);
    setGpsModalOpen(false);
    setHasConfirmedLocation(true);
  };

  // Tính khoảng cách từ vị trí người dùng đến tất cả các cơ sở
  const facilitiesWithDistance = useMemo(() => {
    if (!userLocation) return [];
    const [uLat, uLng] = userLocation;
    return coSoList
      .filter((cs) => Number.isFinite(Number(cs.vi_do)) && Number.isFinite(Number(cs.kinh_do)))
      .map((cs) => ({
        ...cs,
        distanceKm: haversineKm(uLat, uLng, Number(cs.vi_do), Number(cs.kinh_do)),
      }));
  }, [coSoList, userLocation]);

  // Xác định tỉnh/thành phố hiện tại dựa trên locationLabel hoặc tọa độ gần nhất
  const activeProvinceName = useMemo(() => {
    const norm = (s: string) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();

    if (locationLabel) {
      const normLabel = norm(locationLabel);
      const matched = tinhList.find((t) => normLabel.includes(norm(t.ten_ngan)));
      if (matched) return matched.ten_ngan;
    }
    if (userLocation && tinhList.length > 0) {
      let best = tinhList[0];
      let bestDist = Infinity;
      for (const t of tinhList) {
        const d = haversineKm(userLocation[0], userLocation[1], Number(t.vi_do), Number(t.kinh_do));
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      return best?.ten_ngan || '';
    }
    return '';
  }, [locationLabel, userLocation, tinhList]);

  // Chỉ giữ lại các sân thuộc đúng Tỉnh/Thành phố đang chọn (không hiện sân của tỉnh/thành phố khác)
  const provinceFacilities = useMemo(() => {
    if (!activeProvinceName) return facilitiesWithDistance;
    const norm = (s: string) =>
      String(s || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim();
    const target = norm(activeProvinceName);
    return facilitiesWithDistance.filter((cs) => {
      const t = norm(cs.tinh_thanh || '');
      if (t) return t.includes(target) || target.includes(t);
      return norm(cs.dia_chi || '').includes(target);
    });
  }, [facilitiesWithDistance, activeProvinceName]);

  // Danh sách trong bán kính (radiusKm === 0 nghĩa là >20km trong tỉnh/thành phố đang chọn)
  const inRadiusFacilities = useMemo(() => {
    if (radiusKm === 0) return provinceFacilities;
    return provinceFacilities.filter((cs) => cs.distanceKm <= radiusKm);
  }, [provinceFacilities, radiusKm]);

  const onlineInRadiusCount = useMemo(
    () => inRadiusFacilities.filter((cs) => Boolean(cs.da_lien_ket || cs.ma_chu_san)).length,
    [inRadiusFacilities]
  );

  // Danh sách đã lọc + sắp xếp (hiển thị ở cột trái & trên bản đồ)
  const filteredFacilities = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase();
    const list = inRadiusFacilities.filter((cs) => {
      if (activeSubTab === 'ONLINE' && !(cs.da_lien_ket || cs.ma_chu_san)) return false;
      if (selectedSport !== 'ALL') {
        const sportVal = (cs.loai_san_chinh || '').toLowerCase();
        if (!sportVal.includes(selectedSport.toLowerCase())) return false;
      }
      if (kw) {
        const hay = `${cs.ten_co_so || ''} ${cs.dia_chi || ''} ${cs.quan_huyen || ''} ${cs.tinh_thanh || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (sortBy === 'NAME_ASC') {
      return [...list].sort((a, b) => (a.ten_co_so || '').localeCompare(b.ten_co_so || '', 'vi'));
    }
    return [...list].sort((a, b) => a.distanceKm - b.distanceKm);
  }, [inRadiusFacilities, activeSubTab, selectedSport, searchKeyword, sortBy]);

  // Các sân nằm ngoài bán kính (nhưng vẫn thuộc đúng tỉnh/thành phố đang chọn) để hiển thị khi thu nhỏ bản đồ
  const outsideRadiusFacilities = useMemo(() => {
    if (radiusKm === 0) return [];
    const kw = searchKeyword.trim().toLowerCase();
    return provinceFacilities.filter((cs) => {
      if (cs.distanceKm <= radiusKm) return false;
      if (activeSubTab === 'ONLINE' && !(cs.da_lien_ket || cs.ma_chu_san)) return false;
      if (selectedSport !== 'ALL') {
        const sportVal = (cs.loai_san_chinh || '').toLowerCase();
        if (!sportVal.includes(selectedSport.toLowerCase())) return false;
      }
      if (kw) {
        const hay = `${cs.ten_co_so || ''} ${cs.dia_chi || ''} ${cs.quan_huyen || ''} ${cs.tinh_thanh || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [provinceFacilities, radiusKm, activeSubTab, selectedSport, searchKeyword]);

  const handleOpenDetailModal = useCallback((cs: CoSoMapItem & { distanceKm?: number }) => {
    setSelectedFacility(cs);
    setModalCoSo(cs);
  }, []);

  const handleSelectMapPin = useCallback((cs: CoSoMapItem & { distanceKm?: number }) => {
    setSelectedFacility(cs);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      return;
    }
    setModalCoSo(cs);
  }, []);

  return (
    <div
      className={`min-h-screen flex flex-col pt-16 lg:pt-[110px] transition-colors duration-300 ${
        isDarkMode ? 'bg-[#070d1e] text-slate-100' : 'bg-[#f4f7fb] text-slate-900'
      }`}
    >
      <Head>
        <title>Sân gần bạn - Sport247</title>
        <meta
          name="description"
          content="Tìm sân thể thao gần vị trí hiện tại của bạn trong bán kính tùy chọn trên Sport247."
        />
      </Head>

      <HeaderNav activeTab="map" />

      {/* THANH TIÊU ĐỀ XANH DƯƠNG GIỐNG MẪU */}
      <section
        className={`w-full border-b transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-r from-[#0f2557] to-[#173b82] border-blue-900/50 text-white'
            : 'bg-[#2854a8] border-blue-800/20 text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Sân gần bạn</h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5 font-medium">
              {hasConfirmedLocation
                ? (radiusKm === 0
                    ? `${filteredFacilities.length} sân tại ${activeProvinceName || 'khu vực đã chọn'} (>20km)`
                    : `${filteredFacilities.length} sân trong bán kính ${radiusKm} km`)
                : 'Xem sân thể thao trong bán kính quanh bạn'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white backdrop-blur-sm transition-all cursor-pointer self-start sm:self-auto max-w-xs"
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{locationLabel || 'Chọn vị trí'}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
          </button>
        </div>
      </section>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!hasConfirmedLocation ? (
          /* =====================================================================
             BƯỚC 1: GIAO DIỆN CHÀO CHỌN VỊ TRÍ (GIỐNG HÌNH 1)
             ===================================================================== */
          <div
            className={`max-w-4xl mx-auto rounded-3xl border p-6 sm:p-8 shadow-xl transition-colors ${
              isDarkMode
                ? 'bg-[#0b132b] border-slate-800 text-white'
                : 'bg-white border-slate-200/90 text-slate-900'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
              {/* Hình minh họa bản đồ mini bên trái */}
              <div className="md:col-span-5">
                <div
                  className={`relative h-52 sm:h-56 rounded-2xl border overflow-hidden flex items-center justify-center ${
                    isDarkMode
                      ? 'bg-[#101c3d] border-slate-700/70'
                      : 'bg-[#eef2f7] border-slate-200'
                  }`}
                  style={{
                    backgroundImage: isDarkMode
                      ? 'linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)'
                      : 'linear-gradient(to right, rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.22) 1px, transparent 1px)',
                    backgroundSize: '42px 42px',
                  }}
                >
                  {/* Chấm vị trí người dùng ở giữa */}
                  <div className="relative flex items-center justify-center">
                    <span className="w-10 h-10 rounded-full bg-rose-500/20 animate-ping absolute" />
                    <span className="w-7 h-7 rounded-full bg-rose-500/25 flex items-center justify-center">
                      <span className="w-3 h-3 rounded-full bg-rose-500 border-2 border-white shadow" />
                    </span>
                  </div>

                  {/* 3 icon sân xung quanh */}
                  <div className="absolute top-9 left-12 w-8 h-8 rounded-full bg-[#2452a6] text-white flex items-center justify-center shadow-lg border-2 border-white text-sm">
                    ⚽
                  </div>
                  <div className="absolute top-8 right-12 w-8 h-8 rounded-full bg-[#2452a6] text-white flex items-center justify-center shadow-lg border-2 border-white text-sm">
                    🏸
                  </div>
                  <div className="absolute bottom-9 right-16 w-8 h-8 rounded-full bg-[#2452a6] text-white flex items-center justify-center shadow-lg border-2 border-white text-sm">
                    🏓
                  </div>
                </div>
              </div>

              {/* Nội dung & nút hành động bên phải */}
              <div className="md:col-span-7 space-y-4">
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  Tìm sân gần nhà, di chuyển khỏi xa
                </h2>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 font-medium">
                    <MapPin className="w-4 h-4 text-[#2854a8] dark:text-blue-400 shrink-0" />
                    <span>Xem sân xếp từ gần đến xa, có số km tới sân thể thao</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-slate-600 dark:text-slate-300 font-medium">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Vị trí của bạn được bảo mật, chỉ dùng để tìm sân quanh đây</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleStartGpsLocate}
                    className="py-3 px-4 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <LocateFixed className="w-4 h-4" />
                    <span>Dùng vị trí hiện tại</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setManualModalOpen(true)}
                    className={`py-3 px-4 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      isDarkMode
                        ? 'bg-[#070d1e] border-slate-700 text-slate-200 hover:border-blue-500'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-slate-400'
                    }`}
                  >
                    <Search className="w-4 h-4 text-slate-500" />
                    <span>Nhập địa chỉ / khu vực</span>
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 font-medium">
                  Trình duyệt sẽ hỏi quyền. Bạn có thể đổi hoặc xóa vị trí bất cứ lúc nào.
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* =====================================================================
             BƯỚC 4: GIAO DIỆN KẾT QUẢ CHIA 2 CỘT + BẢN ĐỒ BÁN KÍNH (GIỐNG HÌNH 4)
             ===================================================================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* CỘT TRÁI: BỘ LỌC + DANH SÁCH SÂN */}
            <div className="lg:col-span-7 space-y-4">
              {/* Khối Tabs & Bộ lọc */}
              <div
                className={`rounded-2xl border p-4 shadow-sm space-y-3.5 ${
                  isDarkMode
                    ? 'bg-[#0b132b] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* Tabs */}
                <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 -mx-4 px-4">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('ALL')}
                    className={`pb-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                      activeSubTab === 'ALL'
                        ? 'border-[#1d4ed8] text-[#1d4ed8] dark:text-blue-400 dark:border-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <span>Tất cả sân gần</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        activeSubTab === 'ALL'
                          ? 'bg-[#1d4ed8] text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {inRadiusFacilities.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSubTab('ONLINE')}
                    className={`pb-3 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer ${
                      activeSubTab === 'ONLINE'
                        ? 'border-[#1d4ed8] text-[#1d4ed8] dark:text-blue-400 dark:border-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <span>Đặt Online</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                        activeSubTab === 'ONLINE'
                          ? 'bg-[#1d4ed8] text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {onlineInRadiusCount}
                    </span>
                  </button>
                </div>

                {/* Hàng 1: Bán kính */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase text-slate-400 w-20 shrink-0">
                    BÁN KÍNH
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {RADIUS_OPTIONS.map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() => setRadiusKm(km)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          radiusKm === km
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-[#1d4ed8] text-[#1d4ed8] dark:text-blue-300'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-slate-500'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {km === 0 ? '>20km' : `${km} km`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hàng 2: Môn thể thao */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase text-slate-400 w-20 shrink-0">
                    MÔN SÂN
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SPORT_CHIPS.map((sp) => (
                      <button
                        key={sp.key}
                        type="button"
                        onClick={() => setSelectedSport(sp.key)}
                        className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          selectedSport === sp.key
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-[#1d4ed8] text-[#1d4ed8] dark:text-blue-300'
                            : isDarkMode
                              ? 'bg-[#070d1e] border-slate-700 text-slate-300 hover:border-slate-500'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Thanh đếm số lượng + nút chuyển Danh sách / Bản đồ trên Mobile + tìm nhanh + sắp xếp */}
              <div className="space-y-2.5 px-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
                    <strong className="font-black text-slate-900 dark:text-white">
                      {filteredFacilities.length}
                    </strong>{' '}
                    {radiusKm === 0
                      ? `sân tại ${activeProvinceName || 'khu vực'} (>20km)`
                      : `sân trong ${radiusKm} km`}
                  </p>

                  {/* 2 nút Danh sách | Bản đồ (chỉ hiện trên điện thoại) */}
                  <div
                    className={`lg:hidden inline-flex items-center p-1 rounded-xl border text-xs font-bold ${
                      isDarkMode
                        ? 'bg-[#0b132b] border-slate-700 text-slate-300'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setMobileViewMode('LIST')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        mobileViewMode === 'LIST'
                          ? 'bg-white dark:bg-slate-800 text-[#1d4ed8] dark:text-blue-400 shadow-xs font-black'
                          : 'hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Danh sách
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileViewMode('MAP');
                        setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
                      }}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                        mobileViewMode === 'MAP'
                          ? 'bg-white dark:bg-slate-800 text-[#1d4ed8] dark:text-blue-400 shadow-xs font-black'
                          : 'hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Bản đồ
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs ${
                      isDarkMode
                        ? 'bg-[#0b132b] border-slate-700 text-white'
                        : 'bg-white border-slate-200 text-slate-800'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={searchKeyword}
                      onChange={(e) => setSearchKeyword(e.target.value)}
                      placeholder="Tìm tên sân..."
                      className="w-28 sm:w-36 bg-transparent outline-none text-xs font-medium"
                    />
                  </div>

                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as 'NEAREST' | 'NAME_ASC')}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0b132b] border-slate-700 text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <option value="NEAREST">Gần nhất</option>
                      <option value="NAME_ASC">Tên A - Z</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Danh sách thẻ sân thể thao */}
              <div
                id="nearby-list-container"
                className={mobileViewMode === 'MAP' ? 'hidden lg:block space-y-3' : 'space-y-3'}
              >
                {isLoading ? (
                  <div className="p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b132b] text-center text-xs font-bold text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-500" />
                    Đang tải danh sách sân...
                  </div>
                ) : loadError ? (
                  <div className="p-8 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-[#0b132b] text-center space-y-3">
                    <p className="text-sm font-bold text-rose-600 dark:text-rose-400">{loadError}</p>
                    <button
                      type="button"
                      onClick={loadFacilitiesAndProvinces}
                      className="px-4 py-2 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Tải lại dữ liệu sân
                    </button>
                  </div>
                ) : filteredFacilities.length === 0 ? (
                  <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b132b] text-center space-y-3">
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      Không có sân nào trong bán kính {radiusKm} km quanh khu vực này.
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {radiusKm < 20 && (
                        <button
                          type="button"
                          onClick={() => setRadiusKm(20)}
                          className="px-4 py-2 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white text-xs font-bold cursor-pointer"
                        >
                          Mở rộng lên 20 km
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setManualModalOpen(true)}
                        className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Đổi vị trí khác
                      </button>
                    </div>
                  </div>
                ) : (
                  filteredFacilities.map((cs) => {
                    const isPartner = Boolean(cs.da_lien_ket || cs.ma_chu_san);
                    const isSelected = Number(selectedFacility?.id) === Number(cs.id);
                    const estMinutes = Math.max(2, Math.round(cs.distanceKm * 3));

                    return (
                      <div
                        key={cs.id}
                        onClick={() => handleOpenDetailModal(cs)}
                        className={`rounded-2xl border p-4 transition-all cursor-pointer flex items-start gap-3.5 ${
                          isSelected
                            ? 'border-[#1d4ed8] ring-1 ring-[#1d4ed8]/30 bg-blue-50/40 dark:bg-blue-950/20'
                            : isDarkMode
                              ? 'bg-[#0b132b] border-slate-800 hover:border-slate-600'
                              : 'bg-white border-slate-200 hover:border-blue-400 shadow-xs'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0 ${
                            isPartner
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-blue-500/10 border-blue-500/20'
                          }`}
                        >
                          {getSportIcon(cs.loai_san_chinh)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-black text-sm sm:text-[15px] leading-snug text-slate-900 dark:text-white">
                              {cs.ten_co_so}
                            </h3>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                isPartner
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {isPartner ? 'Đặt Online' : 'Tham khảo'}
                            </span>
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                            {cs.dia_chi}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 mt-2.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#1d4ed8] dark:text-blue-300 text-[11px] font-bold">
                              <Clock className="w-3 h-3" />
                              cách {formatDistanceText(cs.distanceKm)} • ~{estMinutes} phút
                            </span>
                            {cs.loai_san_chinh && (
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold">
                                {cs.loai_san_chinh}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* CỘT PHẢI: BẢN ĐỒ BÁN KÍNH + THANH TRƯỢT KM */}
            <div
              className={
                mobileViewMode === 'LIST'
                  ? 'hidden lg:block lg:col-span-5 lg:sticky lg:top-28'
                  : 'lg:col-span-5 lg:sticky lg:top-28'
              }
            >
              <div
                className={`rounded-2xl border overflow-hidden shadow-lg ${
                  isDarkMode
                    ? 'bg-[#0b132b] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                {/* Bản đồ */}
                <div className="relative h-72 sm:h-80 w-full">
                  {userLocation && (
                    <NearbyRadiusMap
                      center={userLocation}
                      radiusKm={radiusKm}
                      facilities={filteredFacilities}
                      outsideFacilities={outsideRadiusFacilities}
                      selectedFacilityId={selectedFacility?.id}
                      onSelectFacility={handleSelectMapPin}
                      isDarkMode={isDarkMode}
                    />
                  )}

                  {/* Thanh vị trí góc trên trái của bản đồ */}
                  <div className="absolute top-3 left-3 right-14 z-[400]">
                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 shadow-md flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 text-xs font-bold text-slate-800 dark:text-slate-100">
                        <MapPin className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
                        <span className="truncate">{locationLabel || 'Vị trí hiện tại'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setManualModalOpen(true)}
                        className="text-xs font-black text-[#1d4ed8] dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
                      >
                        Đổi
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thanh trượt bán kính */}
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                      {radiusKm === 0 ? (
                        <>Khu vực <strong className="font-black text-slate-900 dark:text-white">{activeProvinceName || 'đã chọn'} (&gt;20km)</strong></>
                      ) : (
                        <>
                          Tìm sân trong vòng{' '}
                          <strong className="font-black text-slate-900 dark:text-white">
                            {radiusKm} km
                          </strong>
                        </>
                      )}
                    </span>
                    <span className="text-slate-400 font-medium">
                      {radiusKm === 0 ? 'Xếp từ gần đến xa' : `khoảng ${Math.max(3, Math.round(radiusKm * 3))} phút xe máy`}
                    </span>
                  </div>

                  <div>
                    <input
                      type="range"
                      min={0}
                      max={RADIUS_OPTIONS.length - 1}
                      step={1}
                      value={Math.max(0, RADIUS_OPTIONS.indexOf(radiusKm))}
                      onChange={(e) => setRadiusKm(RADIUS_OPTIONS[Number(e.target.value)] ?? 5)}
                      className="w-full accent-[#1d4ed8] cursor-pointer block"
                    />
                    <div className="relative h-5 mt-1 text-[10px] font-bold text-slate-400 select-none">
                      {RADIUS_OPTIONS.map((km, idx) => {
                        const maxIdx = RADIUS_OPTIONS.length - 1;
                        const ratio = maxIdx > 0 ? idx / maxIdx : 0;
                        const leftExpr = `calc(${ratio * 100}% + ${8 - ratio * 16}px)`;
                        const isFirst = idx === 0;
                        const isLast = idx === maxIdx;
                        return (
                          <button
                            key={km}
                            type="button"
                            onClick={() => setRadiusKm(km)}
                            style={isLast ? { right: 0 } : { left: leftExpr }}
                            className={`absolute top-0 cursor-pointer whitespace-nowrap transition-colors ${
                              isFirst ? '-translate-x-1/2' : isLast ? '' : '-translate-x-1/2'
                            } ${
                              radiusKm === km ? 'text-[#1d4ed8] font-black' : 'hover:text-slate-600'
                            }`}
                          >
                            {km === 0 ? '>20km' : km}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileViewMode('LIST');
                      setTimeout(() => {
                        document.getElementById('nearby-list-container')?.scrollIntoView({ behavior: 'smooth' });
                      }, 50);
                    }}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    Xem {filteredFacilities.length} sân thể thao
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* =====================================================================
          MODAL BƯỚC 2 & 3: LẤY VỊ TRÍ GPS & XÁC NHẬN
          ===================================================================== */}
      {gpsModalOpen && (
        <div
          className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-[2px] flex items-start justify-center p-4 pt-16 sm:pt-20 overflow-y-auto"
          onClick={() => setGpsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${
              isDarkMode
                ? 'bg-[#0b132b] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black">
                {gpsStatus === 'LOADING'
                  ? 'Đang lấy vị trí...'
                  : gpsStatus === 'ERROR'
                    ? 'Không thể xác định vị trí'
                    : 'Vị trí hiện tại của bạn'}
              </h3>
              <button
                type="button"
                onClick={() => setGpsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800/30 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {gpsStatus === 'LOADING' && (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#1d4ed8] flex items-center justify-center shrink-0">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Địa chỉ nhận dạng được</p>
                    <p className="text-sm font-bold mt-0.5">
                      Vui lòng chờ. Nếu trình duyệt hỏi quyền vị trí, hãy bấm &ldquo;Cho phép&rdquo;.
                    </p>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[11px] text-blue-800 dark:text-blue-200 leading-relaxed">
                  Địa chỉ này do bản đồ tự nhận dạng từ GPS nên có thể lệch vài chục mét. Nếu chưa đúng, hãy chọn khu vực khác.
                </div>
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 rounded-xl bg-blue-400/60 text-white text-xs sm:text-sm font-bold cursor-not-allowed"
                  >
                    Đúng, tìm sân quanh đây
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGpsModalOpen(false);
                      setManualModalOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Chọn khu vực khác
                  </button>
                </div>
              </div>
            )}

            {gpsStatus === 'SUCCESS' && (
              <div className="space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#1d4ed8] flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Địa chỉ nhận dạng được</p>
                    <p className="text-sm font-black leading-snug mt-0.5">{pendingAddress}</p>
                    {pendingAccuracy !== null && pendingAccuracy > 0 && (
                      <p className="text-[11px] text-slate-400 mt-1">
                        Sai số khoảng {pendingAccuracy} m.
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-[11px] text-blue-800 dark:text-blue-200 leading-relaxed">
                  Địa chỉ này do bản đồ tự nhận dạng từ GPS nên có thể lệch vài chục mét. Nếu chưa đúng, hãy chọn khu vực khác.
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveLocationToProfile}
                    onChange={(e) => setSaveLocationToProfile(e.target.checked)}
                    className="w-4 h-4 accent-[#0e4ca1] rounded cursor-pointer"
                  />
                  <span>Lưu địa chỉ này vào hồ sơ của tôi</span>
                </label>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={handleConfirmGpsLocation}
                    className="w-full py-2.5 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
                  >
                    Đúng, tìm sân quanh đây
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGpsModalOpen(false);
                      setManualModalOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    Chọn khu vực khác
                  </button>
                </div>
              </div>
            )}

            {gpsStatus === 'ERROR' && (
              <div className="space-y-3">
                <p className="text-xs sm:text-sm text-rose-500 font-medium">{gpsErrorMsg}</p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleStartGpsLocate}
                    className="w-full py-2.5 rounded-xl bg-[#0e4ca1] hover:bg-[#0b3e85] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Thử lấy lại GPS
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGpsModalOpen(false);
                      setManualModalOpen(true);
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    Nhập địa chỉ / khu vực thủ công
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL NHẬP ĐỊA CHỈ / CHỌN KHU VỰC THỦ CÔNG
          ===================================================================== */}
      {manualModalOpen && (
        <div
          className="fixed inset-0 z-[1000] bg-black/60 backdrop-blur-[2px] flex items-start justify-center p-4 pt-16 sm:pt-20 overflow-y-auto"
          onClick={() => setManualModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${
              isDarkMode
                ? 'bg-[#0b132b] border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black">Bạn muốn tìm sân quanh đâu?</h3>
              <button
                type="button"
                onClick={() => setManualModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 2 Tab: Tìm địa điểm | Tỉnh/Thành */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setLocationModalTab('SEARCH')}
                className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                  locationModalTab === 'SEARCH'
                    ? 'bg-[#2949b6] border-[#2949b6] text-white shadow-sm'
                    : isDarkMode
                      ? 'bg-transparent border-slate-700 text-slate-300 hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                }`}
              >
                Tìm địa điểm
              </button>
              <button
                type="button"
                onClick={() => setLocationModalTab('PROVINCE')}
                className={`py-2.5 px-4 rounded-full text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                  locationModalTab === 'PROVINCE'
                    ? 'bg-[#2949b6] border-[#2949b6] text-white shadow-sm'
                    : isDarkMode
                      ? 'bg-transparent border-slate-700 text-slate-300 hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-400'
                }`}
              >
                Tỉnh/Thành
              </button>
            </div>

            {locationModalTab === 'SEARCH' ? (
              <div className="space-y-4">
                <form onSubmit={handleSearchManualAddress} className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={addressQuery}
                    onChange={(e) => setAddressQuery(e.target.value)}
                    placeholder="Tìm tên đường, phường, địa điểm..."
                    className={`w-full pl-10 pr-16 py-3 rounded-2xl border text-xs sm:text-sm font-medium outline-none transition-colors ${
                      isDarkMode
                        ? 'bg-[#070d1e] border-slate-700 text-white focus:border-blue-500'
                        : 'bg-white border-slate-200 text-slate-900 focus:border-[#2949b6]'
                    }`}
                  />
                  {addressQuery.trim() && (
                    <button
                      type="submit"
                      disabled={isSearchingAddress}
                      className="absolute right-2 px-3 py-1.5 rounded-xl bg-[#2949b6] hover:bg-[#1f3a96] text-white text-xs font-bold cursor-pointer"
                    >
                      {isSearchingAddress ? '...' : 'Tìm'}
                    </button>
                  )}
                </form>

                {addressResults.length > 0 && (
                  <div className="max-h-44 overflow-y-auto space-y-1 border rounded-2xl p-2 border-slate-200 dark:border-slate-800">
                    {addressResults.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          applyManualLocation(
                            [Number(r.lat), Number(r.lon)],
                            r.display_name.split(',').slice(0, 3).join(', ')
                          )
                        }
                        className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-blue-50 dark:hover:bg-slate-800 flex items-start gap-2 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#2949b6] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{r.display_name}</span>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setManualModalOpen(false);
                    handleStartGpsLocate();
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-blue-50/70 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2949b6] dark:text-blue-400 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-black text-[#2949b6] dark:text-blue-400">
                      Dùng vị trí hiện tại của tôi
                    </div>
                    <div className="text-[11px] text-slate-400 font-medium">
                      Trình duyệt sẽ hỏi quyền truy cập vị trí
                    </div>
                  </div>
                </button>

                {hasConfirmedLocation && locationLabel && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      Đang dùng:{' '}
                      <strong className="font-black text-slate-900 dark:text-white">
                        {locationLabel}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setUserLocation(null);
                        setLocationLabel('');
                        setHasConfirmedLocation(false);
                        setManualModalOpen(false);
                      }}
                      className="text-rose-600 hover:underline font-black shrink-0 cursor-pointer"
                    >
                      Xoá
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <label className="block text-xs sm:text-sm font-black mb-1.5">
                    Tỉnh / Thành phố
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsProvinceDropdownOpen((prev) => !prev)}
                    className={`w-full px-3.5 py-3 rounded-2xl border text-xs sm:text-sm font-bold cursor-pointer flex items-center justify-between transition-colors ${
                      isDarkMode
                        ? 'bg-[#070d1e] border-slate-700 text-white hover:border-blue-500'
                        : 'bg-white border-slate-200 text-slate-900 hover:border-[#2949b6]'
                    }`}
                  >
                    <span className={selectedProvinceForModal ? '' : 'text-slate-400 font-medium'}>
                      {selectedProvinceForModal || 'Chọn tỉnh...'}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                        isProvinceDropdownOpen ? 'rotate-180 text-[#2949b6]' : ''
                      }`}
                    />
                  </button>

                  {isProvinceDropdownOpen && (
                    <div
                      className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border shadow-xl max-h-60 overflow-y-auto divide-y ${
                        isDarkMode
                          ? 'bg-[#070d1e] border-slate-700 divide-slate-800 text-white'
                          : 'bg-white border-slate-200 divide-slate-100 text-slate-900'
                      }`}
                    >
                      {tinhList.map((t) => {
                        const isChosen = selectedProvinceForModal === t.ten_ngan;
                        return (
                          <button
                            key={t.ten_ngan}
                            type="button"
                            onClick={() => {
                              setSelectedProvinceForModal(t.ten_ngan);
                              setIsProvinceDropdownOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left text-xs sm:text-sm flex items-center justify-between transition-colors cursor-pointer ${
                              isChosen
                                ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2949b6] dark:text-blue-300 font-black'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 font-semibold'
                            }`}
                          >
                            <span>{t.ten_ngan}</span>
                            <span className="text-[11px] text-slate-400 font-medium">
                              {t.so_co_so_trong_tinh} sân
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedProvinceForModal && (() => {
                  const chosenTinh = tinhList.find((t) => t.ten_ngan === selectedProvinceForModal);
                  const normalizeWard = (s: string) =>
                    s
                      .normalize('NFD')
                      .replace(/[\u0300-\u036f]/g, '')
                      .replace(/đ/g, 'd')
                      .replace(/Đ/g, 'D')
                      .toLowerCase()
                      .trim();
                  const wq = normalizeWard(wardSearchQuery);
                  const filteredWards = wardListForProvince.filter((w) =>
                    !wq || normalizeWard(w.phuong_xa).includes(wq)
                  );
                  return (
                    <div className="space-y-2.5">
                      <label className="block text-xs sm:text-sm font-black">
                        Phường / Xã
                      </label>
                      <input
                        type="text"
                        value={wardSearchQuery}
                        onChange={(e) => setWardSearchQuery(e.target.value)}
                        placeholder="Tìm phường / xã..."
                        className={`w-full px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-medium outline-none ${
                          isDarkMode
                            ? 'bg-[#070d1e] border-slate-700 text-white focus:border-blue-500'
                            : 'bg-white border-slate-200 text-slate-900 focus:border-[#2949b6]'
                        }`}
                      />

                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border rounded-2xl border-slate-100 dark:border-slate-800">
                        {chosenTinh && (
                          <button
                            type="button"
                            onClick={() =>
                              applyManualLocation(
                                [Number(chosenTinh.vi_do), Number(chosenTinh.kinh_do)],
                                chosenTinh.ten_tinh || chosenTinh.ten_ngan
                              )
                            }
                            className="w-full px-3.5 py-3 flex items-center justify-between text-xs sm:text-sm hover:bg-blue-50/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                          >
                            <span className="font-black">Cả {chosenTinh.ten_ngan}</span>
                            <span className="text-xs text-slate-400 font-medium">Tâm tỉnh</span>
                          </button>
                        )}

                        {isLoadingWards ? (
                          <div className="p-4 text-center text-xs text-slate-400 font-medium">
                            Đang tải danh sách phường / xã...
                          </div>
                        ) : filteredWards.length === 0 ? (
                          <div className="p-4 text-center text-xs text-slate-400 font-medium">
                            Không tìm thấy phường / xã phù hợp.
                          </div>
                        ) : (
                          filteredWards.map((w) => (
                            <button
                              key={w.phuong_xa}
                              type="button"
                              onClick={async () => {
                                const label = `${w.phuong_xa}, ${selectedProvinceForModal}`;
                                if (w.vi_do != null && w.kinh_do != null && Number.isFinite(Number(w.vi_do)) && Number.isFinite(Number(w.kinh_do))) {
                                  applyManualLocation([Number(w.vi_do), Number(w.kinh_do)], label);
                                  return;
                                }
                                let lat = chosenTinh ? Number(chosenTinh.vi_do) : 10.9574;
                                let lng = chosenTinh ? Number(chosenTinh.kinh_do) : 106.8427;
                                try {
                                  const resp = await fetch(
                                    `https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=1&q=${encodeURIComponent(`${w.phuong_xa}, ${selectedProvinceForModal}, Việt Nam`)}`
                                  );
                                  const geo = await resp.json();
                                  if (Array.isArray(geo) && geo[0]?.lat && geo[0]?.lon) {
                                    lat = Number(geo[0].lat);
                                    lng = Number(geo[0].lon);
                                  }
                                } catch (_) {}
                                applyManualLocation([lat, lng], label);
                              }}
                              className="w-full px-3.5 py-3 flex items-center justify-between text-xs sm:text-sm hover:bg-blue-50/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                            >
                              <span className="font-bold text-left">{w.phuong_xa}</span>
                              <span className="text-xs text-slate-400 font-medium shrink-0">
                                {w.so_co_so} sân
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL CHI TIẾT CƠ SỞ (GIỮ NGUYÊN CHỨC NĂNG ĐẶT SÂN / CHỈ ĐƯỜNG / LIÊN HỆ)
          ===================================================================== */}
      {modalCoSo && (
        <div
          className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalCoSo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border p-5 shadow-2xl ${
              isDarkMode
                ? 'bg-slate-900 border-slate-700 text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                    modalCoSo.da_lien_ket || modalCoSo.ma_chu_san
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-blue-500/15 text-blue-400'
                  }`}
                >
                  {getSportIcon(modalCoSo.loai_san_chinh)}
                </div>
                <div className="min-w-0">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${
                      modalCoSo.da_lien_ket || modalCoSo.ma_chu_san
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-slate-500/15 text-slate-400'
                    }`}
                  >
                    {modalCoSo.da_lien_ket || modalCoSo.ma_chu_san ? (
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
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-800/30 cursor-pointer shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2.5 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <span>{modalCoSo.dia_chi}</span>
            </p>

            {typeof modalCoSo.distanceKm === 'number' && (
              <p className="text-xs font-bold text-[#1d4ed8] dark:text-blue-400 mt-1.5">
                Cách vị trí của bạn: {formatDistanceText(modalCoSo.distanceKm)}
              </p>
            )}

            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
              {modalCoSo.da_lien_ket || modalCoSo.ma_chu_san ? (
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
                    href={`/lien-he?co_so_id=${modalCoSo.id}&ten_co_so=${encodeURIComponent(
                      modalCoSo.ten_co_so
                    )}&tinh=${encodeURIComponent(modalCoSo.tinh_thanh || '')}&dia_chi=${encodeURIComponent(
                      modalCoSo.dia_chi || ''
                    )}`}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-2 shadow-lg transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Liên Hệ</span>
                    <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                  </Link>
                  <Link
                    href={`/phan-mem?co_so_id=${modalCoSo.id}&ten_co_so=${encodeURIComponent(
                      modalCoSo.ten_co_so
                    )}&dia_chi=${encodeURIComponent(modalCoSo.dia_chi || '')}#dang-ky-dung-thu`}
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

              {modalCoSo.vi_do && modalCoSo.kinh_do && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${modalCoSo.vi_do},${modalCoSo.kinh_do}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    isDarkMode
                      ? 'border-slate-700 bg-slate-800/60 hover:bg-slate-800 text-slate-200'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <Navigation className="w-4 h-4 text-[#1d4ed8]" />
                  <span>Chỉ đường Google Maps</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
