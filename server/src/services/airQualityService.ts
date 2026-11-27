import {
  AirQualityResponse,
  LocationCoordinates,
} from '../types/airQuality';
import { apiCache } from '../utils/cache';
import {
  normalizeHealthRecommendations,
  normalizeIndexes,
  normalizePollutants,
  postGoogleAirQuality,
} from './googleAirQualityHelper';
import { fetchOpenMeteoCurrent } from './openMeteoAirQualityService';

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes (hourly updates)

function buildDemoCurrentConditions(location: LocationCoordinates): AirQualityResponse {
  const cityKey = location.city.toLowerCase();
  const baseAqi =
    cityKey.includes('delhi')
      ? 186
      : cityKey.includes('mumbai')
      ? 94
      : cityKey.includes('chennai')
      ? 46
      : cityKey.includes('hyderabad')
      ? 64
      : cityKey.includes('pune')
      ? 58
      : 72;

  const category =
    baseAqi <= 50
      ? 'Good'
      : baseAqi <= 100
      ? 'Moderate'
      : baseAqi <= 200
      ? 'Poor'
      : 'Very Poor';

  const hex =
    baseAqi <= 50 ? '#10B981' : baseAqi <= 100 ? '#F59E0B' : '#EF4444';

  const nowIso = new Date().toISOString();

  return {
    status: 'demo',
    source: 'demonstration-dataset',
    isDemo: true,
    cached: false,
    retrievedAt: nowIso,
    dateTime: nowIso,
    regionCode: 'IN',
    location,
    primaryIndex: {
      code: 'ind_cpcb',
      displayName: 'India NAQI (Demo)',
      aqi: baseAqi,
      aqiDisplay: String(baseAqi),
      category,
      dominantPollutant: 'pm25',
      color: { red: 0.96, green: 0.62, blue: 0.04, hex },
    },
    indexes: [
      {
        code: 'ind_cpcb',
        displayName: 'India NAQI (Demo)',
        aqi: baseAqi,
        aqiDisplay: String(baseAqi),
        category,
        dominantPollutant: 'pm25',
        color: { red: 0.96, green: 0.62, blue: 0.04, hex },
      },
      {
        code: 'uaqi',
        displayName: 'Universal AQI (Demo)',
        aqi: Math.max(20, Math.round(100 - baseAqi * 0.3)),
        aqiDisplay: String(Math.max(20, Math.round(100 - baseAqi * 0.3))),
        category: 'Moderate air quality',
        dominantPollutant: 'pm25',
        color: { red: 0.5, green: 0.75, blue: 0.25, hex: '#84CC16' },
      },
    ],
    pollutants: [
      {
        code: 'pm25',
        displayName: 'PM2.5',
        fullName: 'Fine Particulate Matter (<2.5µm)',
        concentration: cityKey.includes('delhi') ? 118 : cityKey.includes('chennai') ? 18 : 32,
        unit: 'µg/m³',
        available: true,
        additionalInfo: {
          sources: 'Vehicular exhaust, road dust, and urban combustion.',
          effects: 'Can penetrate deep into lungs and irritate airways.',
        },
      },
      {
        code: 'pm10',
        displayName: 'PM10',
        fullName: 'Coarse Particulate Matter (<10µm)',
        concentration: cityKey.includes('delhi') ? 194 : cityKey.includes('chennai') ? 36 : 58,
        unit: 'µg/m³',
        available: true,
        additionalInfo: {
          sources: 'Construction dust, unpaved roads, and windblown particles.',
          effects: 'Irritates eyes, nose, and upper respiratory tract.',
        },
      },
      {
        code: 'no2',
        displayName: 'NO₂',
        fullName: 'Nitrogen Dioxide',
        concentration: cityKey.includes('delhi') ? 49 : 18,
        unit: 'ppb',
        available: true,
      },
      {
        code: 'o3',
        displayName: 'O₃',
        fullName: 'Ozone',
        concentration: 41,
        unit: 'ppb',
        available: true,
      },
      {
        code: 'co',
        displayName: 'CO',
        fullName: 'Carbon Monoxide',
        concentration: 0.8,
        unit: 'mg/m³',
        available: true,
      },
      {
        code: 'so2',
        displayName: 'SO₂',
        fullName: 'Sulfur Dioxide',
        concentration: 7,
        unit: 'ppb',
        available: true,
      },
    ],
    healthRecommendations: {
      generalPopulation:
        'Air quality is acceptable for most people. Consider reducing prolonged outdoor exertion near heavy traffic.',
      elderly: 'Pace outdoor walks and prefer early morning hours when particulate concentrations are lower.',
      children: 'Monitor outdoor sports duration; take breaks indoors if coughing or shortness of breath occurs.',
      athletes: 'Schedule intense cardio workouts before 8:00 AM or indoors.',
      lungDiseasePopulation: 'Keep quick-relief medication accessible and limit exposure during peak traffic hours.',
      heartDiseasePopulation: 'Prefer low-exertion indoor activities if particulate levels rise above 100 AQI.',
    },
    heatmapAvailable: false,
    statusExplanation:
      'Demonstration data is shown because GOOGLE_AIR_QUALITY_API_KEY is not configured on the backend server.',
  };
}

