import { AirQualityResponse, ForecastRecord, HistoricalRecord, LocationCoordinates } from './airQuality';

export interface HouseholdMemberProfile {
  name: string;
  ageGroup: 'Child' | 'Adult' | 'Senior';
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  hasRespiratorySensitivity?: boolean;
  notes?: string;
}

export interface UserSchedulePreferences {
  wakeTime: string;
  workSchedule: string;
  outdoorPreference: 'Morning Walk/Run' | 'Evening Exercise' | 'Light Stroll' | 'Minimal Outdoor';
  travelPreference: 'Public Transit / Metro' | 'Cycling / Walking' | 'Carpool / EV' | 'Mixed Commute';
}

export interface GroundedAirContext {
  location: LocationCoordinates;
  airQualityAvailable: boolean;
  current: AirQualityResponse | null;
  forecast24h: ForecastRecord[];
  history24h: HistoricalRecord[];
  householdMembers: HouseholdMemberProfile[];
  preferences: UserSchedulePreferences;
  contextError?: string;
}

export interface StructuredAiResponse {
  shortAnswer: string;
  currentContextSummary: string;
  recommendedActions: string[];
  explanation: string;
  warnings: string[];
  followUpQuestions: string[];
  dataSource: string;
  timestamp: string;
  aqiContext: {
    city: string;
    aqi: number | null;
    category: string;
    dominantPollutant: string | null;
    isDemo: boolean;
    available: boolean;
  };
  isGeminiLive: boolean;
  statusExplanation: string;
}

export interface DailyPlanItem {
  id: string;
  timeSlot: string;
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  activity: string;
  reason: string;
  aqiContext: string;
  priority: 'High' | 'Medium' | 'Low';
  safetyLevel: 'Optimal' | 'Caution' | 'Avoid';
  predictedAqi: number | null;
  alternative: string;
  completed?: boolean;
}

export interface DailyPlanResponse {
  city: string;
  generatedAt: string;
  bestWindowSummary: string;
  items: DailyPlanItem[];
  dataSource: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export type RecommendationCategory = 'outdoor' | 'indoor' | 'routine' | 'travel' | 'lifestyle';

export interface AiRecommendationItem {
  id: string;
  category: RecommendationCategory;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  supportingAqi: number | null;
  supportingTimestamp: string;
  sourceLabel: string;
}

export interface RecommendationsResponse {
  city: string;
  generatedAt: string;
  items: AiRecommendationItem[];
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export interface IndoorGuidanceResponse {
  shortAnswer: string;
  ventilationWindow: string;
  roomActions: string[];
  householdTips: string[];
  smogPrecautions: string[];
  outdoorVsIndoorNote: string;
  dataSource: string;
  timestamp: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

// ==========================================
// Phase 4 Family Safety & Indoor Air Types
// ==========================================

export type RoomType = 'living-room' | 'bedroom' | 'kitchen' | 'study-room';

export interface RoomGuidanceResponse {
  roomType: RoomType;
  roomLabel: string;
  summary: string;
  commonPollutionSources: string[];
  immediateActions: string[];
  filtrationAndCleaningTips: string[];
  ventilationAdvice: string;
  outdoorAqiContext: {
    city: string;
    aqi: number | null;
    category: string;
    isDemo: boolean;
  };
  outdoorVsIndoorNote: string;
  timestamp: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export interface VentilationGuidanceResponse {
  shouldVentilateNow: boolean;
  verdict: 'Recommended' | 'Brief Window Only' | 'Keep Closed';
  headline: string;
  bestTimeWindow: string;
  reasoning: string;
  roomSpecificNotes: string[];
  forecastOutlook: string;
  outdoorVsIndoorNote: string;
  outdoorAqi: number | null;
  outdoorCategory: string;
  timestamp: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export interface FamilyMemberDailyGuidance {
  memberId: string;
  memberName: string;
  ageGroup: 'Child' | 'Adult' | 'Senior';
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  recommendedOutdoorWindow: string;
  activitiesToFavor: string[];
  precautions: string[];
}

export interface FamilyDailyPlanResponse {
  city: string;
  generatedAt: string;
  householdSummary: string;
  bestFamilyWindow: string;
  memberGuidance: FamilyMemberDailyGuidance[];
  sharedHouseholdActions: string[];
  medicalDisclaimer: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}
