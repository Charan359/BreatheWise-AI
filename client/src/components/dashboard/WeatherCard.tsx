import React from 'react';
import { Droplets, Leaf, Sun, Wind } from 'lucide-react';
import { Card } from '../ui/Card';
import { WeatherData } from '../../types';

interface WeatherCardProps {
  weather: WeatherData;
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ weather }) => {
  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
          Weather &amp; Environment
        </h2>
        <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          Demo Weather
        </span>
      </div>

      <div className="my-4 grid grid-cols-1 sm:grid-cols-3 items-center gap-4">
        {/* Sun + Temp */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/50">
            <Sun className="h-7 w-7 text-amber-500" fill="#F59E0B" />
          </div>
          <div>
            <div className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {weather.temperature}°C
            </div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {weather.condition}
            </div>
          </div>
        </div>

        {/* Humidity & Wind */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
              <Droplets className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Humidity</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {weather.humidity}%
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400">
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Wind</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {weather.windSpeed} km/h
              </div>
            </div>
          </div>
        </div>

        {/* Outdoor Condition Box matching Phase 2 Reference */}
        <div className="rounded-xl bg-emerald-50/90 border border-emerald-200/70 p-3 text-center dark:bg-emerald-950/40 dark:border-emerald-800/60">
          <Leaf className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <div className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-200 leading-snug">
            Good conditions for outdoor activities!
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>
          UV Index: <strong className="text-slate-700 dark:text-slate-200">{weather.uvIndex}</strong>
        </span>
        <span>
          Visibility: <strong className="text-slate-700 dark:text-slate-200">{weather.visibility}</strong>
        </span>
      </div>
    </Card>
  );
};
