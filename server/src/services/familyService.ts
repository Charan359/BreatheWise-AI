import mongoose from 'mongoose';

// ─── Types ─────────────────────────────────────────────────────
export type AgeGroup = 'Child' | 'Adult' | 'Senior';
export type SensitivityLevel = 'Low' | 'Moderate' | 'High';
export type ActivityPreference =
  | 'Outdoor Exercise'
  | 'School Commute'
  | 'Office Commute'
  | 'Indoor Activities'
  | 'Sports'
  | 'Walking';

export interface FamilyMemberRecord {
  id: string;
  sessionId: string;
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  activityPreferences: ActivityPreference[];
  sensitivityLevel: SensitivityLevel;
  hasRespiratorySensitivity: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFamilyMemberInput {
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  activityPreferences?: ActivityPreference[];
  sensitivityLevel?: SensitivityLevel;
  hasRespiratorySensitivity?: boolean;
  notes?: string;
}

export interface UpdateFamilyMemberInput {
  name?: string;
  relation?: string;
  ageGroup?: AgeGroup;
  activityPreferences?: ActivityPreference[];
  sensitivityLevel?: SensitivityLevel;
  hasRespiratorySensitivity?: boolean;
  notes?: string;
}

// ─── Validation ────────────────────────────────────────────────
const VALID_AGE_GROUPS: AgeGroup[] = ['Child', 'Adult', 'Senior'];
const VALID_SENSITIVITY: SensitivityLevel[] = ['Low', 'Moderate', 'High'];
const VALID_ACTIVITIES: ActivityPreference[] = [
  'Outdoor Exercise',
  'School Commute',
  'Office Commute',
  'Indoor Activities',
  'Sports',
  'Walking',
];

function generateId(): string {
  try {
    return `fm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  } catch {
    return `fm_${Date.now()}`;
  }
}

export function validateCreateInput(input: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: CreateFamilyMemberInput;
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object.'] };
  }
  const body = input as Record<string, unknown>;

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length < 1 || name.length > 50) {
    errors.push('Name is required and must be 1-50 characters.');
  }

  const relation = typeof body.relation === 'string' ? body.relation.trim() : '';
  if (!relation || relation.length < 1 || relation.length > 30) {
    errors.push('Relation/role is required and must be 1-30 characters.');
  }

  const ageGroup = body.ageGroup;
  if (!VALID_AGE_GROUPS.includes(ageGroup as AgeGroup)) {
    errors.push(`ageGroup must be one of: ${VALID_AGE_GROUPS.join(', ')}`);
  }

  const activityPreferences = Array.isArray(body.activityPreferences)
    ? body.activityPreferences.filter((a: string) => VALID_ACTIVITIES.includes(a as ActivityPreference))
    : [];

  const sensitivityLevel = VALID_SENSITIVITY.includes(body.sensitivityLevel as 'Low' | 'Moderate' | 'High')
    ? body.sensitivityLevel
    : 'Moderate';

  const hasRespiratorySensitivity =
    typeof body.hasRespiratorySensitivity === 'boolean'
      ? body.hasRespiratorySensitivity
      : false;

  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 200) : '';

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    sanitized: {
      name,
      relation,
      ageGroup: ageGroup as AgeGroup,
      activityPreferences: activityPreferences as ActivityPreference[],
      sensitivityLevel: sensitivityLevel as 'Low' | 'Moderate' | 'High',
      hasRespiratorySensitivity,
      notes,
    },
  };
}

export function validateUpdateInput(input: unknown): {
  valid: boolean;
  errors: string[];
  sanitized?: UpdateFamilyMemberInput;
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Request body must be a JSON object.'] };
  }

  const body = input as Record<string, unknown>;
  const sanitized: UpdateFamilyMemberInput = {};

  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 50) {
      errors.push('Name must be 1-50 characters.');
    } else {
      sanitized.name = name;
    }
  }

  if (body.relation !== undefined) {
    const relation = typeof body.relation === 'string' ? body.relation.trim() : '';
    if (!relation || relation.length > 30) {
      errors.push('Relation must be 1-30 characters.');
    } else {
      sanitized.relation = relation;
    }
  }

  if (body.ageGroup !== undefined) {
    if (!VALID_AGE_GROUPS.includes(body.ageGroup as AgeGroup)) {
      errors.push(`ageGroup must be one of: ${VALID_AGE_GROUPS.join(', ')}`);
    } else {
      sanitized.ageGroup = body.ageGroup as AgeGroup;
    }
  }

  if (body.activityPreferences !== undefined) {
    sanitized.activityPreferences = Array.isArray(body.activityPreferences)
      ? body.activityPreferences.filter((a: unknown): a is ActivityPreference =>
          typeof a === 'string' && VALID_ACTIVITIES.includes(a as ActivityPreference)
        )
      : [];
  }

  if (body.sensitivityLevel !== undefined) {
    if (!VALID_SENSITIVITY.includes(body.sensitivityLevel as 'Low' | 'Moderate' | 'High')) {
      errors.push(`sensitivityLevel must be one of: ${VALID_SENSITIVITY.join(', ')}`);
    } else {
      sanitized.sensitivityLevel = body.sensitivityLevel as 'Low' | 'Moderate' | 'High';
    }
  }

  if (body.hasRespiratorySensitivity !== undefined) {
    sanitized.hasRespiratorySensitivity =
      typeof body.hasRespiratorySensitivity === 'boolean'
        ? body.hasRespiratorySensitivity
        : false;
  }

  if (body.notes !== undefined) {
    sanitized.notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 200) : '';
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, errors: [], sanitized };
}

// ─── In-memory store (MongoDB-ready pattern) ──────────────────
const memFamilyMembers = new Map<string, FamilyMemberRecord[]>();

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

function getSessionKey(sessionId: string): string {
  return sessionId || 'default-session';
}

// Default demo family
const DEFAULT_FAMILY: Omit<FamilyMemberRecord, 'sessionId'>[] = [
  {
    id: 'fm_demo_aarav',
    name: 'Aarav',
    relation: 'Child',
    ageGroup: 'Child',
    activityPreferences: ['School Commute', 'Sports', 'Outdoor Exercise'],
    sensitivityLevel: 'High',
    hasRespiratorySensitivity: true,
    notes: 'Uses inhaler during winter smog.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fm_demo_rohan',
    name: 'Rohan',
    relation: 'Adult',
    ageGroup: 'Adult',
    activityPreferences: ['Office Commute', 'Walking', 'Outdoor Exercise'],
    sensitivityLevel: 'Low',
    hasRespiratorySensitivity: false,
    notes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fm_demo_meera',
    name: 'Meera',
    relation: 'Adult',
    ageGroup: 'Adult',
    activityPreferences: ['Indoor Activities', 'Walking'],
    sensitivityLevel: 'Moderate',
    hasRespiratorySensitivity: false,
    notes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'fm_demo_dadi',
    name: 'Dadi',
    relation: 'Senior',
    ageGroup: 'Senior',
    activityPreferences: ['Walking', 'Indoor Activities'],
    sensitivityLevel: 'High',
    hasRespiratorySensitivity: true,
    notes: 'Prefers staying indoors during haze.',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function ensureDefaultFamily(sessionId: string): FamilyMemberRecord[] {
  const key = getSessionKey(sessionId);
  if (!memFamilyMembers.has(key)) {
    memFamilyMembers.set(
      key,
      DEFAULT_FAMILY.map((m) => ({ ...m, sessionId: key }))
    );
  }
  return memFamilyMembers.get(key)!;
}

// ─── CRUD Operations ──────────────────────────────────────────

export async function listFamilyMembers(sessionId: string): Promise<FamilyMemberRecord[]> {
  // Currently in-memory only; MongoDB integration ready for future.
  return ensureDefaultFamily(sessionId);
}

export async function getFamilyMember(
  sessionId: string,
  memberId: string
): Promise<FamilyMemberRecord | null> {
  const members = ensureDefaultFamily(sessionId);
  return members.find((m) => m.id === memberId) || null;
}

export async function addFamilyMember(
  sessionId: string,
  input: CreateFamilyMemberInput
): Promise<FamilyMemberRecord> {
  const key = getSessionKey(sessionId);
  const members = ensureDefaultFamily(sessionId);

  if (members.length >= 10) {
    throw new Error('Maximum 10 household profiles per session.');
  }

  const now = new Date().toISOString();
  const record: FamilyMemberRecord = {
    id: generateId(),
    sessionId: key,
    name: input.name,
    relation: input.relation,
    ageGroup: input.ageGroup,
    activityPreferences: input.activityPreferences || [],
    sensitivityLevel: input.sensitivityLevel || 'Moderate',
    hasRespiratorySensitivity: input.hasRespiratorySensitivity || false,
    notes: input.notes || '',
    createdAt: now,
    updatedAt: now,
  };

  members.push(record);
  return record;
}

export async function updateFamilyMember(
  sessionId: string,
  memberId: string,
  input: UpdateFamilyMemberInput
): Promise<FamilyMemberRecord | null> {
  const members = ensureDefaultFamily(sessionId);
  const idx = members.findIndex((m) => m.id === memberId);
  if (idx === -1) return null;

  const existing = members[idx];
  const updated: FamilyMemberRecord = {
    ...existing,
    name: input.name ?? existing.name,
    relation: input.relation ?? existing.relation,
    ageGroup: input.ageGroup ?? existing.ageGroup,
    activityPreferences: input.activityPreferences ?? existing.activityPreferences,
    sensitivityLevel: input.sensitivityLevel ?? existing.sensitivityLevel,
    hasRespiratorySensitivity:
      input.hasRespiratorySensitivity ?? existing.hasRespiratorySensitivity,
    notes: input.notes ?? existing.notes,
    updatedAt: new Date().toISOString(),
  };

  members[idx] = updated;
  return updated;
}

export async function deleteFamilyMember(
  sessionId: string,
  memberId: string
): Promise<boolean> {
  const key = getSessionKey(sessionId);
  const members = ensureDefaultFamily(sessionId);
  const idx = members.findIndex((m) => m.id === memberId);
  if (idx === -1) return false;

  members.splice(idx, 1);
  return true;
}
