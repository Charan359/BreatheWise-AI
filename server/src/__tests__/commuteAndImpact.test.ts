import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_CAR_FACTOR_KG_PER_PKM,
  calculateEmissionsEstimate,
  listEmissionFactors,
} from '../services/emissionsService';
import { compareAllCommuteModes, planSingleCommute } from '../services/commuteService';
import { gatherGroundedContext } from '../services/contextService';
import { generateCommuteRecommendations } from '../services/commuteRecommendationService';
import {
  createActivity,
  deleteActivity,
  listActivities,
  updateActivity,
  validateCreateActivity,
} from '../services/sustainableActivityService';
import {
  getImpactSummary,
  getMonthlyImpact,
  getWeeklyImpact,
} from '../services/impactTrackerService';

test('emissionsService calculates transparent estimates against petrol car baseline', () => {
  const factors = listEmissionFactors();
  assert.ok(factors.length >= 6);

  const metro = calculateEmissionsEstimate('metro_transit', 10);
  assert.equal(metro.estimatedCO2eKg, 0.35);
  assert.equal(metro.baselineCarCO2eKg, Number((10 * BASELINE_CAR_FACTOR_KG_PER_PKM).toFixed(3)));
  assert.equal(metro.estimatedAvoidedCO2eKg, 1.35);
  assert.equal(metro.isEstimate, true);

  const cycle = calculateEmissionsEstimate('cycling', 5);
  assert.equal(cycle.estimatedCO2eKg, 0);
  assert.equal(cycle.estimatedAvoidedCO2eKg, 0.85);
});

test('commuteService plans and compares routes with explicit demo/live attribution', async () => {
  const planned = await planSingleCommute({
    origin: 'Indiranagar, Bengaluru',
    destination: 'Whitefield Tech Park, Bengaluru',
    travelMode: 'metro_transit',
    outdoorAqi: 72,
  });

  assert.ok(planned.route.distanceKm > 0);
  assert.ok(planned.route.durationMin > 0);
  assert.ok(planned.route.polylinePoints.length >= 2);
  assert.equal(planned.emissions.transportType, 'metro_transit');

  const compared = await compareAllCommuteModes({
    origin: 'Indiranagar, Bengaluru',
    destination: 'Whitefield Tech Park, Bengaluru',
    outdoorAqi: 145,
  });
  assert.equal(compared.options.length, 6);
  assert.ok(compared.options.some((o) => o.route.travelMode === 'cycling'));
  assert.ok(compared.options.some((o) => o.route.travelMode === 'car_petrol'));
});

test('commuteRecommendationService generates AQI-grounded commute guidance', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const ctx = await gatherGroundedContext({
    location: { city: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  });

  const rec = await generateCommuteRecommendations({
    ctx,
    origin: 'Connaught Place, Delhi',
    destination: 'Gurugram CyberHub, Delhi NCR',
    distanceKm: 24,
    selectedMode: 'metro_transit',
  });

  assert.equal(rec.city, 'Delhi');
  assert.ok(rec.precautions.length >= 2);
  assert.ok(rec.alternatives.length >= 2);
  assert.match(rec.dataSourceNote, /estimates/i);

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('sustainableActivityService performs CRUD, prevents duplicates, and updates impact analytics', async () => {
  const userId = `test-impact-${Date.now()}`;

  const bad = validateCreateActivity({ activityType: 'car_petrol', distanceKm: -5, activityDate: 'bad' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 2);

  const initial = await listActivities(userId);
  assert.ok(initial.length >= 1);

  const valid = validateCreateActivity({
    activityType: 'cycling',
    distanceKm: 7.5,
    activityDate: new Date().toISOString().slice(0, 10),
    notes: 'Test cycling trip',
  });
  assert.equal(valid.valid, true);

  const created = await createActivity(userId, valid.sanitized!);
  assert.equal(created.activityType, 'cycling');
  assert.equal(created.estimatedCO2eKg, 0);
  assert.ok(created.baselineAvoidedCO2eKg > 0);

  await assert.rejects(() => createActivity(userId, valid.sanitized!), /Duplicate activity/i);

  const updated = await updateActivity(userId, created.activityId, {
    activityType: 'metro_transit',
    distanceKm: 10,
  });
  assert.ok(updated);
  assert.equal(updated!.estimatedCO2eKg, 0.35);

  const summary = await getImpactSummary(userId);
  assert.equal(summary.isEstimate, true);
  assert.ok(summary.totalEstimatedAvoidedCO2eKg > 0);
  assert.ok(summary.modeBreakdown.length >= 1);

  const weekly = await getWeeklyImpact(userId);
  assert.equal(weekly.days.length, 7);

  const monthly = await getMonthlyImpact(userId);
  assert.equal(monthly.months.length, 6);

  const deleted = await deleteActivity(userId, created.activityId);
  assert.equal(deleted, true);
});
