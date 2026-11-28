import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../contexts/AppContext';
import {
  fetchAdvancedInsights,
  fetchAirQualityAnalytics,
} from '../services/communityApiService';
import {
  AdvancedInsightsResponse,
  AirQualityAnalyticsResponse,
  AnalyticsRange,
} from '../types';
import { cn } from '../utils/cn';

const RANGES: AnalyticsRange[] = ['24h', '7d', '14d', '30d'];

export const AdvancedAnalyticsPage: React.FC = () => {
  const { selectedLocation } = useAppContext();
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [analytics, setAnalytics] = useState<AirQualityAnalyticsResponse | null>(null);
  const [insights, setInsights] = useState<AdvancedInsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [aqResult, insResult] = await Promise.allSettled([
        fetchAirQualityAnalytics(selectedLocation, range),
        fetchAdvancedInsights(selectedLocation.city, range),
      ]);
      if (aqResult.status === 'fulfilled') {
        setAnalytics(aqResult.value);
      }
      if (insResult.status === 'fulfilled') {
        setInsights(insResult.value);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedLocation, range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Advanced Air Quality Analytics &amp; Gemini Insights
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Historical AQI trends, pollutant comparisons, category distribution, and AI-explained patterns for {selectedLocation.city}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-semibold uppercase transition-colors',
                  range === r
                    ? 'bg-white text-teal-700 shadow-sm dark:bg-slate-900 dark:text-teal-300'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                )}
              >
                {r}
              </button>
            ))}
          </div>

          <Button variant="secondary" size="sm" onClick={loadAnalytics} disabled={loading}>
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
            Refresh
          </Button>
        </div>
      </div>

      {/* Data Attribution Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
        <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          <strong>Data Integrity:</strong> Source:{' '}
          <strong>{analytics?.isDemo ? 'Phase 2 Demonstration Dataset' : 'Google Air Quality API'}</strong> ({range} range). Historical measurements and forecasts are strictly separated; correlation does not imply causation.
        </span>
      </div>

      {/* Gemini Advanced Insights Panel */}
      <Card className="p-5 border-teal-200/70 dark:border-teal-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Gemini Personalized Long-Term Insights
              </h2>
              <p className="text-[11px] text-slate-500">
                Synthesizes historical AQI patterns with your sustainable commuting progress
              </p>
            </div>
          </div>

          {insights && (
            <Badge variant={insights.isGeminiLive ? 'success' : 'info'}>
              {insights.isGeminiLive ? 'Gemini Live' : 'Grounded Demo'}
            </Badge>
          )}
        </div>

        {loading && !insights ? (
          <div className="py-6 text-center text-xs text-slate-500">Generating advanced insights...</div>
        ) : insights ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-teal-50/80 border border-teal-200/70 p-3.5 text-xs text-teal-950 dark:bg-teal-950/30 dark:border-teal-900/50 dark:text-teal-100">
              <p className="font-semibold text-sm mb-1">{insights.periodOverview}</p>
              <p>{insights.sustainableActivityProgress}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Pollutants to Watch
                </div>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {insights.pollutantsToWatch.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Practical Opportunities
                </div>
                <ul className="space-y-1.5 text-slate-700 dark:text-slate-300">
                  {insights.practicalOpportunities.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-[10px] text-slate-400">{insights.uncertaintyNote}</p>
          </div>
        ) : null}
      </Card>

      {/* Historical Summary KPIs */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <span className="text-xs font-medium text-slate-500">Period Average AQI ({range})</span>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
              {analytics.summary.avgAqi ?? '—'} AQI
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Across {analytics.recordCount} hourly records
            </div>
          </Card>

          <Card className="p-4">
            <span className="text-xs font-medium text-slate-500">Cleanest Observed Reading</span>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-600">
              {analytics.summary.minAqi ?? '—'} AQI
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Minimum in selected window</div>
          </Card>

          <Card className="p-4">
            <span className="text-xs font-medium text-slate-500">Peak Observed Reading</span>
            <div className="mt-1.5 text-2xl font-extrabold text-amber-600">
              {analytics.summary.maxAqi ?? '—'} AQI
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Maximum in selected window</div>
          </Card>
        </div>
      )}

      {/* Historical AQI & PM2.5/PM10 Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              Historical AQI Trend ({range})
            </h2>
            <Badge variant="info">Historical Observed</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.trendSeries || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="aqiGradP6" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="aqi" name="AQI" stroke="#0D9488" strokeWidth={2.5} fill="url(#aqiGradP6)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              PM2.5 vs. PM10 Trend (µg/m³)
            </h2>
            <Badge variant="outline">Pollutants</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics?.trendSeries || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="pm25" name="PM2.5 (µg/m³)" stroke="#0284C7" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="pm10" name="PM10 (µg/m³)" stroke="#14B8A6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Category Distribution & City Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-4 w-4 text-teal-600" />
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              AQI Category Distribution ({range})
            </h2>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.categoryDistribution || []} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="percentage" name="Share (%)" fill="#0D9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              City Comparison &amp; Upcoming 12h Forecast
            </h2>
            <Badge variant="info">Forecast Separate</Badge>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mb-3">
            {(analytics?.cityComparisons || []).map((c) => (
              <div
                key={c.city}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 flex items-center justify-between dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{c.city}</div>
                  <div className="text-[10px] text-slate-500">{c.category}</div>
                </div>
                <span className="text-sm font-extrabold text-teal-700 dark:text-teal-300">
                  {c.aqi} AQI
                </span>
              </div>
            ))}
          </div>
          <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
            Next 12h Forecast Preview ({selectedLocation.city}):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(analytics?.forecastSeries || []).slice(0, 6).map((f) => (
              <span
                key={f.timestamp}
                className="rounded-lg bg-sky-50 border border-sky-200/70 px-2.5 py-1 text-[11px] font-medium text-sky-900 dark:bg-sky-950/40 dark:border-sky-900/50 dark:text-sky-200"
              >
                {f.label}: {f.aqi} AQI
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
