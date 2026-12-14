import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { CoSoMapItem } from './VietnamMap';
import { getSportIcon } from './VietnamMap';

interface NearbyRadiusMapProps {
  center: [number, number];
  radiusKm: number;
  facilities: Array<CoSoMapItem & { distanceKm: number }>;
  outsideFacilities?: Array<CoSoMapItem & { distanceKm: number }>;
  selectedFacilityId?: number | null;
  onSelectFacility: (cs: CoSoMapItem) => void;
  isDarkMode?: boolean;
}

export default function NearbyRadiusMap({
  center,
  radiusKm,
  facilities,
  outsideFacilities = [],
  selectedFacilityId,
  onSelectFacility,
  isDarkMode = false,
}: NearbyRadiusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(12);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom: 12,
      minZoom: 10,
      maxZoom: 19,
      maxBoundsViscosity: 0.9,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      minZoom: 10,
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // 1. Vòng tròn bán kính tìm kiếm (khi radiusKm > 0)
    const circle = radiusKm > 0
      ? L.circle(center, {
          radius: radiusKm * 1000,
          color: '#1d4ed8',
          weight: 2,
          dashArray: '6, 6',
          fillColor: '#3b82f6',
          fillOpacity: 0.1,
        }).addTo(group)
      : null;

    // 2. Điểm vị trí người dùng (chấm đỏ có vòng sáng)
    const userIcon = L.divIcon({
      className: 'custom-user-pin',
      html: `<div style="position:relative;width:22px;height:22px;display:flex;align-items:center;justify-content:center;">
        <div style="position:absolute;width:22px;height:22px;border-radius:9999px;background:rgba(239,68,68,0.28);"></div>
        <div style="width:11px;height:11px;border-radius:9999px;background:#ef4444;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
      </div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    L.marker(center, { icon: userIcon, zIndexOffset: 1000 })
      .bindTooltip('Vị trí của bạn', { direction: 'top', offset: [0, -8] })
      .addTo(group);

    // 3. Marker các sân ngoài bán kính (hiển thị khi thu nhỏ bản đồ cấp tỉnh)
    outsideFacilities.forEach((cs) => {
      const lat = Number(cs.vi_do);
      const lng = Number(cs.kinh_do);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const isSelected = Number(selectedFacilityId) === Number(cs.id);
      const size = isSelected ? 32 : 24;
      const bg = isSelected ? '#059669' : '#64748b';

      const icon = L.divIcon({
        className: 'custom-facility-pin-outside',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${isSelected ? 14 : 11}px;border:2px solid #ffffff;opacity:0.85;box-shadow:0 2px 6px rgba(15,23,42,0.25);cursor:pointer;">
          ${getSportIcon(cs.loai_san_chinh)}
        </div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([lat, lng], { icon, zIndexOffset: isSelected ? 850 : 200 });
      marker.bindTooltip(
        `<div style="font-weight:700;font-size:12px;">${cs.ten_co_so}</div><div style="font-size:11px;color:#64748b;">Cách ${cs.distanceKm < 1 ? `${Math.round(cs.distanceKm * 1000)} m` : `${cs.distanceKm.toFixed(1)} km`} (Ngoài ${radiusKm} km)</div>`,
        { direction: 'top', offset: [0, -8] }
      );
      marker.on('click', () => {
        onSelectFacility(cs);
        marker.openTooltip();
      });
      marker.addTo(group);
      if (isSelected) {
        setTimeout(() => marker.openTooltip(), 50);
      }
    });

    // 4. Marker các sân trong bán kính
    facilities.forEach((cs) => {
      const lat = Number(cs.vi_do);
      const lng = Number(cs.kinh_do);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const isPartner = Boolean(cs.da_lien_ket || cs.ma_chu_san);
      const isSelected = Number(selectedFacilityId) === Number(cs.id);
      const bg = isSelected ? '#059669' : isPartner ? '#1d4ed8' : '#2563eb';
      const size = isSelected ? 36 : 30;

      const icon = L.divIcon({
        className: 'custom-facility-pin',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:${isSelected ? 16 : 14}px;border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.32);cursor:pointer;">
          ${getSportIcon(cs.loai_san_chinh)}
        </div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([lat, lng], { icon, zIndexOffset: isSelected ? 900 : 500 });
      marker.bindTooltip(
        `<div style="font-weight:700;font-size:12px;">${cs.ten_co_so}</div><div style="font-size:11px;color:#059669;">Cách ${cs.distanceKm < 1 ? `${Math.round(cs.distanceKm * 1000)} m` : `${cs.distanceKm.toFixed(1)} km`}</div>`,
        { direction: 'top', offset: [0, -10] }
      );
      marker.on('click', () => {
        onSelectFacility(cs);
        marker.openTooltip();
      });
      marker.addTo(group);
      if (isSelected) {
        setTimeout(() => marker.openTooltip(), 50);
      }
    });

    const provinceBounds = L.latLngBounds(
      [center[0] - 0.65, center[1] - 0.75],
      [center[0] + 0.65, center[1] + 0.75]
    );
    map.setMaxBounds(provinceBounds);

    try {
      if (circle) {
        map.fitBounds(circle.getBounds(), { padding: [24, 24], animate: true, maxZoom: 15 });
      } else {
        map.setView(center, 10, { animate: true });
      }
    } catch (_) {
      map.setView(center, 11);
    }
    setCurrentZoom(map.getZoom());
  }, [center, radiusKm, facilities, outsideFacilities, selectedFacilityId, onSelectFacility]);

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className={`w-full h-full ${isDarkMode ? 'brightness-90 contrast-105' : ''}`}
      />
      <div className="absolute top-3 right-3 z-[400] flex flex-col rounded-xl overflow-hidden shadow-md border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 font-black text-base cursor-pointer border-b border-slate-200"
          aria-label="Phóng to"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          disabled={currentZoom <= 10}
          className={`w-8 h-8 flex items-center justify-center font-black text-base ${
            currentZoom <= 10
              ? 'text-slate-300 cursor-not-allowed bg-slate-50'
              : 'text-slate-700 hover:bg-slate-100 cursor-pointer'
          }`}
          aria-label="Thu nhỏ"
          title="Thu nhỏ tối đa đến cấp tỉnh"
        >
          −
        </button>
      </div>
    </div>
  );
}
