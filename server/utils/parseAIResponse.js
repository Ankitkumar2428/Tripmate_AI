/**
 * Extract and validate JSON output from LLM responses.
 * Handles markdown code fences, leading/trailing commentary, and validates required keys.
 */
export function parseAIResponse(rawText, requiredKeys = []) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI agent returned an empty response.');
  }

  let cleaned = rawText.trim();

  // Strip ```json ... ``` or ``` ... ``` fences if present
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  // Locate outermost JSON object or array
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let startIdx = -1;
  let endChar = '}';

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
    endChar = '}';
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
    endChar = ']';
  }

  if (startIdx === -1) {
    throw new Error('AI response did not contain a valid JSON structure.');
  }

  const lastIdx = cleaned.lastIndexOf(endChar);
  if (lastIdx <= startIdx) {
    throw new Error('AI response JSON structure appears truncated.');
  }

  const jsonSlice = cleaned.slice(startIdx, lastIdx + 1);

  let parsed;
  try {
    parsed = JSON.parse(jsonSlice);
  } catch (err) {
    throw new Error(`Failed to parse AI JSON response: ${err.message}`);
  }

  if (parsed === null || typeof parsed !== 'object') {
    throw new Error('Parsed AI response is not a JSON object.');
  }

  for (const key of requiredKeys) {
    if (!(key in parsed)) {
      throw new Error(`AI response missing required field "${key}".`);
    }
  }

  return parsed;
}

/**
 * Safely coerce a value to a non-negative number.
 */
export function toPositiveNumber(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num);
}

export default parseAIResponse;
