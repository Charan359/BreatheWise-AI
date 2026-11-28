import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import {
  createActivity,
  deleteActivity,
  listActivities,
  updateActivity,
  validateCreateActivity,
  validateUpdateActivity,
} from '../services/sustainableActivityService';

const router = Router();
const activityLimiter = rateLimit(60, 60_000);

function getUserId(req: Request): string {
  const fromQuery = typeof req.query.userId === 'string' ? req.query.userId : '';
  const fromBody = typeof req.body?.userId === 'string' ? req.body.userId : '';
  return fromQuery || fromBody || 'default-session';
}

router.get('/', activityLimiter, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const activities = await listActivities(userId);
  return res.json({ userId, activities });
});

router.post('/', activityLimiter, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const validation = validateCreateActivity(req.body);
  if (!validation.valid || !validation.sanitized) {
    return res.status(400).json({
      error: {
        code: 'INVALID_PARAMETERS',
        message: validation.errors.join(' '),
        retryable: false,
      },
    });
  }

  try {
    const activity = await createActivity(userId, validation.sanitized);
    const activities = await listActivities(userId);
    return res.status(201).json({ activity, activities });
  } catch (err: unknown) {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_OR_INVALID_ACTIVITY',
        message: err instanceof Error ? err.message : 'Unable to log sustainable activity.',
        retryable: false,
      },
    });
  }
});

router.put('/:id', activityLimiter, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const activityId = String(req.params.id || '');
  if (!activityId) {
    return res.status(400).json({
      error: { code: 'INVALID_PARAMETERS', message: 'Activity ID is required.', retryable: false },
    });
  }

  const validation = validateUpdateActivity(req.body);
  if (!validation.valid || !validation.sanitized) {
    return res.status(400).json({
      error: {
        code: 'INVALID_PARAMETERS',
        message: validation.errors.join(' '),
        retryable: false,
      },
    });
  }

  const updated = await updateActivity(userId, activityId, validation.sanitized);
  if (!updated) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Activity record not found.', retryable: false },
    });
  }

  const activities = await listActivities(userId);
  return res.json({ activity: updated, activities });
});

router.delete('/:id', activityLimiter, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const activityId = String(req.params.id || '');
  if (!activityId) {
    return res.status(400).json({
      error: { code: 'INVALID_PARAMETERS', message: 'Activity ID is required.', retryable: false },
    });
  }

  const deleted = await deleteActivity(userId, activityId);
  if (!deleted) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Activity record not found.', retryable: false },
    });
  }

  const activities = await listActivities(userId);
  return res.json({ deleted: true, activityId, activities });
});

export default router;
