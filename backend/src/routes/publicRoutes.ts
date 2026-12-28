import express from 'express';
import { createPublicInquiry } from '../controllers/leadController';
import {
  getPublicPaymentConfig,
  createBooking,
  verifyPayment,
  trackTicket,
  respondToEstimate,
  resendConfirmationSMS,
  createPublicTrackPaymentOrder,
  verifyPublicTrackPayment,
} from '../controllers/publicBookingController';

const router = express.Router();

router.post('/inquiries', createPublicInquiry);
router.post('/leads', createPublicInquiry);

router.get('/payment-config', getPublicPaymentConfig);
router.post('/bookings', createBooking);
router.post('/bookings/verify-payment', verifyPayment);
router.post('/bookings/:ticketId/resend-confirmation', resendConfirmationSMS);

router.get('/track/:ticketId', trackTicket);
router.post('/track/:ticketId/estimate-response', respondToEstimate);
router.post('/track/:ticketId/payment-order', createPublicTrackPaymentOrder);
router.post('/track/:ticketId/verify-payment', verifyPublicTrackPayment);

export default router;
