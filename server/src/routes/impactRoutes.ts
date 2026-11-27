import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import { listEmissionFactors } from '../services/emissionsService';
import {
  getImpactSummary,
  getMonthlyImpact,
  getWeeklyImpact,
} from '../services/impactTrackerService';

const router = Router();
const impactLimiter = rateLimit(60, 60_000);

function getUserId(req: Request): string {
  return typeof req.query.userId === 'string' && req.query.userId
    ? req.query.userId
    : 'default-session';
}

router.get('/summary', impactLimiter, async (req: Request, res: Response) => {
  const summary = await getImpactSummary(getUserId(req));
  return res.json(summary);
});

router.get('/weekly', impactLimiter, async (req: Request, res: Response) => {
  const weekly = await getWeeklyImpact(getUserId(req));
  return res.json(weekly);
});

router.get('/monthly', impactLimiter, async (req: Request, res: Response) => {
  const monthly = await getMonthlyImpact(getUserId(req));
  return res.json(monthly);
});

router.get('/emission-factors', impactLimiter, (_req: Request, res: Response) => {
  return res.json({ factors: listEmissionFactors() });
});

export default router;
