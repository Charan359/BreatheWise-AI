import {
  AirQualityIndex,
  ApiErrorPayload,
  HealthRecommendation,
  Pollutant,
} from '../types/airQuality';

export const CORE_POLLUTANTS: Array<{ code: string; displayName: string; fullName: string; defaultUnit: string }> = [
  { code: 'pm25', displayName: 'PM2.5', fullName: 'Fine Particulate Matter (<2.5µm)', defaultUnit: 'µg/m³' },
  { code: 'pm10', displayName: 'PM10', fullName: 'Coarse Particulate Matter (<10µm)', defaultUnit: 'µg/m³' },
  { code: 'no2', displayName: 'NO₂', fullName: 'Nitrogen Dioxide', defaultUnit: 'ppb' },
  { code: 'o3', displayName: 'O₃', fullName: 'Ozone', defaultUnit: 'ppb' },
  { code: 'co', displayName: 'CO', fullName: 'Carbon Monoxide', defaultUnit: 'ppb' },
  { code: 'so2', displayName: 'SO₂', fullName: 'Sulfur Dioxide', defaultUnit: 'ppb' },
];

const UNIT_MAP: Record<string, string> = {
  PARTS_PER_BILLION: 'ppb',
  MICROGRAMS_PER_CUBIC_METER: 'µg/m³',
  MILLIGRAMS_PER_CUBIC_METER: 'mg/m³',
};

