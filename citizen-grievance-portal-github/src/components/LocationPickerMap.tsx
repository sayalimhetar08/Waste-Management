import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MapPin, AlertCircle, Loader2, Camera, Compass } from 'lucide-react';
import {
  GpsSessionTracker,
  reverseGeocode,
  getAccuracyBadgeMeta,
  formatCoordinates,
} from '../services/geoService';
import { LocationSource } from '../types';

interface LocationPickerMapProps {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  locationSource: LocationSource;
  onChange: (
    lat: number,
    lng: number,
    address: string,
    source: LocationSource,
    accuracyMeters: number | null
  ) => void;
  height?: string;
}

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  lat,
  lng,
  accuracyMeters,
  locationSource,
  onChange,
  height = '220px',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const manualRevisionRef = useRef<number>(0);
  const gpsTrackerRef = useRef<GpsSessionTracker | null>(null);

  const [isLocating, setIsLocating] = useState(false);
  const [improvingMeters, setImprovingMeters] = useState<number | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  const badgeMeta = getAccuracyBadgeMeta(accuracyMeters);

  const createCustomPin = () => {
    return L.divIcon({
      className: 'custom-leaflet-pin',
      html: `
        <div style="position: relative; width: 38px; height: 44px;">
          <svg viewBox="0 0 38 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 6px 8px rgba(3,105,161,0.35));">
            <defs>
              <radialGradient id="clayDropGrad" cx="35%" cy="28%" r="72%">
                <stop offset="0%" stop-color="#7DD3FC" />
                <stop offset="55%" stop-color="#38BDF8" />
                <stop offset="100%" stop-color="#0369A1" />
              </radialGradient>
            </defs>
            <path d="M19 0C8.5 0 0 8.5 0 19C0 30 19 44 19 44C19 44 38 30 38 19C38 8.5 29.5 0 19 0Z" fill="url(#clayDropGrad)"/>
            <circle cx="19" cy="18" r="8.5" fill="#FFFFFF"/>
            <circle cx="19" cy="18" r="4.5" fill="#0369A1"/>
          </svg>
        </div>
      `,
      iconSize: [38, 44],
      iconAnchor: [19, 44],
    });
  };

  // Debounced Nominatim reverse geocode on manual pin drag / map click
  const handleManualPositionChange = (newLat: number, newLng: number) => {
    const rev = ++manualRevisionRef.current;
    gpsTrackerRef.current?.cancelPendingLocks();
    setIsLocating(false);
    setImprovingMeters(null);
    setGeoError(null);
    // Immediately update coordinates & mark as manual so UI feels instant
    onChange(newLat, newLng, formatCoordinates(newLat, newLng), 'manual', null);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsReverseGeocoding(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const address = await reverseGeocode(newLat, newLng);
        if (manualRevisionRef.current !== rev) return;
        onChange(newLat, newLng, address, 'manual', null);
      } finally {
        if (manualRevisionRef.current === rev) {
          setIsReverseGeocoding(false);
        }
      }
    }, 600);
  };

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [lat, lng],
      zoom: 16,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: createCustomPin(),
      draggable: true,
    }).addTo(map);

    marker.on('dragend', (e) => {
      const position = e.target.getLatLng();
      handleManualPositionChange(position.lat, position.lng);
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      map.panTo(e.latlng);
      handleManualPositionChange(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = map;
    markerRef.current = marker;

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      gpsTrackerRef.current?.cancelPendingLocks();
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
  }, []);

  // Sync marker position and translucent accuracy circle when props change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const currentPos = marker.getLatLng();
    if (Math.abs(currentPos.lat - lat) > 0.00001 || Math.abs(currentPos.lng - lng) > 0.00001) {
      marker.setLatLng([lat, lng]);
      map.panTo([lat, lng]);
    }

    // Remove old accuracy circle
    if (circleRef.current) {
      circleRef.current.remove();
      circleRef.current = null;
    }

    // Draw translucent accuracy circle when accuracyMeters is present
    if (accuracyMeters != null && accuracyMeters > 0) {
      const circle = L.circle([lat, lng], {
        radius: accuracyMeters,
        color: badgeMeta.circleColor,
        weight: 2,
        opacity: 0.7,
        fillColor: badgeMeta.circleColor,
        fillOpacity: 0.16,
      }).addTo(map);
      circleRef.current = circle;

      // Fit zoom nicely if accuracy circle is wide
      if (accuracyMeters > 80) {
        map.fitBounds(circle.getBounds(), { padding: [24, 24], maxZoom: 17 });
      }
    }
  }, [lat, lng, accuracyMeters, badgeMeta.circleColor]);

  // "Use my current location" button handler
  const handleUseCurrentLocation = async () => {
    const rev = ++manualRevisionRef.current;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const tracker = gpsTrackerRef.current || new GpsSessionTracker();
    gpsTrackerRef.current = tracker;
    tracker.cancelPendingLocks();

    setIsLocating(true);
    setImprovingMeters(null);
    setGeoError(null);

    try {
      const locked = await tracker.lockBestReading((accMeters) => {
        if (manualRevisionRef.current !== rev) return;
        setImprovingMeters(accMeters);
      });

      if (manualRevisionRef.current !== rev) return;

      if (mapInstanceRef.current && markerRef.current) {
        mapInstanceRef.current.setView([locked.lat, locked.lng], 17);
        markerRef.current.setLatLng([locked.lat, locked.lng]);
      }

      setIsReverseGeocoding(true);
      const addr = await reverseGeocode(locked.lat, locked.lng);
      if (manualRevisionRef.current !== rev) return;
      setIsReverseGeocoding(false);

      onChange(locked.lat, locked.lng, addr, 'gps', locked.accuracyMeters);
    } catch (err: any) {
      if (err?.code === 'CANCELLED' || manualRevisionRef.current !== rev) {
        return;
      }
      setGeoError(
        err.message ||
          'Unable to get your current GPS location. Please turn on device GPS or drag the pin manually.'
      );
    } finally {
      if (manualRevisionRef.current === rev) {
        setIsLocating(false);
        setImprovingMeters(null);
        setIsReverseGeocoding(false);
      }
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Accuracy & Location Source Badges */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span
          className="clay-badge inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-extrabold"
          style={{ backgroundColor: badgeMeta.bg, color: badgeMeta.text }}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>{badgeMeta.label}</span>
        </span>

        <span className="clay-badge bg-[#EAF6FF] text-[#0369A1] inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-extrabold">
          {locationSource === 'photo' ? (
            <>
              <Camera className="w-3 h-3" />
              <span>Photo EXIF</span>
            </>
          ) : locationSource === 'manual' ? (
            <>
              <MapPin className="w-3 h-3" />
              <span>Manual Pin</span>
            </>
          ) : (
            <>
              <Crosshair className="w-3 h-3" />
              <span>Device GPS</span>
            </>
          )}
        </span>
      </div>

      {/* Map inside Clay Pressed Frame */}
      <div className="relative isolate rounded-[20px] overflow-hidden shadow-clay-pressed p-1 bg-[#EAF6FF]">
        <div className="rounded-[16px] overflow-hidden relative">
          <div ref={mapContainerRef} style={{ height, width: '100%' }} />

          <div className="clay-badge absolute bottom-2.5 left-2.5 z-[400] bg-white/95 text-[#173B57] px-2.5 py-1 text-[10px] font-bold flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#0369A1]" />
            <span>Drag pin or tap map</span>
            {isReverseGeocoding && (
              <Loader2 className="w-2.5 h-2.5 animate-spin ml-1 text-[#0369A1]" />
            )}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleUseCurrentLocation}
        disabled={isLocating}
        className="clay-button-secondary w-full min-h-[48px] px-4 flex items-center justify-center gap-2 text-xs font-extrabold text-[#0369A1]"
        title="Use my current location"
      >
        {isLocating ? (
          <Loader2 className="w-4 h-4 animate-spin text-[#0369A1]" />
        ) : (
          <Crosshair className="w-4 h-4 text-[#0369A1]" />
        )}
        <span>Use my current location</span>
      </button>

      {isLocating && (
        <div className="p-2.5 bg-[#BAE6FD] text-[#0C4A6E] rounded-2xl text-xs flex items-center gap-2 font-bold shadow-clay-badge">
          <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
          <span>
            {improvingMeters != null
              ? `Improving location accuracy… ±${improvingMeters} m`
              : 'Waiting for high-accuracy GPS fix… (Make sure device GPS is ON)'}
          </span>
        </div>
      )}

      {geoError && (
        <div className="p-3 bg-[#FCD34D] text-[#78350F] rounded-2xl text-xs font-semibold flex items-start gap-2 shadow-clay-badge">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-extrabold block">{geoError}</span>
            <p className="text-[11px] font-medium">
              Tip: Turn on your phone's GPS/Location service, or drag the clay pin directly on the map above.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
