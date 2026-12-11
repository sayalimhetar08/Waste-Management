import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Complaint, ComplaintStatus, ISSUE_CATEGORIES } from '../types';
import { STATUS_CLAY_STYLES } from '../styles/clayTheme';

interface TransparencyMapProps {
  complaints: Complaint[];
  height?: string;
  onSelectComplaint?: (c: Complaint) => void;
  emptyMessage?: string;
}

export const TransparencyMap: React.FC<TransparencyMapProps> = ({
  complaints,
  height = '240px',
  onSelectComplaint,
  emptyMessage = 'No complaints yet — pins appear once filed',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const getPinPalette = (status: ComplaintStatus) => {
    switch (status) {
      case 'Resolved':
        return { light: '#BBF7D0', main: '#86EFAC', dark: '#15803D', badgeBg: '#86EFAC', badgeText: '#14532D' };
      case 'In Progress':
        return { light: '#BAE6FD', main: '#7DD3FC', dark: '#0369A1', badgeBg: '#7DD3FC', badgeText: '#0C4A6E' };
      case 'Submitted':
      case 'Assigned':
      default:
        return { light: '#FEF3C7', main: '#FCD34D', dark: '#B45309', badgeBg: '#FCD34D', badgeText: '#78350F' };
    }
  };

  // Small 3D clay drop pins in status colours
  const createClayDropPin = (status: ComplaintStatus, index: number) => {
    const pal = getPinPalette(status);
    const gradId = `clayStatusDrop_${status.replace(/\s+/g, '')}_${index}`;

    return L.divIcon({
      className: 'custom-transparency-pin',
      html: `
        <div style="position: relative; width: 32px; height: 38px; cursor: pointer;">
          <svg viewBox="0 0 34 40" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 5px 7px rgba(23,59,87,0.28));">
            <defs>
              <radialGradient id="${gradId}" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stop-color="${pal.light}" />
                <stop offset="55%" stop-color="${pal.main}" />
                <stop offset="100%" stop-color="${pal.dark}" />
              </radialGradient>
            </defs>
            <path d="M17 0C7.6 0 0 7.6 0 17C0 27 17 40 17 40C17 40 34 27 34 17C34 7.6 26.4 0 17 0Z" fill="url(#${gradId})"/>
            <circle cx="17" cy="16" r="7.5" fill="#FFFFFF"/>
            <circle cx="17" cy="16" r="4" fill="${pal.dark}"/>
          </svg>
        </div>
      `,
      iconSize: [32, 38],
      iconAnchor: [16, 38],
      popupAnchor: [0, -38],
    });
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const defaultCenter: [number, number] =
      complaints.length > 0 ? [complaints[0].lat, complaints[0].lng] : [28.6139, 77.2090];

    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 13,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = L.latLngBounds([]);

    complaints.forEach((c, idx) => {
      const marker = L.marker([c.lat, c.lng], {
        icon: createClayDropPin(c.status, idx),
      }).addTo(map);

      const label = ISSUE_CATEGORIES[c.type]?.label || c.type;
      const statusStyle = STATUS_CLAY_STYLES[c.status] || STATUS_CLAY_STYLES.Pending;

      const popupHtml = `
        <div style="font-family: 'Nunito', sans-serif; font-size: 11px; max-width: 175px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong style="color: #0369A1; font-family: monospace;">${c.id}</strong>
            <span style="font-size: 9px; font-weight: 800; padding: 2px 7px; border-radius: 9999px; background: ${statusStyle.bg}; color: ${statusStyle.text};">${c.status}</span>
          </div>
          <img src="${c.photoUrl}" style="width: 100%; height: 75px; object-fit: cover; border-radius: 10px; margin-bottom: 4px;" />
          <div style="font-weight: 800; color: #173B57; margin-bottom: 2px;">${label}</div>
          <div style="color: #4F7592; font-size: 10px; line-height: 1.25;">${c.address}</div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      if (onSelectComplaint) {
        marker.on('click', () => onSelectComplaint(c));
      }

      bounds.extend([c.lat, c.lng]);
      markersRef.current.push(marker);
    });

    if (complaints.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 });
    }
  }, [complaints, onSelectComplaint]);

  return (
    <div className="clay-card p-2">
      <div className="relative isolate rounded-[18px] overflow-hidden shadow-clay-pressed">
        <div ref={mapContainerRef} style={{ height, width: '100%' }} />

        {/* Status Pin Legend */}
        <div className="clay-card absolute top-2.5 left-2.5 z-[400] bg-white/95 px-2.5 py-1.5 rounded-2xl text-[10px] space-y-1">
          <span className="font-extrabold text-[#173B57] block">Pins by Status:</span>
          <div className="flex flex-wrap gap-2">
            <span className="flex items-center gap-1 font-bold text-[#78350F]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FCD34D] shadow-xs" /> Pending
            </span>
            <span className="flex items-center gap-1 font-bold text-[#0C4A6E]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#7DD3FC] shadow-xs" /> In Progress
            </span>
            <span className="flex items-center gap-1 font-bold text-[#14532D]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#86EFAC] shadow-xs" /> Resolved
            </span>
          </div>
        </div>

        {complaints.length === 0 && (
          <div className="clay-badge absolute bottom-2.5 left-1/2 -translate-x-1/2 z-[400] bg-white/95 px-3 py-1.5 text-[11px] text-[#4F7592] font-bold pointer-events-none whitespace-nowrap">
            {emptyMessage}
          </div>
        )}
      </div>
    </div>
  );
};
