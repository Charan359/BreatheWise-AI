import mongoose, { Document, Schema } from 'mongoose';

export interface IAirQualityRecord extends Document {
  city: string;
  state: string;
  aqi: number;
  status: 'Good' | 'Moderate' | 'Unhealthy for Sensitive Groups' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
  pollutants: {
    pm25: number;
    pm10: number;
    no2: number;
    o3: number;
    co: number;
    so2: number;
  };
  weather: {
    temperature: number;
    condition: string;
    humidity: number;
    windSpeed: number;
  };
  recordedAt: Date;
}

const AirQualityRecordSchema = new Schema<IAirQualityRecord>(
  {
    city: { type: String, required: true, index: true },
    state: { type: String, required: true },
    aqi: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Good', 'Moderate', 'Unhealthy for Sensitive Groups', 'Unhealthy', 'Very Unhealthy', 'Hazardous'],
      required: true,
    },
    pollutants: {
      pm25: { type: Number, required: true },
      pm10: { type: Number, required: true },
      no2: { type: Number, required: true },
      o3: { type: Number, required: true },
      co: { type: Number, required: true },
      so2: { type: Number, required: true },
    },
    weather: {
      temperature: { type: Number, required: true },
      condition: { type: String, required: true },
      humidity: { type: Number, required: true },
      windSpeed: { type: Number, required: true },
    },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const AirQualityRecord = mongoose.model<IAirQualityRecord>('AirQualityRecord', AirQualityRecordSchema);
