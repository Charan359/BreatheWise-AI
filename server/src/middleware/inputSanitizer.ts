import { Request, Response, NextFunction } from 'express';

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Recursively sanitizes strings and strips MongoDB operator-like keys (`$...`).
 */
function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 8) return value;

  if (typeof value === 'string') {
    return value.replace(CONTROL_CHARS_RE, '').trim();
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }

  if (value && typeof value === 'object') {
    const cleanObj: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      cleanObj[key] = sanitizeValue(val, depth + 1);
    }
    return cleanObj;
  }

  return value;
}

/**
 * Middleware to sanitize request body and query parameters against control
 * characters and NoSQL operator injection.
 */
export function sanitizeInput(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query) as Request['query'];
  }
  next();
}
