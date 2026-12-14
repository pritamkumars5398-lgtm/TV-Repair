import express from 'express';
import { submitFeedback, getAdminFeedbacks, getPublicFeedbacks } from '../controllers/feedbackController';
import { protectAdmin } from '../middlewares/authMiddleware';

const router = express.Router();

router.get('/public', getPublicFeedbacks);
router.post('/', submitFeedback);
router.get('/admin', protectAdmin, getAdminFeedbacks);

export default router;
