import { isGeminiConfigured } from '../config/geminiConfig';
import {
  FamilyDailyPlanResponse,
  FamilyMemberDailyGuidance,
  GroundedAirContext,
} from '../types/ai';
import { FamilyMemberRecord } from './familyService';
import { generateGeminiJson } from './geminiService';
import { buildFamilyDailyPlanPrompts } from './promptService';

function getBestForecastWindowLabel(ctx: GroundedAirContext): string {
  if (!ctx.forecast24h || ctx.forecast24h.length === 0) {
    return '1:00 PM – 3:00 PM (midday dispersion window)';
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

function buildMemberFallbackGuidance(
  member: FamilyMemberRecord,
  aqi: number | null,
  bestWindow: string
): FamilyMemberDailyGuidance {
  const isSensitive =
    member.sensitivityLevel === 'High' ||
    member.hasRespiratorySensitivity ||
    member.ageGroup === 'Child' ||
    member.ageGroup === 'Senior';
  const highAqi = aqi !== null && aqi > 120;
  const moderateAqi = aqi !== null && aqi > 75;

  let recommendedOutdoorWindow = bestWindow;
  if (highAqi && isSensitive) {
    recommendedOutdoorWindow = 'Prefer indoor activities today; essential short trips only with N95 mask';
  } else if (highAqi) {
    recommendedOutdoorWindow = `Brief low-exertion outdoor errands during ${bestWindow}`;
  }

  const activitiesToFavor: string[] = [];
  if (highAqi && isSensitive) {
    activitiesToFavor.push('Indoor reading, stretching, or family board games');
    activitiesToFavor.push('Enclosed transport for unavoidable school or clinic trips');
  } else {
    if (member.activityPreferences.includes('Walking')) {
      activitiesToFavor.push('Paced walk in a shaded park away from main roads');
    }
    if (member.activityPreferences.includes('Indoor Activities')) {
      activitiesToFavor.push('Indoor yoga, light mobility, or creative hobbies');
    }
    if (member.activityPreferences.includes('School Commute')) {
      activitiesToFavor.push('Time school pickup/drop-off away from peak junction congestion');
    }
    if (member.activityPreferences.includes('Office Commute')) {
      activitiesToFavor.push('Prefer Metro or enclosed EV/carpool commute');
    }
    if (
      member.activityPreferences.includes('Outdoor Exercise') ||
      member.activityPreferences.includes('Sports')
    ) {
      activitiesToFavor.push(
        moderateAqi
          ? 'Keep outdoor sports light-to-moderate and shift intense drills indoors'
          : 'Schedule outdoor exercise during the cleanest forecast window'
      );
    }
    if (activitiesToFavor.length === 0) {
      activitiesToFavor.push('Light indoor or park-side activities during cleaner daytime hours');
    }
  }

  const precautions: string[] = [];
  if (isSensitive) {
    precautions.push(
      'Keep prescribed relief medication accessible if outdoors; consult a healthcare professional for any symptoms.'
    );
  }
  if (highAqi || (moderateAqi && isSensitive)) {
    precautions.push('Wear a well-fitted N95/KN95 mask near traffic corridors.');
  } else {
    precautions.push('Avoid exercising directly beside congested roads during rush hour.');
  }

  return {
    memberId: member.id,
    memberName: member.name,
    ageGroup: member.ageGroup,
    sensitivityLevel: member.sensitivityLevel,
    recommendedOutdoorWindow,
    activitiesToFavor: activitiesToFavor.slice(0, 3),
    precautions: precautions.slice(0, 2),
  };
}

export async function generateFamilyDailyPlan(
  members: FamilyMemberRecord[],
  ctx: GroundedAirContext
): Promise<FamilyDailyPlanResponse> {
  const nowIso = new Date().toISOString();
  const city = ctx.location.city;
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const category = ctx.current?.primaryIndex.category ?? 'Unavailable';
  const isDemo = ctx.current?.isDemo ?? true;
  const bestWindow = getBestForecastWindowLabel(ctx);

  const medicalDisclaimer =
    'BreatheWise AI provides general air-quality guidance and does not diagnose or treat medical conditions. For medical concerns, consult a qualified healthcare professional.';

  if (!isGeminiConfigured()) {
    const sensitiveCount = members.filter(
      (m) => m.sensitivityLevel === 'High' || m.hasRespiratorySensitivity
    ).length;

    return {
      city,
      generatedAt: nowIso,
      householdSummary:
        aqi !== null
          ? `Current ${city} AQI is ${aqi} (${category}). ${sensitiveCount} sensitive household member(s) are prioritized with lower-exposure windows and indoor alternatives.`
          : `Live AQI for ${city} is currently unavailable. General precautionary routines are shown for your ${members.length} household members.`,
      bestFamilyWindow: bestWindow,
      memberGuidance: members.map((m) => buildMemberFallbackGuidance(m, aqi, bestWindow)),
      sharedHouseholdActions: [
        'Run kitchen exhaust during cooking and keep street-facing windows closed during rush-hour peaks.',
        'Use wet mopping instead of dry sweeping to keep settled particulate matter down.',
        'Coordinate school and office commutes via enclosed transit or green-corridor routes.',
      ],
      medicalDisclaimer,
      isDemo,
      isGeminiLive: false,
      statusExplanation:
        'Context-grounded demonstration family plan shown because GEMINI_API_KEY is not configured.',
    };
  }

  const { systemInstruction, userPrompt } = buildFamilyDailyPlanPrompts(ctx);
  const { data, model } = await generateGeminiJson<{
    householdSummary?: string;
    bestFamilyWindow?: string;
    memberGuidance?: Array<{
      memberName?: string;
      recommendedOutdoorWindow?: string;
      activitiesToFavor?: string[];
      precautions?: string[];
    }>;
    sharedHouseholdActions?: string[];
  }>(systemInstruction, userPrompt);

  const aiMembers = Array.isArray(data?.memberGuidance) ? data.memberGuidance : [];
  const memberGuidance: FamilyMemberDailyGuidance[] = members.map((m) => {
    const match = aiMembers.find(
      (ai) => ai?.memberName?.toLowerCase().trim() === m.name.toLowerCase().trim()
    );
    if (!match) {
      return buildMemberFallbackGuidance(m, aqi, bestWindow);
    }
    return {
      memberId: m.id,
      memberName: m.name,
      ageGroup: m.ageGroup,
      sensitivityLevel: m.sensitivityLevel,
      recommendedOutdoorWindow: String(match.recommendedOutdoorWindow || bestWindow),
      activitiesToFavor: Array.isArray(match.activitiesToFavor)
        ? match.activitiesToFavor.map(String).slice(0, 3)
        : ['Light activity during cleaner daytime hours'],
      precautions: Array.isArray(match.precautions)
        ? match.precautions.map(String).slice(0, 2)
        : ['Avoid peak traffic junctions'],
    };
  });

  return {
    city,
    generatedAt: nowIso,
    householdSummary: String(
      data?.householdSummary ||
        `Family daily safety plan for ${city} (${aqi ?? 'N/A'} AQI — ${category}).`
    ),
    bestFamilyWindow: String(data?.bestFamilyWindow || bestWindow),
    memberGuidance,
    sharedHouseholdActions:
      Array.isArray(data?.sharedHouseholdActions) && data.sharedHouseholdActions.length > 0
        ? data.sharedHouseholdActions.map(String).slice(0, 4)
        : [
            'Keep indoor filtration active during peak traffic hours.',
            'Use kitchen exhaust during cooking.',
          ],
    medicalDisclaimer,
    isDemo,
    isGeminiLive: true,
    statusExplanation: `Generated by Gemini (${model}) using ${
      isDemo ? 'demonstration' : 'live'
    } air-quality & forecast context.`,
  };
}
