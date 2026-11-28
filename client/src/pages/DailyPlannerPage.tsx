import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import { fetchAiDailyPlan } from '../services/aiApiService';
import { AIDailyPlanItem, AIDailyPlanResponse, UserSchedulePreferences } from '../types';
import { cn } from '../utils/cn';

export const DailyPlannerPage: React.FC = () => {
  const {
    selectedLocation,
    householdAiProfile,
    schedulePreferences,
    updateSchedulePreferences,
  } = useAppContext();
  const { current } = useAirQuality();

  const [plan, setPlan] = useState<AIDailyPlanResponse | null>(null);
  const [items, setItems] = useState<AIDailyPlanItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filterPeriod, setFilterPeriod] = useState<'All' | AIDailyPlanItem['period']>('All');

  const generatePlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAiDailyPlan({
        location: selectedLocation,
        householdMembers: householdAiProfile,
        preferences: schedulePreferences,
      });
      setPlan(res);
      setItems(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate personalized daily plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generatePlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation.city]);

  const toggleCompleted = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item))
    );
  };

  const filteredRoutines =
    filterPeriod === 'All' ? items : items.filter((r) => r.period === filterPeriod);
  const completedCount = items.filter((r) => r.completed).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              AI Daily Planner
            </h1>
            {plan && (
              <Badge variant={plan.isGeminiLive ? 'success' : 'info'}>
                <Sparkles className="h-3 w-3" />
                {plan.isGeminiLive ? 'Gemini Live Plan' : 'Grounded Demo Plan'}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Forecast-grounded daily schedule for {selectedLocation.city} tailored to your routine and household.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info">
            <CalendarClock className="h-3.5 w-3.5" />
            {completedCount}/{items.length} Completed
          </Badge>
          <Button variant="primary" size="sm" onClick={generatePlan} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Regenerate Plan
          </Button>
        </div>
      </div>

      {/* Preferences Configurator */}
      <Card className="p-4">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          Your Daily Schedule &amp; Preferences
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Wake Time
            </label>
            <input
              type="time"
              value={schedulePreferences.wakeTime}
              onChange={(e) => updateSchedulePreferences({ wakeTime: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Work / Study Hours
            </label>
            <input
              type="text"
              value={schedulePreferences.workSchedule}
              onChange={(e) => updateSchedulePreferences({ workSchedule: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Outdoor Preference
            </label>
            <select
              value={schedulePreferences.outdoorPreference}
              onChange={(e) =>
                updateSchedulePreferences({
                  outdoorPreference: e.target.value as UserSchedulePreferences['outdoorPreference'],
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="Morning Walk/Run">Morning Walk/Run</option>
              <option value="Evening Exercise">Evening Exercise</option>
              <option value="Light Stroll">Light Stroll</option>
              <option value="Minimal Outdoor">Minimal Outdoor</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Travel Preference
            </label>
            <select
              value={schedulePreferences.travelPreference}
              onChange={(e) =>
                updateSchedulePreferences({
                  travelPreference: e.target.value as UserSchedulePreferences['travelPreference'],
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="Public Transit / Metro">Public Transit / Metro</option>
              <option value="Cycling / Walking">Cycling / Walking</option>
              <option value="Carpool / EV">Carpool / EV</option>
              <option value="Mixed Commute">Mixed Commute</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Best Window Highlight Banner */}
      <Card className="bg-gradient-to-r from-[#0F6970] to-[#0B4F58] p-5 text-white border-0">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <Sparkles className="h-5 w-5 text-teal-200" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                {plan?.bestWindowSummary ||
                  `Analyzing forecast windows for ${selectedLocation.city}...`}
              </h2>
              <p className="mt-1 text-xs text-teal-100/90">
                Current {selectedLocation.city} AQI:{' '}
                {current ? `${current.primaryIndex.aqi} (${current.primaryIndex.category})` : 'Loading...'}
                {plan ? ` • ${plan.statusExplanation}` : ''}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Period Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {(['All', 'Morning', 'Afternoon', 'Evening', 'Night'] as const).map((period) => (
          <button
            key={period}
            onClick={() => setFilterPeriod(period)}
            className={cn(
              'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
              filterPeriod === period
                ? 'bg-teal-600 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
            )}
          >
            {period}
          </button>
        ))}
      </div>

      {/* Timeline Cards */}
      {loading && items.length === 0 ? (
        <Card className="p-8 text-center text-xs text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600 mx-auto mb-2" />
          Building your forecast-grounded daily routine...
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredRoutines.map((item) => {
            const safetyVariant =
              item.safetyLevel === 'Optimal'
                ? 'success'
                : item.safetyLevel === 'Caution'
                ? 'warning'
                : 'danger';

            return (
              <Card
                key={item.id}
                className={cn(
                  'p-4 transition-all hover:shadow-card-hover',
                  item.completed && 'opacity-75'
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <button
                      onClick={() => toggleCompleted(item.id)}
                      className="mt-0.5 text-teal-600 hover:text-teal-700 dark:text-teal-400 focus:outline-none"
                      aria-label={`Mark ${item.activity} as ${item.completed ? 'incomplete' : 'complete'}`}
                    >
                      {item.completed ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 dark:text-slate-600" />
                      )}
                    </button>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-300">
                          <Clock className="h-3.5 w-3.5" />
                          {item.timeSlot}
                        </span>
                        <Badge variant="outline">{item.period}</Badge>
                        <Badge variant="default">{item.priority} Priority</Badge>
                      </div>
                      <h3
                        className={cn(
                          'text-sm font-bold text-slate-900 dark:text-white',
                          item.completed && 'line-through text-slate-500'
                        )}
                      >
                        {item.activity}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{item.reason}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                        <span>
                          <strong>Alternative:</strong> {item.alternative}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pl-8 sm:pl-0">
                    <Badge variant={safetyVariant}>{item.safetyLevel}</Badge>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.aqiContext}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
