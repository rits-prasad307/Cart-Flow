import { Coupon } from '../models/Coupon.js';
import { evaluateCoupon } from '../services/pricingService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const validateCoupon = asyncHandler(async (req, res, next) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);

  if (!code) {
    return next(new AppError('Please enter a coupon code.', 400, 'INVALID_COUPON'));
  }

  const result = await evaluateCoupon(code, subtotal);
  if (result.error) {
    return next(new AppError(result.error, 400, 'INVALID_COUPON'));
  }

  res.json({
    success: true,
    message: `Coupon "${code}" is valid.`,
    data: {
      coupon: {
        code: result.coupon.code,
        description: result.coupon.description,
        discountType: result.coupon.discountType,
        discountValue: result.coupon.discountValue,
        discountAmount: result.discountAmount,
      },
    },
  });
});

export const listPublicCoupons = asyncHandler(async (_req, res) => {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  })
    .select('code description discountType discountValue minOrderValue maxDiscountAmount expiresAt')
    .sort({ createdAt: -1 })
    .limit(5)
    .lean();

  res.json({ success: true, data: { coupons } });
});
