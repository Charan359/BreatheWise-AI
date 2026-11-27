import { listCommunityReports } from './communityReportService';
import { getChallengeProgress } from './challengeProgressService';
import { getImpactSummary } from './impactTrackerService';

export interface CommunityImpactDashboardData {
  individualImpact: {
    userId: string;
    totalActivities: number;
    totalDistanceKm: number;
    estimatedAvoidedCO2eKg: number;
    completedChallenges: number;
    submittedReports: number;
  };
  communityImpact: {
    activeParticipants: number;
    totalObservationsSubmitted: number;
    acknowledgedObservations: number;
    totalRecordedActivities: number;
    totalCompletedChallenges: number;
    estimatedCommunityAvoidedCO2eKg: number;
    isDemoCommunityBaseline: boolean;
  };
  transparencyNote: string;
}

// Baseline cohort stats (separate from current user's individual records so there is zero double counting)
const COMMUNITY_COHORT_BASELINE = {
  participants: 142,
  cohortActivities: 486,
  cohortCompletedChallenges: 64,
  cohortAvoidedCO2eKg: 1248.4,
};

export async function getCommunityImpactStats(
  userId = 'default-session'
): Promise<CommunityImpactDashboardData> {
  const [reports, progress, impact] = await Promise.all([
    listCommunityReports(),
    getChallengeProgress(userId),
    getImpactSummary(userId),
  ]);

  const userReports = reports.filter((r) => r.userId === userId).length;
  const userCompletedChallenges = progress.filter(
    (c) => c.completionStatus === 'Completed'
  ).length;
  const acknowledged = reports.filter((r) => r.verificationStatus === 'Acknowledged').length;

  return {
    individualImpact: {
      userId,
      totalActivities: impact.totalActivities,
      totalDistanceKm: impact.totalDistanceKm,
      estimatedAvoidedCO2eKg: impact.totalEstimatedAvoidedCO2eKg,
      completedChallenges: userCompletedChallenges,
      submittedReports: userReports,
    },
    communityImpact: {
      activeParticipants: COMMUNITY_COHORT_BASELINE.participants + 1,
      totalObservationsSubmitted: reports.length,
      acknowledgedObservations: acknowledged,
      totalRecordedActivities:
        COMMUNITY_COHORT_BASELINE.cohortActivities + impact.totalActivities,
      totalCompletedChallenges:
        COMMUNITY_COHORT_BASELINE.cohortCompletedChallenges + userCompletedChallenges,
      estimatedCommunityAvoidedCO2eKg:
        Math.round(
          (COMMUNITY_COHORT_BASELINE.cohortAvoidedCO2eKg +
            impact.totalEstimatedAvoidedCO2eKg) *
            100
        ) / 100,
      isDemoCommunityBaseline: true,
    },
    transparencyNote:
      'Individual impact is computed directly from your unique logged activities without double counting. Community totals combine the anonymized demonstration cohort baseline with your unique contributions. Community observations are unverified user reports and are never converted into official AQI.',
  };
}
