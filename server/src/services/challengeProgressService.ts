import mongoose from 'mongoose';
import { ChallengeParticipation } from '../models/ChallengeParticipation';
import { listChallenges } from './challengeService';
import { listCommunityReports } from './communityReportService';
import { listActivities } from './sustainableActivityService';

export interface ChallengeProgressItem {
  challengeId: string;
  title: string;
  description: string;
  challengeCategory: string;
  targetValue: number;
  targetUnit: 'km' | 'trips' | 'reports';
  badgeReward: string;
  joined: boolean;
  progress: number;
  percentComplete: number;
  completionStatus: 'Not Joined' | 'In Progress' | 'Completed';
  countedActivityIds: string[];
  joinedAt?: string;
  completedAt?: string;
}

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

const memParticipation = new Map<
  string,
  Map<string, { joinedAt: string; completedAt?: string }>
>();

function ensureJoinedSet(userId: string) {
  if (!memParticipation.has(userId)) {
    const initial = new Map<string, { joinedAt: string; completedAt?: string }>();
    initial.set('chl_clean_air_week', { joinedAt: new Date(Date.now() - 86400000).toISOString() });
    initial.set('chl_walk_more_drive_less', { joinedAt: new Date(Date.now() - 86400000).toISOString() });
    memParticipation.set(userId, initial);
  }
  return memParticipation.get(userId)!;
}

export async function joinChallenge(
  userId: string,
  challengeId: string
): Promise<ChallengeProgressItem[]> {
  const challenges = await listChallenges();
  const exists = challenges.some((c) => c.challengeId === challengeId);
  if (!exists) {
    throw new Error('Challenge not found.');
  }

  if (isMongoConnected()) {
    await ChallengeParticipation.findOneAndUpdate(
      { userId, challengeId },
      { $setOnInsert: { userId, challengeId, joinedAt: new Date(), completionStatus: 'In Progress' } },
      { upsert: true, new: true }
    );
  } else {
    const map = ensureJoinedSet(userId);
    if (!map.has(challengeId)) {
      map.set(challengeId, { joinedAt: new Date().toISOString() });
    }
  }

  return getChallengeProgress(userId);
}

export async function getChallengeProgress(
  userId = 'default-session'
): Promise<ChallengeProgressItem[]> {
  const [challenges, activities, reports] = await Promise.all([
    listChallenges(),
    listActivities(userId),
    listCommunityReports(),
  ]);

  let joinedMap = new Map<string, { joinedAt: string; completedAt?: string }>();
  if (isMongoConnected()) {
    const docs = await ChallengeParticipation.find({ userId }).lean();
    for (const d of docs) {
      joinedMap.set(d.challengeId, {
        joinedAt: d.joinedAt.toISOString(),
        completedAt: d.completedAt?.toISOString(),
      });
    }
  } else {
    joinedMap = ensureJoinedSet(userId);
  }

  const userReports = reports.filter((r) => r.userId === userId);

  return challenges.map((chl) => {
    const joinInfo = joinedMap.get(chl.challengeId);
    const joined = Boolean(joinInfo);

    // Deduplicate activities by activityId within each challenge
    const seenIds = new Set<string>();
    let progress = 0;

    if (chl.targetUnit === 'reports') {
      for (const r of userReports) {
        if (!seenIds.has(r.reportId)) {
          seenIds.add(r.reportId);
          progress += 1;
        }
      }
    } else {
      for (const act of activities) {
        if (seenIds.has(act.activityId)) continue;
        if (chl.eligibleModes.length === 0 || chl.eligibleModes.includes(act.activityType)) {
          seenIds.add(act.activityId);
          progress += chl.targetUnit === 'km' ? act.distanceKm : 1;
        }
      }
    }

    progress = Math.round(progress * 100) / 100;
    const percentComplete = Math.min(100, Math.round((progress / chl.targetValue) * 100));
    const isCompleted = joined && progress >= chl.targetValue;

    return {
      challengeId: chl.challengeId,
      title: chl.title,
      description: chl.description,
      challengeCategory: chl.challengeCategory,
      targetValue: chl.targetValue,
      targetUnit: chl.targetUnit,
      badgeReward: chl.badgeReward,
      joined,
      progress,
      percentComplete,
      completionStatus: !joined ? 'Not Joined' : isCompleted ? 'Completed' : 'In Progress',
      countedActivityIds: Array.from(seenIds),
      joinedAt: joinInfo?.joinedAt,
      completedAt: isCompleted ? joinInfo?.completedAt || new Date().toISOString() : undefined,
    };
  });
}
