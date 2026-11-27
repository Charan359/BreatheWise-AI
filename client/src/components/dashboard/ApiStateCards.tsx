import React from 'react';
import { AlertTriangle, RefreshCw, ShieldAlert, WifiOff, MapPinOff } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { AirQualityApiError } from '../../types';

export const DashboardLoadingSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading air quality data">
      <div className="h-11 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
      <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        <div className="lg:col-span-4 h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        <div className="lg:col-span-4 h-56 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
        <div className="lg:col-span-4 h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
      </div>
    </div>
  );
};

interface ApiErrorStateProps {
  error: AirQualityApiError;
  onRetry: () => void;
  onResetCity?: () => void;
}

export const ApiErrorState: React.FC<ApiErrorStateProps> = ({ error, onRetry, onResetCity }) => {
  const Icon =
    error.code === 'NETWORK_ERROR'
      ? WifiOff
      : error.code === 'API_QUOTA_OR_PERMISSION'
      ? ShieldAlert
      : error.code === 'INVALID_COORDINATES' || error.code === 'NO_DATA'
      ? MapPinOff
      : AlertTriangle;

  const title =
    error.code === 'NETWORK_ERROR'
      ? 'Connection Error'
      : error.code === 'API_QUOTA_OR_PERMISSION'
      ? 'API Access or Quota Attention Needed'
      : error.code === 'INVALID_COORDINATES'
      ? 'Invalid Location Selected'
      : error.code === 'NO_DATA'
      ? 'No Air Quality Data Available'
      : 'Unable to Load Air Quality Data';

  return (
    <Card className="p-8 text-center max-w-xl mx-auto my-8 border-rose-200/80 dark:border-rose-900/50">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{error.message}</p>
      {error.details && (
        <p className="mt-1.5 text-xs text-slate-400 break-words">{error.details}</p>
      )}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={onRetry} variant="primary" size="md">
          <RefreshCw className="h-4 w-4" />
          Retry Request
        </Button>
        {onResetCity && (
          <Button onClick={onResetCity} variant="outline" size="md">
            Reset to Bengaluru
          </Button>
        )}
      </div>
    </Card>
  );
};
