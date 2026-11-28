import {
  AirQualityIndex,
  AirQualityResponse,
  ForecastRecord,
  HistoricalRecord,
  LocationCoordinates,
  Pollutant,
} from '../types/airQuality';

const OPEN_METEO_AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

interface OpenMeteoCurrentPayload {
  current?: {
    time?: string;
    us_aqi?: number;
    european_aqi?: number;
    pm10?: number;
    pm2_5?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
  };
}

interface OpenMeteoHourlyPayload {
  hourly?: {
    time?: string[];
    us_aqi?: Array<number | null>;
    pm10?: Array<number | null>;
    pm2_5?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
  };
}

function aqiCategory(aqi: number): { category: string; hex: string; red: number; green: number; blue: number } {
  if (aqi <= 50) return { category: 'Good', hex: '#10B981', red: 0.06, green: 0.72, blue: 0.51 };
  if (aqi <= 100) return { category: 'Moderate', hex: '#F59E0B', red: 0.96, green: 0.62, blue: 0.04 };
  if (aqi <= 150) return { category: 'Sensitive', hex: '#F97316', red: 0.98, green: 0.45, blue: 0.09 };
  if (aqi <= 200) return { category: 'Unhealthy', hex: '#EF4444', red: 0.94, green: 0.27, blue: 0.27 };
  if (aqi <= 300) return { category: 'Very Unhealthy', hex: '#A855F7', red: 0.66, green: 0.33, blue: 0.97 };
  return { category: 'Hazardous', hex: '#991B1B', red: 0.6, green: 0.11, blue: 0.11 };
}

function buildPollutants(values: {
  pm25?: number | null;
  pm10?: number | null;
  no2?: number | null;
  o3?: number | null;
  so2?: number | null;
  co?: number | null;
}): Pollutant[] {
  const make = (
    code: string,
    displayName: string,
    fullName: string,
    val: number | null | undefined,
    unit = 'µg/m³'
  ): Pollutant => ({
    code,
    displayName,
    fullName,
    concentration: typeof val === 'number' && Number.isFinite(val) ? Math.round(val * 10) / 10 : null,
    unit,
    available: typeof val === 'number' && Number.isFinite(val),
  });

  return [
    make('pm25', 'PM2.5', 'Fine Particulate Matter (<2.5µm)', values.pm25),
    make('pm10', 'PM10', 'Coarse Particulate Matter (<10µm)', values.pm10),
    make('no2', 'NO₂', 'Nitrogen Dioxide', values.no2),
    make('o3', 'O₃', 'Ozone', values.o3),
    make('so2', 'SO₂', 'Sulfur Dioxide', values.so2),
    make('co', 'CO', 'Carbon Monoxide', values.co != null ? Math.round((values.co / 1000) * 100) / 100 : null, 'mg/m³'),
  ];
}

function buildIndex(aqiVal: number, dominant = 'pm25'): AirQualityIndex {
  const rounded = Math.max(1, Math.round(aqiVal));
  const c = aqiCategory(rounded);
  return {
    code: 'us_aqi',
    displayName: 'Open-Meteo AQI',
    aqi: rounded,
    aqiDisplay: String(rounded),
    category: c.category,
    dominantPollutant: dominant,
    color: { red: c.red, green: c.green, blue: c.blue, hex: c.hex },
  };
}

function dominantFromPollutants(pm25?: number | null, pm10?: number | null, o3?: number | null): string {
  if ((pm25 ?? 0) >= 25) return 'pm25';
  if ((pm10 ?? 0) >= 50) return 'pm10';
  if ((o3 ?? 0) >= 100) return 'o3';
  return 'pm25';
}

