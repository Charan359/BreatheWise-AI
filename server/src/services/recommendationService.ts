import { isGeminiConfigured } from '../config/geminiConfig';
import {
  AiRecommendationItem,
  GroundedAirContext,
  RecommendationCategory,
  RecommendationsResponse,
} from '../types/ai';
import { generateGeminiJson } from './geminiService';
import { buildRecommendationsPrompts } from './promptService';

const VALID_CATEGORIES: RecommendationCategory[] = ['outdoor', 'indoor', 'routine', 'travel', 'lifestyle'];

function buildFallbackRecommendations(ctx: GroundedAirContext): AiRecommendationItem[] {
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const category = ctx.current?.primaryIndex.category ?? 'Unavailable';
  const city = ctx.location.city;
  const ts = ctx.current?.dateTime || new Date().toISOString();
  const isDemo = ctx.current?.isDemo ?? true;
  const sourceLabel = ctx.airQualityAvailable
    ? `${isDemo ? 'Demo AQ' : 'Google AQ'} • ${city} (${aqi} AQI)`
    : 'General Guidance (AQ Unavailable)';

  const sensitiveCount = ctx.householdMembers.filter(
    (m) => m.sensitivityLevel === 'High' || m.hasRespiratorySensitivity
  ).length;
  const highAqi = aqi !== null && aqi > 100;

  return [
    {
      id: 'rec-outdoor',
      category: 'outdoor',
      title: highAqi ? 'Limit Peak-Hour Outdoor Exertion' : `Pace Outdoor Activity in ${city}`,
      description:
        aqi !== null
          ? `Current ${city} AQI is ${aqi} (${category}). ${
              sensitiveCount > 0
                ? `${sensitiveCount} sensitive household member(s) should prefer low-exertion slots away from heavy traffic.`
                : 'Moderate outdoor activity is reasonable; monitor symptoms.'
            }`
          : 'Live AQI is currently unavailable. Prefer morning hours away from major roads for outdoor walks.',
      priority: highAqi ? 'High' : 'Medium',
      supportingAqi: aqi,
      supportingTimestamp: ts,
      sourceLabel,
    },
    {
      id: 'rec-indoor',
      category: 'indoor',
      title: 'Optimize Indoor Ventilation & Filtration',
      description: highAqi
        ? 'Keep street-facing windows closed during peak traffic/smog hours and run HEPA filtration on Auto/Sleep mode.'
        : 'Cross-ventilate rooms briefly during lower-pollution midday hours and run kitchen exhaust while cooking.',
      priority: highAqi ? 'High' : 'Medium',
      supportingAqi: aqi,
      supportingTimestamp: ts,
      sourceLabel,
    },
    {
      id: 'rec-routine',
      category: 'routine',
      title: `Align Schedule with ${ctx.preferences.outdoorPreference}`,
      description: `Based on your wake time (${ctx.preferences.wakeTime}) and work hours (${ctx.preferences.workSchedule}), schedule outdoor errands before morning rush hour.`,
      priority: 'Medium',
      supportingAqi: aqi,
      supportingTimestamp: ts,
      sourceLabel,
    },
    {
      id: 'rec-travel',
      category: 'travel',
      title: `Lower-Exposure ${ctx.preferences.travelPreference}`,
      description: highAqi
        ? 'Use enclosed public transit or Metro rather than open two-wheelers; wear a well-fitted N95 mask near busy junctions.'
        : 'Choose Metro, EV, or shaded green-corridor routes to reduce both personal exposure and tailpipe emissions.',
      priority: highAqi ? 'High' : 'Low',
      supportingAqi: aqi,
      supportingTimestamp: ts,
      sourceLabel,
    },
    {
      id: 'rec-lifestyle',
      category: 'lifestyle',
      title: 'Keep Household Hydration & Dust Control Steady',
      description:
        'Wet-mop floors instead of dry sweeping to avoid resuspending settled particulate matter indoors, and keep water handy for children and seniors.',
      priority: 'Low',
      supportingAqi: aqi,
      supportingTimestamp: ts,
      sourceLabel,
    },
  ];
}

export async function generatePersonalizedRecommendations(
  ctx: GroundedAirContext
): Promise<RecommendationsResponse> {
  const nowIso = new Date().toISOString();
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const ts = ctx.current?.dateTime || nowIso;
  const isDemo = ctx.current?.isDemo ?? true;
  const sourceLabel = ctx.airQualityAvailable
    ? `${isDemo ? 'Demo AQ' : 'Google AQ'} • ${ctx.location.city} (${aqi} AQI)`
    : 'General Guidance (AQ Unavailable)';

  if (!isGeminiConfigured()) {
    return {
      city: ctx.location.city,
      generatedAt: nowIso,
      items: buildFallbackRecommendations(ctx),
      isDemo: true,
      isGeminiLive: false,
      statusExplanation:
        'Context-grounded demonstration recommendations shown because GEMINI_API_KEY is not configured.',
    };
  }

  const { systemInstruction, userPrompt } = buildRecommendationsPrompts(ctx);
  const { data, model } = await generateGeminiJson<{
    items?: Array<{
      id?: string;
      category?: string;
      title?: string;
      description?: string;
      priority?: string;
    }>;
  }>(systemInstruction, userPrompt);

  if (!Array.isArray(data?.items) || data.items.length === 0) {
    return {
      city: ctx.location.city,
      generatedAt: nowIso,
      items: buildFallbackRecommendations(ctx),
      isDemo,
      isGeminiLive: false,
      statusExplanation: 'Gemini returned incomplete recommendation data; showing grounded fallback.',
    };
  }

  const normalized: AiRecommendationItem[] = data.items
    .filter((item) => item && item.title && item.description)
    .map((item, idx) => {
      const cat = VALID_CATEGORIES.includes(item.category as RecommendationCategory)
        ? (item.category as RecommendationCategory)
        : VALID_CATEGORIES[idx % VALID_CATEGORIES.length];
      const priority =
        item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Low'
          ? item.priority
          : 'Medium';
      return {
        id: item.id || `rec-${cat}-${idx}`,
        category: cat,
        title: String(item.title),
        description: String(item.description),
        priority,
        supportingAqi: aqi,
        supportingTimestamp: ts,
        sourceLabel,
      };
    });

  return {
    city: ctx.location.city,
    generatedAt: nowIso,
    items: normalized,
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) using ${
      ctx.airQualityAvailable ? (isDemo ? 'demonstration' : 'live') : 'unavailable'
    } air-quality context.`,
  };
}
