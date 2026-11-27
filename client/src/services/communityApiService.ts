import {
  AdvancedInsightsResponse,
  AirQualityAnalyticsResponse,
  AnalyticsRange,
  ChallengeProgressItem,
  CommunityImpactDashboardData,
  CommunityReportRecord,
  LocationCoordinates,
  ReportCategory,
  UserAchievementsResponse,
  VerificationStatus,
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

export async function fetchCommunityReports(city?: string): Promise<CommunityReportRecord[]> {
  const q = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
  const res = await requestJson<{ reports: CommunityReportRecord[] }>(
    `${API_BASE}/community/reports${q}`
  );
  return res.reports || [];
}

export async function submitCommunityReportApi(payload: {
  reportCategory: ReportCategory;
  description: string;
  city: string;
  areaLabel: string;
  latitude?: number;
  longitude?: number;
  displayAlias?: string;
  optionalImage?: string;
}): Promise<{ report: CommunityReportRecord; reports: CommunityReportRecord[] }> {
  return requestJson(`${API_BASE}/community/reports`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateCommunityReportStatusApi(
  reportId: string,
  status: VerificationStatus
): Promise<{ report: CommunityReportRecord }> {
  return requestJson(`${API_BASE}/community/reports/${encodeURIComponent(reportId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function fetchCommunityImpact(
  userId = 'default-session'
): Promise<CommunityImpactDashboardData> {
  return requestJson(`${API_BASE}/community/impact?userId=${encodeURIComponent(userId)}`);
}

export async function fetchChallengeProgress(
  userId = 'default-session'
): Promise<ChallengeProgressItem[]> {
  const res = await requestJson<{ challenges: ChallengeProgressItem[] }>(
    `${API_BASE}/challenges/progress?userId=${encodeURIComponent(userId)}`
  );
  return res.challenges || [];
}

export async function joinChallengeApi(
  challengeId: string,
  userId = 'default-session'
): Promise<{ challenges: ChallengeProgressItem[] }> {
  return requestJson(`${API_BASE}/challenges/${encodeURIComponent(challengeId)}/join`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function fetchAirQualityAnalytics(
  location: LocationCoordinates,
  range: AnalyticsRange
): Promise<AirQualityAnalyticsResponse> {
  const params = new URLSearchParams({
    city: location.city,
    lat: String(location.latitude),
    lng: String(location.longitude),
    range,
  });
  return requestJson(`${API_BASE}/analytics/air-quality?${params.toString()}`);
}

export async function fetchAdvancedInsights(
  city: string,
  range: AnalyticsRange,
  userId = 'default-session'
): Promise<AdvancedInsightsResponse> {
  const params = new URLSearchParams({ city, range, userId });
  return requestJson(`${API_BASE}/insights/advanced?${params.toString()}`);
}

export async function fetchUserAchievements(
  userId = 'default-session'
): Promise<UserAchievementsResponse> {
  return requestJson(`${API_BASE}/achievements/user?userId=${encodeURIComponent(userId)}`);
}
