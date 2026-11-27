import mongoose, { Document, Schema } from 'mongoose';

export interface IEmissionFactor extends Document {
  transportType: string;
  factorValue: number;
  unit: string;
  source: string;
  methodology: string;
  lastUpdated: Date;
}

const EmissionFactorSchema = new Schema<IEmissionFactor>(
  {
    transportType: { type: String, required: true, unique: true, index: true },
    factorValue: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    source: { type: String, required: true },
    methodology: { type: String, required: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const EmissionFactor = mongoose.model<IEmissionFactor>(
  'EmissionFactor',
  EmissionFactorSchema
);
