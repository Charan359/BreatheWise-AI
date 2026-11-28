import React, { useState } from 'react';
import { X, AlertCircle, Save, UserPlus } from 'lucide-react';
import { Button } from '../ui/Button';
import {
  ActivityPreference,
  AgeGroup,
  FamilyMemberRecord,
} from '../../types';
import { SaveFamilyMemberPayload } from '../../services/familyApiService';
import { cn } from '../../utils/cn';

const ACTIVITY_OPTIONS: ActivityPreference[] = [
  'Outdoor Exercise',
  'School Commute',
  'Office Commute',
  'Indoor Activities',
  'Sports',
  'Walking',
];

const AGE_GROUPS: AgeGroup[] = ['Child', 'Adult', 'Senior'];
const SENSITIVITY_LEVELS: Array<'Low' | 'Moderate' | 'High'> = ['Low', 'Moderate', 'High'];

interface FamilyMemberFormProps {
  initialMember?: FamilyMemberRecord | null;
  onSubmit: (payload: SaveFamilyMemberPayload) => Promise<void>;
  onCancel: () => void;
  submitting?: boolean;
}

export const FamilyMemberForm: React.FC<FamilyMemberFormProps> = ({
  initialMember,
  onSubmit,
  onCancel,
  submitting = false,
}) => {
  const isEditing = Boolean(initialMember);
  const [name, setName] = useState(initialMember?.name || '');
  const [relation, setRelation] = useState(initialMember?.relation || 'Adult');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>(initialMember?.ageGroup || 'Adult');
  const [activityPreferences, setActivityPreferences] = useState<ActivityPreference[]>(
    initialMember?.activityPreferences || ['Walking']
  );
  const [sensitivityLevel, setSensitivityLevel] = useState<'Low' | 'Moderate' | 'High'>(
    initialMember?.sensitivityLevel || 'Moderate'
  );
  const [hasRespiratorySensitivity, setHasRespiratorySensitivity] = useState<boolean>(
    initialMember?.hasRespiratorySensitivity || false
  );
  const [notes, setNotes] = useState(initialMember?.notes || '');
  const [error, setError] = useState<string | null>(null);

  const toggleActivity = (activity: ActivityPreference) => {
    setActivityPreferences((prev) =>
      prev.includes(activity) ? prev.filter((a) => a !== activity) : [...prev, activity]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedRelation = relation.trim();
    if (!trimmedName) {
      setError('Please enter a display name or nickname.');
      return;
    }
    if (!trimmedRelation) {
      setError('Please specify the household role or relation.');
      return;
    }

    setError(null);
    try {
      await onSubmit({
        name: trimmedName,
        relation: trimmedRelation,
        ageGroup,
        activityPreferences,
        sensitivityLevel,
        hasRespiratorySensitivity,
        notes: notes.trim(),
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save household member.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-white">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {isEditing ? `Edit ${initialMember?.name}` : 'Add Household Member'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Optional preferences — avoid entering sensitive personal or medical records.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Display Name / Nickname *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                placeholder="e.g., Aarav or Dadi"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Household Role *
              </label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                maxLength={30}
                placeholder="e.g., Child, Parent, Senior"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Age Group
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {AGE_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setAgeGroup(group)}
                    className={cn(
                      'rounded-xl border py-2 text-xs font-semibold transition-colors',
                      ageGroup === group
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Air Sensitivity Level
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {SENSITIVITY_LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setSensitivityLevel(level)}
                    className={cn(
                      'rounded-xl border py-2 text-xs font-semibold transition-colors',
                      sensitivityLevel === level
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
              Activity Preferences
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ACTIVITY_OPTIONS.map((act) => {
                const active = activityPreferences.includes(act);
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => toggleActivity(act)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-[11px] font-medium transition-colors',
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {act}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-700 cursor-pointer dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hasRespiratorySensitivity}
              onChange={(e) => setHasRespiratorySensitivity(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Extra sensitivity to dust, smoke, or seasonal smog</span>
          </label>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Daily Routine Note (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={200}
              placeholder="e.g., Morning school bus at 7:45 AM"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={submitting}>
              <Save className="h-3.5 w-3.5" />
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Member'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
