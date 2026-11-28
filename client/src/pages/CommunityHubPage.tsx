import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Flag,
  Globe,
  Info,
  Leaf,
  Loader2,
  MapPin,
  Plus,
  ShieldAlert,
  Trophy,
  Users,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import {
  fetchChallengeProgress,
  fetchCommunityImpact,
  fetchCommunityReports,
  joinChallengeApi,
  submitCommunityReportApi,
  updateCommunityReportStatusApi,
} from '../services/communityApiService';
import {
  ChallengeProgressItem,
  CommunityImpactDashboardData,
  CommunityReportRecord,
  ReportCategory,
  VerificationStatus,
} from '../types';
import { cn } from '../utils/cn';

const REPORT_CATEGORIES: ReportCategory[] = [
  'Visible Smoke',
  'Construction Dust',
  'Industrial Pollution',
  'Traffic Congestion',
  'Other Observation',
];

const STATUS_OPTIONS: VerificationStatus[] = [
  'Unverified Observation',
  'Under Review',
  'Acknowledged',
  'Archived',
];

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

export const CommunityHubPage: React.FC = () => {
  const { selectedLocation } = useAppContext();
  const { airQuality } = useAirQuality();

  const [reports, setReports] = useState<CommunityReportRecord[]>([]);
  const [challenges, setChallenges] = useState<ChallengeProgressItem[]>([]);
  const [impact, setImpact] = useState<CommunityImpactDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cityFilter, setCityFilter] = useState<string>('All');

  // Report submission form
  const [category, setCategory] = useState<ReportCategory>('Construction Dust');
  const [areaLabel, setAreaLabel] = useState('');
  const [description, setDescription] = useState('');
  const [displayAlias, setDisplayAlias] = useState('NeighborhoodMember');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const loadHubData = useCallback(async () => {
    setLoading(true);
    try {
      const [repRes, chlRes, impRes] = await Promise.all([
        fetchCommunityReports(cityFilter),
        fetchChallengeProgress(),
        fetchCommunityImpact(),
      ]);
      setReports(repRes);
      setChallenges(chlRes);
      setImpact(impRes);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [cityFilter]);

  useEffect(() => {
    loadHubData();
  }, [loadHubData]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (description.trim().length < 8) {
      setFormError('Please provide a short observation description (at least 8 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await submitCommunityReportApi({
        reportCategory: category,
        description: description.trim(),
        city: selectedLocation.city,
        areaLabel: areaLabel.trim() || `${selectedLocation.city} Neighborhood (Approx.)`,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        displayAlias: displayAlias.trim() || 'CommunityMember',
      });
      setDescription('');
      setAreaLabel('');
      setFormSuccess(
        'Observation submitted as an Unverified Observation (approximate location used for privacy).'
      );
      await loadHubData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit community observation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinChallenge = async (challengeId: string) => {
    try {
      const res = await joinChallengeApi(challengeId);
      setChallenges(res.challenges);
    } catch {
      // ignore
    }
  };

  const handleModerateStatus = async (reportId: string, status: VerificationStatus) => {
    try {
      await updateCommunityReportStatusApi(reportId, status);
      await loadHubData();
    } catch {
      // ignore
    }
  };

  const centerTile = latLngToTile(selectedLocation.latitude, selectedLocation.longitude, 11);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Community Impact Hub &amp; Challenges
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Share neighborhood observations, join sustainable challenges, and track collective impact.
          </p>
        </div>
        <Badge variant="info">
          <Globe className="h-3.5 w-3.5" />
          {selectedLocation.city} Official AQI: {airQuality.aqi} ({airQuality.category})
        </Badge>
      </div>

      {/* Transparency Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>Observation Disclaimer:</strong> Community reports are <strong>unverified user-submitted observations</strong> on an approximate ~1 km grid to protect privacy. They are never converted into official AQI readings.
        </span>
      </div>

      {/* Individual vs. Community Impact Summary */}
      {impact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Your Avoided CO₂e (Est.)</span>
              <Leaf className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {impact.individualImpact.estimatedAvoidedCO2eKg} kg
            </div>
            <div className="mt-1 text-[11px] text-teal-600 font-semibold">
              {impact.individualImpact.totalActivities} your trips • {impact.individualImpact.completedChallenges} challenges done
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Community Avoided CO₂e (Est.)</span>
              <Users className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {impact.communityImpact.estimatedCommunityAvoidedCO2eKg} kg
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {impact.communityImpact.activeParticipants} participants (Demo Cohort + You)
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Community Observations</span>
              <Eye className="h-4 w-4 text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {impact.communityImpact.totalObservationsSubmitted}
            </div>
            <div className="mt-1 text-[11px] text-sky-600 font-semibold">
              {impact.communityImpact.acknowledgedObservations} acknowledged
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Completed Challenges</span>
              <Trophy className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
              {impact.communityImpact.totalCompletedChallenges}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {impact.communityImpact.totalRecordedActivities} total community trips
            </div>
          </Card>
        </div>
      )}

      {/* Community Map + Submit Observation Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" />
                <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                  Community Observation Map (Approximate Areas)
                </h2>
              </div>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="All">All Cities</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Delhi">Delhi</option>
                <option value="Mumbai">Mumbai</option>
              </select>
            </div>

            <div className="relative h-60 w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100">
              <div className="absolute inset-0 grid grid-cols-3 h-full w-full opacity-90">
                {[-1, 0, 1].map((dx) => (
                  <img
                    key={dx}
                    src={`https://tile.openstreetmap.org/11/${centerTile.x + dx}/${centerTile.y}.png`}
                    alt="Community map"
                    className="h-full w-full object-cover select-none pointer-events-none"
                    loading="lazy"
                  />
                ))}
              </div>

              {/* Plot approximate markers */}
              <div className="absolute inset-0 p-3 flex flex-wrap items-start gap-2 pointer-events-none">
                {reports.slice(0, 6).map((r) => (
                  <span
                    key={r.reportId}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-900/85 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm backdrop-blur-sm"
                  >
                    <Flag className="h-3 w-3 text-amber-400" />
                    {r.reportCategory} • {r.approximateLocation.city}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-500">
            Coordinates are automatically rounded to a ~1.1 km grid. Exact home addresses are never stored or displayed.
          </p>
        </Card>

        {/* Submit Community Report */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Submit Environmental Observation
              </h2>
              <p className="text-[11px] text-slate-500">
                Report visible smoke, construction dust, or traffic hotspots in {selectedLocation.city}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitReport} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {REPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Display Alias (Pseudonym)
                </label>
                <input
                  type="text"
                  value={displayAlias}
                  onChange={(e) => setDisplayAlias(e.target.value)}
                  maxLength={30}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Approximate Area / Landmark (No home address)
              </label>
              <input
                type="text"
                value={areaLabel}
                onChange={(e) => setAreaLabel(e.target.value)}
                maxLength={60}
                placeholder={`e.g., ${selectedLocation.city} Ring Road Junction`}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Observation Description *
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={350}
                placeholder="Describe what you observed (smoke, construction dust, idling vehicles)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {formError && (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {formSuccess}
              </div>
            )}

            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Flag className="h-4 w-4" />}
              Submit Observation
            </Button>
          </form>
        </Card>
      </div>

      {/* Community Challenges */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-teal-600" />
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Community Challenges (Linked to Sustainable Activity Tracker)
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">Zero double counting per challenge</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {challenges.map((chl) => (
            <div
              key={chl.challengeId}
              className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 flex flex-col justify-between dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                    {chl.challengeCategory}
                  </span>
                  <Badge
                    variant={
                      chl.completionStatus === 'Completed'
                        ? 'success'
                        : chl.joined
                        ? 'info'
                        : 'outline'
                    }
                  >
                    {chl.completionStatus}
                  </Badge>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{chl.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {chl.description}
                </p>

                <div className="mt-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                    <span className="text-slate-600 dark:text-slate-300">
                      {chl.progress} / {chl.targetValue} {chl.targetUnit}
                    </span>
                    <span className="text-teal-700 dark:text-teal-300">{chl.percentComplete}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        chl.completionStatus === 'Completed' ? 'bg-emerald-500' : 'bg-teal-600'
                      )}
                      style={{ width: `${chl.percentComplete}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  Reward: <strong>{chl.badgeReward}</strong>
                </span>
                {chl.joined ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Joined
                  </span>
                ) : (
                  <Button size="sm" onClick={() => handleJoinChallenge(chl.challengeId)}>
                    Join Challenge
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Community Observations & Moderation */}
      <Card className="p-5">
        <h2 className="text-[15px] font-bold text-slate-900 dark:text-white mb-3">
          Recent Community Observations &amp; Moderation
        </h2>
        {loading && reports.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">Loading observations...</div>
        ) : (
          <div className="space-y-2.5">
            {reports.map((rep) => (
              <div
                key={rep.reportId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="warning">
                      <ShieldAlert className="h-3 w-3" />
                      {rep.reportCategory}
                    </Badge>
                    <Badge
                      variant={
                        rep.verificationStatus === 'Acknowledged'
                          ? 'success'
                          : rep.verificationStatus === 'Under Review'
                          ? 'info'
                          : 'outline'
                      }
                    >
                      {rep.verificationStatus}
                    </Badge>
                    <span className="text-[11px] font-medium text-slate-500">
                      {rep.approximateLocation.areaLabel}, {rep.approximateLocation.city} • by {rep.displayAlias}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">{rep.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={rep.verificationStatus}
                    onChange={(e) =>
                      handleModerateStatus(rep.reportId, e.target.value as VerificationStatus)
                    }
                    aria-label={`Moderate status for ${rep.reportId}`}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
