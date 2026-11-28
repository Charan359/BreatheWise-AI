import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import { generateAdvancedInsights } from '../services/advancedInsightsService';
import { GeminiServiceError } from '../services/geminiService';

const router = Router();
const insightsLimiter = rateLimit(40, 60_000);

router.get('/advanced', insightsLimiter, async (req: Request, res: Response) => {
  try {
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const range = typeof req.query.range === 'string' ? req.query.range : '7d';
    const userId =
      typeof req.query.userId === 'string' && req.query.userId
        ? req.query.userId
        : 'default-session';

    const result = await generateAdvancedInsights({ city, range, userId });
    return res.json(result);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'INSIGHTS_ERROR',
        message: err instanceof Error ? err.message : 'Unable to generate advanced insights.',
        retryable: true,
      },
    });
  }
});

export default router;
