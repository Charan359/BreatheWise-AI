import { GroundedAirContext } from '../types/ai';

function serializeContextBlock(ctx: GroundedAirContext): string {
  const lines: string[] = [];
  lines.push(`LOCATION: ${ctx.location.city}, ${ctx.location.state || ''}, ${ctx.location.country || 'India'} (lat ${ctx.location.latitude}, lng ${ctx.location.longitude})`);

  if (!ctx.airQualityAvailable || !ctx.current) {
    lines.push('AIR QUALITY DATA STATUS: UNAVAILABLE. Do NOT invent or guess any AQI numbers or pollutant levels. State clearly that current air quality data could not be retrieved.');
  } else {
    const cur = ctx.current;
    lines.push(`DATA SOURCE: ${cur.source} (${cur.isDemo ? 'DEMONSTRATION DATASET — clearly note as demo when relevant' : 'LIVE HOURLY API'})`);
    lines.push(`OBSERVED TIMESTAMP: ${cur.dateTime}`);
    lines.push(`PRIMARY AQI INDEX: ${cur.primaryIndex.displayName} = ${cur.primaryIndex.aqi} (${cur.primaryIndex.category}), Dominant Pollutant: ${cur.primaryIndex.dominantPollutant || 'N/A'}`);

    const availablePollutants = cur.pollutants
      .filter((p) => p.available && p.concentration !== null)
      .map((p) => `${p.displayName}: ${p.concentration} ${p.unit}`);
    lines.push(`POLLUTANTS: ${availablePollutants.length > 0 ? availablePollutants.join(' | ') : 'None reported'}`);

    if (cur.healthRecommendations?.generalPopulation) {
      lines.push(`OFFICIAL HEALTH GUIDANCE (General): ${cur.healthRecommendations.generalPopulation}`);
    }
    if (cur.healthRecommendations?.children) {
      lines.push(`OFFICIAL HEALTH GUIDANCE (Children): ${cur.healthRecommendations.children}`);
    }
    if (cur.healthRecommendations?.elderly) {
      lines.push(`OFFICIAL HEALTH GUIDANCE (Elderly): ${cur.healthRecommendations.elderly}`);
    }

    if (ctx.forecast24h.length > 0) {
      const sampleForecast = ctx.forecast24h
        .filter((_, idx) => idx % 3 === 0 || idx === 0)
        .slice(0, 8)
        .map((f) => `${new Date(f.dateTime).toISOString().slice(11, 16)} UTC -> AQI ${f.primaryIndex.aqi} (${f.primaryIndex.category})`)
        .join('; ');
      lines.push(`FORECAST (next 24h sample): ${sampleForecast}`);
    }

    if (ctx.history24h.length > 0) {
      const aqiValues = ctx.history24h.map((h) => h.primaryIndex.aqi);
      const minH = Math.min(...aqiValues);
      const maxH = Math.max(...aqiValues);
      lines.push(`HISTORY (past 24h): Range ${minH} - ${maxH} AQI across ${ctx.history24h.length} hourly records.`);
    }
  }

  lines.push(
    `HOUSEHOLD PROFILE: ${ctx.householdMembers
      .map(
        (m) =>
          `${m.name} (${m.ageGroup}, sensitivity: ${m.sensitivityLevel}${
            m.hasRespiratorySensitivity ? ', respiratory sensitivity' : ''
          })`
      )
      .join('; ')}`
  );
  lines.push(
    `USER PREFERENCES: Wake ${ctx.preferences.wakeTime}, Work ${ctx.preferences.workSchedule}, Outdoor pref: ${ctx.preferences.outdoorPreference}, Travel pref: ${ctx.preferences.travelPreference}`
  );

  return lines.join('\n');
}

