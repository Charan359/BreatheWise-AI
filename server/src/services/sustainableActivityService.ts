import mongoose from 'mongoose';
import { SustainableActivity } from '../models/SustainableActivity';
import {
  calculateEmissionsEstimate,
  isValidTransportMode,
  TransportModeId,
} from './emissionsService';

export interface ActivityRecord {
  activityId: string;
  userId: string;
  activityType: TransportModeId;
  activityLabel: string;
  distanceKm: number;
  estimatedCO2eKg: number;
  baselineAvoidedCO2eKg: number;
  emissionFactorReference: string;
  activityDate: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateActivityInput {
  activityType: TransportModeId;
  distanceKm: number;
  activityDate: string;
  notes?: string;
}

export interface UpdateActivityInput {
  activityType?: TransportModeId;
  distanceKm?: number;
  activityDate?: string;
  notes?: string;
}

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

function buildSeedActivities(userId: string): ActivityRecord[] {
  const today = new Date();
  const daysAgo = (n: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  };

  const seeds: Array<{ type: TransportModeId; dist: number; date: string; notes: string }> = [
    { type: 'metro_transit', dist: 14.2, date: daysAgo(0), notes: 'Morning office commute via Metro' },
    { type: 'walking', dist: 2.6, date: daysAgo(1), notes: 'Evening grocery & park walk' },
    { type: 'cycling', dist: 6.4, date: daysAgo(2), notes: 'Morning cycling loop' },
    { type: 'ev_cab', dist: 11.5, date: daysAgo(4), notes: 'Shared electric cab trip' },
    { type: 'metro_transit', dist: 14.2, date: daysAgo(5), notes: 'Metro commute' },
    { type: 'carpool', dist: 18.0, date: daysAgo(9), notes: '2-person office carpool' },
    { type: 'cycling', dist: 8.5, date: daysAgo(15), notes: 'Weekend bike ride' },
    { type: 'metro_transit', dist: 22.0, date: daysAgo(24), notes: 'Cross-city Metro round trip' },
  ];

  return seeds.map((s, idx) => {
    const est = calculateEmissionsEstimate(s.type, s.dist);
    const now = new Date().toISOString();
    return {
      activityId: `act_seed_${idx + 1}`,
      userId,
      activityType: s.type,
      activityLabel: est.modeLabel,
      distanceKm: est.distanceKm,
      estimatedCO2eKg: est.estimatedCO2eKg,
      baselineAvoidedCO2eKg: est.estimatedAvoidedCO2eKg,
      emissionFactorReference: `${est.factorValue} ${est.unit} (${est.source})`,
      activityDate: s.date,
      notes: s.notes,
      createdAt: now,
      updatedAt: now,
    };
  });
}

const memActivities = new Map<string, ActivityRecord[]>();

function ensureStore(userId: string): ActivityRecord[] {
  const key = userId || 'default-session';
  if (!memActivities.has(key)) {
    memActivities.set(key, buildSeedActivities(key));
  }
  return memActivities.get(key)!;
}

export function validateCreateActivity(input: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: CreateActivityInput;
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = input as Record<string, unknown>;
  const activityType = typeof body.activityType === 'string' ? body.activityType : '';

  if (!isValidTransportMode(activityType) || activityType === 'car_petrol') {
    errors.push(
      'activityType must be one of: metro_transit, bus, ev_cab, carpool, cycling, walking.'
    );
  }

  const dist = Number(body.distanceKm);
  if (!Number.isFinite(dist) || dist < 0.1 || dist > 500) {
    errors.push('distanceKm must be a number between 0.1 and 500 km.');
  }

  const dateStr = typeof body.activityDate === 'string' ? body.activityDate.trim() : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    errors.push('activityDate must be a valid YYYY-MM-DD date.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      activityType: activityType as CreateActivityInput['activityType'],
      distanceKm: Math.round(dist * 100) / 100,
      activityDate: dateStr,
      notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 160) : '',
    },
  };
}

export function validateUpdateActivity(input: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: UpdateActivityInput;
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = input as Record<string, unknown>;
  const sanitized: UpdateActivityInput = {};

  if (body.activityType !== undefined) {
    const activityType = typeof body.activityType === 'string' ? body.activityType : '';
    if (!isValidTransportMode(activityType) || activityType === 'car_petrol') {
      errors.push(
        'activityType must be one of: metro_transit, bus, ev_cab, carpool, cycling, walking.'
      );
    } else {
      sanitized.activityType = activityType as UpdateActivityInput['activityType'];
    }
  }

  if (body.distanceKm !== undefined) {
    const dist = Number(body.distanceKm);
    if (!Number.isFinite(dist) || dist < 0.1 || dist > 500) {
      errors.push('distanceKm must be between 0.1 and 500 km.');
    } else {
      sanitized.distanceKm = Math.round(dist * 100) / 100;
    }
  }

  if (body.activityDate !== undefined) {
    const dateStr = typeof body.activityDate === 'string' ? body.activityDate.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      errors.push('activityDate must be a valid YYYY-MM-DD date.');
    } else {
      sanitized.activityDate = dateStr;
    }
  }

  if (body.notes !== undefined) {
    sanitized.notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 160) : '';
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], sanitized };
}

