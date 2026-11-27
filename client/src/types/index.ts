export type PageRoute =
  | 'overview'
  | 'air-quality'
  | 'ai-assistant'
  | 'daily-planner'
  | 'indoor-coach'
  | 'family-safety'
  | 'smart-commute'
  | 'impact-tracker'
  | 'community-hub'
  | 'advanced-analytics'
  | 'achievements'
  | 'system-health'
  | 'reports'
  | 'settings';

export type AqiCategory =
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

// ==========================================
// Phase 2 Normalized Google Air Quality Types
// ==========================================

export type AirQualityStatus = 'live' | 'cached' | 'demo' | 'unavailable';

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
  city: string;
  state?: string;
  country?: string;
  formattedAddress?: string;
}

export interface AirQualityIndex {
  code: string;
  displayName: string;
  aqi: number;
  aqiDisplay: string;
  category: string;
  dominantPollutant?: string;
  color: {
    red: number;
    green: number;
    blue: number;
    hex: string;
  };
}

export interface Pollutant {
  code: string;
  displayName: string;
  fullName: string;
  concentration: number | null;
  unit: string;
  available: boolean;
  additionalInfo?: {
    sources?: string;
    effects?: string;
  };
}

export interface HealthRecommendation {
  generalPopulation?: string;
  elderly?: string;
  lungDiseasePopulation?: string;
  heartDiseasePopulation?: string;
  athletes?: string;
  pregnantWomen?: string;
  children?: string;
}

export interface ForecastRecord {
  dateTime: string;
  indexes: AirQualityIndex[];
  primaryIndex: AirQualityIndex;
  pollutants: Pollutant[];
  healthRecommendations?: HealthRecommendation;
}

export interface HistoricalRecord {
  dateTime: string;
  indexes: AirQualityIndex[];
  primaryIndex: AirQualityIndex;
  pollutants: Pollutant[];
}

export interface AirQualityResponse {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  dateTime: string;
  regionCode: string;
  location: LocationCoordinates;
  primaryIndex: AirQualityIndex;
  indexes: AirQualityIndex[];
  pollutants: Pollutant[];
  healthRecommendations: HealthRecommendation;
  heatmapAvailable: boolean;
  statusExplanation: string;
}

export interface ForecastApiResponse {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  location: LocationCoordinates;
  hoursRequested: number;
  records: ForecastRecord[];
  statusExplanation: string;
}

export interface HistoryApiResponse {
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'demonstration-dataset';
  isDemo: boolean;
  cached: boolean;
  retrievedAt: string;
  location: LocationCoordinates;
  hoursRequested: number;
  records: HistoricalRecord[];
  statusExplanation: string;
}

export interface AirQualityApiError {
  code:
    | 'INVALID_COORDINATES'
    | 'INVALID_PARAMETERS'
    | 'API_QUOTA_OR_PERMISSION'
    | 'UPSTREAM_TIMEOUT'
    | 'UPSTREAM_ERROR'
    | 'NO_DATA'
    | 'RATE_LIMITED'
    | 'NETWORK_ERROR';
  message: string;
  retryable: boolean;
  details?: string;
}

// ==========================================
// Phase 1 Core Domain Types (Preserved)
// ==========================================

export interface PollutantData {
  id: string;
  name: string;
  formula: string;
  value: number;
  unit: string;
  safeLimit: number;
  dotColor: string;
  description: string;
}

export interface WeatherData {
  temperature: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  uvIndex: number;
  visibility: string;
}

export interface HourlyAqiPoint {
  time: string;
  aqi: number;
  label?: string;
}

export interface AirQualityData {
  city: string;
  state: string;
  aqi: number;
  category: AqiCategory;
  lastUpdated: string;
  advisoryMessage: string;
  pollutants: PollutantData[];
  weather: WeatherData;
  trend24h: HourlyAqiPoint[];
  isDemoData: boolean;
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  category: 'outdoor' | 'indoor' | 'commute' | 'health';
  icon: 'alert' | 'home' | 'car' | 'shield' | 'wind';
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age: number;
  avatarInitials: string;
  avatarColor: string;
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  conditions: string[];
  dailyGuidance: string;
  recommendedMask: string;
  outdoorAllowed: boolean;
}

export interface UserProfile {
  name: string;
  initials: string;
  email: string;
  city: string;
  role: string;
  aqiAlertThreshold: number;
  preferredScale: 'US AQI' | 'India NAQI';
}

export interface DailyRoutine {
  id: string;
  timeSlot: string;
  period: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  activity: string;
  location: 'Outdoor' | 'Indoor' | 'Commute';
  predictedAqi: number;
  safetyLevel: 'Optimal' | 'Caution' | 'Avoid';
  aiTip: string;
  completed: boolean;
}

