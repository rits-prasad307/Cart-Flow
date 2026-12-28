import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getWishlist = asyncHandler(async (req, res) => {
  await req.user.populate({
    path: 'wishlist',
    match: { isPublished: true },
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    data: { items: req.user.wishlist || [] },
  });
});

export const addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const product = await Product.findOne({ _id: productId, isPublished: true });
  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }

  const exists = req.user.wishlist.some((id) => String(id) === String(productId));
  if (!exists) {
    req.user.wishlist.push(product._id);
    await req.user.save();
  }

  await req.user.populate({
    path: 'wishlist',
    match: { isPublished: true },
    populate: { path: 'category', select: 'name slug' },
  });

  res.status(201).json({
    success: true,
    message: 'Saved to your wishlist.',
    data: { items: req.user.wishlist },
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  req.user.wishlist = req.user.wishlist.filter((id) => String(id) !== String(productId));
  await req.user.save();

  await req.user.populate({
    path: 'wishlist',
    match: { isPublished: true },
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    message: 'Removed from wishlist.',
    data: { items: req.user.wishlist },
  });
});

export const syncWishlist = asyncHandler(async (req, res) => {
  const productIds = Array.isArray(req.body.productIds) ? req.body.productIds : [];
  if (productIds.length > 0) {
    const validProducts = await Product.find({
      _id: { $in: productIds },
      isPublished: true,
    }).select('_id');

    const existing = new Set(req.user.wishlist.map((id) => String(id)));
    for (const p of validProducts) {
      if (!existing.has(String(p._id))) {
        req.user.wishlist.push(p._id);
      }
    }
    await req.user.save();
  }

  await req.user.populate({
    path: 'wishlist',
    match: { isPublished: true },
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    data: { items: req.user.wishlist },
  });
});
