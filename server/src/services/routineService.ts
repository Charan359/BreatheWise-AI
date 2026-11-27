import { isGeminiConfigured } from '../config/geminiConfig';
import { DailyPlanItem, DailyPlanResponse, GroundedAirContext } from '../types/ai';
import { saveDailyRoutine } from './aiStore';
import { generateGeminiJson } from './geminiService';
import { buildDailyPlanPrompts } from './promptService';

function findForecastWindow(ctx: GroundedAirContext): {
  bestHourAqi: number | null;
  peakHourAqi: number | null;
} {
  if (!ctx.forecast24h || ctx.forecast24h.length === 0) {
    const base = ctx.current?.primaryIndex.aqi ?? null;
    return { bestHourAqi: base, peakHourAqi: base };
  }
  const aqis = ctx.forecast24h.map((f) => f.primaryIndex.aqi);
  return {
    bestHourAqi: Math.min(...aqis),
    peakHourAqi: Math.max(...aqis),
  };
}

function buildFallbackDailyPlan(ctx: GroundedAirContext): DailyPlanResponse {
  const nowIso = new Date().toISOString();
  const city = ctx.location.city;
  const curAqi = ctx.current?.primaryIndex.aqi ?? null;
  const { bestHourAqi, peakHourAqi } = findForecastWindow(ctx);
  const isDemo = ctx.current?.isDemo ?? true;
  const sensitiveMember = ctx.householdMembers.find(
    (m) => m.sensitivityLevel === 'High' || m.hasRespiratorySensitivity
  );

  const morningAqi = bestHourAqi ?? curAqi;
  const eveningAqi = peakHourAqi ?? curAqi;

  const items: DailyPlanItem[] = [
    {
      id: 'plan-1',
      timeSlot: `${ctx.preferences.wakeTime} – 07:30`,
      period: 'Morning',
      activity: ctx.preferences.outdoorPreference === 'Minimal Outdoor' ? 'Indoor Stretching & Hydration' : ctx.preferences.outdoorPreference,
      reason: `Aligned with your waking time (${ctx.preferences.wakeTime}) when dispersion starts improving.`,
      aqiContext: morningAqi !== null ? `Forecast ~${morningAqi} AQI` : 'AQ Data Unavailable',
      priority: 'High',
      safetyLevel: morningAqi !== null && morningAqi > 120 ? 'Caution' : 'Optimal',
      predictedAqi: morningAqi,
      alternative: 'Move workout indoors with light mobility exercises if haze is visible.',
      completed: false,
    },
    {
      id: 'plan-2',
      timeSlot: '08:30 – 09:30',
      period: 'Morning',
      activity: `Commute (${ctx.preferences.travelPreference})`,
      reason: `Supports your ${ctx.preferences.workSchedule} schedule while limiting roadside PM2.5 exposure.`,
      aqiContext: curAqi !== null ? `Current ${curAqi} AQI (${ctx.current?.primaryIndex.category})` : 'AQ Data Unavailable',
      priority: 'High',
      safetyLevel: curAqi !== null && curAqi > 100 ? 'Caution' : 'Optimal',
      predictedAqi: curAqi,
      alternative: 'Use Metro / enclosed transit and wear an N95 mask near heavy intersections.',
      completed: false,
    },
    {
      id: 'plan-3',
      timeSlot: '13:00 – 14:00',
      period: 'Afternoon',
      activity: 'Brief Room Ventilation & Midday Break',
      reason: 'Afternoon mixing height often lowers ground-level particulate buildup.',
      aqiContext: morningAqi !== null ? `Estimated ~${morningAqi} AQI` : 'General Guidance',
      priority: 'Medium',
      safetyLevel: morningAqi !== null && morningAqi > 150 ? 'Caution' : 'Optimal',
      predictedAqi: morningAqi,
      alternative: 'Keep windows closed and rely on recirculated HEPA filtration if outdoor AQI > 150.',
      completed: false,
    },
    {
      id: 'plan-4',
      timeSlot: '17:30 – 19:30',
      period: 'Evening',
      activity: sensitiveMember
        ? `Indoor Family Time (${sensitiveMember.name} Protection)`
        : 'Indoor Errands / Low-Emission Evening',
      reason: 'Evening traffic and cooling air frequently trap particulates near ground level.',
      aqiContext: eveningAqi !== null ? `Peak Forecast ~${eveningAqi} AQI` : 'General Precaution',
      priority: 'High',
      safetyLevel: eveningAqi !== null && eveningAqi > 130 ? 'Avoid' : 'Caution',
      predictedAqi: eveningAqi,
      alternative: 'Keep outdoor exposure brief; wear a well-fitted mask if commuting.',
      completed: false,
    },
    {
      id: 'plan-5',
      timeSlot: '21:30 – 22:30',
      period: 'Night',
      activity: 'Bedroom Air Prep & Sleep Mode',
      reason: 'Prepares clean overnight sleeping air for adults, children, and seniors.',
      aqiContext: curAqi !== null ? `Based on ${city} ${curAqi} AQI trend` : 'General Guidance',
      priority: 'Medium',
      safetyLevel: 'Optimal',
      predictedAqi: curAqi,
      alternative: 'Seal window gaps and run purifier on Sleep mode overnight.',
      completed: false,
    },
  ];

  return {
    city,
    generatedAt: nowIso,
    bestWindowSummary:
      morningAqi !== null
        ? `Best lower-exposure window for ${city} is early morning/midday (~${morningAqi} AQI); avoid heavy exertion during peak evening hours (~${eveningAqi} AQI).`
        : `General daily structure for ${city} (live AQI unavailable).`,
    items,
    dataSource: ctx.current?.source || 'demonstration-dataset',
    isDemo,
    isGeminiLive: false,
    statusExplanation:
      'Context-grounded demonstration daily plan shown because GEMINI_API_KEY is not configured.',
  };
}

