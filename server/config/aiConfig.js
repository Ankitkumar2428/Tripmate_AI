import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized AI model and gateway configuration.
 * Primary provider: Google Gemini API (GEMINI_API_KEY / GEMINI_MODEL).
 * Optional fallback provider: OpenRouter (OPENROUTER_API_KEY / OPENROUTER_MODEL).
 * All AI requests originate exclusively from the backend using these settings.
 */
export function getAIConfig() {
  const timeoutParsed = Number.parseInt(
    process.env.AI_TIMEOUT_MS || process.env.OPENROUTER_TIMEOUT_MS || '45000',
    10
  );

  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const openrouterApiKey = process.env.OPENROUTER_API_KEY?.trim() || '';
  const explicitProvider = process.env.AI_PROVIDER?.trim().toLowerCase();

  let provider = 'gemini';
  if (explicitProvider === 'openrouter' || explicitProvider === 'gemini') {
    provider = explicitProvider;
  } else if (!geminiApiKey && openrouterApiKey && openrouterApiKey !== 'your_openrouter_api_key') {
    provider = 'openrouter';
  }

  const geminiModel = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const openrouterModel = process.env.OPENROUTER_MODEL?.trim() || 'google/gemini-2.0-flash-001';

  const isGemini = provider === 'gemini';
  const apiKey = isGemini ? geminiApiKey : openrouterApiKey;
  const model = isGemini ? geminiModel : openrouterModel;

  return {
    provider,
    apiKey,
    model,
    geminiBaseUrl: (
      process.env.GEMINI_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com/v1beta'
    ).replace(/\/+$/, ''),
    baseUrl: (process.env.OPENROUTER_BASE_URL?.trim() || 'https://openrouter.ai/api/v1').replace(/\/+$/, ''),
    timeoutMs: Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 45000,
    maxRetries: 2,
    appName: process.env.OPENROUTER_APP_NAME?.trim() || 'TripMate AI',
    siteUrl: process.env.OPENROUTER_SITE_URL?.trim() || 'http://localhost:5173',
    agentTemperatures: {
      destination: 0.45,
      weather: 0.2,
      itinerary: 0.35,
      budget: 0.2,
      accommodation: 0.35,
      assistant: 0.45,
      orchestrator: 0.2,
    },
    agentMaxTokens: {
      destination: 2200,
      weather: 1000,
      itinerary: 3500,
      budget: 1800,
      accommodation: 2200,
      assistant: 2400,
      orchestrator: 1600,
    },
  };
}

export default getAIConfig;
