import { getForecastAirQuality } from './forecastService';
import { getHistoricalAirQuality } from './historyService';
import { getImpactSummary, getMonthlyImpact, getWeeklyImpact } from './impactTrackerService';
import { BUILTIN_LOCATIONS } from './locationService';
import { getCurrentAirQuality } from './airQualityService';

export type AnalyticsRange = '24h' | '7d' | '14d' | '30d';

const RANGE_HOURS: Record<AnalyticsRange, number> = {
  '24h': 24,
  '7d': 168,
  '14d': 336,
  '30d': 720,
};

export function parseAnalyticsRange(val?: string): AnalyticsRange {
  if (val === '24h' || val === '7d' || val === '14d' || val === '30d') {
    return val;
  }
  return '7d';
}

export async function getAirQualityAnalytics(params: {
  city?: string;
  latitude?: number;
  longitude?: number;
  range?: AnalyticsRange;
}) {
  const range = params.range || '7d';
  const hours = RANGE_HOURS[range];
  const matched =
    BUILTIN_LOCATIONS.find(
      (l) => l.city.toLowerCase() === (params.city || 'Bengaluru').toLowerCase()
    ) || BUILTIN_LOCATIONS[0];

  const location = {
    city: params.city || matched.city,
    state: matched.state,
    country: matched.country,
    latitude:
      typeof params.latitude === 'number' && Number.isFinite(params.latitude)
        ? params.latitude
        : matched.latitude,
    longitude:
      typeof params.longitude === 'number' && Number.isFinite(params.longitude)
        ? params.longitude
        : matched.longitude,
  };

  const [historyRes, forecastRes] = await Promise.all([
    getHistoricalAirQuality(location, hours),
    getForecastAirQuality(location, 24),
  ]);

  const records = historyRes.records || [];
  // Bucket hourly records so 7d/14d/30d charts stay clean & readable
  const step = range === '24h' ? 1 : range === '7d' ? 6 : range === '14d' ? 12 : 24;
  const trendSeries = records
    .filter((_, idx) => idx % step === 0)
    .map((rec) => {
      const pm25 = rec.pollutants.find((p) => p.code === 'pm25')?.concentration ?? null;
      const pm10 = rec.pollutants.find((p) => p.code === 'pm10')?.concentration ?? null;
      const no2 = rec.pollutants.find((p) => p.code === 'no2')?.concentration ?? null;
      const dt = new Date(rec.dateTime);
      const label =
        range === '24h'
          ? dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
          : dt.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      return {
        timestamp: rec.dateTime,
        label,
        aqi: rec.primaryIndex.aqi,
        pm25,
        pm10,
        no2,
        category: rec.primaryIndex.category,
      };
    });

  // AQI Category Distribution
  const distMap = new Map<string, number>();
  for (const r of records) {
    const cat = r.primaryIndex.category || 'Unknown';
    distMap.set(cat, (distMap.get(cat) || 0) + 1);
  }
  const categoryDistribution = Array.from(distMap.entries()).map(([category, count]) => ({
    category,
    count,
    percentage: records.length > 0 ? Math.round((count / records.length) * 100) : 0,
  }));

  const aqiVals = records.map((r) => r.primaryIndex.aqi);
  const avgAqi =
    aqiVals.length > 0
      ? Math.round(aqiVals.reduce((s, v) => s + v, 0) / aqiVals.length)
      : null;
  const minAqi = aqiVals.length > 0 ? Math.min(...aqiVals) : null;
  const maxAqi = aqiVals.length > 0 ? Math.max(...aqiVals) : null;

  const forecastSeries = (forecastRes.records || []).slice(0, 12).map((f) => ({
    timestamp: f.dateTime,
    label: new Date(f.dateTime).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    aqi: f.primaryIndex.aqi,
    category: f.primaryIndex.category,
  }));

  // Multi-city snapshot comparison
  const comparisonCities = BUILTIN_LOCATIONS.slice(0, 4);
  const cityComparisons = await Promise.all(
    comparisonCities.map(async (c) => {
      try {
        const cur = await getCurrentAirQuality(c);
        return {
          city: c.city,
          aqi: cur.primaryIndex.aqi,
          category: cur.primaryIndex.category,
          isDemo: cur.isDemo,
        };
      } catch {
        return {
          city: c.city,
          aqi: 0,
          category: 'Unavailable',
          isDemo: true,
        };
      }
    })
  );

  return {
    city: location.city,
    range,
    hoursRequested: hours,
    recordCount: records.length,
    summary: { avgAqi, minAqi, maxAqi },
    trendSeries,
    categoryDistribution,
    forecastSeries,
    cityComparisons,
    source: historyRes.source,
    isDemo: historyRes.isDemo,
    methodologyNote:
      'Historical readings and forecasts are kept strictly separate. Correlation in multi-pollutant trends does not imply causation.',
  };
}

export async function getEnvironmentalImpactAnalytics(userId = 'default-session') {
  const [summary, weekly, monthly] = await Promise.all([
    getImpactSummary(userId),
    getWeeklyImpact(userId),
    getMonthlyImpact(userId),
  ]);

  return {
    summary,
    weekly,
    monthly,
  };
}
