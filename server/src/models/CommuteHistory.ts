import mongoose, { Document, Schema } from 'mongoose';

export interface ICommuteHistory extends Document {
  userId: string;
  origin: string;
  destination: string;
  travelMode: string;
  distanceKm: number;
  estimatedDurationMin: number;
  estimatedEmissionsKg: number;
  source: string;
  createdAt: Date;
}

const CommuteHistorySchema = new Schema<ICommuteHistory>(
  {
    userId: { type: String, required: true, index: true },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    travelMode: { type: String, required: true },
    distanceKm: { type: Number, required: true },
    estimatedDurationMin: { type: Number, required: true },
    estimatedEmissionsKg: { type: Number, required: true },
    source: { type: String, default: 'demonstration-dataset' },
  },
  { timestamps: true }
);

export const CommuteHistory = mongoose.model<ICommuteHistory>(
  'CommuteHistory',
  CommuteHistorySchema
);
