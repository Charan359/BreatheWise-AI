import { isGeminiConfigured } from '../config/geminiConfig';
import {
  GroundedAirContext,
  RoomType,
  VentilationGuidanceResponse,
} from '../types/ai';
import { generateGeminiJson } from './geminiService';
import { buildVentilationGuidancePrompts } from './promptService';

const ROOM_LABELS: Record<RoomType, string> = {
  'living-room': 'Living Room',
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  'study-room': 'Study Room',
};

function findBestForecastWindow(ctx: GroundedAirContext): {
  bestTimeWindow: string;
  outlook: string;
} {
  if (!ctx.forecast24h || ctx.forecast24h.length === 0) {
    return {
      bestTimeWindow: '1:00 PM – 3:00 PM (typical midday dispersion window)',
      outlook: '24-hour hourly forecast is currently unavailable; check outdoor conditions visually before opening windows.',
    };
  }

  let bestIdx = 0;
  let minAqi = Infinity;
  let maxAqi = -Infinity;

  ctx.forecast24h.forEach((rec, idx) => {
    const val = rec.primaryIndex.aqi;
    if (val < minAqi) {
      minAqi = val;
      bestIdx = idx;
    }
    if (val > maxAqi) {
      maxAqi = val;
    }
  });

  const bestRecord = ctx.forecast24h[bestIdx];
  const startDt = new Date(bestRecord.dateTime);
  const endDt = new Date(startDt.getTime() + 60 * 60 * 1000);
  const fmt = (d: Date) =>
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

  return {
    bestTimeWindow: `${fmt(startDt)} – ${fmt(endDt)} (Forecast ~${bestRecord.primaryIndex.aqi} AQI, ${bestRecord.primaryIndex.category})`,
    outlook: `Next 24h forecast ranges between ${minAqi} and ${maxAqi} AQI across ${ctx.forecast24h.length} hourly intervals.`,
  };
}

export async function generateVentilationGuidance(
  ctx: GroundedAirContext,
  roomType?: RoomType
): Promise<VentilationGuidanceResponse> {
  const nowIso = new Date().toISOString();
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const category = ctx.current?.primaryIndex.category ?? 'Unavailable';
  const city = ctx.location.city;
  const isDemo = ctx.current?.isDemo ?? true;
  const { bestTimeWindow, outlook } = findBestForecastWindow(ctx);
  const roomLabel = roomType ? ROOM_LABELS[roomType] : undefined;

  const outdoorVsIndoorNote =
    'Outdoor air-quality readings and forecast are used to evaluate ventilation timing. No physical indoor air sensor is connected.';

  const verdict: VentilationGuidanceResponse['verdict'] =
    aqi === null
      ? 'Brief Window Only'
      : aqi <= 75
      ? 'Recommended'
      : aqi <= 125
      ? 'Brief Window Only'
      : 'Keep Closed';

  const shouldVentilateNow = verdict !== 'Keep Closed';

  if (!isGeminiConfigured()) {
    return {
      shouldVentilateNow,
      verdict,
      headline:
        aqi === null
          ? `Outdoor AQI for ${city} is unavailable — open windows only briefly if air looks clear.`
          : verdict === 'Recommended'
          ? `Good time to ventilate in ${city} (${aqi} AQI — ${category}).`
          : verdict === 'Brief Window Only'
          ? `Keep ventilation brief (10–15 mins) in ${city} (${aqi} AQI — ${category}).`
          : `Keep windows closed right now in ${city} (${aqi} AQI — ${category}).`,
      bestTimeWindow,
      reasoning:
        aqi === null
          ? 'Without live or cached outdoor AQI readings, short midday airing is safer than prolonged open windows.'
          : verdict === 'Keep Closed'
          ? `Outdoor AQI in ${city} is ${aqi} (${category}), so opening windows now would bring elevated particulates indoors. Rely on HEPA filtration and internal exhaust fans instead.`
          : `Outdoor AQI in ${city} is ${aqi} (${category}). ${
              verdict === 'Recommended'
                ? 'Cross-ventilating for 15–20 minutes helps clear indoor CO₂ and cooking moisture.'
                : 'Limit window opening to 10–15 minutes away from busy roads to balance indoor freshness against outdoor particulates.'
            }`,
      roomSpecificNotes: [
        'Kitchen: Always run the exhaust chimney during cooking regardless of outdoor AQI.',
        'Bedrooms: Keep interior doors slightly ajar or run purifiers on Sleep mode overnight.',
        'Living Room: Prefer opening courtyard-facing windows rather than road-facing windows.',
      ],
      forecastOutlook: outlook,
      outdoorVsIndoorNote,
      outdoorAqi: aqi,
      outdoorCategory: category,
      timestamp: ctx.current?.dateTime || nowIso,
      isDemo,
      isGeminiLive: false,
      statusExplanation:
        'Context-grounded demonstration ventilation guidance shown because GEMINI_API_KEY is not configured.',
    };
  }

  const { systemInstruction, userPrompt } = buildVentilationGuidancePrompts(ctx, roomLabel);
  const { data, model } = await generateGeminiJson<{
    shouldVentilateNow?: boolean;
    verdict?: VentilationGuidanceResponse['verdict'];
    headline?: string;
    bestTimeWindow?: string;
    reasoning?: string;
    roomSpecificNotes?: string[];
    forecastOutlook?: string;
  }>(systemInstruction, userPrompt);

  const normalizedVerdict: VentilationGuidanceResponse['verdict'] =
    data?.verdict === 'Recommended' ||
    data?.verdict === 'Brief Window Only' ||
    data?.verdict === 'Keep Closed'
      ? data.verdict
      : verdict;

  return {
    shouldVentilateNow:
      typeof data?.shouldVentilateNow === 'boolean'
        ? data.shouldVentilateNow
        : normalizedVerdict !== 'Keep Closed',
    verdict: normalizedVerdict,
    headline: String(data?.headline || `Ventilation guidance for ${city}`),
    bestTimeWindow: String(data?.bestTimeWindow || bestTimeWindow),
    reasoning: String(
      data?.reasoning || `Grounded in ${city} outdoor AQI (${aqi ?? 'N/A'}) and 24h forecast.`
    ),
    roomSpecificNotes:
      Array.isArray(data?.roomSpecificNotes) && data.roomSpecificNotes.length > 0
        ? data.roomSpecificNotes.map(String).slice(0, 4)
        : [
            'Run kitchen exhaust during cooking.',
            'Prefer courtyard-facing windows over main-road windows.',
          ],
    forecastOutlook: String(data?.forecastOutlook || outlook),
    outdoorVsIndoorNote,
    outdoorAqi: aqi,
    outdoorCategory: category,
    timestamp: ctx.current?.dateTime || nowIso,
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) using ${
      isDemo ? 'demonstration' : 'live'
    } outdoor air-quality & forecast context.`,
  };
}
