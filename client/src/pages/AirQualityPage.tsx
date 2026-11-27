import React, { useState } from 'react';
import { Calendar, Clock, Compass, Layers, Wind } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { AQI_SCALE_LEGEND } from '../constants';
import { useAirQuality } from '../hooks/useAirQuality';
import { useAppContext } from '../contexts/AppContext';
import { LiveDataHeader } from '../components/dashboard/LiveDataHeader';
import { AqiGaugeCard } from '../components/dashboard/AqiGaugeCard';
import { PollutantLevelsCard } from '../components/dashboard/PollutantLevelsCard';
import { AqiMapCard } from '../components/dashboard/AqiMapCard';
import { AqiTrendChart } from '../components/dashboard/AqiTrendChart';
import { HealthRecommendationsPanel } from '../components/dashboard/HealthRecommendationsPanel';
import {
  ApiErrorState,
  DashboardLoadingSkeleton,
} from '../components/dashboard/ApiStateCards';
import { formatHourlyTimestamp } from '../services/airQualityApiService';
import { cn } from '../utils/cn';

type AirQualityTab = 'current' | 'history' | 'forecast';

export const AirQualityPage: React.FC = () => {
  const { setSelectedCity } = useAppContext();
  const [activeTab, setActiveTab] = useState<AirQualityTab>('current');
  const [historyHours, setHistoryHours] = useState<number>(24);
  const [forecastHours, setForecastHours] = useState<number>(24);

  const {
    current,
    forecast,
    history,
    loading,
    isRefreshing,
    error,
    refresh,
  } = useAirQuality(historyHours, forecastHours);

  if (loading && !current) {
    return <DashboardLoadingSkeleton />;
  }

  if (error && !current) {
    return (
      <ApiErrorState
        error={error}
        onRetry={refresh}
        onResetCity={() => setSelectedCity('Bengaluru')}
      />
    );
  }

  if (!current) return null;

  const dominantCode = current.primaryIndex.dominantPollutant?.toLowerCase();
  const dominantPollutantObj = current.pollutants.find((p) => p.code === dominantCode);

  return (
    <div className="space-y-4">
      <LiveDataHeader
        city={current.location.city}
        state={current.location.state}
        status={current.status}
        source={current.source}
        lastUpdated={current.dateTime}
        statusExplanation={current.statusExplanation}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />

      {/* Title & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Air Quality Intelligence — {current.location.city}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Current conditions, historical hourly trends (up to 30 days), and forecasts (up to 96 hours).
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          {(
            [
              { id: 'current', label: 'Current Conditions', Icon: Wind },
              { id: 'history', label: 'Historical', Icon: Calendar },
              { id: 'forecast', label: 'Forecast', Icon: Clock },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                activeTab === id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* CURRENT CONDITIONS TAB */}
      {activeTab === 'current' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5">
              <AqiGaugeCard current={current} />
            </div>
            <div className="lg:col-span-7">
              <PollutantLevelsCard pollutants={current.pollutants} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7">
              <AqiMapCard
                location={current.location}
                primaryIndex={current.primaryIndex}
                heatmapAvailable={current.heatmapAvailable}
                compact={false}
              />
            </div>

            {/* Dominant Pollutant & Index Analysis */}
            <Card className="lg:col-span-5 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Compass className="h-4 w-4 text-teal-600" />
                  <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
                    Dominant Pollutant &amp; Index Analysis
                  </h2>
                </div>

                {dominantPollutantObj ? (
                  <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {dominantPollutantObj.fullName} ({dominantPollutantObj.displayName})
                      </span>
                      <Badge variant="warning">
                        {dominantPollutantObj.available && dominantPollutantObj.concentration !== null
                          ? `${dominantPollutantObj.concentration} ${dominantPollutantObj.unit}`
                          : 'Unavailable'}
                      </Badge>
                    </div>
                    {dominantPollutantObj.additionalInfo?.sources && (
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                        <strong>Common Sources:</strong> {dominantPollutantObj.additionalInfo.sources}
                      </p>
                    )}
                    {dominantPollutantObj.additionalInfo?.effects && (
                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <strong>Health Effects:</strong> {dominantPollutantObj.additionalInfo.effects}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Dominant pollutant details unavailable for this reading.
                  </p>
                )}

                {/* Reported Indexes (Local NAQI vs Universal AQI) */}
                <div className="mt-4">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    <Layers className="h-3.5 w-3.5 text-teal-600" />
                    Available AQI Indexes
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {current.indexes.map((idx) => (
                      <div
                        key={idx.code}
                        className="rounded-xl border border-slate-200/70 px-3 py-2.5 dark:border-slate-800"
                      >
                        <div className="text-[11px] font-medium text-slate-500">{idx.displayName}</div>
                        <div className="mt-0.5 flex items-center justify-between">
                          <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                            {idx.aqiDisplay}
                          </span>
                          <span
                            className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{ backgroundColor: idx.color.hex }}
                          >
                            {idx.category}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <HealthRecommendationsPanel recommendations={current.healthRecommendations} />

          {/* AQI Scale Reference */}
          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white mb-3">
              AQI Health Categories &amp; Scale
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {AQI_SCALE_LEGEND.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', item.bg)}>
                      {item.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {item.range}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* HISTORICAL TAB */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Select Historical Time Range (Up to 30 Days):
            </span>
            <div className="flex gap-2">
              {[
                { label: '24 Hours', hours: 24 },
                { label: '7 Days', hours: 168 },
                { label: '14 Days', hours: 336 },
                { label: '30 Days', hours: 720 },
              ].map((opt) => (
                <button
                  key={opt.hours}
                  onClick={() => setHistoryHours(opt.hours)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    historyHours === opt.hours
                      ? 'bg-teal-600 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <AqiTrendChart
            history={history?.records || []}
            forecast={[]}
            currentAqi={current.primaryIndex.aqi}
            currentDateTime={current.dateTime}
            title={`Historical Hourly AQI — Last ${historyHours} Hours`}
          />

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white mb-3">
              Recent Historical Readings ({history?.records.length || 0} hourly records)
            </h2>
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 pr-4">Index</th>
                    <th className="py-2 pr-4">AQI</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2">Dominant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(history?.records || []).slice(-24).reverse().map((rec, i) => (
                    <tr key={i}>
                      <td className="py-2 pr-4 font-medium text-slate-700 dark:text-slate-300">
                        {formatHourlyTimestamp(rec.dateTime, true)}
                      </td>
                      <td className="py-2 pr-4 text-slate-500">{rec.primaryIndex.displayName}</td>
                      <td className="py-2 pr-4 font-bold text-slate-900 dark:text-white">
                        {rec.primaryIndex.aqiDisplay}
                      </td>
                      <td className="py-2 pr-4">
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: rec.primaryIndex.color.hex }}
                        >
                          {rec.primaryIndex.category}
                        </span>
                      </td>
                      <td className="py-2 text-slate-500 uppercase">
                        {rec.primaryIndex.dominantPollutant || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* FORECAST TAB */}
      {activeTab === 'forecast' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Select Forecast Horizon (Up to 96 Hours):
            </span>
            <div className="flex gap-2">
              {[
                { label: '24 Hours', hours: 24 },
                { label: '48 Hours', hours: 48 },
                { label: '96 Hours', hours: 96 },
              ].map((opt) => (
                <button
                  key={opt.hours}
                  onClick={() => setForecastHours(opt.hours)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    forecastHours === opt.hours
                      ? 'bg-teal-600 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-300'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <AqiTrendChart
            history={[]}
            forecast={forecast?.records || []}
            currentAqi={current.primaryIndex.aqi}
            currentDateTime={current.dateTime}
            title={`Hourly AQI Forecast — Next ${forecastHours} Hours`}
          />

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white mb-3">
              Upcoming Hourly Forecast ({forecast?.records.length || 0} hours)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {(forecast?.records || []).slice(0, 24).map((rec, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-3 text-center dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="text-[11px] font-medium text-slate-500">
                    {formatHourlyTimestamp(rec.dateTime, true)}
                  </div>
                  <div className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
                    {rec.primaryIndex.aqiDisplay}
                  </div>
                  <span
                    className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: rec.primaryIndex.color.hex }}
                  >
                    {rec.primaryIndex.category}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
