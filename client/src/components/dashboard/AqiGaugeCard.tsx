import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Card } from '../ui/Card';
import { AirQualityResponse } from '../../types';
import { useAppContext } from '../../contexts/AppContext';

interface AqiGaugeCardProps {
  current: AirQualityResponse;
  onViewDetails?: () => void;
}

export const AqiGaugeCard: React.FC<AqiGaugeCardProps> = ({ current, onViewDetails }) => {
  const { setActivePage } = useAppContext();
  const { primaryIndex, location, healthRecommendations } = current;

  // Map AQI (0..300 for NAQI, 0..100 for UAQI) to angle (-90..+90)
  const scaleMax = primaryIndex.code === 'uaqi' ? 100 : 300;
  const clampedAqi = Math.min(Math.max(primaryIndex.aqi, 0), scaleMax);
  const angleDeg = -90 + (clampedAqi / scaleMax) * 180;

  const summaryText =
    healthRecommendations.generalPopulation ||
    'Sensitive people should limit prolonged outdoor exposure.';

  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 h-full">
        {/* Left: Semi-Circular Gauge + Centered AQI + Category Pill */}
        <div className="flex flex-col items-center justify-center shrink-0">
          <div className="relative w-44">
            <svg
              viewBox="0 0 180 105"
              className="w-full h-auto overflow-visible"
              aria-label={`AQI Gauge showing ${primaryIndex.aqiDisplay}`}
            >
              <path
                d="M 20 90 A 70 70 0 0 1 40.5 40.5"
                fill="none"
                stroke="#10B981"
                strokeWidth="13"
                strokeLinecap="round"
              />
              <path
                d="M 45 36.5 A 70 70 0 0 1 87 20.1"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="13"
              />
              <path
                d="M 93 20.1 A 70 70 0 0 1 135 36.5"
                fill="none"
                stroke="#F97316"
                strokeWidth="13"
              />
              <path
                d="M 139.5 40.5 A 70 70 0 0 1 160 90"
                fill="none"
                stroke="#EF4444"
                strokeWidth="13"
                strokeLinecap="round"
              />
              {/* Needle */}
              <g transform={`translate(90, 90) rotate(${angleDeg})`}>
                <polygon points="-3,0 0,-54 3,0" fill="#0F172A" className="dark:fill-slate-100" />
                <circle cx="0" cy="0" r="5" fill="#0F172A" className="dark:fill-slate-100" />
              </g>
            </svg>

            <div className="mt-1 text-center">
              <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                {primaryIndex.aqiDisplay}
              </div>
              <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                {primaryIndex.displayName}
              </div>
            </div>
          </div>

          <span
            className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold text-white shadow-sm"
            style={{ backgroundColor: primaryIndex.color.hex || '#F59E0B' }}
          >
            {primaryIndex.category}
          </span>

          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-teal-600" />
            <span>
              {location.city}
              {location.state ? `, ${location.state}` : ''}
            </span>
          </div>
        </div>

        {/* Right: Category Summary & View Details CTA */}
        <div className="flex flex-1 flex-col justify-between text-center sm:text-left h-full py-1">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
              Air Quality is{' '}
              <span style={{ color: primaryIndex.color.hex || '#D97706' }}>
                {primaryIndex.category}
              </span>
            </h2>
            {primaryIndex.dominantPollutant && (
              <div className="mt-1.5 inline-block rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Dominant Pollutant: {primaryIndex.dominantPollutant.toUpperCase()}
              </div>
            )}
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-4">
              {summaryText}
            </p>
          </div>

          <div className="mt-4">
            <button
              onClick={() => (onViewDetails ? onViewDetails() : setActivePage('air-quality'))}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B1A2E] hover:bg-[#132944] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
};
