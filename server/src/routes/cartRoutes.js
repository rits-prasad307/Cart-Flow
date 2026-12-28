import { Router } from 'express';
import {
  getCart,
  previewCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
  syncGuestCart,
  applyCouponToCart,
  removeCouponFromCart,
} from '../controllers/cartController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  cartItemAddSchema,
  cartItemUpdateSchema,
  cartSyncSchema,
  applyCouponSchema,
} from '../validators/orderValidators.js';

const router = Router();

// Public server-side pricing preview for guest carts (never trusts client prices)
router.post('/preview', previewCart);

// Authenticated cart routes
router.use(authenticate);
router.get('/', getCart);
router.post('/items', validate(cartItemAddSchema), addCartItem);
router.patch('/items/:itemId', validate(cartItemUpdateSchema), updateCartItem);
router.delete('/items/:itemId', removeCartItem);
router.delete('/', clearCart);
router.post('/sync', validate(cartSyncSchema), syncGuestCart);
router.post('/coupon', validate(applyCouponSchema), applyCouponToCart);
router.delete('/coupon', removeCouponFromCart);

export default router;
