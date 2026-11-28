import { Router, Request, Response } from 'express';
import { rateLimit } from '../middleware/rateLimit';
import {
  createCommunityReport,
  listCommunityReports,
  updateReportStatus,
  validateCommunityReportInput,
  VerificationStatus,
} from '../services/communityReportService';
import { getCommunityImpactStats } from '../services/communityService';

const router = Router();
const communityLimiter = rateLimit(60, 60_000);

function getUserId(req: Request): string {
  const q = typeof req.query.userId === 'string' ? req.query.userId : '';
  const b = typeof req.body?.userId === 'string' ? req.body.userId : '';
  return q || b || 'default-session';
}

router.get('/reports', communityLimiter, async (req: Request, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const reports = await listCommunityReports(city);
  return res.json({ reports });
});

router.post('/reports', communityLimiter, async (req: Request, res: Response) => {
  const userId = getUserId(req);
  const validation = validateCommunityReportInput(req.body);
  if (!validation.valid || !validation.sanitized) {
    return res.status(400).json({
      error: {
        code: 'INVALID_PARAMETERS',
        message: validation.errors.join(' '),
        retryable: false,
      },
    });
  }

  const report = await createCommunityReport(userId, validation.sanitized);
  const reports = await listCommunityReports();
  return res.status(201).json({ report, reports });
});

router.patch('/reports/:id/status', communityLimiter, async (req: Request, res: Response) => {
  const reportId = String(req.params.id || '');
  const status = req.body?.status as VerificationStatus;
  if (!reportId || !status) {
    return res.status(400).json({
      error: {
        code: 'INVALID_PARAMETERS',
        message: 'reportId and status are required.',
        retryable: false,
      },
    });
  }

  try {
    const updated = await updateReportStatus(reportId, status);
    if (!updated) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Community report not found.', retryable: false },
      });
    }
    return res.json({ report: updated });
  } catch (err: unknown) {
    return res.status(400).json({
      error: {
        code: 'INVALID_STATUS',
        message: err instanceof Error ? err.message : 'Invalid status.',
        retryable: false,
      },
    });
  }
});

router.get('/impact', communityLimiter, async (req: Request, res: Response) => {
  const impact = await getCommunityImpactStats(getUserId(req));
  return res.json(impact);
});

export default router;
