import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFamilyMember,
  deleteFamilyMember,
  listFamilyMembers,
  updateFamilyMember,
  validateCreateInput,
} from '../services/familyService';
import { gatherGroundedContext } from '../services/contextService';
import { generateRoomGuidance, isValidRoomType } from '../services/roomGuidanceService';
import { generateVentilationGuidance } from '../services/ventilationService';
import { generateFamilyDailyPlan } from '../services/familyPlanService';

test('familyService validates input and performs full CRUD', async () => {
  const sessionId = `test-family-${Date.now()}`;

  const invalid = validateCreateInput({ name: '', relation: 'Child', ageGroup: 'Invalid' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 2);

  const initial = await listFamilyMembers(sessionId);
  assert.ok(initial.length >= 1);

  const valid = validateCreateInput({
    name: 'Kabir',
    relation: 'Son',
    ageGroup: 'Child',
    activityPreferences: ['School Commute', 'Sports'],
    sensitivityLevel: 'High',
    hasRespiratorySensitivity: true,
    notes: 'Prefers indoor sports on smoggy days',
  });
  assert.equal(valid.valid, true);
  assert.ok(valid.sanitized);

  const created = await addFamilyMember(sessionId, valid.sanitized!);
  assert.equal(created.name, 'Kabir');
  assert.equal(created.ageGroup, 'Child');
  assert.deepEqual(created.activityPreferences, ['School Commute', 'Sports']);

  const updated = await updateFamilyMember(sessionId, created.id, {
    sensitivityLevel: 'Moderate',
    activityPreferences: ['Indoor Activities'],
  });
  assert.ok(updated);
  assert.equal(updated!.sensitivityLevel, 'Moderate');
  assert.deepEqual(updated!.activityPreferences, ['Indoor Activities']);

  const deleted = await deleteFamilyMember(sessionId, created.id);
  assert.equal(deleted, true);

  const afterDelete = await listFamilyMembers(sessionId);
  assert.equal(afterDelete.some((m) => m.id === created.id), false);
});

test('roomGuidanceService validates room types and returns grounded room analysis', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  assert.equal(isValidRoomType('kitchen'), true);
  assert.equal(isValidRoomType('bedroom'), true);
  assert.equal(isValidRoomType('garage'), false);

  const ctx = await gatherGroundedContext({
    location: { city: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  });

  const result = await generateRoomGuidance('kitchen', ctx);
  assert.equal(result.roomType, 'kitchen');
  assert.equal(result.roomLabel, 'Kitchen');
  assert.ok(result.commonPollutionSources.length >= 2);
  assert.ok(result.immediateActions.length >= 2);
  assert.ok(result.filtrationAndCleaningTips.length >= 2);
  assert.match(result.outdoorVsIndoorNote, /no physical indoor air sensor/i);

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('ventilationService evaluates outdoor AQI and 24h forecast window', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const ctx = await gatherGroundedContext({
    location: { city: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  });

  const result = await generateVentilationGuidance(ctx, 'living-room');
  assert.ok(['Recommended', 'Brief Window Only', 'Keep Closed'].includes(result.verdict));
  assert.ok(result.bestTimeWindow.length > 0);
  assert.ok(result.roomSpecificNotes.length >= 2);
  assert.match(result.outdoorVsIndoorNote, /no physical indoor air sensor/i);

  if (prev) process.env.GEMINI_API_KEY = prev;
});

test('familyPlanService generates per-member safety guidance grounded in AQ context', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const sessionId = `test-plan-${Date.now()}`;
  const members = await listFamilyMembers(sessionId);
  const ctx = await gatherGroundedContext({
    sessionId,
    location: { city: 'Bengaluru', latitude: 12.9716, longitude: 77.5946 },
  });

  const plan = await generateFamilyDailyPlan(members, ctx);
  assert.equal(plan.city, 'Bengaluru');
  assert.equal(plan.memberGuidance.length, members.length);
  assert.ok(plan.sharedHouseholdActions.length >= 2);
  assert.match(plan.medicalDisclaimer, /does not diagnose/i);

  if (prev) process.env.GEMINI_API_KEY = prev;
});
