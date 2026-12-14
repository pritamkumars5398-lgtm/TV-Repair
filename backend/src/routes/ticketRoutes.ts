import express from 'express';
import multer from 'multer';
import {
  getTickets,
  updateTicket,
  uploadTicketMedia,
  deleteTicketMedia,
} from '../controllers/ticketController';
import { protectAdmin } from '../middlewares/authMiddleware';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // Up to 50MB for repair videos/photos
});

router.get('/', protectAdmin, getTickets);
router.put('/:id', protectAdmin, updateTicket);
router.post('/:id/media', protectAdmin, upload.single('file'), uploadTicketMedia);
router.delete('/:id/media', protectAdmin, deleteTicketMedia);

export default router;
