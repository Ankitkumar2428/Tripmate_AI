import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';
import { toPositiveNumber } from '../utils/parseAIResponse.js';

const SYSTEM_PROMPT = `You are the Accommodation and Transport Agent in TripMate AI.
Your job is to recommend suitable stay categories/properties and intercity + local transport options considering convenience, affordability, and proximity to planned activities.

Rules:
- NEVER fabricate live booking availability, live room rates, or live flight/train ticket prices. Always frame prices as AI-estimated ranges in INR.
- Recommend 3 accommodation options spanning good value to style-matched comfort.
- Recommend realistic intercity transport options from the origin city to the destination (trains, buses, flights, or road/self-drive as geographically appropriate) plus local transport options inside the destination.
- Return strictly valid JSON with no markdown or extra text.

Required JSON schema:
{
  "accommodation": {
    "recommendations": [
      {
        "name": "Stay Type or Well-Known Area Stay Example",
        "category": "Hostel | Budget Hotel | Homestay | Boutique Hotel | Resort",
        "neighborhood": "Neighborhood / Area",
        "estimatedPricePerNightINR": 1500,
        "estimatedTotalStayINR": 4500,
        "reasons": "Why this fits their itinerary and location",
        "suitability": "Best for budget / families / adventure travellers"
      }
    ]
  },
  "transportation": {
    "intercityOptions": [
      {
        "mode": "Train | Overnight Volvo Bus | Flight | Road / Cab",
        "routeSummary": "Source -> Destination route overview",
        "estimatedCostPerPersonINR": 1200,
        "estimatedDuration": "8-10 hours",
        "convenienceRating": "High | Medium | Budget-Friendly",
        "notes": "Booking & comfort notes"
      }
    ],
    "localOptions": [
      {
        "mode": "Local Bus | Auto-rickshaw | Rented Scooter | Private Cab",
        "estimatedDailyCostINR": 500,
        "whenToUse": "Best use cases inside the destination"
      }
    ],
    "recommendedOption": "Clear 1-2 sentence recommendation matching their budget and style"
  }
}`;

export async function runAccommodationAgent({ tripInput, destinationResearch }) {
  const config = getAIConfig();
  const nights = Math.max(1, tripInput.durationDays - 1);

  const userPrompt = `Recommend accommodation and transportation for:
- Origin: ${tripInput.source}
- Destination: ${tripInput.destination}
- Duration: ${tripInput.durationDays} days (${nights} nights)
- Travellers: ${tripInput.travellers}
- Total Budget: ₹${tripInput.budget} INR
- Travel Style: ${tripInput.travelStyle}
- Preferred Transport: ${tripInput.preferredTransport}
- Key Attractions: ${(destinationResearch?.attractions || [])
    .slice(0, 6)
    .map((a) => `${a.name} (${a.location})`)
    .join(', ')}
- Additional Requirements: ${tripInput.additionalRequirements || 'None'}`;

  const response = await callAI({
    agentName: 'Accommodation and Transport Agent',
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: config.agentTemperatures.accommodation,
    maxTokens: config.agentMaxTokens.accommodation,
    expectJson: true,
    requiredKeys: ['accommodation', 'transportation'],
  });

  const acc = response.data.accommodation || {};
  const trans = response.data.transportation || {};

  return {
    accommodation: {
      disclaimer:
        'AI-generated accommodation estimates for planning reference only — not live room availability or verified booking rates.',
      recommendations: Array.isArray(acc.recommendations)
        ? acc.recommendations.map((item) => {
            const perNight = toPositiveNumber(item.estimatedPricePerNightINR, 1500);
            return {
              name: String(item.name || 'Recommended Stay').trim(),
              category: String(item.category || 'Hotel').trim(),
              neighborhood: String(item.neighborhood || tripInput.destination).trim(),
              estimatedPricePerNightINR: perNight,
              estimatedTotalStayINR: toPositiveNumber(item.estimatedTotalStayINR, perNight * nights),
              reasons: String(item.reasons || '').trim(),
              suitability: String(item.suitability || tripInput.travelStyle).trim(),
            };
          })
        : [],
    },
    transportation: {
      disclaimer:
        'AI-estimated fare ranges and transit durations — verify live carrier schedules and prices before booking.',
      intercityOptions: Array.isArray(trans.intercityOptions)
        ? trans.intercityOptions.map((item) => ({
            mode: String(item.mode || 'Train / Bus').trim(),
            routeSummary: String(item.routeSummary || `${tripInput.source} to ${tripInput.destination}`).trim(),
            estimatedCostPerPersonINR: toPositiveNumber(item.estimatedCostPerPersonINR, 0),
            estimatedDuration: String(item.estimatedDuration || 'Varies').trim(),
            convenienceRating: String(item.convenienceRating || 'Medium').trim(),
            notes: String(item.notes || '').trim(),
          }))
        : [],
      localOptions: Array.isArray(trans.localOptions)
        ? trans.localOptions.map((item) => ({
            mode: String(item.mode || 'Local Transit').trim(),
            estimatedDailyCostINR: toPositiveNumber(item.estimatedDailyCostINR, 0),
            whenToUse: String(item.whenToUse || '').trim(),
          }))
        : [],
      recommendedOption: String(trans.recommendedOption || '').trim(),
    },
    modelUsed: response.model,
  };
}

export default runAccommodationAgent;
