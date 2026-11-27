import { isGeminiConfigured } from '../config/geminiConfig';
import {
  GroundedAirContext,
  RoomGuidanceResponse,
  RoomType,
} from '../types/ai';
import { generateGeminiJson } from './geminiService';
import { buildRoomGuidancePrompts } from './promptService';

interface RoomMetadata {
  label: string;
  commonPollutionSources: string[];
  defaultImmediateActions: (highOutdoor: boolean) => string[];
  defaultFiltrationTips: string[];
}

const ROOM_METADATA: Record<RoomType, RoomMetadata> = {
  'living-room': {
    label: 'Living Room',
    commonPollutionSources: [
      'Outdoor smog & traffic PM2.5 infiltration through balconies/windows',
      'Tracked-in shoe dust and resuspended floor particulates',
      'Incense, candles, or aerosol room fresheners',
    ],
    defaultImmediateActions: (highOutdoor) => [
      highOutdoor
        ? 'Keep balcony doors and street-facing windows closed during peak traffic/smog hours.'
        : 'Allow brief midday cross-ventilation away from main roads if air feels stuffy.',
      'Run a HEPA air purifier on Auto mode near the main seating area.',
      'Leave outdoor footwear at the entryway to reduce tracked-in road dust.',
    ],
    defaultFiltrationTips: [
      'Wet-mop hard floors and wipe shelves with a damp microfiber cloth instead of dry sweeping.',
      'Vacuum upholstery and rugs weekly using a HEPA-filtered vacuum if available.',
      'Avoid burning incense or scented candles while outdoor AQI is elevated.',
    ],
  },
  bedroom: {
    label: 'Bedroom',
    commonPollutionSources: [
      'Overnight CO₂ buildup when doors and windows are tightly sealed',
      'Fine dust mites and lint from bedding and curtains',
      'Outdoor winter smog seeping through window frame gaps',
    ],
    defaultImmediateActions: (highOutdoor) => [
      'Run the purifier on quiet Sleep mode overnight, positioned away from curtains.',
      highOutdoor
        ? 'Check window weather-stripping to limit overnight smog drafts.'
        : 'Open windows briefly in the early afternoon before closing them for the evening.',
      'Keep the bedroom door slightly ajar if hallway air is filtered to prevent overnight CO₂ buildup.',
    ],
    defaultFiltrationTips: [
      'Wash pillowcases and bedsheets weekly in warm water to minimize trapped dust.',
      'Keep clutter and plush fabrics minimal to make damp dusting easier.',
      'Replace or clean purifier pre-filters every 2–4 weeks during heavy smog seasons.',
    ],
  },
  kitchen: {
    label: 'Kitchen',
    commonPollutionSources: [
      'Cooking PM2.5 & ultrafine particles from frying, tempering (tadka), and grilling',
      'Nitrogen dioxide (NO₂) and carbon monoxide (CO) from gas stoves',
      'Elevated cooking steam and indoor humidity',
    ],
    defaultImmediateActions: () => [
      'Turn on the kitchen chimney/exhaust fan 2–3 minutes before cooking and keep it running 15 minutes after.',
      'Use lids on pots and pans to trap cooking aerosols and reduce smoke.',
      'Prefer back burners where exhaust hood capture is strongest.',
    ],
    defaultFiltrationTips: [
      'Clean range hood grease filters regularly so exhaust airflow stays unobstructed.',
      'If outdoor AQI is moderate or better, crack a nearby kitchen window briefly while cooking.',
      'Wipe stove backsplashes with a damp cloth after frying to remove settled residue.',
    ],
  },
  'study-room': {
    label: 'Study Room',
    commonPollutionSources: [
      'Elevated CO₂ during long closed-door work or study sessions',
      'Paper dust, printer/electronics heat, and settled particulates',
      'Outdoor dust infiltration if desk is placed near an unsealed window',
    ],
    defaultImmediateActions: (highOutdoor) => [
      'Take a 5-minute break every 60–90 minutes and open the study door to refresh air.',
      highOutdoor
        ? 'Keep street-facing windows shut and rely on indoor air circulation or a compact HEPA unit.'
        : 'Use brief midday ventilation when outdoor AQI dips.',
      'Keep desk surfaces clear so dust does not accumulate around keyboards and books.',
    ],
    defaultFiltrationTips: [
      'Wipe desk, monitor, and bookshelves with a damp microfiber cloth twice a week.',
      'Avoid placing laser printers right next to the primary breathing zone.',
      'Maintain comfortable indoor humidity (40–55%) to keep airways comfortable.',
    ],
  },
};

