import { Router } from 'express';
import {
  deleteConversation,
  getAiHealth,
  getConversationById,
  getConversations,
  getPreferences,
  postAiChat,
  postAiDailyPlan,
  postAiIndoorGuidance,
  postAiRecommendations,
  putPreferences,
} from '../controllers/aiController';
import { rateLimit } from '../middleware/rateLimit';

const router = Router();

router.use(rateLimit(60, 60_000));

router.get('/health', getAiHealth);
router.post('/chat', postAiChat);
router.post('/recommendations', postAiRecommendations);
router.post('/daily-plan', postAiDailyPlan);
router.post('/indoor-guidance', postAiIndoorGuidance);
router.get('/conversations', getConversations);
router.get('/conversations/:id', getConversationById);
router.delete('/conversations/:id', deleteConversation);
router.get('/preferences', getPreferences);
router.put('/preferences', putPreferences);

export default router;