export interface EnvironmentalImpact {
  co2SavedKg: number;
  cleanCommuteKm: number;
  treesEquivalent: number;
  cleanAirScore: number;
  streakDays: number;
  monthlyData: {
    month: string;
    co2Saved: number;
    cleanKm: number;
  }[];
  badges: {
    id: string;
    title: string;
    description: string;
    earned: boolean;
  }[];
}

export interface IndoorRoom {
  id: string;
  name: string;
  aqi: number;
  pm25: number;
  co2Ppm: number;
  humidity: number;
  purifierActive: boolean;
  purifierMode: 'Auto' | 'Sleep' | 'Turbo' | 'Off';
  recommendation: string;
}

export interface CommuteRoute {
  id: string;
  name: string;
  mode: 'Metro + Walk' | 'Electric Cab' | 'Cycling' | 'Car (Peak Traffic)';
  durationMin: number;
  distanceKm: number;
  avgAqiExposure: number;
  co2EmissionKg: number;
  recommended: boolean;
  highlights: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  severity: 'warning' | 'info' | 'success';
}

export interface MonitoringStation {
  id: string;
  city: string;
  state: string;
  stationName: string;
  aqi: number;
  category: AqiCategory;
  mapX: number;
  mapY: number;
}

// ==========================================
// Phase 3 Gemini AI Intelligence Types
// ==========================================

