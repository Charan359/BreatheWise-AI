import { Request, Response, NextFunction } from 'express';

const MAX_SAMPLES = 200;
const responseTimesMs: number[] = [];
let totalRequests = 0;
let serverErrors = 0;
const startedAtMs = Date.now();

/**
 * Records API response durations for real-time performance monitoring.
 */
export function performanceMonitorMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  const startNs = process.hrtime.bigint();
  totalRequests += 1;

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1_000_000;
    responseTimesMs.push(Math.round(elapsedMs * 100) / 100);
    if (responseTimesMs.length > MAX_SAMPLES) {
      responseTimesMs.shift();
    }
    if (res.statusCode >= 500) {
      serverErrors += 1;
    }
  });

  next();
}

export interface PerformanceMetricsSnapshot {
  uptimeSeconds: number;
  totalRequests: number;
  sampledRequests: number;
  avgResponseMs: number;
  p95ResponseMs: number;
  serverErrors: number;
  memoryRssMb: number;
  heapUsedMb: number;
}

export function getPerformanceMetrics(): PerformanceMetricsSnapshot {
  const sorted = [...responseTimesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const avg = sorted.length > 0 ? Math.round((sum / sorted.length) * 100) / 100 : 0;
  const p95Index = sorted.length > 0 ? Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95)) : 0;
  const p95 = sorted.length > 0 ? sorted[p95Index] : 0;

  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.round((Date.now() - startedAtMs) / 1000),
    totalRequests,
    sampledRequests: sorted.length,
    avgResponseMs: avg,
    p95ResponseMs: p95,
    serverErrors,
    memoryRssMb: Math.round((mem.rss / (1024 * 1024)) * 10) / 10,
    heapUsedMb: Math.round((mem.heapUsed / (1024 * 1024)) * 10) / 10,
  };
}
