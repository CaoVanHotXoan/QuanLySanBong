import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, Navigation, Link2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

interface LocationPickerMapProps {
  viDo?: number | string | null;
  kinhDo?: number | string | null;
  diaChi?: string;
  quanHuyen?: string;
  tinhThanh?: string;
  tenCoSo?: string;
  isDarkMode?: boolean;
  apiBase?: string;
  onChange: (viDo: number, kinhDo: number) => void;
}

const DEFAULT_LAT = 10.9530222;
const DEFAULT_LNG = 106.8022549;

export default function LocationPickerMap({
  viDo,
  kinhDo,
  diaChi = '',
  quanHuyen = '',
  tinhThanh = '',
  tenCoSo = 'Cơ sở sân bóng',
  isDarkMode = true,
  apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  onChange
}: LocationPickerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [mapLinkInput, setMapLinkInput] = useState<string>('');
  const [isResolvingLink, setIsResolvingLink] = useState<boolean>(false);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);
  const [isGettingGps, setIsGettingGps] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const parsedLat = Number(viDo);
  const parsedLng = Number(kinhDo);
  const hasValidCoords = Number.isFinite(parsedLat) && Number.isFinite(parsedLng) && parsedLat !== 0 && parsedLng !== 0;
  const currentLat = hasValidCoords ? parsedLat : DEFAULT_LAT;
  const currentLng = hasValidCoords ? parsedLng : DEFAULT_LNG;

  const roundCoord = (n: number) => Math.round(n * 1e7) / 1e7;

  // Khởi tạo bản đồ Leaflet với Marker kéo thả + click chấm điểm
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      if (!mapContainerRef.current) return;
      const L = await import('leaflet');
      if (!mounted || !mapContainerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [currentLat, currentLng],
        zoom: 16,
        zoomControl: true,
        attributionControl: false
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19
      }).addTo(map);

      const pinIcon = L.divIcon({
        className: 'sport247-picker-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
            <div style="width:36px;height:36px;border-radius:50% 50% 50% 0;background:#10b981;border:3px solid #ffffff;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(0,0,0,0.45);">
              <div style="width:12px;height:12px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div>
            </div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const marker = L.marker([currentLat, currentLng], {
        draggable: true,
        icon: pinIcon
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const lat = roundCoord(pos.lat);
        const lng = roundCoord(pos.lng);
        onChangeRef.current(lat, lng);
        setStatusMsg({ type: 'success', text: `Đã ghim vị trí mới trên bản đồ (${lat}, ${lng})` });
      });

      map.on('click', (e: any) => {
        const lat = roundCoord(e.latlng.lat);
        const lng = roundCoord(e.latlng.lng);
        marker.setLatLng([lat, lng]);
        onChangeRef.current(lat, lng);
        setStatusMsg({ type: 'success', text: `Đã chọn vị trí trên bản đồ (${lat}, ${lng})` });
      });

      mapRef.current = map;
      markerRef.current = marker;
    };

    init();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  // Đồng bộ vị trí ghim khi tọa độ từ props thay đổi (VD: đổi cơ sở, giải mã link, tìm địa chỉ)
  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([currentLat, currentLng]);
    mapRef.current.setView([currentLat, currentLng], Math.max(mapRef.current.getZoom() || 16, 16), { animate: true });
  }, [currentLat, currentLng]);

  const handleResolveGoogleLink = async (overrideLink?: string) => {
    const raw = (overrideLink ?? mapLinkInput).trim();
    if (!raw) {
      setStatusMsg({ type: 'error', text: 'Vui lòng dán link Google Maps (VD: https://maps.app.goo.gl/...).' });
      return;
    }
    setIsResolvingLink(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`${apiBase}/co-so/giai-ma-link-map`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: raw })
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const lat = roundCoord(Number(json.data.vi_do));
        const lng = roundCoord(Number(json.data.kinh_do));
        onChange(lat, lng);
        setStatusMsg({
          type: 'success',
          text: `Đã lấy tọa độ${json.data.place_name ? ` [${json.data.place_name}]` : ''}: ${lat}, ${lng}`
        });
      } else {
        setStatusMsg({ type: 'error', text: json.message || 'Không thể lấy tọa độ từ link này.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Lỗi kết nối máy chủ khi giải mã link.' });
    } finally {
      setIsResolvingLink(false);
    }
  };

  const handleGeocodeAddress = async () => {
    const fullQuery = [diaChi, quanHuyen, tinhThanh, 'Việt Nam'].map((s) => s?.trim()).filter(Boolean).join(', ');
    const fallbackQuery = [quanHuyen, tinhThanh, 'Việt Nam'].map((s) => s?.trim()).filter(Boolean).join(', ');
    if (!fullQuery && !fallbackQuery) {
      setStatusMsg({ type: 'error', text: 'Vui lòng nhập Địa chỉ chi tiết hoặc Tỉnh/Thành phố phía trên trước.' });
      return;
    }
    setIsGeocoding(true);
    setStatusMsg(null);
    try {
      const res = await fetch(
        `${apiBase}/co-so/tim-toa-do?q=${encodeURIComponent(fullQuery)}&fallback=${encodeURIComponent(fallbackQuery)}`
      );
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        const lat = roundCoord(Number(json.data.vi_do));
        const lng = roundCoord(Number(json.data.kinh_do));
        onChange(lat, lng);
        setStatusMsg({
          type: 'success',
          text: `Đã tìm thấy tọa độ gần đúng cho địa chỉ (${lat}, ${lng}). Bạn có thể kéo ghim để chỉnh chính xác cổng sân.`
        });
      } else {
        setStatusMsg({ type: 'error', text: json.message || 'Không tìm thấy địa chỉ trên bản đồ.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Lỗi tìm kiếm địa chỉ.' });
    } finally {
      setIsGeocoding(false);
    }
  };

  const handleCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusMsg({ type: 'error', text: 'Trình duyệt không hỗ trợ lấy vị trí GPS.' });
      return;
    }
    setIsGettingGps(true);
    setStatusMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = roundCoord(pos.coords.latitude);
        const lng = roundCoord(pos.coords.longitude);
        onChange(lat, lng);
        setStatusMsg({ type: 'success', text: `Đã lấy vị trí GPS hiện tại (${lat}, ${lng})` });
        setIsGettingGps(false);
      },
      (err) => {
        setStatusMsg({
          type: 'error',
          text: err.code === 1
            ? 'Bạn đã từ chối quyền truy cập vị trí trên trình duyệt.'
            : 'Không thể xác định vị trí GPS hiện tại. Hãy thử dán link Google Maps hoặc chấm trên bản đồ.'
        });
        setIsGettingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className={`md:col-span-2 p-4 rounded-2xl border space-y-3 ${isDarkMode ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="font-black text-xs uppercase flex items-center gap-1.5 text-emerald-500">
            <MapPin className="w-4 h-4" /> Chọn Vị Trí Cơ Sở Trên Bản Đồ (Thay Cho Nhập Số)
          </label>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Dán link Google Maps (kể cả link rút gọn <span className="font-mono">maps.app.goo.gl/...</span>), tìm theo địa chỉ, lấy GPS hoặc bấm/kéo ghim trực tiếp trên bản đồ.
          </p>
        </div>
      </div>

      {/* Hàng 1: Dán Link Google Maps */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={mapLinkInput}
            onChange={(e) => setMapLinkInput(e.target.value)}
            onPaste={(e) => {
              const pasted = e.clipboardData?.getData('text');
              if (pasted && (pasted.includes('http') || pasted.includes(','))) {
                setTimeout(() => handleResolveGoogleLink(pasted), 60);
              }
            }}
            placeholder="Dán link Google Maps (VD: https://maps.app.goo.gl/9vnS8q8Z7vRsZRbi8)"
            className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500' : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'}`}
          />
        </div>
        <button
          type="button"
          disabled={isResolvingLink}
          onClick={() => handleResolveGoogleLink()}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer shrink-0 shadow"
        >
          {isResolvingLink ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
          <span>{isResolvingLink ? 'Đang giải mã...' : 'Lấy Từ Link Map'}</span>
        </button>
      </div>

      {/* Hàng 2: 2 Nút Tìm Nhanh */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isGeocoding}
          onClick={handleGeocodeAddress}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            isDarkMode
              ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-cyan-300'
              : 'bg-white hover:bg-slate-100 border-slate-300 text-cyan-700'
          }`}
        >
          {isGeocoding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
          <span>🔍 Tìm Theo Địa Chỉ Đã Nhập</span>
        </button>

        <button
          type="button"
          disabled={isGettingGps}
          onClick={handleCurrentGps}
          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            isDarkMode
              ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-300'
              : 'bg-white hover:bg-slate-100 border-slate-300 text-amber-700'
          }`}
        >
          {isGettingGps ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
          <span>📍 Lấy Vị Trí GPS Hiện Tại</span>
        </button>
      </div>

      {/* Thông báo trạng thái */}
      {statusMsg && (
        <div className={`px-3 py-2 rounded-xl text-[11px] font-bold flex items-center gap-2 border ${
          statusMsg.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Bản đồ mini Leaflet tương tác */}
      <div className="relative w-full h-64 rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner">
        <div ref={mapContainerRef} className="w-full h-full z-10" />
        <div className="pointer-events-none absolute bottom-2 left-2 z-20 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[10px] font-bold backdrop-blur">
          Click hoặc kéo thả ghim để chọn vị trí chính xác của {tenCoSo}
        </div>
      </div>

      {/* Tọa độ hiển thị & cho phép xem lại (tự cập nhật) */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-1">Vĩ độ (GPS Latitude)</label>
          <input
            type="number"
            step="any"
            value={viDo ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) onChange(v, currentLng);
            }}
            className={`w-full px-3 py-1.5 rounded-xl border text-xs font-mono outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`}
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-400 mb-1">Kinh độ (GPS Longitude)</label>
          <input
            type="number"
            step="any"
            value={kinhDo ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) onChange(currentLat, v);
            }}
            className={`w-full px-3 py-1.5 rounded-xl border text-xs font-mono outline-none ${isDarkMode ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'}`}
          />
        </div>
      </div>
    </div>
  );
}
