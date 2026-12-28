import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex } from '../utils/sanitize.js';

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { salePrice: 1, price: 1 },
  price_desc: { price: -1 },
  popular: { salesCount: -1, ratingAverage: -1 },
  rating: { ratingAverage: -1, ratingCount: -1 },
};

export const listProducts = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    newArrival,
    bestSeller,
    tag,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isPublished: true };

  if (q && String(q).trim()) {
    const safeRegex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { shortDescription: safeRegex },
      { description: safeRegex },
      { brand: safeRegex },
      { tags: safeRegex },
      { sku: safeRegex },
    ];
  }

  if (category && String(category).trim()) {
    const slugs = String(category)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cats = await Category.find({ slug: { $in: slugs }, isActive: true }).select('_id');
    filter.category = { $in: cats.map((c) => c._id) };
  }

  if (brand && String(brand).trim()) {
    const brands = String(brand)
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean)
      .map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i'));
    filter.brand = { $in: brands };
  }

  if (featured === 'true') filter.isFeatured = true;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (tag && String(tag).trim()) {
    filter.tags = new RegExp(`^${escapeRegex(String(tag).trim())}$`, 'i');
  }

  if (minRating !== undefined && minRating !== '') {
    const ratingVal = Number(minRating);
    if (Number.isFinite(ratingVal) && ratingVal > 0) {
      filter.ratingAverage = { $gte: ratingVal };
    }
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  const priceMin = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
  const priceMax = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;

  if (
    (priceMin !== null && Number.isFinite(priceMin) && priceMin >= 0) ||
    (priceMax !== null && Number.isFinite(priceMax) && priceMax >= 0)
  ) {
    const exprConds = [];
    const effectiveExpr = { $ifNull: ['$salePrice', '$price'] };
    if (priceMin !== null && Number.isFinite(priceMin) && priceMin >= 0) {
      exprConds.push({ $gte: [effectiveExpr, priceMin] });
    }
    if (priceMax !== null && Number.isFinite(priceMax) && priceMax >= 0) {
      exprConds.push({ $lte: [effectiveExpr, priceMax] });
    }
    filter.$expr = exprConds.length === 1 ? exprConds[0] : { $and: exprConds };
  }

  const pageNum = Math.max(1, Math.floor(Number(page) || 1));
  const limitNum = Math.min(48, Math.max(1, Math.floor(Number(limit) || 12)));
  const skip = (pageNum - 1) * limitNum;

  const sortKey = Object.prototype.hasOwnProperty.call(SORT_OPTIONS, sort) ? sort : 'newest';

  let products;
  let total;

  if (sortKey === 'price_asc' || sortKey === 'price_desc') {
    const dir = sortKey === 'price_asc' ? 1 : -1;
    const pipeline = [
      { $match: filter },
      { $addFields: { computedPrice: { $ifNull: ['$salePrice', '$price'] } } },
      { $sort: { computedPrice: dir, createdAt: -1 } },
      {
        $facet: {
          items: [
            { $skip: skip },
            { $limit: limitNum },
            {
              $lookup: {
                from: 'categories',
                localField: 'category',
                foreignField: '_id',
                as: 'category',
              },
            },
            { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
            {
              $project: {
                computedPrice: 0,
                'category.description': 0,
                'category.__v': 0,
              },
            },
          ],
          meta: [{ $count: 'total' }],
        },
      },
    ];
    const [result] = await Product.aggregate(pipeline);
    products = result.items || [];
    total = result.meta[0]?.total || 0;
  } else {
    [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .sort(SORT_OPTIONS[sortKey])
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);
  }

  // Facets for filter sidebars
  const [brands, categories] = await Promise.all([
    Product.distinct('brand', { isPublished: true }),
    Category.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).select('name slug').lean(),
  ]);

  res.json({
    success: true,
    data: {
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
      facets: {
        brands: brands.filter(Boolean).sort(),
        categories,
      },
    },
  });
});

export const getSearchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return res.json({ success: true, data: { products: [], categories: [] } });
  }
  const safeRegex = new RegExp(escapeRegex(q), 'i');

  const [products, categories] = await Promise.all([
    Product.find({
      isPublished: true,
      $or: [{ name: safeRegex }, { brand: safeRegex }, { tags: safeRegex }],
    })
      .select('name slug price salePrice images brand')
      .limit(6)
      .lean(),
    Category.find({ isActive: true, name: safeRegex })
      .select('name slug image')
      .limit(4)
      .lean(),
  ]);

  res.json({ success: true, data: { products, categories } });
});

export const getProductBySlug = asyncHandler(async (req, res, next) => {
  const product = await Product.findOne({ slug: req.params.slug, isPublished: true })
    .populate('category', 'name slug description')
    .lean();

  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }

  const [reviews, relatedProducts] = await Promise.all([
    Review.find({ product: product._id, status: 'approved' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
    Product.find({
      isPublished: true,
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
    })
      .populate('category', 'name slug')
      .sort({ salesCount: -1, createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  res.json({
    success: true,
    data: { product, reviews, relatedProducts },
  });
});
