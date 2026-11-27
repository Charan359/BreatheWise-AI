import {
  AIConversationSummary,
  AIDailyPlanResponse,
  AIMessageRecord,
  AIRecommendationsResponse,
  HouseholdMemberInput,
  IndoorGuidanceResponse,
  LocationCoordinates,
  StructuredAiResponse,
  UserSchedulePreferences,
} from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || `AI service error (${res.status})`);
  }
  return json as T;
}

export async function fetchAiHealth(): Promise<{
  status: string;
  geminiConfigured: boolean;
  model: string;
  mode: string;
}> {
  const res = await fetch(`${API_BASE}/ai/health`);
  return res.json();
}

export async function sendAiChat(params: {
  message: string;
  conversationId?: string;
  location: LocationCoordinates;
  householdMembers?: HouseholdMemberInput[];
  preferences?: UserSchedulePreferences;
}): Promise<{ conversationId: string; response: StructuredAiResponse }> {
  return postJson('/ai/chat', params);
}

export async function fetchAiDailyPlan(params: {
  location: LocationCoordinates;
  householdMembers?: HouseholdMemberInput[];
  preferences?: UserSchedulePreferences;
}): Promise<AIDailyPlanResponse> {
  return postJson('/ai/daily-plan', params);
}

export async function fetchAiRecommendations(params: {
  location: LocationCoordinates;
  householdMembers?: HouseholdMemberInput[];
  preferences?: UserSchedulePreferences;
}): Promise<AIRecommendationsResponse> {
  return postJson('/ai/recommendations', params);
}

export async function fetchAiIndoorGuidance(params: {
  question: string;
  location: LocationCoordinates;
  householdMembers?: HouseholdMemberInput[];
  preferences?: UserSchedulePreferences;
}): Promise<IndoorGuidanceResponse> {
  return postJson('/ai/indoor-guidance', params);
}

export async function fetchAiConversations(): Promise<AIConversationSummary[]> {
  const res = await fetch(`${API_BASE}/ai/conversations`);
  const json = await res.json();
  return json.conversations || [];
}

export async function fetchConversationMessages(conversationId: string): Promise<AIMessageRecord[]> {
  const res = await fetch(`${API_BASE}/ai/conversations/${encodeURIComponent(conversationId)}`);
  const json = await res.json();
  return json.messages || [];
}

export async function deleteAiConversation(conversationId: string): Promise<void> {
  await fetch(`${API_BASE}/ai/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
}
