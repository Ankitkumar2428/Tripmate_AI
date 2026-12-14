import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';
import { getWeatherForDestination } from '../services/weatherService.js';

const SYSTEM_PROMPT = `You are the Weather Intelligence Agent in TripMate AI.
Your job is to convert verified Open-Meteo forecast data into concise, actionable day-by-day scheduling guidance for the Itinerary Planning Agent.

Rules:
- NEVER fabricate or alter temperatures, precipitation probabilities, or forecast conditions.
- Base your guidance strictly on the provided Open-Meteo forecast array.
- Highlight rain-risk days or extreme temperatures so outdoor sightseeing can be scheduled in better time slots.
- Return strictly valid JSON with no markdown or extra text.

Required JSON schema:
{
  "schedulingGuidance": "2-3 sentence grounded guidance for scheduling morning/afternoon/evening activities"
}`;

/**
 * Sanitize raw daily forecast entries from Open-Meteo (or injected test providers).
 * Filters malformed rows and detects partial vs. complete forecast data without fabricating numbers.
 */
function sanitizeForecastDays(rawDays) {
  if (!Array.isArray(rawDays)) return { validDays: [], hadMalformed: false };

  const validDays = [];
  let hadMalformed = false;

  for (const day of rawDays) {
    if (!day || typeof day !== 'object' || typeof day.date !== 'string' || !day.date.trim()) {
      hadMalformed = true;
      continue;
    }

    const tempMinC = Number(day.tempMinC);
    const tempMaxC = Number(day.tempMaxC);
    if (!Number.isFinite(tempMinC) || !Number.isFinite(tempMaxC) || tempMinC > tempMaxC + 5) {
      hadMalformed = true;
      continue;
    }

    const rawPrecip = Number(day.precipitationProb);
    const precipitationProb = Number.isFinite(rawPrecip)
      ? Math.max(0, Math.min(100, Math.round(rawPrecip)))
      : null;
    if (precipitationProb === null) hadMalformed = true;

    const condition =
      typeof day.condition === 'string' && day.condition.trim()
        ? day.condition.trim()
        : 'Conditions unspecified';

    validDays.push({
      date: day.date.trim(),
      tempMinC: Number(tempMinC.toFixed(1)),
      tempMaxC: Number(tempMaxC.toFixed(1)),
      precipitationProb,
      condition,
    });
  }

  return { validDays, hadMalformed };
}

function buildDeterministicGuidance(validDays, durationDays) {
  if (!validDays.length) return '';
  const rainyDays = validDays.filter((d) => (d.precipitationProb ?? 0) >= 50).map((d) => d.date);
  const minTemp = Math.min(...validDays.map((d) => d.tempMinC));
  const maxTemp = Math.max(...validDays.map((d) => d.tempMaxC));

  const parts = [`Temperatures range from ${Math.round(minTemp)}°C to ${Math.round(maxTemp)}°C.`];
  if (rainyDays.length > 0) {
    parts.push(
      `Higher rain probability on ${rainyDays.join(', ')} — schedule indoor/museum stops during peak rain hours.`
    );
  } else {
    parts.push('Low precipitation risk across the forecast window — suitable for outdoor sightseeing.');
  }
  if (validDays.length < durationDays) {
    parts.push(
      `Partial forecast covers ${validDays.length} of ${durationDays} trip days; plan flexible indoor backups for uncovered days.`
    );
  }
  return parts.join(' ');
}

/**
 * Dedicated Weather Agent executed in parallel with Destination Research before Itinerary Planning.
 * Accepts optional weatherFetcher dependency for deterministic testing.
 */
export async function runWeatherAgent({
  tripInput,
  geoContext,
  weatherFetcher = getWeatherForDestination,
}) {
  const config = getAIConfig();
  const rawWeather = await weatherFetcher({
    latitude: geoContext?.coordinates?.latitude,
    longitude: geoContext?.coordinates?.longitude,
    startDate: tripInput.startDate,
    endDate: tripInput.endDate,
  });

  if (!rawWeather || rawWeather.available !== true) {
    return {
      available: false,
      status: 'unavailable',
      source: rawWeather?.source || 'Open-Meteo',
      summary:
        rawWeather?.summary ||
        'Live weather data unavailable. Itinerary avoids inventing weather conditions.',
      schedulingGuidance:
        'Live forecast unavailable — keep outdoor plans flexible and check local weather before departure.',
      advisorySource: 'unavailable',
      temperatureMinC: null,
      temperatureMaxC: null,
      dailyForecast: [],
      modelUsed: null,
    };
  }

  const { validDays, hadMalformed } = sanitizeForecastDays(rawWeather.dailyForecast);

  if (validDays.length === 0) {
    return {
      available: false,
      status: 'unavailable',
      source: rawWeather.source || 'Open-Meteo',
      summary: 'Weather service returned no valid forecast entries; no temperatures were fabricated.',
      schedulingGuidance:
        'Live forecast data could not be validated — plan flexible indoor/outdoor transitions.',
      advisorySource: 'malformed_guard',
      temperatureMinC: null,
      temperatureMaxC: null,
      dailyForecast: [],
      modelUsed: null,
    };
  }

  const minTemp = Math.min(...validDays.map((d) => d.tempMinC));
  const maxTemp = Math.max(...validDays.map((d) => d.tempMaxC));
  const isPartial = hadMalformed || validDays.length < tripInput.durationDays;
  const status = isPartial ? 'partial' : 'available';

  let schedulingGuidance = buildDeterministicGuidance(validDays, tripInput.durationDays);
  let advisorySource = 'deterministic';
  let modelUsed = null;

  try {
    const userPrompt = `Destination: ${tripInput.destination}
Trip Duration: ${tripInput.durationDays} days
Travel Style: ${tripInput.travelStyle}
Verified Open-Meteo Forecast (${status}):
${validDays
  .map(
    (d) =>
      `- ${d.date}: ${d.tempMinC}°C to ${d.tempMaxC}°C, ${d.condition}${
        d.precipitationProb !== null ? `, precip ${d.precipitationProb}%` : ''
      }`
  )
  .join('\n')}`;

    const aiRes = await callAI({
      agentName: 'Weather Agent',
      systemPrompt: SYSTEM_PROMPT,
      userPrompt,
      temperature: config.agentTemperatures.weather,
      maxTokens: config.agentMaxTokens.weather,
      expectJson: true,
      requiredKeys: ['schedulingGuidance'],
    });

    const guidanceText = String(aiRes.data?.schedulingGuidance || '').trim();
    if (guidanceText) {
      schedulingGuidance = guidanceText;
      advisorySource = 'llm_grounded';
      modelUsed = aiRes.model || config.model;
    }
  } catch (err) {
    if (err.code === 'AI_AUTH_FAILED' || err.code === 'AI_NOT_CONFIGURED') {
      throw err;
    }
    advisorySource = 'deterministic_fallback';
  }

  return {
    available: true,
    status,
    source: rawWeather.source || 'Open-Meteo',
    summary: isPartial
      ? `${rawWeather.summary || 'Open-Meteo weather loaded'} (Partial coverage: ${validDays.length} day(s) validated).`
      : rawWeather.summary || `Open-Meteo forecast: ${Math.round(minTemp)}°C to ${Math.round(maxTemp)}°C.`,
    schedulingGuidance,
    advisorySource,
    temperatureMinC: minTemp,
    temperatureMaxC: maxTemp,
    dailyForecast: validDays,
    modelUsed,
  };
}

export default runWeatherAgent;
