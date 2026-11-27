import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCommunityReport,
  listCommunityReports,
  updateReportStatus,
  validateCommunityReportInput,
} from '../services/communityReportService';
import { getChallengeProgress, joinChallenge } from '../services/challengeProgressService';
import { getCommunityImpactStats } from '../services/communityService';
import { evaluateUserAchievements } from '../services/achievementService';
import { getAirQualityAnalytics } from '../services/analyticsService';
import { generateAdvancedInsights } from '../services/advancedInsightsService';

test('communityReportService validates, rounds coordinates for privacy, and updates status', async () => {
  const bad = validateCommunityReportInput({
    reportCategory: 'Invalid',
    description: 'short',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 2);

  const valid = validateCommunityReportInput({
    reportCategory: 'Construction Dust',
    description: 'Heavy road dust near metro pillar construction site.',
    city: 'Bengaluru',
    areaLabel: 'Indiranagar 100ft Rd (Approx.)',
    latitude: 12.9784123,
    longitude: 77.6408987,
    displayAlias: 'TestCitizen',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized!.latitude, 12.98);
  assert.equal(valid.sanitized!.longitude, 77.64);

  const created = await createCommunityReport('user-test-p6', valid.sanitized!);
  assert.equal(created.verificationStatus, 'Unverified Observation');

  const updated = await updateReportStatus(created.reportId, 'Acknowledged');
  assert.equal(updated?.verificationStatus, 'Acknowledged');

  const all = await listCommunityReports('Bengaluru');
  assert.ok(all.some((r) => r.reportId === created.reportId));
});

test('challengeProgressService joins challenges and deduplicates counted activities', async () => {
  const userId = `test-chl-${Date.now()}`;
  const joined = await joinChallenge(userId, 'chl_public_transport');
  const pub = joined.find((c) => c.challengeId === 'chl_public_transport');
  assert.ok(pub);
  assert.equal(pub!.joined, true);

  const progress = await getChallengeProgress(userId);
  for (const item of progress) {
    const uniqueCount = new Set(item.countedActivityIds).size;
    assert.equal(uniqueCount, item.countedActivityIds.length);
  }
});

test('communityService separates individual impact from community cohort impact', async () => {
  const userId = `test-comm-${Date.now()}`;
  const stats = await getCommunityImpactStats(userId);
  assert.ok(stats.individualImpact.estimatedAvoidedCO2eKg >= 0);
  assert.ok(
    stats.communityImpact.estimatedCommunityAvoidedCO2eKg >=
      stats.individualImpact.estimatedAvoidedCO2eKg
  );
  assert.match(stats.transparencyNote, /unverified user reports/i);
});

test('achievementService evaluates transparent criteria and returns pseudonymous leaderboard', async () => {
  const userId = `test-ach-${Date.now()}`;
  const result = await evaluateUserAchievements(userId);
  assert.equal(result.achievements.length, 6);
  assert.ok(result.leaderboard.some((l) => l.isCurrentUser));
});

test('analyticsService and advancedInsightsService produce grounded trends and insights', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const analytics = await getAirQualityAnalytics({ city: 'Bengaluru', range: '7d' });
  assert.equal(analytics.city, 'Bengaluru');
  assert.ok(analytics.trendSeries.length > 0);
  assert.ok(analytics.forecastSeries.length > 0);
  assert.ok(analytics.categoryDistribution.length > 0);

  const insights = await generateAdvancedInsights({ city: 'Bengaluru', range: '7d' });
  assert.equal(insights.city, 'Bengaluru');
  assert.ok(insights.periodOverview.length > 10);
  assert.ok(insights.practicalOpportunities.length >= 2);

  if (prev) process.env.GEMINI_API_KEY = prev;
});
