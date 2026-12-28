import express from 'express';
import { getPayments, handleRazorpayWebhook } from '../controllers/paymentController';
import { protectAdmin } from '../middlewares/authMiddleware';

const router = express.Router();

router.post('/webhook', handleRazorpayWebhook);
router.get('/', protectAdmin, getPayments);

export default router;
