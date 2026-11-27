import mongoose, { Document, Schema } from 'mongoose';

export interface ICommutePreference extends Document {
  userId: string;
  preferredTravelModes: string[];
  defaultOrigin: string;
  defaultDestination: string;
  updatedAt: Date;
}

const CommutePreferenceSchema = new Schema<ICommutePreference>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    preferredTravelModes: { type: [String], default: ['metro_transit', 'walking'] },
    defaultOrigin: { type: String, default: 'Indiranagar, Bengaluru' },
    defaultDestination: { type: String, default: 'Whitefield Tech Park, Bengaluru' },
  },
  { timestamps: true }
);

export const CommutePreference = mongoose.model<ICommutePreference>(
  'CommutePreference',
  CommutePreferenceSchema
);
