import React from 'react';
import { ArrowRight, Leaf, ShieldCheck, Trees } from 'lucide-react';
import { Card } from '../ui/Card';
import { mockEnvironmentalImpact } from '../../services/mockDataService';
import { useAppContext } from '../../contexts/AppContext';

export const ImpactPreviewBar: React.FC = () => {
  const { setActivePage } = useAppContext();

  return (
    <Card className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <Leaf className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Monthly CO₂ Saved
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {mockEnvironmentalImpact.co2SavedKg} kg
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
            <Trees className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Trees Equivalent
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {mockEnvironmentalImpact.treesEquivalent} trees
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Clean Air Score
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {mockEnvironmentalImpact.cleanAirScore}/100
            </div>
          </div>
        </div>
      </div>

      <button
        onClick={() => setActivePage('impact-tracker')}
        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-300 dark:hover:bg-teal-900/60 transition-colors"
      >
        Explore Impact Tracker
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </Card>
  );
};