export async function fetchOpenMeteoCurrent(
  location: LocationCoordinates
): Promise<AirQualityResponse> {
  const url =
    `${OPEN_METEO_AQ_URL}?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&timezone=auto`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) {
    throw new Error(`Open-Meteo returned HTTP ${res.status}`);
  }

  const json = (await res.json()) as OpenMeteoCurrentPayload;
  const cur = json?.current;
  if (!cur || typeof cur.us_aqi !== 'number') {
    throw new Error('Open-Meteo current payload missing us_aqi');
  }

  const dominant = dominantFromPollutants(cur.pm2_5, cur.pm10, cur.ozone);
  const primaryIndex = buildIndex(cur.us_aqi, dominant);
  const uaqi: AirQualityIndex = {
    code: 'eaqi',
    displayName: 'European AQI',
    aqi: Math.max(1, Math.round(cur.european_aqi ?? cur.us_aqi)),
    aqiDisplay: String(Math.max(1, Math.round(cur.european_aqi ?? cur.us_aqi))),
    category: aqiCategory(cur.european_aqi ?? cur.us_aqi).category,
    dominantPollutant: dominant,
    color: primaryIndex.color,
  };

  const nowIso = new Date().toISOString();
  const high = primaryIndex.aqi > 150;
  const mod = primaryIndex.aqi > 100;

  return {
    status: 'live',
    source: 'open-meteo-air-quality',
    isDemo: false,
    cached: false,
    retrievedAt: nowIso,
    dateTime: String(cur.time ? new Date(cur.time).toISOString() : nowIso),
    regionCode: 'GLOBAL',
    location,
    primaryIndex,
    indexes: [primaryIndex, uaqi],
    pollutants: buildPollutants({
      pm25: cur.pm2_5,
      pm10: cur.pm10,
      no2: cur.nitrogen_dioxide,
      o3: cur.ozone,
      so2: cur.sulphur_dioxide,
      co: cur.carbon_monoxide,
    }),
    healthRecommendations: {
      generalPopulation: high
        ? 'Air quality is unhealthy. Limit prolonged outdoor exertion and wear an N95 mask in traffic.'
        : mod
        ? 'Sensitive groups should reduce prolonged outdoor activity; general population can proceed with caution.'
        : 'Air quality is currently acceptable for outdoor activities.',
      elderly: high
        ? 'Stay indoors with windows closed and air filtration running.'
        : 'Prefer calm early-morning or mid-afternoon walks away from busy roads.',
      children: high
        ? 'Keep children indoors and avoid outdoor sports.'
        : 'Monitor outdoor play duration and take breaks indoors if irritation occurs.',
      athletes: high
        ? 'Move high-intensity cardio workouts indoors.'
        : 'Prefer lower-traffic parks for outdoor training.',
      lungDiseasePopulation: 'Keep rescue inhalers accessible and monitor symptoms closely.',
      heartDiseasePopulation: high
        ? 'Avoid strenuous outdoor exertion while particulate levels remain elevated.'
        : 'Maintain normal low-to-moderate activity with awareness of traffic corridors.',
    },
    heatmapAvailable: false,
    statusExplanation:
      'Live hourly air quality retrieved from Open-Meteo Air Quality API (free live source).',
  };
}

export async function fetchOpenMeteoForecast(
  location: LocationCoordinates,
  hours: number
): Promise<ForecastRecord[]> {
  const days = Math.min(5, Math.max(2, Math.ceil(hours / 24) + 1));
  const url =
    `${OPEN_METEO_AQ_URL}?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&hourly=us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide&forecast_days=${days}&timezone=auto`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Open-Meteo forecast HTTP ${res.status}`);
  const json = (await res.json()) as OpenMeteoHourlyPayload;
  const h = json?.hourly;
  if (!h?.time || !Array.isArray(h.time)) throw new Error('Open-Meteo forecast missing hourly');

  const nowMs = Date.now() - 3600_000;
  const records: ForecastRecord[] = [];
  for (let i = 0; i < h.time.length && records.length < hours; i++) {
    const dt = new Date(h.time[i]);
    if (dt.getTime() < nowMs) continue;
    const aqi = Number(h.us_aqi?.[i] ?? 50);
    const dominant = dominantFromPollutants(h.pm2_5?.[i], h.pm10?.[i], h.ozone?.[i]);
    const idx = buildIndex(aqi, dominant);
    records.push({
      dateTime: dt.toISOString(),
      indexes: [idx],
      primaryIndex: idx,
      pollutants: buildPollutants({
        pm25: h.pm2_5?.[i],
        pm10: h.pm10?.[i],
        no2: h.nitrogen_dioxide?.[i],
        o3: h.ozone?.[i],
        so2: h.sulphur_dioxide?.[i],
        co: h.carbon_monoxide?.[i],
      }),
    });
  }
  return records;
}

export async function fetchOpenMeteoHistory(
  location: LocationCoordinates,
  hours: number
): Promise<HistoricalRecord[]> {
  const pastDays = Math.min(30, Math.max(1, Math.ceil(hours / 24)));
  const url =
    `${OPEN_METEO_AQ_URL}?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&hourly=us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone,sulphur_dioxide,carbon_monoxide&past_days=${pastDays}&forecast_days=1&timezone=auto`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Open-Meteo history HTTP ${res.status}`);
  const json = (await res.json()) as OpenMeteoHourlyPayload;
  const h = json?.hourly;
  if (!h?.time || !Array.isArray(h.time)) throw new Error('Open-Meteo history missing hourly');

  const nowMs = Date.now();
  const allPast: HistoricalRecord[] = [];
  for (let i = 0; i < h.time.length; i++) {
    const dt = new Date(h.time[i]);
    if (dt.getTime() > nowMs) continue;
    const aqi = Number(h.us_aqi?.[i] ?? 50);
    const dominant = dominantFromPollutants(h.pm2_5?.[i], h.pm10?.[i], h.ozone?.[i]);
    const idx = buildIndex(aqi, dominant);
    allPast.push({
      dateTime: dt.toISOString(),
      indexes: [idx],
      primaryIndex: idx,
      pollutants: buildPollutants({
        pm25: h.pm2_5?.[i],
        pm10: h.pm10?.[i],
        no2: h.nitrogen_dioxide?.[i],
        o3: h.ozone?.[i],
        so2: h.sulphur_dioxide?.[i],
        co: h.carbon_monoxide?.[i],
      }),
    });
  }
  return allPast.slice(-hours);
}
