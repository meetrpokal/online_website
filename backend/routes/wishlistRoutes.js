import { Router } from 'express';
import {
  getWishlist,
  mergeGuestWishlist,
  removeWishlistItem,
  toggleWishlistItem,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getWishlist);
router.post('/merge', mergeGuestWishlist);
router.post('/toggle', toggleWishlistItem);
router.delete('/:productId', removeWishlistItem);

export default router;
