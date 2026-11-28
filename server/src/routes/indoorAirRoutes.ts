import { Router, Request, Response } from 'express';
import { postAiIndoorGuidance } from '../controllers/aiController';
import { getErrorMessage } from '../middleware/errorHandler';
import { rateLimit } from '../middleware/rateLimit';
import { gatherGroundedContext } from '../services/contextService';
import { GeminiServiceError } from '../services/geminiService';
import { generateRoomGuidance, isValidRoomType } from '../services/roomGuidanceService';
import { generateVentilationGuidance } from '../services/ventilationService';
import { RoomType } from '../types/ai';

const router = Router();
const indoorLimiter = rateLimit(60, 60_000);

router.post('/guidance', indoorLimiter, postAiIndoorGuidance);

router.post('/room-analysis', indoorLimiter, async (req: Request, res: Response) => {
  try {
    const {
      roomType,
      location,
      sessionId = 'default-session',
      householdMembers,
      preferences,
    } = req.body || {};

    if (!isValidRoomType(roomType)) {
      return res.status(400).json({
        error: {
          code: 'INVALID_PARAMETERS',
          message: 'roomType must be one of: living-room, bedroom, kitchen, study-room.',
          retryable: false,
        },
      });
    }

    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });

    const result = await generateRoomGuidance(roomType, ctx);
    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'ROOM_ANALYSIS_ERROR',
        message: getErrorMessage(err, 'Failed to generate room-specific guidance.'),
        retryable: true,
      },
    });
  }
});

router.post('/ventilation-guidance', indoorLimiter, async (req: Request, res: Response) => {
  try {
    const {
      roomType,
      location,
      sessionId = 'default-session',
      householdMembers,
      preferences,
    } = req.body || {};

    const validRoom: RoomType | undefined = isValidRoomType(roomType) ? roomType : undefined;

    const ctx = await gatherGroundedContext({
      location,
      sessionId,
      householdMembers,
      preferences,
    });

    const result = await generateVentilationGuidance(ctx, validRoom);
    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'VENTILATION_GUIDANCE_ERROR',
        message: getErrorMessage(err, 'Failed to generate ventilation guidance.'),
        retryable: true,
      },
    });
  }
});

export default router;
