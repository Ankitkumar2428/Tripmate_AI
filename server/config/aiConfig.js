import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized OpenRouter AI model and gateway configuration.
 * All AI requests originate exclusively from the backend using these settings.
 */
export function getAIConfig() {
  const timeoutParsed = Number.parseInt(process.env.OPENROUTER_TIMEOUT_MS || '45000', 10);

  return {
    apiKey: process.env.OPENROUTER_API_KEY?.trim() || '',
    model: process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini',
    baseUrl: (process.env.OPENROUTER_BASE_URL?.trim() || 'https://openrouter.ai/api/v1').replace(/\/+$/, ''),
    timeoutMs: Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 45000,
    maxRetries: 2,
    appName: process.env.OPENROUTER_APP_NAME?.trim() || 'TripMate AI',
    siteUrl: process.env.OPENROUTER_SITE_URL?.trim() || 'http://localhost:5173',
    agentTemperatures: {
      destination: 0.45,
      itinerary: 0.35,
      budget: 0.2,
      accommodation: 0.35,
      assistant: 0.45,
      orchestrator: 0.2,
    },
    agentMaxTokens: {
      destination: 1600,
      itinerary: 2600,
      budget: 1400,
      accommodation: 1600,
      assistant: 1800,
      orchestrator: 1400,
    },
  };
}

export default getAIConfig;
