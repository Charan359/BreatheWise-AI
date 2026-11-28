import { GoogleGenAI } from '@google/genai';
import { getGeminiConfig } from '../config/geminiConfig';
import { getErrorMessage } from '../middleware/errorHandler';

interface GeminiRestResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export class GeminiServiceError extends Error {
  code: 'GEMINI_NOT_CONFIGURED' | 'GEMINI_TIMEOUT' | 'GEMINI_RATE_LIMITED' | 'GEMINI_INVALID_JSON' | 'GEMINI_API_ERROR';
  retryable: boolean;

  constructor(
    code: GeminiServiceError['code'],
    message: string,
    retryable = false
  ) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
    this.retryable = retryable;
  }
}

function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

async function callGeminiRestFallback<T>(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userPrompt: string,
  timeoutMs: number
): Promise<{ data: T; model: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini REST HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const json = (await res.json()) as GeminiRestResponse;
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text || !String(text).trim()) {
    throw new Error('Gemini REST returned empty text');
  }
  const parsed = JSON.parse(stripMarkdownJsonFence(String(text))) as T;
  return { data: parsed, model };
}

async function callGroqJson<T>(
  groqApiKey: string,
  systemInstruction: string,
  userPrompt: string,
  timeoutMs: number
): Promise<{ data: T; model: string }> {
  const model = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b';
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${groqApiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `${systemInstruction}\nRespond strictly with valid JSON.` },
        { role: 'user', content: userPrompt },
      ],
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Groq HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const json = (await res.json()) as GroqChatResponse;
  const text = json?.choices?.[0]?.message?.content;
  if (!text || !String(text).trim()) {
    throw new Error('Groq returned empty content');
  }
  const parsed = JSON.parse(stripMarkdownJsonFence(String(text))) as T;
  return { data: parsed, model: `groq:${model}` };
}

export async function generateGeminiJson<T>(
  systemInstruction: string,
  userPrompt: string
): Promise<{ data: T; model: string }> {
  const config = getGeminiConfig();
  const groqKey = process.env.GROQ_API_KEY?.trim();

  if (!config.apiKey && !groqKey) {
    throw new GeminiServiceError(
      'GEMINI_NOT_CONFIGURED',
      'GEMINI_API_KEY is not configured on the backend server.',
      false
    );
  }

  if (config.apiKey) {
    const ai = new GoogleGenAI({ apiKey: config.apiKey });
    let timeoutHandle: NodeJS.Timeout | undefined;

    try {
      const responsePromise = ai.models.generateContent({
        model: config.model,
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: config.temperature,
          responseMimeType: 'application/json',
        },
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(
            new GeminiServiceError(
              'GEMINI_TIMEOUT',
              `Gemini API request timed out after ${config.timeoutMs}ms.`,
              true
            )
          );
        }, config.timeoutMs);
      });

      const response = await Promise.race([responsePromise, timeoutPromise]);
      const text = response?.text;

      if (!text || !text.trim()) {
        throw new GeminiServiceError(
          'GEMINI_INVALID_JSON',
          'Gemini returned an empty response.',
          true
        );
      }

      const cleaned = stripMarkdownJsonFence(text);
      const parsed = JSON.parse(cleaned) as T;
      return { data: parsed, model: config.model };
    } catch (sdkErr: unknown) {
      // Try direct REST endpoint with X-goog-api-key header before falling back
      try {
        return await callGeminiRestFallback<T>(
          config.apiKey,
          config.model,
          systemInstruction,
          userPrompt,
          config.timeoutMs
        );
      } catch (restErr: unknown) {
        if (groqKey) {
          try {
            return await callGroqJson<T>(groqKey, systemInstruction, userPrompt, config.timeoutMs);
          } catch (groqErr: unknown) {
            console.warn('[AI] Groq fallback also failed:', getErrorMessage(groqErr, 'Groq error'));
          }
        }

        if (sdkErr instanceof GeminiServiceError) {
          throw sdkErr;
        }
        const msg = getErrorMessage(restErr, getErrorMessage(sdkErr, 'Unknown Gemini error'));
        if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit') || msg.includes('429')) {
          throw new GeminiServiceError(
            'GEMINI_RATE_LIMITED',
            'Gemini API rate limit or quota reached. Please wait a moment and retry.',
            true
          );
        }
        throw new GeminiServiceError('GEMINI_API_ERROR', `Gemini API error: ${msg}`, true);
      }
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }

  // Only GROQ_API_KEY configured
  return callGroqJson<T>(groqKey!, systemInstruction, userPrompt, config.timeoutMs);
}
