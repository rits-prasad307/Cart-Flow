import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listCategories = asyncHandler(async (req, res) => {
  const query = { isActive: true };
  if (req.query.featured === 'true') {
    query.isFeatured = true;
  }

  const categories = await Category.find(query).sort({ displayOrder: 1, name: 1 }).lean();

  const counts = await Product.aggregate([
    { $match: { isPublished: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({ success: true, data: { categories: data } });
});

export const getCategoryBySlug = asyncHandler(async (req, res, next) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!category) {
    return next(new AppError('Category not found.', 404, 'NOT_FOUND'));
  }
  const productCount = await Product.countDocuments({
    category: category._id,
    isPublished: true,
  });

  res.json({
    success: true,
    data: { category: { ...category, productCount } },
  });
});
