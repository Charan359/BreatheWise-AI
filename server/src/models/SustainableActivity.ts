import mongoose, { Document, Schema } from 'mongoose';

export interface ISustainableActivity extends Document {
  activityId: string;
  userId: string;
  activityType: string;
  distanceKm: number;
  estimatedCO2eKg: number;
  baselineAvoidedCO2eKg: number;
  emissionFactorReference: string;
  activityDate: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SustainableActivitySchema = new Schema<ISustainableActivity>(
  {
    activityId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    activityType: { type: String, required: true },
    distanceKm: { type: Number, required: true, min: 0.1 },
    estimatedCO2eKg: { type: Number, required: true, min: 0 },
    baselineAvoidedCO2eKg: { type: Number, required: true, min: 0 },
    emissionFactorReference: { type: String, required: true },
    activityDate: { type: String, required: true, index: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

SustainableActivitySchema.index({ userId: 1, activityDate: -1 });

export const SustainableActivity = mongoose.model<ISustainableActivity>(
  'SustainableActivity',
  SustainableActivitySchema
);
