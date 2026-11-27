import { Router, Request, Response } from 'express';

const router = Router();

/**
 * Health check endpoint for monitoring server status.
 */
router.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'BreatheWise AI API',
    phase: 'Phase 1 - Foundation & Demonstration Mode',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Demonstration air quality metadata endpoint.
 * Prepared for live external API replacement in Phase 2.
 */
router.get('/air-quality/status', (_req: Request, res: Response) => {
  res.json({
    mode: 'demonstration',
    message: 'Phase 1 serves structured demonstration data. Live AQICN/OpenWeather/Gemini integration scheduled for Phase 2.',
    supportedCities: ['Bengaluru', 'Delhi', 'Mumbai', 'Chennai', 'Hyderabad', 'Pune'],
  });
});

export default router;
