import exifr from 'exifr';
import { LocationSource } from '../types';

export interface GpsReading {
  lat: number;
  lng: number;
  accuracyMeters: number;
  timestamp: number;
}

export interface LockedLocation {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  locationSource: LocationSource;
  capturedAt: number;
}

export type GeoErrorCode =
  | 'PERMISSION_DENIED'
  | 'TIMEOUT'
  | 'POSITION_UNAVAILABLE'
  | 'UNSUPPORTED'
  | 'CANCELLED';

export class GeoLocationError extends Error {
  public code: GeoErrorCode;

  constructor(code: GeoErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'GeoLocationError';
  }
}

export const GPS_WATCH_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 20000,
};

const MAX_READING_AGE_MS = 30000;
const HIGH_ACCURACY_THRESHOLD_M = 20;
const LOCK_MAX_WAIT_MS = 15000;

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

export interface AccuracyBadgeMeta {
  level: 'high' | 'medium' | 'low';
  label: string;
  bg: string;
  text: string;
  circleColor: string;
}

export function getAccuracyBadgeMeta(accuracyMeters: number | null | undefined): AccuracyBadgeMeta {
  if (accuracyMeters == null || !Number.isFinite(accuracyMeters)) {
    return {
      level: 'medium',
      label: 'Manual / Pin location',
      bg: '#BAE6FD',
      text: '#0369A1',
      circleColor: '#38BDF8',
    };
  }
  if (accuracyMeters <= 20) {
    return {
      level: 'high',
      label: `High accuracy (±${Math.round(accuracyMeters)} m)`,
      bg: '#86EFAC',
      text: '#14532D',
      circleColor: '#16A34A',
    };
  }
  if (accuracyMeters <= 50) {
    return {
      level: 'medium',
      label: `Medium (±${Math.round(accuracyMeters)} m)`,
      bg: '#FCD34D',
      text: '#78350F',
      circleColor: '#D97706',
    };
  }
  return {
    level: 'low',
    label: `Low – please adjust the pin (±${Math.round(accuracyMeters)} m)`,
    bg: '#FCA5A5',
    text: '#7F1D1D',
    circleColor: '#DC2626',
  };
}

// Nominatim cache + 1 req/sec rate limit to follow Nominatim usage policy cleanly
const geocodeCache = new Map<string, string>();
let lastNominatimCallAt = 0;

/**
 * Reverse geocode coordinates using OpenStreetMap Nominatim (format=jsonv2).
 * Extracts road, area, city, pincode. Falls back to coordinates if Nominatim fails.
 */
