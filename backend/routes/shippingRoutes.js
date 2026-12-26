import { Router } from 'express';
import {
  checkOrderServiceability,
  getCustomerTracking,
  getShippingStatus,
  handleShiprocketWebhook,
} from '../controllers/shippingController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Public safe status
router.get('/status', getShippingStatus);

// Shiprocket tracking webhook (validated via x-api-key header matching SHIPROCKET_WEBHOOK_TOKEN)
router.post('/webhook', handleShiprocketWebhook);

// Customer-authenticated serviceability & tracking
router.post('/serviceability', protect, checkOrderServiceability);
router.get('/orders/:id/tracking', protect, getCustomerTracking);

export default router;
