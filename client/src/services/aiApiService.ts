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

import { API_BASE, requestJson } from './apiClient';

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  return requestJson<T>(`${API_BASE}${path}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function fetchAiHealth(): Promise<{
  status: string;
  geminiConfigured: boolean;
  model: string;
  mode: string;
}> {
  return requestJson(`${API_BASE}/ai/health`);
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
  const json = await requestJson<{ conversations?: AIConversationSummary[] }>(
    `${API_BASE}/ai/conversations`
  );
  return json.conversations || [];
}

export async function fetchConversationMessages(conversationId: string): Promise<AIMessageRecord[]> {
  const json = await requestJson<{ messages?: AIMessageRecord[] }>(
    `${API_BASE}/ai/conversations/${encodeURIComponent(conversationId)}`
  );
  return json.messages || [];
}

export async function deleteAiConversation(conversationId: string): Promise<void> {
  await requestJson<void>(`${API_BASE}/ai/conversations/${encodeURIComponent(conversationId)}`, {
    method: 'DELETE',
  });
}
