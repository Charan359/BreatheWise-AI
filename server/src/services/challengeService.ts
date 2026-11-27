import mongoose from 'mongoose';
import { CommunityChallenge } from '../models/CommunityChallenge';

export interface ChallengeDefinition {
  challengeId: string;
  title: string;
  description: string;
  challengeCategory: 'Active Travel' | 'Transit' | 'Emissions Reduction' | 'Community';
  startDate: string;
  endDate: string;
  targetValue: number;
  targetUnit: 'km' | 'trips' | 'reports';
  eligibleModes: string[];
  eligibilityRules: string;
  badgeReward: string;
  status: 'Active' | 'Upcoming' | 'Completed';
}

const today = new Date();
const isoDays = (offset: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

export const BUILTIN_CHALLENGES: ChallengeDefinition[] = [
  {
    challengeId: 'chl_clean_air_week',
    title: 'Clean Air Week',
    description: 'Log 25 km of zero- or low-emission commuting across Metro, cycling, walking, or EV.',
    challengeCategory: 'Emissions Reduction',
    startDate: isoDays(-7),
    endDate: isoDays(14),
    targetValue: 25,
    targetUnit: 'km',
    eligibleModes: ['metro_transit', 'cycling', 'walking', 'ev_cab', 'carpool', 'bus'],
    eligibilityRules: 'Counts unique sustainable commute distance logged in Impact Tracker.',
    badgeReward: 'Air Saver',
    status: 'Active',
  },
  {
    challengeId: 'chl_walk_more_drive_less',
    title: 'Walk More, Drive Less',
    description: 'Complete 10 km of walking or cycling trips instead of short car rides.',
    challengeCategory: 'Active Travel',
    startDate: isoDays(-5),
    endDate: isoDays(20),
    targetValue: 10,
    targetUnit: 'km',
    eligibleModes: ['walking', 'cycling'],
    eligibilityRules: 'Counts unique walking and cycling activities (no double counting).',
    badgeReward: 'Eco Hero',
    status: 'Active',
  },
  {
    challengeId: 'chl_public_transport',
    title: 'Public Transport Challenge',
    description: 'Take 5 Metro or public bus trips for daily office or school commutes.',
    challengeCategory: 'Transit',
    startDate: isoDays(-10),
    endDate: isoDays(21),
    targetValue: 5,
    targetUnit: 'trips',
    eligibleModes: ['metro_transit', 'bus'],
    eligibilityRules: 'Counts unique Metro and bus trips recorded in Impact Tracker.',
    badgeReward: 'Sustainable Commuter',
    status: 'Active',
  },
  {
    challengeId: 'chl_green_living_week',
    title: 'Green Living & Observation Week',
    description: 'Submit 2 neighborhood air-quality observations to help map local pollution hotspots.',
    challengeCategory: 'Community',
    startDate: isoDays(-7),
    endDate: isoDays(30),
    targetValue: 2,
    targetUnit: 'reports',
    eligibleModes: [],
    eligibilityRules: 'Counts verified or unverified community observations submitted by you.',
    badgeReward: 'Clean Air Advocate',
    status: 'Active',
  },
  {
    challengeId: 'chl_reduce_vehicle_emissions',
    title: 'Reduce Vehicle Emissions',
    description: 'Log 50 km of shared or electric commuting (carpool, EV cab, or Metro).',
    challengeCategory: 'Emissions Reduction',
    startDate: isoDays(-14),
    endDate: isoDays(30),
    targetValue: 50,
    targetUnit: 'km',
    eligibleModes: ['metro_transit', 'ev_cab', 'carpool'],
    eligibilityRules: 'Counts unique Metro, EV cab, and carpool distance.',
    badgeReward: 'Green Champion',
    status: 'Active',
  },
];

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function listChallenges(): Promise<ChallengeDefinition[]> {
  if (isMongoConnected()) {
    const docs = await CommunityChallenge.find().lean();
    if (docs.length === 0) {
      await CommunityChallenge.insertMany(BUILTIN_CHALLENGES);
      return BUILTIN_CHALLENGES;
    }
    return docs.map((d) => ({
      challengeId: d.challengeId,
      title: d.title,
      description: d.description,
      challengeCategory: d.challengeCategory as ChallengeDefinition['challengeCategory'],
      startDate: d.startDate,
      endDate: d.endDate,
      targetValue: d.targetValue,
      targetUnit: d.targetUnit,
      eligibleModes: d.eligibleModes,
      eligibilityRules: d.eligibilityRules,
      badgeReward: d.badgeReward,
      status: d.status,
    }));
  }

  return BUILTIN_CHALLENGES;
}
