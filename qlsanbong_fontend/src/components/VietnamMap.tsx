"use client";

import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, Map, RotateCcw, Satellite } from 'lucide-react';
import type { TileLayer as LeafletTileLayer } from 'leaflet';

type MapBaseLayer = 'DEFAULT' | 'SATELLITE';

const MAP_TILE_URLS: Record<MapBaseLayer, string> = {
  DEFAULT: 'https://mt{s}.google.com/vt/lyrs=m&hl=vi&x={x}&y={y}&z={z}',
  SATELLITE: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
};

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

export interface VungMienCluster {
  vung_mien: string;
  vi_do: number;
  kinh_do: number;
  so_co_so: number;
  so_doi_tac: number;
}

export interface TinhThanhCluster {
  id: number;
  ten_tinh: string;
  ten_ngan: string;
  vung_mien: string;
  vi_do: number;
  kinh_do: number;
  so_co_so_trong_tinh: number;
  so_doi_tac: number;
}

interface VietnamMapProps {
  coSoList: CoSoMapItem[];
  vungMienList: VungMienCluster[];
  tinhThanhList: TinhThanhCluster[];
  selectedCoSo: CoSoMapItem | null;
  onSelectCoSo: (coSo: CoSoMapItem) => void;
  onSelectRegion?: (vungMien: string) => void;
  onSelectProvince?: (tinh: TinhThanhCluster) => void;
  onResetOverview?: () => void;
  focusCenter: [number, number];
  focusZoom?: number;
  focusTrigger?: number;
  userLocation: [number, number] | null;
  onLocateUser: () => void;
  isLocating?: boolean;
  isDarkMode?: boolean;
  className?: string;
}

/**
 * GIỚI HẠN BẢN ĐỒ ĐẤT LIỀN VIỆT NAM:
 * - Bản đồ vẫn hiển thị nền các nước lân cận & vùng biển (gồm 2 quần đảo) nhưng LÀM MỜ hoàn toàn.
 * - Vùng làm mờ bên ngoài đường biên giới đất liền không thể phóng to hoặc thu nhỏ / kéo ra ngoài xem chi tiết.
 * - Mức zoom tổng quan thu nhỏ (~5.25 - 5.5) để thấy trọn vẹn cả Bắc - Trung - Nam trong một khung nhìn.
 */
const VIETNAM_MAINLAND_BOUNDS: [[number, number], [number, number]] = [
  [8.15, 102.00],
  [23.60, 109.65]
];

const WORLD_OUTER_RING: [number, number][] = [
  [-85, -180],
  [85, -180],
  [85, 180],
  [-85, 180]
];

// Đường bao đất liền Việt Nam (dùng để cắt sắc nét vùng Việt Nam & làm mờ toàn bộ phần bên ngoài)
const VIETNAM_MAINLAND_RING: [number, number][] = [
  [22.40, 102.15], // A Pa Chải - Điện Biên
  [22.80, 103.50], // Lai Châu / Lào Cai
  [23.38, 105.32], // Lũng Cú - Hà Giang
  [22.98, 106.68], // Cao Bằng
  [21.85, 107.10], // Lạng Sơn
  [21.52, 108.05], // Móng Cái - Quảng Ninh
  [20.86, 106.92], // Hải Phòng - Cát Bà
  [20.20, 106.56], // Thái Bình / Nam Định
  [19.78, 105.92], // Thanh Hóa
  [18.80, 105.78], // Nghệ An - Cửa Lò
  [18.08, 106.42], // Hà Tĩnh - Vũng Áng
  [17.46, 106.65], // Quảng Bình - Đồng Hới
  [16.82, 107.18], // Quảng Trị
  [16.46, 107.72], // Thừa Thiên Huế
  [16.10, 108.32], // Đà Nẵng - Sơn Trà
  [15.42, 108.78], // Quảng Nam / Quảng Ngãi
  [13.78, 109.26], // Quy Nhơn - Bình Định
  [12.88, 109.45], // Mũi Điện - Phú Yên (cực Đông đất liền)
  [12.24, 109.23], // Nha Trang - Khánh Hòa
  [11.56, 109.18], // Phan Rang - Ninh Thuận
  [10.92, 108.32], // Phan Thiết / Mũi Né
  [10.35, 107.12], // Vũng Tàu
  [10.12, 106.76], // Bến Tre
  [9.52, 106.28],  // Trà Vinh / Sóc Trăng
  [9.18, 105.74],  // Bạc Liêu
  [8.56, 104.84],  // Đất Mũi - Cà Mau
  [9.28, 104.80],  // Kiên Giang (tây)
  [10.38, 104.48], // Hà Tiên
  [10.72, 105.08], // An Giang - Châu Đốc
  [11.06, 105.82], // Long An
  [11.58, 105.88], // Tây Ninh
  [12.18, 106.52], // Bình Phước
  [12.88, 107.48], // Đắk Lắk / Đắk Nông
  [14.42, 107.56], // Gia Lai / Kon Tum
  [15.88, 107.28], // Quảng Nam (biên giới Tây)
  [16.65, 106.58], // Lao Bảo - Quảng Trị
  [17.95, 105.68], // Tây Quảng Bình / Hà Tĩnh
  [19.25, 104.12], // Tây Nghệ An
  [20.42, 104.45], // Tây Thanh Hóa / Sơn La
  [21.38, 103.05], // Điện Biên Phủ
  [22.40, 102.15]
];

