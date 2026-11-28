import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Edit2,
  Flame,
  Info,
  Leaf,
  Loader2,
  Plus,
  Route,
  Save,
  Trash2,
  Trees,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  createActivityApi,
  deleteActivityApi,
  fetchActivities,
  fetchImpactSummary,
  fetchMonthlyImpact,
  fetchWeeklyImpact,
  updateActivityApi,
} from '../services/commuteApiService';
import {
  ImpactSummaryResponse,
  MonthlyImpactResponse,
  SustainableActivityRecord,
  TransportModeId,
  WeeklyImpactResponse,
} from '../types';
import { cn } from '../utils/cn';

const ACTIVITY_MODE_OPTIONS: Array<{ id: TransportModeId; label: string }> = [
  { id: 'metro_transit', label: 'Metro / Urban Rail' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'walking', label: 'Walking' },
  { id: 'ev_cab', label: 'Electric Cab / EV' },
  { id: 'carpool', label: 'Carpool (2+ riders)' },
  { id: 'bus', label: 'Public Bus' },
];

export const ImpactTrackerPage: React.FC = () => {
  const [summary, setSummary] = useState<ImpactSummaryResponse | null>(null);
  const [weekly, setWeekly] = useState<WeeklyImpactResponse | null>(null);
  const [monthly, setMonthly] = useState<MonthlyImpactResponse | null>(null);
  const [activities, setActivities] = useState<SustainableActivityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState<'weekly' | 'monthly'>('weekly');
  const [showMethodology, setShowMethodology] = useState(false);

  // Activity form state (create or edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activityType, setActivityType] = useState<TransportModeId>('metro_transit');
  const [distanceKm, setDistanceKm] = useState<string>('12');
  const [activityDate, setActivityDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, weekRes, monthRes, actRes] = await Promise.all([
        fetchImpactSummary(),
        fetchWeeklyImpact(),
        fetchMonthlyImpact(),
        fetchActivities(),
      ]);
      setSummary(sumRes);
      setWeekly(weekRes);
      setMonthly(monthRes);
      setActivities(actRes);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const resetForm = () => {
    setEditingId(null);
    setActivityType('metro_transit');
    setDistanceKm('12');
    setActivityDate(new Date().toISOString().slice(0, 10));
    setNotes('');
    setFormError(null);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const dist = Number(distanceKm);
    if (!Number.isFinite(dist) || dist < 0.1 || dist > 500) {
      setFormError('Please enter a valid distance between 0.1 and 500 km.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(activityDate)) {
      setFormError('Please select a valid activity date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateActivityApi(editingId, {
          activityType,
          distanceKm: dist,
          activityDate,
          notes: notes.trim(),
        });
        setFormSuccess('Activity updated and impact recalculated.');
      } else {
        await createActivityApi({
          activityType,
          distanceKm: dist,
          activityDate,
          notes: notes.trim(),
        });
        setFormSuccess('Sustainable activity logged.');
      }
      resetForm();
      await loadAll();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to save activity.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (act: SustainableActivityRecord) => {
    setEditingId(act.activityId);
    setActivityType(act.activityType);
    setDistanceKm(String(act.distanceKm));
    setActivityDate(act.activityDate);
    setNotes(act.notes || '');
    setFormError(null);
    setFormSuccess(null);
  };

  const handleDeleteClick = async (activityId: string) => {
    try {
      await deleteActivityApi(activityId);
      if (editingId === activityId) resetForm();
      await loadAll();
    } catch {
      // handled gracefully
    }
  };

  const chartData =
    chartView === 'weekly'
      ? (weekly?.days || []).map((d) => ({
          name: d.label,
          avoided: d.estimatedAvoidedCO2eKg,
          emitted: d.estimatedCO2eKg,
        }))
      : (monthly?.months || []).map((m) => ({
          name: m.label,
          avoided: m.estimatedAvoidedCO2eKg,
          emitted: m.estimatedCO2eKg,
        }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Environmental Impact &amp; Activity Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log sustainable commutes and track estimated CO₂e emissions &amp; baseline savings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowMethodology((s) => !s)}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {showMethodology ? 'Hide Methodology' : 'Emission Factors & Methodology'}
          </Button>
          <Badge variant="success">
            <Flame className="h-3.5 w-3.5" />
            {summary?.totalActivities ?? activities.length} Logged Trips
          </Badge>
        </div>
      </div>

      {/* Methodology & Estimate Transparency Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/80 bg-sky-50/70 px-4 py-3 text-xs text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
        <Info className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          <strong>Calculation Transparency:</strong> All CO₂e values are <strong>estimates</strong>{' '}
          (Distance × UK DESNZ/DEFRA 2024 passenger-km factor), not direct tailpipe measurements. Avoided emissions compare against a single-occupancy petrol car baseline (0.170 kg CO₂e/pkm).
        </span>
      </div>

      {showMethodology && monthly?.emissionFactors && (
        <Card className="p-5">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">
            Documented Emission Factors (UK DESNZ / DEFRA 2024)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Transport Mode</th>
                  <th className="py-2 pr-3 font-semibold">Factor</th>
                  <th className="py-2 pr-3 font-semibold">Occupancy Assumption</th>
                  <th className="py-2 font-semibold">Source &amp; Methodology</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {monthly.emissionFactors.map((ef) => (
                  <tr key={ef.transportType}>
                    <td className="py-2 pr-3 font-semibold text-slate-800 dark:text-slate-200">
                      {ef.label}
                    </td>
                    <td className="py-2 pr-3 font-mono text-teal-700 dark:text-teal-300">
                      {ef.factorValue} {ef.unit}
                    </td>
                    <td className="py-2 pr-3 text-slate-600 dark:text-slate-400">
                      {ef.occupancyAssumption}
                    </td>
                    <td className="py-2 text-slate-500 dark:text-slate-400">{ef.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Est. Emissions Avoided</span>
            <Leaf className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {loading && !summary ? '...' : `${summary?.totalEstimatedAvoidedCO2eKg ?? 0} kg`}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-semibold">
            vs. Petrol Car Baseline (Estimate)
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Est. CO₂e Emitted</span>
            <Info className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {loading && !summary ? '...' : `${summary?.totalEstimatedCO2eKg ?? 0} kg`}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Baseline car equiv: {summary?.baselineCarEquivalentKg ?? 0} kg
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Sustainable Distance</span>
            <Route className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {loading && !summary ? '...' : `${summary?.totalDistanceKm ?? 0} km`}
          </div>
          <div className="mt-1 text-[11px] text-teal-600 font-semibold">
            Across {summary?.totalActivities ?? 0} recorded trips
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Est. Annual Tree Equiv.</span>
            <Trees className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
            {loading && !summary ? '...' : `${summary?.estimatedTreesEquivalent ?? 0} Trees`}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Illustrative offset (~21.8 kg/yr)</div>
        </Card>
      </div>

      {/* Charts: Weekly/Monthly Impact + Mode Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
              {chartView === 'weekly' ? 'Weekly' : 'Monthly'} Estimated CO₂e Impact (kg)
            </h2>
            <div className="flex rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
              {(['weekly', 'monthly'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setChartView(view)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors',
                    chartView === view
                      ? 'bg-white text-teal-700 shadow-sm dark:bg-slate-900 dark:text-teal-300'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                  )}
                >
                  {view}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:opacity-20" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="avoided" name="Est. CO₂e Avoided (kg)" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar dataKey="emitted" name="Est. CO₂e Emitted (kg)" fill="#0284C7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white mb-4">
            Transport-Mode Comparison (Distance &amp; Avoided CO₂e)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={summary?.modeBreakdown || []}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:opacity-20" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="distanceKm" name="Distance (km)" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="estimatedAvoidedCO2eKg" name="Est. Avoided CO₂e (kg)" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Log / Edit Sustainable Activity Form */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
            {editingId ? 'Edit Sustainable Activity' : 'Log Sustainable Commute Activity'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSaveActivity} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Activity Type
            </label>
            <select
              value={activityType}
              onChange={(e) => setActivityType(e.target.value as TransportModeId)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {ACTIVITY_MODE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Distance (km)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="500"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Date
            </label>
            <input
              type="date"
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={160}
              placeholder="e.g., Office Metro trip"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <Button type="submit" size="sm" disabled={submitting} className="h-9">
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : editingId ? (
              <Save className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {editingId ? 'Save Changes' : 'Add Activity'}
          </Button>
        </form>

        {formError && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {formSuccess && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {formSuccess}
          </div>
        )}
      </Card>

      {/* Activity History Table */}
      <Card className="p-5">
        <h2 className="text-[15px] font-bold text-slate-900 dark:text-white mb-3">
          Sustainable Activity History
        </h2>
        {activities.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">
            No sustainable commuting activities logged yet. Add your first trip above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">Date</th>
                  <th className="py-2.5 pr-3 font-semibold">Mode</th>
                  <th className="py-2.5 pr-3 font-semibold">Distance</th>
                  <th className="py-2.5 pr-3 font-semibold">Est. CO₂e</th>
                  <th className="py-2.5 pr-3 font-semibold">Est. Avoided</th>
                  <th className="py-2.5 pr-3 font-semibold">Note</th>
                  <th className="py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activities.map((act) => (
                  <tr key={act.activityId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 pr-3 font-medium text-slate-700 dark:text-slate-300">
                      {act.activityDate}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                      {act.activityLabel}
                    </td>
                    <td className="py-2.5 pr-3">{act.distanceKm} km</td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      {act.estimatedCO2eKg} kg
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-emerald-700 dark:text-emerald-300">
                      +{act.baselineAvoidedCO2eKg} kg
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500 max-w-[200px] truncate">
                      {act.notes || '—'}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditClick(act)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800"
                          title="Edit activity"
                          aria-label={`Edit activity ${act.activityDate}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(act.activityId)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          title="Delete activity"
                          aria-label={`Delete activity ${act.activityDate}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
