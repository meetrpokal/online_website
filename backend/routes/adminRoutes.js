import { Router } from 'express';
import multer from 'multer';
import {
  adjustInventoryStock,
  createAdminProduct,
  deleteAdminProduct,
  getAdminCustomerDetail,
  getAdminProduct,
  getDashboardStats,
  getUploadStatus,
  listAdminCustomers,
  listAdminOrders,
  listAdminProducts,
  listInventory,
  toggleAdminProductStatus,
  toggleCustomerStatus,
  updateAdminOrderStatus,
  updateAdminProduct,
  uploadProductImages,
} from '../controllers/adminController.js';
import {
  adminAssignAwb,
  adminCancelShipment,
  adminCreateShipment,
  adminRequestPickup,
  adminSyncTracking,
} from '../controllers/shippingController.js';
import { protect, requireRole } from '../middleware/authMiddleware.js';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max per image
    files: 6,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      const err = new Error('Only JPG, PNG, and WEBP image files are allowed.');
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const router = Router();

// Strictly protect ALL admin routes with JWT + admin role verification
router.use(protect, requireRole('admin'));

// Dashboard
router.get('/dashboard', getDashboardStats);

// Products CRUD
router.get('/products', listAdminProducts);
router.get('/products/:id', getAdminProduct);
router.post('/products', createAdminProduct);
router.put('/products/:id', updateAdminProduct);
router.patch('/products/:id/status', toggleAdminProductStatus);
router.delete('/products/:id', deleteAdminProduct);

// Image Uploads (Cloudinary)
router.get('/uploads/status', getUploadStatus);
router.post('/uploads/images', upload.array('images', 6), uploadProductImages);

// Orders & Shiprocket Shipping Management
router.get('/orders', listAdminOrders);
router.patch('/orders/:id/status', updateAdminOrderStatus);
router.post('/orders/:id/shipment', adminCreateShipment);
router.post('/orders/:id/awb', adminAssignAwb);
router.post('/orders/:id/pickup', adminRequestPickup);
router.post('/orders/:id/tracking/sync', adminSyncTracking);
router.post('/orders/:id/shipment/cancel', adminCancelShipment);

// Customers
router.get('/customers', listAdminCustomers);
router.get('/customers/:id', getAdminCustomerDetail);
router.patch('/customers/:id/status', toggleCustomerStatus);

// Inventory
router.get('/inventory', listInventory);
router.post('/inventory/:productId/adjust', adjustInventoryStock);

export default router;
