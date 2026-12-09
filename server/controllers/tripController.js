import Trip from '../models/Trip.js';
import Conversation from '../models/Conversation.js';
import { orchestrateTripPlan } from '../agents/orchestratorAgent.js';
import { validateTripInput } from '../utils/validateTrip.js';

function buildTripDocPayload(userId, normalizedInput, orchestratedPlan) {
  return {
    userId,
    title: orchestratedPlan.title,
    source: normalizedInput.source,
    destination: normalizedInput.destination,
    startDate: normalizedInput.startDate,
    endDate: normalizedInput.endDate,
    durationDays: normalizedInput.durationDays,
    travellers: normalizedInput.travellers,
    budget: normalizedInput.budget,
    currency: 'INR',
    travelStyle: normalizedInput.travelStyle,
    interests: normalizedInput.interests,
    preferredTransport: normalizedInput.preferredTransport,
    additionalRequirements: normalizedInput.additionalRequirements,
    isSaved: true,
    overview: orchestratedPlan.overview,
    itinerary: orchestratedPlan.itinerary,
    budgetBreakdown: orchestratedPlan.budgetBreakdown,
    accommodation: orchestratedPlan.accommodation,
    transportation: orchestratedPlan.transportation,
    attractions: orchestratedPlan.attractions,
    travelTips: orchestratedPlan.travelTips,
    weatherInfo: orchestratedPlan.weatherInfo,
    coordinates: orchestratedPlan.coordinates,
    agentExecution: orchestratedPlan.agentExecution,
  };
}

/**
 * @desc    Generate a complete multi-agent trip plan and save to MongoDB (standard JSON)
 * @route   POST /api/trips/generate
 * @access  Private
 */
export async function generateTrip(req, res, next) {
  try {
    const validation = validateTripInput(req.body);
    if (!validation.valid) {
      res.status(400);
      throw new Error(validation.errors.join(' '));
    }

    const orchestrated = await orchestrateTripPlan(validation.normalized);
    const trip = await Trip.create(buildTripDocPayload(req.user._id, validation.normalized, orchestrated));

    res.status(201).json({
      success: true,
      trip,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Generate a multi-agent trip plan with real-time Server-Sent Events (SSE) progress
 * @route   POST /api/trips/generate/stream
 * @access  Private
 */
export async function generateTripStream(req, res) {
  const validation = validateTripInput(req.body);
  if (!validation.valid) {
    return res.status(400).json({
      success: false,
      message: validation.errors.join(' '),
    });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const sendEvent = (event, payload) => {
    if (clientClosed) return;
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const orchestrated = await orchestrateTripPlan(validation.normalized, (progress) => {
      sendEvent('progress', progress);
    });

    const trip = await Trip.create(buildTripDocPayload(req.user._id, validation.normalized, orchestrated));
    sendEvent('complete', { success: true, trip });
    res.end();
  } catch (error) {
    sendEvent('error', {
      success: false,
      message: error.message || 'Multi-agent orchestration failed.',
      code: error.code || 'ORCHESTRATION_ERROR',
      statusCode: error.statusCode || 500,
    });
    res.end();
  }
}

/**
 * @desc    Get all trips for authenticated user
 * @route   GET /api/trips
 * @access  Private
 */
export async function getTrips(req, res, next) {
  try {
    const trips = await Trip.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({
      success: true,
      count: trips.length,
      trips,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get single trip by ID
 * @route   GET /api/trips/:id
 * @access  Private
 */
export async function getTripById(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }
    res.json({
      success: true,
      trip,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Update saved trip details, notes, or itinerary
 * @route   PUT /api/trips/:id
 * @access  Private
 */
export async function updateTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    const allowedFields = [
      'title',
      'budget',
      'travellers',
      'travelStyle',
      'interests',
      'preferredTransport',
      'additionalRequirements',
      'isSaved',
      'userNotes',
      'itinerary',
      'budgetBreakdown',
      'overview',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        trip[field] = req.body[field];
      }
    }

    const updated = await trip.save();
    res.json({
      success: true,
      trip: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Regenerate an existing trip using the multi-agent orchestrator
 * @route   POST /api/trips/:id/regenerate
 * @access  Private
 */
export async function regenerateTrip(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    const inputPayload = {
      source: req.body.source || trip.source,
      destination: req.body.destination || trip.destination,
      startDate: req.body.startDate || trip.startDate,
      endDate: req.body.endDate || trip.endDate,
      travellers: req.body.travellers || trip.travellers,
      budget: req.body.budget || trip.budget,
      travelStyle: req.body.travelStyle || trip.travelStyle,
      interests: req.body.interests || trip.interests,
      preferredTransport: req.body.preferredTransport || trip.preferredTransport,
      additionalRequirements:
        req.body.additionalRequirements !== undefined
          ? req.body.additionalRequirements
          : trip.additionalRequirements,
    };

    const validation = validateTripInput(inputPayload);
    if (!validation.valid) {
      res.status(400);
      throw new Error(validation.errors.join(' '));
    }

    const orchestrated = await orchestrateTripPlan(validation.normalized);
    Object.assign(trip, buildTripDocPayload(req.user._id, validation.normalized, orchestrated));
    const saved = await trip.save();

    res.json({
      success: true,
      trip: saved,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Delete a trip and its conversation history
 * @route   DELETE /api/trips/:id
 * @access  Private
 */
export async function deleteTrip(req, res, next) {
  try {
    const trip = await Trip.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    await Conversation.deleteMany({ tripId: trip._id, userId: req.user._id });

    res.json({
      success: true,
      message: 'Trip deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