export function buildChatPrompts(
  userQuestion: string,
  ctx: GroundedAirContext,
  recentHistory: Array<{ role: 'user' | 'assistant'; content: string }>
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are BreatheWise AI, a helpful, evidence-based Urban Air Quality & Healthy Living Assistant.
STRICT GROUNDING & SAFETY RULES:
1. NEVER invent, estimate, or hallucinate AQI numbers or pollutant concentrations. Use ONLY the exact numbers provided in the GROUNDED CONTEXT below.
2. If AIR QUALITY DATA STATUS is UNAVAILABLE, explicitly state that live air quality readings could not be retrieved and provide only general guidance clearly labeled as general.
3. NEVER diagnose medical conditions or prescribe medications/treatments. For medical concerns, advise consulting a qualified healthcare professional.
4. NEVER claim indoor AQI is being measured unless a real indoor sensor is present (none is connected).
5. Always preserve exact pollutant units (µg/m³, ppb, mg/m³) from the context.
6. Return ONLY valid JSON matching this exact schema:
{
  "shortAnswer": "1-2 sentence direct answer",
  "currentContextSummary": "1 sentence summarizing the exact AQI/pollutant context used",
  "recommendedActions": ["action 1", "action 2", "action 3"],
  "explanation": "Clear, practical 2-4 sentence explanation referencing pollutants, forecast, or household sensitivity",
  "warnings": ["optional warning if AQI is elevated or sensitive groups are affected, else empty array"],
  "followUpQuestions": ["short follow-up 1", "short follow-up 2", "short follow-up 3"]
}`;

  const historyBlock =
    recentHistory.length > 0
      ? `\nRECENT CONVERSATION:\n${recentHistory
          .slice(-4)
          .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
          .join('\n')}\n`
      : '';

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\n${historyBlock}\nUSER QUESTION: ${userQuestion}`;
  return { systemInstruction, userPrompt };
}

export function buildDailyPlanPrompts(ctx: GroundedAirContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are BreatheWise AI's Daily Routine Planner.
Generate a personalized, practical daily schedule grounded in the provided forecast AQI windows, user schedule, and household sensitivities.
RULES:
1. Do NOT invent AQI readings. Reference only forecast or current AQI values present in the context.
2. Only recommend specific outdoor activity windows supported by the forecast data and the user's waking/work schedule.
3. Return ONLY valid JSON matching:
{
  "bestWindowSummary": "1 sentence highlighting the cleanest time window today",
  "items": [
    {
      "id": "plan-1",
      "timeSlot": "e.g. 06:30 AM - 07:15 AM",
      "period": "Morning" | "Afternoon" | "Evening" | "Night",
      "activity": "Short activity title",
      "reason": "Why this fits AQI and user schedule",
      "aqiContext": "e.g. Forecast ~62 AQI (Moderate)",
      "priority": "High" | "Medium" | "Low",
      "safetyLevel": "Optimal" | "Caution" | "Avoid",
      "predictedAqi": 62,
      "alternative": "Indoor or lower-exposure alternative"
    }
  ]
}
Include 5 to 6 items spanning Morning, Afternoon, Evening, and Night.`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\nGenerate today's personalized air-quality-aware daily plan.`;
  return { systemInstruction, userPrompt };
}

export function buildIndoorGuidancePrompts(
  question: string,
  ctx: GroundedAirContext
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are BreatheWise AI's Indoor Air Quality Coach.
RULES:
1. NEVER claim indoor AQI is being measured (no indoor sensor is connected). Clearly distinguish outdoor readings from general indoor guidance.
2. Ground ventilation timing in the outdoor AQI & forecast context provided.
3. Do NOT invent AQI numbers or make unsupported guarantees about exact percentage pollution reductions.
4. Return ONLY valid JSON matching:
{
  "shortAnswer": "Direct 1-2 sentence indoor guidance answer",
  "ventilationWindow": "Recommended window or caution based on outdoor AQI",
  "roomActions": ["practical room action 1", "practical room action 2", "practical room action 3"],
  "householdTips": ["tip about cooking/dust/filtration 1", "tip 2"],
  "smogPrecautions": ["precaution during elevated outdoor smog 1", "precaution 2"]
}`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\nUSER INDOOR QUESTION: ${question}`;
  return { systemInstruction, userPrompt };
}

export function buildRecommendationsPrompts(ctx: GroundedAirContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are BreatheWise AI's Recommendation Engine.
Produce 5 practical, family-aware recommendations covering all 5 categories: "outdoor", "indoor", "routine", "travel", "lifestyle".
RULES:
1. Ground every recommendation in the exact AQI/pollutants/household profile provided.
2. Never diagnose illnesses or claim guaranteed health outcomes.
3. Return ONLY valid JSON matching:
{
  "items": [
    {
      "id": "rec-1",
      "category": "outdoor" | "indoor" | "routine" | "travel" | "lifestyle",
      "title": "Concise actionable title",
      "description": "1-2 sentence practical guidance referencing household or AQI context",
      "priority": "High" | "Medium" | "Low"
    }
  ]
}`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\nGenerate 5 categorized recommendations (one per category).`;
  return { systemInstruction, userPrompt };
}

