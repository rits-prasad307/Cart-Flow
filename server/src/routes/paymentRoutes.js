import { Router } from 'express';
import {
  getCapabilities,
  verifyRazorpayPayment,
  verifyDemoPayment,
  reportPaymentFailure,
} from '../controllers/paymentController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  verifyRazorpaySchema,
  verifyDemoPaymentSchema,
  paymentFailureSchema,
} from '../validators/orderValidators.js';

const router = Router();

router.get('/capabilities', getCapabilities);
router.post('/verify/razorpay', authenticate, validate(verifyRazorpaySchema), verifyRazorpayPayment);
router.post('/verify/demo', authenticate, validate(verifyDemoPaymentSchema), verifyDemoPayment);
router.post('/report-failure', authenticate, validate(paymentFailureSchema), reportPaymentFailure);

export default router;
