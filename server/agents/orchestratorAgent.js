import { getAIConfig } from '../config/aiConfig.js';
import { getDestinationGeoContext } from '../services/placesService.js';
import { getWeatherForDestination } from '../services/weatherService.js';
import { runDestinationAgent } from './destinationAgent.js';
import { runWeatherAgent } from './weatherAgent.js';
import { runItineraryAgent } from './itineraryAgent.js';
import { runBudgetAgent } from './budgetAgent.js';
import { runAccommodationAgent } from './accommodationAgent.js';
import { runTravelAssistantTips } from './travelAssistantAgent.js';

const WORKFLOW_TEMPLATE = [
  {
    agentId: 'orchestrator_init',
    name: 'Travel Orchestrator',
    task: 'Understanding travel requirements & resolving location coordinates',
  },
  {
    agentId: 'destination_agent',
    name: 'Destination Research Agent',
    task: 'Researching attractions, hidden gems & local experiences',
  },
  {
    agentId: 'weather_agent',
    name: 'Weather Intelligence Agent',
    task: 'Fetching Open-Meteo forecast & weather-aware scheduling advice',
  },
  {
    agentId: 'itinerary_agent',
    name: 'Itinerary Planning Agent',
    task: 'Creating balanced day-by-day schedules after research & weather barrier',
  },
  {
    agentId: 'budget_agent',
    name: 'Budget Optimization Agent',
    task: 'Calculating INR expense breakdown & budget tiers',
  },
  {
    agentId: 'accommodation_agent',
    name: 'Accommodation & Transport Agent',
    task: 'Finding stays, intercity transit & local transport',
  },
  {
    agentId: 'assistant_agent',
    name: 'Travel Assistant Agent',
    task: 'Preparing packing, weather, food & safety tips',
  },
  {
    agentId: 'orchestrator_finalize',
    name: 'Travel Orchestrator',
    task: 'Checking itinerary-budget consistency & unifying travel plan',
  },
];

/**
 * Central Travel Orchestrator Agent.
 * Coordinates sequential and parallel execution across 6 specialized agents:
 *   1. orchestrator_init (geo context)
 *   2. Parallel Fan-Out: destination_agent || weather_agent (join barrier)
 *   3. itinerary_agent (waits for both destination_agent & weather_agent)
 *   4. Parallel Fan-Out: budget_agent || accommodation_agent || assistant_agent
 *   5. orchestrator_finalize (consistency check & persistence payload)
 */
