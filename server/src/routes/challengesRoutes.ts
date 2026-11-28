import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import { listChallenges } from '../services/challengeService';
import { getChallengeProgress, joinChallenge } from '../services/challengeProgressService';

const router = Router();
const challengeLimiter = rateLimit(60, 60_000);

function getUserId(req: Request): string {
  const q = typeof req.query.userId === 'string' ? req.query.userId : '';
  const b = typeof req.body?.userId === 'string' ? req.body.userId : '';
  return q || b || 'default-session';
}

router.get('/', challengeLimiter, async (_req: Request, res: Response) => {
  const challenges = await listChallenges();
  return res.json({ challenges });
});

router.get('/progress', challengeLimiter, async (req: Request, res: Response) => {
  const progress = await getChallengeProgress(getUserId(req));
  return res.json({ challenges: progress });
});

router.post('/:id/join', challengeLimiter, async (req: Request, res: Response) => {
  const challengeId = String(req.params.id || '');
  if (!challengeId) {
    return res.status(400).json({
      error: { code: 'INVALID_PARAMETERS', message: 'Challenge ID required.', retryable: false },
    });
  }

  try {
    const progress = await joinChallenge(getUserId(req), challengeId);
    return res.json({ joined: true, challengeId, challenges: progress });
  } catch (err: unknown) {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: err instanceof Error ? err.message : 'Challenge not found.',
        retryable: false,
      },
    });
  }
});

export default router;
