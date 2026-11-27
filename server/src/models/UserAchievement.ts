import mongoose, { Document, Schema } from 'mongoose';

export interface IUserAchievement extends Document {
  userId: string;
  achievementId: string;
  earnedAt: Date;
}

const UserAchievementSchema = new Schema<IUserAchievement>(
  {
    userId: { type: String, required: true, index: true },
    achievementId: { type: String, required: true, index: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

UserAchievementSchema.index({ userId: 1, achievementId: 1 }, { unique: true });

export const UserAchievement = mongoose.model<IUserAchievement>(
  'UserAchievement',
  UserAchievementSchema
);
