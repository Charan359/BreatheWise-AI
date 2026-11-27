import { AqiCategory } from '../types';

export function getAqiMeta(aqi: number): {
  category: AqiCategory;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  gaugeColor: string;
} {
  if (aqi <= 50) {
    return {
      category: 'Good',
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60',
      badgeText: 'text-emerald-700 dark:text-emerald-300',
      badgeBorder: 'border-emerald-200 dark:border-emerald-800',
      dotColor: '#10B981',
      gaugeColor: '#10B981',
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Moderate',
      badgeBg: 'bg-amber-50 dark:bg-amber-950/60',
      badgeText: 'text-amber-700 dark:text-amber-300',
      badgeBorder: 'border-amber-200 dark:border-amber-800',
      dotColor: '#F59E0B',
      gaugeColor: '#F59E0B',
    };
  }
  if (aqi <= 150) {
    return {
      category: 'Unhealthy for Sensitive Groups',
      badgeBg: 'bg-orange-50 dark:bg-orange-950/60',
      badgeText: 'text-orange-700 dark:text-orange-300',
      badgeBorder: 'border-orange-200 dark:border-orange-800',
      dotColor: '#F97316',
      gaugeColor: '#F97316',
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Unhealthy',
      badgeBg: 'bg-red-50 dark:bg-red-950/60',
      badgeText: 'text-red-700 dark:text-red-300',
      badgeBorder: 'border-red-200 dark:border-red-800',
      dotColor: '#EF4444',
      gaugeColor: '#EF4444',
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Very Unhealthy',
      badgeBg: 'bg-purple-50 dark:bg-purple-950/60',
      badgeText: 'text-purple-700 dark:text-purple-300',
      badgeBorder: 'border-purple-200 dark:border-purple-800',
      dotColor: '#A855F7',
      gaugeColor: '#A855F7',
    };
  }
  return {
    category: 'Hazardous',
    badgeBg: 'bg-rose-950',
    badgeText: 'text-rose-100',
    badgeBorder: 'border-rose-800',
    dotColor: '#991B1B',
    gaugeColor: '#991B1B',
  };
}
