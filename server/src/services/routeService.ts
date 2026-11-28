import { TransportModeId } from './emissionsService';

export interface RoutePoint {
  name: string;
  latitude: number;
  longitude: number;
}

export interface ComputedRouteResult {
  origin: RoutePoint;
  destination: RoutePoint;
  travelMode: TransportModeId;
  googleTravelMode: 'DRIVE' | 'TRANSIT' | 'BICYCLE' | 'WALK';
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  trafficStatus: string;
  polylinePoints: Array<{ lat: number; lng: number }>;
  warnings: string[];
  source: 'google-routes-api' | 'demonstration-haversine';
  isDemo: boolean;
  statusExplanation: string;
}

const KNOWN_HUBS: Record<string, RoutePoint> = {
  'indiranagar, bengaluru': { name: 'Indiranagar, Bengaluru', latitude: 12.9784, longitude: 77.6408 },
  'whitefield, bengaluru': { name: 'Whitefield Tech Park, Bengaluru', latitude: 12.9698, longitude: 77.75 },
  'koramangala, bengaluru': { name: 'Koramangala, Bengaluru', latitude: 12.9352, longitude: 77.6245 },
  'mg road, bengaluru': { name: 'MG Road, Bengaluru', latitude: 12.9756, longitude: 77.6066 },
  'electronic city, bengaluru': { name: 'Electronic City, Bengaluru', latitude: 12.8452, longitude: 77.6602 },
  'connaught place, delhi': { name: 'Connaught Place, Delhi', latitude: 28.6315, longitude: 77.2167 },
  'gurugram cyberhub, delhi ncr': { name: 'Gurugram CyberHub, Delhi NCR', latitude: 28.495, longitude: 77.0895 },
  'bandra, mumbai': { name: 'Bandra Kurla Complex, Mumbai', latitude: 19.0653, longitude: 72.8681 },
  'andheri, mumbai': { name: 'Andheri West, Mumbai', latitude: 19.1136, longitude: 72.8697 },
};

export function mapModeToGoogleTravelMode(
  mode: TransportModeId
): 'DRIVE' | 'TRANSIT' | 'BICYCLE' | 'WALK' {
  switch (mode) {
    case 'metro_transit':
    case 'bus':
      return 'TRANSIT';
    case 'cycling':
      return 'BICYCLE';
    case 'walking':
      return 'WALK';
    case 'car_petrol':
    case 'carpool':
    case 'ev_cab':
    default:
      return 'DRIVE';
  }
}

export async function resolvePlacePoint(
  input: string | Partial<RoutePoint>,
  fallback: RoutePoint
): Promise<RoutePoint> {
  if (typeof input === 'object' && input !== null) {
    if (
      typeof input.latitude === 'number' &&
      Number.isFinite(input.latitude) &&
      typeof input.longitude === 'number' &&
      Number.isFinite(input.longitude)
    ) {
      return {
        name: input.name || `${input.latitude.toFixed(4)}, ${input.longitude.toFixed(4)}`,
        latitude: input.latitude,
        longitude: input.longitude,
      };
    }
  }

  const label = typeof input === 'string' ? input.trim() : input?.name?.trim() || '';
  if (!label) return fallback;

  const lower = label.toLowerCase();
  for (const [key, pt] of Object.entries(KNOWN_HUBS)) {
    if (lower.includes(key.split(',')[0])) {
      return { ...pt, name: label };
    }
  }

  const geocodingKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_ROUTES_API_KEY || '';
  if (geocodingKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        label
      )}&key=${encodeURIComponent(geocodingKey)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (res.ok) {
        interface GeocodePointResponse {
          results?: Array<{
            formatted_address?: string;
            geometry?: { location?: { lat?: number; lng?: number } };
          }>;
        }
        const json = (await res.json()) as GeocodePointResponse;
        const first = json?.results?.[0];
        const loc = first?.geometry?.location;
        if (typeof loc?.lat === 'number' && typeof loc?.lng === 'number') {
          return {
            name: first?.formatted_address || label,
            latitude: loc.lat,
            longitude: loc.lng,
          };
        }
      }
    } catch {
      // Fall through cleanly to deterministic fallback
    }
  }

  return {
    name: label,
    latitude: fallback.latitude,
    longitude: fallback.longitude,
  };
}

function haversineKm(a: RoutePoint, b: RoutePoint): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLng = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  return Math.max(0.8, Math.round(R * c * 100) / 100);
}

function decodePolyline(encoded: string): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

