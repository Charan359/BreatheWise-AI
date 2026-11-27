import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import { evaluateUserAchievements, listAchievements } from '../services/achievementService';

const router = Router();
const achLimiter = rateLimit(60, 60_000);

router.get('/', achLimiter, async (_req: Request, res: Response) => {
  const achievements = await listAchievements();
  return res.json({ achievements });
});

router.get('/user', achLimiter, async (req: Request, res: Response) => {
  const userId =
    typeof req.query.userId === 'string' && req.query.userId
      ? req.query.userId
      : 'default-session';
  const result = await evaluateUserAchievements(userId);
  return res.json(result);
});

export default router;
