import { getChallengeProgress } from './challengeProgressService';
import { listCommunityReports } from './communityReportService';
import { getImpactSummary } from './impactTrackerService';

export interface AchievementDefinition {
  achievementId: string;
  title: string;
  description: string;
  badgeType: 'eco' | 'commute' | 'community' | 'milestone';
  eligibilityCriteria: string;
  points: number;
  targetValue: number;
  unit: string;
}

export interface UserAchievementStatus extends AchievementDefinition {
  earned: boolean;
  currentProgress: number;
  percentComplete: number;
  earnedAt?: string;
}

export interface PrivacyLeaderboardEntry {
  rank: number;
  alias: string;
  estimatedAvoidedCO2eKg: number;
  badgesEarned: number;
  isCurrentUser: boolean;
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    achievementId: 'ach_green_champion',
    title: 'Green Champion',
    description: 'Avoid an estimated 50 kg of CO₂e through sustainable commuting.',
    badgeType: 'milestone',
    eligibilityCriteria: 'Reach 50 kg estimated CO₂e avoided vs petrol car baseline.',
    points: 250,
    targetValue: 50,
    unit: 'kg CO₂e avoided',
  },
  {
    achievementId: 'ach_eco_hero',
    title: 'Eco Hero',
    description: 'Complete at least 1 community environmental challenge.',
    badgeType: 'eco',
    eligibilityCriteria: 'Complete 1 or more joined Community Challenges.',
    points: 150,
    targetValue: 1,
    unit: 'challenge completed',
  },
  {
    achievementId: 'ach_air_saver',
    title: 'Air Saver',
    description: 'Avoid an estimated 10 kg of CO₂e by choosing low-emission modes.',
    badgeType: 'eco',
    eligibilityCriteria: 'Reach 10 kg estimated CO₂e avoided in Impact Tracker.',
    points: 100,
    targetValue: 10,
    unit: 'kg CO₂e avoided',
  },
  {
    achievementId: 'ach_impact_maker',
    title: 'Impact Maker',
    description: 'Log at least 5 sustainable commuting trips in Impact Tracker.',
    badgeType: 'milestone',
    eligibilityCriteria: 'Record 5 or more unique sustainable commuting activities.',
    points: 120,
    targetValue: 5,
    unit: 'trips logged',
  },
  {
    achievementId: 'ach_sustainable_commuter',
    title: 'Sustainable Commuter',
    description: 'Travel 50 km using Metro, bus, cycling, walking, carpool, or EV.',
    badgeType: 'commute',
    eligibilityCriteria: 'Accumulate 50 km of sustainable commuting distance.',
    points: 150,
    targetValue: 50,
    unit: 'km traveled',
  },
  {
    achievementId: 'ach_clean_air_advocate',
    title: 'Clean Air Advocate',
    description: 'Submit 1 or more community air-quality observations.',
    badgeType: 'community',
    eligibilityCriteria: 'Submit at least 1 community pollution observation.',
    points: 100,
    targetValue: 1,
    unit: 'observation submitted',
  },
];

export async function listAchievements(): Promise<AchievementDefinition[]> {
  return ACHIEVEMENT_CATALOG;
}

export async function evaluateUserAchievements(userId = 'default-session'): Promise<{
  achievements: UserAchievementStatus[];
  totalPoints: number;
  earnedCount: number;
  leaderboard: PrivacyLeaderboardEntry[];
}> {
  const [impact, challenges, reports] = await Promise.all([
    getImpactSummary(userId),
    getChallengeProgress(userId),
    listCommunityReports(),
  ]);

  const completedChallenges = challenges.filter(
    (c) => c.completionStatus === 'Completed'
  ).length;
  const userReports = reports.filter((r) => r.userId === userId).length;

  const progressLookup: Record<string, number> = {
    ach_green_champion: impact.totalEstimatedAvoidedCO2eKg,
    ach_eco_hero: completedChallenges,
    ach_air_saver: impact.totalEstimatedAvoidedCO2eKg,
    ach_impact_maker: impact.totalActivities,
    ach_sustainable_commuter: impact.totalDistanceKm,
    ach_clean_air_advocate: userReports,
  };

  const nowIso = new Date().toISOString();
  const achievements: UserAchievementStatus[] = ACHIEVEMENT_CATALOG.map((def) => {
    const raw = progressLookup[def.achievementId] ?? 0;
    const currentProgress = Math.round(raw * 100) / 100;
    const earned = currentProgress >= def.targetValue;
    return {
      ...def,
      earned,
      currentProgress,
      percentComplete: Math.min(100, Math.round((currentProgress / def.targetValue) * 100)),
      earnedAt: earned ? nowIso : undefined,
    };
  });

  const totalPoints = achievements
    .filter((a) => a.earned)
    .reduce((sum, a) => sum + a.points, 0);
  const earnedCount = achievements.filter((a) => a.earned).length;

  const rawBoard: Array<Omit<PrivacyLeaderboardEntry, 'rank'>> = [
    { alias: 'GreenCommuter_BLR', estimatedAvoidedCO2eKg: 42.5, badgesEarned: 5, isCurrentUser: false },
    { alias: 'MetroRider_DEL', estimatedAvoidedCO2eKg: 31.2, badgesEarned: 4, isCurrentUser: false },
    { alias: 'CycleFirst_MUM', estimatedAvoidedCO2eKg: 24.8, badgesEarned: 4, isCurrentUser: false },
    {
      alias: 'You (Pseudonymous)',
      estimatedAvoidedCO2eKg: impact.totalEstimatedAvoidedCO2eKg,
      badgesEarned: earnedCount,
      isCurrentUser: true,
    },
    { alias: 'CleanAirWalker_CHE', estimatedAvoidedCO2eKg: 9.4, badgesEarned: 2, isCurrentUser: false },
  ];

  rawBoard.sort((a, b) => b.estimatedAvoidedCO2eKg - a.estimatedAvoidedCO2eKg);
  const leaderboard: PrivacyLeaderboardEntry[] = rawBoard.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  return {
    achievements,
    totalPoints,
    earnedCount,
    leaderboard,
  };
}
