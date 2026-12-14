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

function isPlaceholderKey(key) {
  return !key || key === 'your_gemini_api_key' || key === 'your_openrouter_api_key';
}

async function requestGemini({
  config,
  agentName,
  systemPrompt,
  chatMessages,
  temperature,
  maxTokens,
  expectJson,
  attempt,
  signal,
}) {
  const contents = chatMessages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    }));

  if (attempt > 0 && expectJson) {
    contents.push({
      role: 'user',
      parts: [
        {
          text: 'IMPORTANT: Respond strictly with a single valid JSON object matching the requested schema. Do not include markdown fences or extra text.',
        },
      ],
    });
  }

  const body = {
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents,
    generationConfig: {
      temperature: temperature ?? 0.35,
      maxOutputTokens: maxTokens ?? 2200,
      ...(expectJson ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(config.model)}:generateContent`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': config.apiKey,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    if (response.status === 401 || response.status === 403 || /API_KEY_INVALID|API key not valid/i.test(errorText)) {
      throw new AIServiceError(
        'Gemini API rejected the API key. Verify GEMINI_API_KEY in server/.env.',
        401,
        'AI_AUTH_FAILED'
      );
    }
    const err = new AIServiceError(
      `Gemini API error (${response.status}) in ${agentName}: ${errorText.slice(0, 220)}`,
      502,
      'AI_UPSTREAM_ERROR'
    );
    err.httpStatus = response.status;
    err.rawErrorText = errorText;
    throw err;
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  const content = Array.isArray(parts) ? parts.map((p) => p.text || '').join('') : '';

  if (!content) {
    throw new AIServiceError(`Empty completion returned by Gemini for ${agentName}.`, 502, 'AI_EMPTY_RESPONSE');
  }

  return {
    content,
    model: config.model,
    usage: data?.usageMetadata || null,
  };
}

async function requestOpenRouter({
  config,
  agentName,
  chatMessages,
  temperature,
  maxTokens,
  useJsonMode,
  expectJson,
  attempt,
  signal,
}) {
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
    signal,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    if (response.status === 401 || response.status === 403) {
      throw new AIServiceError(
        'OpenRouter rejected the API key. Verify OPENROUTER_API_KEY in server/.env.',
        401,
        'AI_AUTH_FAILED'
      );
    }
    const err = new AIServiceError(
      `OpenRouter API error (${response.status}) in ${agentName}: ${errorText.slice(0, 220)}`,
      502,
      'AI_UPSTREAM_ERROR'
    );
    err.httpStatus = response.status;
    err.rawErrorText = errorText;
    throw err;
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;

  if (!content) {
    throw new AIServiceError(`Empty completion returned by model for ${agentName}.`, 502, 'AI_EMPTY_RESPONSE');
  }

  return {
    content,
    model: data?.model || config.model,
    usage: data?.usage || null,
  };
}

/**
 * Reusable AI completion service supporting Google Gemini API (default) and OpenRouter.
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
  if (isPlaceholderKey(config.apiKey)) {
    const requiredVar = config.provider === 'openrouter' ? 'OPENROUTER_API_KEY' : 'GEMINI_API_KEY';
    throw new AIServiceError(
      `${requiredVar} is not configured. Please add a valid API key in server/.env.`,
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
      const result =
        config.provider === 'gemini'
          ? await requestGemini({
              config,
              agentName,
              systemPrompt,
              chatMessages,
              temperature,
              maxTokens,
              expectJson: useJsonMode,
              attempt,
              signal: controller.signal,
            })
          : await requestOpenRouter({
              config,
              agentName,
              chatMessages,
              temperature,
              maxTokens,
              useJsonMode,
              expectJson,
              attempt,
              signal: controller.signal,
            });

      clearTimeout(timeoutId);

      if (!expectJson) {
        return { raw: result.content, data: result.content, model: result.model };
      }

      const parsed = parseAIResponse(result.content, requiredKeys);
      return {
        raw: result.content,
        data: parsed,
        model: result.model,
        usage: result.usage,
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        lastError = new AIServiceError(
          `${config.provider === 'gemini' ? 'Gemini' : 'OpenRouter'} request timed out after ${
            config.timeoutMs
          }ms in ${agentName}.`,
          504,
          'AI_TIMEOUT'
        );
      } else if (error instanceof AIServiceError) {
        if (error.code === 'AI_AUTH_FAILED' || error.code === 'AI_NOT_CONFIGURED') {
          throw error;
        }
        if (
          error.httpStatus === 400 &&
          useJsonMode &&
          /response_format|responseMimeType/i.test(error.rawErrorText || '')
        ) {
          useJsonMode = false;
          continue;
        }
        lastError = error;
        if ([429, 500, 502, 503, 504].includes(error.httpStatus) && attempt < config.maxRetries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
          continue;
        }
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
