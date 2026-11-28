import { Request, Response } from 'express';
import { getGeminiConfig, isGeminiConfigured } from '../config/geminiConfig';
import { getErrorMessage } from '../middleware/errorHandler';
import {
  appendMessage,
  deleteConversationById,
  ensureConversation,
  getConversationMessages,
  getUserPreferences,
  listConversations,
  saveUserPreferences,
} from '../services/aiStore';
import { gatherGroundedContext } from '../services/contextService';
import { GeminiServiceError, generateGeminiJson } from '../services/geminiService';
import { buildChatPrompts, buildIndoorGuidancePrompts } from '../services/promptService';
import { generatePersonalizedRecommendations } from '../services/recommendationService';
import { generatePersonalizedDailyPlan } from '../services/routineService';
import {
  GroundedAirContext,
  IndoorGuidanceResponse,
  StructuredAiResponse,
} from '../types/ai';

function buildFallbackChatResponse(
  question: string,
  ctx: GroundedAirContext
): StructuredAiResponse {
  const nowIso = new Date().toISOString();
  const q = question.toLowerCase();
  const city = ctx.location.city;
  const cur = ctx.current;
  const aqi = cur?.primaryIndex.aqi ?? null;
  const category = cur?.primaryIndex.category ?? 'Unavailable';
  const pm25 = cur?.pollutants.find((p) => p.code === 'pm25');
  const pm10 = cur?.pollutants.find((p) => p.code === 'pm10');
  const isDemo = cur?.isDemo ?? true;

  if (!ctx.airQualityAvailable || !cur) {
    return {
      shortAnswer:
        'Current air-quality data could not be retrieved right now, so I can only share general guidance.',
      currentContextSummary: `Air-quality readings for ${city} are currently unavailable.`,
      recommendedActions: [
        'Retry refreshing the Air Quality dashboard in a moment.',
        'Avoid heavy exertion near busy roads if visible haze or smoke is present.',
        'Keep indoor rooms ventilated only when outdoor air appears clear.',
      ],
      explanation:
        'Without live or cached AQI readings, it is safest to rely on visible conditions and check back once the air-quality service responds.',
      warnings: ['Live AQI readings unavailable — general precautionary advice only.'],
      followUpQuestions: [
        'How can I improve indoor air quality?',
        'What precautions help sensitive family members?',
        'Suggest a low-emission daily routine.',
      ],
      dataSource: 'General Guidance (AQ Unavailable)',
      timestamp: nowIso,
      aqiContext: {
        city,
        aqi: null,
        category: 'Unavailable',
        dominantPollutant: null,
        isDemo: true,
        available: false,
      },
      isGeminiLive: false,
      statusExplanation:
        'Demonstration AI response shown because GEMINI_API_KEY is not configured and AQ data was unavailable.',
    };
  }

  const sensitiveMembers = ctx.householdMembers.filter(
    (m) => m.sensitivityLevel === 'High' || m.hasRespiratorySensitivity
  );

  let shortAnswer = `In ${city}, the current AQI is ${aqi} (${category}) with PM2.5 at ${
    pm25?.available ? `${pm25.concentration} ${pm25.unit}` : 'N/A'
  }.`;
  let explanation = `Today's air quality in ${city} is driven primarily by ${
    cur.primaryIndex.dominantPollutant?.toUpperCase() || 'particulate matter'
  }. ${cur.healthRecommendations.generalPopulation || ''}`;
  let recommendedActions = [
    aqi !== null && aqi > 100
      ? 'Limit prolonged outdoor exertion and wear a well-fitted N95 mask near heavy traffic.'
      : 'Outdoor walks are generally reasonable; prefer morning hours away from main roads.',
    'Keep indoor air clean with wet mopping and kitchen exhaust ventilation during cooking.',
    `Prefer ${ctx.preferences.travelPreference} to reduce both personal exposure and emissions.`,
  ];

  if (q.includes('walk') || q.includes('run') || q.includes('outdoor') || q.includes('exercise')) {
    shortAnswer =
      aqi !== null && aqi > 150
        ? `It is best to skip outdoor runs in ${city} right now (AQI ${aqi} — ${category}) and exercise indoors.`
        : aqi !== null && aqi > 100
        ? `A short, low-intensity walk in ${city} is possible with caution (AQI ${aqi}), but avoid vigorous outdoor cardio.`
        : `Yes, ${city} is currently at ${aqi} AQI (${category}), which is acceptable for a paced walk or light run.`;
  } else if (q.includes('pm2.5') || q.includes('pm25') || q.includes('pollutant')) {
    shortAnswer = `PM2.5 in ${city} is currently ${
      pm25?.available ? `${pm25.concentration} ${pm25.unit}` : 'not reported'
    }, and PM10 is ${pm10?.available ? `${pm10.concentration} ${pm10.unit}` : 'not reported'}.`;
    explanation =
      'PM2.5 are microscopic particles (<2.5 micrometers) from traffic exhaust, combustion, and winter smog that can reach deep into the lungs. Keeping windows closed during traffic peaks and using HEPA filtration helps lower indoor exposure.';
  } else if (q.includes('indoor') || q.includes('ventilat') || q.includes('room')) {
    shortAnswer = `No indoor sensor is connected, so indoor AQI is not directly measured—but with ${city} outdoor AQI at ${aqi} (${category}), focus on targeted ventilation.`;
    recommendedActions = [
      aqi !== null && aqi > 120
        ? 'Keep street-facing windows closed and run HEPA air purification.'
        : 'Cross-ventilate briefly during midday when outdoor particulates typically dip.',
      'Always run the kitchen exhaust fan during and 15 minutes after cooking.',
      'Use damp cloths/wet mopping instead of dry dusting to trap settled particles.',
    ];
  } else if (q.includes('family') || q.includes('child') || q.includes('senior') || q.includes('precaution')) {
    shortAnswer =
      sensitiveMembers.length > 0
        ? `With ${city} at ${aqi} AQI (${category}), ${sensitiveMembers
            .map((m) => m.name)
            .join(' and ')} should take extra precautions during peak traffic hours.`
        : `With ${city} at ${aqi} AQI (${category}), pace outdoor time for children and older adults.`;
    explanation = `${cur.healthRecommendations.children || ''} ${
      cur.healthRecommendations.elderly || ''
    } Note: For any persistent respiratory symptoms or medical concerns, consult a qualified healthcare professional.`;
  }

  const warnings: string[] = [];
  if (aqi !== null && aqi > 100) {
    warnings.push(`Elevated AQI (${aqi} — ${category}): Sensitive groups should reduce prolonged outdoor exertion.`);
  }
  if (isDemo) {
    warnings.push('Air quality readings are from the Phase 2 demonstration dataset (GOOGLE_AIR_QUALITY_API_KEY not set).');
  }

  return {
    shortAnswer,
    currentContextSummary: `${city} • ${cur.primaryIndex.displayName}: ${aqi} (${category}) • Observed ${new Date(
      cur.dateTime
    ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    recommendedActions,
    explanation,
    warnings,
    followUpQuestions: [
      'When is the cleanest window for a walk today?',
      'How should we protect children & seniors today?',
      'When should I ventilate my home?',
    ],
    dataSource: isDemo ? 'Demonstration Dataset (Phase 2)' : 'Google Maps Platform Air Quality API',
    timestamp: cur.dateTime || nowIso,
    aqiContext: {
      city,
      aqi,
      category,
      dominantPollutant: cur.primaryIndex.dominantPollutant || null,
      isDemo,
      available: true,
    },
    isGeminiLive: false,
    statusExplanation:
      'Context-grounded demonstration AI response shown because GEMINI_API_KEY is not configured.',
  };
}

function buildFallbackIndoorGuidance(
  question: string,
  ctx: GroundedAirContext
): IndoorGuidanceResponse {
  const nowIso = new Date().toISOString();
  const city = ctx.location.city;
  const aqi = ctx.current?.primaryIndex.aqi ?? null;
  const category = ctx.current?.primaryIndex.category ?? 'Unavailable';
  const isDemo = ctx.current?.isDemo ?? true;

  const highOutdoor = aqi !== null && aqi > 120;

  return {
    shortAnswer:
      aqi !== null
        ? `Outdoor AQI in ${city} is ${aqi} (${category}). ${
            highOutdoor
              ? 'Keep outdoor air infiltration low right now and rely on indoor filtration.'
              : 'Brief cross-ventilation away from busy roads is reasonable during midday.'
          } (Note: No physical indoor sensor is connected.)`
        : `Outdoor AQI is unavailable right now; ventilate only if outside air appears clear. Addressing: "${question}"`,
    ventilationWindow: highOutdoor
      ? `Outdoor AQI is ${aqi} (${category}) — keep windows closed during morning/evening smog peaks and ventilate briefly only if midday AQI improves.`
      : 'Recommended window: 1:00 PM – 2:30 PM (15–20 mins cross-ventilation) when daytime mixing typically lowers ground-level dust.',
    roomActions: [
      'Run HEPA air purifier on Auto or Sleep mode in bedrooms and living areas.',
      'Seal window and door gaps facing heavy traffic corridors during winter smog.',
      'Keep bedroom doors slightly ajar or use purifier circulation overnight for comfortable CO₂ levels.',
    ],
    householdTips: [
      'Use kitchen exhaust fan during and 15 minutes after frying or high-heat cooking.',
      'Wet-mop floors and wipe surfaces with a damp microfiber cloth instead of dry sweeping.',
      'Avoid indoor incense, candles, or tobacco smoke while outdoor pollution is elevated.',
    ],
    smogPrecautions: [
      'Check outdoor AQI before opening balcony doors early in the morning during winter inversion.',
      'Wash face and change outer clothes after returning from dusty or high-traffic commutes.',
    ],
    outdoorVsIndoorNote:
      'Important: BreatheWise AI uses outdoor air-quality readings for context. No physical indoor air sensor is connected, so indoor AQI is not directly measured.',
    dataSource: ctx.current?.source || 'demonstration-dataset',
    timestamp: ctx.current?.dateTime || nowIso,
    isDemo,
    isGeminiLive: false,
    statusExplanation:
      'Context-grounded demonstration indoor guidance shown because GEMINI_API_KEY is not configured.',
  };
}

export async function getAiHealth(_req: Request, res: Response) {
  const config = getGeminiConfig();
  return res.json({
    status: 'ok',
    service: 'BreatheWise AI Intelligence Layer',
    geminiConfigured: isGeminiConfigured(),
    model: config.model,
    mode: isGeminiConfigured() ? 'live-gemini' : 'contextual-demonstration',
    timestamp: new Date().toISOString(),
  });
}

export async function postAiChat(req: Request, res: Response) {
  try {
    const {
      message,
      conversationId,
      sessionId = 'default-session',
      location,
      householdMembers,
      preferences,
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PARAMETERS',
          message: 'A non-empty message string is required.',
          retryable: false,
        },
      });
    }

    const trimmedMsg = message.trim().slice(0, 1500);
    const activeConvId =
      typeof conversationId === 'string' && conversationId.trim()
        ? conversationId.trim()
        : `conv_${Date.now()}`;

    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });

    await ensureConversation(activeConvId, sessionId, trimmedMsg, ctx.location.city);
    const previousMessages = await getConversationMessages(activeConvId);

    let structured: StructuredAiResponse;

    if (!isGeminiConfigured()) {
      structured = buildFallbackChatResponse(trimmedMsg, ctx);
    } else {
      const { systemInstruction, userPrompt } = buildChatPrompts(
        trimmedMsg,
        ctx,
        previousMessages.map((m) => ({ role: m.role, content: m.content }))
      );

      const { data, model } = await generateGeminiJson<Partial<StructuredAiResponse>>(
        systemInstruction,
        userPrompt
      );

      const cur = ctx.current;
      const isDemo = cur?.isDemo ?? true;
      structured = {
        shortAnswer: String(data?.shortAnswer || 'Here is your air-quality guidance.'),
        currentContextSummary: String(
          data?.currentContextSummary ||
            (cur
              ? `${ctx.location.city} • ${cur.primaryIndex.displayName}: ${cur.primaryIndex.aqi} (${cur.primaryIndex.category})`
              : `${ctx.location.city} • Air-quality readings unavailable`)
        ),
        recommendedActions: Array.isArray(data?.recommendedActions)
          ? data.recommendedActions.map(String).slice(0, 5)
          : ['Check the Air Quality tab for hourly forecast updates.'],
        explanation: String(data?.explanation || ''),
        warnings: Array.isArray(data?.warnings) ? data.warnings.map(String) : [],
        followUpQuestions: Array.isArray(data?.followUpQuestions)
          ? data.followUpQuestions.map(String).slice(0, 3)
          : [],
        dataSource: cur
          ? isDemo
            ? 'Demonstration Dataset (Phase 2)'
            : 'Google Maps Platform Air Quality API'
          : 'Air Quality Service Unavailable',
        timestamp: cur?.dateTime || new Date().toISOString(),
        aqiContext: {
          city: ctx.location.city,
          aqi: cur?.primaryIndex.aqi ?? null,
          category: cur?.primaryIndex.category ?? 'Unavailable',
          dominantPollutant: cur?.primaryIndex.dominantPollutant || null,
          isDemo,
          available: ctx.airQualityAvailable,
        },
        isGeminiLive: true,
        statusExplanation: `Answered by Gemini (${model}) grounded in ${
          ctx.airQualityAvailable ? (isDemo ? 'demonstration' : 'live') : 'unavailable'
        } AQ data.`,
      };
    }

    const nowIso = new Date().toISOString();
    await appendMessage({
      messageId: `msg_u_${Date.now()}`,
      conversationId: activeConvId,
      role: 'user',
      content: trimmedMsg,
      createdAt: nowIso,
    });
    await appendMessage({
      messageId: `msg_a_${Date.now() + 1}`,
      conversationId: activeConvId,
      role: 'assistant',
      content: structured.shortAnswer,
      structuredResponse: structured,
      createdAt: new Date().toISOString(),
    });

    return res.json({
      conversationId: activeConvId,
      response: structured,
    });
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      const status = err.code === 'GEMINI_RATE_LIMITED' ? 429 : err.code === 'GEMINI_TIMEOUT' ? 504 : 502;
      return res.status(status).json({
        error: {
          code: err.code,
          message: err.message,
          retryable: err.retryable,
        },
      });
    }
    return res.status(500).json({
      error: {
        code: 'AI_INTERNAL_ERROR',
        message: getErrorMessage(err, 'Unexpected error processing AI chat request.'),
        retryable: true,
      },
    });
  }
}

export async function postAiRecommendations(req: Request, res: Response) {
  try {
    const { location, sessionId = 'default-session', householdMembers, preferences } = req.body || {};
    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });
    const result = await generatePersonalizedRecommendations(ctx);
    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'AI_INTERNAL_ERROR',
        message: getErrorMessage(err, 'Failed to generate recommendations.'),
        retryable: true,
      },
    });
  }
}

export async function postAiDailyPlan(req: Request, res: Response) {
  try {
    const { location, sessionId = 'default-session', householdMembers, preferences } = req.body || {};
    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });
    const plan = await generatePersonalizedDailyPlan(ctx, sessionId);
    return res.json(plan);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'AI_INTERNAL_ERROR',
        message: getErrorMessage(err, 'Failed to generate daily plan.'),
        retryable: true,
      },
    });
  }
}

export async function postAiIndoorGuidance(req: Request, res: Response) {
  try {
    const {
      question = 'How can I improve indoor air quality today?',
      location,
      sessionId = 'default-session',
      householdMembers,
      preferences,
    } = req.body || {};

    if (typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({
        error: { code: 'INVALID_PARAMETERS', message: 'Question must be a non-empty string.', retryable: false },
      });
    }

    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });

    if (!isGeminiConfigured()) {
      return res.json(buildFallbackIndoorGuidance(question.trim(), ctx));
    }

    const { systemInstruction, userPrompt } = buildIndoorGuidancePrompts(question.trim(), ctx);
    const { data, model } = await generateGeminiJson<Partial<IndoorGuidanceResponse>>(
      systemInstruction,
      userPrompt
    );

    const isDemo = ctx.current?.isDemo ?? true;
    const response: IndoorGuidanceResponse = {
      shortAnswer: String(data?.shortAnswer || 'Follow targeted ventilation and indoor dust control.'),
      ventilationWindow: String(data?.ventilationWindow || 'Ventilate briefly during midday when outdoor AQI dips.'),
      roomActions: Array.isArray(data?.roomActions) ? data.roomActions.map(String) : [],
      householdTips: Array.isArray(data?.householdTips) ? data.householdTips.map(String) : [],
      smogPrecautions: Array.isArray(data?.smogPrecautions) ? data.smogPrecautions.map(String) : [],
      outdoorVsIndoorNote:
        'Outdoor air-quality readings are used for context. No physical indoor air sensor is connected.',
      dataSource: ctx.current?.source || 'demonstration-dataset',
      timestamp: ctx.current?.dateTime || new Date().toISOString(),
      isDemo,
      isGeminiLive: true,
      statusExplanation: `Generated by Gemini (${model}) using outdoor ${
        isDemo ? 'demonstration' : 'live'
      } air-quality context.`,
    };

    return res.json(response);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'AI_INTERNAL_ERROR',
        message: getErrorMessage(err, 'Failed to generate indoor guidance.'),
        retryable: true,
      },
    });
  }
}

export async function getConversations(req: Request, res: Response) {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default-session';
  const conversations = await listConversations(sessionId);
  return res.json({ conversations });
}

export async function getConversationById(req: Request, res: Response) {
  const id = String(req.params.id || '');
  if (!id) {
    return res.status(400).json({ error: { code: 'INVALID_PARAMETERS', message: 'Conversation ID required.', retryable: false } });
  }
  const messages = await getConversationMessages(id);
  return res.json({ conversationId: id, messages });
}

export async function deleteConversation(req: Request, res: Response) {
  const id = String(req.params.id || '');
  if (!id) {
    return res.status(400).json({ error: { code: 'INVALID_PARAMETERS', message: 'Conversation ID required.', retryable: false } });
  }
  const deleted = await deleteConversationById(id);
  return res.json({ deleted, conversationId: id });
}

export async function getPreferences(req: Request, res: Response) {
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : 'default-session';
  const preferences = await getUserPreferences(sessionId);
  return res.json(preferences);
}

export async function putPreferences(req: Request, res: Response) {
  const { sessionId = 'default-session', preferredCity, schedule, householdMembers } = req.body || {};
  const saved = await saveUserPreferences(sessionId, {
    preferredCity,
    schedule,
    householdMembers,
  });
  return res.json(saved);
}
