import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCoordinates, validateDateRange, validateHours } from '../utils/validation';
import { normalizeIndexes, normalizePollutants } from '../services/googleAirQualityHelper';
import { getCurrentAirQuality } from '../services/airQualityService';
import { getForecastAirQuality } from '../services/forecastService';
import { getHistoricalAirQuality } from '../services/historyService';
import { BUILTIN_LOCATIONS, searchLocations } from '../services/locationService';

test('validateCoordinates accepts valid lat/lng and rejects invalid coordinates', () => {
  const valid = validateCoordinates(12.9716, 77.5946);
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.data, { lat: 12.9716, lng: 77.5946 });

  assert.equal(validateCoordinates(95, 77).valid, false);
  assert.equal(validateCoordinates(12, 190).valid, false);
  assert.equal(validateCoordinates('abc', 77).valid, false);
  assert.equal(validateCoordinates(undefined, 77).valid, false);
});

test('validateHours and validateDateRange enforce API limits', () => {
  assert.equal(validateHours(24, 24, 96).valid, true);
  assert.equal(validateHours(120, 24, 96).valid, false);
  assert.equal(validateHours(720, 24, 720).valid, true);

  const now = new Date();
  const fiveDaysAgo = new Date(now.getTime() - 5 * 86400_000);
  const fortyDaysAgo = new Date(now.getTime() - 40 * 86400_000);

  assert.equal(validateDateRange(fiveDaysAgo.toISOString(), now.toISOString()).valid, true);
  assert.equal(validateDateRange(fortyDaysAgo.toISOString(), now.toISOString()).valid, false);
});

test('normalizeIndexes prefers local India NAQI over Universal AQI', () => {
  const { primaryIndex, indexes } = normalizeIndexes([
    { code: 'uaqi', displayName: 'Universal AQI', aqi: 68, category: 'Moderate air quality' },
    { code: 'ind_cpcb', displayName: 'India NAQI', aqi: 142, category: 'Moderate', dominantPollutant: 'pm25' },
  ]);

  assert.equal(indexes.length, 2);
  assert.equal(primaryIndex.code, 'ind_cpcb');
  assert.equal(primaryIndex.aqi, 142);
});

test('normalizePollutants marks missing pollutants as unavailable instead of inventing values', () => {
  const pollutants = normalizePollutants([
    { code: 'pm25', displayName: 'PM2.5', concentration: { value: 32, units: 'MICROGRAMS_PER_CUBIC_METER' } },
  ]);

  const pm25 = pollutants.find((p) => p.code === 'pm25');
  const so2 = pollutants.find((p) => p.code === 'so2');

  assert.equal(pm25?.available, true);
  assert.equal(pm25?.concentration, 32);
  assert.equal(pm25?.unit, 'µg/m³');

  assert.equal(so2?.available, false);
  assert.equal(so2?.concentration, null);
});

test('current, forecast, and history services return structured demo data when API key is unset', async () => {
  const prevKey = process.env.GOOGLE_AIR_QUALITY_API_KEY;
  delete process.env.GOOGLE_AIR_QUALITY_API_KEY;

  const bengaluru = BUILTIN_LOCATIONS[0];
  const delhi = BUILTIN_LOCATIONS[1];

  const blrCurrent = await getCurrentAirQuality(bengaluru);
  const delCurrent = await getCurrentAirQuality(delhi);
  assert.equal(blrCurrent.status, 'demo');
  assert.equal(blrCurrent.isDemo, true);
  assert.equal(blrCurrent.location.city, 'Bengaluru');
  assert.notEqual(blrCurrent.primaryIndex.aqi, delCurrent.primaryIndex.aqi);

  const forecast = await getForecastAirQuality(bengaluru, 48);
  assert.equal(forecast.records.length, 48);
  assert.equal(forecast.isDemo, true);

  const history = await getHistoricalAirQuality(bengaluru, 24);
  assert.equal(history.records.length, 24);
  assert.equal(history.isDemo, true);

  if (prevKey) process.env.GOOGLE_AIR_QUALITY_API_KEY = prevKey;
});

test('searchLocations finds cities from directory', async () => {
  const res = await searchLocations('Bengaluru');
  assert.equal(res.results.length > 0, true);
  assert.equal(res.results[0].city, 'Bengaluru');
});