export interface HouseholdMemberInput {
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

export interface AIConversationSummary {
  conversationId: string;
  sessionId: string;
  title: string;
  city: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface AIMessageRecord {
  messageId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  structuredResponse?: StructuredAiResponse;
  createdAt: string;
}

export interface AIDailyPlanItem {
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

export interface AIDailyPlanResponse {
  city: string;
  generatedAt: string;
  bestWindowSummary: string;
  items: AIDailyPlanItem[];
  dataSource: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export type AIRecommendationCategory = 'outdoor' | 'indoor' | 'routine' | 'travel' | 'lifestyle';

export interface AIRecommendationItem {
  id: string;
  category: AIRecommendationCategory;
  title: string;
  description: string;
  priority: 'High' | 'Medium' | 'Low';
  supportingAqi: number | null;
  supportingTimestamp: string;
  sourceLabel: string;
}

export interface AIRecommendationsResponse {
  city: string;
  generatedAt: string;
  items: AIRecommendationItem[];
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

export type AgeGroup = 'Child' | 'Adult' | 'Senior';

export type ActivityPreference =
  | 'Outdoor Exercise'
  | 'School Commute'
  | 'Office Commute'
  | 'Indoor Activities'
  | 'Sports'
  | 'Walking';

export interface FamilyMemberRecord {
  id: string;
  sessionId?: string;
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  activityPreferences: ActivityPreference[];
  sensitivityLevel: 'Low' | 'Moderate' | 'High';
  hasRespiratorySensitivity: boolean;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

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
  ageGroup: AgeGroup;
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

// ==========================================
// Phase 5 Smart Commute & Impact Tracker Types
// ==========================================

export type TransportModeId =
  | 'metro_transit'
  | 'bus'
  | 'ev_cab'
  | 'carpool'
  | 'cycling'
  | 'walking'
  | 'car_petrol';

export interface RoutePoint {
  name: string;
  latitude: number;
  longitude: number;
}

export interface ComputedRouteResult {
  origin: RoutePoint;
  destination: RoutePoint;
  travelMode: TransportModeId;
  googleTravelMode: 'DRIVE' | 'TRANSIT' | 'BICYCLE' | 'WALK';
  distanceKm: number;
  durationMin: number;
  staticDurationMin: number;
  trafficStatus: string;
  polylinePoints: Array<{ lat: number; lng: number }>;
  warnings: string[];
  source: 'google-routes-api' | 'demonstration-haversine';
  isDemo: boolean;
  statusExplanation: string;
}

export interface EmissionsEstimate {
  transportType: TransportModeId;
  modeLabel: string;
  distanceKm: number;
  estimatedCO2eKg: number;
  baselineCarCO2eKg: number;
  estimatedAvoidedCO2eKg: number;
  factorValue: number;
  unit: string;
  source: string;
  methodologyNote: string;
  isEstimate: true;
}

export interface PlannedCommuteOption {
  route: ComputedRouteResult;
  emissions: EmissionsEstimate;
  recommended: boolean;
  exposureLevel: 'Low' | 'Moderate' | 'Elevated';
}

export interface CommuteComparisonResponse {
  origin: RoutePoint;
  destination: RoutePoint;
  options: PlannedCommuteOption[];
}

export interface CommuteRecommendationResponse {
  city: string;
  origin: string;
  destination: string;
  headline: string;
  bestCommuteWindow: string;
  recommendedMode: string;
  explanation: string;
  walkingAndCyclingSuitability: string;
  precautions: string[];
  alternatives: string[];
  aqiContext: {
    aqi: number | null;
    category: string;
    pm25: string;
    pm10: string;
    isDemo: boolean;
  };
  dataSourceNote: string;
  timestamp: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
}

export interface SustainableActivityRecord {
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

export interface EmissionFactorDefinition {
  transportType: TransportModeId;
  label: string;
  factorValue: number;
  unit: string;
  occupancyAssumption: string;
  source: string;
  methodology: string;
  lastUpdated: string;
}

export interface ImpactSummaryResponse {
  totalActivities: number;
  totalDistanceKm: number;
  totalEstimatedCO2eKg: number;
  totalEstimatedAvoidedCO2eKg: number;
  baselineCarEquivalentKg: number;
  estimatedTreesEquivalent: number;
  modeBreakdown: Array<{
    mode: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
    trips: number;
  }>;
  methodologyNote: string;
  isEstimate: true;
}

export interface WeeklyImpactResponse {
  period: string;
  days: Array<{
    date: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
  }>;
  isEstimate: true;
}

export interface MonthlyImpactResponse {
  period: string;
  months: Array<{
    monthKey: string;
    label: string;
    distanceKm: number;
    estimatedCO2eKg: number;
    estimatedAvoidedCO2eKg: number;
  }>;
  emissionFactors: EmissionFactorDefinition[];
  isEstimate: true;
}

// ==========================================
// Phase 6 Community, Analytics & Achievements
// ==========================================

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

export interface ChallengeProgressItem {
  challengeId: string;
  title: string;
  description: string;
  challengeCategory: string;
  targetValue: number;
  targetUnit: 'km' | 'trips' | 'reports';
  badgeReward: string;
  joined: boolean;
  progress: number;
  percentComplete: number;
  completionStatus: 'Not Joined' | 'In Progress' | 'Completed';
  countedActivityIds: string[];
  joinedAt?: string;
  completedAt?: string;
}

export interface CommunityImpactDashboardData {
  individualImpact: {
    userId: string;
    totalActivities: number;
    totalDistanceKm: number;
    estimatedAvoidedCO2eKg: number;
    completedChallenges: number;
    submittedReports: number;
  };
  communityImpact: {
    activeParticipants: number;
    totalObservationsSubmitted: number;
    acknowledgedObservations: number;
    totalRecordedActivities: number;
    totalCompletedChallenges: number;
    estimatedCommunityAvoidedCO2eKg: number;
    isDemoCommunityBaseline: boolean;
  };
  transparencyNote: string;
}

export type AnalyticsRange = '24h' | '7d' | '14d' | '30d';

export interface AirQualityAnalyticsResponse {
  city: string;
  range: AnalyticsRange;
  hoursRequested: number;
  recordCount: number;
  summary: {
    avgAqi: number | null;
    minAqi: number | null;
    maxAqi: number | null;
  };
  trendSeries: Array<{
    timestamp: string;
    label: string;
    aqi: number;
    pm25: number | null;
    pm10: number | null;
    no2: number | null;
    category: string;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
    percentage: number;
  }>;
  forecastSeries: Array<{
    timestamp: string;
    label: string;
    aqi: number;
    category: string;
  }>;
  cityComparisons: Array<{
    city: string;
    aqi: number;
    category: string;
    isDemo: boolean;
  }>;
  source: string;
  isDemo: boolean;
  methodologyNote: string;
}

export interface AdvancedInsightsResponse {
  city: string;
  range: string;
  periodOverview: string;
  pollutantsToWatch: string[];
  sustainableActivityProgress: string;
  practicalOpportunities: string[];
  uncertaintyNote: string;
  isDemo: boolean;
  isGeminiLive: boolean;
  statusExplanation: string;
  generatedAt: string;
}

export interface UserAchievementStatus {
  achievementId: string;
  title: string;
  description: string;
  badgeType: 'eco' | 'commute' | 'community' | 'milestone';
  eligibilityCriteria: string;
  points: number;
  targetValue: number;
  unit: string;
  earned: boolean;
  currentProgress: number;
  percentComplete: number;
  earnedAt?: string;
}

export interface PrivacyLeaderboardEntry {
  rank: number;
  alias: string;
  estimatedAvoidedCO2eKg: number;
  badgesEarned: number;
  isCurrentUser: boolean;
}

export interface UserAchievementsResponse {
  achievements: UserAchievementStatus[];
  totalPoints: number;
  earnedCount: number;
  leaderboard: PrivacyLeaderboardEntry[];
}
