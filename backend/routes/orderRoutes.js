import { Router } from 'express';
import {
  cancelOrder,
  createOrder,
  getMyOrderById,
  listMyOrders,
  previewOrder,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/my', listMyOrders);
router.get('/:id', getMyOrderById);
router.post('/preview', previewOrder);
router.post('/', createOrder);
router.post('/:id/cancel', cancelOrder);

export default router;
