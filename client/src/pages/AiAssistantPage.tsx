import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  History,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User,
  Users,
  Wind,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import {
  deleteAiConversation,
  fetchAiConversations,
  fetchAiHealth,
  fetchConversationMessages,
  sendAiChat,
} from '../services/aiApiService';
import {
  AIConversationSummary,
  AIMessageRecord,
  StructuredAiResponse,
} from '../types';
import { cn } from '../utils/cn';

const STARTER_PROMPTS = [
  'Is it a good time to go for a walk?',
  "Explain today's PM2.5 level in simple language.",
  'How can I improve indoor air quality?',
  'What precautions should my family consider today?',
  'Suggest a low-emission daily routine.',
  'What does AQI 180 mean?',
];

export const AiAssistantPage: React.FC = () => {
  const { selectedLocation, householdAiProfile, schedulePreferences } = useAppContext();
  const { current } = useAirQuality();

  const [conversations, setConversations] = useState<AIConversationSummary[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AIMessageRecord[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showMobileHistory, setShowMobileHistory] = useState(false);
  const [aiStatus, setAiStatus] = useState<{
    geminiConfigured: boolean;
    model: string;
    mode: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const list = await fetchAiConversations();
      setConversations(list);
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchAiHealth()
      .then((h) => setAiStatus({ geminiConfigured: h.geminiConfigured, model: h.model, mode: h.mode }))
      .catch(() => {});
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSelectConversation = async (convId: string) => {
    setActiveConvId(convId);
    setShowMobileHistory(false);
    setError(null);
    try {
      const msgs = await fetchConversationMessages(convId);
      setMessages(msgs);
    } catch {
      setError('Could not load conversation messages.');
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(undefined);
    setMessages([]);
    setError(null);
    setShowMobileHistory(false);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteAiConversation(convId);
    if (activeConvId === convId) {
      handleNewConversation();
    }
    await loadConversations();
  };

  const handleCopy = (id: string, resp: StructuredAiResponse) => {
    const text = [
      resp.shortAnswer,
      '',
      `Context: ${resp.currentContextSummary}`,
      '',
      'Recommended Actions:',
      ...resp.recommendedActions.map((a) => `- ${a}`),
      '',
      resp.explanation,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || isSending) return;

    setError(null);
    setLastFailedPrompt(null);
    if (!promptText) setInput('');

    const tempUserMsg: AIMessageRecord = {
      messageId: `temp_u_${Date.now()}`,
      conversationId: activeConvId || 'pending',
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setIsSending(true);

    try {
      const res = await sendAiChat({
        message: text,
        conversationId: activeConvId,
        location: selectedLocation,
        householdMembers: householdAiProfile,
        preferences: schedulePreferences,
      });

      setActiveConvId(res.conversationId);
      const aiMsg: AIMessageRecord = {
        messageId: `temp_a_${Date.now()}`,
        conversationId: res.conversationId,
        role: 'assistant',
        content: res.response.shortAnswer,
        structuredResponse: res.response,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      await loadConversations();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach BreatheWise AI service.');
      setLastFailedPrompt(text);
    } finally {
      setIsSending(false);
    }
  };

  const currentAqi = current?.primaryIndex.aqi ?? null;
  const currentCat = current?.primaryIndex.category ?? 'Loading';

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              BreatheWise AI Workspace
            </h1>
            {aiStatus && (
              <Badge variant={aiStatus.geminiConfigured ? 'success' : 'info'}>
                <Sparkles className="h-3 w-3" />
                {aiStatus.geminiConfigured ? `Gemini (${aiStatus.model})` : 'Contextual Demo Mode'}
              </Badge>
            )}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Context-aware guidance grounded in {selectedLocation.city} air quality, hourly forecasts, and your household profile.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowMobileHistory((v) => !v)}
            className="lg:hidden"
          >
            <History className="h-4 w-4" />
            History ({conversations.length})
          </Button>
          <Button variant="primary" size="sm" onClick={handleNewConversation}>
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </Button>
        </div>
      </div>

      {/* Grounded Context Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="inline-flex items-center gap-1.5 font-semibold text-teal-700 dark:text-teal-300">
          <Wind className="h-3.5 w-3.5" />
          {selectedLocation.city}: {currentAqi !== null ? `${currentAqi} AQI (${currentCat})` : 'Fetching AQI...'}
        </span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
          <Users className="h-3.5 w-3.5 text-sky-600" />
          Household: {householdAiProfile.length} profiles active
        </span>
        {current?.isDemo && (
          <>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <Badge variant="warning">Demo AQ Context</Badge>
          </>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversation History Sidebar */}
        <Card
          className={cn(
            'lg:col-span-3 p-3 flex flex-col max-h-[640px]',
            showMobileHistory ? 'block' : 'hidden lg:flex'
          )}
        >
          <div className="flex items-center justify-between px-1 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Conversations
            </span>
            <span className="text-[11px] text-slate-400">{conversations.length}</span>
          </div>

          <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {conversations.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs text-slate-400">
                No saved conversations yet. Ask a question to begin.
              </p>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.conversationId === activeConvId;
                return (
                  <div
                    key={conv.conversationId}
                    onClick={() => handleSelectConversation(conv.conversationId)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSelectConversation(conv.conversationId);
                    }}
                    className={cn(
                      'group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                      isActive
                        ? 'bg-teal-50 text-teal-900 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800'
                        : 'hover:bg-slate-50 text-slate-700 dark:hover:bg-slate-800/60 dark:text-slate-300'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{conv.title}</div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {conv.city} • {conv.messageCount} msgs
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv.conversationId, e)}
                      className="opacity-0 group-hover:opacity-100 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-opacity"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Chat Canvas */}
        <Card className="lg:col-span-9 flex flex-col h-[640px] overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center max-w-xl mx-auto">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-[#0B4F58] text-white shadow-md">
                  <Bot className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
                  Ask BreatheWise AI Anything About Your Air
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Every answer uses {selectedLocation.city}&apos;s current AQI, pollutant levels, 24h forecast, and your household sensitivities.
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50/60 transition-colors dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-teal-700"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.messageId} className="flex justify-end">
                      <div className="flex max-w-[85%] items-start gap-2.5">
                        <div className="rounded-2xl rounded-tr-sm bg-[#0B1A2E] px-4 py-2.5 text-xs sm:text-sm text-white shadow-sm">
                          {msg.content}
                        </div>
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                          <User className="h-4 w-4" />
                        </div>
                      </div>
                    </div>
                  );
                }

                const resp = msg.structuredResponse;
                if (!resp) {
                  return (
                    <div key={msg.messageId} className="flex items-start gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.messageId} className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-[#0B4F58] text-white shadow-sm">
                      <Sparkles className="h-4 w-4" />
                    </div>

                    <div className="flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                      {/* Short Answer + Copy */}
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                          {resp.shortAnswer}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.messageId, resp)}
                          className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-teal-600 dark:border-slate-700 dark:bg-slate-900"
                          title="Copy response"
                          aria-label="Copy AI response"
                        >
                          {copiedId === msg.messageId ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>

                      {/* Grounded AQI Context Chip */}
                      <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-1.5 text-[11px] font-medium text-teal-800 border border-teal-100 dark:bg-slate-900 dark:border-teal-900/50 dark:text-teal-300">
                        <Wind className="h-3.5 w-3.5 text-teal-600" />
                        <span>{resp.currentContextSummary}</span>
                      </div>

                      {/* Warnings */}
                      {resp.warnings.length > 0 && (
                        <div className="space-y-1.5">
                          {resp.warnings.map((w, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:border-amber-900/50 dark:text-amber-200"
                            >
                              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Recommended Actions */}
                      {resp.recommendedActions.length > 0 && (
                        <div className="rounded-xl bg-white p-3 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Recommended Actions
                          </div>
                          <ul className="space-y-1.5">
                            {resp.recommendedActions.map((act, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                                <span>{act}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Explanation */}
                      {resp.explanation && (
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {resp.explanation}
                        </p>
                      )}

                      {/* Follow-up Chips */}
                      {resp.followUpQuestions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {resp.followUpQuestions.map((fq) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => handleSend(fq)}
                              className="rounded-full border border-teal-200 bg-white px-2.5 py-1 text-[11px] font-medium text-teal-700 hover:bg-teal-50 transition-colors dark:border-teal-800 dark:bg-slate-900 dark:text-teal-300"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Metadata Footer */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-[10px] text-slate-400">
                        <span>
                          Source: {resp.dataSource} • {resp.isGeminiLive ? 'Gemini Live' : 'Contextual Demo'}
                        </span>
                        <span>{new Date(resp.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-center gap-2.5 text-xs text-slate-500">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <span>Analyzing {selectedLocation.city} air quality &amp; household context...</span>
              </div>
            )}

            {error && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                <span>{error}</span>
                {lastFailedPrompt && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleSend(lastFailedPrompt)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask about ${selectedLocation.city} AQI, indoor air, family safety, or daily plans...`}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <Button type="submit" disabled={isSending || !input.trim()} size="md">
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span className="hidden sm:inline">Send</span>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
};