export async function getCurrentAirQuality(
  location: LocationCoordinates,
  forceRefresh = false
): Promise<AirQualityResponse> {
  const apiKey = process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim();

  if (!apiKey) {
    if (process.env.ENABLE_OPEN_METEO_FALLBACK === 'true') {
      const omCacheKey = `om-current:${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`;
      if (!forceRefresh) {
        const cached = apiCache.get<AirQualityResponse>(omCacheKey);
        if (cached) {
          return {
            ...cached.value,
            status: 'cached',
            cached: true,
            statusExplanation: `Served from server cache (Open-Meteo live data). Last fetched at ${cached.cachedAt}.`,
          };
        }
      }
      try {
        const liveOm = await fetchOpenMeteoCurrent(location);
        apiCache.set(omCacheKey, liveOm, CACHE_TTL_MS);
        return liveOm;
      } catch (err) {
        console.warn('[AirQuality] Open-Meteo fallback failed, using demo dataset:', err);
      }
    }
    return buildDemoCurrentConditions(location);
  }

  const cacheKey = `current:${location.latitude.toFixed(4)},${location.longitude.toFixed(4)}`;
  if (!forceRefresh) {
    const cached = apiCache.get<AirQualityResponse>(cacheKey);
    if (cached) {
      return {
        ...cached.value,
        status: 'cached',
        cached: true,
        statusExplanation: `Served from server cache (hourly refresh window). Last fetched at ${cached.cachedAt}.`,
      };
    }
  }

  const raw = await postGoogleAirQuality<any>(
    'currentConditions:lookup',
    {
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      extraComputations: [
        'HEALTH_RECOMMENDATIONS',
        'DOMINANT_POLLUTANT_CONCENTRATION',
        'POLLUTANT_CONCENTRATION',
        'LOCAL_AQI',
        'POLLUTANT_ADDITIONAL_INFO',
      ],
      universalAqi: true,
      languageCode: 'en',
    },
    apiKey
  );

  const { indexes, primaryIndex } = normalizeIndexes(raw.indexes);
  const pollutants = normalizePollutants(raw.pollutants);
  const healthRecommendations = normalizeHealthRecommendations(raw.healthRecommendations);
  const nowIso = new Date().toISOString();

  const normalized: AirQualityResponse = {
    status: 'live',
    source: 'google-air-quality-api',
    isDemo: false,
    cached: false,
    retrievedAt: nowIso,
    dateTime: String(raw.dateTime || nowIso),
    regionCode: String(raw.regionCode || 'IN'),
    location,
    primaryIndex,
    indexes,
    pollutants,
    healthRecommendations,
    heatmapAvailable: true,
    statusExplanation: 'Live hourly conditions retrieved from Google Maps Platform Air Quality API.',
  };

  apiCache.set(cacheKey, normalized, CACHE_TTL_MS);
  return normalized;
}
