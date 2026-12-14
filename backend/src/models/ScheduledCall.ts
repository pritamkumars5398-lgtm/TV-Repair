import mongoose from 'mongoose';

export type ScheduledCallType = 'post_delivery_feedback' | 'ticket_raised_support';

const scheduledCallSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    customerName: {
      type: String,
      trim: true,
    },
    callType: {
      type: String,
      enum: ['post_delivery_feedback', 'ticket_raised_support'],
      required: true,
    },
    scheduledFor: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    lastCallUUID: {
      type: String,
    },
    contextNote: {
      type: String,
    },
  },
  { timestamps: true }
);

const ScheduledCall = mongoose.model('ScheduledCall', scheduledCallSchema);

export default ScheduledCall;
