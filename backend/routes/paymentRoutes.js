import { Router } from 'express';
import {
  createRazorpayOrder,
  getPaymentStatus,
  handleRazorpayWebhook,
  reportPaymentFailure,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

// Public safe status
router.get('/status', getPaymentStatus);

// Razorpay webhook (authenticated strictly by HMAC SHA256 x-razorpay-signature)
router.post('/webhook', handleRazorpayWebhook);

// Customer-authenticated checkout endpoints
router.post('/razorpay/order', protect, createRazorpayOrder);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.post('/razorpay/failure', protect, reportPaymentFailure);

export default router;
