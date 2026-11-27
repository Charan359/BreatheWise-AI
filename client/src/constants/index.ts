import { PageRoute } from '../types';

export interface NavItemConfig {
  id: PageRoute;
  label: string;
  iconName:
    | 'LayoutDashboard'
    | 'Wind'
    | 'Sparkles'
    | 'CalendarClock'
    | 'Home'
    | 'Users'
    | 'Car'
    | 'Target'
    | 'Globe'
    | 'BarChart3'
    | 'Trophy'
    | 'ShieldCheck'
    | 'FileText'
    | 'Settings';
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', iconName: 'LayoutDashboard' },
  { id: 'air-quality', label: 'Air Quality', iconName: 'Wind' },
  { id: 'ai-assistant', label: 'AI Assistant', iconName: 'Sparkles' },
  { id: 'daily-planner', label: 'AI Daily Planner', iconName: 'CalendarClock' },
  { id: 'indoor-coach', label: 'Indoor Air Coach', iconName: 'Home' },
  { id: 'family-safety', label: 'Family Safety', iconName: 'Users' },
  { id: 'smart-commute', label: 'Smart Commute', iconName: 'Car' },
  { id: 'impact-tracker', label: 'Impact Tracker', iconName: 'Target' },
  { id: 'community-hub', label: 'Community Hub', iconName: 'Globe' },
  { id: 'advanced-analytics', label: 'Advanced Analytics', iconName: 'BarChart3' },
  { id: 'achievements', label: 'Achievements', iconName: 'Trophy' },
  { id: 'system-health', label: 'Security & Health', iconName: 'ShieldCheck' },
  { id: 'reports', label: 'Reports', iconName: 'FileText' },
  { id: 'settings', label: 'Settings', iconName: 'Settings' },
];

export const SUPPORTED_CITIES = [
  { name: 'Bengaluru', state: 'Karnataka' },
  { name: 'Delhi', state: 'Delhi NCR' },
  { name: 'Mumbai', state: 'Maharashtra' },
  { name: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Hyderabad', state: 'Telangana' },
  { name: 'Pune', state: 'Maharashtra' },
];

export const AI_QUICK_PROMPTS = [
  'How to improve indoor air?',
  'Best time for outdoor run?',
  'Why is AQI high?',
];

export const AQI_SCALE_LEGEND = [
  { label: 'Good', range: '0 - 50', color: '#10B981', bg: 'bg-emerald-100 text-emerald-800', desc: 'Minimal impact. Ideal for outdoor activities.' },
  { label: 'Moderate', range: '51 - 100', color: '#F59E0B', bg: 'bg-amber-100 text-amber-800', desc: 'Acceptable; sensitive individuals should limit prolonged exertion.' },
  { label: 'Sensitive', range: '101 - 150', color: '#F97316', bg: 'bg-orange-100 text-orange-800', desc: 'Children, seniors, and asthmatics should reduce outdoor activity.' },
  { label: 'Unhealthy', range: '151 - 200', color: '#EF4444', bg: 'bg-red-100 text-red-800', desc: 'Everyone may experience health effects; wear N95 masks outdoors.' },
  { label: 'Very Unhealthy', range: '201 - 300', color: '#A855F7', bg: 'bg-purple-100 text-purple-800', desc: 'Health alert: avoid outdoor physical exertion.' },
  { label: 'Hazardous', range: '301+', color: '#991B1B', bg: 'bg-rose-950 text-rose-100', desc: 'Emergency conditions: stay indoors with air purification.' },
];
