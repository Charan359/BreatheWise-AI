import { LocationCoordinates } from '../types/airQuality';

export const BUILTIN_LOCATIONS: LocationCoordinates[] = [
  {
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    latitude: 12.9716,
    longitude: 77.5946,
    formattedAddress: 'Bengaluru, Karnataka, India',
  },
  {
    city: 'Delhi',
    state: 'Delhi NCR',
    country: 'India',
    latitude: 28.6139,
    longitude: 77.209,
    formattedAddress: 'New Delhi, Delhi, India',
  },
  {
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    latitude: 19.076,
    longitude: 72.8777,
    formattedAddress: 'Mumbai, Maharashtra, India',
  },
  {
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 13.0827,
    longitude: 80.2707,
    formattedAddress: 'Chennai, Tamil Nadu, India',
  },
  {
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    latitude: 17.385,
    longitude: 78.4867,
    formattedAddress: 'Hyderabad, Telangana, India',
  },
  {
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    latitude: 18.5204,
    longitude: 73.8567,
    formattedAddress: 'Pune, Maharashtra, India',
  },
  {
    city: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    latitude: 22.5726,
    longitude: 88.3639,
    formattedAddress: 'Kolkata, West Bengal, India',
  },
  {
    city: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
    latitude: 26.9124,
    longitude: 75.7873,
    formattedAddress: 'Jaipur, Rajasthan, India',
  },
  {
    city: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    latitude: 23.0225,
    longitude: 72.5714,
    formattedAddress: 'Ahmedabad, Gujarat, India',
  },
  {
    city: 'Kochi',
    state: 'Kerala',
    country: 'India',
    latitude: 9.9312,
    longitude: 76.2673,
    formattedAddress: 'Kochi, Kerala, India',
  },
];

export async function searchLocations(query: string): Promise<{
  results: LocationCoordinates[];
  source: 'google-geocoding-api' | 'directory';
}> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { results: BUILTIN_LOCATIONS, source: 'directory' };
  }

  const mapsKey = process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim();

  if (mapsKey) {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
        trimmed
      )}&key=${encodeURIComponent(mapsKey)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (res.ok) {
        interface GoogleGeocodeResponse {
          status?: string;
          results?: Array<{
            formatted_address?: string;
            address_components?: Array<{ long_name?: string; types?: string[] }>;
            geometry?: { location?: { lat?: number; lng?: number } };
          }>;
        }
        const json = (await res.json()) as GoogleGeocodeResponse;
        if (json.status === 'OK' && Array.isArray(json.results) && json.results.length > 0) {
          const mapped: LocationCoordinates[] = json.results.slice(0, 5).map((r) => {
            const comps = r.address_components || [];
            const locality =
              comps.find((c) => c.types?.includes('locality'))?.long_name ||
              comps.find((c) => c.types?.includes('administrative_area_level_2'))?.long_name ||
              trimmed;
            const state = comps.find((c) => c.types?.includes('administrative_area_level_1'))?.long_name;
            const country = comps.find((c) => c.types?.includes('country'))?.long_name;

            return {
              city: locality,
              state,
              country,
              latitude: Number(r.geometry?.location?.lat),
              longitude: Number(r.geometry?.location?.lng),
              formattedAddress: r.formatted_address,
            };
          });
          return { results: mapped, source: 'google-geocoding-api' };
        }
      }
    } catch {
      // Fall back to directory search if geocoding is unavailable
    }
  }

  const lower = trimmed.toLowerCase();
  const filtered = BUILTIN_LOCATIONS.filter(
    (loc) =>
      loc.city.toLowerCase().includes(lower) ||
      (loc.state && loc.state.toLowerCase().includes(lower)) ||
      (loc.formattedAddress && loc.formattedAddress.toLowerCase().includes(lower))
  );

  return { results: filtered, source: 'directory' };
}

export function resolveLocationFromParams(lat: number, lng: number, city?: string, state?: string): LocationCoordinates {
  const matched = BUILTIN_LOCATIONS.find(
    (loc) => Math.abs(loc.latitude - lat) < 0.05 && Math.abs(loc.longitude - lng) < 0.05
  );

  if (matched && !city) {
    return matched;
  }

  return {
    latitude: lat,
    longitude: lng,
    city: city || matched?.city || `${lat.toFixed(2)}, ${lng.toFixed(2)}`,
    state: state || matched?.state,
    country: matched?.country || 'India',
    formattedAddress: matched?.formattedAddress || `${city || 'Selected Location'}`,
  };
}
