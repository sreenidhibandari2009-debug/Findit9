import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { FoundItem, HandoverPoint, LostReport } from '../types';
import { CAMPUS_CENTER, findNearestZone, googleMapsDirectionsUrl } from '../utils/geo';

interface CampusMapProps {
  lostReports?: LostReport[];
  foundItems?: FoundItem[];
  handoverPoints?: HandoverPoint[];
  showHeatmap?: boolean;
  selectable?: boolean;
  selectedPin?: { lat: number; lng: number; zoneName: string };
  onSelectLocation?: (loc: { lat: number; lng: number; zoneName: string }) => void;
  heightClass?: string;
}

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'findit-map-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:26px;height:26px;border-radius:9999px;background:${color};border:2.5px solid #ffffff;box-shadow:0 3px 10px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:11px;font-family:sans-serif;">${label}</div>
    </div>`,
    iconSize: [26, 26],
    iconAnchor: [0, 0],
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const CampusMap: React.FC<CampusMapProps> = ({
  lostReports = [],
  foundItems = [],
  handoverPoints = [],
  showHeatmap = false,
  selectable = false,
  selectedPin,
  onSelectLocation,
  heightClass = 'h-[420px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const center: [number, number] = selectedPin
      ? [selectedPin.lat, selectedPin.lng]
      : CAMPUS_CENTER;

    const map = L.map(containerRef.current, {
      center,
      zoom: 16,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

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
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (!selectable || !onSelectLocation) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      const zoneName = findNearestZone(lat, lng);
      onSelectLocation({ lat, lng, zoneName });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [selectable, onSelectLocation]);

  useEffect(() => {
    const group = layerGroupRef.current;
    const map = mapRef.current;
    if (!group || !map) return;

    group.clearLayers();

    if (showHeatmap) {
      // Cluster hotspot heat circles by density around lost coordinates
      for (const item of lostReports) {
        L.circle([item.location.lat, item.location.lng], {
          radius: 75,
          color: 'transparent',
          fillColor: '#ef4444',
          fillOpacity: 0.22,
        }).addTo(group);
        L.circle([item.location.lat, item.location.lng], {
          radius: 36,
          color: 'transparent',
          fillColor: '#f97316',
          fillOpacity: 0.28,
        }).addTo(group);
      }
    }

    for (const lost of lostReports) {
      const marker = L.marker([lost.location.lat, lost.location.lng], {
        icon: createPinIcon('#dc2626', 'L'),
      });
      marker.bindPopup(
        `<div style="min-width:190px;font-size:12px;">
          <div style="font-weight:700;color:#dc2626;margin-bottom:2px;">LOST · ${escapeHtml(lost.status)}</div>
          <div style="font-weight:600;margin-bottom:3px;">${escapeHtml(lost.title)}</div>
          <div style="opacity:0.75;">${escapeHtml(lost.location.zoneName)} · ${escapeHtml(lost.alias)}</div>
        </div>`
      );
      marker.addTo(group);
    }

    for (const found of foundItems) {
      const marker = L.marker([found.location.lat, found.location.lng], {
        icon: createPinIcon('#16a34a', 'F'),
      });
      marker.bindPopup(
        `<div style="min-width:190px;font-size:12px;">
          <div style="font-weight:700;color:#16a34a;margin-bottom:2px;">FOUND · ${escapeHtml(found.status)}</div>
          <div style="font-weight:600;margin-bottom:3px;">${escapeHtml(found.title)}</div>
          <div style="opacity:0.75;">${escapeHtml(found.location.zoneName)} · ${escapeHtml(found.alias)}</div>
        </div>`
      );
      marker.addTo(group);
    }

    for (const hp of handoverPoints) {
      const marker = L.marker([hp.location.lat, hp.location.lng], {
        icon: createPinIcon('#2563eb', 'H'),
      });
      const dirsUrl = googleMapsDirectionsUrl(hp.location.lat, hp.location.lng);
      marker.bindPopup(
        `<div style="min-width:210px;font-size:12px;">
          <div style="font-weight:700;color:#2563eb;margin-bottom:2px;">HANDOVER · ${escapeHtml(hp.type)}</div>
          <div style="font-weight:600;margin-bottom:3px;">${escapeHtml(hp.name)}</div>
          <div style="opacity:0.8;margin-bottom:6px;">Hours: ${escapeHtml(hp.hours)}</div>
          <a href="${dirsUrl}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;font-weight:600;text-decoration:underline;">Open in Google Maps</a>
        </div>`
      );
      marker.addTo(group);
    }

    if (selectable && selectedPin) {
      const selMarker = L.marker([selectedPin.lat, selectedPin.lng], {
        icon: createPinIcon('#0f172a', '★'),
      });
      selMarker.bindPopup(
        `<div style="font-size:12px;"><strong>Selected Pin</strong><br/>${escapeHtml(selectedPin.zoneName)}</div>`
      );
      selMarker.addTo(group);
    }
  }, [lostReports, foundItems, handoverPoints, showHeatmap, selectable, selectedPin]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 text-xs bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" aria-hidden="true" />
            <span>Lost ({lostReports.length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>Found ({foundItems.length})</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600" aria-hidden="true" />
            <span>Handover Points ({handoverPoints.length})</span>
          </span>
        </div>
        {selectable && (
          <span className="text-slate-500 dark:text-slate-400">
            Click anywhere on map to drop pin
          </span>
        )}
      </div>
    </div>
  );
};
