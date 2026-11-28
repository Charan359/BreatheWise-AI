import { isGeminiConfigured } from '../config/geminiConfig';
import { getAirQualityAnalytics, parseAnalyticsRange } from './analyticsService';
import { evaluateUserAchievements } from './achievementService';
import { generateGeminiJson } from './geminiService';
import { getImpactSummary } from './impactTrackerService';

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

export async function generateAdvancedInsights(params: {
  city?: string;
  range?: string;
  userId?: string;
}): Promise<AdvancedInsightsResponse> {
  const range = parseAnalyticsRange(params.range);
  const userId = params.userId || 'default-session';
  const nowIso = new Date().toISOString();

  const [aqAnalytics, impact, achievements] = await Promise.all([
    getAirQualityAnalytics({ city: params.city, range }),
    getImpactSummary(userId),
    evaluateUserAchievements(userId),
  ]);

  const uncertaintyNote = aqAnalytics.isDemo
    ? 'Note: Historical air quality series uses the Phase 2 demonstration dataset (GOOGLE_AIR_QUALITY_API_KEY not set), and CO₂e figures are estimates.'
    : 'Observed Google Air Quality historical records are combined with estimated CO₂e savings (UK DESNZ/DEFRA 2024 factors). Correlation does not prove causation.';

  const buildFallbackInsights = (reason: string): AdvancedInsightsResponse => {
    const avg = aqAnalytics.summary.avgAqi;
    const min = aqAnalytics.summary.minAqi;
    const max = aqAnalytics.summary.maxAqi;

    return {
      city: aqAnalytics.city,
      range,
      periodOverview:
        avg !== null
          ? `Over the past ${range} in ${aqAnalytics.city}, AQI averaged ${avg} (range ${min}–${max} across ${aqAnalytics.recordCount} hourly records).`
          : `Historical air-quality records for ${aqAnalytics.city} are currently unavailable.`,
      pollutantsToWatch: [
        'PM2.5 and PM10 remain the primary particulate indicators to monitor during morning and evening traffic peaks.',
        'Nitrogen dioxide (NO₂) tends to rise alongside congested road corridors.',
      ],
      sustainableActivityProgress: `You have logged ${impact.totalActivities} sustainable trips (${impact.totalDistanceKm} km) with an estimated ${impact.totalEstimatedAvoidedCO2eKg} kg CO₂e avoided vs. a petrol car baseline, earning ${achievements.earnedCount} achievement badge(s).`,
      practicalOpportunities: [
        'Shift short car trips under 4 km to walking or cycling during lower-AQI midday windows.',
        'Use Metro or carpooling on high-traffic weekdays to steadily build your Green Champion progress.',
        'Submit neighborhood observations in the Community Impact Hub when you notice construction dust or smoke.',
      ],
      uncertaintyNote,
      isDemo: aqAnalytics.isDemo,
      isGeminiLive: false,
      statusExplanation: reason,
      generatedAt: nowIso,
    };
  };

  if (!isGeminiConfigured()) {
    return buildFallbackInsights(
      'Context-grounded demonstration insights shown because GEMINI_API_KEY is not configured.'
    );
  }

  const systemInstruction = `You are BreatheWise AI's Advanced Environmental Insights Analyst.
Summarize air-quality trends and the user's sustainable commuting progress using ONLY the provided data.
STRICT RULES:
1. NEVER invent AQI readings, pollutant levels, or CO2e numbers.
2. Clearly distinguish observed/historical trends from estimates and never claim correlation proves causation.
3. Never provide medical diagnoses.
4. Return ONLY valid JSON matching:
{
  "periodOverview": "2 sentence summary of what changed in the selected period",
  "pollutantsToWatch": ["bullet 1", "bullet 2"],
  "sustainableActivityProgress": "1-2 sentence summary of user's logged sustainable activity & badges",
  "practicalOpportunities": ["actionable opportunity 1", "actionable opportunity 2", "actionable opportunity 3"]
}`;

  const userPrompt = `CITY: ${aqAnalytics.city}, TIME RANGE: ${range}
HISTORICAL AQI SUMMARY: Avg=${aqAnalytics.summary.avgAqi}, Min=${aqAnalytics.summary.minAqi}, Max=${aqAnalytics.summary.maxAqi}, Records=${aqAnalytics.recordCount}
SUSTAINABLE IMPACT (ESTIMATE): Trips=${impact.totalActivities}, Distance=${impact.totalDistanceKm} km, AvoidedCO2e=${impact.totalEstimatedAvoidedCO2eKg} kg
ACHIEVEMENTS: ${achievements.earnedCount} earned (${achievements.totalPoints} pts)
Generate personalized long-term insights.`;

  try {
    const { data, model } = await generateGeminiJson<{
      periodOverview?: string;
      pollutantsToWatch?: string[];
      sustainableActivityProgress?: string;
      practicalOpportunities?: string[];
    }>(systemInstruction, userPrompt);

    return {
      city: aqAnalytics.city,
      range,
      periodOverview: String(
        data?.periodOverview || `Air quality overview for ${aqAnalytics.city} (${range}).`
      ),
      pollutantsToWatch: Array.isArray(data?.pollutantsToWatch)
        ? data.pollutantsToWatch.map(String).slice(0, 3)
        : ['Monitor PM2.5 and PM10 during peak traffic windows.'],
      sustainableActivityProgress: String(
        data?.sustainableActivityProgress ||
          `${impact.totalActivities} sustainable trips logged (${impact.totalEstimatedAvoidedCO2eKg} kg est. CO₂e avoided).`
      ),
      practicalOpportunities: Array.isArray(data?.practicalOpportunities)
        ? data.practicalOpportunities.map(String).slice(0, 4)
        : ['Prefer Metro or active travel for short daily commutes.'],
      uncertaintyNote,
      isDemo: aqAnalytics.isDemo,
      isGeminiLive: true,
      statusExplanation: `Generated by Gemini (${model}) from historical AQ & sustainable activity data.`,
      generatedAt: nowIso,
    };
  } catch {
    return buildFallbackInsights(
      'Context-grounded summary generated from live historical AQ and activity metrics (AI provider temporarily unavailable).'
    );
  }
}
