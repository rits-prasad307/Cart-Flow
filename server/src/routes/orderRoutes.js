import { Router } from 'express';
import {
  createCheckoutOrder,
  listMyOrders,
  getMyOrder,
  requestOrderCancellation,
} from '../controllers/orderController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  checkoutCreateOrderSchema,
  cancelOrderRequestSchema,
} from '../validators/orderValidators.js';

const router = Router();

router.use(authenticate);
router.post('/checkout', validate(checkoutCreateOrderSchema), createCheckoutOrder);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);
router.post('/:id/cancel', validate(cancelOrderRequestSchema), requestOrderCancellation);

export default router;
