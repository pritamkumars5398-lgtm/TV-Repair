import express from 'express';
import {
  getDashboard,
  getRevenueChart,
  getLeadSourceChart,
  getCustomers,
  getTechnicians,
  getTechnicianReport,
  createTechnician,
  updateTechnician,
  getInventory,
  updateStock,
  getReports,
  assignTechnician,
  getNotifications,
  markNotificationRead,
  sendEstimateToCustomer,
  sendMessageToCustomer,
  globalSearch,
  getAdminSettings,
  updateAdminSettings,
  requestTicketPayment,
} from '../controllers/adminController';
import multer from 'multer';
import { uploadToCloudinary } from '../utils/cloudinary';
import AppSetting from '../models/AppSetting';

const router = express.Router();
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Global Search
router.get('/search', globalSearch);

// Notifications
router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);

router.get('/dashboard', getDashboard);
router.get('/reports/revenue', getRevenueChart);
router.get('/reports/lead-sources', getLeadSourceChart);
router.get('/reports/technicians', getTechnicianReport);
router.get('/customers', getCustomers);
router.route('/technicians')
  .get(getTechnicians)
  .post(createTechnician);
router.put('/technicians/:id', updateTechnician);
router.get('/inventory', getInventory);
router.put('/inventory/:id/stock', updateStock);
router.get('/reports', getReports);
router.post('/tickets/:ticketId/assign', assignTechnician);
router.post('/tickets/:ticketId/send-estimate', sendEstimateToCustomer);
router.post('/tickets/:ticketId/send-message', sendMessageToCustomer);
router.post('/tickets/:ticketId/payment-request', requestTicketPayment);

router.route('/settings')
  .get(getAdminSettings)
  .put(updateAdminSettings);

// General image upload route
router.post('/upload-image', upload.single('image'), async (req, res) => {
  try {
    const file = req.file as Express.Multer.File | undefined;
    if (!file) {
      return res.status(400).json({ success: false, message: 'No image provided' });
    }
    const imageUrl = await uploadToCloudinary(file.buffer, 'admin_uploads');
    res.json({ success: true, imageUrl });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Upload failed' });
  }
});

const AVAILABLE_AI_VOICES = [
  { id: 'Aoede', label: 'Aoede (Priya — Warm Female, Default)' },
  { id: 'Kore', label: 'Kore (Calm Female)' },
  { id: 'Leda', label: 'Leda (Bright Female)' },
  { id: 'Zephyr', label: 'Zephyr (Soft Neutral)' },
  { id: 'Puck', label: 'Puck (Energetic Male)' },
  { id: 'Charon', label: 'Charon (Deep Male)' },
];

router.get('/voice-config', async (_req, res) => {
  try {
    const [voiceSetting, enabledSetting] = await Promise.all([
      AppSetting.findOne({ key: 'ai_voice_name' }).lean(),
      AppSetting.findOne({ key: 'ai_voice_enabled' }).lean(),
    ]);
    res.json({
      success: true,
      voiceName: (voiceSetting?.value as string) || process.env.GEMINI_LIVE_VOICE || 'Aoede',
      aiEnabled: enabledSetting?.value !== false,
      availableVoices: AVAILABLE_AI_VOICES,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to load voice config' });
  }
});

router.put('/voice-config', async (req, res) => {
  try {
    const updates: Promise<any>[] = [];
    let voiceName = req.body?.voiceName !== undefined ? String(req.body.voiceName).trim() : undefined;

    if (voiceName !== undefined) {
      if (!AVAILABLE_AI_VOICES.some((v) => v.id === voiceName)) {
        return res.status(400).json({ success: false, message: 'Invalid AI voice selection' });
      }
      updates.push(
        AppSetting.findOneAndUpdate(
          { key: 'ai_voice_name' },
          { $set: { value: voiceName } },
          { upsert: true, new: true }
        )
      );
    }

    if (typeof req.body?.aiEnabled === 'boolean') {
      updates.push(
        AppSetting.findOneAndUpdate(
          { key: 'ai_voice_enabled' },
          { $set: { value: req.body.aiEnabled } },
          { upsert: true, new: true }
        )
      );
    }

    await Promise.all(updates);
    const [voiceSetting, enabledSetting] = await Promise.all([
      AppSetting.findOne({ key: 'ai_voice_name' }).lean(),
      AppSetting.findOne({ key: 'ai_voice_enabled' }).lean(),
    ]);

    res.json({
      success: true,
      voiceName: (voiceSetting?.value as string) || process.env.GEMINI_LIVE_VOICE || 'Aoede',
      aiEnabled: enabledSetting?.value !== false,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Failed to save voice config' });
  }
});

export default router;
