import mongoose, { Document, Schema } from 'mongoose';

export interface ICommunityChallenge extends Document {
  challengeId: string;
  title: string;
  description: string;
  challengeCategory: string;
  startDate: string;
  endDate: string;
  targetValue: number;
  targetUnit: 'km' | 'trips' | 'reports';
  eligibleModes: string[];
  eligibilityRules: string;
  badgeReward: string;
  status: 'Active' | 'Upcoming' | 'Completed';
}

const CommunityChallengeSchema = new Schema<ICommunityChallenge>(
  {
    challengeId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    challengeCategory: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    targetValue: { type: Number, required: true },
    targetUnit: { type: String, enum: ['km', 'trips', 'reports'], required: true },
    eligibleModes: { type: [String], default: [] },
    eligibilityRules: { type: String, required: true },
    badgeReward: { type: String, required: true },
    status: { type: String, enum: ['Active', 'Upcoming', 'Completed'], default: 'Active' },
  },
  { timestamps: true }
);

export const CommunityChallenge = mongoose.model<ICommunityChallenge>(
  'CommunityChallenge',
  CommunityChallengeSchema
);
