import { Router } from 'express';
import mongoose from 'mongoose';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import categoryRoutes from './categoryRoutes.js';
import productRoutes from './productRoutes.js';
import cartRoutes from './cartRoutes.js';
import wishlistRoutes from './wishlistRoutes.js';
import orderRoutes from './orderRoutes.js';
import paymentRoutes from './paymentRoutes.js';
import adminRoutes from './adminRoutes.js';
import { validateCoupon, listPublicCoupons } from '../controllers/couponController.js';
import { getFeaturedTestimonials } from '../controllers/reviewController.js';
import {
  getPublicSettings,
  subscribeNewsletter,
  submitContact,
} from '../controllers/miscController.js';
import { validate } from '../middleware/validate.js';
import { formLimiter } from '../middleware/rateLimiter.js';
import { newsletterSchema, contactSchema } from '../validators/adminValidators.js';
import { env, isRazorpayConfigured, isEmailConfigured } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    success: true,
    service: 'cart-flow-api',
    timestamp: new Date().toISOString(),
    database: {
      connected: dbConnected,
      mode: env.useMemoryDb ? 'ephemeral_memory' : 'persistent',
    },
    payments: {
      mode: isRazorpayConfigured() ? 'razorpay' : 'demo',
      webhookSecretConfigured: Boolean(env.razorpayWebhookSecret),
    },
    email: {
      configured: isEmailConfigured(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/admin', adminRoutes);

router.get('/coupons/public', listPublicCoupons);
router.post('/coupons/validate', validateCoupon);
router.get('/testimonials', getFeaturedTestimonials);
router.get('/settings', getPublicSettings);
router.post('/newsletter', formLimiter, validate(newsletterSchema), subscribeNewsletter);
router.post('/contact', formLimiter, validate(contactSchema), submitContact);

export default router;
