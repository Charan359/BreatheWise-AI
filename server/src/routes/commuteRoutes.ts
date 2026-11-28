import { Router, Request, Response } from 'express';
import { getErrorMessage } from '../middleware/errorHandler';
import { rateLimit } from '../middleware/rateLimit';
import { gatherGroundedContext } from '../services/contextService';
import { GeminiServiceError } from '../services/geminiService';
import { compareAllCommuteModes, planSingleCommute } from '../services/commuteService';
import { generateCommuteRecommendations } from '../services/commuteRecommendationService';

const router = Router();
const commuteLimiter = rateLimit(60, 60_000);

router.post('/plan', commuteLimiter, async (req: Request, res: Response) => {
  try {
    const {
      origin,
      destination,
      travelMode = 'metro_transit',
      outdoorAqi,
      userId = 'default-session',
    } = req.body || {};

    if (!origin || !destination) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PARAMETERS',
          message: 'Both origin and destination are required.',
          retryable: false,
        },
      });
    }

    const result = await planSingleCommute({
      userId,
      origin,
      destination,
      travelMode,
      outdoorAqi: typeof outdoorAqi === 'number' ? outdoorAqi : null,
    });

    return res.json(result);
  } catch (err: unknown) {
    return res.status(500).json({
      error: {
        code: 'COMMUTE_PLAN_ERROR',
        message: getErrorMessage(err, 'Unable to compute commute route.'),
        retryable: true,
      },
    });
  }
});

router.post('/compare', commuteLimiter, async (req: Request, res: Response) => {
  try {
    const { origin, destination, outdoorAqi } = req.body || {};

    if (!origin || !destination) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PARAMETERS',
          message: 'Both origin and destination are required.',
          retryable: false,
        },
      });
    }

    const comparison = await compareAllCommuteModes({
      origin,
      destination,
      outdoorAqi: typeof outdoorAqi === 'number' ? outdoorAqi : null,
    });

    return res.json(comparison);
  } catch (err: unknown) {
    return res.status(500).json({
      error: {
        code: 'COMMUTE_COMPARE_ERROR',
        message: getErrorMessage(err, 'Unable to compare commute modes.'),
        retryable: true,
      },
    });
  }
});

router.post('/recommendations', commuteLimiter, async (req: Request, res: Response) => {
  try {
    const {
      origin = 'Indiranagar, Bengaluru',
      destination = 'Whitefield Tech Park, Bengaluru',
      distanceKm,
      selectedMode,
      location,
      sessionId = 'default-session',
    } = req.body || {};

    const ctx = await gatherGroundedContext({
      location,
      sessionId,
    });

    const recs = await generateCommuteRecommendations({
      ctx,
      origin: typeof origin === 'string' ? origin : origin?.name || 'Origin',
      destination: typeof destination === 'string' ? destination : destination?.name || 'Destination',
      distanceKm: typeof distanceKm === 'number' ? distanceKm : undefined,
      selectedMode: typeof selectedMode === 'string' ? selectedMode : undefined,
    });

    return res.json(recs);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'COMMUTE_RECOMMENDATIONS_ERROR',
        message: getErrorMessage(err, 'Failed to generate commute recommendations.'),
        retryable: true,
      },
    });
  }
});

export default router;
