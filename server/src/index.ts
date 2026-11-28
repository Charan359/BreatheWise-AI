import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import apiRoutes from './routes/api';
import airQualityRoutes from './routes/airQualityRoutes';
import aiRoutes from './routes/aiRoutes';
import familyRoutes from './routes/familyRoutes';
import indoorAirRoutes from './routes/indoorAirRoutes';
import commuteRoutes from './routes/commuteRoutes';
import activitiesRoutes from './routes/activitiesRoutes';
import impactRoutes from './routes/impactRoutes';
import communityRoutes from './routes/communityRoutes';
import challengesRoutes from './routes/challengesRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import achievementsRoutes from './routes/achievementsRoutes';
import insightsRoutes from './routes/insightsRoutes';
import systemHealthRoutes from './routes/systemHealthRoutes';
import { connectDatabase } from './config/db';
import { validateEnv } from './config/envValidation';
import { securityHeaders } from './middleware/securityHeaders';
import { sanitizeInput } from './middleware/inputSanitizer';
import { performanceMonitorMiddleware } from './middleware/performanceMonitor';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();
validateEnv();

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use(securityHeaders);
app.use(performanceMonitorMiddleware);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const isAllowedPreviewOrigin = (origin: string): boolean =>
  /^https:\/\/breath(e)?-?wise[a-z0-9-]*\.vercel\.app$/i.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      const normalized = origin.trim().replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized) || isAllowedPreviewOrigin(normalized)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(sanitizeInput);

app.use('/api', apiRoutes);
app.use('/api/air-quality', airQualityRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/family', familyRoutes);
app.use('/api/indoor-air', indoorAirRoutes);
app.use('/api/commute', commuteRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/impact', impactRoutes);
app.use('/api/community', communityRoutes);
app.use('/api/challenges', challengesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/achievements', achievementsRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/system', systemHealthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  await connectDatabase();
  app.listen(PORT, () => {
    console.info(`[Server] BreatheWise AI backend running on http://localhost:${PORT}`);
  });
};

startServer();
