import React, { useState } from 'react';
import { Bell, Check, Cpu, Moon, Shield, Sun } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SUPPORTED_CITIES } from '../constants';
import { useAppContext } from '../contexts/AppContext';

export const SettingsPage: React.FC = () => {
  const { userProfile, updateUserProfile, selectedCity, setSelectedCity, theme, toggleTheme } =
    useAppContext();
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, AQI alert thresholds, theme, and upcoming Phase 2 integrations.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Shield className="h-4 w-4 text-teal-600" />
            Profile &amp; Location Preferences
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={userProfile.name}
                onChange={(e) => updateUserProfile({ name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Primary City
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SUPPORTED_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}, {c.state}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Bell className="h-4 w-4 text-teal-600" />
            Alert Thresholds &amp; Appearance
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                AQI Alert Threshold ({userProfile.aqiAlertThreshold} AQI)
              </label>
              <input
                type="range"
                min={50}
                max={200}
                step={10}
                value={userProfile.aqiAlertThreshold}
                onChange={(e) => updateUserProfile({ aqiAlertThreshold: Number(e.target.value) })}
                className="w-full accent-teal-600"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Interface Theme ({theme === 'light' ? 'Light' : 'Dark'})
              </span>
              <Button type="button" variant="outline" size="sm" onClick={toggleTheme}>
                {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                Switch
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" variant="primary" size="md">
              {saved ? (
                <>
                  <Check className="h-4 w-4" /> Saved
                </>
              ) : (
                'Save Preferences'
              )}
            </Button>
          </div>
        </Card>
      </form>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Cpu className="h-4 w-4 text-teal-600" />
            Phase 2 Integrations (Coming Soon)
          </div>
          <Badge variant="outline">Phase 1 Demo Mode</Badge>
        </div>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Live Gemini AI Assistant, real-time AQICN/OpenWeather feeds, and MongoDB user persistence are
          architected in the backend and will be activated in Phase 2.
        </p>
      </Card>
    </div>
  );
};
