import test from 'node:test';
import assert from 'node:assert/strict';
import { API_BASE, getErrorMessage, requestJson } from '../services/apiClient.ts';

test('API_BASE defaults to local backend when VITE_API_BASE_URL is unset', () => {
  assert.equal(typeof API_BASE, 'string');
  assert.ok(API_BASE.endsWith('/api'));
});

test('getErrorMessage extracts messages from Error, string, and unknown values', () => {
  assert.equal(getErrorMessage(new Error('Network down')), 'Network down');
  assert.equal(getErrorMessage('Custom failure'), 'Custom failure');
  assert.equal(getErrorMessage({ code: 500 }, 'Fallback error'), 'Fallback error');
  assert.equal(getErrorMessage(null, 'Fallback error'), 'Fallback error');
});

test('requestJson returns parsed JSON on 2xx responses and throws on HTTP error', async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ ok: true, status: 'healthy' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  try {
    const data = await requestJson<{ ok: boolean; status: string }>('https://example.test/health');
    assert.deepEqual(data, { ok: true, status: 'healthy' });

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Invalid location' } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => requestJson('https://example.test/fail'),
      (err: unknown) => err instanceof Error && err.message === 'Invalid location'
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
