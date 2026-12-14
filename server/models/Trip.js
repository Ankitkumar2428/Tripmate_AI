import mongoose from 'mongoose';

const activityBlockSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    estimatedCostINR: { type: Number, default: 0 },
    duration: { type: String, default: '' },
    tips: { type: String, default: '' },
  },
  { _id: false }
);

const dayItinerarySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true },
    dateLabel: { type: String, default: '' },
    theme: { type: String, default: '' },
    morning: { type: activityBlockSchema, default: () => ({ title: 'Morning Exploration' }) },
    afternoon: { type: activityBlockSchema, default: () => ({ title: 'Afternoon Sightseeing' }) },
    evening: { type: activityBlockSchema, default: () => ({ title: 'Evening Leisure' }) },
    dailyEstimatedCostINR: { type: Number, default: 0 },
    dayTips: { type: String, default: '' },
  },
  { _id: false }
);

const attractionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: 'Sightseeing' },
    description: { type: String, default: '' },
    location: { type: String, default: '' },
    bestTimeToVisit: { type: String, default: '' },
    estimatedEntryFeeINR: { type: Number, default: 0 },
    isHiddenGem: { type: Boolean, default: false },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const agentExecutionSchema = new mongoose.Schema(
  {
    agentId: { type: String, required: true },
    name: { type: String, required: true },
    task: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'completed',
    },
    durationMs: { type: Number, default: 0 },
    summary: { type: String, default: '' },
    error: { type: String, default: '' },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, trim: true, default: '' },
    source: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    durationDays: { type: Number, required: true, min: 1 },
    travellers: { type: Number, required: true, min: 1 },
    budget: { type: Number, required: true, min: 500 },
    currency: { type: String, default: 'INR' },
    travelStyle: {
      type: String,
      required: true,
      enum: ['Budget', 'Moderate', 'Luxury', 'Adventure', 'Family', 'Romantic'],
    },
    interests: {
      type: [String],
      default: [],
    },
    preferredTransport: { type: String, default: 'Any' },
    additionalRequirements: { type: String, default: '' },
    isSaved: { type: Boolean, default: true },
    userNotes: { type: String, default: '' },

    overview: {
      summary: { type: String, default: '' },
      highlights: { type: [String], default: [] },
      bestSeasonNote: { type: String, default: '' },
      budgetStatus: {
        type: String,
        enum: ['within_budget', 'tight_budget', 'exceeds_budget'],
        default: 'within_budget',
      },
      consistencyNotes: { type: [String], default: [] },
    },

    itinerary: {
      type: [dayItinerarySchema],
      default: [],
    },

    budgetBreakdown: {
      transportation: { type: Number, default: 0 },
      accommodation: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      activities: { type: Number, default: 0 },
      miscellaneous: { type: Number, default: 0 },
      totalEstimated: { type: Number, default: 0 },
      perPersonEstimated: { type: Number, default: 0 },
      budgetDifference: { type: Number, default: 0 },
      savingTips: { type: [String], default: [] },
      tierOptions: {
        low: {
          estimatedTotalINR: { type: Number, default: 0 },
          description: { type: String, default: '' },
        },
        medium: {
          estimatedTotalINR: { type: Number, default: 0 },
          description: { type: String, default: '' },
        },
        premium: {
          estimatedTotalINR: { type: Number, default: 0 },
          description: { type: String, default: '' },
        },
      },
    },

    accommodation: {
      disclaimer: {
        type: String,
        default:
          'Prices and availability shown below are AI-generated estimates for planning purposes, not live booking quotes.',
      },
      recommendations: [
        {
          name: { type: String },
          category: { type: String },
          neighborhood: { type: String },
          estimatedPricePerNightINR: { type: Number, default: 0 },
          estimatedTotalStayINR: { type: Number, default: 0 },
          reasons: { type: String },
          suitability: { type: String },
        },
      ],
    },

    transportation: {
      disclaimer: {
        type: String,
        default:
          'Transport fares and schedules are AI-estimated ranges, not real-time carrier pricing or live availability.',
      },
      intercityOptions: [
        {
          mode: { type: String },
          routeSummary: { type: String },
          estimatedCostPerPersonINR: { type: Number, default: 0 },
          estimatedDuration: { type: String },
          convenienceRating: { type: String },
          notes: { type: String },
        },
      ],
      localOptions: [
        {
          mode: { type: String },
          estimatedDailyCostINR: { type: Number, default: 0 },
          whenToUse: { type: String },
        },
      ],
      recommendedOption: { type: String, default: '' },
    },

    attractions: {
      type: [attractionSchema],
      default: [],
    },

    travelTips: {
      packingRecommendations: { type: [String], default: [] },
      weatherConsiderations: { type: [String], default: [] },
      localFoodSuggestions: [
        {
          dish: { type: String },
          description: { type: String },
          estimatedPriceINR: { type: String },
          whereToTry: { type: String },
        },
      ],
      safetyTips: { type: [String], default: [] },
      culturalEtiquette: { type: [String], default: [] },
    },

    weatherInfo: {
      available: { type: Boolean, default: false },
      status: {
        type: String,
        enum: ['available', 'partial', 'unavailable'],
        default: 'unavailable',
      },
      source: { type: String, default: 'Open-Meteo' },
      summary: { type: String, default: '' },
      schedulingGuidance: { type: String, default: '' },
      advisorySource: { type: String, default: '' },
      temperatureMinC: { type: Number, default: null },
      temperatureMaxC: { type: Number, default: null },
      dailyForecast: [
        {
          date: { type: String },
          tempMinC: { type: Number },
          tempMaxC: { type: Number },
          precipitationProb: { type: Number },
          condition: { type: String },
        },
      ],
    },

    coordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
      displayName: { type: String, default: '' },
      source: { type: String, default: 'OpenStreetMap Nominatim' },
    },

    agentExecution: {
      modelUsed: { type: String, default: '' },
      totalDurationMs: { type: Number, default: 0 },
      steps: { type: [agentExecutionSchema], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

const Trip = mongoose.model('Trip', tripSchema);
export default Trip;