// Kiểm tra tọa độ có nằm bên trong đất liền Việt Nam hay đang ở vùng làm mờ bên ngoài
function isPointInsideVietnam(lat: number, lng: number): boolean {
  let inside = false;
  for (let i = 0, j = VIETNAM_MAINLAND_RING.length - 1; i < VIETNAM_MAINLAND_RING.length; j = i++) {
    const xi = VIETNAM_MAINLAND_RING[i][1];
    const yi = VIETNAM_MAINLAND_RING[i][0];
    const xj = VIETNAM_MAINLAND_RING[j][1];
    const yj = VIETNAM_MAINLAND_RING[j][0];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function getSportIcon(loaiSan?: string): string {
  const s = (loaiSan || '').toLowerCase();
  if (s.includes('cầu lông') || s.includes('cau long')) return '🏸';
  if (s.includes('pickleball')) return '🏓';
  if (s.includes('tennis') || s.includes('quần vợt')) return '🎾';
  if (s.includes('bóng rổ') || s.includes('bong ro')) return '🏀';
  if (s.includes('bóng chuyền') || s.includes('bong chuyen')) return '🏐';
  if (s.includes('bóng bàn') || s.includes('bong ban')) return '🏓';
  if (s.includes('bóng đá') || s.includes('bong da') || !s) return '⚽';
  return '🏟️';
}

function getSportPinColor(loaiSan?: string): string {
  const s = (loaiSan || '').toLowerCase();
  if (s.includes('cầu lông') || s.includes('cau long')) return '#2563eb';
  if (s.includes('pickleball')) return '#0891b2';
  if (s.includes('tennis') || s.includes('quần vợt')) return '#ea580c';
  if (s.includes('bóng rổ') || s.includes('bong ro')) return '#d97706';
  if (s.includes('bóng chuyền') || s.includes('bong chuyen')) return '#dc2626';
  if (s.includes('bóng đá') || s.includes('bong da') || !s) return '#16a34a';
  return '#059669';
}

export default function VietnamMap({
  coSoList,
  vungMienList,
  tinhThanhList,
  selectedCoSo,
  onSelectCoSo,
  onSelectRegion,
  onSelectProvince,
  onResetOverview,
  focusCenter,
  focusZoom = 5.5,
  focusTrigger = 0,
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
  const maskPolygonRef = useRef<any>(null);
  const crispTilePaneRef = useRef<HTMLElement | null>(null);
  const blurredBasePaneRef = useRef<HTMLElement | null>(null);
  const crispTileLayerRef = useRef<LeafletTileLayer | null>(null);
  const blurredTileLayerRef = useRef<LeafletTileLayer | null>(null);
  const baseLayerModeRef = useRef<MapBaseLayer>('DEFAULT');
  const updateVietnamClipPathRef = useRef<(() => void) | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(focusZoom);
  const [baseLayerMode, setBaseLayerMode] = useState<MapBaseLayer>('DEFAULT');
  const lastFocusTriggerRef = useRef<number>(-1);

  // 1. Khởi tạo bản đồ Leaflet với 2 lớp nền:
  //    - Lớp nền dưới: Hiển thị đầy đủ bản đồ các nước & vùng biển xung quanh nhưng LÀM MỜ + GIẢM MÀU.
  //    - Lớp trên (vnCrispPane): Cắt clip-path theo đúng ranh giới đất liền Việt Nam -> Sắc nét 100%.
  useEffect(() => {
    let isMounted = true;
    let wheelCleanup: (() => void) | null = null;

    const init = async () => {
      if (!containerRef.current || mapRef.current) return;
      const L = await import('leaflet');
      if (!isMounted || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: focusCenter,
        zoom: focusZoom,
        minZoom: 5,
        maxZoom: 18,
        zoomSnap: 0.25,
        zoomDelta: 0.5,
        zoomAnimation: false,
        maxBounds: VIETNAM_MAINLAND_BOUNDS,
        maxBoundsViscosity: 1.0,
        zoomControl: false,
        attributionControl: false
      });

      // Pane 1: Bản đồ nền các nước & biển xung quanh được làm mờ trực tiếp bằng CSS filter
      const blurredPane = map.createPane('blurredBasePane');
      blurredPane.style.zIndex = '150';
      blurredPane.style.filter = isDarkMode
        ? 'blur(5px) grayscale(65%) brightness(0.55)'
        : 'blur(5px) grayscale(55%) brightness(1.02)';
      blurredPane.style.opacity = '0.88';
      blurredBasePaneRef.current = blurredPane;

      // Pane 2: Bản đồ sắc nét, được cắt clip-path khớp 100% đất liền Việt Nam
      const crispPane = map.createPane('vnCrispPane');
      crispPane.style.zIndex = '220';
      crispTilePaneRef.current = crispPane;

      // Pane 3: Màn sương mờ nhẹ + đường viền xanh biên giới đất liền Việt Nam
      const maskPane = map.createPane('vnMaskPane');
      maskPane.style.zIndex = '350';
      maskPane.style.pointerEvents = 'none';

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // Lớp Tile làm mờ (nước ngoài & vùng biển ngoài đất liền)
      blurredTileLayerRef.current = L.tileLayer(MAP_TILE_URLS[baseLayerModeRef.current], {
        pane: 'blurredBasePane',
        subdomains: ['0', '1', '2', '3'],
        attribution: '',
        maxZoom: 20
      }).addTo(map);

      // Lớp Tile sắc nét (chỉ hiển thị trong đất liền Việt Nam)
      crispTileLayerRef.current = L.tileLayer(MAP_TILE_URLS[baseLayerModeRef.current], {
        pane: 'vnCrispPane',
        subdomains: ['0', '1', '2', '3'],
        attribution: '',
        maxZoom: 20
      }).addTo(map);

      // Vẽ lớp phủ mờ dịu nhẹ ngoài đất liền để nhìn vẫn thấy nền nhưng tách biệt rõ với Việt Nam
      maskPolygonRef.current = L.polygon([WORLD_OUTER_RING, VIETNAM_MAINLAND_RING], {
        pane: 'vnMaskPane',
        stroke: false,
        fillColor: isDarkMode ? '#091526' : '#e2edf5',
        fillOpacity: baseLayerModeRef.current === 'SATELLITE' ? 0 : isDarkMode ? 0.42 : 0.36,
        interactive: false
      }).addTo(map);

      // Hàm cập nhật clip-path theo tọa độ pixel chuẩn trên vnCrispPane
      const updateVietnamClipPath = () => {
        if (!mapRef.current || !crispTilePaneRef.current) return;
        if (baseLayerModeRef.current === 'SATELLITE') {
          crispTilePaneRef.current.style.clipPath = 'none';
          return;
        }
        const pts = VIETNAM_MAINLAND_RING.map(([lat, lng]) => {
          const p = mapRef.current.latLngToLayerPoint([lat, lng]);
          return `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;
        });
        crispTilePaneRef.current.style.clipPath = `polygon(${pts.join(', ')})`;
      };
      updateVietnamClipPathRef.current = updateVietnamClipPath;

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      // Thu nhỏ bản đồ vừa khít trọn vẹn Bắc - Trung - Nam ngay khi mở
      if (focusZoom <= 6) {
        map.fitBounds(
          [
            [8.45, 102.10],
            [23.45, 109.50]
          ],
          { paddingTopLeft: [16, 56], paddingBottomRight: [16, 20], maxZoom: 5.5 }
        );
      }

      updateVietnamClipPath();
      setCurrentZoom(map.getZoom());

      map.on('viewreset zoom zoomend resize moveend', () => {
        updateVietnamClipPath();
        if (mapRef.current) {
          setCurrentZoom(mapRef.current.getZoom());
        }
      });

      // Chặn âm thầm thao tác phóng to khi con trỏ nằm ở phần làm mờ bên ngoài đất liền Việt Nam
      const el = containerRef.current;
      const handleWheelCapture = (e: WheelEvent) => {
        if (!mapRef.current) return;
        const rect = el.getBoundingClientRect();
        const point = L.point(e.clientX - rect.left, e.clientY - rect.top);
        const latlng = mapRef.current.containerPointToLatLng(point);
        if (e.deltaY < 0 && !isPointInsideVietnam(latlng.lat, latlng.lng)) {
          e.preventDefault();
          e.stopPropagation();
        }
      };

      const handleDblClickCapture = (e: MouseEvent) => {
        if (!mapRef.current) return;
        const rect = el.getBoundingClientRect();
        const point = L.point(e.clientX - rect.left, e.clientY - rect.top);
        const latlng = mapRef.current.containerPointToLatLng(point);
        if (!isPointInsideVietnam(latlng.lat, latlng.lng)) {
          e.preventDefault();
          e.stopPropagation();
        }
      };

      el.addEventListener('wheel', handleWheelCapture, { capture: true, passive: false });
      el.addEventListener('dblclick', handleDblClickCapture, { capture: true });
      wheelCleanup = () => {
        el.removeEventListener('wheel', handleWheelCapture, { capture: true });
        el.removeEventListener('dblclick', handleDblClickCapture, { capture: true });
      };

      setTimeout(() => {
        if (mapRef.current) {
          mapRef.current.invalidateSize();
          updateVietnamClipPath();
        }
      }, 200);
    };

    init();

    return () => {
      isMounted = false;
      wheelCleanup?.();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      crispTileLayerRef.current = null;
      blurredTileLayerRef.current = null;
      updateVietnamClipPathRef.current = null;
    };
  }, []);

  useEffect(() => {
    baseLayerModeRef.current = baseLayerMode;
    const tileUrl = MAP_TILE_URLS[baseLayerMode];
    crispTileLayerRef.current?.setUrl(tileUrl);
    blurredTileLayerRef.current?.setUrl(tileUrl);
    updateVietnamClipPathRef.current?.();
    maskPolygonRef.current?.setStyle({
      fillColor: isDarkMode ? '#091526' : '#e2edf5',
      fillOpacity: baseLayerMode === 'SATELLITE' ? 0 : isDarkMode ? 0.42 : 0.36
    });
  }, [baseLayerMode, isDarkMode]);

  // Cập nhật phong cách lớp làm mờ khi đổi Dark / Light Mode
  useEffect(() => {
    if (blurredBasePaneRef.current) {
      blurredBasePaneRef.current.style.filter = isDarkMode
        ? 'blur(5px) grayscale(65%) brightness(0.55)'
        : 'blur(5px) grayscale(55%) brightness(1.02)';
    }
  }, [isDarkMode, baseLayerMode]);

  // 2. Di chuyển mượt mà khi chọn Miền, Tỉnh, Cơ sở hoặc đặt lại Toàn quốc
  useEffect(() => {
    if (!mapRef.current) return;
    if (lastFocusTriggerRef.current === focusTrigger) return;
    lastFocusTriggerRef.current = focusTrigger;

    if (focusZoom <= 6) {
      mapRef.current.fitBounds(
        [
          [8.45, 102.10],
          [23.45, 109.50]
        ],
        { paddingTopLeft: [16, 56], paddingBottomRight: [16, 20], maxZoom: 5.5, animate: true }
      );
      return;
    }

    const clampedLat = Math.max(8.5, Math.min(23.3, focusCenter[0]));
    const clampedLng = Math.max(102.2, Math.min(109.45, focusCenter[1]));
    mapRef.current.setView([clampedLat, clampedLng], Math.max(5.25, focusZoom), {
      animate: true
    });
  }, [focusCenter, focusZoom, focusTrigger]);

  // 3. Vẽ Marker 3 Cấp theo mức Zoom:
  //    - Zoom <= 6.25: 3 Cụm Miền (Miền Bắc, Miền Trung, Miền Nam)
  //    - Zoom > 6.25 và <= 9: Cụm Tỉnh/Thành phố kèm số sân
  //    - Zoom > 9: Địa điểm sân kèm icon môn thể thao tương ứng
  useEffect(() => {
    const drawMarkers = async () => {
      if (!mapRef.current || !markersLayerRef.current) return;
      const L = await import('leaflet');
      markersLayerRef.current.clearLayers();

      // CẤP 1: THU NHỎ TOÀN QUỐC -> 3 ĐỊA ĐIỂM BẮC - TRUNG - NAM
      if (currentZoom <= 6.25) {
        vungMienList.forEach((vm) => {
          const regionIcon = L.divIcon({
            className: 'vn-region-cluster',
            html: `
              <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translate(-50%,-50%);">
                <div style="width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,#059669,#047857);border:2.5px solid #ffffff;box-shadow:0 6px 18px rgba(0,0,0,0.45);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;">
                  <span style="font-size:15px;font-weight:900;line-height:1;">${vm.so_co_so}</span>
                  <span style="font-size:8.5px;font-weight:700;opacity:0.9;">sân</span>
                </div>
                <div style="margin-top:3px;background:rgba(15,23,42,0.92);color:#fff;padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:900;white-space:nowrap;border:1px solid rgba(16,185,129,0.7);box-shadow:0 2px 8px rgba(0,0,0,0.35);">
                  ${vm.vung_mien}
                </div>
              </div>
            `,
            iconSize: [0, 0],
            iconAnchor: [0, 0]
          });

          const marker = L.marker([vm.vi_do, vm.kinh_do], { icon: regionIcon, zIndexOffset: 700 });
          marker.on('click', () => {
            if (mapRef.current) {
              mapRef.current.setView([vm.vi_do, vm.kinh_do], 8, { animate: true });
            }
            onSelectRegion?.(vm.vung_mien);
          });
          marker.addTo(markersLayerRef.current);
        });
        return;
      }

      // CẤP 2: PHÓNG VÀO MIỀN (Zoom 6.5 - 9) -> CÁC TỈNH & SỐ SÂN TƯƠNG ỨNG
      if (currentZoom <= 9) {
        tinhThanhList
          .filter((t) => Number(t.so_co_so_trong_tinh || 0) > 0 && t.vi_do && t.kinh_do)
          .forEach((t) => {
            const hasPartner = Number(t.so_doi_tac || 0) > 0;
            const bg = hasPartner
              ? 'linear-gradient(135deg,#059669,#10b981)'
              : 'linear-gradient(135deg,#0284c7,#2563eb)';

            const provIcon = L.divIcon({
              className: 'vn-province-cluster',
              html: `
                <div style="display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translate(-50%,-50%);">
                  <div style="min-width:36px;height:36px;padding:0 8px;border-radius:999px;background:${bg};border:2.5px solid #ffffff;box-shadow:0 6px 14px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:12.5px;font-weight:900;">
                    ${t.so_co_so_trong_tinh}
                  </div>
                  <div style="margin-top:3px;background:rgba(15,23,42,0.9);color:#f8fafc;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;white-space:nowrap;border:1px solid rgba(255,255,255,0.22);box-shadow:0 2px 6px rgba(0,0,0,0.35);">
                    ${t.ten_ngan}
                  </div>
                </div>
              `,
              iconSize: [0, 0],
              iconAnchor: [0, 0]
            });

            const marker = L.marker([t.vi_do, t.kinh_do], {
              icon: provIcon,
              zIndexOffset: hasPartner ? 600 : 400
            });
            marker.on('click', () => {
              if (mapRef.current) {
                mapRef.current.setView([t.vi_do, t.kinh_do], 11, { animate: true });
              }
              onSelectProvince?.(t);
            });
            marker.addTo(markersLayerRef.current);
          });
        return;
      }

      // CẤP 3: PHÓNG CHI TIẾT VÀO TỈNH (Zoom > 9) -> GHIM GIỌT NƯỚC SẠCH ĐẸP + TOOLTIP KHI HOVER
      coSoList.forEach((cs) => {
        if (!cs.vi_do || !cs.kinh_do) return;
        if (cs.vi_do < 8.15 || cs.vi_do > 23.6 || cs.kinh_do < 102.0 || cs.kinh_do > 109.65) return;

        const isVerified = Boolean(cs.da_lien_ket || cs.ma_chu_san);
        const isSelected = selectedCoSo?.id === cs.id;

        const bg = isSelected ? '#f59e0b' : getSportPinColor(cs.loai_san_chinh);
        const pinSize = isSelected ? 40 : 32;
        const sportEmoji = getSportIcon(cs.loai_san_chinh);
        const starBadge = isVerified
          ? `<span style="position:absolute;top:-4px;right:-4px;width:14px;height:14px;border-radius:50%;background:#fbbf24;color:#0f172a;font-size:9px;font-weight:900;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.35);">★</span>`
          : '';

        const venueIcon = L.divIcon({
          className: 'vn-venue-marker',
          html: `
            <div style="position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;transform:translate(-50%,-100%);transition:transform 0.15s;">
              <div style="position:relative;width:${pinSize}px;height:${pinSize}px;background:${bg};border:2.5px solid #ffffff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;box-shadow:${isSelected ? '0 0 0 4px rgba(245,158,11,0.35), 0 8px 18px rgba(0,0,0,0.4)' : '0 4px 12px rgba(0,0,0,0.32)'};">
                <span style="transform:rotate(45deg);font-size:${isSelected ? '17px' : '14px'};line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.25));">${sportEmoji}</span>
              </div>
              ${starBadge}
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        });

        const marker = L.marker([cs.vi_do, cs.kinh_do], {
          icon: venueIcon,
          zIndexOffset: isSelected ? 1000 : isVerified ? 500 : 100
        });

        const safeName = String(cs.ten_co_so || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const safeSport = String(cs.loai_san_chinh || 'Thể thao').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        marker.bindTooltip(
          `<div style="font-family:system-ui,sans-serif;padding:2px 4px;">
            <div style="font-weight:800;font-size:12px;color:#0f172a;max-width:210px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeName}</div>
            <div style="font-size:10px;color:#475569;margin-top:1px;">${sportEmoji} ${safeSport}${isVerified ? ' • <span style="color:#059669;font-weight:700;">Đặt Online</span>' : ''}</div>
          </div>`,
          { direction: 'top', offset: [0, -34], opacity: 0.98 }
        );

        marker.on('click', () => {
          onSelectCoSo(cs);
        });

        marker.addTo(markersLayerRef.current);
      });
    };

    drawMarkers();
  }, [currentZoom, vungMienList, tinhThanhList, coSoList, selectedCoSo, onSelectCoSo, onSelectRegion, onSelectProvince]);

  // 4. Vẽ vị trí GPS người dùng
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

  const zoomTierLabel =
    currentZoom <= 6.25
      ? 'Toàn Quốc VN • 3 Miền Bắc – Trung – Nam'
      : currentZoom <= 9
        ? 'Cấp Tỉnh / Thành phố (Nhấn tỉnh để xem sân)'
        : 'Chi tiết cụm sân thể thao';

  return (
    <div className={`relative w-full h-full overflow-hidden select-none isolate [&_.leaflet-control-attribution]:!hidden ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full z-0"
        style={{ background: isDarkMode ? '#091526' : '#dce8f0' }}
      />

      {/* Góc dưới trái: Chú giải + Cấp hiển thị hiện tại */}
      <div className={`hidden sm:flex items-center gap-3 absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-full border text-[11px] font-bold backdrop-blur-md shadow-lg ${
        isDarkMode
          ? 'bg-slate-900/90 border-slate-700 text-slate-200'
          : 'bg-white/95 border-slate-200 text-slate-800'
      }`}>
        <span className="text-emerald-500 font-black">{zoomTierLabel}</span>
        <span className="opacity-30">|</span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          Đặt Online
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
          Tham khảo
        </span>
      </div>

      {/* Góc phải dưới ngay phía trên nút zoom: nút GPS chỉ hiện icon */}
      <div className="absolute bottom-[84px] right-[10px] z-10 flex flex-col gap-2">
        <button
          type="button"
          onClick={onLocateUser}
          disabled={isLocating}
          aria-label="Tìm sân gần vị trí của tôi"
          className={`w-[34px] h-[34px] rounded-lg shadow-lg flex items-center justify-center backdrop-blur-md cursor-pointer border transition-colors ${
            isDarkMode
              ? 'bg-slate-900/95 hover:bg-blue-600 text-white border-slate-700'
              : 'bg-white/95 hover:bg-blue-600 text-slate-900 hover:text-white border-slate-300'
          }`}
          title="Tìm sân gần vị trí của tôi"
        >
          <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin text-blue-400' : 'text-blue-500'}`} />
        </button>
      </div>
    </div>
  );
}
