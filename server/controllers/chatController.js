import Trip from '../models/Trip.js';
import Conversation from '../models/Conversation.js';
import { runTravelAssistantChat } from '../agents/travelAssistantAgent.js';
import { toPositiveNumber } from '../utils/parseAIResponse.js';

/**
 * @desc    Fetch conversation history for a trip
 * @route   GET /api/chat/:tripId
 * @access  Private
 */
export async function getConversation(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.tripId, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    let conversation = await Conversation.findOne({ tripId: trip._id, userId: req.user._id });
    if (!conversation) {
      conversation = await Conversation.create({
        userId: req.user._id,
        tripId: trip._id,
        messages: [],
      });
    }

    res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Send a message to the Travel Assistant Agent for a saved trip
 * @route   POST /api/chat/:tripId
 * @access  Private
 */
export async function sendChatMessage(req, res, next) {
  try {
    const { message } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400);
      throw new Error('Please enter a message for the Travel Assistant.');
    }

    const trip = await Trip.findOne({ _id: req.params.tripId, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    let conversation = await Conversation.findOne({ tripId: trip._id, userId: req.user._id });
    if (!conversation) {
      conversation = new Conversation({
        userId: req.user._id,
        tripId: trip._id,
        messages: [],
      });
    }

    const trimmedMsg = message.trim();
    const aiResponse = await runTravelAssistantChat({
      trip,
      history: conversation.messages,
      userMessage: trimmedMsg,
    });

    conversation.messages.push({
      role: 'user',
      content: trimmedMsg,
    });

    conversation.messages.push({
      role: 'assistant',
      content: aiResponse.reply,
      suggestedModification: aiResponse.suggestedModification,
    });

    await conversation.save();

    const latestAssistantMsg = conversation.messages[conversation.messages.length - 1];

    res.json({
      success: true,
      reply: aiResponse.reply,
      message: latestAssistantMsg,
      conversation,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Apply a confirmed AI-suggested modification from chat to the saved Trip
 * @route   POST /api/chat/:tripId/apply/:messageId
 * @access  Private
 */
export async function applyChatModification(req, res, next) {
  try {
    const trip = await Trip.findOne({ _id: req.params.tripId, userId: req.user._id });
    if (!trip) {
      res.status(404);
      throw new Error('Trip not found.');
    }

    const conversation = await Conversation.findOne({ tripId: trip._id, userId: req.user._id });
    if (!conversation) {
      res.status(404);
      throw new Error('Conversation not found.');
    }

    const targetMsg = conversation.messages.id(req.params.messageId);
    if (!targetMsg || !targetMsg.suggestedModification?.hasChanges) {
      res.status(400);
      throw new Error('No applicable trip modification found on that message.');
    }

    if (targetMsg.suggestedModification.applied) {
      return res.json({
        success: true,
        alreadyApplied: true,
        trip,
        conversation,
      });
    }

    const patch = targetMsg.suggestedModification.patch || {};

    if (Array.isArray(patch.itinerary) && patch.itinerary.length > 0) {
      trip.itinerary = patch.itinerary;
    }

    if (patch.budgetBreakdown && typeof patch.budgetBreakdown === 'object') {
      const b = patch.budgetBreakdown;
      const transportation = toPositiveNumber(b.transportation, trip.budgetBreakdown.transportation);
      const accommodation = toPositiveNumber(b.accommodation, trip.budgetBreakdown.accommodation);
      const food = toPositiveNumber(b.food, trip.budgetBreakdown.food);
      const activities = toPositiveNumber(b.activities, trip.budgetBreakdown.activities);
      const miscellaneous = toPositiveNumber(b.miscellaneous, trip.budgetBreakdown.miscellaneous);
      const totalEstimated = transportation + accommodation + food + activities + miscellaneous;

      trip.budgetBreakdown = {
        ...trip.budgetBreakdown.toObject(),
        transportation,
        accommodation,
        food,
        activities,
        miscellaneous,
        totalEstimated,
        perPersonEstimated: Math.round(totalEstimated / Math.max(1, trip.travellers)),
        budgetDifference: trip.budget - totalEstimated,
        ...(Array.isArray(b.savingTips) ? { savingTips: b.savingTips } : {}),
      };
    }

    if (patch.accommodation && typeof patch.accommodation === 'object') {
      trip.accommodation = {
        ...trip.accommodation.toObject(),
        ...patch.accommodation,
      };
    }

    if (patch.travelTips && typeof patch.travelTips === 'object') {
      trip.travelTips = {
        ...trip.travelTips.toObject(),
        ...patch.travelTips,
      };
    }

    await trip.save();

    targetMsg.suggestedModification.applied = true;
    targetMsg.suggestedModification.appliedAt = new Date();
    await conversation.save();

    res.json({
      success: true,
      trip,
      conversation,
    });
  } catch (error) {
    next(error);
  }
}
