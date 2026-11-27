import { isGeminiConfigured } from '../config/geminiConfig';
import { GroundedAirContext } from '../types/ai';
import { generateGeminiJson } from './geminiService';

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

function getCleanestCommuteWindow(ctx: GroundedAirContext): string {
  if (!ctx.forecast24h || ctx.forecast24h.length === 0) {
    return 'Midday or non-rush hours when traffic congestion is lower (forecast unavailable).';
  }
  let best = ctx.forecast24h[0];
  for (const rec of ctx.forecast24h) {
    if (rec.primaryIndex.aqi < best.primaryIndex.aqi) {
      best = rec;
    }
  }
  const start = new Date(best.dateTime);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${fmt(start)} – ${fmt(end)} (Forecast ~${best.primaryIndex.aqi} AQI, ${best.primaryIndex.category})`;
}

export async function generateCommuteRecommendations(params: {
  ctx: GroundedAirContext;
  origin: string;
  destination: string;
  distanceKm?: number;
  selectedMode?: string;
}): Promise<CommuteRecommendationResponse> {
  const { ctx, origin, destination, distanceKm, selectedMode } = params;
  const nowIso = new Date().toISOString();
  const cur = ctx.current;
  const aqi = cur?.primaryIndex.aqi ?? null;
  const category = cur?.primaryIndex.category ?? 'Unavailable';
  const isDemo = cur?.isDemo ?? true;
  const pm25Rec = cur?.pollutants.find((p) => p.code === 'pm25');
  const pm10Rec = cur?.pollutants.find((p) => p.code === 'pm10');
  const pm25Text = pm25Rec?.available && pm25Rec.concentration !== null ? `${pm25Rec.concentration} ${pm25Rec.unit}` : 'Unavailable';
  const pm10Text = pm10Rec?.available && pm10Rec.concentration !== null ? `${pm10Rec.concentration} ${pm10Rec.unit}` : 'Unavailable';
  const bestWindow = getCleanestCommuteWindow(ctx);

  const highAqi = aqi !== null && aqi > 120;
  const moderateAqi = aqi !== null && aqi > 75 && aqi <= 120;

  const dataSourceNote =
    'Measured/forecast AQI is clearly separated from AI-generated commuting guidance. CO2e values are estimates.';

  if (!isGeminiConfigured()) {
    return {
      city: ctx.location.city,
      origin,
      destination,
      headline: highAqi
        ? `Prefer enclosed Metro / EV transit for ${origin} → ${destination} (${aqi} AQI — ${category}).`
        : `Low-emission Metro, EV, or paced active travel is suitable in ${ctx.location.city} (${aqi ?? 'N/A'} AQI).`,
      bestCommuteWindow: bestWindow,
      recommendedMode: highAqi ? 'Metro / Urban Rail or EV Cab (enclosed)' : 'Metro / Urban Rail or Cycling',
      explanation:
        aqi !== null
          ? `With ${ctx.location.city} AQI at ${aqi} (${category}), PM2.5 at ${pm25Text}, and PM10 at ${pm10Text}${
              distanceKm ? ` over ~${distanceKm} km` : ''
            }, enclosed public transit minimizes roadside particulate inhalation while keeping per-passenger emissions low.`
          : `Live AQI is currently unavailable for ${ctx.location.city}; choosing Metro or carpool reduces both roadside congestion and estimated per-passenger CO2e.`,
      walkingAndCyclingSuitability: highAqi
        ? 'Not ideal for vigorous cycling or long walks along main roads right now; wear a well-fitted N95 mask if walking.'
        : moderateAqi
        ? 'Moderate suitability — prefer shaded side streets away from heavy arterial traffic and keep pace light.'
        : 'Suitable for walking or cycling along lower-traffic corridors.',
      precautions: [
        highAqi
          ? 'Wear a well-fitted N95/KN95 mask during first/last-mile walks near busy junctions.'
          : 'Avoid waiting directly beside idling diesel buses or heavy traffic intersections.',
        'Set car/cab AC to recirculate mode on congested stretches to limit cabin particulate intake.',
        'Sensitive household members should avoid open two-wheelers during peak rush hour.',
      ],
      alternatives: [
        'Metro + short shaded walk (lowest combined CO2e & roadside exposure)',
        'Carpool (2+ riders) or Electric Cab to cut single-car emissions',
        'Shift flexible errands to the cleanest forecast window: ' + bestWindow,
      ],
      aqiContext: {
        aqi,
        category,
        pm25: pm25Text,
        pm10: pm10Text,
        isDemo,
      },
      dataSourceNote,
      timestamp: cur?.dateTime || nowIso,
      isDemo,
      isGeminiLive: false,
      statusExplanation:
        'Context-grounded demonstration commute guidance shown because GEMINI_API_KEY is not configured.',
    };
  }

  const systemInstruction = `You are BreatheWise AI's Smart Commute Advisor.
Provide AQI-aware commuting recommendations grounded ONLY in the provided AQI, pollutant, forecast, and route data.
STRICT RULES:
1. NEVER invent AQI readings, pollutant levels, route distances, or live traffic conditions.
2. Clearly distinguish measured/forecast air quality from AI recommendations.
3. Return ONLY valid JSON matching:
{
  "headline": "1 sentence commute recommendation headline",
  "recommendedMode": "Best mode name",
  "explanation": "2-3 sentence explanation citing exact AQI/PM2.5/PM10 and route distance",
  "walkingAndCyclingSuitability": "1-2 sentence suitability assessment",
  "precautions": ["precaution 1", "precaution 2", "precaution 3"],
  "alternatives": ["alternative 1", "alternative 2"]
}`;

  const userPrompt = `CITY: ${ctx.location.city}
ROUTE: ${origin} -> ${destination}${distanceKm ? ` (${distanceKm} km)` : ''}${selectedMode ? `, Selected mode: ${selectedMode}` : ''}
CURRENT AQI: ${aqi ?? 'Unavailable'} (${category}), PM2.5: ${pm25Text}, PM10: ${pm10Text}
CLEANEST FORECAST WINDOW: ${bestWindow}
USER TRAVEL PREF: ${ctx.preferences.travelPreference}
Generate AQI-aware commute recommendations.`;

  const { data, model } = await generateGeminiJson<{
    headline?: string;
    recommendedMode?: string;
    explanation?: string;
    walkingAndCyclingSuitability?: string;
    precautions?: string[];
    alternatives?: string[];
  }>(systemInstruction, userPrompt);

  return {
    city: ctx.location.city,
    origin,
    destination,
    headline: String(data?.headline || `Smart commute guidance for ${origin} → ${destination}`),
    bestCommuteWindow: bestWindow,
    recommendedMode: String(data?.recommendedMode || 'Metro / Urban Rail'),
    explanation: String(data?.explanation || 'Grounded in current AQI and route context.'),
    walkingAndCyclingSuitability: String(
      data?.walkingAndCyclingSuitability || 'Prefer lower-traffic corridors.'
    ),
    precautions: Array.isArray(data?.precautions) ? data.precautions.map(String).slice(0, 4) : [],
    alternatives: Array.isArray(data?.alternatives) ? data.alternatives.map(String).slice(0, 3) : [],
    aqiContext: {
      aqi,
      category,
      pm25: pm25Text,
      pm10: pm10Text,
      isDemo,
    },
    dataSourceNote,
    timestamp: cur?.dateTime || nowIso,
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) grounded in ${
      isDemo ? 'demonstration' : 'live'
    } air-quality context.`,
  };
}
