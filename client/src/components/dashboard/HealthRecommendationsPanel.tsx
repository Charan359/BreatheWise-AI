import React from 'react';
import { Activity, Baby, Heart, HeartPulse, Shield, Users } from 'lucide-react';
import { Card } from '../ui/Card';
import { HealthRecommendation } from '../../types';

interface HealthRecommendationsPanelProps {
  recommendations: HealthRecommendation;
}

export const HealthRecommendationsPanel: React.FC<HealthRecommendationsPanelProps> = ({
  recommendations,
}) => {
  const groups = [
    {
      key: 'generalPopulation',
      label: 'General Population',
      text: recommendations.generalPopulation,
      Icon: Users,
      color: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    },
    {
      key: 'children',
      label: 'Children',
      text: recommendations.children,
      Icon: Baby,
      color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    },
    {
      key: 'elderly',
      label: 'Elderly People',
      text: recommendations.elderly,
      Icon: Shield,
      color: 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400',
    },
    {
      key: 'athletes',
      label: 'Athletes & Runners',
      text: recommendations.athletes,
      Icon: Activity,
      color: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    },
    {
      key: 'lungDiseasePopulation',
      label: 'Respiratory Sensitivity',
      text: recommendations.lungDiseasePopulation,
      Icon: HeartPulse,
      color: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    },
    {
      key: 'heartDiseasePopulation',
      label: 'Cardiovascular Sensitivity',
      text: recommendations.heartDiseasePopulation,
      Icon: Heart,
      color: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-400',
    },
  ].filter((g) => Boolean(g.text));

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
            Health Recommendations
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Targeted guidance by population group from Air Quality API data.
          </p>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-xl border border-slate-200/70 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
          No specific health recommendations were returned for this location.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {groups.map(({ key, label, text, Icon, color }) => (
            <div
              key={key}
              className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center gap-2.5 mb-2">
                <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-slate-900 dark:text-white">{label}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
