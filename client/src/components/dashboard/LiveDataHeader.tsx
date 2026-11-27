import React from 'react';
import { RefreshCw, Radio, Database, AlertCircle, Clock } from 'lucide-react';
import { AirQualityStatus } from '../../types';
import { formatFullTimestamp } from '../../services/airQualityApiService';
import { cn } from '../../utils/cn';

interface LiveDataHeaderProps {
  city: string;
  state?: string;
  status: AirQualityStatus;
  source: 'google-air-quality-api' | 'demonstration-dataset';
  lastUpdated: string;
  statusExplanation: string;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export const LiveDataHeader: React.FC<LiveDataHeaderProps> = ({
  city,
  state,
  status,
  source,
  lastUpdated,
  statusExplanation,
  isRefreshing,
  onRefresh,
}) => {
  const statusConfig: Record<
    AirQualityStatus,
    { label: string; badgeClass: string; dotClass: string; Icon: React.FC<{ className?: string }> }
  > = {
    live: {
      label: 'Live Air Quality Data',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      dotClass: 'bg-emerald-500 animate-pulse',
      Icon: Radio,
    },
    cached: {
      label: 'Cached Air Quality Data',
      badgeClass: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
      dotClass: 'bg-sky-500',
      Icon: Database,
    },
    demo: {
      label: 'Demonstration Data (API Key Not Configured)',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
      dotClass: 'bg-amber-500',
      Icon: Database,
    },
    unavailable: {
      label: 'Data Unavailable',
      badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
      dotClass: 'bg-rose-500',
      Icon: AlertCircle,
    },
  };

  const cfg = statusConfig[status];

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-2.5 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900/90"
      title={statusExplanation}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold',
            cfg.badgeClass
          )}
        >
          <span className={cn('h-2 w-2 rounded-full', cfg.dotClass)} />
          {cfg.label}
        </span>

        <span className="text-slate-500 dark:text-slate-400">
          Location:{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {city}
            {state ? `, ${state}` : ''}
          </strong>
        </span>

        <span className="hidden sm:inline text-slate-300 dark:text-slate-700">•</span>

        <span className="text-slate-500 dark:text-slate-400">
          Last Updated:{' '}
          <strong className="text-slate-700 dark:text-slate-200">
            {formatFullTimestamp(lastUpdated)}
          </strong>
        </span>

        <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          {source === 'google-air-quality-api' ? 'Source: Google Air Quality API' : 'Source: Demo Dataset'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          Updated hourly
        </span>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition-colors"
          aria-label="Refresh air quality data"
        >
          <RefreshCw className={cn('h-3.5 w-3.5 text-teal-600', isRefreshing && 'animate-spin')} />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>
    </div>
  );
};