export async function listActivities(userId = 'default-session'): Promise<ActivityRecord[]> {
  if (isMongoConnected()) {
    const docs = await SustainableActivity.find({ userId }).sort({ activityDate: -1, createdAt: -1 }).lean();
    if (docs.length === 0) {
      const seeded = buildSeedActivities(userId);
      await SustainableActivity.insertMany(seeded);
      return seeded;
    }
    return docs.map((d) => ({
      activityId: d.activityId,
      userId: d.userId,
      activityType: d.activityType as TransportModeId,
      activityLabel: calculateEmissionsEstimate(d.activityType as TransportModeId, d.distanceKm).modeLabel,
      distanceKm: d.distanceKm,
      estimatedCO2eKg: d.estimatedCO2eKg,
      baselineAvoidedCO2eKg: d.baselineAvoidedCO2eKg,
      emissionFactorReference: d.emissionFactorReference,
      activityDate: d.activityDate,
      notes: d.notes || '',
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    }));
  }

  return [...ensureStore(userId)].sort((a, b) => b.activityDate.localeCompare(a.activityDate));
}

export async function createActivity(
  userId: string,
  input: CreateActivityInput
): Promise<ActivityRecord> {
  const existing = await listActivities(userId);
  // Prevent accidental duplicate submission (same type, distance, date, notes)
  const duplicate = existing.find(
    (a) =>
      a.activityType === input.activityType &&
      Math.abs(a.distanceKm - input.distanceKm) < 0.01 &&
      a.activityDate === input.activityDate &&
      (a.notes || '') === (input.notes || '')
  );
  if (duplicate) {
    throw new Error('Duplicate activity detected for the same mode, distance, and date.');
  }

  const est = calculateEmissionsEstimate(input.activityType, input.distanceKm);
  const now = new Date().toISOString();
  const record: ActivityRecord = {
    activityId: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    userId,
    activityType: input.activityType,
    activityLabel: est.modeLabel,
    distanceKm: est.distanceKm,
    estimatedCO2eKg: est.estimatedCO2eKg,
    baselineAvoidedCO2eKg: est.estimatedAvoidedCO2eKg,
    emissionFactorReference: `${est.factorValue} ${est.unit} (${est.source})`,
    activityDate: input.activityDate,
    notes: input.notes || '',
    createdAt: now,
    updatedAt: now,
  };

  if (isMongoConnected()) {
    await SustainableActivity.create(record);
  } else {
    ensureStore(userId).unshift(record);
  }

  return record;
}

export async function updateActivity(
  userId: string,
  activityId: string,
  input: UpdateActivityInput
): Promise<ActivityRecord | null> {
  const list = await listActivities(userId);
  const current = list.find((a) => a.activityId === activityId);
  if (!current) return null;

  const nextType = input.activityType ?? current.activityType;
  const nextDist = input.distanceKm ?? current.distanceKm;
  const est = calculateEmissionsEstimate(nextType, nextDist);

  const updated: ActivityRecord = {
    ...current,
    activityType: nextType,
    activityLabel: est.modeLabel,
    distanceKm: est.distanceKm,
    estimatedCO2eKg: est.estimatedCO2eKg,
    baselineAvoidedCO2eKg: est.estimatedAvoidedCO2eKg,
    emissionFactorReference: `${est.factorValue} ${est.unit} (${est.source})`,
    activityDate: input.activityDate ?? current.activityDate,
    notes: input.notes ?? current.notes,
    updatedAt: new Date().toISOString(),
  };

  if (isMongoConnected()) {
    await SustainableActivity.updateOne(
      { activityId, userId },
      {
        $set: {
          activityType: updated.activityType,
          distanceKm: updated.distanceKm,
          estimatedCO2eKg: updated.estimatedCO2eKg,
          baselineAvoidedCO2eKg: updated.baselineAvoidedCO2eKg,
          emissionFactorReference: updated.emissionFactorReference,
          activityDate: updated.activityDate,
          notes: updated.notes,
        },
      }
    );
  } else {
    const store = ensureStore(userId);
    const idx = store.findIndex((a) => a.activityId === activityId);
    if (idx !== -1) store[idx] = updated;
  }

  return updated;
}

export async function deleteActivity(
  userId: string,
  activityId: string
): Promise<boolean> {
  if (isMongoConnected()) {
    const res = await SustainableActivity.deleteOne({ activityId, userId });
    return (res.deletedCount || 0) > 0;
  }

  const store = ensureStore(userId);
  const idx = store.findIndex((a) => a.activityId === activityId);
  if (idx === -1) return false;
  store.splice(idx, 1);
  return true;
}
