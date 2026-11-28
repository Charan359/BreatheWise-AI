import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Footprints,
  Leaf,
  Loader2,
  MapPin,
  Navigation,
  ShieldAlert,
  Sparkles,
  TrainFront,
  Users,
  Zap,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { CommuteRouteMap } from '../components/commute/CommuteRouteMap';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import {
  compareCommuteApi,
  fetchCommuteRecommendations,
} from '../services/commuteApiService';
import {
  CommuteRecommendationResponse,
  PlannedCommuteOption,
  TransportModeId,
} from '../types';
import { cn } from '../utils/cn';

const MODE_OPTIONS: Array<{
  id: TransportModeId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'metro_transit', label: 'Metro / Transit', icon: TrainFront },
  { id: 'ev_cab', label: 'Electric Cab', icon: Zap },
  { id: 'carpool', label: 'Carpool', icon: Users },
  { id: 'cycling', label: 'Cycling', icon: Bike },
  { id: 'walking', label: 'Walking', icon: Footprints },
  { id: 'car_petrol', label: 'Petrol Car', icon: Car },
];

const QUICK_ROUTES = [
  { label: 'Bengaluru Tech Corridor', origin: 'Indiranagar, Bengaluru', destination: 'Whitefield Tech Park, Bengaluru' },
  { label: 'Delhi NCR Commute', origin: 'Connaught Place, Delhi', destination: 'Gurugram CyberHub, Delhi NCR' },
  { label: 'Mumbai BKC', origin: 'Andheri, Mumbai', destination: 'Bandra, Mumbai' },
];

