import mongoose, { Document, Schema } from 'mongoose';

export interface IAchievement extends Document {
  achievementId: string;
  title: string;
  description: string;
  badgeType: string;
  eligibilityCriteria: string;
  points: number;
}

const AchievementSchema = new Schema<IAchievement>(
  {
    achievementId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    badgeType: { type: String, required: true },
    eligibilityCriteria: { type: String, required: true },
    points: { type: Number, required: true },
  },
  { timestamps: true }
);

export const Achievement = mongoose.model<IAchievement>('Achievement', AchievementSchema);
