import {
  ActivityPreference,
  AgeGroup,
  AIRecommendationsResponse,
  FamilyDailyPlanResponse,
  FamilyMemberRecord,
  LocationCoordinates,
  RoomGuidanceResponse,
  RoomType,
  UserSchedulePreferences,
  VentilationGuidanceResponse,
} from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || `Request failed (${res.status})`);
  }
  return json as T;
}

export async function fetchFamilyMembers(
  sessionId = 'default-session'
): Promise<FamilyMemberRecord[]> {
  const res = await requestJson<{ members: FamilyMemberRecord[] }>(
    `${API_BASE}/family?sessionId=${encodeURIComponent(sessionId)}`
  );
  return res.members || [];
}

export interface SaveFamilyMemberPayload {
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  activityPreferences: ActivityPreference[];
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  hasRespiratorySensitivity: boolean;
  notes?: string;
}

export async function createFamilyMember(
  payload: SaveFamilyMemberPayload,
  sessionId = 'default-session'
): Promise<{ member: FamilyMemberRecord; members: FamilyMemberRecord[] }> {
  return requestJson(`${API_BASE}/family/members`, {
    method: 'POST',
    body: JSON.stringify({ ...payload, sessionId }),
  });
}

export async function updateFamilyMemberApi(
  id: string,
  payload: Partial<SaveFamilyMemberPayload>,
  sessionId = 'default-session'
): Promise<{ member: FamilyMemberRecord; members: FamilyMemberRecord[] }> {
  return requestJson(`${API_BASE}/family/members/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ ...payload, sessionId }),
  });
}

export async function deleteFamilyMemberApi(
  id: string,
  sessionId = 'default-session'
): Promise<{ deleted: boolean; members: FamilyMemberRecord[] }> {
  return requestJson(
    `${API_BASE}/family/members/${encodeURIComponent(id)}?sessionId=${encodeURIComponent(sessionId)}`,
    { method: 'DELETE' }
  );
}

export async function fetchFamilyRecommendations(
  location: LocationCoordinates,
  sessionId = 'default-session'
): Promise<AIRecommendationsResponse> {
  const params = new URLSearchParams({
    sessionId,
    city: location.city,
    lat: String(location.latitude),
    lng: String(location.longitude),
  });
  return requestJson(`${API_BASE}/family/recommendations?${params.toString()}`);
}

export async function fetchFamilyDailyPlan(params: {
  location: LocationCoordinates;
  preferences?: UserSchedulePreferences;
  sessionId?: string;
}): Promise<FamilyDailyPlanResponse> {
  return requestJson(`${API_BASE}/family/daily-plan`, {
    method: 'POST',
    body: JSON.stringify({
      sessionId: params.sessionId || 'default-session',
      location: params.location,
      preferences: params.preferences,
    }),
  });
}

export async function fetchRoomAnalysis(params: {
  roomType: RoomType;
  location: LocationCoordinates;
  householdMembers?: Array<{
    name: string;
    ageGroup: AgeGroup;
    sensitivityLevel: 'Low' | 'Moderate' | 'High';
    hasRespiratorySensitivity?: boolean;
  }>;
  preferences?: UserSchedulePreferences;
}): Promise<RoomGuidanceResponse> {
  return requestJson(`${API_BASE}/indoor-air/room-analysis`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchVentilationGuidance(params: {
  roomType?: RoomType;
  location: LocationCoordinates;
  householdMembers?: Array<{
    name: string;
    ageGroup: AgeGroup;
    sensitivityLevel: 'Low' | 'Moderate' | 'High';
    hasRespiratorySensitivity?: boolean;
  }>;
  preferences?: UserSchedulePreferences;
}): Promise<VentilationGuidanceResponse> {
  return requestJson(`${API_BASE}/indoor-air/ventilation-guidance`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
