import React, { Suspense, lazy } from 'react';
import { useAppContext } from '../contexts/AppContext';

const OverviewPage = lazy(() =>
  import('../pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const AirQualityPage = lazy(() =>
  import('../pages/AirQualityPage').then((m) => ({ default: m.AirQualityPage }))
);
const AiAssistantPage = lazy(() =>
  import('../pages/AiAssistantPage').then((m) => ({ default: m.AiAssistantPage }))
);
const DailyPlannerPage = lazy(() =>
  import('../pages/DailyPlannerPage').then((m) => ({ default: m.DailyPlannerPage }))
);
const IndoorAirCoachPage = lazy(() =>
  import('../pages/IndoorAirCoachPage').then((m) => ({ default: m.IndoorAirCoachPage }))
);
const FamilySafetyPage = lazy(() =>
  import('../pages/FamilySafetyPage').then((m) => ({ default: m.FamilySafetyPage }))
);
const SmartCommutePage = lazy(() =>
  import('../pages/SmartCommutePage').then((m) => ({ default: m.SmartCommutePage }))
);
const ImpactTrackerPage = lazy(() =>
  import('../pages/ImpactTrackerPage').then((m) => ({ default: m.ImpactTrackerPage }))
);
const CommunityHubPage = lazy(() =>
  import('../pages/CommunityHubPage').then((m) => ({ default: m.CommunityHubPage }))
);
const AdvancedAnalyticsPage = lazy(() =>
  import('../pages/AdvancedAnalyticsPage').then((m) => ({ default: m.AdvancedAnalyticsPage }))
);
const AchievementsPage = lazy(() =>
  import('../pages/AchievementsPage').then((m) => ({ default: m.AchievementsPage }))
);
const SystemHealthPage = lazy(() =>
  import('../pages/SystemHealthPage').then((m) => ({ default: m.SystemHealthPage }))
);
const ReportsPage = lazy(() =>
  import('../pages/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const PageLoader: React.FC = () => (
  <div className="flex min-h-[260px] items-center justify-center">
    <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-3 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
        Loading module...
      </span>
    </div>
  </div>
);

export const AppRoutes: React.FC = () => {
  const { activePage } = useAppContext();

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'air-quality':
        return <AirQualityPage />;
      case 'ai-assistant':
        return <AiAssistantPage />;
      case 'daily-planner':
        return <DailyPlannerPage />;
      case 'indoor-coach':
        return <IndoorAirCoachPage />;
      case 'family-safety':
        return <FamilySafetyPage />;
      case 'smart-commute':
        return <SmartCommutePage />;
      case 'impact-tracker':
        return <ImpactTrackerPage />;
      case 'community-hub':
        return <CommunityHubPage />;
      case 'advanced-analytics':
        return <AdvancedAnalyticsPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'system-health':
        return <SystemHealthPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>;
};
