import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    suggestedModification: {
      hasChanges: { type: Boolean, default: false },
      summary: { type: String, default: '' },
      patch: {
        itinerary: { type: mongoose.Schema.Types.Mixed, default: null },
        budgetBreakdown: { type: mongoose.Schema.Types.Mixed, default: null },
        accommodation: { type: mongoose.Schema.Types.Mixed, default: null },
        travelTips: { type: mongoose.Schema.Types.Mixed, default: null },
      },
      applied: { type: Boolean, default: false },
      appliedAt: { type: Date, default: null },
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ userId: 1, tripId: 1 }, { unique: true });

const Conversation = mongoose.model('Conversation', conversationSchema);
export default Conversation;
