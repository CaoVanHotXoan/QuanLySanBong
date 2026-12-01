import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/router';
import HeaderNav from '@/components/HeaderNav';
import Footer from '@/components/Footer';
import { useAppTheme } from '@/hooks/useAppTheme';
import type { CoSoMapItem } from '@/components/VietnamMap';
import {
  MapPin,
  Search,
  LocateFixed,
  Navigation,
  Phone,
  ShieldCheck,
  Building2,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  X,
  List as ListIcon,
  Map as MapIcon,
  Sparkles,
  ExternalLink,
  AlertCircle
} from 'lucide-react';

const VietnamMap = dynamic(() => import('@/components/VietnamMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-900/60 text-slate-400 text-xs">
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <span>Đang tải bản đồ sân thể thao Việt Nam...</span>
      </div>
    </div>
  )
});

interface TinhThanhItem {
  id: number;
  ten_tinh: string;
  ten_ngan: string;
  vung_mien: string;
  vi_do: number;
  kinh_do: number;
  so_co_so_trong_tinh?: number;
  so_doi_tac?: number;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export default function BanDoPage() {
  const router = useRouter();
  const { isDarkMode } = useAppTheme(true);

  const [tinhList, setTinhList] = useState<TinhThanhItem[]>([]);
  const [coSoList, setCoSoList] = useState<CoSoMapItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Bộ lọc tìm kiếm
  const [selectedTinh, setSelectedTinh] = useState<string>('Đồng Nai');
  const [filterLinkStatus, setFilterLinkStatus] = useState<'ALL' | 'PARTNER' | 'REFERENCE'>('ALL');
  const [filterSport, setFilterSport] = useState<string>('ALL');
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // Bản đồ & GPS
  const [selectedCoSo, setSelectedCoSo] = useState<CoSoMapItem | null>(null);
  const [focusCenter, setFocusCenter] = useState<[number, number]>([10.9632, 106.8125]);
  const [focusZoom, setFocusZoom] = useState<number>(12);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<'LIST' | 'MAP'>('LIST');

  // Chi tiết Nhóm 1 (danh sách sân con)
  const [selectedDetail, setSelectedDetail] = useState<any>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  // Modal Cách 2: Gửi yêu cầu đặt hộ
  const [conciergeTarget, setConciergeTarget] = useState<CoSoMapItem | null>(null);
  const [conciergeForm, setConciergeForm] = useState({
    ten_khach_hang: '',
    so_dien_thoai: '',
    ngay_da: new Date().toISOString().split('T')[0],
    gio_bat_dau: '18:00',
    thoi_luong_phut: 60,
    ghi_chu: ''
  });
  const [isSubmittingConcierge, setIsSubmittingConcierge] = useState<boolean>(false);

  // Modal Cách 3: Bạn là chủ sân này? (Claim Listing)
  const [claimTarget, setClaimTarget] = useState<CoSoMapItem | null>(null);
  const [claimForm, setClaimForm] = useState({
    ho_ten: '',
    so_dien_thoai: '',
    email: '',
    ghi_chu_xac_minh: ''
  });
  const [isSubmittingClaim, setIsSubmittingClaim] = useState<boolean>(false);
  const [loggedInUser, setLoggedInUser] = useState<any>(null);
  const [authToken, setAuthToken] = useState<string>('');

  // Toast thông báo
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  // Đồng bộ thông tin đăng nhập hiện tại (từ localStorage + /auth/me)
  const syncAuthState = useCallback(async () => {
    try {
      const raw = localStorage.getItem('auth_user');
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
      setAuthToken(token);
      if (raw && token) {
        let u = JSON.parse(raw);
        if (token) {
          try {
            const meRes = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            const meJson = await meRes.json();
            if (meJson?.success && meJson?.data) {
              u = { ...u, ...meJson.data };
              localStorage.setItem('auth_user', JSON.stringify(u));
            }
          } catch (_e) {}
        }
        setLoggedInUser(u);
        setConciergeForm((prev) => ({
          ...prev,
          ten_khach_hang: prev.ten_khach_hang || u.ho_ten || '',
          so_dien_thoai: prev.so_dien_thoai || u.so_dien_thoai || ''
        }));
        setClaimForm((prev) => ({
          ...prev,
          ho_ten: u.ho_ten || prev.ho_ten || '',
          so_dien_thoai: u.so_dien_thoai || prev.so_dien_thoai || '',
          email: u.email || ''
        }));
      } else {
        setLoggedInUser(null);
      }
    } catch (_e) {
      setLoggedInUser(null);
      setAuthToken('');
    }
  }, []);

  useEffect(() => {
    syncAuthState();
    window.addEventListener('app:user-updated', syncAuthState);
    window.addEventListener('storage', syncAuthState);
    return () => {
      window.removeEventListener('app:user-updated', syncAuthState);
      window.removeEventListener('storage', syncAuthState);
    };
  }, [syncAuthState]);

  const openClaimModal = (cs: CoSoMapItem) => {
    syncAuthState();
    setClaimForm((prev) => ({
      ho_ten: loggedInUser?.ho_ten || prev.ho_ten || '',
      so_dien_thoai: loggedInUser?.so_dien_thoai || prev.so_dien_thoai || '',
      email: loggedInUser?.email || '',
      ghi_chu_xac_minh: prev.ghi_chu_xac_minh || ''
    }));
    setClaimTarget(cs);
  };

  // Tải danh sách 63 Tỉnh/Thành
  useEffect(() => {
    fetch(`${API_BASE_URL}/co-so/tinh-thanh`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setTinhList(res.data);
        }
      })
      .catch((e) => console.error('Lỗi tải tỉnh thành:', e));
  }, []);

  // Áp dụng tham số từ URL (?tinh=..., ?sport=..., ?gps=1)
  useEffect(() => {
    if (!router.isReady) return;
    const { tinh, sport } = router.query;
    if (typeof tinh === 'string' && tinh.trim() !== '') {
      setSelectedTinh(tinh);
      const found = tinhList.find((t) => t.ten_ngan.toLowerCase() === tinh.toLowerCase() || t.ten_tinh.toLowerCase() === tinh.toLowerCase());
      if (found) {
        setFocusCenter([found.vi_do, found.kinh_do]);
        setFocusZoom(12);
      }
    }
    if (typeof sport === 'string' && sport.trim() !== '') {
      setFilterSport(sport);
      if (!tinh) setSelectedTinh('ALL');
    }
  }, [router.isReady, router.query, tinhList]);

  // Tải danh sách Cơ sở theo bộ lọc
  const fetchCoSoList = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedTinh && selectedTinh !== 'ALL') {
        params.set('tinh_thanh', selectedTinh);
      }
      if (filterLinkStatus === 'PARTNER') params.set('da_lien_ket', '1');
      if (filterLinkStatus === 'REFERENCE') params.set('da_lien_ket', '0');
      if (filterSport !== 'ALL') params.set('loai_san_chinh', filterSport);
      if (searchKeyword.trim()) params.set('tu_khoa', searchKeyword.trim());
      if (userLocation) {
        params.set('vi_do', String(userLocation[0]));
        params.set('kinh_do', String(userLocation[1]));
      }

      const res = await fetch(`${API_BASE_URL}/co-so?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCoSoList(json.data);
        if (json.data.length > 0) {
          const first = json.data[0];
          if (first.vi_do && first.kinh_do && !userLocation) {
            setFocusCenter([first.vi_do, first.kinh_do]);
            setFocusZoom(12);
          }
        }
      }
    } catch (e) {
      console.error('Lỗi tải danh sách sân:', e);
    } finally {
      setIsLoading(false);
    }
  }, [selectedTinh, filterLinkStatus, filterSport, searchKeyword, userLocation]);

  useEffect(() => {
    fetchCoSoList();
  }, [fetchCoSoList]);

  // Khi chọn tỉnh mới -> di chuyển bản đồ tới tỉnh đó
  const handleSelectTinh = (tenNgan: string) => {
    setSelectedTinh(tenNgan);
    setSelectedCoSo(null);
    setSelectedDetail(null);
    const tinhObj = tinhList.find((t) => t.ten_ngan === tenNgan);
    if (tinhObj) {
      setFocusCenter([tinhObj.vi_do, tinhObj.kinh_do]);
      setFocusZoom(12);
    }
  };

  // Khi chọn 1 cơ sở (click thẻ hoặc marker)
  const handleSelectCoSo = useCallback(async (cs: CoSoMapItem) => {
    setSelectedCoSo(cs);
    if (cs.vi_do && cs.kinh_do) {
      setFocusCenter([cs.vi_do, cs.kinh_do]);
      setFocusZoom(15);
    }
    setIsLoadingDetail(true);
    try {
      const res = await fetch(`${API_BASE_URL}/co-so/${cs.id}`);
      const json = await res.json();
      if (json.success && json.data) {
        setSelectedDetail(json.data);
      } else {
        setSelectedDetail(cs);
      }
    } catch (_e) {
      setSelectedDetail(cs);
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  // Định vị GPS tìm sân gần nhất
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      showToast('error', 'Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setUserLocation([lat, lng]);
        setSelectedTinh('ALL'); // Mở rộng tìm quanh vị trí bất kể tỉnh nào
        setFocusCenter([lat, lng]);
        setFocusZoom(13);
        showToast('success', 'Đã định vị vị trí của bạn! Danh sách sân đã được sắp xếp từ gần nhất đến xa nhất.');
      },
      (err) => {
        setIsLocating(false);
        showToast('error', 'Không thể truy cập vị trí GPS: ' + err.message);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Submit Nhóm 2 - Cách 2: Gửi yêu cầu đặt hộ
  const handleSubmitConcierge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conciergeTarget) return;
    setIsSubmittingConcierge(true);
    try {
      const res = await fetch(`${API_BASE_URL}/co-so/yeu-cau-dat-ho`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ma_co_so: conciergeTarget.id,
          ...conciergeForm
        })
      });
      const json = await res.json();
      if (json.success) {
        showToast('success', json.message || 'Gửi yêu cầu đặt hộ thành công!');
        setConciergeTarget(null);
      } else {
        showToast('error', json.message || 'Không thể gửi yêu cầu.');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setIsSubmittingConcierge(false);
    }
  };

  // Submit Nhóm 2 - Cách 3: Bạn là chủ sân này?
  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimTarget) return;
    if (!loggedInUser?.id || !authToken) {
      showToast('error', 'Vui lòng đăng nhập tài khoản trước khi gửi yêu cầu nhận quyền Chủ sân!');
      return;
    }
    setIsSubmittingClaim(true);
    try {
      const res = await fetch(`${API_BASE_URL}/co-so/yeu-cau-chu-san`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          ma_co_so: claimTarget.id,
          ma_nguoi_dung: loggedInUser.id,
          ho_ten: claimForm.ho_ten,
          so_dien_thoai: claimForm.so_dien_thoai,
          email: loggedInUser.email || claimForm.email,
          ghi_chu_xac_minh: claimForm.ghi_chu_xac_minh
        })
      });
      const json = await res.json();
      if (json.success) {
        showToast('success', json.message || 'Đã gửi yêu cầu xác nhận chủ sân!');
        setClaimTarget(null);
      } else {
        showToast('error', json.message || 'Không thể gửi yêu cầu.');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  const partnerCount = useMemo(
    () => coSoList.filter((c) => Boolean(c.da_lien_ket || c.ma_chu_san)).length,
    [coSoList]
  );

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${
      isDarkMode ? 'bg-[#060d1f] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      <Head>
        <title>Bản Đồ Sân Thể Thao 63 Tỉnh Thành - Sport247</title>
        <meta name="description" content="Tìm kiếm sân bóng đá, cầu lông, pickleball, tennis gần nhất tại 63 tỉnh thành Việt Nam trên bản đồ tương tác Sport247." />
      </Head>

      <HeaderNav activeTab="map" />

      {/* Toast Thông Báo */}
      {toast && (
        <div className="fixed top-28 right-4 z-[9999] max-w-sm animate-in fade-in slide-in-from-right-4">
          <div className={`px-4 py-3 rounded-2xl border shadow-2xl flex items-start gap-3 text-xs font-bold backdrop-blur-xl ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
              : 'bg-rose-950/95 border-rose-500/50 text-rose-200'
          }`}>
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-relaxed">{toast.message}</span>
            <button onClick={() => setToast(null)} className="opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 pt-[112px] pb-6 px-3 sm:px-6 max-w-7xl w-full mx-auto flex flex-col gap-4">
        {/* Thanh Tiêu Đề & Bộ Lọc Toàn Quốc */}
        <div className={`rounded-3xl border p-4 sm:p-5 shadow-xl ${
          isDarkMode ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-black mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                MẠNG LƯỚI 63 TỈNH THÀNH VIỆT NAM
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                Bản Đồ Tìm Sân Thể Thao Toàn Quốc
              </h1>
              <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Hiển thị <b>{coSoList.length}</b> địa điểm ({partnerCount} Đối tác Đặt Online trực tiếp & {coSoList.length - partnerCount} Sân tham khảo bản đồ)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLocateUser}
                disabled={isLocating}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-blue-600/25 cursor-pointer active:scale-95 transition-all"
              >
                <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
                <span>{isLocating ? 'Đang định vị...' : 'Tìm Sân Gần Tôi (GPS)'}</span>
              </button>

              {/* Toggle Mobile List/Map */}
              <div className="flex lg:hidden rounded-xl border border-slate-700 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileView('LIST')}
                  className={`px-3 py-2 text-xs font-bold flex items-center gap-1.5 ${
                    mobileView === 'LIST' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <ListIcon className="w-3.5 h-3.5" /> Danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setMobileView('MAP')}
                  className={`px-3 py-2 text-xs font-bold flex items-center gap-1.5 ${
                    mobileView === 'MAP' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" /> Bản đồ
                </button>
              </div>
            </div>
          </div>

          {/* 4 Bộ lọc ngang */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. Chọn Tỉnh / Thành Phố (63 tỉnh) */}
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Tỉnh / Thành Phố (63 Tỉnh Thành)
              </label>
              <select
                value={selectedTinh}
                onChange={(e) => handleSelectTinh(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600'
                }`}
              >
                <option value="ALL">🇻🇳 Tất cả 63 Tỉnh / Thành</option>
                {tinhList.map((t) => (
                  <option key={t.id} value={t.ten_ngan}>
                    {t.ten_ngan} ({t.so_co_so_trong_tinh || 0} sân)
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Phân loại Đối tác (Nhóm 1) vs Sân Tham khảo (Nhóm 2) */}
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Loại Hình Đặt Sân
              </label>
              <select
                value={filterLinkStatus}
                onChange={(e) => setFilterLinkStatus(e.target.value as any)}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600'
                }`}
              >
                <option value="ALL">🏟️ Tất cả (Đối tác & Tham khảo)</option>
                <option value="PARTNER">✅ Nhóm 1: Đối tác Đặt Online ngay</option>
                <option value="REFERENCE">📍 Nhóm 2: Sân tham khảo bản đồ</option>
              </select>
            </div>

            {/* 3. Môn thể thao */}
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Môn Thể Thao
              </label>
              <select
                value={filterSport}
                onChange={(e) => setFilterSport(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600'
                }`}
              >
                <option value="ALL">🏅 Tất cả môn thể thao</option>
                <option value="Bóng Đá">⚽ Bóng Đá</option>
                <option value="Cầu Lông">🏸 Cầu Lông</option>
                <option value="Pickleball">🏓 Pickleball</option>
                <option value="Quần Vợt">🎾 Quần Vợt (Tennis)</option>
                <option value="Bóng Rổ">🏀 Bóng Rổ</option>
                <option value="Bóng Chuyền">🏐 Bóng Chuyền</option>
              </select>
            </div>

            {/* 4. Từ khóa */}
            <div>
              <label className={`block text-[11px] font-bold mb-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                Tìm Theo Tên Sân / Quận Huyện
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Nhập tên sân, đường, quận..."
                  className={`w-full pl-8 pr-3 py-2 rounded-xl border text-xs font-medium outline-none ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
                      : 'bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* SPLIT VIEW: DANH SÁCH BÊN TRÁI + BẢN ĐỒ TƯƠNG TÁC BÊN PHẢI */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-[620px]">
          {/* CỘT TRÁI: DANH SÁCH CƠ SỞ & CHI TIẾT */}
          <div className={`lg:col-span-5 flex flex-col gap-3 ${mobileView === 'MAP' ? 'hidden lg:flex' : 'flex'}`}>
            {/* Danh sách thẻ sân cuộn */}
            <div className={`rounded-3xl border p-3 overflow-y-auto max-h-[650px] space-y-2.5 ${
              isDarkMode ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'
            }`}>
              {isLoading ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Đang tải danh sách sân thể thao...
                </div>
              ) : coSoList.length === 0 ? (
                <div className="py-12 text-center px-4">
                  <MapPin className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                  <p className="text-sm font-bold">Chưa tìm thấy sân phù hợp tại khu vực này</p>
                  <p className="text-xs text-slate-400 mt-1">Thử chọn "Tất cả 63 Tỉnh / Thành" hoặc nhấn "Tìm Sân Gần Tôi".</p>
                </div>
              ) : (
                coSoList.map((cs) => {
                  const isVerified = Boolean(cs.da_lien_ket || cs.ma_chu_san);
                  const isSelected = selectedCoSo?.id === cs.id;
                  const mapsDirectUrl = cs.vi_do && cs.kinh_do
                    ? `https://www.google.com/maps/dir/?api=1&destination=${cs.vi_do},${cs.kinh_do}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cs.ten_co_so + ' ' + cs.dia_chi)}`;

                  return (
                    <div
                      key={cs.id}
                      onClick={() => handleSelectCoSo(cs)}
                      className={`rounded-2xl border p-3.5 cursor-pointer transition-all ${
                        isSelected
                          ? isDarkMode
                            ? 'bg-emerald-950/30 border-emerald-500 ring-2 ring-emerald-500/30'
                            : 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                          : isDarkMode
                            ? 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                            : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Header thẻ + Huy hiệu Nhóm 1 / Nhóm 2 */}
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-black">
                              <ShieldCheck className="w-3 h-3" /> ĐỐI TÁC ĐẶT ONLINE
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-bold">
                              <MapPin className="w-3 h-3" /> SÂN THAM KHẢO
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold">
                            {cs.loai_san_chinh || 'Bóng Đá'}
                          </span>
                        </div>
                        {cs.khoang_cach_km !== null && cs.khoang_cach_km !== undefined && (
                          <span className="text-[11px] font-black text-amber-400 whitespace-nowrap">
                            ⚡ {cs.khoang_cach_km} km
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-black leading-snug">{cs.ten_co_so}</h3>
                      <p className={`text-xs mt-1 line-clamp-2 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                        📍 {cs.dia_chi}
                      </p>

                      {/* Nút hành động phân theo Nhóm 1 và Nhóm 2 (Đủ 3 cách) */}
                      {isVerified ? (
                        /* NHÓM 1: ĐỐI TÁC ĐẶT ONLINE */
                        <div className="mt-3 pt-2.5 border-t border-slate-800/60 flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/#ma-tran-lich-san`}
                            className="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black text-center shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5"
                          >
                            <span>⚡ Đặt Sân Ngay ({cs.so_luong_san || 12} sân)</span>
                          </Link>
                          <a
                            href={mapsDirectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center gap-1 ${
                              isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-slate-200' : 'border-slate-300 hover:bg-slate-200 text-slate-800'
                            }`}
                          >
                            <Navigation className="w-3.5 h-3.5 text-blue-400" /> Chỉ đường
                          </a>
                        </div>
                      ) : (
                        /* NHÓM 2: SÂN THAM KHẢO - ĐỦ 3 CÁCH (KHÔNG ĐẶT/THU TIỀN ẢO) */
                        <div className="mt-3 pt-2.5 border-t border-slate-800/60 space-y-2" onClick={(e) => e.stopPropagation()}>
                          <div className="grid grid-cols-2 gap-2">
                            {/* Cách 1A: Chỉ đường Google Maps */}
                            <a
                              href={mapsDirectUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                                isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-slate-200' : 'border-slate-300 hover:bg-slate-100 text-slate-800'
                              }`}
                            >
                              <Navigation className="w-3.5 h-3.5 text-blue-400" /> Chỉ đường
                            </a>

                            {/* Cách 1B: Gọi trực tiếp */}
                            <a
                              href={`tel:${cs.so_dien_thoai || '0816344504'}`}
                              className={`py-1.5 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                                isDarkMode ? 'border-slate-700 hover:bg-slate-800 text-emerald-400' : 'border-slate-300 hover:bg-slate-100 text-emerald-700'
                              }`}
                            >
                              <Phone className="w-3.5 h-3.5" /> {cs.so_dien_thoai ? 'Gọi sân' : 'Hotline hỗ trợ'}
                            </a>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {/* Cách 2: Gửi yêu cầu đặt hộ */}
                            <button
                              type="button"
                              onClick={() => setConciergeTarget(cs)}
                              className="py-2 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-400 text-[11px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" /> Yêu cầu đặt hộ
                            </button>

                            {/* Cách 3: Bạn là chủ sân này? */}
                            <button
                              type="button"
                              onClick={() => openClaimModal(cs)}
                              className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                                isDarkMode
                                  ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-300'
                                  : 'bg-slate-200/70 hover:bg-slate-200 border-slate-300 text-slate-800'
                              }`}
                            >
                              <Building2 className="w-3.5 h-3.5 text-purple-400" /> Bạn là chủ sân?
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* CỘT PHẢI: BẢN ĐỒ TƯƠNG TÁC THU HẸP TRONG ĐẤT LIỀN VIỆT NAM */}
          <div className={`lg:col-span-7 flex flex-col gap-3 ${mobileView === 'LIST' ? 'hidden lg:flex' : 'flex'}`}>
            <div className={`rounded-3xl border overflow-hidden shadow-2xl h-[480px] lg:h-[650px] relative ${
              isDarkMode ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
            }`}>
              <VietnamMap
                coSoList={coSoList}
                selectedCoSo={selectedCoSo}
                onSelectCoSo={handleSelectCoSo}
                focusCenter={focusCenter}
                focusZoom={focusZoom}
                userLocation={userLocation}
                onLocateUser={handleLocateUser}
                isLocating={isLocating}
                isDarkMode={isDarkMode}
              />

              {/* Floating Info Card khi bấm vào Marker trên bản đồ */}
              {selectedCoSo && (
                <div className={`absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 z-20 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-4 ${
                  isDarkMode ? 'bg-slate-950/95 border-slate-700 text-white' : 'bg-white/95 border-slate-300 text-slate-900'
                }`}>
                  <button
                    type="button"
                    onClick={() => setSelectedCoSo(null)}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="pr-6">
                    {(selectedCoSo.da_lien_ket || selectedCoSo.ma_chu_san) ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-black mb-1">
                        <ShieldCheck className="w-3 h-3" /> ĐỐI TÁC ĐẶT ONLINE
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-[10px] font-bold mb-1">
                        ℹ️ SÂN THAM KHẢO (Chưa liên kết)
                      </span>
                    )}
                    <h4 className="text-sm font-black">{selectedCoSo.ten_co_so}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{selectedCoSo.dia_chi}</p>
                    {selectedDetail?.danh_sach_san && selectedDetail.danh_sach_san.length > 0 && (
                      <p className="text-[11px] text-emerald-400 font-bold mt-1">
                        🏟️ Đang mở {selectedDetail.danh_sach_san.length} sân thi đấu trực tuyến
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {(selectedCoSo.da_lien_ket || selectedCoSo.ma_chu_san) ? (
                      <Link
                        href="/#ma-tran-lich-san"
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black text-center"
                      >
                        ⚡ Xem Lịch & Đặt Sân Ngay
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConciergeTarget(selectedCoSo)}
                          className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                        >
                          📩 Gửi Yêu Cầu Đặt Hộ
                        </button>
                        <button
                          type="button"
                          onClick={() => openClaimModal(selectedCoSo)}
                          className="py-2 px-3 rounded-xl border border-slate-600 hover:bg-slate-800 text-xs font-bold cursor-pointer"
                        >
                          🏢 Chủ sân?
                        </button>
                      </>
                    )}
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selectedCoSo.vi_do},${selectedCoSo.kinh_do}`}
                      target="_blank"
                      rel="noreferrer"
                      className="py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Maps
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* ================================================================
          MODAL CÁCH 2: GỬI YÊU CẦU ĐẶT HỘ (NHÓM 2 - SÂN CHƯA LIÊN KẾT)
         ================================================================ */}
      {conciergeTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${
            isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black">
                  ĐẶT HỘ MIỄN PHÍ • KHÔNG THU TIỀN TRƯỚC
                </span>
                <h3 className="text-lg font-black mt-1">Gửi Yêu Cầu Đặt Sân</h3>
                <p className="text-xs text-slate-400 mt-0.5">{conciergeTarget.ten_co_so}</p>
              </div>
              <button onClick={() => setConciergeTarget(null)} className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitConcierge} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Họ tên của bạn *</label>
                <input
                  required
                  type="text"
                  value={conciergeForm.ten_khach_hang}
                  onChange={(e) => setConciergeForm({ ...conciergeForm, ten_khach_hang: e.target.value })}
                  placeholder="Nguyễn Văn A"
                  className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Số điện thoại liên hệ *</label>
                <input
                  required
                  type="tel"
                  value={conciergeForm.so_dien_thoai}
                  onChange={(e) => setConciergeForm({ ...conciergeForm, so_dien_thoai: e.target.value })}
                  placeholder="09xx xxx xxx"
                  className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">Ngày muốn đá *</label>
                  <input
                    required
                    type="date"
                    value={conciergeForm.ngay_da}
                    onChange={(e) => setConciergeForm({ ...conciergeForm, ngay_da: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Giờ bắt đầu *</label>
                  <input
                    required
                    type="time"
                    value={conciergeForm.gio_bat_dau}
                    onChange={(e) => setConciergeForm({ ...conciergeForm, gio_bat_dau: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Ghi chú (loại sân 5/7, yêu cầu thêm...)</label>
                <textarea
                  rows={2}
                  value={conciergeForm.ghi_chu}
                  onChange={(e) => setConciergeForm({ ...conciergeForm, ghi_chu: e.target.value })}
                  placeholder="VD: Đặt sân 5 người trong 1.5 tiếng..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConciergeTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-700 text-xs font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingConcierge}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                >
                  {isSubmittingConcierge ? 'Đang gửi...' : '📩 Gửi Yêu Cầu Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================
          MODAL CÁCH 3: BẠN LÀ CHỦ SÂN NÀY? (CLAIM LISTING)
         ================================================================ */}
      {claimTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-3xl border p-6 shadow-2xl ${
            isDarkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
          }`}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-[10px] font-black">
                  DÀNH CHO CHỦ SÂN / ĐỐI TÁC
                </span>
                <h3 className="text-lg font-black mt-1">Đăng Ký Nhận Quyền Quản Lý Sân</h3>
                <p className="text-xs text-slate-400 mt-0.5">{claimTarget.ten_co_so}</p>
              </div>
              <button onClick={() => setClaimTarget(null)} className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            {!loggedInUser?.id || !authToken ? (
              <div className="space-y-4">
                <div className={`p-4 rounded-2xl border text-xs leading-relaxed ${
                  isDarkMode ? 'bg-amber-950/30 border-amber-500/40 text-amber-200' : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}>
                  <p className="font-black text-sm mb-1">🔒 Yêu Cầu Đăng Nhập Tài Khoản</p>
                  <p>
                    Để đảm bảo xác minh đúng chủ sở hữu và cấp quyền truy cập trang <strong>Dashboard Quản Lý Sân</strong> sau khi Admin duyệt, bạn vui lòng đăng nhập tài khoản trước khi gửi yêu cầu.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setClaimTarget(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/?login=true')}
                    className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black cursor-pointer"
                  >
                    🔑 Đăng Nhập Ngay
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={handleSubmitClaim} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Họ tên Chủ sân / Quản lý *</label>
                <input
                  required
                  type="text"
                  value={claimForm.ho_ten}
                  onChange={(e) => setClaimForm({ ...claimForm, ho_ten: e.target.value })}
                  placeholder="Tên chủ sân"
                  className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">SĐT xác minh *</label>
                  <input
                    required
                    type="tel"
                    value={claimForm.so_dien_thoai}
                    onChange={(e) => setClaimForm({ ...claimForm, so_dien_thoai: e.target.value })}
                    placeholder="09xx xxx xxx"
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Email nhận tài khoản (Đã khóa 🔒)</label>
                  <input
                    type="email"
                    readOnly
                    disabled
                    value={loggedInUser.email || claimForm.email || ''}
                    title="Email cố định theo tài khoản đang đăng nhập"
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none cursor-not-allowed opacity-80 ${
                      isDarkMode ? 'bg-slate-800/80 border-slate-700 text-slate-300' : 'bg-slate-200/80 border-slate-300 text-slate-600'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Thông tin xác minh (Giấy phép / Mô tả sân)</label>
                <textarea
                  rows={2}
                  value={claimForm.ghi_chu_xac_minh}
                  onChange={(e) => setClaimForm({ ...claimForm, ghi_chu_xac_minh: e.target.value })}
                  placeholder="Tôi là chủ sân, muốn mở tính năng quản lý POS & Đặt Online..."
                  className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                    isDarkMode ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 border-slate-300'
                  }`}
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setClaimTarget(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-700 text-xs font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingClaim}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black cursor-pointer"
                >
                  {isSubmittingClaim ? 'Đang gửi...' : '🏢 Gửi Yêu Cầu Xác Minh'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
