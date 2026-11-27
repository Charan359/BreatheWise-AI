import {
  AirQualityStatus,
  HistoricalRecord,
  LocationCoordinates,
} from '../types/airQuality';
import { apiCache } from '../utils/cache';
import {
  normalizeIndexes,
  normalizePollutants,
  postGoogleAirQuality,
} from './googleAirQualityHelper';
import { fetchOpenMeteoHistory } from './openMeteoAirQualityService';

const HISTORY_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface HistoryResponsePayload {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'open-meteo-air-quality' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  location: LocationCoordinates;
  hoursRequested: number;
  records: HistoricalRecord[];
  statusExplanation: string;
}

function buildDemoHistory(location: LocationCoordinates, hours: number): HistoryResponsePayload {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const records: HistoricalRecord[] = [];
  const baseAqi = location.city.toLowerCase().includes('delhi') ? 190 : 72;

  for (let i = hours; i >= 1; i--) {
    const dt = new Date(now.getTime() - i * 3600_000);
    const hourOfDay = dt.getHours();
    const trafficWave = Math.round(Math.sin(((hourOfDay - 6) / 24) * Math.PI * 2) * 16);
    const aqi = Math.max(25, baseAqi + trafficWave + ((i * 7) % 9) - 4);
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
          concentration: Math.round(aqi * 0.44),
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
    statusExplanation: 'Demonstration history shown because GOOGLE_AIR_QUALITY_API_KEY is not configured.',
  };
}

export async function getHistoricalAirQuality(
  location: LocationCoordinates,
  hours = 24,
  startTime?: string,
  endTime?: string,
  forceRefresh = false
): Promise<HistoryResponsePayload> {
  const safeHours = Math.min(Math.max(hours, 1), 720); // Up to 30 days (720 hours)
  const apiKey = process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.ENABLE_OPEN_METEO_FALLBACK === 'true') {
      const omKey = `om-history:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}:${safeHours}`;
      if (!forceRefresh) {
        const cached = apiCache.get<HistoryResponsePayload>(omKey);
        if (cached) {
          return { ...cached.value, status: 'cached', cached: true };
        }
      }
      try {
        const records = await fetchOpenMeteoHistory(location, safeHours);
        const payload: HistoryResponsePayload = {
          status: 'live',
          source: 'open-meteo-air-quality',
          isDemo: false,
          cached: false,
          retrievedAt: new Date().toISOString(),
          location,
          hoursRequested: safeHours,
          records,
          statusExplanation: `Live ${safeHours}-hour history retrieved from Open-Meteo Air Quality API.`,
        };
        apiCache.set(omKey, payload, HISTORY_CACHE_TTL_MS);
        return payload;
      } catch (err) {
        console.warn('[History] Open-Meteo fallback failed, using demo:', err);
      }
    }
    return buildDemoHistory(location, safeHours);
  }

  const cacheKey = `history:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}:${safeHours}:${startTime || ''}:${endTime || ''}`;
  if (!forceRefresh) {
    const cached = apiCache.get<HistoryResponsePayload>(cacheKey);
    if (cached) {
      return {
        ...cached.value,
        status: 'cached',
        cached: true,
        statusExplanation: `Served from server cache. Last fetched at ${cached.cachedAt}.`,
      };
    }
  }

  const allRecords: HistoricalRecord[] = [];
  let pageToken: string | undefined;

  do {
    const body: Record<string, unknown> = {
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      pageSize: Math.min(safeHours, 100),
      extraComputations: [
        'DOMINANT_POLLUTANT_CONCENTRATION',
        'POLLUTANT_CONCENTRATION',
        'LOCAL_AQI',
      ],
      universalAqi: true,
      languageCode: 'en',
    };

    if (startTime && endTime) {
      body.period = { startTime, endTime };
    } else {
      body.hours = safeHours;
    }

    if (pageToken) {
      body.pageToken = pageToken;
    }

    const raw = await postGoogleAirQuality<any>('history:lookup', body, apiKey);
    const items = raw.hoursInfo || [];
    for (const item of items) {
      const { indexes, primaryIndex } = normalizeIndexes(item.indexes);
      allRecords.push({
        dateTime: String(item.dateTime),
        indexes,
        primaryIndex,
        pollutants: normalizePollutants(item.pollutants),
      });
    }
    pageToken = raw.nextPageToken;
  } while (pageToken && allRecords.length < safeHours);

  // Sort chronologically ascending for charts
  allRecords.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());

  const payload: HistoryResponsePayload = {
    status: 'live',
    source: 'google-air-quality-api',
    isDemo: false,
    cached: false,
    retrievedAt: new Date().toISOString(),
    location,
    hoursRequested: safeHours,
    records: allRecords,
    statusExplanation: `Live historical hourly data retrieved from Google Air Quality API.`,
  };

  apiCache.set(cacheKey, payload, HISTORY_CACHE_TTL_MS);
  return payload;
}
