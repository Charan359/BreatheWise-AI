import mongoose from 'mongoose';
import { CommunityReport } from '../models/CommunityReport';
import { BUILTIN_LOCATIONS } from './locationService';

export type ReportCategory =
  | 'Visible Smoke'
  | 'Construction Dust'
  | 'Industrial Pollution'
  | 'Traffic Congestion'
  | 'Other Observation';

export type VerificationStatus =
  | 'Unverified Observation'
  | 'Under Review'
  | 'Acknowledged'
  | 'Archived';

export interface CommunityReportRecord {
  reportId: string;
  userId: string;
  displayAlias: string;
  reportCategory: ReportCategory;
  description: string;
  approximateLocation: {
    areaLabel: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  optionalImage?: string;
  verificationStatus: VerificationStatus;
  createdAt: string;
}

const VALID_CATEGORIES: ReportCategory[] = [
  'Visible Smoke',
  'Construction Dust',
  'Industrial Pollution',
  'Traffic Congestion',
  'Other Observation',
];

const VALID_STATUSES: VerificationStatus[] = [
  'Unverified Observation',
  'Under Review',
  'Acknowledged',
  'Archived',
];

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

// Round coordinates to 2 decimal places (~1.1 km neighborhood grid) to protect privacy
function roundApproxCoord(n: number): number {
  return Math.round(n * 100) / 100;
}

const SEED_REPORTS: CommunityReportRecord[] = [
  {
    reportId: 'rep_seed_1',
    userId: 'community_member_01',
    displayAlias: 'GreenWatcher_BLR',
    reportCategory: 'Construction Dust',
    description: 'Uncovered road excavation kicking up visible dust near Outer Ring Road flyover.',
    approximateLocation: {
      areaLabel: 'Bellandur Corridor (Approx.)',
      city: 'Bengaluru',
      latitude: 12.93,
      longitude: 77.68,
    },
    verificationStatus: 'Unverified Observation',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    reportId: 'rep_seed_2',
    userId: 'community_member_02',
    displayAlias: 'MetroRider_BLR',
    reportCategory: 'Traffic Congestion',
    description: 'Heavy diesel bus & truck idling at Silk Board junction during morning peak.',
    approximateLocation: {
      areaLabel: 'Silk Board Area (Approx.)',
      city: 'Bengaluru',
      latitude: 12.92,
      longitude: 77.62,
    },
    verificationStatus: 'Acknowledged',
    createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
  },
  {
    reportId: 'rep_seed_3',
    userId: 'community_member_03',
    displayAlias: 'CleanSky_DEL',
    reportCategory: 'Visible Smoke',
    description: 'Localized open waste burning noticed along service lane late evening.',
    approximateLocation: {
      areaLabel: 'East Delhi Sector (Approx.)',
      city: 'Delhi',
      latitude: 28.63,
      longitude: 77.28,
    },
    verificationStatus: 'Under Review',
    createdAt: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
  },
  {
    reportId: 'rep_seed_4',
    userId: 'community_member_04',
    displayAlias: 'CoastalBreeze_MUM',
    reportCategory: 'Industrial Pollution',
    description: 'Noticeable haze and odor near industrial estate perimeter.',
    approximateLocation: {
      areaLabel: 'Chembur East (Approx.)',
      city: 'Mumbai',
      latitude: 19.06,
      longitude: 72.9,
    },
    verificationStatus: 'Unverified Observation',
    createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
  },
];

const memReports: CommunityReportRecord[] = [...SEED_REPORTS];

export function validateCommunityReportInput(input: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: {
    reportCategory: ReportCategory;
    description: string;
    areaLabel: string;
    city: string;
    latitude: number;
    longitude: number;
    optionalImage?: string;
    displayAlias: string;
  };
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = input as Record<string, unknown>;
  const reportCategory = body.reportCategory as ReportCategory;
  if (!VALID_CATEGORIES.includes(reportCategory)) {
    errors.push(`reportCategory must be one of: ${VALID_CATEGORIES.join(', ')}`);
  }

  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (description.length < 8 || description.length > 350) {
    errors.push('description must be between 8 and 350 characters.');
  }

  const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Bengaluru';
  const matchedCity = BUILTIN_LOCATIONS.find((l) => l.city.toLowerCase() === city.toLowerCase());
  const baseLat = matchedCity?.latitude ?? 12.97;
  const baseLng = matchedCity?.longitude ?? 77.59;

  const areaLabel =
    typeof body.areaLabel === 'string' && body.areaLabel.trim()
      ? body.areaLabel.trim().slice(0, 60)
      : `${city} Neighborhood (Approx.)`;

  const rawLat = typeof body.latitude === 'number' && Number.isFinite(body.latitude) ? body.latitude : baseLat;
  const rawLng = typeof body.longitude === 'number' && Number.isFinite(body.longitude) ? body.longitude : baseLng;

  const displayAlias =
    typeof body.displayAlias === 'string' && body.displayAlias.trim()
      ? body.displayAlias.trim().slice(0, 30)
      : 'CommunityMember';

  const optionalImage =
    typeof body.optionalImage === 'string' && body.optionalImage.trim().length <= 500000
      ? body.optionalImage.trim()
      : '';

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      reportCategory,
      description,
      areaLabel,
      city,
      latitude: roundApproxCoord(rawLat),
      longitude: roundApproxCoord(rawLng),
      optionalImage,
      displayAlias,
    },
  };
}

