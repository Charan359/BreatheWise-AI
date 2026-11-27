import mongoose, { Document, Schema } from 'mongoose';

export interface ICommunityReport extends Document {
  reportId: string;
  userId: string;
  displayAlias: string;
  reportCategory: string;
  description: string;
  approximateLocation: {
    areaLabel: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  optionalImage?: string;
  verificationStatus: 'Unverified Observation' | 'Under Review' | 'Acknowledged' | 'Archived';
  createdAt: Date;
}

const CommunityReportSchema = new Schema<ICommunityReport>(
  {
    reportId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    displayAlias: { type: String, required: true },
    reportCategory: { type: String, required: true },
    description: { type: String, required: true },
    approximateLocation: {
      areaLabel: { type: String, required: true },
      city: { type: String, required: true },
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    optionalImage: { type: String, default: '' },
    verificationStatus: {
      type: String,
      enum: ['Unverified Observation', 'Under Review', 'Acknowledged', 'Archived'],
      default: 'Unverified Observation',
    },
  },
  { timestamps: true }
);

export const CommunityReport = mongoose.model<ICommunityReport>(
  'CommunityReport',
  CommunityReportSchema
);
