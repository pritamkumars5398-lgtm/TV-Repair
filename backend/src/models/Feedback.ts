import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    message: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ['feedback', 'complaint'],
      default: 'feedback',
    },
    source: {
      type: String,
      default: 'web',
    },
    ticketId: {
      type: String,
      trim: true,
    },
    serviceType: {
      type: String,
      trim: true,
    },
    published: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

feedbackSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

export default Feedback;
