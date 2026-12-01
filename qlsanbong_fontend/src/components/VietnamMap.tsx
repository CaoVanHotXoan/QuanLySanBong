"use client";

import React, { useEffect, useRef } from 'react';
import { LocateFixed, Navigation, ShieldCheck, MapPin } from 'lucide-react';

export interface CoSoMapItem {
  id: number;
  ten_co_so: string;
  dia_chi: string;
  quan_huyen?: string;
  tinh_thanh?: string;
  kinh_do?: number;
  vi_do?: number;
  so_dien_thoai?: string;
  hinh_anh?: string;
  gio_mo_cua?: string;
  gio_dong_cua?: string;
  loai_san_chinh?: string;
  ma_chu_san?: number | null;
  da_lien_ket?: boolean;
  so_luong_san?: number;
  gia_thap_nhat?: number;
  gia_cao_nhat?: number;
  khoang_cach_km?: number | null;
  tien_ich?: string;
  mo_ta?: string;
}

interface VietnamMapProps {
  coSoList: CoSoMapItem[];
  selectedCoSo: CoSoMapItem | null;
  onSelectCoSo: (coSo: CoSoMapItem) => void;
  focusCenter: [number, number];
  focusZoom?: number;
  userLocation: [number, number] | null;
  onLocateUser: () => void;
  isLocating?: boolean;
  isDarkMode?: boolean;
  className?: string;
}

/**
 * GIỚI HẠN BẢN ĐỒ THU HẸP NGHIÊM NGẶT TRONG PHẠM VI ĐẤT LIỀN VIỆT NAM:
 * - Kinh độ Đông tối đa dừng ở 109.55°E (Sát bờ biển Mũi Đôi - Phú Yên/Khánh Hòa).
 * - Kết hợp minZoom = 9 & maxBoundsViscosity = 1.0 đảm bảo trên mọi độ phân giải màn hình,
 *   khách hàng tuyệt đối KHÔNG thể thu nhỏ hoặc kéo bản đồ ra vùng biển chứa Hoàng Sa (~111.2°E) & Trường Sa (~111.9°E).
 */
const VIETNAM_MAINLAND_BOUNDS: [[number, number], [number, number]] = [
  [8.40, 102.10],  // Tây Nam (Cà Mau / Phú Quốc / Kiên Giang)
  [23.45, 109.55]  // Đông Bắc (Lũng Cú / Quảng Ninh / Duyên hải miền Trung)
];

