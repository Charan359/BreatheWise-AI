import {
  AirQualityStatus,
  ForecastRecord,
  LocationCoordinates,
} from '../types/airQuality';
import { apiCache } from '../utils/cache';
import {
  normalizeHealthRecommendations,
  normalizeIndexes,
  normalizePollutants,
  postGoogleAirQuality,
} from './googleAirQualityHelper';
import { fetchOpenMeteoForecast } from './openMeteoAirQualityService';

const FORECAST_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface ForecastResponsePayload {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'open-meteo-air-quality' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  location: LocationCoordinates;
  hoursRequested: number;
  records: ForecastRecord[];
  statusExplanation: string;
}

function buildDemoForecast(location: LocationCoordinates, hours: number): ForecastResponsePayload {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const records: ForecastRecord[] = [];
  const baseAqi = location.city.toLowerCase().includes('delhi') ? 182 : 72;

  for (let i = 1; i <= hours; i++) {
    const dt = new Date(now.getTime() + i * 3600_000);
    const hourOfDay = dt.getHours();
    const trafficWave = Math.round(Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2) * 14);
    const aqi = Math.max(25, baseAqi + trafficWave + (i % 3) * 2);
    const category = aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : 'Poor';
    const hex = aqi <= 50 ? '#10B981' : aqi <= 100 ? '#F59E0B' : '#EF4444';

    const idx = {
      code: 'ind_cpcb',
      displayName: 'India NAQI (Demo)',
      aqi,
      aqiDisplay: String(aqi),
      category,
      dominantPollutant: 'pm25',
      color: { red: 0.96, green: 0.62, blue: 0.04, hex },
    };

    records.push({
      dateTime: dt.toISOString(),
      indexes: [idx],
      primaryIndex: idx,
      pollutants: [
        {
          code: 'pm25',
          displayName: 'PM2.5',
          fullName: 'Fine Particulate Matter (<2.5µm)',
          concentration: Math.round(aqi * 0.45),
          unit: 'µg/m³',
          available: true,
        },
        {
          code: 'pm10',
          displayName: 'PM10',
          fullName: 'Coarse Particulate Matter (<10µm)',
          concentration: Math.round(aqi * 0.8),
          unit: 'µg/m³',
          available: true,
        },
      ],
    });
  }

  return {
    status: 'demo',
    source: 'demonstration-dataset',
    isDemo: true,
    cached: false,
    retrievedAt: new Date().toISOString(),
    location,
    hoursRequested: hours,
    records,
    statusExplanation: 'Demonstration forecast shown because GOOGLE_AIR_QUALITY_API_KEY is not configured.',
  };
}

export async function getForecastAirQuality(
  location: LocationCoordinates,
  hours = 24,
  forceRefresh = false
): Promise<ForecastResponsePayload> {
  const safeHours = Math.min(Math.max(hours, 1), 96);
  const apiKey = process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.ENABLE_OPEN_METEO_FALLBACK === 'true') {
      const omKey = `om-forecast:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}:${safeHours}`;
      if (!forceRefresh) {
        const cached = apiCache.get<ForecastResponsePayload>(omKey);
        if (cached) {
          return { ...cached.value, status: 'cached', cached: true };
        }
      }
      try {
        const records = await fetchOpenMeteoForecast(location, safeHours);
        const payload: ForecastResponsePayload = {
          status: 'live',
          source: 'open-meteo-air-quality',
          isDemo: false,
          cached: false,
          retrievedAt: new Date().toISOString(),
          location,
          hoursRequested: safeHours,
          records,
          statusExplanation: `Live ${safeHours}-hour forecast retrieved from Open-Meteo Air Quality API.`,
        };
        apiCache.set(omKey, payload, FORECAST_CACHE_TTL_MS);
        return payload;
      } catch (err) {
        console.warn('[Forecast] Open-Meteo fallback failed, using demo:', err);
      }
    }
    return buildDemoForecast(location, safeHours);
  }

  const cacheKey = `forecast:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}:${safeHours}`;
  if (!forceRefresh) {
    const cached = apiCache.get<ForecastResponsePayload>(cacheKey);
    if (cached) {
      return {
        ...cached.value,
        status: 'cached',
        cached: true,
        statusExplanation: `Served from server cache. Last fetched at ${cached.cachedAt}.`,
      };
    }
  }

  const now = new Date();
  const targetEnd = new Date(now.getTime() + safeHours * 3600_000);
  const allForecasts: ForecastRecord[] = [];
  let pageToken: string | undefined;

  // Google Forecast API returns up to 24 per page or up to 96h across pages
  do {
    const body: Record<string, unknown> = {
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      period: {
        startTime: now.toISOString(),
        endTime: targetEnd.toISOString(),
      },
      pageSize: Math.min(safeHours, 96),
      extraComputations: [
        'HEALTH_RECOMMENDATIONS',
        'DOMINANT_POLLUTANT_CONCENTRATION',
        'POLLUTANT_CONCENTRATION',
        'LOCAL_AQI',
      ],
      universalAqi: true,
      languageCode: 'en',
    };
    if (pageToken) {
      body.pageToken = pageToken;
    }

    const raw = await postGoogleAirQuality<any>('forecast:lookup', body, apiKey);
    const items = raw.hourlyForecasts || [];
    for (const item of items) {
      const { indexes, primaryIndex } = normalizeIndexes(item.indexes);
      allForecasts.push({
        dateTime: String(item.dateTime),
        indexes,
        primaryIndex,
        pollutants: normalizePollutants(item.pollutants),
        healthRecommendations: normalizeHealthRecommendations(item.healthRecommendations),
      });
    }
    pageToken = raw.nextPageToken;
  } while (pageToken && allForecasts.length < safeHours);

  const payload: ForecastResponsePayload = {
    status: 'live',
    source: 'google-air-quality-api',
    isDemo: false,
    cached: false,
    retrievedAt: new Date().toISOString(),
    location,
    hoursRequested: safeHours,
    records: allForecasts.slice(0, safeHours),
    statusExplanation: `Live ${safeHours}-hour forecast retrieved from Google Air Quality API.`,
  };

  apiCache.set(cacheKey, payload, FORECAST_CACHE_TTL_MS);
  return payload;
}
