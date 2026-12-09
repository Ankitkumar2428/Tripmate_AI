import { getAIConfig } from '../config/aiConfig.js';
import { callAI } from '../services/aiService.js';
import { toPositiveNumber } from '../utils/parseAIResponse.js';

const SYSTEM_PROMPT = `You are the Budget Optimization Agent in TripMate AI.
Your job is to calculate realistic estimated travel expenses in INR for the entire group, compare against the user's target budget, and provide low, medium, and premium budget tiers plus practical cost-saving tips.

Rules:
- All costs are AI-generated estimates in INR (Indian Rupees) for the TOTAL number of travellers and full trip duration.
- Break expenses into exactly five categories: transportation, accommodation, food, activities, miscellaneous.
- Be mathematically consistent: totalEstimated must equal the sum of the five categories.
- Return strictly valid JSON with no markdown or extra text.

Required JSON schema:
{
  "transportation": 4000,
  "accommodation": 3500,
  "food": 2000,
  "activities": 1500,
  "miscellaneous": 800,
  "savingTips": ["tip 1", "tip 2", "tip 3"],
  "tierOptions": {
    "low": { "estimatedTotalINR": 10000, "description": "Hostels/homestays, overnight buses/sleeper trains, local dhabas" },
    "medium": { "estimatedTotalINR": 15000, "description": "3-star hotels, AC trains/shared cabs, casual restaurants" },
    "premium": { "estimatedTotalINR": 28000, "description": "Boutique resorts, flights/private SUV, curated dining" }
  }
}`;

export async function runBudgetAgent({ tripInput, itinerary }) {
  const config = getAIConfig();

  const itineraryActivitySum = (itinerary || []).reduce(
    (acc, day) => acc + toPositiveNumber(day.dailyEstimatedCostINR, 0),
    0
  );

  const userPrompt = `Estimate and optimize the trip budget in INR:
- Route: ${tripInput.source} to ${tripInput.destination}
- Duration: ${tripInput.durationDays} days (${Math.max(1, tripInput.durationDays - 1)} nights)
- Travellers: ${tripInput.travellers}
- User Target Budget: ₹${tripInput.budget} INR (total for ${tripInput.travellers} travellers)
- Travel Style: ${tripInput.travelStyle}
- Preferred Transport: ${tripInput.preferredTransport}
- Itinerary daily activity/food sum estimate: ₹${itineraryActivitySum} INR

Provide realistic INR estimates across transportation, accommodation, food, activities, and miscellaneous, trying to keep the plan aligned with the ₹${tripInput.budget} budget while remaining realistic for ${tripInput.travellers} traveller(s).`;

  const response = await callAI({
    agentName: 'Budget Optimization Agent',
    systemPrompt: SYSTEM_PROMPT,
    userPrompt,
    temperature: config.agentTemperatures.budget,
    maxTokens: config.agentMaxTokens.budget,
    expectJson: true,
    requiredKeys: ['transportation', 'accommodation', 'food', 'activities', 'miscellaneous'],
  });

  const d = response.data;
  const transportation = toPositiveNumber(d.transportation, 0);
  const accommodation = toPositiveNumber(d.accommodation, 0);
  const food = toPositiveNumber(d.food, 0);
  const activities = toPositiveNumber(d.activities, 0);
  const miscellaneous = toPositiveNumber(d.miscellaneous, 0);
  const totalEstimated = transportation + accommodation + food + activities + miscellaneous;
  const perPersonEstimated = Math.round(totalEstimated / Math.max(1, tripInput.travellers));
  const budgetDifference = tripInput.budget - totalEstimated;

  const tiers = d.tierOptions || {};

  return {
    transportation,
    accommodation,
    food,
    activities,
    miscellaneous,
    totalEstimated,
    perPersonEstimated,
    budgetDifference,
    savingTips: Array.isArray(d.savingTips) ? d.savingTips.map(String) : [],
    tierOptions: {
      low: {
        estimatedTotalINR: toPositiveNumber(tiers.low?.estimatedTotalINR, Math.round(totalEstimated * 0.78)),
        description: String(tiers.low?.description || 'Backpacker stays, public transit, and street/local dining.').trim(),
      },
      medium: {
        estimatedTotalINR: toPositiveNumber(tiers.medium?.estimatedTotalINR, totalEstimated),
        description: String(tiers.medium?.description || 'Comfortable mid-range hotels, AC trains/cabs, and standard dining.').trim(),
      },
      premium: {
        estimatedTotalINR: toPositiveNumber(tiers.premium?.estimatedTotalINR, Math.round(totalEstimated * 1.65)),
        description: String(tiers.premium?.description || 'Boutique stays, private transfers, and curated experiences.').trim(),
      },
    },
    modelUsed: response.model,
  };
}

export default runBudgetAgent;
