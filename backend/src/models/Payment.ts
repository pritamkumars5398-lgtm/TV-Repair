import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    paymentType: {
      type: String,
      enum: ['VISIT_FEE', 'REPAIR_ESTIMATE', 'TRANSPORT_FEE', 'INVOICE', 'OTHER'],
      default: 'VISIT_FEE',
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'CAPTURED', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    razorpayOrderId: {
      type: String,
    },
    razorpayPaymentId: {
      type: String,
    },
    razorpaySignature: {
      type: String,
    },
    method: {
      type: String,
    },
    paidAt: {
      type: Date,
    },
    failureReason: {
      type: String,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

paymentSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
