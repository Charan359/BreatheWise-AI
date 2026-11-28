import React, { useCallback, useEffect, useState } from 'react';
import {
  BedDouble,
  BookOpen,
  CheckCircle2,
  Droplets,
  Fan,
  Home,
  Info,
  Loader2,
  Power,
  RefreshCw,
  Send,
  ShieldAlert,
  Sofa,
  Sparkles,
  UtensilsCrossed,
  Wind,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import { fetchAiIndoorGuidance } from '../services/aiApiService';
import {
  fetchRoomAnalysis,
  fetchVentilationGuidance,
} from '../services/familyApiService';
import { mockIndoorRooms } from '../services/mockDataService';
import {
  IndoorGuidanceResponse,
  IndoorRoom,
  RoomGuidanceResponse,
  RoomType,
  VentilationGuidanceResponse,
} from '../types';
import { cn } from '../utils/cn';

const INDOOR_QUICK_QUESTIONS = [
  'When should I ventilate my room today?',
  'How can I reduce indoor dust and cooking PM2.5?',
  'What should I consider during severe outdoor smog?',
  'How can I improve indoor air quality without an air purifier?',
];

const ROOM_TABS: Array<{
  id: RoomType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'living-room', label: 'Living Room', icon: Sofa },
  { id: 'bedroom', label: 'Bedroom', icon: BedDouble },
  { id: 'kitchen', label: 'Kitchen', icon: UtensilsCrossed },
  { id: 'study-room', label: 'Study Room', icon: BookOpen },
];

const ROOM_NAME_TO_TYPE: Record<string, RoomType> = {
  'Living Room': 'living-room',
  'Master Bedroom': 'bedroom',
  Bedroom: 'bedroom',
  Kitchen: 'kitchen',
  'Kids Room': 'study-room',
  'Study Room': 'study-room',
};

