import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { Order } from '../models/Order.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export async function recalculateProductRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { product: productId, status: 'approved' } },
    {
      $group: {
        _id: '$product',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        ratingAverage: stats ? Math.round(stats.avg * 10) / 10 : 0,
        ratingCount: stats ? stats.count : 0,
      },
    }
  );
}

export const createProductReview = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ _id: req.params.productId, isPublished: true });
  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }

  const existing = await Review.findOne({ product: product._id, user: req.user._id });
  if (existing) {
    return next(
      new AppError('You have already submitted a review for this product.', 409, 'ALREADY_REVIEWED')
    );
  }

  const hasPurchased = await Order.exists({
    user: req.user._id,
    'items.product': product._id,
    paymentStatus: { $in: ['paid', 'demo_paid'] },
  });

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    authorName: req.user.name,
    rating: req.body.rating,
    title: req.body.title,
    comment: req.body.comment,
    status: 'approved',
    isVerifiedPurchase: Boolean(hasPurchased),
    isDemo: false,
  });

  await recalculateProductRating(product._id);

  res.status(201).json({
    success: true,
    message: 'Thank you for sharing your review.',
    data: { review },
  });
});

export const getFeaturedTestimonials = asyncHandler(async (_req, res) => {
  const reviews = await Review.find({ status: 'approved', rating: { $gte: 4 } })
    .populate('product', 'name slug')
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  res.json({ success: true, data: { testimonials: reviews } });
});
