import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';
import { toPositiveNumber } from '../utils/parseAIResponse.js';

const SYSTEM_PROMPT = `You are the Itinerary Planning Agent in TripMate AI.
Your job is to craft a realistic, geographically clustered day-by-day itinerary with morning, afternoon, and evening activities.

Rules:
- Cluster nearby attractions on the same day to minimize transit fatigue.
- Avoid overly packed or rushed schedules; account for travel time, meals, and rest.
- Respect the user's travel style (e.g., Adventure, Family, Budget, Luxury, Romantic) and interests.
- Include realistic estimated activity/meal/local-transit costs in INR for each block (labeled as estimates).
- Generate EXACTLY the requested number of days.
- Return strictly valid JSON with no markdown or extra text.

Required JSON schema:
{
  "itinerary": [
    {
      "day": 1,
      "dateLabel": "Day 1 - YYYY-MM-DD",
      "theme": "Short day theme",
      "morning": {
        "title": "Activity title",
        "description": "2-3 sentence details",
        "location": "Area/Place",
        "estimatedCostINR": 400,
        "duration": "2.5 hours",
        "tips": "Practical tip"
      },
      "afternoon": {
        "title": "...",
        "description": "...",
        "location": "...",
        "estimatedCostINR": 500,
        "duration": "3 hours",
        "tips": "..."
      },
      "evening": {
        "title": "...",
        "description": "...",
        "location": "...",
        "estimatedCostINR": 450,
        "duration": "2.5 hours",
        "tips": "..."
      },
      "dailyEstimatedCostINR": 1350,
      "dayTips": "Overall pacing or transit tip for the day"
    }
  ]
}`;

function normalizeBlock(block, fallbackTitle) {
  const b = block && typeof block === 'object' ? block : {};
  return {
    title: String(b.title || fallbackTitle).trim(),
    description: String(b.description || '').trim(),
    location: String(b.location || '').trim(),
    estimatedCostINR: toPositiveNumber(b.estimatedCostINR, 0),
    duration: String(b.duration || '2-3 hours').trim(),
    tips: String(b.tips || '').trim(),
  };
}

export async function runItineraryAgent({ tripInput, destinationResearch, weatherInfo = null }) {
  const config = getAIConfig();
  const start = new Date(tripInput.startDate);

  const attractionList = (destinationResearch?.attractions || [])
    .map((a) => `- ${a.name} (${a.category}, ${a.location}, entry ~₹${a.estimatedEntryFeeINR})`)
    .join('\n');

  const weatherSection = weatherInfo?.available
    ? `Verified Weather Context (${weatherInfo.source}, status: ${weatherInfo.status}):
- Summary: ${weatherInfo.summary}
- Scheduling Guidance: ${weatherInfo.schedulingGuidance}
- Daily Forecast:
${(weatherInfo.dailyForecast || [])
  .map(
    (d) =>
      `  * ${d.date}: ${d.tempMinC}°C–${d.tempMaxC}°C, ${d.condition}${
        d.precipitationProb !== null ? ` (${d.precipitationProb}% rain)` : ''
      }`
  )
  .join('\n')}`
    : `Weather Context: ${
        weatherInfo?.summary || 'Live weather unavailable. Keep outdoor activities flexible without inventing temperatures.'
      }`;

  const userPrompt = `Create a ${tripInput.durationDays}-day itinerary for ${tripInput.destination}.
Trip Details:
- Origin: ${tripInput.source}
- Dates: ${start.toISOString().slice(0, 10)} for ${tripInput.durationDays} days
- Travellers: ${tripInput.travellers}
- Total Budget Target: ₹${tripInput.budget} INR (for all ${tripInput.travellers} travellers)
- Travel Style: ${tripInput.travelStyle}
- Interests: ${tripInput.interests.join(', ')}
- Preferred Transport: ${tripInput.preferredTransport}
- Additional Requirements: ${tripInput.additionalRequirements || 'None'}

Researched Attractions:
${attractionList || 'Use top local attractions.'}

${weatherSection}

Local Experiences to weave in:
${(destinationResearch?.localExperiences || []).join('; ')}

Generate EXACTLY ${tripInput.durationDays} day objects (day 1 through day ${tripInput.durationDays}).`;

  const response = await callAI({
    agentName: 'Itinerary Planning Agent',
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: config.agentTemperatures.itinerary,
    maxTokens: config.agentMaxTokens.itinerary,
    expectJson: true,
    requiredKeys: ['itinerary'],
  });

  const rawDays = Array.isArray(response.data.itinerary) ? response.data.itinerary : [];
  const itinerary = [];

  for (let i = 0; i < tripInput.durationDays; i += 1) {
    const raw = rawDays[i] || {};
    const dayDate = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const isoDate = dayDate.toISOString().slice(0, 10);

    const morning = normalizeBlock(raw.morning, `Day ${i + 1} Morning Exploration`);
    const afternoon = normalizeBlock(raw.afternoon, `Day ${i + 1} Afternoon Sightseeing`);
    const evening = normalizeBlock(raw.evening, `Day ${i + 1} Evening Leisure`);
    const computedSum = morning.estimatedCostINR + afternoon.estimatedCostINR + evening.estimatedCostINR;

    itinerary.push({
      day: i + 1,
      dateLabel: String(raw.dateLabel || `Day ${i + 1} (${isoDate})`).trim(),
      theme: String(raw.theme || `Discovering ${tripInput.destination}`).trim(),
      morning,
      afternoon,
      evening,
      dailyEstimatedCostINR: toPositiveNumber(raw.dailyEstimatedCostINR, computedSum) || computedSum,
      dayTips: String(raw.dayTips || '').trim(),
    });
  }

  return {
    itinerary,
    modelUsed: response.model,
  };
}

export default runItineraryAgent;
