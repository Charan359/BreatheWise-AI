export interface GeminiRuntimeConfig {
  apiKey: string | undefined;
  model: string;
  timeoutMs: number;
  temperature: number;
}

export function getGeminiConfig(): GeminiRuntimeConfig {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || undefined;
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const timeoutMs = Number(process.env.GEMINI_TIMEOUT_MS || 20000);

  return {
    apiKey,
    model,
    timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 1000 ? timeoutMs : 20000,
    temperature: 0.4,
  };
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}