function buildDemoPolyline(a: RoutePoint, b: RoutePoint): Array<{ lat: number; lng: number }> {
  const midLat = (a.latitude + b.latitude) / 2 + 0.004;
  const midLng = (a.longitude + b.longitude) / 2 - 0.004;
  return [
    { lat: a.latitude, lng: a.longitude },
    { lat: midLat, lng: midLng },
    { lat: b.latitude, lng: b.longitude },
  ];
}

function parseGoogleDurationMin(durationStr?: string): number {
  if (!durationStr) return 0;
  const match = /^(\d+)s$/.exec(durationStr.trim());
  if (!match) return 0;
  return Math.max(1, Math.round(Number(match[1]) / 60));
}

export async function computeCommuteRoute(params: {
  origin: RoutePoint;
  destination: RoutePoint;
  travelMode: TransportModeId;
}): Promise<ComputedRouteResult> {
  const { origin, destination, travelMode } = params;
  const googleTravelMode = mapModeToGoogleTravelMode(travelMode);
  const apiKey = process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';

  if (apiKey) {
    try {
      const body: Record<string, unknown> = {
        origin: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } },
        destination: {
          location: { latLng: { latitude: destination.latitude, longitude: destination.longitude } },
        },
        travelMode: googleTravelMode,
        computeAlternativeRoutes: false,
      };

      if (googleTravelMode === 'DRIVE') {
        body.routingPreference = 'TRAFFIC_AWARE';
      }

      const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'routes.duration,routes.staticDuration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.warnings',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        interface GoogleRoutesApiResponse {
          routes?: Array<{
            distanceMeters?: number;
            duration?: string;
            staticDuration?: string;
            polyline?: { encodedPolyline?: string };
            warnings?: string[];
          }>;
        }
        const data = (await res.json()) as GoogleRoutesApiResponse;
        const route = data?.routes?.[0];
        if (route && typeof route.distanceMeters === 'number') {
          const distanceKm = Math.round((route.distanceMeters / 1000) * 100) / 100;
          const durationMin = parseGoogleDurationMin(route.duration);
          const staticDurationMin = parseGoogleDurationMin(route.staticDuration) || durationMin;
          const delayMin = Math.max(0, durationMin - staticDurationMin);
          const encoded = route.polyline?.encodedPolyline;

          return {
            origin,
            destination,
            travelMode,
            googleTravelMode,
            distanceKm,
            durationMin,
            staticDurationMin,
            trafficStatus:
              googleTravelMode === 'DRIVE'
                ? delayMin > 5
                  ? `Traffic delay (+${delayMin} min vs free-flow)`
                  : 'Normal traffic flow'
                : `${googleTravelMode} schedule estimate`,
            polylinePoints: encoded ? decodePolyline(encoded) : buildDemoPolyline(origin, destination),
            warnings: Array.isArray(route.warnings) ? route.warnings.map(String) : [],
            source: 'google-routes-api',
            isDemo: false,
            statusExplanation: 'Live route retrieved from Google Maps Routes API.',
          };
        }
      }
    } catch {
      // Fall through cleanly to demonstration mode with explicit notice
    }
  }

  // Demonstration fallback using actual Haversine distance between resolved coordinates
  const straightKm = haversineKm(origin, destination);
  const roadMultiplier = travelMode === 'walking' ? 1.15 : 1.28;
  const distanceKm = Math.round(straightKm * roadMultiplier * 100) / 100;

  const avgSpeedKmh: Record<TransportModeId, number> = {
    metro_transit: 30,
    bus: 19,
    ev_cab: 23,
    carpool: 23,
    car_petrol: 22,
    cycling: 15,
    walking: 4.8,
  };

  const durationMin = Math.max(4, Math.round((distanceKm / avgSpeedKmh[travelMode]) * 60));

  return {
    origin,
    destination,
    travelMode,
    googleTravelMode,
    distanceKm,
    durationMin,
    staticDurationMin: durationMin,
    trafficStatus: 'Traffic unavailable in demonstration mode (GOOGLE_ROUTES_API_KEY not configured)',
    polylinePoints: buildDemoPolyline(origin, destination),
    warnings: [
      'Demonstration route estimate shown because GOOGLE_ROUTES_API_KEY / GOOGLE_MAPS_API_KEY is not configured.',
    ],
    source: 'demonstration-haversine',
    isDemo: true,
    statusExplanation:
      'Demonstration route calculated from Haversine coordinate distance; live traffic is not claimed.',
  };
}