export function buildRoomGuidancePrompts(
  roomLabel: string,
  commonSources: string[],
  ctx: GroundedAirContext
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are BreatheWise AI's Room-Wise Indoor Air Quality Coach.
Provide practical, grounded indoor air guidance for a specific room in the user's home.
STRICT RULES:
1. NEVER claim indoor AQI is being measured (no physical indoor sensor is connected). Clearly distinguish outdoor AQI readings from general indoor room guidance.
2. NEVER invent AQI numbers or claim exact percentage pollution reductions.
3. Ground ventilation advice in the outdoor AQI & forecast context provided.
4. Return ONLY valid JSON matching:
{
  "summary": "1-2 sentence room-specific overview referencing outdoor AQI and household sensitivity",
  "immediateActions": ["action 1", "action 2", "action 3"],
  "filtrationAndCleaningTips": ["tip 1", "tip 2", "tip 3"],
  "ventilationAdvice": "1-2 sentence advice on whether/when to open windows in this room today"
}`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\nTARGET ROOM: ${roomLabel}\nTYPICAL SOURCES IN THIS ROOM: ${commonSources.join(', ')}\nGenerate room-specific indoor air guidance.`;
  return { systemInstruction, userPrompt };
}

export function buildVentilationGuidancePrompts(
  ctx: GroundedAirContext,
  roomTypeLabel?: string
): { systemInstruction: string; userPrompt: string } {
  const systemInstruction = `You are BreatheWise AI's Ventilation Intelligence Engine.
Decide whether and when to open windows based on current outdoor AQI, 24-hour forecast, and household sensitivities.
STRICT RULES:
1. NEVER invent AQI values or forecast numbers not present in the context.
2. NEVER claim indoor AQI is directly measured.
3. Return ONLY valid JSON matching:
{
  "shouldVentilateNow": true | false,
  "verdict": "Recommended" | "Brief Window Only" | "Keep Closed",
  "headline": "Short 1-sentence ventilation verdict",
  "bestTimeWindow": "Best window today based on forecast or cautious fallback",
  "reasoning": "2-3 sentence explanation citing current outdoor AQI and forecast trend",
  "roomSpecificNotes": ["note 1", "note 2", "note 3"],
  "forecastOutlook": "1 sentence summarizing upcoming 12-24h outdoor trend"
}`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\n${roomTypeLabel ? `FOCUS ROOM: ${roomTypeLabel}\n` : ''}Evaluate outdoor-to-indoor ventilation timing right now.`;
  return { systemInstruction, userPrompt };
}

export function buildFamilyDailyPlanPrompts(ctx: GroundedAirContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const systemInstruction = `You are BreatheWise AI's Family Safety Daily Planner.
Create a forecast-grounded daily safety plan tailored to each household member listed in HOUSEHOLD PROFILE.
STRICT RULES:
1. NEVER invent AQI readings. Use only the outdoor AQI & forecast values in the context.
2. NEVER diagnose medical conditions or prescribe treatments. Include general precautionary guidance only.
3. Return ONLY valid JSON matching:
{
  "householdSummary": "1-2 sentence overview of today's family air-quality safety posture",
  "bestFamilyWindow": "Cleanest outdoor window for shared family time today",
  "memberGuidance": [
    {
      "memberName": "exact name from HOUSEHOLD PROFILE",
      "recommendedOutdoorWindow": "time window or indoor recommendation",
      "activitiesToFavor": ["activity 1", "activity 2"],
      "precautions": ["precaution 1", "precaution 2"]
    }
  ],
  "sharedHouseholdActions": ["shared action 1", "shared action 2", "shared action 3"]
}`;

  const userPrompt = `GROUNDED CONTEXT:\n${serializeContextBlock(ctx)}\nGenerate a family-aware daily safety plan covering every household member.`;
  return { systemInstruction, userPrompt };
}
