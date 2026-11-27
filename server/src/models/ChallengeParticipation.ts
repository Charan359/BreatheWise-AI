import mongoose, { Document, Schema } from 'mongoose';

export interface IChallengeParticipation extends Document {
  userId: string;
  challengeId: string;
  progress: number;
  countedActivityIds: string[];
  completionStatus: 'In Progress' | 'Completed';
  joinedAt: Date;
  completedAt?: Date;
}

const ChallengeParticipationSchema = new Schema<IChallengeParticipation>(
  {
    userId: { type: String, required: true, index: true },
    challengeId: { type: String, required: true, index: true },
    progress: { type: Number, default: 0 },
    countedActivityIds: { type: [String], default: [] },
    completionStatus: {
      type: String,
      enum: ['In Progress', 'Completed'],
      default: 'In Progress',
    },
    joinedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

ChallengeParticipationSchema.index({ userId: 1, challengeId: 1 }, { unique: true });

export const ChallengeParticipation = mongoose.model<IChallengeParticipation>(
  'ChallengeParticipation',
  ChallengeParticipationSchema
);
