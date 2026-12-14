import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

import { createApp } from '../server.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { setCustomAICaller } from '../services/aiService.js';
import User from '../models/User.js';
import Trip from '../models/Trip.js';
import Conversation from '../models/Conversation.js';

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27018/tripmate_ai_test';

function installMockAgents() {
  setCustomAICaller(async ({ agentName }) => {
    if (agentName === 'Weather Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          schedulingGuidance: 'Pleasant mornings; schedule Amber Fort early and indoor museums mid-afternoon.',
        },
      };
    }

    if (agentName === 'Destination Research Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          destinationSummary: 'Jaipur blends royal forts, vibrant bazaars, and family-friendly heritage.',
          highlights: ['Amber Fort', 'City Palace', 'Hawa Mahal'],
          bestSeasonNote: 'Pleasant mornings and mild evenings.',
          attractions: [
            {
              name: 'Amber Fort',
              category: 'Historical',
              description: 'Hilltop Rajput fort with Sheesh Mahal.',
              location: 'Amer, Jaipur',
              bestTimeToVisit: 'Morning',
              estimatedEntryFeeINR: 100,
              isHiddenGem: false,
              latitude: 26.9855,
              longitude: 75.8513,
            },
            {
              name: 'Panna Meena ka Kund',
              category: 'Historical',
              description: 'Symmetrical 16th-century stepwell.',
              location: 'Amer, Jaipur',
              bestTimeToVisit: 'Early Morning',
              estimatedEntryFeeINR: 0,
              isHiddenGem: true,
              latitude: 26.9889,
              longitude: 75.8511,
            },
          ],
          localExperiences: ['Traditional Rajasthani thali dinner'],
        },
      };
    }

    if (agentName === 'Itinerary Planning Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          itinerary: [1, 2, 3].map((day) => ({
            day,
            dateLabel: `Day ${day}`,
            theme: day === 1 ? 'Royal Forts' : day === 2 ? 'Pink City Heritage' : 'Markets & Culture',
            morning: {
              title: `Day ${day} Morning Landmark`,
              description: 'Family-friendly morning sightseeing.',
              location: 'Old City',
              estimatedCostINR: 400,
              duration: '3 hours',
              tips: 'Start early',
            },
            afternoon: {
              title: `Day ${day} Afternoon Lunch & Museum`,
              description: 'Relaxed indoor tour and lunch.',
              location: 'City Center',
              estimatedCostINR: 600,
              duration: '3 hours',
              tips: 'Stay hydrated',
            },
            evening: {
              title: `Day ${day} Evening Bazaar & Dinner`,
              description: 'Local crafts and dinner.',
              location: 'Johari Bazaar',
              estimatedCostINR: 700,
              duration: '2.5 hours',
              tips: 'Bargain politely',
            },
            dailyEstimatedCostINR: 1700,
            dayTips: 'Use a full-day cab for family comfort.',
          })),
        },
      };
    }

    if (agentName === 'Budget Optimization Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          transportation: 6500,
          accommodation: 8000,
          food: 4500,
          activities: 3000,
          miscellaneous: 1500,
          savingTips: ['Book Rajasthan Tourism combo monument tickets'],
          tierOptions: {
            low: { estimatedTotalINR: 18000, description: 'Budget guesthouse & train' },
            medium: { estimatedTotalINR: 23500, description: '3-star heritage hotel & AC train' },
            premium: { estimatedTotalINR: 42000, description: 'Palace resort & private SUV' },
          },
        },
      };
    }

    if (agentName === 'Accommodation and Transport Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          accommodation: {
            recommendations: [
              {
                name: 'Bani Park Family Heritage Stay',
                category: 'Boutique Hotel',
                neighborhood: 'Bani Park',
                estimatedPricePerNightINR: 3500,
                estimatedTotalStayINR: 7000,
                reasons: 'Quiet residential area, spacious family rooms',
                suitability: 'Best for families',
              },
            ],
          },
          transportation: {
            intercityOptions: [
              {
                mode: 'Train',
                routeSummary: 'Mumbai -> Jaipur Express',
                estimatedCostPerPersonINR: 1400,
                estimatedDuration: '16 hours',
                convenienceRating: 'High',
                notes: '3AC recommended for families',
              },
            ],
            localOptions: [
              { mode: 'Private Sedan Cab', estimatedDailyCostINR: 1800, whenToUse: 'Full-day fort circuit' },
            ],
            recommendedOption: 'Overnight 3AC Train + Private local cab in Jaipur',
          },
        },
      };
    }

    if (agentName === 'Travel Assistant Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          packingRecommendations: ['Sunscreen', 'Comfortable walking shoes'],
          weatherConsiderations: ['Warm afternoons'],
          localFoodSuggestions: [
            { dish: 'Dal Baati Churma', description: 'Classic Rajasthani meal', estimatedPriceINR: '₹250', whereToTry: 'MI Road' },
          ],
          safetyTips: ['Carry bottled water'],
          culturalEtiquette: ['Dress modestly at heritage temples'],
        },
      };
    }

    if (agentName === 'Travel Assistant Chat Agent') {
      return {
        model: 'test-openrouter-model',
        data: {
          reply: 'I reduced your food and accommodation estimates by choosing a value guesthouse, saving ₹3,500.',
          suggestedModification: {
            hasChanges: true,
            summary: 'Reduced accommodation to ₹5,500 and food to ₹3,500 (New total: ₹20,000)',
            patch: {
              itinerary: null,
              budgetBreakdown: {
                transportation: 6500,
                accommodation: 5500,
                food: 3500,
                activities: 3000,
                miscellaneous: 1500,
                savingTips: ['Stay in Bani Park homestays', 'Eat at local thali eateries'],
              },
              accommodation: null,
              travelTips: null,
            },
          },
        },
      };
    }

    throw new Error(`Unexpected agent: ${agentName}`);
  });
}

