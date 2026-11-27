import React, { useState } from 'react';
import { ArrowRight, Layers, MapPin, Minus, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { AirQualityIndex, LocationCoordinates } from '../../types';
import { getHeatmapTileUrl } from '../../services/airQualityApiService';
import { cn } from '../../utils/cn';

interface AqiMapCardProps {
  location: LocationCoordinates;
  primaryIndex: AirQualityIndex;
  heatmapAvailable: boolean;
  onViewFullMap?: () => void;
  compact?: boolean;
}

const MAP_LEGEND = [
  { label: 'Good', range: '(0-50)', color: '#10B981' },
  { label: 'Moderate', range: '(51-100)', color: '#F59E0B' },
  { label: 'Poor', range: '(101-200)', color: '#F97316' },
  { label: 'Very Poor', range: '(201-300)', color: '#EF4444' },
  { label: 'Severe', range: '(301+)', color: '#9333EA' },
];

function latLngToTile(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y };
}

export const AqiMapCard: React.FC<AqiMapCardProps> = ({
  location,
  primaryIndex,
  heatmapAvailable,
  onViewFullMap,
  compact = true,
}) => {
  const [zoom, setZoom] = useState<number>(compact ? 11 : 10);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(heatmapAvailable);

  const centerTile = latLngToTile(location.latitude, location.longitude, zoom);

  // 3x2 grid of OSM tiles around center tile
  const tileOffsets = [
    { dx: -1, dy: 0 },
    { dx: 0, dy: 0 },
    { dx: 1, dy: 0 },
  ];

  return (
    <Card className="p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white">AQI Map</h2>
          {heatmapAvailable && (
            <button
              onClick={() => setShowHeatmap((prev) => !prev)}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold border transition-colors',
                showHeatmap
                  ? 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800'
                  : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
              )}
              title="Toggle Google Air Quality Heatmap Overlay"
            >
              <Layers className="h-3 w-3" />
              Heatmap
            </button>
          )}
        </div>

        {onViewFullMap && (
          <button
            onClick={onViewFullMap}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400 transition-colors"
          >
            View Full Map
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className={cn('flex gap-3 items-stretch', compact ? 'h-48' : 'h-80')}>
        {/* Interactive Map Viewport */}
        <div className="relative flex-1 overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
          {/* OSM Base Map Tiles */}
          <div className="absolute inset-0 grid grid-cols-3 h-full w-full opacity-90 dark:opacity-75">
            {tileOffsets.map(({ dx, dy }) => {
              const tx = centerTile.x + dx;
              const ty = centerTile.y + dy;
              return (
                <div key={`${tx}-${ty}`} className="relative h-full w-full overflow-hidden">
                  <img
                    src={`https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`}
                    alt=""
                    className="h-full w-full object-cover select-none pointer-events-none"
                    loading="lazy"
                  />
                  {heatmapAvailable && showHeatmap && (
                    <img
                      src={getHeatmapTileUrl(zoom, tx, ty)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover opacity-55 select-none pointer-events-none"
                      loading="lazy"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Center Location Marker */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10">
            <div className="rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-center shadow-md">
              <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                {location.city}
              </div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                AQI: {primaryIndex.aqiDisplay}
              </div>
            </div>
            <div
              className="mt-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white shadow-md"
              style={{ backgroundColor: primaryIndex.color.hex || '#10B981' }}
            >
              <MapPin className="h-4 w-4 text-white" />
            </div>
          </div>

          {/* Zoom Controls */}
          <div className="absolute bottom-2.5 left-2.5 z-20 flex flex-col rounded-lg border border-slate-200 bg-white/95 shadow-sm dark:border-slate-700 dark:bg-slate-900/95 overflow-hidden">
            <button
              onClick={() => setZoom((z) => Math.min(z + 1, 14))}
              className="p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 border-b border-slate-200 dark:border-slate-700"
              aria-label="Zoom in"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(z - 1, 6))}
              className="p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Zoom out"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Coordinates / Attribution Tag */}
          <div className="absolute bottom-1.5 right-2 z-20 rounded bg-white/80 dark:bg-slate-900/80 px-1.5 py-0.5 text-[9px] text-slate-500">
            © OpenStreetMap {heatmapAvailable && showHeatmap ? '• Google AQ Tiles' : ''}
          </div>
        </div>

        {/* Right Scale Legend matching Phase 2 Reference */}
        <div className="hidden sm:flex flex-col justify-center gap-2 w-24 shrink-0 text-[11px]">
          {MAP_LEGEND.map((item) => (
            <div key={item.label} className="flex items-start gap-1.5">
              <span
                className="mt-1 h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <div className="leading-tight">
                <div className="font-semibold text-slate-800 dark:text-slate-200">{item.label}</div>
                <div className="text-[10px] text-slate-400">{item.range}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
