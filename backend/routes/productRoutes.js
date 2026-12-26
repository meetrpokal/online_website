import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getCategories,
  getFeaturedProducts,
  getProductBySlug,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

// Public storefront endpoints
router.get('/', listProducts);
router.get('/categories', getCategories);
router.get('/featured', getFeaturedProducts);
router.get('/:slug', getProductBySlug);

// Admin-ready protected endpoints
router.post('/', protect, requireRole('admin'), createProduct);
router.put('/:id', protect, requireRole('admin'), updateProduct);
router.delete('/:id', protect, requireRole('admin'), deleteProduct);

export default router;
