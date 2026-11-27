import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { getPerformanceMetrics } from '../middleware/performanceMonitor';
import { rateLimit } from '../middleware/rateLimit';

const router = Router();

const MONGO_STATES: Record<number, string> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * GET /api/system/health
 * Returns live server health, MongoDB status, integration key presence,
 * and measured API performance metrics.
 */
router.get('/health', rateLimit(60, 60_000), (_req: Request, res: Response) => {
  const readyState = mongoose.connection.readyState;
  const mongoConfigured = Boolean(process.env.MONGODB_URI?.trim());
  const mongoStatus =
    readyState === 1
      ? 'Connected'
      : mongoConfigured
      ? `Unavailable (${MONGO_STATES[readyState] || 'disconnected'} — In-Memory Fallback)`
      : 'In-Memory Fallback (MONGODB_URI not set)';

  const airQualityConfigured = Boolean(process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim());
  const openMeteoEnabled = process.env.ENABLE_OPEN_METEO_FALLBACK === 'true';
  const routesConfigured = Boolean(
    (process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY)?.trim()
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const groqConfigured = Boolean(process.env.GROQ_API_KEY?.trim());

  const performance = getPerformanceMetrics();

  res.json({
    status: 'healthy',
    service: 'BreatheWise AI Platform',
    phase: 'Phase 7 — Security, Performance & Complete System Integration',
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
    components: {
      backend: { status: 'Online', label: 'Express + TypeScript API' },
      database: {
        status: readyState === 1 ? 'Connected' : 'Fallback Mode',
        detail: mongoStatus,
        readyState,
      },
      integrations: [
        {
          id: 'google-air-quality',
          name: 'Air Quality Data Source',
          status: airQualityConfigured
            ? 'Google Live'
            : openMeteoEnabled
            ? 'Open-Meteo Live (Free)'
            : 'Demo Mode',
          configured: airQualityConfigured || openMeteoEnabled,
          note: airQualityConfigured
            ? 'Live hourly AQI, forecast & heatmap proxy active'
            : openMeteoEnabled
            ? 'Live free Open-Meteo Air Quality API active (no billing card required)'
            : 'Explicitly labeled demonstration dataset active (no API key set)',
        },
        {
          id: 'google-routes',
          name: 'Google Maps Routes API',
          status: routesConfigured ? 'Configured' : 'Demo Mode',
          configured: routesConfigured,
          note: routesConfigured
            ? 'Live route distance & duration proxy active'
            : 'Haversine demonstration fallback active (no billing card required)',
        },
        {
          id: 'google-gemini',
          name: 'AI Intelligence (Gemini / Groq)',
          status: geminiConfigured ? 'Gemini Live' : groqConfigured ? 'Groq Live' : 'Fallback Mode',
          configured: geminiConfigured || groqConfigured,
          note: geminiConfigured
            ? `Primary: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash'}${groqConfigured ? ` | Backup: Groq (${process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'})` : ''}`
            : groqConfigured
            ? `Groq active (${process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'})`
            : 'Deterministic grounded fallback active (no API key set)',
        },
        {
          id: 'mongodb',
          name: 'MongoDB Database',
          status: readyState === 1 ? 'Connected' : 'In-Memory Fallback',
          configured: mongoConfigured,
          note: mongoStatus,
        },
      ],
    },
    performance,
  });
});

/**
 * GET /api/system/security-audit
 * Reports active security controls and transparent architectural notes.
 */
router.get('/security-audit', rateLimit(30, 60_000), (_req: Request, res: Response) => {
  res.json({
    auditedAt: new Date().toISOString(),
    overallStatus: 'Hardened (Demo Session Scope)',
    controls: [
      {
        id: 'security-headers',
        name: 'HTTP Security Headers',
        status: 'Active',
        detail:
          'X-Content-Type-Options, X-Frame-Options: DENY, XSS-Protection, Referrer-Policy, Permissions-Policy, CSP, X-Powered-By disabled',
      },
      {
        id: 'api-key-isolation',
        name: 'Backend-Only API Key Protection',
        status: 'Active',
        detail:
          'Google Air Quality, Maps Routes, and Gemini API keys remain strictly in server environment variables and are never sent to the client',
      },
      {
        id: 'rate-limiting',
        name: 'Sliding-Window Rate Limiting',
        status: 'Active',
        detail: 'Per-IP sliding-window rate limits protect AQI, AI, Commute, Community, and System endpoints',
      },
      {
        id: 'input-sanitization',
        name: 'Input & NoSQL Operator Sanitization',
        status: 'Active',
        detail: 'Strips control characters and $-prefixed / dotted keys from request body and query parameters; 1 MB JSON body limit',
      },
      {
        id: 'cors-policy',
        name: 'Restricted CORS Origin',
        status: 'Active',
        detail: `Configured for ${process.env.CLIENT_URL || 'http://localhost:5173'} with credentials support`,
      },
      {
        id: 'privacy-controls',
        name: 'Community Privacy & Data Isolation',
        status: 'Active',
        detail:
          'Community reports round coordinates (~1 km grid) and use pseudonymous aliases; family/activity records are scoped by sessionId/userId',
      },
      {
        id: 'error-sanitization',
        name: 'Centralized Error Handling',
        status: 'Active',
        detail: 'Uniform JSON error responses; stack traces suppressed in production mode',
      },
    ],
    limitations: [
      'Session-scoped identification (default-session / userId) is used for demonstration convenience without multi-tenant JWT login.',
    ],
  });
});

/**
 * GET /api/system/test-results
 * Inspects the automated test suite files in server/src/__tests__.
 */
router.get('/test-results', rateLimit(30, 60_000), (_req: Request, res: Response) => {
  const testsDir = path.resolve(__dirname, '../__tests__');
  const suites: Array<{ file: string; name: string; testCount: number }> = [];

  try {
    if (fs.existsSync(testsDir)) {
      const files = fs.readdirSync(testsDir).filter((f) => f.endsWith('.test.ts')).sort();
      for (const file of files) {
        const content = fs.readFileSync(path.join(testsDir, file), 'utf-8');
        const matches = content.match(/\btest\s*\(/g);
        suites.push({
          file,
          name: file.replace('.test.ts', ''),
          testCount: matches ? matches.length : 0,
        });
      }
    }
  } catch {
    // Graceful empty list if test directory isn't packaged in a compiled dist-only run
  }

  const totalTests = suites.reduce((sum, s) => sum + s.testCount, 0);

  res.json({
    runner: 'node:test + tsx',
    command: 'npm --prefix server test',
    suiteCount: suites.length,
    totalTests,
    suites,
    note: 'Run `npm --prefix server test` to execute live assertions against all backend modules.',
  });
});

export default router;
