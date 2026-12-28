import { Router } from 'express';
import {
  getDashboardAnalytics,
  adminListProducts,
  adminGetProduct,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminUploadProductImages,
  adminListCategories,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminListOrders,
  adminGetOrder,
  adminUpdateOrder,
  adminListUsers,
  adminUpdateUserStatus,
  adminListCoupons,
  adminCreateCoupon,
  adminUpdateCoupon,
  adminDeleteCoupon,
  adminListReviews,
  adminUpdateReviewStatus,
  adminDeleteReview,
  adminGetSettings,
  adminUpdateSettings,
  adminListMessages,
} from '../controllers/adminController.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { imageUpload } from '../middleware/upload.js';
import {
  adminProductSchema,
  adminCategorySchema,
  adminOrderUpdateSchema,
  adminUserStatusSchema,
  adminCouponSchema,
  adminReviewStatusSchema,
  adminSettingsSchema,
} from '../validators/adminValidators.js';

const router = Router();

// Strictly protect EVERY admin endpoint with authentication + admin role check
router.use(authenticate, requireRole('admin'));

router.get('/analytics', getDashboardAnalytics);

// Products
router.get('/products', adminListProducts);
router.get('/products/:id', adminGetProduct);
router.post('/products', validate(adminProductSchema), adminCreateProduct);
router.put('/products/:id', validate(adminProductSchema), adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);
router.post('/uploads/images', imageUpload.array('images', 6), adminUploadProductImages);

// Categories
router.get('/categories', adminListCategories);
router.post('/categories', validate(adminCategorySchema), adminCreateCategory);
router.put('/categories/:id', validate(adminCategorySchema), adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

// Orders
router.get('/orders', adminListOrders);
router.get('/orders/:id', adminGetOrder);
router.patch('/orders/:id', validate(adminOrderUpdateSchema), adminUpdateOrder);

// Users
router.get('/users', adminListUsers);
router.patch('/users/:id/status', validate(adminUserStatusSchema), adminUpdateUserStatus);

// Coupons
router.get('/coupons', adminListCoupons);
router.post('/coupons', validate(adminCouponSchema), adminCreateCoupon);
router.put('/coupons/:id', validate(adminCouponSchema), adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

// Reviews
router.get('/reviews', adminListReviews);
router.patch('/reviews/:id', validate(adminReviewStatusSchema), adminUpdateReviewStatus);
router.delete('/reviews/:id', adminDeleteReview);

// Settings & Inbox
router.get('/settings', adminGetSettings);
router.put('/settings', validate(adminSettingsSchema), adminUpdateSettings);
router.get('/messages', adminListMessages);

export default router;