export const SmartCommutePage: React.FC = () => {
  const { selectedLocation } = useAppContext();
  const { airQuality } = useAirQuality();

  const [origin, setOrigin] = useState('Indiranagar, Bengaluru');
  const [destination, setDestination] = useState('Whitefield Tech Park, Bengaluru');
  const [selectedMode, setSelectedMode] = useState<TransportModeId>('metro_transit');

  const [options, setOptions] = useState<PlannedCommuteOption[]>([]);
  const [recs, setRecs] = useState<CommuteRecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCommuteAnalysis = useCallback(
    async (orig = origin, dest = destination, mode = selectedMode) => {
      if (!orig.trim() || !dest.trim()) {
        setError('Please enter both origin and destination.');
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const comp = await compareCommuteApi({
          origin: orig.trim(),
          destination: dest.trim(),
          outdoorAqi: airQuality.aqi,
        });
        setOptions(comp.options);

        const activeOpt =
          comp.options.find((o) => o.route.travelMode === mode) || comp.options[0];

        const recRes = await fetchCommuteRecommendations({
          origin: comp.origin.name,
          destination: comp.destination.name,
          distanceKm: activeOpt?.route.distanceKm,
          selectedMode: mode,
          location: selectedLocation,
        });
        setRecs(recRes);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to compute commute routes right now.');
      } finally {
        setLoading(false);
      }
    },
    [origin, destination, selectedMode, airQuality.aqi, selectedLocation]
  );

  useEffect(() => {
    runCommuteAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation.city]);

  const activeOption =
    options.find((o) => o.route.travelMode === selectedMode) || options[0] || null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Smart Commute Intelligence
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compare commute routes, estimated CO₂e footprints, and AQI exposure in {selectedLocation.city}.
          </p>
        </div>
        <Badge variant="info">
          <Navigation className="h-3.5 w-3.5" />
          {airQuality.city}: {airQuality.aqi} AQI ({airQuality.category})
        </Badge>
      </div>

      {/* Origin / Destination Planner Bar */}
      <Card className="p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommuteAnalysis();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-2.5 items-end">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Origin
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-sky-600" />
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Enter starting point..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrigin(destination);
                setDestination(origin);
              }}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              title="Swap origin and destination"
              aria-label="Swap origin and destination"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Destination
              </label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-teal-600" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Enter destination..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <Button type="submit" size="sm" disabled={loading} className="h-9">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
              Compare Routes
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {MODE_OPTIONS.map((m) => {
                const Icon = m.icon;
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMode(m.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors',
                      active
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_ROUTES.map((qr) => (
                <button
                  key={qr.label}
                  type="button"
                  onClick={() => {
                    setOrigin(qr.origin);
                    setDestination(qr.destination);
                    runCommuteAnalysis(qr.origin, qr.destination, selectedMode);
                  }}
                  className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-teal-50 hover:text-teal-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {qr.label}
                </button>
              ))}
            </div>
          </div>
        </form>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
      </Card>

      {/* Interactive Map + AQI-Aware Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {activeOption && <CommuteRouteMap route={activeOption.route} />}

        <Card className="p-5 border-teal-200/70 dark:border-teal-900/50 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                    AQI-Aware Commute Advisor
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Combines current AQI, PM2.5/PM10, forecast &amp; route distance
                  </p>
                </div>
              </div>
              {recs && (
                <Badge variant={recs.isGeminiLive ? 'success' : 'info'}>
                  {recs.isGeminiLive ? 'Gemini Live' : 'Grounded Demo'}
                </Badge>
              )}
            </div>

            {loading && !recs ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Evaluating air quality &amp; commute options...
              </div>
            ) : recs ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50/80 border border-teal-200/70 p-3 text-xs text-teal-950 dark:bg-teal-950/30 dark:border-teal-900/50 dark:text-teal-100">
                  <p className="font-bold text-sm mb-1">{recs.headline}</p>
                  <p className="leading-relaxed">{recs.explanation}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-md bg-white/80 px-2 py-0.5 font-semibold text-teal-800 dark:bg-slate-900/60 dark:text-teal-200">
                      PM2.5: {recs.aqiContext.pm25}
                    </span>
                    <span className="rounded-md bg-white/80 px-2 py-0.5 font-semibold text-teal-800 dark:bg-slate-900/60 dark:text-teal-200">
                      PM10: {recs.aqiContext.pm10}
                    </span>
                    <span className="rounded-md bg-white/80 px-2 py-0.5 font-semibold text-teal-800 dark:bg-slate-900/60 dark:text-teal-200">
                      Best Window: {recs.bestCommuteWindow}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-700 dark:text-slate-300">
                  <strong>Walking &amp; Cycling Suitability:</strong> {recs.walkingAndCyclingSuitability}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Precautions
                    </div>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {recs.precautions.map((p, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      Alternatives
                    </div>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {recs.alternatives.map((a, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{a}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {recs && (
            <p className="mt-3 text-[10px] text-slate-400 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-amber-500 shrink-0" />
              <span>{recs.dataSourceNote}</span>
            </p>
          )}
        </Card>
      </div>

      {/* Route Comparison Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
            Travel Mode Comparison (Estimates vs. Single-Occupancy Petrol Car)
          </h2>
          <span className="text-[11px] text-slate-500">Click any mode card to inspect on map</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {options.map((opt) => {
            const modeMeta = MODE_OPTIONS.find((m) => m.id === opt.route.travelMode) || MODE_OPTIONS[0];
            const Icon = modeMeta.icon;
            const isSelected = opt.route.travelMode === selectedMode;
            const expVariant =
              opt.exposureLevel === 'Low'
                ? 'success'
                : opt.exposureLevel === 'Moderate'
                ? 'warning'
                : 'danger';

            return (
              <Card
                key={opt.route.travelMode}
                onClick={() => setSelectedMode(opt.route.travelMode)}
                className={cn(
                  'p-5 cursor-pointer transition-all hover:shadow-card-hover',
                  isSelected && 'ring-2 ring-teal-500 border-teal-500'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                        opt.recommended
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {opt.emissions.modeLabel}
                      </h3>
                      <p className="text-[11px] text-slate-500">{opt.route.distanceKm} km</p>
                    </div>
                  </div>
                  {opt.recommended && <Badge variant="success">Recommended</Badge>}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <div className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Est. Time
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {opt.route.durationMin} min
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <div className="text-[10px] text-slate-500">Exposure</div>
                    <div className="mt-0.5">
                      <Badge variant={expVariant}>{opt.exposureLevel}</Badge>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
                    <div className="text-[10px] text-slate-500 flex items-center gap-1">
                      <Leaf className="h-3 w-3 text-emerald-500" /> Est. CO₂e
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {opt.emissions.estimatedCO2eKg} kg
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                    Est. Avoided: {opt.emissions.estimatedAvoidedCO2eKg} kg CO₂e
                  </span>
                  <span className="text-slate-400">
                    {opt.route.isDemo ? 'Demo Estimate' : 'Google Routes'}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
