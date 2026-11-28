import { Router, Request, Response } from 'express';
import { getErrorMessage } from '../middleware/errorHandler';
import { rateLimit } from '../middleware/rateLimit';
import { gatherGroundedContext } from '../services/contextService';
import { GeminiServiceError } from '../services/geminiService';
import { generatePersonalizedRecommendations } from '../services/recommendationService';
import { generateFamilyDailyPlan } from '../services/familyPlanService';
import {
  addFamilyMember,
  deleteFamilyMember,
  listFamilyMembers,
  updateFamilyMember,
  validateCreateInput,
  validateUpdateInput,
} from '../services/familyService';

const router = Router();
const familyLimiter = rateLimit(60, 60_000);

function getSessionId(req: Request): string {
  const fromQuery = typeof req.query.sessionId === 'string' ? req.query.sessionId : '';
  const fromBody = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
  return fromQuery || fromBody || 'default-session';
}

router.get('/', familyLimiter, async (req: Request, res: Response) => {
  const sessionId = getSessionId(req);
  const members = await listFamilyMembers(sessionId);
  return res.json({ sessionId, members });
});

router.post('/members', familyLimiter, async (req: Request, res: Response) => {
  const sessionId = getSessionId(req);
  const validation = validateCreateInput(req.body);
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
    const member = await addFamilyMember(sessionId, validation.sanitized);
    const members = await listFamilyMembers(sessionId);
    return res.status(201).json({ member, members });
  } catch (err: unknown) {
    return res.status(400).json({
      error: {
        code: 'FAMILY_LIMIT_OR_ERROR',
        message: getErrorMessage(err, 'Unable to add family member.'),
        retryable: false,
      },
    });
  }
});

router.put('/members/:id', familyLimiter, async (req: Request, res: Response) => {
  const sessionId = getSessionId(req);
  const memberId = String(req.params.id || '');
  if (!memberId) {
    return res.status(400).json({
      error: { code: 'INVALID_PARAMETERS', message: 'Member ID is required.', retryable: false },
    });
  }

  const validation = validateUpdateInput(req.body);
  if (!validation.valid || !validation.sanitized) {
    return res.status(400).json({
      error: {
        code: 'INVALID_PARAMETERS',
        message: validation.errors.join(' '),
        retryable: false,
      },
    });
  }

  const updated = await updateFamilyMember(sessionId, memberId, validation.sanitized);
  if (!updated) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Family member not found.', retryable: false },
    });
  }

  const members = await listFamilyMembers(sessionId);
  return res.json({ member: updated, members });
});

router.delete('/members/:id', familyLimiter, async (req: Request, res: Response) => {
  const sessionId = getSessionId(req);
  const memberId = String(req.params.id || '');
  if (!memberId) {
    return res.status(400).json({
      error: { code: 'INVALID_PARAMETERS', message: 'Member ID is required.', retryable: false },
    });
  }

  const deleted = await deleteFamilyMember(sessionId, memberId);
  if (!deleted) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Family member not found.', retryable: false },
    });
  }

  const members = await listFamilyMembers(sessionId);
  return res.json({ deleted: true, memberId, members });
});

router.get('/recommendations', familyLimiter, async (req: Request, res: Response) => {
  try {
    const sessionId = getSessionId(req);
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const lat = typeof req.query.lat === 'string' ? Number(req.query.lat) : undefined;
    const lng = typeof req.query.lng === 'string' ? Number(req.query.lng) : undefined;

    const members = await listFamilyMembers(sessionId);
    const ctx = await gatherGroundedContext({
      sessionId,
      location: {
        ...(city ? { city } : {}),
        ...(typeof lat === 'number' && Number.isFinite(lat) ? { latitude: lat } : {}),
        ...(typeof lng === 'number' && Number.isFinite(lng) ? { longitude: lng } : {}),
      },
      householdMembers: members.map((m) => ({
        name: m.name,
        ageGroup: m.ageGroup,
        sensitivityLevel: m.sensitivityLevel,
        hasRespiratorySensitivity: m.hasRespiratorySensitivity,
        notes: m.notes,
      })),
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
        code: 'FAMILY_RECOMMENDATIONS_ERROR',
        message: getErrorMessage(err, 'Failed to generate family recommendations.'),
        retryable: true,
      },
    });
  }
});

router.post('/daily-plan', familyLimiter, async (req: Request, res: Response) => {
  try {
    const sessionId = getSessionId(req);
    const { location, preferences } = req.body || {};
    const members = await listFamilyMembers(sessionId);

    const ctx = await gatherGroundedContext({
      sessionId,
      location,
      preferences,
      householdMembers: members.map((m) => ({
        name: m.name,
        ageGroup: m.ageGroup,
        sensitivityLevel: m.sensitivityLevel,
        hasRespiratorySensitivity: m.hasRespiratorySensitivity,
        notes: m.notes,
      })),
    });

    const plan = await generateFamilyDailyPlan(members, ctx);
    return res.json(plan);
  } catch (err: unknown) {
    if (err instanceof GeminiServiceError) {
      return res.status(err.code === 'GEMINI_RATE_LIMITED' ? 429 : 502).json({
        error: { code: err.code, message: err.message, retryable: err.retryable },
      });
    }
    return res.status(500).json({
      error: {
        code: 'FAMILY_PLAN_ERROR',
        message: getErrorMessage(err, 'Failed to generate family daily safety plan.'),
        retryable: true,
      },
    });
  }
});

export default router;
