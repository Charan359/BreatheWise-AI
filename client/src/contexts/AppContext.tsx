import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  FamilyMember,
  HouseholdMemberInput,
  LocationCoordinates,
  NotificationItem,
  PageRoute,
  UserProfile,
  UserSchedulePreferences,
} from '../types';
import { mockFamilyMembers, mockNotifications, mockUserProfile } from '../services/mockDataService';
import { DEFAULT_LOCATION } from '../services/airQualityApiService';

interface AppContextValue {
  activePage: PageRoute;
  setActivePage: (page: PageRoute) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  selectedLocation: LocationCoordinates;
  setSelectedLocation: (location: LocationCoordinates) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markAllNotificationsRead: () => void;
  userProfile: UserProfile;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  familyMembers: FamilyMember[];
  setFamilyMembers: React.Dispatch<React.SetStateAction<FamilyMember[]>>;
  householdAiProfile: HouseholdMemberInput[];
  schedulePreferences: UserSchedulePreferences;
  updateSchedulePreferences: (updates: Partial<UserSchedulePreferences>) => void;
}

const CITY_COORD_FALLBACK: Record<string, LocationCoordinates> = {
  Bengaluru: { city: 'Bengaluru', state: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  Delhi: { city: 'Delhi', state: 'Delhi NCR', country: 'India', latitude: 28.6139, longitude: 77.209 },
  Mumbai: { city: 'Mumbai', state: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  Chennai: { city: 'Chennai', state: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
  Hyderabad: { city: 'Hyderabad', state: 'Telangana', country: 'India', latitude: 17.385, longitude: 78.4867 },
  Pune: { city: 'Pune', state: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
};

const DEFAULT_SCHEDULE_PREFS: UserSchedulePreferences = {
  wakeTime: '06:30',
  workSchedule: '09:00 - 18:00',
  outdoorPreference: 'Morning Walk/Run',
  travelPreference: 'Public Transit / Metro',
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePage, setActivePage] = useState<PageRoute>('overview');
  const [selectedLocation, setSelectedLocationState] = useState<LocationCoordinates>(DEFAULT_LOCATION);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(mockNotifications);
  const [userProfile, setUserProfile] = useState<UserProfile>(mockUserProfile);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(mockFamilyMembers);
  const [schedulePreferences, setSchedulePreferences] =
    useState<UserSchedulePreferences>(DEFAULT_SCHEDULE_PREFS);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setUserProfile((prev) => ({ ...prev, ...updates }));
  };

  const updateSchedulePreferences = (updates: Partial<UserSchedulePreferences>) => {
    setSchedulePreferences((prev) => ({ ...prev, ...updates }));
  };

  const setSelectedLocation = (location: LocationCoordinates) => {
    setSelectedLocationState(location);
    setUserProfile((prev) => ({ ...prev, city: location.city }));
  };

  const handleSetCity = (city: string) => {
    const fallback = CITY_COORD_FALLBACK[city] || {
      city,
      country: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
    };
    setSelectedLocation(fallback);
  };

  const householdAiProfile: HouseholdMemberInput[] = familyMembers.map((m) => ({
    name: m.name,
    ageGroup: m.age < 18 ? 'Child' : m.age >= 60 ? 'Senior' : 'Adult',
    sensitivityLevel: m.sensitivityLevel,
    hasRespiratorySensitivity: m.conditions.some(
      (c) =>
        c.toLowerCase().includes('asthma') ||
        c.toLowerCase().includes('respiratory') ||
        c.toLowerCase().includes('sensitivity')
    ),
  }));

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        selectedCity: selectedLocation.city,
        setSelectedCity: handleSetCity,
        selectedLocation,
        setSelectedLocation,
        theme,
        toggleTheme,
        searchQuery,
        setSearchQuery,
        mobileMenuOpen,
        setMobileMenuOpen,
        notifications,
        unreadCount,
        markAllNotificationsRead,
        userProfile,
        updateUserProfile,
        familyMembers,
        setFamilyMembers,
        householdAiProfile,
        schedulePreferences,
        updateSchedulePreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return ctx;
}
