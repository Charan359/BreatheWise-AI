import mongoose, { Document, Schema } from 'mongoose';
import { HouseholdMemberProfile, UserSchedulePreferences } from '../types/ai';

export interface IUserPreferences extends Document {
  sessionId: string;
  preferredCity: string;
  schedule: UserSchedulePreferences;
  householdMembers: HouseholdMemberProfile[];
  updatedAt: Date;
}

const HouseholdMemberPrefSchema = new Schema<HouseholdMemberProfile>(
  {
    name: { type: String, required: true },
    ageGroup: { type: String, enum: ['Child', 'Adult', 'Senior'], required: true },
    sensitivityLevel: { type: String, enum: ['Low', 'Moderate', 'High'], required: true },
    hasRespiratorySensitivity: { type: Boolean, default: false },
    notes: { type: String },
  },
  { _id: false }
);

const UserPreferencesSchema = new Schema<IUserPreferences>(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    preferredCity: { type: String, default: 'Bengaluru' },
    schedule: {
      wakeTime: { type: String, default: '06:30' },
      workSchedule: { type: String, default: '09:00 - 18:00' },
      outdoorPreference: {
        type: String,
        enum: ['Morning Walk/Run', 'Evening Exercise', 'Light Stroll', 'Minimal Outdoor'],
        default: 'Morning Walk/Run',
      },
      travelPreference: {
        type: String,
        enum: ['Public Transit / Metro', 'Cycling / Walking', 'Carpool / EV', 'Mixed Commute'],
        default: 'Public Transit / Metro',
      },
    },
    householdMembers: [HouseholdMemberPrefSchema],
  },
  { timestamps: true }
);

export const UserPreferences = mongoose.model<IUserPreferences>('UserPreferences', UserPreferencesSchema);
