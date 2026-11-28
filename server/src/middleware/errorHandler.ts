import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  retryable?: boolean;
}

/**
 * Safely extract an error message from an unknown caught value.
 */
export function getErrorMessage(
  err: unknown,
  fallback = 'An unexpected error occurred.'
): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  return fallback;
}

/**
 * Handles unknown API routes with a clean JSON 404 payload.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
      retryable: false,
    },
  });
}

/**
 * Centralized Express error handler.
 * Sanitizes error details in production so internal paths/stacks never leak.
 */
export function errorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error('[Server Error]', err.message);
  }

  res.status(statusCode).json({
    error: {
      code: err.code || (statusCode === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR'),
      message:
        isProd && statusCode >= 500
          ? 'An unexpected server error occurred. Please try again shortly.'
          : err.message || 'An unexpected error occurred.',
      retryable: err.retryable ?? statusCode >= 500,
    },
  });
}
