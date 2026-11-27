import React from 'react';
import { Edit2, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { FamilyMemberRecord } from '../../types';

const AVATAR_COLORS: Record<string, string> = {
  Child: '#0284C7',
  Adult: '#0F766E',
  Senior: '#7C3AED',
};

interface FamilyMemberCardProps {
  member: FamilyMemberRecord;
  outdoorAqi: number;
  onEdit: (member: FamilyMemberRecord) => void;
  onDelete: (member: FamilyMemberRecord) => void;
  onCycleSensitivity: (member: FamilyMemberRecord) => void;
}

export const FamilyMemberCard: React.FC<FamilyMemberCardProps> = ({
  member,
  outdoorAqi,
  onEdit,
  onDelete,
  onCycleSensitivity,
}) => {
  const initials = member.name
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const riskVariant =
    member.sensitivityLevel === 'High'
      ? 'danger'
      : member.sensitivityLevel === 'Moderate'
      ? 'warning'
      : 'success';

  const outdoorSafe =
    member.sensitivityLevel === 'Low'
      ? outdoorAqi <= 150
      : member.sensitivityLevel === 'Moderate'
      ? outdoorAqi <= 100
      : outdoorAqi <= 75;

  const recommendedMask =
    member.sensitivityLevel === 'High' || outdoorAqi > 150
      ? 'N95 / KN95'
      : outdoorAqi > 100
      ? 'N95 Recommended'
      : 'Optional';

  const summaryText = member.notes
    ? member.notes
    : outdoorSafe
    ? `Conditions (${outdoorAqi} AQI) are manageable for paced ${
        member.activityPreferences[0]?.toLowerCase() || 'daily routines'
      }.`
    : `At ${outdoorAqi} AQI, prioritize indoor alternatives and reduce prolonged roadside exposure.`;

  return (
    <Card className="p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-sm"
              style={{ backgroundColor: AVATAR_COLORS[member.ageGroup] || '#0F766E' }}
            >
              {initials}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {member.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {member.relation} • {member.ageGroup}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onCycleSensitivity(member)}
              title="Click to cycle sensitivity level"
              className="focus:outline-none"
            >
              <Badge variant={riskVariant}>{member.sensitivityLevel} Sensitivity</Badge>
            </button>
            <button
              type="button"
              onClick={() => onEdit(member)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800"
              title="Edit member"
              aria-label={`Edit ${member.name}`}
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(member)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
              title="Remove member"
              aria-label={`Remove ${member.name}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {member.activityPreferences.map((pref) => (
            <span
              key={pref}
              className="rounded-lg bg-teal-50 dark:bg-teal-950/40 px-2.5 py-1 text-[11px] font-medium text-teal-800 dark:text-teal-200"
            >
              {pref}
            </span>
          ))}
          {member.hasRespiratorySensitivity && (
            <span className="rounded-lg bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 text-[11px] font-medium text-amber-800 dark:text-amber-200">
              Smog / Dust Sensitive
            </span>
          )}
        </div>

        <div className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {summaryText}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
          {outdoorSafe ? (
            <>
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Outdoor Safe (Paced)</span>
            </>
          ) : (
            <>
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              <span>Prefer Indoor Activity</span>
            </>
          )}
        </div>
        <span className="font-semibold text-teal-700 dark:text-teal-300">
          Mask: {recommendedMask}
        </span>
      </div>
    </Card>
  );
};
