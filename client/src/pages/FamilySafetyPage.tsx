import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Car,
  Check,
  CheckCircle2,
  HeartPulse,
  Home,
  Leaf,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { FamilyMemberCard } from '../components/family/FamilyMemberCard';
import { FamilyMemberForm } from '../components/family/FamilyMemberForm';
import { useAppContext } from '../contexts/AppContext';
import { useAirQuality } from '../hooks/useAirQuality';
import {
  createFamilyMember,
  deleteFamilyMemberApi,
  fetchFamilyDailyPlan,
  fetchFamilyMembers,
  fetchFamilyRecommendations,
  SaveFamilyMemberPayload,
  updateFamilyMemberApi,
} from '../services/familyApiService';
import {
  AIRecommendationsResponse,
  FamilyDailyPlanResponse,
  FamilyMember,
  FamilyMemberRecord,
} from '../types';

const CATEGORY_ICON = {
  outdoor: Sun,
  indoor: Home,
  routine: CalendarClock,
  travel: Car,
  lifestyle: Leaf,
};

function mapRecordToContextMember(rec: FamilyMemberRecord, outdoorAqi: number): FamilyMember {
  const initials = rec.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const age = rec.ageGroup === 'Child' ? 9 : rec.ageGroup === 'Senior' ? 68 : 34;
  return {
    id: rec.id,
    name: rec.name,
    relation: rec.relation,
    age,
    avatarInitials: initials,
    avatarColor:
      rec.ageGroup === 'Child' ? '#0284C7' : rec.ageGroup === 'Senior' ? '#7C3AED' : '#0F766E',
    sensitivityLevel: rec.sensitivityLevel,
    conditions: rec.hasRespiratorySensitivity
      ? ['Respiratory Sensitivity', ...rec.activityPreferences.slice(0, 2)]
      : rec.activityPreferences.length > 0
      ? rec.activityPreferences.slice(0, 2)
      : ['General Profile'],
    dailyGuidance:
      rec.notes ||
      'General air-quality precautions active. For medical concerns, consult a qualified healthcare professional.',
    recommendedMask:
      rec.sensitivityLevel === 'High' || outdoorAqi > 150 ? 'N95 / KN95' : 'Optional / Surgical',
    outdoorAllowed: rec.sensitivityLevel !== 'High' || outdoorAqi <= 75,
  };
}

