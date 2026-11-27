import test from 'node:test';
import assert from 'node:assert/strict';
import { getGeminiConfig, isGeminiConfigured } from '../config/geminiConfig';
import { gatherGroundedContext } from '../services/contextService';
import {
  buildChatPrompts,
  buildDailyPlanPrompts,
  buildIndoorGuidancePrompts,
  buildRecommendationsPrompts,
} from '../services/promptService';
import { generatePersonalizedRecommendations } from '../services/recommendationService';
import { generatePersonalizedDailyPlan } from '../services/routineService';
import {
  appendMessage,
  deleteConversationById,
  ensureConversation,
  getConversationMessages,
  listConversations,
} from '../services/aiStore';
import { GeminiServiceError, generateGeminiJson } from '../services/geminiService';

test('getGeminiConfig returns centralized defaults and detects missing key', () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const cfg = getGeminiConfig();
  assert.equal(cfg.model, process.env.GEMINI_MODEL || 'gemini-2.5-flash');
  assert.equal(isGeminiConfigured(), false);

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('generateGeminiJson throws GEMINI_NOT_CONFIGURED when API key is missing', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  await assert.rejects(
    () => generateGeminiJson('sys', 'user'),
    (err: unknown) => err instanceof GeminiServiceError && err.code === 'GEMINI_NOT_CONFIGURED'
  );

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('gatherGroundedContext retrieves AQ context, forecast, history, and household profile', async () => {
  const ctx = await gatherGroundedContext({
    location: { city: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  });

  assert.equal(ctx.airQualityAvailable, true);
  assert.ok(ctx.current);
  assert.equal(ctx.location.city, 'Bengaluru');
  assert.ok(ctx.forecast24h.length > 0);
  assert.ok(ctx.history24h.length > 0);
  assert.ok(ctx.householdMembers.length >= 1);
});

test('prompt builders inject exact AQI, units, and strict safety rules', async () => {
  const ctx = await gatherGroundedContext({
    location: { city: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  });

  const chat = buildChatPrompts('Is it safe to walk?', ctx, []);
  assert.match(chat.systemInstruction, /NEVER invent/i);
  assert.match(chat.userPrompt, /Delhi/);
  assert.match(chat.userPrompt, /µg\/m³/);

  const plan = buildDailyPlanPrompts(ctx);
  assert.match(plan.systemInstruction, /bestWindowSummary/);

  const indoor = buildIndoorGuidancePrompts('When to ventilate?', ctx);
  assert.match(indoor.systemInstruction, /no indoor sensor is connected/i);

  const recs = buildRecommendationsPrompts(ctx);
  assert.match(recs.systemInstruction, /"outdoor", "indoor", "routine", "travel", "lifestyle"/);
});

test('recommendationService and routineService produce grounded outputs without API key', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const ctx = await gatherGroundedContext({
    location: { city: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  });

  const recs = await generatePersonalizedRecommendations(ctx);
  assert.equal(recs.isGeminiLive, false);
  assert.equal(recs.items.length, 5);
  assert.ok(recs.items.every((r) => typeof r.supportingAqi === 'number'));

  const plan = await generatePersonalizedDailyPlan(ctx, 'test-session');
  assert.equal(plan.isGeminiLive, false);
  assert.ok(plan.items.length >= 4);
  assert.ok(plan.bestWindowSummary.includes('Bengaluru'));

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('conversation store persists, lists, and deletes conversation history', async () => {
  const convId = `conv_test_${Date.now()}`;
  await ensureConversation(convId, 'test-session', 'Test walk question', 'Bengaluru');
  await appendMessage({
    messageId: `m1_${Date.now()}`,
    conversationId: convId,
    role: 'user',
    content: 'Is it safe for a walk?',
    createdAt: new Date().toISOString(),
  });

  const list = await listConversations('test-session');
  assert.ok(list.some((c) => c.conversationId === convId));

  const msgs = await getConversationMessages(convId);
  assert.equal(msgs.length, 1);

  const deleted = await deleteConversationById(convId);
  assert.equal(deleted, true);
});
