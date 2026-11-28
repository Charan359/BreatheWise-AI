import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import {
  getAirQualityAnalytics,
  getEnvironmentalImpactAnalytics,
  parseAnalyticsRange,
} from '../services/analyticsService';

const router = Router();
const analyticsLimiter = rateLimit(60, 60_000);

router.get('/air-quality', analyticsLimiter, async (req: Request, res: Response) => {
  try {
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const range = parseAnalyticsRange(
      typeof req.query.range === 'string' ? req.query.range : undefined
    );
    const lat = typeof req.query.lat === 'string' ? Number(req.query.lat) : undefined;
    const lng = typeof req.query.lng === 'string' ? Number(req.query.lng) : undefined;

    const data = await getAirQualityAnalytics({
      city,
      range,
      latitude: typeof lat === 'number' && Number.isFinite(lat) ? lat : undefined,
      longitude: typeof lng === 'number' && Number.isFinite(lng) ? lng : undefined,
    });
    return res.json(data);
  } catch (err: unknown) {
    return res.status(500).json({
      error: {
        code: 'ANALYTICS_ERROR',
        message: err instanceof Error ? err.message : 'Failed to compute air quality analytics.',
        retryable: true,
      },
    });
  }
});

router.get('/environmental-impact', analyticsLimiter, async (req: Request, res: Response) => {
  const userId =
    typeof req.query.userId === 'string' && req.query.userId
      ? req.query.userId
      : 'default-session';
  const data = await getEnvironmentalImpactAnalytics(userId);
  return res.json(data);
});

export default router;
