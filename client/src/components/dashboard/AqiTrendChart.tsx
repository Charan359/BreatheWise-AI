import React, { useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../ui/Card';
import { ForecastRecord, HistoricalRecord } from '../../types';
import { formatHourlyTimestamp } from '../../services/airQualityApiService';

interface AqiTrendChartProps {
  history: HistoricalRecord[];
  forecast: ForecastRecord[];
  currentAqi: number;
  currentDateTime: string;
  title?: string;
}

interface CombinedPoint {
  timeLabel: string;
  fullTime: string;
  historicalAqi: number | null;
  forecastAqi: number | null;
}

export const AqiTrendChart: React.FC<AqiTrendChartProps> = ({
  history,
  forecast,
  currentAqi,
  currentDateTime,
  title = 'AQI Trend - Historical & Forecast',
}) => {
  const chartData = useMemo<CombinedPoint[]>(() => {
    const points: CombinedPoint[] = [];

    // Sample history if very large (>48 points) for clean chart rendering
    const histStep = history.length > 48 ? Math.ceil(history.length / 48) : 1;
    history.forEach((h, idx) => {
      if (idx % histStep === 0 || idx === history.length - 1) {
        points.push({
          timeLabel: formatHourlyTimestamp(h.dateTime, history.length > 36),
          fullTime: formatHourlyTimestamp(h.dateTime, true),
          historicalAqi: h.primaryIndex.aqi,
          forecastAqi: null,
        });
      }
    });

    // Current pivot point connects historical solid line to dashed forecast line
    points.push({
      timeLabel: 'Now',
      fullTime: formatHourlyTimestamp(currentDateTime, true),
      historicalAqi: currentAqi,
      forecastAqi: currentAqi,
    });

    const foreStep = forecast.length > 48 ? Math.ceil(forecast.length / 48) : 1;
    forecast.forEach((f, idx) => {
      if (idx % foreStep === 0 || idx === forecast.length - 1) {
        points.push({
          timeLabel: formatHourlyTimestamp(f.dateTime, forecast.length > 36),
          fullTime: formatHourlyTimestamp(f.dateTime, true),
          historicalAqi: null,
          forecastAqi: f.primaryIndex.aqi,
        });
      }
    });

    return points;
  }, [history, forecast, currentAqi, currentDateTime]);

  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">{title}</h2>
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
            Historical / Current
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-dashed border-sky-500" />
            Forecast
          </span>
        </div>
      </div>

      <div className="h-56 w-full">
        {chartData.length <= 1 ? (
          <div className="flex h-full items-center justify-center text-xs text-slate-400">
            No historical or forecast trend points available for this location.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="aqiHistGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0D9488" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:opacity-20" />
              <XAxis
                dataKey="timeLabel"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                minTickGap={22}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                domain={[0, 'dataMax + 25']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15,23,42,0.08)',
                }}
                labelFormatter={(_label, payload) => payload?.[0]?.payload?.fullTime || ''}
              />
              <Area
                type="monotone"
                dataKey="historicalAqi"
                name="Historical / Current AQI"
                stroke="#0D9488"
                strokeWidth={2.5}
                fill="url(#aqiHistGradient)"
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecastAqi"
                name="Forecast AQI"
                stroke="#0284C7"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={false}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};
