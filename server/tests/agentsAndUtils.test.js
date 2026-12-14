import test from 'node:test';
import assert from 'node:assert/strict';

import { parseAIResponse } from '../utils/parseAIResponse.js';
import { validateTripInput } from '../utils/validateTrip.js';
import { setCustomAICaller, callAI } from '../services/aiService.js';
import { getAIConfig } from '../config/aiConfig.js';
import { orchestrateTripPlan } from '../agents/orchestratorAgent.js';

test('parseAIResponse parses clean and fenced JSON and validates required keys', () => {
  const fenced = 'Here is the plan:\n```json\n{"destinationSummary":"Manali is scenic","attractions":[]}\n```';
  const parsed = parseAIResponse(fenced, ['destinationSummary', 'attractions']);
  assert.equal(parsed.destinationSummary, 'Manali is scenic');
  assert.deepEqual(parsed.attractions, []);

  assert.throws(() => parseAIResponse('{"only": 1}', ['missingKey']), /missing required field/);
  assert.throws(() => parseAIResponse('not json at all'), /valid JSON/);
});

test('validateTripInput validates valid scenarios and rejects invalid inputs', () => {
  const validManali = validateTripInput({
    source: 'Delhi',
    destination: 'Manali',
    startDate: '2026-12-20',
    endDate: '2026-12-23',
    travellers: 2,
    budget: 12000,
    travelStyle: 'Budget',
    interests: ['Nature', 'Adventure'],
  });
  assert.equal(validManali.valid, true);
  assert.equal(validManali.normalized.durationDays, 4);

  const invalid = validateTripInput({
    source: 'D',
    destination: '',
    startDate: '2026-12-23',
    endDate: '2026-12-20',
    travellers: 0,
    budget: 200,
    travelStyle: 'InvalidStyle',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 4);
});

test('orchestrateTripPlan coordinates all 5 agents and emits all 7 workflow events', async () => {
  const progressEvents = [];

  setCustomAICaller(async ({ agentName }) => {
    if (agentName === 'Destination Research Agent') {
      return {
        model: 'test-model',
        data: {
          destinationSummary: 'Manali offers Himalayan valleys and snow peaks.',
          highlights: ['Hadimba Temple', 'Solang Valley', 'Old Manali'],
          bestSeasonNote: 'Cool mountain weather.',
          attractions: [
            {
              name: 'Hadimba Devi Temple',
              category: 'Spiritual',
              description: 'Ancient cedar forest temple.',
              location: 'Old Manali',
              bestTimeToVisit: 'Morning',
              estimatedEntryFeeINR: 0,
              isHiddenGem: false,
              latitude: 32.248,
              longitude: 77.181,
            },
          ],
          localExperiences: ['Cafe hopping in Old Manali'],
        },
      };
    }

    if (agentName === 'Itinerary Planning Agent') {
      return {
        model: 'test-model',
        data: {
          itinerary: [
            {
              day: 1,
              dateLabel: 'Day 1',
              theme: 'Arrival & Old Manali',
              morning: { title: 'Arrive in Manali', description: 'Check in', location: 'Mall Road', estimatedCostINR: 300, duration: '2h', tips: '' },
              afternoon: { title: 'Hadimba Temple', description: 'Visit temple', location: 'Old Manali', estimatedCostINR: 200, duration: '2h', tips: '' },
              evening: { title: 'Mall Road Walk', description: 'Dinner', location: 'Mall Road', estimatedCostINR: 500, duration: '2h', tips: '' },
              dailyEstimatedCostINR: 1000,
              dayTips: 'Rest well',
            },
            {
              day: 2,
              dateLabel: 'Day 2',
              theme: 'Solang Valley',
              morning: { title: 'Solang Valley', description: 'Scenic views', location: 'Solang', estimatedCostINR: 800, duration: '3h', tips: '' },
              afternoon: { title: 'Vashisht Hot Springs', description: 'Relax', location: 'Vashisht', estimatedCostINR: 300, duration: '2h', tips: '' },
              evening: { title: 'Local Market', description: 'Shopping', location: 'Manali', estimatedCostINR: 400, duration: '2h', tips: '' },
              dailyEstimatedCostINR: 1500,
              dayTips: 'Carry jacket',
            },
          ],
        },
      };
    }

    if (agentName === 'Budget Optimization Agent') {
      return {
        model: 'test-model',
        data: {
          transportation: 3200,
          accommodation: 3000,
          food: 2200,
          activities: 1800,
          miscellaneous: 800,
          savingTips: ['Use overnight HRTC Volvo buses'],
          tierOptions: {
            low: { estimatedTotalINR: 9500, description: 'Hostel + bus' },
            medium: { estimatedTotalINR: 11000, description: 'Budget hotel + Volvo' },
            premium: { estimatedTotalINR: 22000, description: 'Resort + private cab' },
          },
        },
      };
    }

    if (agentName === 'Accommodation and Transport Agent') {
      return {
        model: 'test-model',
        data: {
          accommodation: {
            recommendations: [
              {
                name: 'Old Manali Backpacker Hostel',
                category: 'Hostel',
                neighborhood: 'Old Manali',
                estimatedPricePerNightINR: 900,
                estimatedTotalStayINR: 1800,
                reasons: 'Close to cafes and Hadimba Temple',
                suitability: 'Budget travellers',
              },
            ],
          },
          transportation: {
            intercityOptions: [
              {
                mode: 'Overnight Volvo Bus',
                routeSummary: 'Delhi ISBT -> Manali',
                estimatedCostPerPersonINR: 1200,
                estimatedDuration: '12 hours',
                convenienceRating: 'Budget-Friendly',
                notes: 'Book window seats early',
              },
            ],
            localOptions: [
              { mode: 'Local HRTC Bus / Shared Auto', estimatedDailyCostINR: 250, whenToUse: 'Short hops' },
            ],
            recommendedOption: 'Overnight Volvo Bus from Delhi',
          },
        },
      };
    }

    if (agentName === 'Travel Assistant Agent') {
      return {
        model: 'test-model',
        data: {
          packingRecommendations: ['Thermal layers', 'Comfortable walking shoes'],
          weatherConsiderations: ['Cold evenings'],
          localFoodSuggestions: [
            { dish: 'Siddu', description: 'Steamed stuffed bun', estimatedPriceINR: '₹120', whereToTry: 'Old Manali' },
          ],
          safetyTips: ['Carry basic altitude hydration'],
          culturalEtiquette: ['Remove shoes at temples'],
        },
      };
    }

    throw new Error(`Unexpected agent: ${agentName}`);
  });

  const tripInput = validateTripInput({
    source: 'Delhi',
    destination: 'Manali',
    startDate: '2026-12-20',
    endDate: '2026-12-21',
    travellers: 1,
    budget: 12000,
    travelStyle: 'Budget',
    interests: ['Nature', 'Adventure'],
  }).normalized;

  const plan = await orchestrateTripPlan(tripInput, (evt) => progressEvents.push(evt));
  setCustomAICaller(null);

  assert.equal(plan.itinerary.length, 2);
  assert.equal(plan.budgetBreakdown.totalEstimated, 11000);
  assert.equal(plan.overview.budgetStatus, 'within_budget');
  assert.equal(plan.agentExecution.steps.length, 7);
  assert.ok(plan.agentExecution.steps.every((s) => s.status === 'completed'));
  assert.ok(progressEvents.some((e) => e.type === 'workflow_init'));
  assert.ok(progressEvents.some((e) => e.step?.agentId === 'orchestrator_finalize' && e.step?.status === 'completed'));
});

test('callAI formats and parses Google Gemini API requests properly', async () => {
  const prevProvider = process.env.AI_PROVIDER;
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;
  const prevFetch = globalThis.fetch;

  process.env.AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = 'test-gemini-key-123';
  process.env.GEMINI_MODEL = 'gemini-2.5-flash';

  let capturedUrl = '';
  let capturedHeaders = {};
  let capturedBody = {};

  globalThis.fetch = async (url, init) => {
    capturedUrl = url;
    capturedHeaders = init.headers;
    capturedBody = JSON.parse(init.body);
    return {
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '{"ok":true,"destination":"Manali"}' }],
            },
          },
        ],
      }),
    };
  };

  try {
    const cfg = getAIConfig();
    assert.equal(cfg.provider, 'gemini');
    assert.equal(cfg.model, 'gemini-2.5-flash');

    const res = await callAI({
      agentName: 'Test Gemini Agent',
      systemPrompt: 'Return JSON only.',
      userPrompt: 'Plan Manali.',
      expectJson: true,
      requiredKeys: ['ok', 'destination'],
    });

    assert.match(capturedUrl, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-flash:generateContent$/);
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-gemini-key-123');
    assert.equal(capturedBody.generationConfig.responseMimeType, 'application/json');
    assert.equal(res.data.destination, 'Manali');
  } finally {
    globalThis.fetch = prevFetch;
    process.env.AI_PROVIDER = prevProvider;
    process.env.GEMINI_API_KEY = prevKey;
    process.env.GEMINI_MODEL = prevModel;
  }
});
