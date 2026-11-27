import mongoose from 'mongoose';
import { CommuteHistory } from '../models/CommuteHistory';
import {
  calculateEmissionsEstimate,
  EmissionsEstimate,
  isValidTransportMode,
  TransportModeId,
} from './emissionsService';
import {
  computeCommuteRoute,
  ComputedRouteResult,
  resolvePlacePoint,
  RoutePoint,
} from './routeService';

export interface PlannedCommuteOption {
  route: ComputedRouteResult;
  emissions: EmissionsEstimate;
  recommended: boolean;
  exposureLevel: 'Low' | 'Moderate' | 'Elevated';
}

const DEFAULT_ORIGIN: RoutePoint = {
  name: 'Indiranagar, Bengaluru',
  latitude: 12.9784,
  longitude: 77.6408,
};

const DEFAULT_DESTINATION: RoutePoint = {
  name: 'Whitefield Tech Park, Bengaluru',
  latitude: 12.9698,
  longitude: 77.75,
};

const memCommuteHistory: Array<{
  userId: string;
  origin: string;
  destination: string;
  travelMode: string;
  distanceKm: number;
  estimatedDurationMin: number;
  estimatedEmissionsKg: number;
  source: string;
  createdAt: string;
}> = [];

function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

function classifyExposure(mode: TransportModeId, outdoorAqi: number | null): 'Low' | 'Moderate' | 'Elevated' {
  const enclosed = mode === 'metro_transit' || mode === 'ev_cab' || mode === 'carpool' || mode === 'car_petrol';
  if (outdoorAqi === null) return enclosed ? 'Low' : 'Moderate';
  if (outdoorAqi > 150) return enclosed ? 'Moderate' : 'Elevated';
  if (outdoorAqi > 90) return enclosed ? 'Low' : 'Moderate';
  return 'Low';
}

async function saveCommuteHistoryRecord(params: {
  userId: string;
  route: ComputedRouteResult;
  emissions: EmissionsEstimate;
}) {
  const entry = {
    userId: params.userId,
    origin: params.route.origin.name,
    destination: params.route.destination.name,
    travelMode: params.route.travelMode,
    distanceKm: params.route.distanceKm,
    estimatedDurationMin: params.route.durationMin,
    estimatedEmissionsKg: params.emissions.estimatedCO2eKg,
    source: params.route.source,
    createdAt: new Date().toISOString(),
  };

  if (isMongoConnected()) {
    await CommuteHistory.create(entry);
  } else {
    memCommuteHistory.unshift(entry);
    if (memCommuteHistory.length > 50) memCommuteHistory.pop();
  }
}

export async function planSingleCommute(params: {
  userId?: string;
  origin: string | Partial<RoutePoint>;
  destination: string | Partial<RoutePoint>;
  travelMode?: string;
  outdoorAqi?: number | null;
}): Promise<PlannedCommuteOption> {
  const mode: TransportModeId = isValidTransportMode(params.travelMode)
    ? params.travelMode
    : 'metro_transit';

  const [originPt, destPt] = await Promise.all([
    resolvePlacePoint(params.origin, DEFAULT_ORIGIN),
    resolvePlacePoint(params.destination, DEFAULT_DESTINATION),
  ]);

  const route = await computeCommuteRoute({
    origin: originPt,
    destination: destPt,
    travelMode: mode,
  });

  const emissions = calculateEmissionsEstimate(mode, route.distanceKm);

  await saveCommuteHistoryRecord({
    userId: params.userId || 'default-session',
    route,
    emissions,
  });

  return {
    route,
    emissions,
    recommended: mode !== 'car_petrol',
    exposureLevel: classifyExposure(mode, params.outdoorAqi ?? null),
  };
}

export async function compareAllCommuteModes(params: {
  origin: string | Partial<RoutePoint>;
  destination: string | Partial<RoutePoint>;
  outdoorAqi?: number | null;
}): Promise<{
  origin: RoutePoint;
  destination: RoutePoint;
  options: PlannedCommuteOption[];
}> {
  const [originPt, destPt] = await Promise.all([
    resolvePlacePoint(params.origin, DEFAULT_ORIGIN),
    resolvePlacePoint(params.destination, DEFAULT_DESTINATION),
  ]);

  const modesToCompare: TransportModeId[] = [
    'metro_transit',
    'ev_cab',
    'carpool',
    'cycling',
    'walking',
    'car_petrol',
  ];

  const routes = await Promise.all(
    modesToCompare.map((mode) =>
      computeCommuteRoute({
        origin: originPt,
        destination: destPt,
        travelMode: mode,
      })
    )
  );

  const highAqi = (params.outdoorAqi ?? 0) > 120;

  const options: PlannedCommuteOption[] = routes.map((route) => {
    const emissions = calculateEmissionsEstimate(route.travelMode, route.distanceKm);
    const recommended = highAqi
      ? route.travelMode === 'metro_transit' || route.travelMode === 'ev_cab'
      : route.travelMode === 'metro_transit' ||
        (route.travelMode === 'cycling' && route.distanceKm <= 10);

    return {
      route,
      emissions,
      recommended,
      exposureLevel: classifyExposure(route.travelMode, params.outdoorAqi ?? null),
    };
  });

  return {
    origin: originPt,
    destination: destPt,
    options,
  };
}