export default function VietnamMap({
  coSoList,
  selectedCoSo,
  onSelectCoSo,
  focusCenter,
  focusZoom = 12,
  userLocation,
  onLocateUser,
  isLocating = false,
  isDarkMode = true,
  className = 'w-full h-full'
}: VietnamMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const prevCenterRef = useRef<string>('');

  // 1. Khởi tạo bản đồ Leaflet 1 lần duy nhất
  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      if (!containerRef.current || mapRef.current) return;
      const L = await import('leaflet');
      if (!isMounted || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: focusCenter,
        zoom: focusZoom,
        minZoom: 9, // Khóa mức thu nhỏ tối thiểu = 9 để không bao giờ lộ các đảo xa
        maxZoom: 18,
        maxBounds: VIETNAM_MAINLAND_BOUNDS,
        maxBoundsViscosity: 1.0, // Cản 100% không cho kéo ra ngoài vùng đất liền VN
        zoomControl: false,
        attributionControl: false
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '',
        maxZoom: 19
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      setTimeout(() => {
        if (mapRef.current) mapRef.current.invalidateSize();
      }, 200);
    };

    init();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // 2. Di chuyển mượt mà khi chọn tỉnh/thành hoặc chọn cơ sở
  useEffect(() => {
    if (!mapRef.current) return;
    const key = `${focusCenter[0]}_${focusCenter[1]}_${focusZoom}`;
    if (prevCenterRef.current === key) return;
    prevCenterRef.current = key;

    // Đảm bảo tọa độ đích nằm gọn trong mainland bounds
    const clampedLat = Math.max(8.5, Math.min(23.3, focusCenter[0]));
    const clampedLng = Math.max(102.2, Math.min(109.45, focusCenter[1]));
    mapRef.current.flyTo([clampedLat, clampedLng], Math.max(9, focusZoom), {
      duration: 0.9
    });
  }, [focusCenter, focusZoom]);

  // 3. Vẽ lại markers khi danh sách cơ sở hoặc cơ sở đang chọn thay đổi
  useEffect(() => {
    const drawMarkers = async () => {
      if (!mapRef.current || !markersLayerRef.current) return;
      const L = await import('leaflet');
      markersLayerRef.current.clearLayers();

      coSoList.forEach((cs) => {
        if (!cs.vi_do || !cs.kinh_do) return;
        // Chặn mọi marker nằm ngoài giới hạn đất liền
        if (cs.vi_do < 8.4 || cs.vi_do > 23.45 || cs.kinh_do < 102.1 || cs.kinh_do > 109.55) return;

        const isVerified = Boolean(cs.da_lien_ket || cs.ma_chu_san);
        const isSelected = selectedCoSo?.id === cs.id;

        const bg = isSelected
          ? '#f59e0b' // Vàng nổi bật khi đang chọn
          : isVerified
            ? '#10b981' // Xanh ngọc cho Đối tác chính thức (Nhóm 1)
            : '#2563eb'; // Xanh dương cho Sân tham khảo (Nhóm 2)

        const borderColor = isSelected ? '#ffffff' : isVerified ? '#fde68a' : '#e2e8f0';
        const badgeHtml = isVerified
          ? `<span style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#fbbf24;color:#0f172a;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;">★</span>`
          : '';

        const iconHtml = isVerified
          ? `<img src="/logo-bird-icon.png" style="width:20px;height:20px;object-fit:contain;" alt="Sport247"/>`
          : `<span style="font-size:15px;line-height:1;">⚽</span>`;

        const customIcon = L.divIcon({
          className: 'vn-venue-marker',
          html: `
            <div style="position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;">
              <div style="position:relative;width:${isSelected ? '42px' : '34px'};height:${isSelected ? '42px' : '34px'};background:${bg};border:2.5px solid ${borderColor};border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,0.45);transition:all 0.2s;">
                ${iconHtml}
                ${badgeHtml}
              </div>
              <div style="background:${isSelected ? '#0f172a' : 'rgba(15,23,42,0.88)'};color:${isSelected ? '#fbbf24' : '#ffffff'};padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;white-space:nowrap;margin-top:3px;border:1px solid ${isSelected ? '#f59e0b' : 'rgba(255,255,255,0.2)'};box-shadow:0 2px 6px rgba(0,0,0,0.35);max-width:150px;overflow:hidden;text-overflow:ellipsis;">
                ${cs.ten_co_so}
              </div>
            </div>
          `,
          iconSize: [44, 58],
          iconAnchor: [22, 46]
        });

        const marker = L.marker([cs.vi_do, cs.kinh_do], {
          icon: customIcon,
          zIndexOffset: isSelected ? 1000 : isVerified ? 500 : 100
        });

        marker.on('click', () => {
          onSelectCoSo(cs);
        });

        marker.addTo(markersLayerRef.current);
      });
    };

    drawMarkers();
  }, [coSoList, selectedCoSo, onSelectCoSo]);

  // 4. Vẽ vị trí người dùng khi bật GPS
  useEffect(() => {
    const drawUser = async () => {
      if (!mapRef.current) return;
      const L = await import('leaflet');

      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
      if (!userLocation) return;

      const userIcon = L.divIcon({
        className: 'user-gps-marker',
        html: `
          <div style="position:relative;display:flex;align-items:center;justify-content:center;width:30px;height:30px;">
            <span style="position:absolute;width:28px;height:28px;background:rgba(59,130,246,0.4);border-radius:50%;animation:ping 1.5s infinite;"></span>
            <div style="width:14px;height:14px;background:#3b82f6;border:2.5px solid #fff;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.5);"></div>
          </div>
        `,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      userMarkerRef.current = L.marker(userLocation, { icon: userIcon, zIndexOffset: 2000 })
        .addTo(mapRef.current)
        .bindPopup('<b style="color:#2563eb;">📍 Vị trí hiện tại của bạn</b>');
    };

    drawUser();
  }, [userLocation]);

  return (
    <div className={`relative w-full h-full overflow-hidden select-none isolate [&_.leaflet-control-attribution]:!hidden ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        style={{ background: isDarkMode ? '#0f172a' : '#f1f5f9' }}
      />

      {/* Chú giải bản đồ góc trên trái */}
      <div className={`hidden sm:flex items-center gap-3 absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-md shadow-lg ${
        isDarkMode
          ? 'bg-slate-900/90 border-slate-700 text-slate-200'
          : 'bg-white/95 border-slate-200 text-slate-800'
      }`}>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 border border-amber-300 inline-block" />
          Đối tác Đặt Online
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-600 border border-white inline-block" />
          Sân tham khảo
        </span>
      </div>

      {/* Nút GPS góc trên phải */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={onLocateUser}
          disabled={isLocating}
          className={`px-3 py-2 rounded-xl text-xs font-black shadow-lg transition-all flex items-center gap-1.5 backdrop-blur-md cursor-pointer ${
            isDarkMode
              ? 'bg-slate-900/95 hover:bg-blue-600 text-white border border-slate-700'
              : 'bg-white/95 hover:bg-blue-600 text-slate-900 hover:text-white border border-slate-300'
          }`}
        >
          <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin text-blue-400' : 'text-blue-500'}`} />
          <span>{isLocating ? 'Đang định vị...' : 'Tìm quanh tôi (GPS)'}</span>
        </button>
      </div>
    </div>
  );
}