export function rgbToHex(color?: { red?: number; green?: number; blue?: number }): string {
  if (!color) return '#64748B';
  const r = Math.round((color.red ?? 0) * 255);
  const g = Math.round((color.green ?? 0) * 255);
  const b = Math.round((color.blue ?? 0) * 255);
  return `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

interface RawAirQualityIndex {
  code?: string;
  displayName?: string;
  aqi?: number;
  aqiDisplay?: string;
  category?: string;
  dominantPollutant?: string;
  color?: { red?: number; green?: number; blue?: number };
}

interface RawPollutant {
  code?: string;
  displayName?: string;
  fullName?: string;
  concentration?: { value?: number | null; units?: string };
  additionalInfo?: { sources?: string; effects?: string };
}

interface GoogleApiErrorBody {
  error?: { message?: string };
}

export function normalizeIndexes(rawIndexes: RawAirQualityIndex[] | undefined): {
  indexes: AirQualityIndex[];
  primaryIndex: AirQualityIndex;
} {
  const list: AirQualityIndex[] = (rawIndexes || []).map((idx) => ({
    code: String(idx.code || 'uaqi'),
    displayName: String(idx.displayName || (idx.code === 'ind_cpcb' ? 'India NAQI (CPCB)' : 'Universal AQI')),
    aqi: Number(idx.aqi ?? 0),
    aqiDisplay: String(idx.aqiDisplay ?? idx.aqi ?? 'N/A'),
    category: String(idx.category || 'Unknown'),
    dominantPollutant: idx.dominantPollutant ? String(idx.dominantPollutant) : undefined,
    color: {
      red: Number(idx.color?.red ?? 0),
      green: Number(idx.color?.green ?? 0),
      blue: Number(idx.color?.blue ?? 0),
      hex: rgbToHex(idx.color),
    },
  }));

  // Prefer India's official local AQI (ind_cpcb) when returned, otherwise first non-uaqi local index, else uaqi.
  const preferred =
    list.find((i) => i.code === 'ind_cpcb') ||
    list.find((i) => i.code !== 'uaqi') ||
    list[0] || {
      code: 'unavailable',
      displayName: 'Unavailable',
      aqi: 0,
      aqiDisplay: 'N/A',
      category: 'Unavailable',
      color: { red: 0.4, green: 0.45, blue: 0.55, hex: '#64748B' },
    };

  return { indexes: list, primaryIndex: preferred };
}

export function normalizePollutants(rawPollutants: RawPollutant[] | undefined): Pollutant[] {
  const byCode = new Map<string, RawPollutant>();
  for (const p of rawPollutants || []) {
    if (p?.code) {
      byCode.set(String(p.code).toLowerCase(), p);
    }
  }

  return CORE_POLLUTANTS.map((core) => {
    const found = byCode.get(core.code);
    if (!found || found.concentration?.value === undefined || found.concentration?.value === null) {
      return {
        code: core.code,
        displayName: core.displayName,
        fullName: core.fullName,
        concentration: null,
        unit: core.defaultUnit,
        available: false,
      };
    }

    const rawUnit = String(found.concentration?.units || '');
    return {
      code: core.code,
      displayName: String(found.displayName || core.displayName),
      fullName: String(found.fullName || core.fullName),
      concentration: Number(found.concentration.value),
      unit: UNIT_MAP[rawUnit] || rawUnit || core.defaultUnit,
      available: true,
      additionalInfo: found.additionalInfo
        ? {
            sources: found.additionalInfo.sources,
            effects: found.additionalInfo.effects,
          }
        : undefined,
    };
  });
}

export function normalizeHealthRecommendations(raw: HealthRecommendation | undefined): HealthRecommendation {
  if (!raw) return {};
  return {
    generalPopulation: raw.generalPopulation,
    elderly: raw.elderly,
    lungDiseasePopulation: raw.lungDiseasePopulation,
    heartDiseasePopulation: raw.heartDiseasePopulation,
    athletes: raw.athletes,
    pregnantWomen: raw.pregnantWomen,
    children: raw.children,
  };
}

export class GoogleAirQualityApiError extends Error {
  public readonly statusCode: number;
  public readonly payload: ApiErrorPayload;

  constructor(statusCode: number, payload: ApiErrorPayload) {
    super(payload.message);
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

export async function postGoogleAirQuality<T>(
  endpointPath: string,
  body: Record<string, unknown>,
  apiKey: string,
  timeoutMs = 10_000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://airquality.googleapis.com/v1/${endpointPath}?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const json = (await response.json().catch(() => ({}))) as GoogleApiErrorBody;

    if (!response.ok) {
      const upstreamMsg = json?.error?.message || `Google Air Quality API returned HTTP ${response.status}`;

      if (response.status === 400) {
        throw new GoogleAirQualityApiError(400, {
          code: 'INVALID_PARAMETERS',
          message: 'Air quality data is unavailable or parameters are invalid for this location.',
          retryable: false,
          details: upstreamMsg,
        });
      }

      if (response.status === 401 || response.status === 403 || response.status === 429) {
        throw new GoogleAirQualityApiError(response.status, {
          code: 'API_QUOTA_OR_PERMISSION',
          message:
            'Google Air Quality API access or quota requires attention. Verify airquality.googleapis.com is enabled and the API key is valid.',
          retryable: response.status === 429,
          details: upstreamMsg,
        });
      }

      if (response.status === 404) {
        throw new GoogleAirQualityApiError(404, {
          code: 'NO_DATA',
          message: 'No air quality data was found for the selected location.',
          retryable: false,
          details: upstreamMsg,
        });
      }

      throw new GoogleAirQualityApiError(502, {
        code: 'UPSTREAM_ERROR',
        message: 'Google Air Quality service is temporarily unavailable. Please try again.',
        retryable: true,
        details: upstreamMsg,
      });
    }

    return json as T;
  } catch (err: unknown) {
    if (err instanceof GoogleAirQualityApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new GoogleAirQualityApiError(504, {
        code: 'UPSTREAM_TIMEOUT',
        message: 'Air quality request timed out. Please retry.',
        retryable: true,
      });
    }
    throw new GoogleAirQualityApiError(502, {
      code: 'UPSTREAM_ERROR',
      message: 'Network error while contacting Google Air Quality API.',
      retryable: true,
      details: err instanceof Error ? err.message : 'Network error',
    });
  } finally {
    clearTimeout(timer);
  }
}
