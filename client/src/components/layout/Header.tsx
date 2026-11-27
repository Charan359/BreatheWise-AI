import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Menu,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import { SUPPORTED_CITIES } from '../../constants';
import { useAppContext } from '../../contexts/AppContext';
import { searchCityLocations } from '../../services/airQualityApiService';
import { LocationCoordinates } from '../../types';
import { cn } from '../../utils/cn';

export const Header: React.FC = () => {
  const {
    selectedCity,
    setSelectedCity,
    setSelectedLocation,
    theme,
    toggleTheme,
    searchQuery,
    setSearchQuery,
    setMobileMenuOpen,
    notifications,
    unreadCount,
    markAllNotificationsRead,
    userProfile,
    setActivePage,
  } = useAppContext();

  const [cityOpen, setCityOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<LocationCoordinates[]>([]);
  const [searching, setSearching] = useState(false);

  const cityRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(event.target as Node)) setCityOpen(false);
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchCityLocations(searchQuery);
        if (active) setSearchResults(res.results);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, searchOpen]);

  const handleSelectSearchResult = (loc: LocationCoordinates) => {
    setSelectedLocation(loc);
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
      {/* Left: Mobile Menu + City Selector + Location Search */}
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* City Selector Dropdown */}
        <div className="relative" ref={cityRef}>
          <button
            onClick={() => setCityOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors"
            aria-label="Select city"
          >
            <MapPin className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="truncate max-w-[100px] sm:max-w-none">{selectedCity}</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {cityOpen && (
            <div className="absolute left-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
              <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick Select City
              </div>
              {SUPPORTED_CITIES.map((city) => (
                <button
                  key={city.name}
                  onClick={() => {
                    setSelectedCity(city.name);
                    setCityOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors',
                    selectedCity === city.name
                      ? 'bg-teal-50 font-semibold text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800'
                  )}
                >
                  <div>
                    <div className="leading-tight">{city.name}</div>
                    <div className="text-[11px] text-slate-400">{city.state}</div>
                  </div>
                  {selectedCity === city.name && <Check className="h-4 w-4 text-teal-600" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Location Search Input */}
        <div className="relative hidden sm:flex flex-1 max-w-md items-center" ref={searchRef}>
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search city or area..."
            className="w-full rounded-xl border border-slate-200/90 bg-slate-50/80 py-1.5 pl-10 pr-8 text-sm text-slate-700 placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:placeholder:text-slate-500"
          />
          {searching && <Loader2 className="absolute right-3 h-3.5 w-3.5 animate-spin text-teal-600" />}

          {searchOpen && (
            <div className="absolute left-0 top-full mt-2 w-full rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Locations
              </div>
              {searchResults.length === 0 && !searching ? (
                <div className="px-3 py-3 text-xs text-slate-500">
                  No matching locations found. Try another city name.
                </div>
              ) : (
                searchResults.map((loc, idx) => (
                  <button
                    key={`${loc.city}-${idx}`}
                    onClick={() => handleSelectSearchResult(loc)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <div className="truncate">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{loc.city}</span>
                        {loc.state && (
                          <span className="text-slate-400"> — {loc.state}</span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                      {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Notifications, Theme Toggle, Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-teal-600 hover:text-teal-700 dark:text-teal-400"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="mt-2 space-y-2 max-h-72 overflow-y-auto">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-xl p-2.5 text-xs transition-colors',
                      item.unread
                        ? 'bg-teal-50/70 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900/50'
                        : 'bg-slate-50/60 dark:bg-slate-800/50'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-amber-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-400 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle theme"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
        </button>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="User profile menu"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-teal-600 text-xs font-bold text-white shadow-sm">
              {userProfile.initials}
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-500 hidden sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{userProfile.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{userProfile.email}</p>
              </div>
              <div className="mt-1.5 space-y-0.5">
                <button
                  onClick={() => {
                    setActivePage('family-safety');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ShieldCheck className="h-4 w-4 text-teal-600" />
                  Family Safety Profile
                </button>
                <button
                  onClick={() => {
                    setActivePage('settings');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Settings className="h-4 w-4 text-slate-500" />
                  Account &amp; Preferences
                </button>
                <div className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-slate-400">
                  <User className="h-4 w-4" />
                  Role: {userProfile.role}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
