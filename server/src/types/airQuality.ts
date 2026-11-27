export type AirQualityStatus = 'live' | 'cached' | 'demo' | 'unavailable';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  city: string;
  state?: string;
  country?: string;
  formattedAddress?: string;
}

export interface AirQualityIndex {
  code: string;
  displayName: string;
  aqi: number;
  aqiDisplay: string;
  category: string;
  dominantPollutant?: string;
  color: {
    red: number;
    green: number;
    blue: number;
    hex: string;
  };
}

export interface Pollutant {
  code: string;
  displayName: string;
  fullName: string;
  concentration: number | null;
  unit: string;
  available: boolean;
  additionalInfo?: {
    sources?: string;
    effects?: string;
  };
}

export interface HealthRecommendation {
  generalPopulation?: string;
  elderly?: string;
  lungDiseasePopulation?: string;
  heartDiseasePopulation?: string;
  athletes?: string;
  pregnantWomen?: string;
  children?: string;
}

export interface ForecastRecord {
  dateTime: string;
  indexes: AirQualityIndex[];
  primaryIndex: AirQualityIndex;
  pollutants: Pollutant[];
  healthRecommendations?: HealthRecommendation;
}

export interface HistoricalRecord {
  dateTime: string;
  indexes: AirQualityIndex[];
  primaryIndex: AirQualityIndex;
  pollutants: Pollutant[];
}

export interface AirQualityResponse {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'open-meteo-air-quality' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  dateTime: string;
  regionCode: string;
  location: LocationCoordinates;
  primaryIndex: AirQualityIndex;
  indexes: AirQualityIndex[];
  pollutants: Pollutant[];
  healthRecommendations: HealthRecommendation;
  heatmapAvailable: boolean;
  statusExplanation: string;
}

export interface ApiErrorPayload {
  code:
    | 'INVALID_COORDINATES'
    | 'INVALID_PARAMETERS'
    | 'API_QUOTA_OR_PERMISSION'
    | 'UPSTREAM_TIMEOUT'
    | 'UPSTREAM_ERROR'
    | 'NO_DATA'
    | 'RATE_LIMITED';
  message: string;
  retryable: boolean;
  details?: string;
}
