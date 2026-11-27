import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Leaf,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { fetchUserAchievements } from '../services/communityApiService';
import { UserAchievementsResponse } from '../types';
import { cn } from '../utils/cn';

const BADGE_ICON = {
  eco: Leaf,
  commute: Sparkles,
  community: Users,
  milestone: Trophy,
};

export const AchievementsPage: React.FC = () => {
  const [data, setData] = useState<UserAchievementsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAchievements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchUserAchievements();
      setData(res);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Environmental Achievements &amp; Rewards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Badges earned dynamically from your logged sustainable trips, challenge completions, and community reports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success">
            <Award className="h-3.5 w-3.5" />
            {data?.earnedCount ?? 0} / {data?.achievements.length ?? 6} Badges Earned
          </Badge>
          <Badge variant="info">{data?.totalPoints ?? 0} Eco Points</Badge>
        </div>
      </div>

      {/* Badge Collection */}
      {loading && !data ? (
        <div className="py-10 text-center text-xs text-slate-500">Evaluating achievements...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.achievements || []).map((ach) => {
            const Icon = BADGE_ICON[ach.badgeType] || Award;
            return (
              <Card
                key={ach.achievementId}
                className={cn(
                  'p-5 flex flex-col justify-between transition-all',
                  ach.earned ? 'border-teal-300 dark:border-teal-800' : 'opacity-85'
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
                          ach.earned
                            ? 'bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                        )}
                      >
                        {ach.earned ? <Icon className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                      </div>
                      <div>
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                          {ach.title}
                        </h2>
                        <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                          {ach.points} pts
                        </span>
                      </div>
                    </div>
                    <Badge variant={ach.earned ? 'success' : 'outline'}>
                      {ach.earned ? 'Earned' : 'Locked'}
                    </Badge>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ach.description}
                  </p>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                      <span className="text-slate-500">
                        {ach.currentProgress} / {ach.targetValue} {ach.unit}
                      </span>
                      <span className="text-teal-700 dark:text-teal-300">{ach.percentComplete}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          ach.earned ? 'bg-emerald-500' : 'bg-teal-600'
                        )}
                        style={{ width: `${ach.percentComplete}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
                  <span>{ach.eligibilityCriteria}</span>
                  {ach.earned && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 ml-2" />}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Privacy-Conscious Leaderboard */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            <h2 className="text-[15px] font-bold text-slate-900 dark:text-white">
              Community Eco Leaderboard (Pseudonymous &amp; Privacy-Safe)
            </h2>
          </div>
          <span className="text-[11px] text-slate-500">No personal emails or addresses exposed</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3 font-semibold">Rank</th>
                <th className="py-2 pr-3 font-semibold">Member Alias</th>
                <th className="py-2 pr-3 font-semibold">Est. CO₂e Avoided</th>
                <th className="py-2 font-semibold">Badges Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.leaderboard || []).map((entry) => (
                <tr
                  key={entry.alias}
                  className={cn(
                    entry.isCurrentUser && 'bg-teal-50/70 dark:bg-teal-950/30 font-semibold'
                  )}
                >
                  <td className="py-2.5 pr-3">#{entry.rank}</td>
                  <td className="py-2.5 pr-3 text-slate-900 dark:text-white">{entry.alias}</td>
                  <td className="py-2.5 pr-3 text-emerald-700 dark:text-emerald-300">
                    {entry.estimatedAvoidedCO2eKg} kg (Est.)
                  </td>
                  <td className="py-2.5">{entry.badgesEarned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
