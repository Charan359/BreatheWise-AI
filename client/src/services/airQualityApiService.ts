import {
  AirQualityApiError,
  AirQualityResponse,
  ForecastApiResponse,
  HistoryApiResponse,
  LocationCoordinates,
} from '../types';

import { API_BASE as API_BASE_URL, getErrorMessage } from './apiClient';

interface ClientCacheEntry<T> {
  data: T;
  expiresAt: number;
}

const clientCache = new Map<string, ClientCacheEntry<unknown>>();
const CLIENT_CACHE_TTL_MS = 15 * 60 * 1000;

export const DEFAULT_LOCATION: LocationCoordinates = {
  city: 'Bengaluru',
  state: 'Karnataka',
  country: 'India',
  latitude: 12.9716,
  longitude: 77.5946,
  formattedAddress: 'Bengaluru, Karnataka, India',
};

export class AirQualityClientException extends Error {
  public readonly apiError: AirQualityApiError;

  constructor(apiError: AirQualityApiError) {
    super(apiError.message);
    this.apiError = apiError;
  }
}

async function fetchJson<T>(url: string): Promise<T> {
  try {
    const res = await fetch(url);
    const json = await res.json().catch(() => null);

    if (!res.ok) {
      const apiError: AirQualityApiError = json && json.code
        ? json
        : {
            code: res.status === 403 || res.status === 429 ? 'API_QUOTA_OR_PERMISSION' : 'UPSTREAM_ERROR',
            message: json?.message || `Server returned status ${res.status}`,
            retryable: res.status >= 500 || res.status === 429,
          };
      throw new AirQualityClientException(apiError);
    }

    return json as T;
  } catch (err: unknown) {
    if (err instanceof AirQualityClientException) {
      throw err;
    }
    throw new AirQualityClientException({
      code: 'NETWORK_ERROR',
      message:
        'Unable to reach the BreatheWise AI backend server. Ensure the backend is running on port 5000.',
      retryable: true,
      details: getErrorMessage(err, 'Network request failed'),
    });
  }
}

export async function fetchCurrentConditions(
  location: LocationCoordinates,
  forceRefresh = false
): Promise<AirQualityResponse> {
  const key = `current:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`;
  if (!forceRefresh) {
    const hit = clientCache.get(key);
    if (hit && Date.now() < hit.expiresAt) {
      const cachedData = hit.data as AirQualityResponse;
      return {
        ...cachedData,
        status: cachedData.isDemo ? 'demo' : 'cached',
        cached: !cachedData.isDemo,
      };
    }
  }

  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
    city: location.city,
    ...(location.state ? { state: location.state } : {}),
    ...(forceRefresh ? { refresh: 'true' } : {}),
  });

  const data = await fetchJson<AirQualityResponse>(`${API_BASE_URL}/air-quality/current?${params.toString()}`);
  clientCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
  return data;
}

export async function fetchForecastConditions(
  location: LocationCoordinates,
  hours = 24,
  forceRefresh = false
): Promise<ForecastApiResponse> {
  const key = `forecast:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}:${hours}`;
  if (!forceRefresh) {
    const hit = clientCache.get(key);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data as ForecastApiResponse;
    }
  }

  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
    hours: String(hours),
    city: location.city,
    ...(location.state ? { state: location.state } : {}),
    ...(forceRefresh ? { refresh: 'true' } : {}),
  });

  const data = await fetchJson<ForecastApiResponse>(`${API_BASE_URL}/air-quality/forecast?${params.toString()}`);
  clientCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
  return data;
}

export async function fetchHistoricalConditions(
  location: LocationCoordinates,
  hours = 24,
  forceRefresh = false
): Promise<HistoryApiResponse> {
  const key = `history:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}:${hours}`;
  if (!forceRefresh) {
    const hit = clientCache.get(key);
    if (hit && Date.now() < hit.expiresAt) {
      return hit.data as HistoryApiResponse;
    }
  }

  const params = new URLSearchParams({
    lat: String(location.latitude),
    lng: String(location.longitude),
    hours: String(hours),
    city: location.city,
    ...(location.state ? { state: location.state } : {}),
    ...(forceRefresh ? { refresh: 'true' } : {}),
  });

  const data = await fetchJson<HistoryApiResponse>(`${API_BASE_URL}/air-quality/history?${params.toString()}`);
  clientCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
  return data;
}

export async function searchCityLocations(query: string): Promise<{
  results: LocationCoordinates[];
  source: 'google-geocoding-api' | 'directory';
}> {
  const params = new URLSearchParams({ q: query });
  return fetchJson(`${API_BASE_URL}/air-quality/locations?${params.toString()}`);
}

export function getHeatmapTileUrl(z: number, x: number, y: number): string {
  return `${API_BASE_URL}/air-quality/heatmap/${z}/${x}/${y}`;
}

export function formatHourlyTimestamp(isoString: string, includeDate = false): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  if (includeDate) {
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatFullTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