export const VALID_ROOM_TYPES: RoomType[] = [
  'living-room',
  'bedroom',
  'kitchen',
  'study-room',
];

export function isValidRoomType(value: unknown): value is RoomType {
  return typeof value === 'string' && VALID_ROOM_TYPES.includes(value as RoomType);
}

export async function generateRoomGuidance(
  roomType: RoomType,
  ctx: GroundedAirContext
): Promise<RoomGuidanceResponse> {
  const meta = ROOM_METADATA[roomType];
  const nowIso = new Date().toISOString();
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const category = ctx.current?.primaryIndex.category ?? 'Unavailable';
  const city = ctx.location.city;
  const isDemo = ctx.current?.isDemo ?? true;
  const highOutdoor = aqi !== null && aqi > 120;

  const outdoorVsIndoorNote =
    'Important: No physical indoor air sensor is connected. Indoor guidance is derived from outdoor air-quality context and room characteristics.';

  if (!isGeminiConfigured()) {
    return {
      roomType,
      roomLabel: meta.label,
      summary:
        aqi !== null
          ? `With ${city} outdoor AQI at ${aqi} (${category}), focus on controlling ${meta.label.toLowerCase()} particulate sources and ${
              highOutdoor ? 'limiting outdoor air infiltration' : 'timing brief midday ventilation'
            }.`
          : `Outdoor AQI for ${city} is currently unavailable. Follow standard ${meta.label.toLowerCase()} source control and dust-reduction practices.`,
      commonPollutionSources: meta.commonPollutionSources,
      immediateActions: meta.defaultImmediateActions(highOutdoor),
      filtrationAndCleaningTips: meta.defaultFiltrationTips,
      ventilationAdvice: highOutdoor
        ? `Keep ${meta.label.toLowerCase()} exterior windows closed while outdoor AQI is ${aqi} (${category}); rely on indoor filtration and exhaust fans.`
        : `Brief 15-minute cross-ventilation during midday (1:00 PM – 3:00 PM) is reasonable when outdoor air feels clear.`,
      outdoorAqiContext: {
        city,
        aqi,
        category,
        isDemo,
      },
      outdoorVsIndoorNote,
      timestamp: ctx.current?.dateTime || nowIso,
      isDemo,
      isGeminiLive: false,
      statusExplanation:
        'Context-grounded demonstration room guidance shown because GEMINI_API_KEY is not configured.',
    };
  }

  const { systemInstruction, userPrompt } = buildRoomGuidancePrompts(
    meta.label,
    meta.commonPollutionSources,
    ctx
  );

  const { data, model } = await generateGeminiJson<{
    summary?: string;
    immediateActions?: string[];
    filtrationAndCleaningTips?: string[];
    ventilationAdvice?: string;
  }>(systemInstruction, userPrompt);

  return {
    roomType,
    roomLabel: meta.label,
    summary: String(
      data?.summary ||
        `Room guidance for ${meta.label} grounded in ${city} outdoor air-quality conditions.`
    ),
    commonPollutionSources: meta.commonPollutionSources,
    immediateActions:
      Array.isArray(data?.immediateActions) && data.immediateActions.length > 0
        ? data.immediateActions.map(String).slice(0, 4)
        : meta.defaultImmediateActions(highOutdoor),
    filtrationAndCleaningTips:
      Array.isArray(data?.filtrationAndCleaningTips) && data.filtrationAndCleaningTips.length > 0
        ? data.filtrationAndCleaningTips.map(String).slice(0, 4)
        : meta.defaultFiltrationTips,
    ventilationAdvice: String(
      data?.ventilationAdvice ||
        (highOutdoor
          ? 'Keep windows closed during elevated outdoor AQI.'
          : 'Ventilate briefly during midday hours.')
    ),
    outdoorAqiContext: {
      city,
      aqi,
      category,
      isDemo,
    },
    outdoorVsIndoorNote,
    timestamp: ctx.current?.dateTime || nowIso,
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) using ${
      isDemo ? 'demonstration' : 'live'
    } outdoor air-quality context.`,
  };
}
