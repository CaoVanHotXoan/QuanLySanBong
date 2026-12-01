"use client";

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Navigation, MapPin, LocateFixed, Compass } from 'lucide-react';

export interface CoSoItem {
  id: number;
  ten_co_so: string;
  dia_chi: string;
  quan_huyen?: string;
  tinh_thanh?: string;
  kinh_do?: number;
  vi_do?: number;
  so_dien_thoai?: string;
  hinh_anh?: string;
  so_luong_san?: number;
  gia_thap_nhat?: number;
  gia_cao_nhat?: number;
  khoang_cach_km?: number;
  tien_ich?: string;
}

interface DongNaiMapProps {
  linkMap?: string;
  className?: string;
  isDarkMode?: boolean;
  diaChi?: string;
  tenTrungTam?: string;
  coSoList?: CoSoItem[];
  selectedCoSoId?: number | null;
  onSelectCoSo?: (coSo: CoSoItem) => void;
}

// Tọa độ giới hạn hành chính Tỉnh Đồng Nai
const DONG_NAI_BOUNDS: [[number, number], [number, number]] = [
  [10.55, 106.65], // Tây Nam
  [11.60, 107.75]  // Đông Bắc
];

const extractCoordinates = (url?: string | null): [number, number] => {
  if (!url) return [10.9632, 106.8125]; // Mặc định: Sport247 Lạc Hồng (Biên Hòa)
  try {
    const matchPb = url.match(/!2d([0-9.]+)!3d([0-9.]+)/);
    if (matchPb) return [parseFloat(matchPb[2]), parseFloat(matchPb[1])];
    const matchAt = url.match(/@([0-9.]+),([0-9.]+)/);
    if (matchAt) return [parseFloat(matchAt[1]), parseFloat(matchAt[2])];
    const matchQ = url.match(/q=([0-9.]+),([0-9.]+)/);
    if (matchQ) return [parseFloat(matchQ[1]), parseFloat(matchQ[2])];
  } catch (_e) {}
  return [10.9632, 106.8125];
};