export async function listCommunityReports(cityFilter?: string): Promise<CommunityReportRecord[]> {
  let list: CommunityReportRecord[];
  if (isMongoConnected()) {
    const docs = await CommunityReport.find().sort({ createdAt: -1 }).limit(100).lean();
    if (docs.length === 0) {
      await CommunityReport.insertMany(SEED_REPORTS);
      list = [...SEED_REPORTS];
    } else {
      list = docs.map((d) => ({
        reportId: d.reportId,
        userId: d.userId,
        displayAlias: d.displayAlias,
        reportCategory: d.reportCategory as ReportCategory,
        description: d.description,
        approximateLocation: d.approximateLocation,
        optionalImage: d.optionalImage || '',
        verificationStatus: d.verificationStatus as VerificationStatus,
        createdAt: d.createdAt.toISOString(),
      }));
    }
  } else {
    list = [...memReports].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  if (cityFilter && cityFilter.toLowerCase() !== 'all') {
    return list.filter(
      (r) => r.approximateLocation.city.toLowerCase() === cityFilter.toLowerCase()
    );
  }
  return list;
}

export async function createCommunityReport(
  userId: string,
  input: NonNullable<ReturnType<typeof validateCommunityReportInput>['sanitized']>
): Promise<CommunityReportRecord> {
  const record: CommunityReportRecord = {
    reportId: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    displayAlias: input.displayAlias,
    reportCategory: input.reportCategory,
    description: input.description,
    approximateLocation: {
      areaLabel: input.areaLabel,
      city: input.city,
      latitude: input.latitude,
      longitude: input.longitude,
    },
    optionalImage: input.optionalImage,
    verificationStatus: 'Unverified Observation',
    createdAt: new Date().toISOString(),
  };

  if (isMongoConnected()) {
    await CommunityReport.create(record);
  } else {
    memReports.unshift(record);
  }

  return record;
}

export async function updateReportStatus(
  reportId: string,
  status: VerificationStatus
): Promise<CommunityReportRecord | null> {
  if (!VALID_STATUSES.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  if (isMongoConnected()) {
    const doc = await CommunityReport.findOneAndUpdate(
      { reportId },
      { $set: { verificationStatus: status } },
      { new: true }
    ).lean();
    if (!doc) return null;
    return {
      reportId: doc.reportId,
      userId: doc.userId,
      displayAlias: doc.displayAlias,
      reportCategory: doc.reportCategory as ReportCategory,
      description: doc.description,
      approximateLocation: doc.approximateLocation,
      optionalImage: doc.optionalImage || '',
      verificationStatus: doc.verificationStatus as VerificationStatus,
      createdAt: doc.createdAt.toISOString(),
    };
  }

  const idx = memReports.findIndex((r) => r.reportId === reportId);
  if (idx === -1) return null;
  memReports[idx] = { ...memReports[idx], verificationStatus: status };
  return memReports[idx];
}
