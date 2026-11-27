export interface EnvValidationSummary {
  nodeEnv: string;
  port: number;
  clientUrl: string;
  mongoConfigured: boolean;
  googleAirQualityConfigured: boolean;
  googleMapsConfigured: boolean;
  googleRoutesConfigured: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
}

/**
 * Validates environment configuration on startup and logs integration readiness
 * without ever printing secret API keys or connection strings.
 */
export function validateEnv(): EnvValidationSummary {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = Number(process.env.PORT) || 5000;
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

  const summary: EnvValidationSummary = {
    nodeEnv,
    port,
    clientUrl,
    mongoConfigured: Boolean(process.env.MONGODB_URI?.trim()),
    googleAirQualityConfigured: Boolean(process.env.GOOGLE_AIR_QUALITY_API_KEY?.trim()),
    googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
    googleRoutesConfigured: Boolean(
      (process.env.GOOGLE_ROUTES_API_KEY || process.env.GOOGLE_MAPS_API_KEY)?.trim()
    ),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  };

  console.info(
    `[Env] Mode=${summary.nodeEnv} | Port=${summary.port} | CORS=${summary.clientUrl}`
  );
  console.info(
    `[Env] Integrations: MongoDB=${summary.mongoConfigured ? 'configured' : 'in-memory fallback'} | ` +
      `AirQuality=${summary.googleAirQualityConfigured ? 'configured' : 'demo'} | ` +
      `Routes=${summary.googleRoutesConfigured ? 'configured' : 'demo'} | ` +
      `Gemini=${summary.geminiConfigured ? `configured (${summary.geminiModel})` : 'fallback'}`
  );

  return summary;
}
