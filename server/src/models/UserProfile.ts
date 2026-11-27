import mongoose, { Document, Schema } from 'mongoose';

export interface IFamilyMemberSubdoc {
  name: string;
  ageGroup: 'Child' | 'Adult' | 'Senior';
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  conditions: string[];
}

export interface IUserProfile extends Document {
  name: string;
  initials: string;
  email: string;
  preferredCity: string;
  aqiThresholdAlert: number;
  theme: 'light' | 'dark';
  familyMembers: IFamilyMemberSubdoc[];
}

const FamilyMemberSchema = new Schema<IFamilyMemberSubdoc>({
  name: { type: String, required: true },
  ageGroup: { type: String, enum: ['Child', 'Adult', 'Senior'], required: true },
  sensitivityLevel: { type: String, enum: ['Low', 'Moderate', 'High'], required: true },
  conditions: [{ type: String }],
});

const UserProfileSchema = new Schema<IUserProfile>(
  {
    name: { type: String, required: true },
    initials: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    preferredCity: { type: String, default: 'Bengaluru' },
    aqiThresholdAlert: { type: Number, default: 100 },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    familyMembers: [FamilyMemberSchema],
  },
  { timestamps: true }
);

export const UserProfile = mongoose.model<IUserProfile>('UserProfile', UserProfileSchema);
