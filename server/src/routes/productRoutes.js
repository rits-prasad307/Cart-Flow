import { Router } from 'express';
import {
  listProducts,
  getSearchSuggestions,
  getProductBySlug,
} from '../controllers/productController.js';
import { createProductReview } from '../controllers/reviewController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createReviewSchema } from '../validators/adminValidators.js';

const router = Router();

router.get('/', listProducts);
router.get('/suggestions', getSearchSuggestions);
router.get('/:slug', getProductBySlug);
router.post('/:productId/reviews', authenticate, validate(createReviewSchema), createProductReview);

export default router;
