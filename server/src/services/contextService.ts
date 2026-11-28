import { LocationCoordinates } from '../types/airQuality';
import {
  GroundedAirContext,
  HouseholdMemberProfile,
  UserSchedulePreferences,
} from '../types/ai';
import { getCurrentAirQuality } from './airQualityService';
import { getForecastAirQuality } from './forecastService';
import { getHistoricalAirQuality } from './historyService';
import { getUserPreferences } from './aiStore';
import { BUILTIN_LOCATIONS } from './locationService';

export async function gatherGroundedContext(params: {
  location?: Partial<LocationCoordinates>;
  sessionId?: string;
  householdMembers?: HouseholdMemberProfile[];
  preferences?: Partial<UserSchedulePreferences>;
}): Promise<GroundedAirContext> {
  const sessionId = params.sessionId || 'default-session';
  const storedPrefs = await getUserPreferences(sessionId);

  const defaultLoc = BUILTIN_LOCATIONS[0];
  const requestedCity = params.location?.city || storedPrefs.preferredCity || defaultLoc.city;
  const matchedCity = BUILTIN_LOCATIONS.find(
    (l) => l.city.toLowerCase() === requestedCity.toLowerCase()
  );

  const location: LocationCoordinates = {
    city: params.location?.city || matchedCity?.city || defaultLoc.city,
    state: params.location?.state || matchedCity?.state || defaultLoc.state,
    country: params.location?.country || matchedCity?.country || 'India',
    latitude:
      typeof params.location?.latitude === 'number' && Number.isFinite(params.location.latitude)
        ? params.location.latitude
        : matchedCity?.latitude ?? defaultLoc.latitude,
    longitude:
      typeof params.location?.longitude === 'number' && Number.isFinite(params.location.longitude)
        ? params.location.longitude
        : matchedCity?.longitude ?? defaultLoc.longitude,
    formattedAddress:
      params.location?.formattedAddress ||
      matchedCity?.formattedAddress ||
      `${requestedCity}, India`,
  };

  const householdMembers =
    params.householdMembers && params.householdMembers.length > 0
      ? params.householdMembers
      : storedPrefs.householdMembers;

  const preferences: UserSchedulePreferences = {
    ...storedPrefs.schedule,
    ...(params.preferences || {}),
  };

  try {
    const [current, forecastRes, historyRes] = await Promise.all([
      getCurrentAirQuality(location),
      getForecastAirQuality(location, 24),
      getHistoricalAirQuality(location, 24),
    ]);

    return {
      location,
      airQualityAvailable: true,
      current,
      forecast24h: forecastRes.records || [],
      history24h: historyRes.records || [],
      householdMembers,
      preferences,
    };
  } catch (err: unknown) {
    return {
      location,
      airQualityAvailable: false,
      current: null,
      forecast24h: [],
      history24h: [],
      householdMembers,
      preferences,
      contextError: err instanceof Error ? err.message : 'Unable to retrieve air quality data from upstream service.',
    };
  }
}
