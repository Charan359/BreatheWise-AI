import test from 'node:test';
import assert from 'node:assert/strict';
import { Request, Response } from 'express';
import { securityHeaders } from '../middleware/securityHeaders';
import { sanitizeInput } from '../middleware/inputSanitizer';
import { rateLimit } from '../middleware/rateLimit';
import { errorHandler, notFoundHandler } from '../middleware/errorHandler';
import { validateEnv } from '../config/envValidation';

function createMockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 200;
  let body: unknown = null;
  const res = {
    setHeader(k: string, v: string) {
      headers[k] = v;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
      return res;
    },
  } as unknown as Response;

  return {
    res,
    getHeaders: () => headers,
    getStatus: () => statusCode,
    getBody: () => body as Record<string, unknown>,
  };
}

test('securityHeaders middleware sets defensive HTTP headers', () => {
  const { res, getHeaders } = createMockRes();
  const req = { secure: false } as Request;
  let nextCalled = false;

  securityHeaders(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  const h = getHeaders();
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.equal(h['X-Frame-Options'], 'DENY');
  assert.equal(h['X-XSS-Protection'], '1; mode=block');
  assert.ok(h['Content-Security-Policy'].includes("frame-ancestors 'none'"));
});

test('sanitizeInput strips control characters and NoSQL operator keys', () => {
  const req = {
    body: {
      city: '  Bengaluru\u0000  ',
      $where: 'malicious()',
      'nested.dot': 'blocked',
      nested: { $gt: '', validKey: 'ok\u0007' },
    },
    query: {
      q: 'delhi\u0000',
      $ne: '1',
    },
  } as unknown as Request;

  const { res } = createMockRes();
  let nextCalled = false;

  sanitizeInput(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(req.body.city, 'Bengaluru');
  assert.equal(req.body.$where, undefined);
  assert.equal(req.body['nested.dot'], undefined);
  assert.equal(req.body.nested.$gt, undefined);
  assert.equal(req.body.nested.validKey, 'ok');
  assert.equal(req.query.q, 'delhi');
  assert.equal((req.query as Record<string, unknown>).$ne, undefined);
});

test('rateLimit blocks requests exceeding threshold with 429', () => {
  const limiter = rateLimit(2, 60_000);
  const req = { ip: '192.0.2.99', socket: { remoteAddress: '192.0.2.99' } } as unknown as Request;

  let passed = 0;
  for (let i = 0; i < 2; i++) {
    const { res } = createMockRes();
    limiter(req, res, () => {
      passed += 1;
    });
  }
  assert.equal(passed, 2);

  const third = createMockRes();
  limiter(req, third.res, () => {
    passed += 1;
  });
  assert.equal(passed, 2);
  assert.equal(third.getStatus(), 429);
  assert.equal(third.getBody().code, 'RATE_LIMITED');
});

test('errorHandler returns uniform error JSON and hides internal messages in production', () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';

  try {
    const { res, getStatus, getBody } = createMockRes();
    errorHandler(new Error('Database connection string leaked'), {} as Request, res, () => {});
    assert.equal(getStatus(), 500);
    const errObj = getBody().error as Record<string, unknown>;
    assert.equal(errObj.code, 'INTERNAL_ERROR');
    assert.equal(errObj.retryable, true);
    assert.ok(!String(errObj.message).includes('Database connection string'));

    const nf = createMockRes();
    notFoundHandler({ method: 'GET', originalUrl: '/api/unknown' } as Request, nf.res);
    assert.equal(nf.getStatus(), 404);
    assert.equal((nf.getBody().error as Record<string, unknown>).code, 'NOT_FOUND');
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test('validateEnv returns readiness summary without exposing secret values', () => {
  const summary = validateEnv();
  assert.equal(typeof summary.port, 'number');
  assert.equal(typeof summary.mongoConfigured, 'boolean');
  assert.equal(typeof summary.googleAirQualityConfigured, 'boolean');
  assert.equal(typeof summary.geminiConfigured, 'boolean');
  assert.ok(summary.geminiModel.length > 0);
});
