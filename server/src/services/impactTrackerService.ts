import { BASELINE_CAR_FACTOR_KG_PER_PKM, EMISSION_FACTORS, listEmissionFactors } from './emissionsService';
import { ActivityRecord, listActivities } from './sustainableActivityService';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface ImpactSummaryResponse {
  totalActivities: number;
  totalDistanceKm: number;
  totalEstimatedCO2eKg: number;
  totalEstimatedAvoidedCO2eKg: number;
  baselineCarEquivalentKg: number;
  estimatedTreesEquivalent: number;
  modeBreakdown: Array<{
    mode: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
    trips: number;
  }>;
  methodologyNote: string;
  isEstimate: true;
}

export async function getImpactSummary(userId = 'default-session'): Promise<ImpactSummaryResponse> {
  const activities = await listActivities(userId);
  let totalDistanceKm = 0;
  let totalEstimatedCO2eKg = 0;
  let totalEstimatedAvoidedCO2eKg = 0;

  const byMode = new Map<
    string,
    {
      mode: string;
      label: string;
      distanceKm: number;
      estimatedCO2eKg: number;
      estimatedAvoidedCO2eKg: number;
      trips: number;
    }
  >();

  for (const act of activities) {
    totalDistanceKm += act.distanceKm;
    totalEstimatedCO2eKg += act.estimatedCO2eKg;
    totalEstimatedAvoidedCO2eKg += act.baselineAvoidedCO2eKg;

    const existing = byMode.get(act.activityType) || {
      mode: act.activityType,
      label: EMISSION_FACTORS[act.activityType]?.label || act.activityLabel,
      distanceKm: 0,
      estimatedCO2eKg: 0,
      estimatedAvoidedCO2eKg: 0,
      trips: 0,
    };

    existing.distanceKm = round2(existing.distanceKm + act.distanceKm);
    existing.estimatedCO2eKg = round2(existing.estimatedCO2eKg + act.estimatedCO2eKg);
    existing.estimatedAvoidedCO2eKg = round2(
      existing.estimatedAvoidedCO2eKg + act.baselineAvoidedCO2eKg
    );
    existing.trips += 1;
    byMode.set(act.activityType, existing);
  }

  const baselineCarEquivalentKg = round2(totalDistanceKm * BASELINE_CAR_FACTOR_KG_PER_PKM);
  // Rough illustrative equivalence: ~21.77 kg CO2/year per mature tree
  const estimatedTreesEquivalent = round2(totalEstimatedAvoidedCO2eKg / 21.77);

  return {
    totalActivities: activities.length,
    totalDistanceKm: round2(totalDistanceKm),
    totalEstimatedCO2eKg: round2(totalEstimatedCO2eKg),
    totalEstimatedAvoidedCO2eKg: round2(totalEstimatedAvoidedCO2eKg),
    baselineCarEquivalentKg,
    estimatedTreesEquivalent,
    modeBreakdown: Array.from(byMode.values()),
    methodologyNote:
      'All CO2e values are estimates calculated as Distance (km) × UK DESNZ/DEFRA 2024 passenger-km emission factor. Avoided emissions compare against a single-occupancy petrol car baseline (0.170 kg CO2e/pkm).',
    isEstimate: true,
  };
}

export async function getWeeklyImpact(userId = 'default-session') {
  const activities = await listActivities(userId);
  const today = new Date();
  const days: Array<{
    date: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
  }> = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const matching = activities.filter((a: ActivityRecord) => a.activityDate === iso);
    days.push({
      date: iso,
      label,
      distanceKm: round2(matching.reduce((s, a) => s + a.distanceKm, 0)),
      estimatedCO2eKg: round2(matching.reduce((s, a) => s + a.estimatedCO2eKg, 0)),
      estimatedAvoidedCO2eKg: round2(
        matching.reduce((s, a) => s + a.baselineAvoidedCO2eKg, 0)
      ),
    });
  }

  return {
    period: 'Last 7 Days',
    days,
    isEstimate: true,
  };
}

export async function getMonthlyImpact(userId = 'default-session') {
  const activities = await listActivities(userId);
  const today = new Date();
  const months: Array<{
    monthKey: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
  }> = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    const matching = activities.filter((a: ActivityRecord) =>
      a.activityDate.startsWith(monthKey)
    );
    months.push({
      monthKey,
      label,
      distanceKm: round2(matching.reduce((s, a) => s + a.distanceKm, 0)),
      estimatedCO2eKg: round2(matching.reduce((s, a) => s + a.estimatedCO2eKg, 0)),
      estimatedAvoidedCO2eKg: round2(
        matching.reduce((s, a) => s + a.baselineAvoidedCO2eKg, 0)
      ),
    });
  }

  return {
    period: 'Last 6 Months',
    months,
    emissionFactors: listEmissionFactors(),
    isEstimate: true,
  };
}