export async function generatePersonalizedDailyPlan(
  ctx: GroundedAirContext,
  sessionId = 'default-session'
): Promise<DailyPlanResponse> {
  const nowIso = new Date().toISOString();
  const isDemo = ctx.current?.isDemo ?? true;

  if (!isGeminiConfigured()) {
    const fallback = buildFallbackDailyPlan(ctx);
    await saveDailyRoutine(sessionId, fallback);
    return fallback;
  }

  const { systemInstruction, userPrompt } = buildDailyPlanPrompts(ctx);
  const { data, model } = await generateGeminiJson<{
    bestWindowSummary?: string;
    items?: Array<Partial<DailyPlanItem>>;
  }>(systemInstruction, userPrompt);

  if (!Array.isArray(data?.items) || data.items.length === 0) {
    const fallback = buildFallbackDailyPlan(ctx);
    await saveDailyRoutine(sessionId, fallback);
    return fallback;
  }

  const validPeriods = new Set(['Morning', 'Afternoon', 'Evening', 'Night']);
  const validSafety = new Set(['Optimal', 'Caution', 'Avoid']);
  const validPriority = new Set(['High', 'Medium', 'Low']);

  const normalizedItems: DailyPlanItem[] = data.items
    .filter((item) => item && item.activity && item.timeSlot)
    .map((item, idx) => ({
      id: item.id || `plan-${idx + 1}`,
      timeSlot: String(item.timeSlot),
      period: validPeriods.has(String(item.period)) ? (item.period as DailyPlanItem['period']) : 'Morning',
      activity: String(item.activity),
      reason: String(item.reason || 'Grounded in your schedule and hourly air-quality forecast.'),
      aqiContext: String(item.aqiContext || `${ctx.location.city} Forecast`),
      priority: validPriority.has(String(item.priority)) ? (item.priority as DailyPlanItem['priority']) : 'Medium',
      safetyLevel: validSafety.has(String(item.safetyLevel)) ? (item.safetyLevel as DailyPlanItem['safetyLevel']) : 'Caution',
      predictedAqi: typeof item.predictedAqi === 'number' && Number.isFinite(item.predictedAqi) ? Math.round(item.predictedAqi) : ctx.current?.primaryIndex.aqi ?? null,
      alternative: String(item.alternative || 'Shift indoors if outdoor haze increases.'),
      completed: false,
    }));

  const plan: DailyPlanResponse = {
    city: ctx.location.city,
    generatedAt: nowIso,
    bestWindowSummary: String(
      data.bestWindowSummary ||
        `Personalized schedule for ${ctx.location.city} grounded in current & forecast AQI.`
    ),
    items: normalizedItems,
    dataSource: ctx.current?.source || 'demonstration-dataset',
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) using ${
      ctx.airQualityAvailable ? (isDemo ? 'demonstration' : 'live') : 'unavailable'
    } AQI & forecast data.`,
  };

  await saveDailyRoutine(sessionId, plan);
  return plan;
}
