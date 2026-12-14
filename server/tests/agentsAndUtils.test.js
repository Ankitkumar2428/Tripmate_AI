import test from 'node:test';
import assert from 'node:assert/strict';

import { parseAIResponse } from '../utils/parseAIResponse.js';
import { validateTripInput } from '../utils/validateTrip.js';
import { setCustomAICaller, callAI } from '../services/aiService.js';
import { getAIConfig } from '../config/aiConfig.js';
import { orchestrateTripPlan } from '../agents/orchestratorAgent.js';
import { runWeatherAgent } from '../agents/weatherAgent.js';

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

test('orchestrateTripPlan coordinates all 6 specialized agents in 8 workflow steps', async () => {
  const progressEvents = [];

  setCustomAICaller(async ({ agentName }) => {
    if (agentName === 'Weather Agent') {
      return {
        model: 'test-model',
        data: {
          schedulingGuidance: 'Crisp mountain mornings; carry layers for chilly evenings.',
        },
      };
    }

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

  const plan = await orchestrateTripPlan(tripInput, (evt) => progressEvents.push(evt), {
    geoFetcher: async () => ({
      available: true,
      coordinates: { latitude: 32.2432, longitude: 77.1892, displayName: 'Manali, India', source: 'TestOSM' },
      nearbyLandmarks: [],
    }),
    weatherFetcher: async () => ({
      available: true,
      source: 'Open-Meteo',
      summary: 'Live Open-Meteo forecast: 2°C to 14°C.',
      temperatureMinC: 2,
      temperatureMaxC: 14,
      dailyForecast: [
        { date: '2026-12-20', tempMinC: 2, tempMaxC: 13, precipitationProb: 10, condition: 'Clear sky' },
        { date: '2026-12-21', tempMinC: 3, tempMaxC: 14, precipitationProb: 20, condition: 'Partly cloudy' },
      ],
    }),
  });
  setCustomAICaller(null);

  assert.equal(plan.itinerary.length, 2);
  assert.equal(plan.budgetBreakdown.totalEstimated, 11000);
  assert.equal(plan.overview.budgetStatus, 'within_budget');
  assert.equal(plan.weatherInfo.available, true);
  assert.equal(plan.weatherInfo.status, 'available');
  assert.equal(plan.agentExecution.steps.length, 8);
  assert.ok(plan.agentExecution.steps.every((s) => s.status === 'completed'));
  assert.ok(progressEvents.some((e) => e.type === 'workflow_init'));
  assert.ok(progressEvents.some((e) => e.step?.agentId === 'weather_agent' && e.step?.status === 'completed'));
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

test('runWeatherAgent handles unavailable, partial, and malformed forecasts without fabricating data', async () => {
  const tripInput = validateTripInput({
    source: 'Delhi',
    destination: 'Tokyo',
    startDate: '2026-12-20',
    endDate: '2026-12-22',
    travellers: 1,
    budget: 100000,
    travelStyle: 'Moderate',
  }).normalized;

  // 1. Unavailable case -> no fabricated numbers
  const unavailable = await runWeatherAgent({
    tripInput,
    geoContext: { coordinates: { latitude: null, longitude: null } },
    weatherFetcher: async () => ({ available: false, source: 'Open-Meteo', summary: 'Offline', dailyForecast: [] }),
  });
  assert.equal(unavailable.available, false);
  assert.equal(unavailable.status, 'unavailable');
  assert.equal(unavailable.temperatureMinC, null);
  assert.equal(unavailable.temperatureMaxC, null);
  assert.deepEqual(unavailable.dailyForecast, []);

  // 2. Partial + malformed rows -> keeps valid row, drops corrupt row, marks partial
  setCustomAICaller(async () => ({
    model: 'test-model',
    data: { schedulingGuidance: 'Rain expected on Dec 20; schedule Asakusa indoor spots.' },
  }));
  const partial = await runWeatherAgent({
    tripInput,
    geoContext: { coordinates: { latitude: 35.6762, longitude: 139.6503 } },
    weatherFetcher: async () => ({
      available: true,
      source: 'Open-Meteo',
      summary: 'Open-Meteo reference',
      dailyForecast: [
        { date: '2026-12-20', tempMinC: 6, tempMaxC: 12, precipitationProb: 70, condition: 'Moderate rain' },
        { date: '2026-12-21', tempMinC: 'NaN', tempMaxC: 10, precipitationProb: 10, condition: 'Bad row' },
      ],
    }),
  });
  setCustomAICaller(null);

  assert.equal(partial.available, true);
  assert.equal(partial.status, 'partial');
  assert.equal(partial.dailyForecast.length, 1);
  assert.equal(partial.temperatureMinC, 6);
  assert.equal(partial.temperatureMaxC, 12);

  // 3. All rows malformed -> safe unavailable state
  const allCorrupt = await runWeatherAgent({
    tripInput,
    geoContext: { coordinates: { latitude: 35.6762, longitude: 139.6503 } },
    weatherFetcher: async () => ({
      available: true,
      source: 'Open-Meteo',
      dailyForecast: [{ date: '', tempMinC: 30, tempMaxC: 5 }],
    }),
  });
  assert.equal(allCorrupt.available, false);
  assert.equal(allCorrupt.status, 'unavailable');
  assert.deepEqual(allCorrupt.dailyForecast, []);
});

test('orchestrateTripPlan enforces parallel weather_agent barrier before itinerary_agent and runs Tokyo 3-day trip concurrently', async () => {
  const trace = [];
  let itinerarySawWeather = false;

  setCustomAICaller(async ({ agentName, userPrompt }) => {
    if (agentName === 'Destination Research Agent') {
      return {
        model: 'test-model',
        data: {
          destinationSummary: 'Tokyo blends neon districts with historic shrines.',
          highlights: ['Senso-ji', 'Shibuya Crossing', 'Meiji Shrine'],
          bestSeasonNote: 'Crisp winter skies.',
          attractions: [
            {
              name: 'Senso-ji Temple',
              category: 'Historical',
              description: 'Ancient Buddhist temple in Asakusa.',
              location: 'Asakusa',
              estimatedEntryFeeINR: 0,
              isHiddenGem: false,
              latitude: 35.7148,
              longitude: 139.7967,
            },
          ],
          localExperiences: ['Tsukiji food walk'],
        },
      };
    }

    if (agentName === 'Weather Agent') {
      return {
        model: 'test-model',
        data: { schedulingGuidance: 'Sunny 5°C–13°C; great for Meiji Shrine morning walk.' },
      };
    }

    if (agentName === 'Itinerary Planning Agent') {
      itinerarySawWeather = /Verified Weather Context/.test(userPrompt) && /5°C–13°C/.test(userPrompt);
      return {
        model: 'test-model',
        data: {
          itinerary: [1, 2, 3].map((day) => ({
            day,
            dateLabel: `Day ${day}`,
            theme: `Tokyo Day ${day}`,
            morning: { title: `Morning ${day}`, description: 'Sightseeing', location: 'Tokyo', estimatedCostINR: 1200, duration: '3h', tips: '' },
            afternoon: { title: `Afternoon ${day}`, description: 'Museum', location: 'Tokyo', estimatedCostINR: 1500, duration: '3h', tips: '' },
            evening: { title: `Evening ${day}`, description: 'Dinner', location: 'Shinjuku', estimatedCostINR: 1800, duration: '2h', tips: '' },
            dailyEstimatedCostINR: 4500,
            dayTips: 'Use Suica card',
          })),
        },
      };
    }

    if (agentName === 'Budget Optimization Agent') {
      return {
        model: 'test-model',
        data: {
          transportation: 45000,
          accommodation: 28000,
          food: 12000,
          activities: 9000,
          miscellaneous: 4000,
          savingTips: ['Use Tokyo Subway 72-hour pass'],
        },
      };
    }

    if (agentName === 'Accommodation and Transport Agent') {
      return {
        model: 'test-model',
        data: {
          accommodation: { recommendations: [] },
          transportation: { intercityOptions: [], localOptions: [], recommendedOption: 'Tokyo Metro' },
        },
      };
    }

    if (agentName === 'Travel Assistant Agent') {
      return {
        model: 'test-model',
        data: {
          packingRecommendations: ['Warm coat'],
          weatherConsiderations: ['Dry winter air'],
          localFoodSuggestions: [],
          safetyTips: ['Keep transit IC card handy'],
          culturalEtiquette: [],
        },
      };
    }

    throw new Error(`Unexpected agent: ${agentName}`);
  });

  const tokyoInput = validateTripInput({
    source: 'Delhi',
    destination: 'Tokyo',
    startDate: '2026-12-20',
    endDate: '2026-12-22',
    travellers: 1,
    budget: 100000, // ~$1200 USD equivalent in INR
    travelStyle: 'Moderate',
    interests: ['Historical Places', 'Food'],
  }).normalized;

  const slowWeatherFetcher = async () => {
    await new Promise((r) => setTimeout(r, 40));
    return {
      available: true,
      source: 'Open-Meteo',
      summary: 'Tokyo forecast: 5°C to 13°C.',
      dailyForecast: [
        { date: '2026-12-20', tempMinC: 5, tempMaxC: 13, precipitationProb: 10, condition: 'Clear sky' },
        { date: '2026-12-21', tempMinC: 6, tempMaxC: 12, precipitationProb: 15, condition: 'Mainly clear' },
        { date: '2026-12-22', tempMinC: 5, tempMaxC: 13, precipitationProb: 5, condition: 'Clear sky' },
      ],
    };
  };

  // Run two concurrent trips (Tokyo + Kyoto) to verify barrier order & concurrency isolation
  const [tokyoPlan, kyotoPlan] = await Promise.all([
    orchestrateTripPlan(
      tokyoInput,
      (evt) => {
        if (evt.type === 'agent_status') trace.push(`${evt.step.agentId}:${evt.step.status}`);
      },
      {
        geoFetcher: async (dest) => ({
          available: true,
          coordinates: { latitude: 35.6762, longitude: 139.6503, displayName: dest, source: 'TestOSM' },
          nearbyLandmarks: [],
        }),
        weatherFetcher: slowWeatherFetcher,
      }
    ),
    orchestrateTripPlan(
      { ...tokyoInput, destination: 'Kyoto' },
      () => {},
      {
        geoFetcher: async (dest) => ({
          available: true,
          coordinates: { latitude: 35.0116, longitude: 135.7681, displayName: dest, source: 'TestOSM' },
          nearbyLandmarks: [],
        }),
        weatherFetcher: slowWeatherFetcher,
      }
    ),
  ]);

  // Verify join barrier: both destination_agent & weather_agent completed BEFORE itinerary_agent started
  const weatherDoneIdx = trace.indexOf('weather_agent:completed');
  const destDoneIdx = trace.indexOf('destination_agent:completed');
  const itineraryStartIdx = trace.indexOf('itinerary_agent:running');

  assert.ok(weatherDoneIdx !== -1 && destDoneIdx !== -1 && itineraryStartIdx !== -1);
  assert.ok(weatherDoneIdx < itineraryStartIdx, 'itinerary_agent must wait for weather_agent');
  assert.ok(destDoneIdx < itineraryStartIdx, 'itinerary_agent must wait for destination_agent');
  assert.equal(itinerarySawWeather, true);
  assert.equal(tokyoPlan.itinerary.length, 3);
  assert.equal(kyotoPlan.coordinates.displayName, 'Kyoto');

  // Negative barrier test: if weatherFetcher throws, itinerary_agent MUST NOT run
  const failTrace = [];
  await assert.rejects(
    () =>
      orchestrateTripPlan(
        tokyoInput,
        (evt) => {
          if (evt.type === 'agent_status') failTrace.push(`${evt.step.agentId}:${evt.step.status}`);
        },
        {
          geoFetcher: async () => ({ available: false, coordinates: { latitude: null, longitude: null }, nearbyLandmarks: [] }),
          weatherFetcher: async () => {
            throw new Error('Upstream weather service fatal failure');
          },
        }
      ),
    /Upstream weather service fatal failure/
  );
  setCustomAICaller(null);

  assert.ok(failTrace.includes('weather_agent:failed'));
  assert.equal(failTrace.includes('itinerary_agent:running'), false, 'itinerary_agent must never bypass failed barrier');
});
