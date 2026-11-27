import React from 'react';
import { AlertCircle, ArrowRight, Car, Home, Shield, Wind } from 'lucide-react';
import { Card } from '../ui/Card';
import { Recommendation } from '../../types';
import { useAppContext } from '../../contexts/AppContext';
import { cn } from '../../utils/cn';

interface RecommendationsCardProps {
  recommendations: Recommendation[];
}

export const RecommendationsCard: React.FC<RecommendationsCardProps> = ({ recommendations }) => {
  const { setActivePage } = useAppContext();

  const renderIcon = (icon: Recommendation['icon'], priority: Recommendation['priority']) => {
    const colorClass =
      priority === 'High'
        ? 'bg-orange-100 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400'
        : priority === 'Medium'
        ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400';

    const IconComponent =
      icon === 'alert'
        ? AlertCircle
        : icon === 'home'
        ? Home
        : icon === 'car'
        ? Car
        : icon === 'shield'
        ? Shield
        : Wind;

    return (
      <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', colorClass)}>
        <IconComponent className="h-4 w-4" />
      </div>
    );
  };

  const priorityBadge = (priority: Recommendation['priority']) => {
    const styles =
      priority === 'High'
        ? 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
        : priority === 'Medium'
        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';

    return (
      <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold', styles)}>
        {priority}
      </span>
    );
  };

  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
          Today&apos;s Recommendations
        </h2>
        <button
          onClick={() => setActivePage('daily-planner')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 transition-colors"
        >
          View All
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-2.5">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/40 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              {renderIcon(rec.icon, rec.priority)}
              <span className="text-[13px] font-medium text-slate-700 dark:text-slate-200 truncate sm:whitespace-normal">
                {rec.title}
              </span>
            </div>
            {priorityBadge(rec.priority)}
          </div>
        ))}
      </div>
    </Card>
  );
};
