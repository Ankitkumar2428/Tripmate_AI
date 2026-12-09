import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';

const TIPS_SYSTEM_PROMPT = `You are the Travel Assistant Agent in TripMate AI.
Your job is to prepare actionable packing advice, weather considerations, authentic local food recommendations, safety tips, and cultural etiquette tailored to the trip.

Return strictly valid JSON with no markdown or extra text:
{
  "packingRecommendations": ["item 1", "item 2", "item 3", "item 4", "item 5"],
  "weatherConsiderations": ["note 1", "note 2"],
  "localFoodSuggestions": [
    {
      "dish": "Local Dish Name",
      "description": "What it is and why try it",
      "estimatedPriceINR": "₹100 - ₹250",
      "whereToTry": "Popular street market or neighborhood"
    }
  ],
  "safetyTips": ["tip 1", "tip 2", "tip 3"],
  "culturalEtiquette": ["etiquette 1", "etiquette 2"]
}`;

const CHAT_SYSTEM_PROMPT = `You are the Travel Assistant Agent in TripMate AI, having a helpful conversation about a saved trip plan.
You have full access to the user's current trip JSON (destination, dates, travellers, budget, itinerary, budgetBreakdown, accommodation, and travelTips).

When the user asks general questions (e.g., local food, packing, tips, nearby places):
- Answer clearly, warmly, and concisely using the trip context.
- Set "suggestedModification.hasChanges" to false and "patch" fields to null.

When the user explicitly asks to MODIFY their trip (e.g., "reduce my budget", "replace Day 2 activities with adventure activities", "make it suitable for children", "add more sightseeing", "suggest cheaper hotels and update budget"):
- Answer in "reply" explaining the exact improvements.
- Set "suggestedModification.hasChanges" to true and provide a concise "summary" of what will change.
- Include ONLY the modified sections inside "suggestedModification.patch" (for example, the full updated "itinerary" array if itinerary days changed, or updated "budgetBreakdown" object if budget changed, or updated "accommodation" object). Keep any unmodified patch keys as null.
- When updating "budgetBreakdown", keep all five categories (transportation, accommodation, food, activities, miscellaneous) and ensure totalEstimated equals their sum.
- Never fabricate live booking confirmations or live ticket prices.

Return strictly valid JSON:
{
  "reply": "Your clear conversational response to the user",
  "suggestedModification": {
    "hasChanges": false,
    "summary": "",
    "patch": {
      "itinerary": null,
      "budgetBreakdown": null,
      "accommodation": null,
      "travelTips": null
    }
  }
}`;

export async function runTravelAssistantTips({ tripInput, itinerary, weatherInfo }) {
  const config = getAIConfig();

  const weatherText = weatherInfo?.available
    ? `Weather Info: ${weatherInfo.summary}`
    : 'Live weather unavailable; provide seasonal guidance for those dates.';

  const userPrompt = `Prepare personalized travel tips and food guide for:
- Destination: ${tripInput.destination}
- Travel Dates: ${new Date(tripInput.startDate).toISOString().slice(0, 10)} to ${new Date(
    tripInput.endDate
  )
    .toISOString()
    .slice(0, 10)} (${tripInput.durationDays} days)
- Travellers: ${tripInput.travellers}
- Travel Style: ${tripInput.travelStyle}
- Interests: ${tripInput.interests.join(', ')}
- ${weatherText}
- Planned Itinerary Themes: ${(itinerary || []).map((d) => `Day ${d.day}: ${d.theme}`).join('; ')}`;

  const response = await callAI({
    agentName: 'Travel Assistant Agent',
    systemPrompt: TIPS_SYSTEM_PROMPT,
    userPrompt,
    temperature: config.agentTemperatures.assistant,
    maxTokens: config.agentMaxTokens.assistant,
    expectJson: true,
    requiredKeys: ['packingRecommendations', 'localFoodSuggestions', 'safetyTips'],
  });

  const d = response.data;
  return {
    packingRecommendations: Array.isArray(d.packingRecommendations) ? d.packingRecommendations.map(String) : [],
    weatherConsiderations: Array.isArray(d.weatherConsiderations) ? d.weatherConsiderations.map(String) : [],
    localFoodSuggestions: Array.isArray(d.localFoodSuggestions)
      ? d.localFoodSuggestions.map((f) => ({
          dish: String(f.dish || 'Local Specialty').trim(),
          description: String(f.description || '').trim(),
          estimatedPriceINR: String(f.estimatedPriceINR || '₹150 - ₹350').trim(),
          whereToTry: String(f.whereToTry || tripInput.destination).trim(),
        }))
      : [],
    safetyTips: Array.isArray(d.safetyTips) ? d.safetyTips.map(String) : [],
    culturalEtiquette: Array.isArray(d.culturalEtiquette) ? d.culturalEtiquette.map(String) : [],
    modelUsed: response.model,
  };
}

export async function runTravelAssistantChat({ trip, history = [], userMessage }) {
  const config = getAIConfig();

  const tripContext = {
    source: trip.source,
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    durationDays: trip.durationDays,
    travellers: trip.travellers,
    budgetINR: trip.budget,
    travelStyle: trip.travelStyle,
    interests: trip.interests,
    itinerary: trip.itinerary,
    budgetBreakdown: trip.budgetBreakdown,
    accommodation: trip.accommodation,
    travelTips: trip.travelTips,
  };

  const recentHistory = history.slice(-8).map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));

  const messages = [
    {
      role: 'user',
      content: `Here is the user's saved trip context (JSON):\n${JSON.stringify(tripContext)}`,
    },
    ...recentHistory,
    {
      role: 'user',
      content: userMessage,
    },
  ];

  const response = await callAI({
    agentName: 'Travel Assistant Chat Agent',
    systemPrompt: CHAT_SYSTEM_PROMPT,
    messages,
    temperature: config.agentTemperatures.assistant,
    maxTokens: 2400,
    expectJson: true,
    requiredKeys: ['reply'],
  });

  const d = response.data;
  const mod = d.suggestedModification || {};
  const patch = mod.patch || {};

  return {
    reply: String(d.reply || '').trim(),
    suggestedModification: {
      hasChanges: Boolean(mod.hasChanges),
      summary: String(mod.summary || '').trim(),
      patch: {
        itinerary: Array.isArray(patch.itinerary) ? patch.itinerary : null,
        budgetBreakdown: patch.budgetBreakdown && typeof patch.budgetBreakdown === 'object' ? patch.budgetBreakdown : null,
        accommodation: patch.accommodation && typeof patch.accommodation === 'object' ? patch.accommodation : null,
        travelTips: patch.travelTips && typeof patch.travelTips === 'object' ? patch.travelTips : null,
      },
      applied: false,
    },
    modelUsed: response.model,
  };
}

export default { runTravelAssistantTips, runTravelAssistantChat };