export async function orchestrateTripPlan(tripInput, onProgress = () => {}, options = {}) {
  const startedAt = Date.now();
  const config = getAIConfig();
  const geoFetcher = options.geoFetcher || getDestinationGeoContext;
  const weatherFetcher = options.weatherFetcher || getWeatherForDestination;
  const steps = WORKFLOW_TEMPLATE.map((step) => ({
    ...step,
    status: 'pending',
    durationMs: 0,
    summary: '',
    error: '',
  }));

  const emitUpdate = (agentId, patch) => {
    const step = steps.find((s) => s.agentId === agentId);
    if (!step) return;
    Object.assign(step, patch);
    onProgress({
      type: 'agent_status',
      step: { ...step },
      steps: steps.map((s) => ({ ...s })),
    });
  };

  const trackAgent = async (agentId, fn, summarizeFn) => {
    const t0 = Date.now();
    emitUpdate(agentId, { status: 'running', error: '' });
    try {
      const result = await fn();
      const durationMs = Date.now() - t0;
      const summary = summarizeFn ? summarizeFn(result) : 'Completed';
      emitUpdate(agentId, { status: 'completed', durationMs, summary });
      return result;
    } catch (error) {
      const durationMs = Date.now() - t0;
      emitUpdate(agentId, {
        status: 'failed',
        durationMs,
        error: error.message || 'Agent execution failed',
      });
      throw error;
    }
  };

  // Emit initial pending workflow state
  onProgress({
    type: 'workflow_init',
    steps: steps.map((s) => ({ ...s })),
  });

  // Step 1: Orchestrator Init + External Geo context
  const geoContext = await trackAgent(
    'orchestrator_init',
    () => geoFetcher(tripInput.destination),
    (g) => {
      const parts = [
        `${tripInput.durationDays}-day ${tripInput.travelStyle} trip for ${tripInput.travellers} traveller(s)`,
      ];
      if (g.available) parts.push('OSM coordinates resolved');
      else parts.push('OSM coordinates unavailable');
      return parts.join(' • ');
    }
  );

  // Step 2: Parallel Fan-Out (destination_agent || weather_agent) with join barrier before itinerary_agent
  const [destinationResearch, weatherInfo] = await Promise.all([
    trackAgent(
      'destination_agent',
      () => runDestinationAgent({ tripInput, geoContext }),
      (res) => `Identified ${res.attractions.length} attractions & ${res.localExperiences.length} local experiences`
    ),
    trackAgent(
      'weather_agent',
      () => runWeatherAgent({ tripInput, geoContext, weatherFetcher }),
      (w) => {
        if (!w.available) return 'Live weather unavailable (no fabricated forecast)';
        const prefix = w.status === 'partial' ? 'Partial Open-Meteo forecast' : 'Open-Meteo forecast';
        return `${prefix}: ${Math.round(w.temperatureMinC)}°C–${Math.round(w.temperatureMaxC)}°C`;
      }
    ),
  ]);

  // Step 3: Itinerary Planning Agent (strictly waits for destination_agent + weather_agent barrier)
  const itineraryResult = await trackAgent(
    'itinerary_agent',
    () => runItineraryAgent({ tripInput, destinationResearch, weatherInfo }),
    (res) => `Built ${res.itinerary.length}-day weather-aware schedule`
  );

  // Step 4: Parallel execution of independent specialized agents
  const [budgetResult, accommodationResult, tipsResult] = await Promise.all([
    trackAgent(
      'budget_agent',
      () => runBudgetAgent({ tripInput, itinerary: itineraryResult.itinerary }),
      (res) => `Estimated total ₹${res.totalEstimated.toLocaleString('en-IN')} across 5 categories`
    ),
    trackAgent(
      'accommodation_agent',
      () => runAccommodationAgent({ tripInput, destinationResearch }),
      (res) =>
        `${res.accommodation.recommendations.length} stay tiers & ${res.transportation.intercityOptions.length} transit routes`
    ),
    trackAgent(
      'assistant_agent',
      () =>
        runTravelAssistantTips({
          tripInput,
          itinerary: itineraryResult.itinerary,
          weatherInfo,
        }),
      (res) =>
        `${res.packingRecommendations.length} packing items, ${res.localFoodSuggestions.length} local food picks`
    ),
  ]);

  // Step 5: Orchestrator Finalize — verify consistency between itinerary, accommodation & budget
  const finalPlan = await trackAgent(
    'orchestrator_finalize',
    async () => {
      const consistencyNotes = [];
      const targetBudget = tripInput.budget;
      const estimatedTotal = budgetResult.totalEstimated;
      const ratio = estimatedTotal / Math.max(1, targetBudget);

      let budgetStatus = 'within_budget';
      if (ratio > 1.1) {
        budgetStatus = 'exceeds_budget';
        consistencyNotes.push(
          `Estimated plan cost (₹${estimatedTotal.toLocaleString('en-IN')}) exceeds your ₹${targetBudget.toLocaleString(
            'en-IN'
          )} target by ₹${Math.abs(budgetResult.budgetDifference).toLocaleString(
            'en-IN'
          )}. Review the Budget Saving Tips or Low-tier option, or ask the AI Assistant to trim costs.`
        );
      } else if (ratio > 0.92) {
        budgetStatus = 'tight_budget';
        consistencyNotes.push(
          `Estimated plan cost (₹${estimatedTotal.toLocaleString('en-IN')}) is close to your ₹${targetBudget.toLocaleString(
            'en-IN'
          )} ceiling; keep a ~10% buffer for local transit and entry fees.`
        );
      } else {
        consistencyNotes.push(
          `Estimated plan cost (₹${estimatedTotal.toLocaleString('en-IN')}) fits comfortably within your ₹${targetBudget.toLocaleString(
            'en-IN'
          )} budget with ₹${budgetResult.budgetDifference.toLocaleString('en-IN')} headroom.`
        );
      }

      const itineraryActivityCost = itineraryResult.itinerary.reduce(
        (sum, d) => sum + (d.dailyEstimatedCostINR || 0),
        0
      );
      consistencyNotes.push(
        `Day-wise itinerary activities & meals total ~₹${itineraryActivityCost.toLocaleString(
          'en-IN'
        )} across ${tripInput.durationDays} days.`
      );

      if (accommodationResult.accommodation.recommendations.length > 0) {
        const minStay = Math.min(
          ...accommodationResult.accommodation.recommendations.map((r) => r.estimatedTotalStayINR || 0)
        );
        if (minStay > budgetResult.accommodation * 1.25) {
          consistencyNotes.push(
            `Note: Recommended stay tiers start around ₹${minStay.toLocaleString(
              'en-IN'
            )} total; consider hostel/homestay options to stay within the ₹${budgetResult.accommodation.toLocaleString(
              'en-IN'
            )} accommodation allocation.`
          );
        }
      }

      const modelUsed =
        destinationResearch.modelUsed ||
        itineraryResult.modelUsed ||
        budgetResult.modelUsed ||
        config.model;

      return {
        title: `${tripInput.durationDays}-Day ${tripInput.travelStyle} Trip to ${tripInput.destination}`,
        overview: {
          summary: destinationResearch.destinationSummary,
          highlights: destinationResearch.highlights,
          bestSeasonNote: destinationResearch.bestSeasonNote,
          budgetStatus,
          consistencyNotes,
        },
        itinerary: itineraryResult.itinerary,
        budgetBreakdown: {
          transportation: budgetResult.transportation,
          accommodation: budgetResult.accommodation,
          food: budgetResult.food,
          activities: budgetResult.activities,
          miscellaneous: budgetResult.miscellaneous,
          totalEstimated: budgetResult.totalEstimated,
          perPersonEstimated: budgetResult.perPersonEstimated,
          budgetDifference: budgetResult.budgetDifference,
          savingTips: budgetResult.savingTips,
          tierOptions: budgetResult.tierOptions,
        },
        accommodation: accommodationResult.accommodation,
        transportation: accommodationResult.transportation,
        attractions: destinationResearch.attractions,
        travelTips: {
          packingRecommendations: tipsResult.packingRecommendations,
          weatherConsiderations: tipsResult.weatherConsiderations,
          localFoodSuggestions: tipsResult.localFoodSuggestions,
          safetyTips: tipsResult.safetyTips,
          culturalEtiquette: tipsResult.culturalEtiquette,
        },
        weatherInfo,
        coordinates: geoContext.coordinates,
        modelUsed,
      };
    },
    (res) => `Unified ${res.itinerary.length}-day plan (${res.overview.budgetStatus.replace('_', ' ')})`
  );

  const totalDurationMs = Date.now() - startedAt;

  return {
    ...finalPlan,
    agentExecution: {
      modelUsed: finalPlan.modelUsed,
      totalDurationMs,
      steps,
    },
  };
}

export default orchestrateTripPlan;