export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const cacheKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  const cached = geocodeCache.get(cacheKey);
  if (cached) return cached;

  try {
    // Respect Nominatim max 1 request/second policy
    const now = Date.now();
    const waitMs = Math.max(0, 1050 - (now - lastNominatimCallAt));
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    lastNominatimCallAt = Date.now();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    // Browser automatically sends Referer identifying this app per Nominatim browser policy
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&addressdetails=1`;

    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'en',
      },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};

      const road =
        addr.road ||
        addr.pedestrian ||
        addr.footway ||
        addr.path ||
        addr.highway ||
        '';
      const area =
        addr.neighbourhood ||
        addr.suburb ||
        addr.residential ||
        addr.city_district ||
        addr.quarter ||
        addr.locality ||
        '';
      const city =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        addr.state_district ||
        addr.county ||
        '';
      const pincode = addr.postcode || '';

      const uniqueParts: string[] = [];
      for (const part of [road, area, city, pincode]) {
        const clean = String(part).trim();
        if (clean && !uniqueParts.includes(clean)) {
          uniqueParts.push(clean);
        }
      }

      if (uniqueParts.length > 0) {
        const formatted = uniqueParts.join(', ');
        geocodeCache.set(cacheKey, formatted);
        return formatted;
      }

      if (data?.display_name) {
        const shortName = String(data.display_name)
          .split(',')
          .slice(0, 4)
          .map((s) => s.trim())
          .filter(Boolean)
          .join(', ');
        if (shortName) {
          geocodeCache.set(cacheKey, shortName);
          return shortName;
        }
      }
    }
  } catch (e) {
    console.warn('Nominatim reverse geocoding failed:', e);
  }

  return formatCoordinates(lat, lng);
}

/**
 * Extract GPS coordinates from a gallery photo's EXIF metadata via exifr.
 */
export async function extractPhotoGps(file: File): Promise<{ lat: number; lng: number } | null> {
  try {
    const coords = await exifr.gps(file);
    if (
      coords &&
      typeof coords.latitude === 'number' &&
      typeof coords.longitude === 'number' &&
      Number.isFinite(coords.latitude) &&
      Number.isFinite(coords.longitude) &&
      !(coords.latitude === 0 && coords.longitude === 0)
    ) {
      return {
        lat: coords.latitude,
        lng: coords.longitude,
      };
    }
  } catch (err) {
    console.warn('EXIF GPS read notice:', err);
  }
  return null;
}

function mapPositionError(error: GeolocationPositionError): GeoLocationError {
  if (error.code === error.PERMISSION_DENIED) {
    return new GeoLocationError(
      'PERMISSION_DENIED',
      'Location permission denied. Enable Location in your browser site settings (tap the lock/settings icon in the address bar -> Permissions -> Location -> Allow) and turn on device GPS, or drag the pin on the map.'
    );
  }
  if (error.code === error.TIMEOUT) {
    return new GeoLocationError(
      'TIMEOUT',
      'GPS timed out. Make sure your device Location/GPS is turned on, or drag the pin manually on the map.'
    );
  }
  return new GeoLocationError(
    'POSITION_UNAVAILABLE',
    'Location unavailable. Please turn on device GPS or adjust the pin manually on the map.'
  );
}

/**
 * Manages watchPosition warm-up and best-reading locking to save battery.
 */
export class GpsSessionTracker {
  private watchId: number | null = null;
  private bestReading: GpsReading | null = null;
  private lastError: GeoLocationError | null = null;
  private listeners = new Set<(reading: GpsReading) => void>();
  private errorListeners = new Set<(err: GeoLocationError) => void>();
  private cancelListeners = new Set<() => void>();

  public startWarmup() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.lastError = new GeoLocationError(
        'UNSUPPORTED',
        'Geolocation is not supported by your browser. Please place the pin manually on the map.'
      );
      return;
    }

    if (this.watchId !== null) return;

    this.lastError = null;
    this.watchId = navigator.geolocation.watchPosition(
      (position) => {
        const now = Date.now();
        // Ignore readings older than 30 seconds
        if (position.timestamp && now - position.timestamp > MAX_READING_AGE_MS) {
          return;
        }

        const reading: GpsReading = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyMeters: position.coords.accuracy ?? 50,
          timestamp: now,
        };

        const bestIsStale =
          !this.bestReading || now - this.bestReading.timestamp > MAX_READING_AGE_MS;

        if (bestIsStale || reading.accuracyMeters <= this.bestReading!.accuracyMeters) {
          this.bestReading = reading;
        }

        this.lastError = null;
        this.listeners.forEach((cb) => cb(this.bestReading!));
      },
      (err) => {
        const mapped = mapPositionError(err);
        this.lastError = mapped;
        this.errorListeners.forEach((cb) => cb(mapped));
      },
      GPS_WATCH_OPTIONS
    );
  }

  public stopWarmup() {
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  public cancelPendingLocks() {
    this.stopWarmup();
    Array.from(this.cancelListeners).forEach((cb) => cb());
  }

  public getBestFreshReading(): GpsReading | null {
    if (!this.bestReading) return null;
    if (Date.now() - this.bestReading.timestamp > MAX_READING_AGE_MS) {
      return null;
    }
    return this.bestReading;
  }

  /**
   * Lock the best GPS reading after photo capture:
   * - Accepts immediately if accuracy <= 20 m
   * - Otherwise waits up to 15 s calling onProgress(accuracyMeters), then uses best so far
   * - Stops watchPosition after locking to save battery
   */
  public lockBestReading(
    onProgress?: (accuracyMeters: number) => void
  ): Promise<LockedLocation> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(
          new GeoLocationError(
            'UNSUPPORTED',
            'Geolocation is not supported by your browser. Please adjust the pin manually on the map.'
          )
        );
        return;
      }

      // Reset stale reading if older than 30s, then ensure watchPosition is running
      if (this.bestReading && Date.now() - this.bestReading.timestamp > MAX_READING_AGE_MS) {
        this.bestReading = null;
      }
      this.startWarmup();

      const existing = this.getBestFreshReading();
      if (existing && existing.accuracyMeters <= HIGH_ACCURACY_THRESHOLD_M) {
        this.stopWarmup();
        resolve({
          lat: existing.lat,
          lng: existing.lng,
          accuracyMeters: Math.round(existing.accuracyMeters),
          locationSource: 'gps',
          capturedAt: Date.now(),
        });
        return;
      }

      if (existing && onProgress) {
        onProgress(Math.round(existing.accuracyMeters));
      }

      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const cleanup = () => {
        if (timer) clearTimeout(timer);
        this.listeners.delete(handleReading);
        this.errorListeners.delete(handleError);
        this.cancelListeners.delete(handleCancel);
        this.stopWarmup();
      };

      const handleCancel = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new GeoLocationError('CANCELLED', 'Location lock superseded by manual pin or newer request.'));
      };

      const finishWith = (reading: GpsReading) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({
          lat: reading.lat,
          lng: reading.lng,
          accuracyMeters: Math.round(reading.accuracyMeters),
          locationSource: 'gps',
          capturedAt: Date.now(),
        });
      };

      const failWith = (err: GeoLocationError) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };

      const handleReading = (best: GpsReading) => {
        if (settled) return;
        onProgress?.(Math.round(best.accuracyMeters));
        if (best.accuracyMeters <= HIGH_ACCURACY_THRESHOLD_M) {
          finishWith(best);
        }
      };

      const handleError = (err: GeoLocationError) => {
        if (settled) return;
        if (err.code === 'PERMISSION_DENIED') {
          failWith(err);
        }
      };

      this.listeners.add(handleReading);
      this.errorListeners.add(handleError);
      this.cancelListeners.add(handleCancel);

      // Wait up to 15 seconds, then use the best reading captured so far
      timer = setTimeout(() => {
        const best = this.getBestFreshReading();
        if (best) {
          finishWith(best);
        } else if (this.lastError) {
          failWith(this.lastError);
        } else {
          failWith(
            new GeoLocationError(
              'TIMEOUT',
              'Could not get a GPS fix within 15 seconds. Turn on your device GPS or drag the pin manually on the map.'
            )
          );
        }
      }, LOCK_MAX_WAIT_MS);
    });
  }
}

/**
 * Convenience one-shot high-accuracy lock (used by "Use my current location" button).
 */
export async function getCurrentPosition(
  onProgress?: (accuracyMeters: number) => void
): Promise<LockedLocation> {
  const tracker = new GpsSessionTracker();
  return tracker.lockBestReading(onProgress);
}
