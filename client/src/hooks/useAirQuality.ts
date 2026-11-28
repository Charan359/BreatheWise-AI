import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { getCityAirQuality, mockRecommendations } from '../services/mockDataService';
import {
  AirQualityClientException,
  fetchCurrentConditions,
  fetchForecastConditions,
  fetchHistoricalConditions,
} from '../services/airQualityApiService';
import {
  AirQualityApiError,
  AirQualityResponse,
  ForecastApiResponse,
  HistoryApiResponse,
} from '../types';

export function useAirQuality(historyHours = 24, forecastHours = 24) {
  const { selectedCity, selectedLocation } = useAppContext();

  const [current, setCurrent] = useState<AirQualityResponse | null>(null);
  const [forecast, setForecast] = useState<ForecastApiResponse | null>(null);
  const [history, setHistory] = useState<HistoryApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<AirQualityApiError | null>(null);

  const loadAll = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const [currRes, forecastRes, histRes] = await Promise.all([
          fetchCurrentConditions(selectedLocation, forceRefresh),
          fetchForecastConditions(selectedLocation, forecastHours, forceRefresh),
          fetchHistoricalConditions(selectedLocation, historyHours, forceRefresh),
        ]);
        setCurrent(currRes);
        setForecast(forecastRes);
        setHistory(histRes);
      } catch (err: unknown) {
        if (err instanceof AirQualityClientException) {
          setError(err.apiError);
        } else {
          setError({
            code: 'NETWORK_ERROR',
            message: err instanceof Error ? err.message : 'Failed to load air quality data.',
            retryable: true,
          });
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedLocation, historyHours, forecastHours]
  );

  useEffect(() => {
    loadAll(false);
  }, [loadAll]);

  // Legacy/Phase 1 weather & secondary page helper
  const airQuality = useMemo(() => {
    const base = getCityAirQuality(selectedCity);
    if (!current) return base;
    return {
      ...base,
      city: current.location.city,
      state: current.location.state || base.state,
      aqi: current.primaryIndex.aqi,
      isDemoData: current.isDemo,
    };
  }, [selectedCity, current]);

  return {
    current,
    forecast,
    history,
    loading,
    isRefreshing,
    error,
    refresh: () => loadAll(true),
    airQuality,
    recommendations: mockRecommendations,
  };
}
