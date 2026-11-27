import React from 'react';
import { useAirQuality } from '../hooks/useAirQuality';
import { useAppContext } from '../contexts/AppContext';
import { LiveDataHeader } from '../components/dashboard/LiveDataHeader';
import { WelcomeBanner } from '../components/dashboard/WelcomeBanner';
import { AqiGaugeCard } from '../components/dashboard/AqiGaugeCard';
import { PollutantLevelsCard } from '../components/dashboard/PollutantLevelsCard';
import { AqiMapCard } from '../components/dashboard/AqiMapCard';
import { AqiTrendChart } from '../components/dashboard/AqiTrendChart';
import { WeatherCard } from '../components/dashboard/WeatherCard';
import { RecommendationsCard } from '../components/dashboard/RecommendationsCard';
import { AiAssistantCard } from '../components/dashboard/AiAssistantCard';
import { ImpactCompactCard } from '../components/dashboard/ImpactCompactCard';
import {
  ApiErrorState,
  DashboardLoadingSkeleton,
} from '../components/dashboard/ApiStateCards';

export const OverviewPage: React.FC = () => {
  const { setActivePage, setSelectedCity } = useAppContext();
  const {
    current,
    forecast,
    history,
    loading,
    isRefreshing,
    error,
    refresh,
    airQuality,
    recommendations,
  } = useAirQuality(24, 24);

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

  if (!current) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Live / Cached / Demo Data Status Header */}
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

      {/* Banner */}
      <WelcomeBanner city={current.location.city} />

      {/* Row 1: AQI Gauge | Pollutant Levels | AQI Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4">
          <AqiGaugeCard
            current={current}
            onViewDetails={() => setActivePage('air-quality')}
          />
        </div>
        <div className="lg:col-span-4">
          <PollutantLevelsCard pollutants={current.pollutants} />
        </div>
        <div className="lg:col-span-4">
          <AqiMapCard
            location={current.location}
            primaryIndex={current.primaryIndex}
            heatmapAvailable={current.heatmapAvailable}
            onViewFullMap={() => setActivePage('air-quality')}
            compact
          />
        </div>
      </div>

      {/* Row 2: Historical + Forecast AQI Trend | Weather & Environment */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7">
          <AqiTrendChart
            history={history?.records || []}
            forecast={forecast?.records || []}
            currentAqi={current.primaryIndex.aqi}
            currentDateTime={current.dateTime}
            title="AQI Trend - Last 24 Hours & Forecast"
          />
        </div>
        <div className="lg:col-span-5">
          <WeatherCard weather={airQuality.weather} />
        </div>
      </div>

      {/* Row 3: Today's Recommendations | BreatheWise AI Assistant | Your Environment & Impact */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4">
          <RecommendationsCard recommendations={recommendations} />
        </div>
        <div className="lg:col-span-4">
          <AiAssistantCard airQuality={airQuality} />
        </div>
        <div className="lg:col-span-4">
          <ImpactCompactCard city={current.location.city} />
        </div>
      </div>
    </div>
  );
};
