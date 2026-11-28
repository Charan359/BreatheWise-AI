import React, { useState } from 'react';
import { ArrowUpRight, ChevronRight, Loader2, Sparkles } from 'lucide-react';
import { AI_QUICK_PROMPTS } from '../../constants';
import { AirQualityData, StructuredAiResponse } from '../../types';
import { useAppContext } from '../../contexts/AppContext';
import { sendAiChat } from '../../services/aiApiService';

interface AiAssistantCardProps {
  airQuality: AirQualityData;
}

export const AiAssistantCard: React.FC<AiAssistantCardProps> = ({ airQuality }) => {
  const { selectedLocation, householdAiProfile, schedulePreferences, setActivePage } = useAppContext();
  const [question, setQuestion] = useState('');
  const [aiResponse, setAiResponse] = useState<StructuredAiResponse | null>(null);
  const [lastAsked, setLastAsked] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;
    setLastAsked(trimmed);
    setQuestion('');
    setIsLoading(true);
    setError(null);

    try {
      const res = await sendAiChat({
        message: trimmed,
        location: selectedLocation,
        householdMembers: householdAiProfile,
        preferences: schedulePreferences,
      });
      setAiResponse(res.response);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to fetch AI answer.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(question);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F6970] via-[#0A4E57] to-[#07343D] p-5 text-white shadow-card flex flex-col justify-between h-full">
      {/* Subtle decorative glow */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal-400/20 blur-2xl" />

      <div className="relative z-10 pr-0 sm:pr-24">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-400/25 border border-teal-300/30">
            <Sparkles className="h-4 w-4 text-teal-200" />
          </div>
          <h2 className="text-[15px] font-semibold tracking-tight text-white">
            BreatheWise AI Assistant
          </h2>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-teal-100">
            {aiResponse ? (aiResponse.isGeminiLive ? 'Gemini Live' : 'Context Demo') : 'Phase 3 AI'}
          </span>
          <button
            type="button"
            onClick={() => setActivePage('ai-assistant')}
            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors"
          >
            Full Chat
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>

        <p className="mt-1.5 text-xs text-teal-100/90">
          Grounded in {airQuality.city} ({airQuality.aqi} AQI) &amp; your household profile.
        </p>

        {/* Quick Prompts */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {AI_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleAsk(prompt)}
              disabled={isLoading}
              className="rounded-full bg-white/15 hover:bg-white/25 border border-white/15 px-2.5 py-1 text-[11px] font-medium text-white transition-colors disabled:opacity-60"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-950/35 border border-white/15 p-2.5 text-xs text-teal-100">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-300" />
            <span>Thinking with {airQuality.city} air-quality context...</span>
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className="mt-3 rounded-xl bg-rose-950/50 border border-rose-400/30 p-2.5 text-xs text-rose-100">
            {error}
          </div>
        )}

        {/* Interactive Structured Answer Preview */}
        {aiResponse && !isLoading && (
          <div className="mt-3 rounded-xl bg-slate-950/35 border border-white/15 p-2.5 text-xs leading-relaxed text-teal-50 space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">
              Q: {lastAsked}
            </div>
            <p className="font-medium">{aiResponse.shortAnswer}</p>
            {aiResponse.recommendedActions[0] && (
              <p className="text-[11px] text-teal-200/90">• {aiResponse.recommendedActions[0]}</p>
            )}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="relative z-10 mt-4 flex items-center gap-2 sm:pr-20">
        <div className="relative flex-1">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about walk timing, PM2.5, indoor air..."
            className="w-full rounded-xl bg-white py-2.5 pl-3.5 pr-11 text-xs font-medium text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-300"
          />
          <button
            type="submit"
            disabled={isLoading}
            aria-label="Send question"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors disabled:opacity-60"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </form>

      {/* Friendly AI Robot Mascot SVG */}
      <div className="pointer-events-none hidden sm:block absolute bottom-2 right-2 w-24 h-28 z-10" aria-hidden="true">
        <svg viewBox="0 0 110 130" className="w-full h-full drop-shadow-lg">
          <line x1="55" y1="10" x2="55" y2="24" stroke="#5EEAD4" strokeWidth="3" strokeLinecap="round" />
          <circle cx="55" cy="8" r="5" fill="#2DD4BF" />
          <rect x="23" y="22" width="64" height="46" rx="18" fill="#F8FAFC" />
          <rect x="31" y="32" width="48" height="26" rx="10" fill="#0F172A" />
          <circle cx="44" cy="44" r="4.5" fill="#2DD4BF" />
          <circle cx="66" cy="44" r="4.5" fill="#2DD4BF" />
          <path d="M48 51 Q55 56 62 51" fill="none" stroke="#2DD4BF" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="17" y="37" width="7" height="16" rx="3.5" fill="#2DD4BF" />
          <rect x="86" y="37" width="7" height="16" rx="3.5" fill="#2DD4BF" />
          <rect x="30" y="72" width="50" height="42" rx="16" fill="#E2E8F0" />
          <circle cx="55" cy="91" r="9" fill="#0D9488" />
          <path d="M55 86 C59 86, 61 91, 55 96 C49 91, 51 86, 55 86 Z" fill="#5EEAD4" />
          <path d="M29 82 Q14 74 16 60" fill="none" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <path d="M16 58 C10 46, 24 44, 24 55 C24 60, 18 61, 16 58 Z" fill="#10B981" />
        </svg>
      </div>
    </div>
  );
};
