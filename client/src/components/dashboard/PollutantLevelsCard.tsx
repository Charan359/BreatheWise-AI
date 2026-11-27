import React from 'react';
import { Card } from '../ui/Card';
import { Pollutant } from '../../types';

interface PollutantLevelsCardProps {
  pollutants: Pollutant[];
}

const POLLUTANT_COLORS: Record<string, string> = {
  pm25: '#3B82F6',
  pm10: '#10B981',
  no2: '#8B5CF6',
  o3: '#F59E0B',
  co: '#06B6D4',
  so2: '#22C55E',
};

export const PollutantLevelsCard: React.FC<PollutantLevelsCardProps> = ({ pollutants }) => {
  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
          Pollutant Levels
        </h2>
        <span className="text-[11px] text-slate-400">Hourly concentrations</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {pollutants.map((item) => {
          const accent = POLLUTANT_COLORS[item.code] || '#0D9488';
          return (
            <div
              key={item.code}
              className="relative overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {item.displayName}
              </div>

              {item.available && item.concentration !== null ? (
                <div className="mt-1 flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: accent }}
                  />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.concentration}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {item.unit}
                  </span>
                </div>
              ) : (
                <div className="mt-1 text-xs font-medium text-slate-400 italic">
                  Unavailable
                </div>
              )}

              {/* Subtle decorative sparkline wave matching Phase 2 reference */}
              <svg
                viewBox="0 0 80 14"
                className="mt-2 h-3 w-full opacity-55"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M0 10 Q 15 4, 30 9 T 60 6 T 80 8"
                  fill="none"
                  stroke={item.available ? accent : '#94A3B8'}
                  strokeWidth="1.6"
                />
              </svg>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
