import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';
import { toPositiveNumber } from '../utils/parseAIResponse.js';

const SYSTEM_PROMPT = `You are the Destination Research Agent in TripMate AI.
Your job is to research the requested travel destination, understand the traveller's style and interests, and recommend authentic attractions, hidden gems, and local experiences.

Rules:
- Never fabricate live ticket availability or live prices; label costs as estimated INR values.
- Use accurate geographical locations and approximate latitude/longitude coordinates for attractions in the destination region.
- Tailor recommendations to the travel style (e.g., Budget, Family, Adventure, Luxury, Romantic) and interests.
- Return strictly valid JSON with no markdown or extra text.

Required JSON schema:
{
  "destinationSummary": "2-3 sentence engaging overview of the destination tailored to the trip",
  "highlights": ["highlight 1", "highlight 2", "highlight 3", "highlight 4"],
  "bestSeasonNote": "brief note on climate/seasonality for their travel dates",
  "attractions": [
    {
      "name": "Attraction Name",
      "category": "Sightseeing | Adventure | Nature | Historical | Spiritual | Food | Shopping | Beach",
      "description": "2 sentence description of why it is worth visiting",
      "location": "Area / Neighborhood / Distance from center",
      "bestTimeToVisit": "e.g., Early Morning (7 AM - 10 AM)",
      "estimatedEntryFeeINR": 0,
      "isHiddenGem": false,
      "latitude": 0.0,
      "longitude": 0.0
    }
  ],
  "localExperiences": ["experience 1", "experience 2", "experience 3"]
}`;

export async function runDestinationAgent({ tripInput, geoContext, weatherInfo }) {
  const config = getAIConfig();

  const landmarkContext =
    geoContext?.nearbyLandmarks?.length > 0
      ? `Verified nearby landmarks from OpenStreetMap/Wikipedia GeoSearch:\n${geoContext.nearbyLandmarks
          .slice(0, 8)
          .map((l) => `- ${l.name} (${l.latitude}, ${l.longitude})`)
          .join('\n')}`
      : 'No external landmark list available; use your geographical knowledge.';

  const weatherContext = weatherInfo?.available
    ? `Weather context (${weatherInfo.source}): ${weatherInfo.summary}`
    : 'Live weather unavailable; consider typical seasonal conditions.';

  const userPrompt = `Plan destination research for:
- Origin: ${tripInput.source}
- Destination: ${tripInput.destination}
- Duration: ${tripInput.durationDays} days (${new Date(tripInput.startDate).toISOString().slice(0, 10)} to ${new Date(
    tripInput.endDate
  )
    .toISOString()
    .slice(0, 10)})
- Travellers: ${tripInput.travellers}
- Total Budget: ₹${tripInput.budget} INR
- Travel Style: ${tripInput.travelStyle}
- Interests: ${tripInput.interests.join(', ')}
- Additional Requirements: ${tripInput.additionalRequirements || 'None'}
- Center Coordinates: ${
    geoContext?.coordinates?.latitude != null
      ? `${geoContext.coordinates.latitude}, ${geoContext.coordinates.longitude}`
      : 'Unknown'
  }

${landmarkContext}
${weatherContext}

Recommend 6 to 9 attractions (including at least 2 hidden gems) with realistic approximate coordinates around ${tripInput.destination}.`;

  const response = await callAI({
    agentName: 'Destination Research Agent',
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: config.agentTemperatures.destination,
    maxTokens: config.agentMaxTokens.destination,
    expectJson: true,
    requiredKeys: ['destinationSummary', 'attractions'],
  });

  const data = response.data;
  const centerLat = geoContext?.coordinates?.latitude;
  const centerLon = geoContext?.coordinates?.longitude;

  const attractions = Array.isArray(data.attractions)
    ? data.attractions.map((item, idx) => {
        const lat = Number(item.latitude);
        const lon = Number(item.longitude);
        const hasValidCoords = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

        // Small deterministic offset around destination center if LLM omitted coordinates
        const fallbackLat = Number.isFinite(centerLat) ? Number((centerLat + ((idx % 3) - 1) * 0.012).toFixed(5)) : null;
        const fallbackLon = Number.isFinite(centerLon) ? Number((centerLon + ((idx % 4) - 1.5) * 0.012).toFixed(5)) : null;

        return {
          name: String(item.name || `Attraction ${idx + 1}`).trim(),
          category: String(item.category || 'Sightseeing').trim(),
          description: String(item.description || '').trim(),
          location: String(item.location || tripInput.destination).trim(),
          bestTimeToVisit: String(item.bestTimeToVisit || 'Daytime').trim(),
          estimatedEntryFeeINR: toPositiveNumber(item.estimatedEntryFeeINR, 0),
          isHiddenGem: Boolean(item.isHiddenGem),
          latitude: hasValidCoords && (lat !== 0 || lon !== 0) ? lat : fallbackLat,
          longitude: hasValidCoords && (lat !== 0 || lon !== 0) ? lon : fallbackLon,
        };
      })
    : [];

  return {
    destinationSummary: String(data.destinationSummary || '').trim(),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    bestSeasonNote: String(data.bestSeasonNote || '').trim(),
    attractions,
    localExperiences: Array.isArray(data.localExperiences) ? data.localExperiences.map(String) : [],
    modelUsed: response.model,
  };
}

export default runDestinationAgent;
