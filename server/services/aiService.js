import { getAIConfig } from '../config/aiConfig.js';
import { parseAIResponse } from '../utils/parseAIResponse.js';

export class AIServiceError extends Error {
  constructor(message, statusCode = 502, code = 'AI_SERVICE_ERROR') {
    super(message);
    this.name = 'AIServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

let customCaller = null;

/**
 * Allow tests to inject a deterministic mock AI caller without touching production logic.
 */
export function setCustomAICaller(fn) {
  customCaller = fn;
}

/**
 * Reusable OpenRouter chat completion service.
 * Enforces timeouts, structured JSON parsing, and retries on transient failures.
 */
export async function callAI({
  agentName = 'agent',
  systemPrompt,
  userPrompt,
  messages = null,
  temperature,
  maxTokens,
  expectJson = true,
  requiredKeys = [],
}) {
  if (typeof customCaller === 'function') {
    return customCaller({
      agentName,
      systemPrompt,
      userPrompt,
      messages,
      temperature,
      maxTokens,
      expectJson,
      requiredKeys,
    });
  }

  const config = getAIConfig();
  if (!config.apiKey || config.apiKey === 'your_openrouter_api_key') {
    throw new AIServiceError(
      'OPENROUTER_API_KEY is not configured. Please add a valid OpenRouter API key in server/.env.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  const chatMessages = messages
    ? [{ role: 'system', content: systemPrompt }, ...messages]
    : [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ];

  let useJsonMode = expectJson;
  let lastError = null;

  for (let attempt = 0; attempt <= config.maxRetries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

    try {
      const body = {
        model: config.model,
        messages:
          attempt > 0 && expectJson
            ? [
                ...chatMessages,
                {
                  role: 'user',
                  content:
                    'IMPORTANT: Respond strictly with a single valid JSON object matching the requested schema. Do not include markdown fences or extra text.',
                },
              ]
            : chatMessages,
        temperature: temperature ?? 0.35,
        max_tokens: maxTokens ?? 1800,
      };

      if (useJsonMode) {
        body.response_format = { type: 'json_object' };
      }

      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': config.siteUrl,
          'X-Title': config.appName,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        // Some models on OpenRouter reject response_format; disable it on retry
        if (response.status === 400 && useJsonMode && /response_format/i.test(errorText)) {
          useJsonMode = false;
          continue;
        }
        if (response.status === 401 || response.status === 403) {
          throw new AIServiceError(
            'OpenRouter rejected the API key. Verify OPENROUTER_API_KEY in server/.env.',
            401,
            'AI_AUTH_FAILED'
          );
        }
        if ([429, 502, 503, 504].includes(response.status) && attempt < config.maxRetries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
        throw new AIServiceError(
          `OpenRouter API error (${response.status}) in ${agentName}: ${errorText.slice(0, 220)}`,
          502,
          'AI_UPSTREAM_ERROR'
        );
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;

      if (!content) {
        throw new AIServiceError(`Empty completion returned by model for ${agentName}.`, 502, 'AI_EMPTY_RESPONSE');
      }

      if (!expectJson) {
        return { raw: content, data: content, model: data?.model || config.model };
      }

      const parsed = parseAIResponse(content, requiredKeys);
      return {
        raw: content,
        data: parsed,
        model: data?.model || config.model,
        usage: data?.usage || null,
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        lastError = new AIServiceError(
          `OpenRouter request timed out after ${config.timeoutMs}ms in ${agentName}.`,
          504,
          'AI_TIMEOUT'
        );
      } else if (error instanceof AIServiceError) {
        if (error.code === 'AI_AUTH_FAILED' || error.code === 'AI_NOT_CONFIGURED') {
          throw error;
        }
        lastError = error;
      } else {
        lastError = new AIServiceError(
          `Failed to process ${agentName} response: ${error.message}`,
          502,
          'AI_PARSE_OR_NETWORK_ERROR'
        );
      }

      if (attempt < config.maxRetries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }

  throw lastError || new AIServiceError(`AI call failed in ${agentName}.`, 502);
}

export default callAI;
