import mongoose from 'mongoose';
import { AIConversation } from '../models/AIConversation';
import { AIMessage } from '../models/AIMessage';
import { UserPreferences } from '../models/UserPreferences';
import { DailyRoutine } from '../models/DailyRoutine';
import {
  DailyPlanResponse,
  HouseholdMemberProfile,
  StructuredAiResponse,
  UserSchedulePreferences,
} from '../types/ai';

export interface StoredConversationSummary {
  conversationId: string;
  sessionId: string;
  title: string;
  city: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface StoredMessage {
  messageId: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  structuredResponse?: StructuredAiResponse;
  createdAt: string;
}

export interface StoredPreferences {
  sessionId: string;
  preferredCity: string;
  schedule: UserSchedulePreferences;
  householdMembers: HouseholdMemberProfile[];
  updatedAt: string;
}

const DEFAULT_PREFS: Omit<StoredPreferences, 'sessionId' | 'updatedAt'> = {
  preferredCity: 'Bengaluru',
  schedule: {
    wakeTime: '06:30',
    workSchedule: '09:00 - 18:00',
    outdoorPreference: 'Morning Walk/Run',
    travelPreference: 'Public Transit / Metro',
  },
  householdMembers: [
    { name: 'Aarav', ageGroup: 'Child', sensitivityLevel: 'High', hasRespiratorySensitivity: true },
    { name: 'Rohan', ageGroup: 'Adult', sensitivityLevel: 'Low', hasRespiratorySensitivity: false },
    { name: 'Meera', ageGroup: 'Adult', sensitivityLevel: 'Moderate', hasRespiratorySensitivity: false },
    { name: 'Dadi', ageGroup: 'Senior', sensitivityLevel: 'High', hasRespiratorySensitivity: true },
  ],
};

// In-memory fallback stores when MONGODB_URI is not active
const memConversations = new Map<string, StoredConversationSummary>();
const memMessages = new Map<string, StoredMessage[]>();
const memPreferences = new Map<string, StoredPreferences>();
const memRoutines = new Map<string, DailyPlanResponse>();

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export async function ensureConversation(
  conversationId: string,
  sessionId: string,
  title: string,
  city: string
): Promise<StoredConversationSummary> {
  const now = new Date();
  if (isMongoConnected()) {
    const existing = await AIConversation.findOne({ conversationId }).lean();
    if (!existing) {
      await AIConversation.create({
        conversationId,
        sessionId,
        title: title.slice(0, 80),
        city,
      });
    } else {
      await AIConversation.updateOne({ conversationId }, { $set: { updatedAt: now, city } });
    }
    const count = await AIMessage.countDocuments({ conversationId });
    return {
      conversationId,
      sessionId,
      title: existing?.title || title.slice(0, 80),
      city,
      createdAt: (existing?.createdAt || now).toISOString(),
      updatedAt: now.toISOString(),
      messageCount: count,
    };
  }

  const existing = memConversations.get(conversationId);
  if (!existing) {
    const created: StoredConversationSummary = {
      conversationId,
      sessionId,
      title: title.slice(0, 80),
      city,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      messageCount: 0,
    };
    memConversations.set(conversationId, created);
    return created;
  }
  existing.updatedAt = now.toISOString();
  existing.city = city;
  return existing;
}

export async function appendMessage(msg: StoredMessage): Promise<void> {
  if (isMongoConnected()) {
    await AIMessage.create({
      messageId: msg.messageId,
      conversationId: msg.conversationId,
      role: msg.role,
      content: msg.content,
      structuredResponse: msg.structuredResponse,
    });
    await AIConversation.updateOne(
      { conversationId: msg.conversationId },
      { $set: { updatedAt: new Date() } }
    );
    return;
  }

  const list = memMessages.get(msg.conversationId) || [];
  list.push(msg);
  memMessages.set(msg.conversationId, list);
  const conv = memConversations.get(msg.conversationId);
  if (conv) {
    conv.messageCount = list.length;
    conv.updatedAt = new Date().toISOString();
  }
}

export async function listConversations(sessionId = 'default-session'): Promise<StoredConversationSummary[]> {
  if (isMongoConnected()) {
    const docs = await AIConversation.find({ sessionId }).sort({ updatedAt: -1 }).limit(30).lean();
    const results: StoredConversationSummary[] = [];
    for (const d of docs) {
      const count = await AIMessage.countDocuments({ conversationId: d.conversationId });
      results.push({
        conversationId: d.conversationId,
        sessionId: d.sessionId,
        title: d.title,
        city: d.city,
        createdAt: d.createdAt.toISOString(),
        updatedAt: d.updatedAt.toISOString(),
        messageCount: count,
      });
    }
    return results;
  }

  return Array.from(memConversations.values())
    .filter((c) => c.sessionId === sessionId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getConversationMessages(conversationId: string): Promise<StoredMessage[]> {
  if (isMongoConnected()) {
    const docs = await AIMessage.find({ conversationId }).sort({ createdAt: 1 }).lean();
    return docs.map((d) => ({
      messageId: d.messageId,
      conversationId: d.conversationId,
      role: d.role,
      content: d.content,
      structuredResponse: d.structuredResponse as StructuredAiResponse | undefined,
      createdAt: d.createdAt.toISOString(),
    }));
  }

  return memMessages.get(conversationId) || [];
}

export async function deleteConversationById(conversationId: string): Promise<boolean> {
  if (isMongoConnected()) {
    const res = await AIConversation.deleteOne({ conversationId });
    await AIMessage.deleteMany({ conversationId });
    return (res.deletedCount || 0) > 0;
  }

  const existed = memConversations.delete(conversationId);
  memMessages.delete(conversationId);
  return existed;
}

export async function getUserPreferences(sessionId = 'default-session'): Promise<StoredPreferences> {
  if (isMongoConnected()) {
    const doc = await UserPreferences.findOne({ sessionId }).lean();
    if (doc) {
      return {
        sessionId: doc.sessionId,
        preferredCity: doc.preferredCity,
        schedule: doc.schedule,
        householdMembers: doc.householdMembers,
        updatedAt: doc.updatedAt.toISOString(),
      };
    }
  }

  const existing = memPreferences.get(sessionId);
  if (existing) return existing;

  return {
    sessionId,
    ...DEFAULT_PREFS,
    updatedAt: new Date().toISOString(),
  };
}

export async function saveUserPreferences(
  sessionId: string,
  updates: Partial<Omit<StoredPreferences, 'sessionId' | 'updatedAt'>>
): Promise<StoredPreferences> {
  const current = await getUserPreferences(sessionId);
  const merged: StoredPreferences = {
    sessionId,
    preferredCity: updates.preferredCity ?? current.preferredCity,
    schedule: updates.schedule ? { ...current.schedule, ...updates.schedule } : current.schedule,
    householdMembers: updates.householdMembers ?? current.householdMembers,
    updatedAt: new Date().toISOString(),
  };

  if (isMongoConnected()) {
    await UserPreferences.findOneAndUpdate(
      { sessionId },
      {
        $set: {
          preferredCity: merged.preferredCity,
          schedule: merged.schedule,
          householdMembers: merged.householdMembers,
        },
      },
      { upsert: true, new: true }
    );
  } else {
    memPreferences.set(sessionId, merged);
  }

  return merged;
}

export async function saveDailyRoutine(sessionId: string, plan: DailyPlanResponse): Promise<void> {
  const dateKey = new Date().toISOString().slice(0, 10);
  if (isMongoConnected()) {
    await DailyRoutine.create({
      routineId: `routine_${Date.now()}`,
      sessionId,
      city: plan.city,
      dateKey,
      bestWindowSummary: plan.bestWindowSummary,
      items: plan.items,
      isGeminiLive: plan.isGeminiLive,
      generatedAt: new Date(plan.generatedAt),
    });
    return;
  }
  memRoutines.set(`${sessionId}:${plan.city}:${dateKey}`, plan);
}
