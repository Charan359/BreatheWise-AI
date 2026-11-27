import mongoose, { Document, Schema } from 'mongoose';
import { DailyPlanItem } from '../types/ai';

export interface IDailyRoutine extends Document {
  routineId: string;
  sessionId: string;
  city: string;
  dateKey: string;
  bestWindowSummary: string;
  items: DailyPlanItem[];
  isGeminiLive: boolean;
  generatedAt: Date;
}

const DailyRoutineSchema = new Schema<IDailyRoutine>(
  {
    routineId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true, index: true },
    city: { type: String, required: true },
    dateKey: { type: String, required: true },
    bestWindowSummary: { type: String, required: true },
    items: { type: Schema.Types.Mixed, default: [] },
    isGeminiLive: { type: Boolean, default: false },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

DailyRoutineSchema.index({ sessionId: 1, city: 1, dateKey: 1 });

export const DailyRoutine = mongoose.model<IDailyRoutine>('DailyRoutine', DailyRoutineSchema);
