import React, { useState } from 'react';
import { MapPin, Minus, Navigation, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ComputedRouteResult } from '../../types';

interface CommuteRouteMapProps {
  route: ComputedRouteResult;
}

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

export const CommuteRouteMap: React.FC<CommuteRouteMapProps> = ({ route }) => {
  const [zoom, setZoom] = useState<number>(12);

  const midLat = (route.origin.latitude + route.destination.latitude) / 2;
  const midLng = (route.origin.longitude + route.destination.longitude) / 2;
  const centerTile = latLngToTile(midLat, midLng, zoom);

  const points =
    route.polylinePoints.length >= 2
      ? route.polylinePoints
      : [
          { lat: route.origin.latitude, lng: route.origin.longitude },
          { lat: route.destination.latitude, lng: route.destination.longitude },
        ];

  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats) - 0.015;
  const maxLat = Math.max(...lats) + 0.015;
  const minLng = Math.min(...lngs) - 0.015;
  const maxLng = Math.max(...lngs) + 0.015;

  const projectX = (lng: number) =>
    ((lng - minLng) / Math.max(0.001, maxLng - minLng)) * 280 + 20;
  const projectY = (lat: number) =>
    180 - ((lat - minLat) / Math.max(0.001, maxLat - minLat)) * 140 - 20;

  const svgPoints = points.map((p) => `${projectX(p.lng).toFixed(1)},${projectY(p.lat).toFixed(1)}`).join(' ');
  const startPt = points[0];
  const endPt = points[points.length - 1];

  return (
    <Card className="p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Navigation className="h-4 w-4 text-teal-600" />
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">
            Interactive Route Map
          </h2>
        </div>
        <Badge variant={route.isDemo ? 'warning' : 'success'}>
          {route.isDemo ? 'Demo Haversine Route' : 'Google Routes Live'}
        </Badge>
      </div>

      <div className="relative h-64 w-full overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        {/* OSM Base Tiles */}
        <div className="absolute inset-0 grid grid-cols-3 h-full w-full opacity-90 dark:opacity-75">
          {[-1, 0, 1].map((dx) => (
            <img
              key={dx}
              src={`https://tile.openstreetmap.org/${zoom}/${centerTile.x + dx}/${centerTile.y}.png`}
              alt="OpenStreetMap route backdrop"
              className="h-full w-full object-cover select-none pointer-events-none"
              loading="lazy"
            />
          ))}
        </div>

        {/* SVG Route Path Overlay */}
        <svg
          viewBox="0 0 320 200"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full pointer-events-none"
        >
          <polyline
            fill="none"
            stroke="#0F766E"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={svgPoints}
            opacity="0.9"
          />
          <polyline
            fill="none"
            stroke="#2DD4BF"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            points={svgPoints}
          />
          <circle
            cx={projectX(startPt.lng)}
            cy={projectY(startPt.lat)}
            r="6"
            fill="#0284C7"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <circle
            cx={projectX(endPt.lng)}
            cy={projectY(endPt.lat)}
            r="6"
            fill="#0D9488"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>

        {/* Origin / Destination Legend Pill */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm dark:bg-slate-900/90 dark:text-slate-100">
            <MapPin className="h-3 w-3 text-sky-600" />
            {route.origin.name}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-sm dark:bg-slate-900/90 dark:text-slate-100">
            <MapPin className="h-3 w-3 text-teal-600" />
            {route.destination.name}
          </span>
        </div>

        {/* Distance / Duration Overlay */}
        <div className="absolute bottom-3 left-3 rounded-xl bg-slate-900/85 px-3 py-1.5 text-xs text-white shadow-md backdrop-blur-sm">
          <strong>{route.distanceKm} km</strong> • ~{route.durationMin} min ({route.googleTravelMode})
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(15, z + 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-slate-700 shadow-sm hover:bg-white dark:bg-slate-900/90 dark:text-slate-200"
            aria-label="Zoom in map"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(9, z - 1))}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/95 text-slate-700 shadow-sm hover:bg-white dark:bg-slate-900/90 dark:text-slate-200"
            aria-label="Zoom out map"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
        {route.trafficStatus} • {route.statusExplanation}
      </p>
    </Card>
  );
};