let app;
let dbAvailable = false;

test.before(async () => {
  process.env.JWT_SECRET = 'test_jwt_secret_for_integration_suite_2026';
  try {
    await connectDB(TEST_MONGO_URI);
    dbAvailable = true;
    await Promise.all([User.deleteMany({}), Trip.deleteMany({}), Conversation.deleteMany({})]);
    app = createApp();
  } catch (err) {
    console.warn(`Skipping DB integration tests: ${err.message}`);
  }
});

test.after(async () => {
  setCustomAICaller(null);
  if (dbAvailable) {
    await Promise.all([User.deleteMany({}), Trip.deleteMany({}), Conversation.deleteMany({})]);
    await disconnectDB();
  }
});

test('End-to-end API flow: Auth -> Multi-Agent Stream & REST -> Chat Modify -> Delete', async (t) => {
  if (!dbAvailable) {
    t.skip('MongoDB test instance not running');
    return;
  }

  installMockAgents();

  // 1. Register user
  const regRes = await request(app).post('/api/auth/register').send({
    name: 'Ananya Verma',
    email: 'ananya@example.com',
    password: 'Password@123',
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.body.token);
  const token = regRes.body.token;

  // Duplicate email rejected
  const dupRes = await request(app).post('/api/auth/register').send({
    name: 'Ananya Verma',
    email: 'ananya@example.com',
    password: 'Password@123',
  });
  assert.equal(dupRes.status, 409);

  // Login & /me
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'ananya@example.com',
    password: 'Password@123',
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);

  const meRes = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.email, 'ananya@example.com');

  // Unauthenticated access blocked
  const unauthRes = await request(app).get('/api/trips');
  assert.equal(unauthRes.status, 401);

  // 2. Generate Trip via SSE Stream (Scenario 2: Jaipur Family)
  const streamRes = await request(app)
    .post('/api/trips/generate/stream')
    .set('Authorization', `Bearer ${token}`)
    .send({
      source: 'Mumbai',
      destination: 'Jaipur',
      startDate: '2026-12-20',
      endDate: '2026-12-22',
      travellers: 4,
      budget: 25000,
      travelStyle: 'Family',
      interests: ['Historical Places', 'Food'],
      preferredTransport: 'Train',
    });

  assert.equal(streamRes.status, 200);
  assert.match(streamRes.headers['content-type'], /text\/event-stream/);
  assert.match(streamRes.text, /event: progress/);
  assert.match(streamRes.text, /event: complete/);

  // 3. List & Retrieve saved trip
  const listRes = await request(app)
    .get('/api/trips')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.count, 1);

  const tripId = listRes.body.trips[0]._id;
  assert.equal(listRes.body.trips[0].destination, 'Jaipur');
  assert.equal(listRes.body.trips[0].itinerary.length, 3);
  assert.equal(listRes.body.trips[0].budgetBreakdown.totalEstimated, 23500);
  assert.equal(listRes.body.trips[0].agentExecution.steps.length, 8);
  assert.ok(listRes.body.trips[0].agentExecution.steps.some((s) => s.agentId === 'weather_agent' && s.status === 'completed'));

  // 4. Update Trip
  const updateRes = await request(app)
    .put(`/api/trips/${tripId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ userNotes: 'Book Amber Fort elephant-free jeep ride.' });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.trip.userNotes, 'Book Amber Fort elephant-free jeep ride.');

  // 5. Chat with AI Assistant & apply suggested budget modification
  const chatRes = await request(app)
    .post(`/api/chat/${tripId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ message: 'Can you reduce my trip budget?' });
  assert.equal(chatRes.status, 200);
  assert.equal(chatRes.body.message.suggestedModification.hasChanges, true);

  const messageId = chatRes.body.message._id;
  const applyRes = await request(app)
    .post(`/api/chat/${tripId}/apply/${messageId}`)
    .set('Authorization', `Bearer ${token}`);
  assert.equal(applyRes.status, 200);
  assert.equal(applyRes.body.trip.budgetBreakdown.totalEstimated, 20000);

  // 6. Error handling when AI fails (missing key)
  setCustomAICaller(null);
  process.env.AI_PROVIDER = 'gemini';
  process.env.GEMINI_API_KEY = '';
  process.env.OPENROUTER_API_KEY = '';
  const failRes = await request(app)
    .post('/api/trips/generate')
    .set('Authorization', `Bearer ${token}`)
    .send({
      source: 'Delhi',
      destination: 'Rishikesh',
      startDate: '2026-12-20',
      endDate: '2026-12-21',
      travellers: 2,
      budget: 9000,
      travelStyle: 'Adventure',
    });
  assert.equal(failRes.status, 503);
  assert.match(failRes.body.message, /GEMINI_API_KEY/);

  // 7. Delete trip & verify cleanup
  const delRes = await request(app)
    .delete(`/api/trips/${tripId}`)
    .set('Authorization', `Bearer ${token}`);
  assert.equal(delRes.status, 200);

  const listAfterDel = await request(app)
    .get('/api/trips')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(listAfterDel.body.count, 0);
});