export const FamilySafetyPage: React.FC = () => {
  const {
    selectedLocation,
    familyMembers,
    setFamilyMembers,
    schedulePreferences,
  } = useAppContext();
  const { airQuality } = useAirQuality();

  const [members, setMembers] = useState<FamilyMemberRecord[]>(() =>
    familyMembers.map((m) => ({
      id: m.id,
      name: m.name,
      relation: m.relation,
      ageGroup: m.age < 18 ? 'Child' : m.age >= 60 ? 'Senior' : 'Adult',
      activityPreferences: ['Walking'],
      sensitivityLevel: m.sensitivityLevel,
      hasRespiratorySensitivity: m.conditions.some((c) =>
        c.toLowerCase().includes('asthma') || c.toLowerCase().includes('sensitivity')
      ),
      notes: '',
    }))
  );

  const [recs, setRecs] = useState<AIRecommendationsResponse | null>(null);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const [familyPlan, setFamilyPlan] = useState<FamilyDailyPlanResponse | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<FamilyMemberRecord | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const syncContext = useCallback(
    (list: FamilyMemberRecord[]) => {
      setMembers(list);
      setFamilyMembers(list.map((r) => mapRecordToContextMember(r, airQuality.aqi)));
    },
    [airQuality.aqi, setFamilyMembers]
  );

  const loadMembers = useCallback(async () => {
    try {
      const list = await fetchFamilyMembers();
      if (list.length > 0) {
        syncContext(list);
      }
    } catch {
      // Keep current context state if backend is unreachable
    }
  }, [syncContext]);

  const loadRecommendationsAndPlan = useCallback(async () => {
    setLoadingRecs(true);
    setLoadingPlan(true);
    try {
      const [recRes, planRes] = await Promise.all([
        fetchFamilyRecommendations(selectedLocation),
        fetchFamilyDailyPlan({
          location: selectedLocation,
          preferences: schedulePreferences,
        }),
      ]);
      setRecs(recRes);
      setFamilyPlan(planRes);
    } catch {
      // Handled gracefully
    } finally {
      setLoadingRecs(false);
      setLoadingPlan(false);
    }
  }, [selectedLocation, schedulePreferences]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    loadRecommendationsAndPlan();
  }, [loadRecommendationsAndPlan]);

  const handleSaveMember = async (payload: SaveFamilyMemberPayload) => {
    setSavingMember(true);
    setActionError(null);
    try {
      if (editingMember) {
        const res = await updateFamilyMemberApi(editingMember.id, payload);
        syncContext(res.members);
      } else {
        const res = await createFamilyMember(payload);
        syncContext(res.members);
      }
      setFormOpen(false);
      setEditingMember(null);
      await loadRecommendationsAndPlan();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to save household member.');
      throw err;
    } finally {
      setSavingMember(false);
    }
  };

  const handleDeleteMember = async (member: FamilyMemberRecord) => {
    setActionError(null);
    try {
      const res = await deleteFamilyMemberApi(member.id);
      syncContext(res.members);
      await loadRecommendationsAndPlan();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove household member.');
    }
  };

  const handleCycleSensitivity = async (member: FamilyMemberRecord) => {
    const order: Array<'Low' | 'Moderate' | 'High'> = ['Low', 'Moderate', 'High'];
    const next = order[(order.indexOf(member.sensitivityLevel) + 1) % order.length];
    try {
      const res = await updateFamilyMemberApi(member.id, { sensitivityLevel: next });
      syncContext(res.members);
      await loadRecommendationsAndPlan();
    } catch {
      // ignore transient error
    }
  };

  const highSensitivityCount = members.filter(
    (m) => m.sensitivityLevel === 'High' || m.hasRespiratorySensitivity
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Family Safety &amp; Household Profiles
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage household preferences and get AI safety guidance tailored to {selectedLocation.city}&apos;s air quality.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="info">
            <Users className="h-3.5 w-3.5" />
            {members.length} Profiles Active
          </Badge>
          <Button
            size="sm"
            onClick={() => {
              setEditingMember(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Member
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {actionError}
        </div>
      )}

      {/* Family Overview Banner */}
      <Card className="p-4 bg-gradient-to-r from-sky-50 to-teal-50/70 dark:from-slate-900 dark:to-teal-950/30 border-teal-200/70 dark:border-teal-800/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Today&apos;s Family Advisory — {airQuality.city} ({airQuality.aqi} AQI)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {highSensitivityCount} high-sensitivity member(s) prioritized. Click a sensitivity badge to adjust or edit any profile.
              </p>
            </div>
          </div>
          <Badge variant={airQuality.aqi > 100 ? 'danger' : 'warning'}>
            {airQuality.category}
          </Badge>
        </div>
      </Card>

      {/* Household Member Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {members.map((member) => (
          <FamilyMemberCard
            key={member.id}
            member={member}
            outdoorAqi={airQuality.aqi}
            onEdit={(m) => {
              setEditingMember(m);
              setFormOpen(true);
            }}
            onDelete={handleDeleteMember}
            onCycleSensitivity={handleCycleSensitivity}
          />
        ))}
      </div>

      {/* Family Daily Safety Plan */}
      <Card className="p-5 border-teal-200/70 dark:border-teal-900/50">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                Family Daily Safety Plan
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Forecast-grounded daily activity windows &amp; precautions for each household member
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {familyPlan && (
              <Badge variant={familyPlan.isGeminiLive ? 'success' : 'info'}>
                {familyPlan.isGeminiLive ? 'Gemini Live' : 'Grounded Demo'}
              </Badge>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={loadRecommendationsAndPlan}
              disabled={loadingPlan}
            >
              {loadingPlan ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Refresh Plan
            </Button>
          </div>
        </div>

        {loadingPlan && !familyPlan ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Generating family daily safety plan...
          </div>
        ) : familyPlan ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-teal-50/80 border border-teal-200/70 p-3.5 text-xs text-teal-950 dark:bg-teal-950/30 dark:border-teal-900/50 dark:text-teal-100">
              <div className="font-semibold mb-1">{familyPlan.householdSummary}</div>
              <div>
                <strong>Best Shared Outdoor Window:</strong> {familyPlan.bestFamilyWindow}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {familyPlan.memberGuidance.map((mg) => (
                <div
                  key={mg.memberId}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {mg.memberName} ({mg.ageGroup})
                    </span>
                    <Badge
                      variant={
                        mg.sensitivityLevel === 'High'
                          ? 'danger'
                          : mg.sensitivityLevel === 'Moderate'
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {mg.sensitivityLevel}
                    </Badge>
                  </div>
                  <div className="text-[11px] font-medium text-teal-700 dark:text-teal-300 mb-2">
                    Window: {mg.recommendedOutdoorWindow}
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {mg.activitiesToFavor.map((act, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span>{act}</span>
                      </div>
                    ))}
                    {mg.precautions.map((p, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-slate-600 dark:text-slate-400">
                        <ShieldCheck className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                        <span>{p}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Shared Household Actions Today
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                {familyPlan.sharedHouseholdActions.map((action, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <Check className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{action}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Card>

      {/* AI Family-Aware Recommendations Engine */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
                AI Family-Aware Recommendations
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Traceable to {selectedLocation.city} AQI &amp; your {members.length} household profiles
              </p>
            </div>
          </div>

          {recs && (
            <Badge variant={recs.isGeminiLive ? 'success' : 'info'}>
              {recs.isGeminiLive ? 'Gemini Live' : 'Grounded Demo'}
            </Badge>
          )}
        </div>

        {loadingRecs && !recs ? (
          <div className="py-6 text-center text-xs text-slate-500">
            Generating household-aware recommendations...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(recs?.items || []).map((rec) => {
              const Icon = CATEGORY_ICON[rec.category] || Leaf;
              const pVariant =
                rec.priority === 'High' ? 'danger' : rec.priority === 'Medium' ? 'warning' : 'success';
              return (
                <div
                  key={rec.id}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 flex flex-col justify-between dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                        <Icon className="h-3.5 w-3.5" />
                        {rec.category}
                      </span>
                      <Badge variant={pVariant}>{rec.priority}</Badge>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {rec.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {rec.description}
                    </p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-[10px] text-slate-400">
                    {rec.sourceLabel} •{' '}
                    {new Date(rec.supportingTimestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
          <span>
            BreatheWise AI provides general air-quality guidance and does not diagnose or treat medical conditions. For medical concerns, consult a qualified healthcare professional.
          </span>
        </p>
      </Card>

      {formOpen && (
        <FamilyMemberForm
          initialMember={editingMember}
          onSubmit={handleSaveMember}
          onCancel={() => {
            setFormOpen(false);
            setEditingMember(null);
          }}
          submitting={savingMember}
        />
      )}
    </div>
  );
};