export default function DongNaiMap({
  linkMap,
  className = "w-full h-full",
  isDarkMode = true,
  diaChi = "Số 10 Huỳnh Văn Nghệ, P. Bửu Long, TP. Biên Hòa, Đồng Nai",
  tenTrungTam = "Sân Thể Thao Sport247 - Lạc Hồng",
  coSoList,
  selectedCoSoId,
  onSelectCoSo
}: DongNaiMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const [coords, setCoords] = useState<[number, number]>([10.9632, 106.8125]);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    const extracted = extractCoordinates(linkMap);
    setCoords(extracted);
  }, [linkMap]);

  useEffect(() => {
    let isMounted = true;

    const initMap = async () => {
      if (!mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      try {
        const L = await import('leaflet');
        if (!isMounted || !mapContainerRef.current) return;

        const defaultCenter = (coSoList && coSoList.length > 0 && coSoList[0].vi_do && coSoList[0].kinh_do)
          ? [coSoList[0].vi_do, coSoList[0].kinh_do] as [number, number]
          : coords;

        const map = L.map(mapContainerRef.current, {
          center: defaultCenter,
          zoom: 13,
          minZoom: 10,
          maxZoom: 18,
          maxBounds: DONG_NAI_BOUNDS,
          maxBoundsViscosity: 1.0,
          zoomControl: false,
          attributionControl: false
        });

        L.control.zoom({ position: 'bottomright' }).addTo(map);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '',
          maxZoom: 19
        }).addTo(map);

        // Icon chim Lạc / Cơ sở thể thao cao cấp
        const createFacilityIcon = (isSelected: boolean, tenCoSo: string) => {
          return L.divIcon({
            className: 'custom-facility-marker',
            html: `
              <div style="position: relative; display: flex; flex-direction: column; align-items: center; cursor: pointer;">
                <div style="position: relative; width: ${isSelected ? '44px' : '38px'}; height: ${isSelected ? '44px' : '38px'}; background: ${isSelected ? '#e0b341' : '#274F9D'}; border: 2.5px solid ${isSelected ? '#ffffff' : '#e0b341'}; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.5); transition: all 0.2s;">
                  <img src="/logo-bird-icon.png" style="width: 24px; height: 24px; object-fit: contain;" alt="Sport247" />
                </div>
                <div style="background: rgba(15, 23, 42, 0.9); color: #fff; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 800; white-space: nowrap; margin-top: 4px; border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 2px 6px rgba(0,0,0,0.4); max-width: 140px; overflow: hidden; text-overflow: ellipsis;">
                  ${tenCoSo}
                </div>
              </div>
            `,
            iconSize: [44, 60],
            iconAnchor: [22, 50],
            popupAnchor: [0, -45]
          });
        };

        // Nếu có danh sách cơ sở coSoList: Vẽ Marker cho từng cơ sở
        if (coSoList && coSoList.length > 0) {
          coSoList.forEach((cs) => {
            if (!cs.vi_do || !cs.kinh_do) return;
            const isSelected = selectedCoSoId === cs.id;
            const marker = L.marker([cs.vi_do, cs.kinh_do], {
              icon: createFacilityIcon(isSelected, cs.ten_co_so),
              zIndexOffset: isSelected ? 1000 : 100
            }).addTo(map);

            const directUrl = `https://www.google.com/maps/dir/?api=1&destination=${cs.vi_do},${cs.kinh_do}`;
            const popupContent = `
              <div style="text-align: left; font-family: system-ui, sans-serif; padding: 6px; min-width: 220px; color: #0f172a;">
                <div style="font-weight: 900; font-size: 13px; color: #1e3a8a; margin-bottom: 2px;">${cs.ten_co_so}</div>
                <div style="font-size: 11px; color: #475569; margin-bottom: 4px;">📍 ${cs.dia_chi}</div>
                ${cs.khoang_cach_km ? `<div style="font-size: 11px; color: #059669; font-weight: 700; margin-bottom: 6px;">⚡ Cách bạn: ${cs.khoang_cach_km} km</div>` : ''}
                <div style="font-size: 11px; color: #64748b; margin-bottom: 8px;">🏟️ Quy mô: <b>${cs.so_luong_san || 12} sân</b> • Hotline: <b>${cs.so_dien_thoai || '0816344504'}</b></div>
                <div style="display: flex; gap: 6px; margin-top: 6px;">
                  <a href="${directUrl}" target="_blank" rel="noreferrer" 
                     style="flex: 1; text-align: center; padding: 6px 10px; background: #274F9D; color: #ffffff; border-radius: 8px; font-size: 11px; font-weight: 700; text-decoration: none;">
                    Chỉ đường ↗
                  </a>
                </div>
              </div>
            `;
            marker.bindPopup(popupContent);

            if (isSelected) {
              marker.openPopup();
            }
          });
        } else {
          // Marker đơn bản đồ mặc định
          const marker = L.marker(coords, {
            icon: createFacilityIcon(true, tenTrungTam)
          }).addTo(map);

          const directUrl = linkMap && linkMap.startsWith('http') 
            ? linkMap 
            : `https://www.google.com/maps/dir/?api=1&destination=${coords[0]},${coords[1]}`;

          const popupContent = `
            <div style="text-align: center; font-family: system-ui, sans-serif; padding: 6px; min-width: 180px;">
              <div style="font-weight: 800; font-size: 13px; color: #274F9D; margin-bottom: 2px;">${tenTrungTam}</div>
              <div style="font-size: 11px; color: #475569; margin-bottom: 8px;">${diaChi}</div>
              <a href="${directUrl}" target="_blank" rel="noreferrer" 
                 style="display: inline-block; padding: 5px 12px; background: #274F9D; color: #ffffff; border-radius: 8px; font-size: 11px; font-weight: 700; text-decoration: none;">
                Chỉ đường trên Google Maps ↗
              </a>
            </div>
          `;
          marker.bindPopup(popupContent);
        }

        mapInstanceRef.current = map;

        setTimeout(() => {
          if (mapInstanceRef.current) {
            mapInstanceRef.current.invalidateSize();
          }
        }, 200);
      } catch (err) {
        console.error('Lỗi khởi tạo bản đồ Đồng Nai:', err);
      }
    };

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [coords, tenTrungTam, diaChi, coSoList, selectedCoSoId]);

  // Tìm vị trí của khách hàng bằng GPS (HTML5 Geolocation)
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      alert('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setIsLocating(false);
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        setUserLocation([userLat, userLng]);

        if (mapInstanceRef.current) {
          const L = await import('leaflet');

          // Xóa marker vị trí cũ nếu có
          if (userMarkerRef.current) {
            userMarkerRef.current.remove();
          }

          const userIcon = L.divIcon({
            className: 'user-gps-marker',
            html: `
              <div style="position: relative; display: flex; align-items: center; justify-content: center; width: 30px; height: 30px;">
                <span style="position: absolute; width: 26px; height: 26px; background: rgba(59, 130, 246, 0.4); border-radius: 50%; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>
                <div style="width: 14px; height: 14px; background: #3b82f6; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 6px rgba(0,0,0,0.5);"></div>
              </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          });

          const userMarker = L.marker([userLat, userLng], { icon: userIcon, zIndexOffset: 2000 })
            .addTo(mapInstanceRef.current)
            .bindPopup('<b style="color: #3b82f6;">📍 Vị trí hiện tại của bạn</b>')
            .openPopup();

          userMarkerRef.current = userMarker;
          mapInstanceRef.current.flyTo([userLat, userLng], 14, { duration: 1.2 });
        }
      },
      (err) => {
        setIsLocating(false);
        console.warn('Không thể lấy vị trí GPS:', err.message);
        alert('Vui lòng cấp quyền truy cập vị trí để tự động định vị sân gần bạn nhất.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleResetToField = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo(coords, 14, { duration: 1 });
    }
  };

  return (
    <div className={`relative w-full h-full overflow-hidden select-none isolate [&_.leaflet-control-attribution]:!hidden ${className}`}>
      {/* Vùng chứa bản đồ Leaflet */}
      <div 
        ref={mapContainerRef} 
        className="w-full h-full z-0" 
        style={{ background: isDarkMode ? '#0f172a' : '#f8fafc' }}
      />

      {/* Các nút tiện ích trên bản đồ */}
      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
        {/* Nút Định vị GPS của khách */}
        <button
          type="button"
          onClick={handleLocateUser}
          disabled={isLocating}
          title="Định vị vị trí của bạn để tìm sân gần nhất"
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black shadow-md transition-all flex items-center gap-1.5 backdrop-blur-md cursor-pointer ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-blue-600 text-white border border-slate-700 hover:border-blue-500'
              : 'bg-white hover:bg-blue-600 text-slate-900 hover:text-white border border-slate-300 hover:border-blue-500 shadow-sm'
          }`}
        >
          <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-blue-400' : 'text-blue-500'}`} />
          <span>{isLocating ? 'Đang dò vị trí...' : 'Gần tôi'}</span>
        </button>

        {/* Nút trở về vị trí cơ sở */}
        <button
          type="button"
          onClick={handleResetToField}
          title="Đưa bản đồ về vị trí cơ sở"
          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold shadow-md transition-all flex items-center gap-1.5 backdrop-blur-md cursor-pointer ${
            isDarkMode
              ? 'bg-slate-900/90 hover:bg-emerald-600 text-white border border-slate-700 hover:border-emerald-500'
              : 'bg-white hover:bg-emerald-600 text-slate-900 hover:text-white border border-slate-300 hover:border-emerald-500 shadow-sm'
          }`}
        >
          <Navigation className="w-3.5 h-3.5 text-emerald-400" />
          <span>Cơ sở</span>
        </button>
      </div>
    </div>
  );
}