export const IndoorAirCoachPage: React.FC = () => {
  const { selectedLocation, householdAiProfile, schedulePreferences } = useAppContext();
  const { current } = useAirQuality();

  const [rooms, setRooms] = useState<IndoorRoom[]>(mockIndoorRooms);
  const [question, setQuestion] = useState('');
  const [guidance, setGuidance] = useState<IndoorGuidanceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Phase 4: Ventilation Intelligence & Room-Wise AI Analysis
  const [ventilation, setVentilation] = useState<VentilationGuidanceResponse | null>(null);
  const [loadingVent, setLoadingVent] = useState(false);

  const [activeRoomType, setActiveRoomType] = useState<RoomType>('living-room');
  const [roomAnalysis, setRoomAnalysis] = useState<RoomGuidanceResponse | null>(null);
  const [loadingRoom, setLoadingRoom] = useState(false);

  const loadVentilation = useCallback(async () => {
    setLoadingVent(true);
    try {
      const res = await fetchVentilationGuidance({
        roomType: activeRoomType,
        location: selectedLocation,
        householdMembers: householdAiProfile,
        preferences: schedulePreferences,
      });
      setVentilation(res);
    } catch {
      // handled gracefully
    } finally {
      setLoadingVent(false);
    }
  }, [activeRoomType, selectedLocation, householdAiProfile, schedulePreferences]);

  const loadRoomGuidance = useCallback(
    async (roomType: RoomType) => {
      setActiveRoomType(roomType);
      setLoadingRoom(true);
      try {
        const res = await fetchRoomAnalysis({
          roomType,
          location: selectedLocation,
          householdMembers: householdAiProfile,
          preferences: schedulePreferences,
        });
        setRoomAnalysis(res);
      } catch {
        // handled gracefully
      } finally {
        setLoadingRoom(false);
      }
    },
    [selectedLocation, householdAiProfile, schedulePreferences]
  );

  useEffect(() => {
    loadVentilation();
    loadRoomGuidance(activeRoomType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation.city]);

  const togglePurifier = (roomId: string) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId
          ? {
              ...r,
              purifierActive: !r.purifierActive,
              purifierMode: !r.purifierActive ? 'Auto' : 'Off',
              aqi: !r.purifierActive ? Math.max(20, r.aqi - 12) : r.aqi + 12,
            }
          : r
      )
    );
  };

  const setPurifierMode = (roomId: string, mode: IndoorRoom['purifierMode']) => {
    setRooms((prev) =>
      prev.map((r) =>
        r.id === roomId ? { ...r, purifierMode: mode, purifierActive: mode !== 'Off' } : r
      )
    );
  };

  const askIndoorCoach = async (promptText?: string) => {
    const q = (promptText ?? question).trim() || 'How can I improve indoor air quality today?';
    setLoading(true);
    setError(null);
    if (!promptText) setQuestion('');
    try {
      const res = await fetchAiIndoorGuidance({
        question: q,
        location: selectedLocation,
        householdMembers: householdAiProfile,
        preferences: schedulePreferences,
      });
      setGuidance(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to retrieve indoor guidance.');
    } finally {
      setLoading(false);
    }
  };

  const avgIndoorAqi = Math.round(rooms.reduce((acc, r) => acc + r.aqi, 0) / rooms.length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Indoor Air Coach
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Room-wise AI guidance &amp; ventilation intelligence grounded in {selectedLocation.city} outdoor AQI.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info">
            Outdoor: {current ? `${current.primaryIndex.aqi} AQI` : 'Loading'}
          </Badge>
          <Badge variant="success">
            <Home className="h-3.5 w-3.5" />
            Demo Room Avg: {avgIndoorAqi} AQI
          </Badge>
        </div>
      </div>

      {/* Explicit Sensor Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
        <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          <strong>Sensor Note:</strong> No physical indoor air sensor is connected. Room purifier cards are interactive demonstration controls, while AI Ventilation &amp; Room Guidance use {selectedLocation.city}&apos;s outdoor air-quality context.
        </span>
      </div>

      {/* Phase 4: Intelligent Ventilation Guidance */}
      <Card className="p-5 border-teal-200/70 dark:border-teal-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Smart Ventilation Intelligence
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Evaluates current outdoor AQI &amp; 24-hour forecast to recommend when to open windows
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {ventilation && (
              <Badge
                variant={
                  ventilation.verdict === 'Recommended'
                    ? 'success'
                    : ventilation.verdict === 'Brief Window Only'
                    ? 'warning'
                    : 'danger'
                }
              >
                {ventilation.verdict}
              </Badge>
            )}
            <Button variant="secondary" size="sm" onClick={loadVentilation} disabled={loadingVent}>
              {loadingVent ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Recheck
            </Button>
          </div>
        </div>

        {loadingVent && !ventilation ? (
          <div className="py-5 text-center text-xs text-slate-500">
            Analyzing outdoor AQI &amp; forecast for ventilation timing...
          </div>
        ) : ventilation ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3.5">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {ventilation.headline}
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {ventilation.reasoning}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs">
                <span className="rounded-lg bg-teal-50 border border-teal-200/70 px-2.5 py-1 font-medium text-teal-900 dark:bg-teal-950/40 dark:border-teal-900/50 dark:text-teal-200">
                  Best Window: {ventilation.bestTimeWindow}
                </span>
                <span className="rounded-lg bg-sky-50 border border-sky-200/70 px-2.5 py-1 text-sky-900 dark:bg-sky-950/40 dark:border-sky-900/50 dark:text-sky-200">
                  {ventilation.forecastOutlook}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {ventilation.roomSpecificNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-white p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      {/* Phase 4: Room-Wise AI Guidance */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Home className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Room-Wise Indoor Air Guidance
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Select a room to inspect common pollution sources &amp; tailored AI steps
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {ROOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeRoomType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => loadRoomGuidance(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loadingRoom ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Loading AI room guidance for {ROOM_TABS.find((t) => t.id === activeRoomType)?.label}...
          </div>
        ) : roomAnalysis ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-teal-50/70 border border-teal-200/70 p-3.5 text-xs text-teal-950 dark:bg-teal-950/30 dark:border-teal-900/50 dark:text-teal-100">
              <p className="font-semibold text-sm mb-1">{roomAnalysis.roomLabel} Summary</p>
              <p>{roomAnalysis.summary}</p>
              <p className="mt-1.5 text-teal-800 dark:text-teal-300">
                <strong>Ventilation:</strong> {roomAnalysis.ventilationAdvice}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Common Pollution Sources
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {roomAnalysis.commonPollutionSources.map((src, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{src}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Immediate Actions
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {roomAnalysis.immediateActions.map((act, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Filtration &amp; Cleaning
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {roomAnalysis.filtrationAndCleaningTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Wind className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      {/* AI Indoor Air Coach Interactive Panel */}
      <Card className="p-5 border-teal-200/70 dark:border-teal-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                AI Indoor Ventilation &amp; Smog Coach
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ask custom questions about ventilation, cooking PM2.5, or protecting rooms during smog.
              </p>
            </div>
          </div>
          {guidance && (
            <Badge variant={guidance.isGeminiLive ? 'success' : 'info'}>
              {guidance.isGeminiLive ? 'Gemini Live' : 'Contextual Demo'}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {INDOOR_QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askIndoorCoach(q)}
              disabled={loading}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-teal-400 hover:bg-teal-50 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askIndoorCoach();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about room ventilation, dust, kitchen exhaust, or smog sealing..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <Button type="submit" size="sm" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Ask Coach
          </Button>
        </form>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        {guidance && !loading && (
          <div className="mt-4 space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {guidance.shortAnswer}
            </p>
            <div className="rounded-xl bg-teal-50 border border-teal-200/70 px-3 py-2 text-xs text-teal-900 dark:bg-teal-950/40 dark:border-teal-900/50 dark:text-teal-200">
              <strong>Ventilation Window:</strong> {guidance.ventilationWindow}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-white p-3 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Room Actions
                </div>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {guidance.roomActions.map((a, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white p-3 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Household Tips
                </div>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {guidance.householdTips.map((t, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <Wind className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-white p-3 border border-slate-200/70 dark:bg-slate-900 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Smog Precautions
                </div>
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {guidance.smogPrecautions.map((s, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              {guidance.outdoorVsIndoorNote} • {guidance.statusExplanation}
            </p>
          </div>
        )}
      </Card>

      {/* Room Cards (Demo Smart Controls) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rooms.map((room) => (
          <Card key={room.id} className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400">
                    <Home className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">{room.name}</h2>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Purifier (Demo): {room.purifierActive ? `${room.purifierMode} Mode` : 'Off'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Badge variant={room.aqi <= 50 ? 'success' : 'warning'}>
                    {room.aqi} AQI (Demo)
                  </Badge>
                  <button
                    onClick={() => togglePurifier(room.id)}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-xl border transition-colors',
                      room.purifierActive
                        ? 'bg-teal-600 border-teal-600 text-white'
                        : 'bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700'
                    )}
                    title={room.purifierActive ? 'Turn Off Purifier' : 'Turn On Purifier'}
                    aria-label={`Toggle purifier in ${room.name}`}
                  >
                    <Power className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500">PM2.5 (Demo)</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{room.pm25} µg/m³</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500">CO₂ (Demo)</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{room.co2Ppm} ppm</div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
                  <div className="text-[11px] text-slate-500 flex items-center justify-center gap-1">
                    <Droplets className="h-3 w-3 text-sky-500" />
                    Humidity
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{room.humidity}%</div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Fan className="h-3.5 w-3.5 text-slate-400 mr-1" />
                  {(['Auto', 'Sleep', 'Turbo', 'Off'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setPurifierMode(room.id, mode)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors',
                        room.purifierMode === mode
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      )}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => loadRoomGuidance(ROOM_NAME_TO_TYPE[room.name] || 'living-room')}
                  className="text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-300"
                >
                  AI Room Tips →
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50 px-3 py-2 text-xs text-teal-900 dark:text-teal-200 flex items-start gap-2">
              <Wind className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
              <span>{room.recommendation}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
