import { Router, Request, Response } from 'express';
import { getCurrentAirQuality } from '../services/airQualityService';
import { getForecastAirQuality } from '../services/forecastService';
import { getHistoricalAirQuality } from '../services/historyService';
import { resolveLocationFromParams, searchLocations } from '../services/locationService';
import { GoogleAirQualityApiError } from '../services/googleAirQualityHelper';
import { validateCoordinates, validateDateRange, validateHours } from '../utils/validation';
import { rateLimit } from '../middleware/rateLimit';

const router = Router();

router.use(rateLimit(90, 60_000));

function handleRouteError(res: Response, err: unknown): void {
  if (err instanceof GoogleAirQualityApiError) {
    res.status(err.statusCode).json(err.payload);
    return;
  }
  res.status(500).json({
    code: 'UPSTREAM_ERROR',
    message: 'Unexpected server error while processing air quality request.',
    retryable: true,
  });
}

/**
 * GET /api/air-quality/health
 * Reports backend status and whether Google Air Quality API credentials are configured.
 * Never exposes secret API keys.
 */
router.get('/health', (_req: Request, res: Response) => {
  const hasAirQualityKey = Boolean(process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim());
  const hasMapsKey = Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());

  res.json({
    status: 'ok',
    service: 'BreatheWise AI Air Quality Service',
    mode: hasAirQualityKey ? 'live-google-api' : 'demonstration',
    googleAirQualityConfigured: hasAirQualityKey,
    googleMapsGeocodingConfigured: hasMapsKey || hasAirQualityKey,
    heatmapTilesSupported: hasAirQualityKey,
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /api/air-quality/locations?q=
 * Resolves city or area names to coordinates.
 */
router.get('/locations', async (req: Request, res: Response) => {
  try {
    const query = String(req.query.q || '');
    const result = await searchLocations(query);
    res.json(result);
  } catch (err) {
    handleRouteError(res, err);
  }
});

/**
 * GET /api/air-quality/current?lat=&lng=&city=&state=&refresh=
 */
router.get('/current', async (req: Request, res: Response) => {
  const coordCheck = validateCoordinates(req.query.lat, req.query.lng);
  if (!coordCheck.valid || !coordCheck.data) {
    res.status(400).json({
      code: 'INVALID_COORDINATES',
      message: coordCheck.error,
      retryable: false,
    });
    return;
  }

  try {
    const location = resolveLocationFromParams(
      coordCheck.data.lat,
      coordCheck.data.lng,
      req.query.city ? String(req.query.city) : undefined,
      req.query.state ? String(req.query.state) : undefined
    );
    const forceRefresh = req.query.refresh === 'true';
    const data = await getCurrentAirQuality(location, forceRefresh);
    res.json(data);
  } catch (err) {
    handleRouteError(res, err);
  }
});

/**
 * GET /api/air-quality/forecast?lat=&lng=&hours=&city=&state=&refresh=
 */
router.get('/forecast', async (req: Request, res: Response) => {
  const coordCheck = validateCoordinates(req.query.lat, req.query.lng);
  if (!coordCheck.valid || !coordCheck.data) {
    res.status(400).json({
      code: 'INVALID_COORDINATES',
      message: coordCheck.error,
      retryable: false,
    });
    return;
  }

  const hoursCheck = validateHours(req.query.hours, 24, 96);
  if (!hoursCheck.valid || !hoursCheck.data) {
    res.status(400).json({
      code: 'INVALID_PARAMETERS',
      message: hoursCheck.error,
      retryable: false,
    });
    return;
  }

  try {
    const location = resolveLocationFromParams(
      coordCheck.data.lat,
      coordCheck.data.lng,
      req.query.city ? String(req.query.city) : undefined,
      req.query.state ? String(req.query.state) : undefined
    );
    const forceRefresh = req.query.refresh === 'true';
    const data = await getForecastAirQuality(location, hoursCheck.data, forceRefresh);
    res.json(data);
  } catch (err) {
    handleRouteError(res, err);
  }
});

/**
 * GET /api/air-quality/history?lat=&lng=&hours=&startTime=&endTime=&city=&state=&refresh=
 */
router.get('/history', async (req: Request, res: Response) => {
  const coordCheck = validateCoordinates(req.query.lat, req.query.lng);
  if (!coordCheck.valid || !coordCheck.data) {
    res.status(400).json({
      code: 'INVALID_COORDINATES',
      message: coordCheck.error,
      retryable: false,
    });
    return;
  }

  const hoursCheck = validateHours(req.query.hours, 24, 720);
  if (!hoursCheck.valid || !hoursCheck.data) {
    res.status(400).json({
      code: 'INVALID_PARAMETERS',
      message: hoursCheck.error,
      retryable: false,
    });
    return;
  }

  const rangeCheck = validateDateRange(req.query.startTime, req.query.endTime);
  if (!rangeCheck.valid) {
    res.status(400).json({
      code: 'INVALID_PARAMETERS',
      message: rangeCheck.error,
      retryable: false,
    });
    return;
  }

  try {
    const location = resolveLocationFromParams(
      coordCheck.data.lat,
      coordCheck.data.lng,
      req.query.city ? String(req.query.city) : undefined,
      req.query.state ? String(req.query.state) : undefined
    );
    const forceRefresh = req.query.refresh === 'true';
    const data = await getHistoricalAirQuality(
      location,
      hoursCheck.data,
      rangeCheck.data?.startTime,
      rangeCheck.data?.endTime,
      forceRefresh
    );
    res.json(data);
  } catch (err) {
    handleRouteError(res, err);
  }
});

/**
 * GET /api/air-quality/heatmap/:z/:x/:y
 * Proxies Google Air Quality API Heatmap Tiles securely without exposing the API key to the browser.
 */
router.get('/heatmap/:z/:x/:y', async (req: Request, res: Response) => {
  const apiKey = process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      code: 'API_QUOTA_OR_PERMISSION',
      message: 'Heatmap tiles require GOOGLE_AIR_QUALITY_API_KEY on the backend.',
      retryable: false,
    });
    return;
  }

  const z = Number(req.params.z);
  const x = Number(req.params.x);
  const y = Number(req.params.y);

  if (!Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 0 || z > 16) {
    res.status(400).json({
      code: 'INVALID_PARAMETERS',
      message: 'Invalid map tile coordinates.',
      retryable: false,
    });
    return;
  }

  try {
    const tileUrl = `https://airquality.googleapis.com/v1/mapTypes/UAQI_RED_GREEN/heatmapTiles/${z}/${x}/${y}?key=${encodeURIComponent(
      apiKey
    )}`;
    const upstream = await fetch(tileUrl);
    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.send(buffer);
  } catch {
    res.status(502).end();
  }
});

export default router;
