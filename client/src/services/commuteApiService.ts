import {
  CommuteComparisonResponse,
  CommuteRecommendationResponse,
  ImpactSummaryResponse,
  LocationCoordinates,
  MonthlyImpactResponse,
  PlannedCommuteOption,
  SustainableActivityRecord,
  TransportModeId,
  WeeklyImpactResponse,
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

export async function planCommuteApi(params: {
  origin: string;
  destination: string;
  travelMode: TransportModeId;
  outdoorAqi?: number | null;
}): Promise<PlannedCommuteOption> {
  return requestJson(`${API_BASE}/commute/plan`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function compareCommuteApi(params: {
  origin: string;
  destination: string;
  outdoorAqi?: number | null;
}): Promise<CommuteComparisonResponse> {
  return requestJson(`${API_BASE}/commute/compare`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchCommuteRecommendations(params: {
  origin: string;
  destination: string;
  distanceKm?: number;
  selectedMode?: string;
  location: LocationCoordinates;
}): Promise<CommuteRecommendationResponse> {
  return requestJson(`${API_BASE}/commute/recommendations`, {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchActivities(userId = 'default-session'): Promise<SustainableActivityRecord[]> {
  const res = await requestJson<{ activities: SustainableActivityRecord[] }>(
    `${API_BASE}/activities?userId=${encodeURIComponent(userId)}`
  );
  return res.activities || [];
}

export async function createActivityApi(payload: {
  activityType: TransportModeId;
  distanceKm: number;
  activityDate: string;
  notes?: string;
  userId?: string;
}): Promise<{ activity: SustainableActivityRecord; activities: SustainableActivityRecord[] }> {
  return requestJson(`${API_BASE}/activities`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateActivityApi(
  activityId: string,
  payload: {
    activityType?: TransportModeId;
    distanceKm?: number;
    activityDate?: string;
    notes?: string;
    userId?: string;
  }
): Promise<{ activity: SustainableActivityRecord; activities: SustainableActivityRecord[] }> {
  return requestJson(`${API_BASE}/activities/${encodeURIComponent(activityId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteActivityApi(
  activityId: string,
  userId = 'default-session'
): Promise<{ deleted: boolean; activities: SustainableActivityRecord[] }> {
  return requestJson(
    `${API_BASE}/activities/${encodeURIComponent(activityId)}?userId=${encodeURIComponent(userId)}`,
    { method: 'DELETE' }
  );
}

export async function fetchImpactSummary(userId = 'default-session'): Promise<ImpactSummaryResponse> {
  return requestJson(`${API_BASE}/impact/summary?userId=${encodeURIComponent(userId)}`);
}

export async function fetchWeeklyImpact(userId = 'default-session'): Promise<WeeklyImpactResponse> {
  return requestJson(`${API_BASE}/impact/weekly?userId=${encodeURIComponent(userId)}`);
}

export async function fetchMonthlyImpact(userId = 'default-session'): Promise<MonthlyImpactResponse> {
  return requestJson(`${API_BASE}/impact/monthly?userId=${encodeURIComponent(userId)}`);
}
