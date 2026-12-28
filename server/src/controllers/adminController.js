import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Order } from '../models/Order.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { AuditLog } from '../models/AuditLog.js';
import { recalculateProductRating } from './reviewController.js';
import { ALLOWED_ADMIN_STATUS_TRANSITIONS, restoreStockForOrder } from '../services/orderService.js';
import { getStoreSettings } from '../services/pricingService.js';
import { slugify } from '../utils/slugify.js';
import { escapeRegex } from '../utils/sanitize.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

async function logAdminAction(actorId, action, entityType, entityId, summary, metadata = {}) {
  try {
    await AuditLog.create({
      actor: actorId,
      action,
      entityType,
      entityId: String(entityId),
      summary,
      metadata,
    });
  } catch {
    // Non-blocking audit log write
  }
}

export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const paidStatuses = ['paid', 'demo_paid'];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalOrders,
    pendingOrders,
    totalCustomers,
    totalProducts,
    revenueAgg,
    lowStockCount,
    lowStockProducts,
    recentOrders,
    bestSellingProducts,
    salesTrendAgg,
    orderStatusAgg,
    unreadMessages,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({
      orderStatus: { $in: ['pending_payment', 'confirmed', 'processing', 'packed'] },
    }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.aggregate([
      { $match: { paymentStatus: { $in: paidStatuses } } },
      {
        $group: {
          _id: '$paymentStatus',
          revenue: { $sum: '$pricing.totalAmount' },
          count: { $sum: 1 },
        },
      },
    ]),
    Product.countDocuments({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    }),
    Product.find({
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(8)
      .select('name sku stock lowStockThreshold price salePrice isPublished images category')
      .lean(),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .select('orderNumber user pricing.totalAmount paymentStatus paymentMode orderStatus createdAt')
      .lean(),
    Product.find({ isPublished: true })
      .sort({ salesCount: -1 })
      .limit(5)
      .select('name sku salesCount price salePrice stock images')
      .lean(),
    Order.aggregate([
      {
        $match: {
          paymentStatus: { $in: paidStatuses },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$pricing.totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    ContactMessage.countDocuments({ status: 'new' }),
  ]);

  let liveRevenue = 0;
  let demoRevenue = 0;
  let paidOrdersCount = 0;
  let demoPaidOrdersCount = 0;

  for (const row of revenueAgg) {
    if (row._id === 'paid') {
      liveRevenue = row.revenue;
      paidOrdersCount = row.count;
    } else if (row._id === 'demo_paid') {
      demoRevenue = row.revenue;
      demoPaidOrdersCount = row.count;
    }
  }

  const totalEligibleRevenue = Math.round((liveRevenue + demoRevenue) * 100) / 100;

  res.json({
    success: true,
    data: {
      metrics: {
        totalOrders,
        pendingOrders,
        totalCustomers,
        totalProducts,
        totalRevenue: totalEligibleRevenue,
        liveRevenue,
        demoRevenue,
        paidOrdersCount,
        demoPaidOrdersCount,
        lowStockCount,
        unreadMessages,
      },
      lowStockProducts,
      recentOrders,
      bestSellingProducts,
      salesTrend: salesTrendAgg.map((d) => ({
        date: d._id,
        revenue: Math.round(d.revenue * 100) / 100,
        orders: d.orders,
      })),
      orderStatusBreakdown: orderStatusAgg.map((s) => ({
        status: s._id,
        count: s.count,
      })),
    },
  });
});

// ================= PRODUCTS =================
export const adminListProducts = asyncHandler(async (req, res) => {
  const { q, category, status, stockFilter, page = 1, limit = 15 } = req.query;
  const filter = {};

  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: regex }, { sku: regex }, { brand: regex }];
  }
  if (category) filter.category = category;
  if (status === 'published') filter.isPublished = true;
  if (status === 'draft') filter.isPublished = false;
  if (stockFilter === 'low') filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  if (stockFilter === 'out') filter.stock = 0;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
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
    },
  });
});

export const adminGetProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug').lean();
  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }
  res.json({ success: true, data: { product } });
});

export const adminCreateProduct = asyncHandler(async (req, res, next) => {
  const payload = { ...req.body };

  const cat = await Category.findById(payload.category);
  if (!cat) {
    return next(new AppError('Selected category does not exist.', 400, 'INVALID_CATEGORY'));
  }

  payload.slug = slugify(payload.slug || payload.name);
  const existingSlug = await Product.findOne({ slug: payload.slug });
  if (existingSlug) {
    payload.slug = `${payload.slug}-${Date.now().toString(36).slice(-4)}`;
  }

  if (payload.variants && payload.variants.length > 0) {
    payload.stock = payload.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
  }

  if (payload.images && payload.images.length > 0 && !payload.images.some((i) => i.isPrimary)) {
    payload.images[0].isPrimary = true;
  }

  const product = await Product.create(payload);
  await logAdminAction(req.user._id, 'CREATE_PRODUCT', 'Product', product._id, `Created product ${product.name}`);

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    data: { product },
  });
});

export const adminUpdateProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }

  const payload = { ...req.body };
  const cat = await Category.findById(payload.category);
  if (!cat) {
    return next(new AppError('Selected category does not exist.', 400, 'INVALID_CATEGORY'));
  }

  if (payload.slug && slugify(payload.slug) !== product.slug) {
    const candidate = slugify(payload.slug);
    const conflict = await Product.findOne({ slug: candidate, _id: { $ne: product._id } });
    if (conflict) {
      return next(new AppError('Product slug already exists.', 409, 'DUPLICATE_SLUG'));
    }
    payload.slug = candidate;
  } else {
    delete payload.slug;
  }

  if (payload.variants && payload.variants.length > 0) {
    payload.stock = payload.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
  }

  if (payload.images && payload.images.length > 0 && !payload.images.some((i) => i.isPrimary)) {
    payload.images[0].isPrimary = true;
  }

  Object.assign(product, payload);
  await product.save();
  await logAdminAction(req.user._id, 'UPDATE_PRODUCT', 'Product', product._id, `Updated product ${product.name}`);

  res.json({
    success: true,
    message: 'Product updated successfully.',
    data: { product },
  });
});

export const adminDeleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError('Product not found.', 404, 'NOT_FOUND'));
  }

  await product.deleteOne();
  await logAdminAction(req.user._id, 'DELETE_PRODUCT', 'Product', product._id, `Deleted product ${product.name}`);

  res.json({
    success: true,
    message: `Product "${product.name}" deleted.`,
  });
});

export const adminUploadProductImages = asyncHandler(async (req, res, next) => {
  if (!req.files || req.files.length === 0) {
    return next(new AppError('Please select at least one image file to upload.', 400, 'NO_FILES'));
  }

  const urls = req.files.map((file) => ({
    url: `/uploads/${file.filename}`,
    alt: '',
    isPrimary: false,
  }));

  res.status(201).json({
    success: true,
    message: `${urls.length} image(s) uploaded.`,
    data: { images: urls },
  });
});

// ================= CATEGORIES =================
export const adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ displayOrder: 1, name: 1 }).lean();
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const map = new Map(counts.map((c) => [String(c._id), c.count]));

  res.json({
    success: true,
    data: {
      categories: categories.map((c) => ({ ...c, productCount: map.get(String(c._id)) || 0 })),
    },
  });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.slug = slugify(payload.slug || payload.name);
  const category = await Category.create(payload);
  await logAdminAction(req.user._id, 'CREATE_CATEGORY', 'Category', category._id, `Created category ${category.name}`);

  res.status(201).json({
    success: true,
    message: 'Category created.',
    data: { category },
  });
});

export const adminUpdateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new AppError('Category not found.', 404, 'NOT_FOUND'));

  const payload = { ...req.body };
  if (payload.slug) payload.slug = slugify(payload.slug);

  Object.assign(category, payload);
  await category.save();
  await logAdminAction(req.user._id, 'UPDATE_CATEGORY', 'Category', category._id, `Updated category ${category.name}`);

  res.json({
    success: true,
    message: 'Category updated.',
    data: { category },
  });
});

export const adminDeleteCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);
  if (!category) return next(new AppError('Category not found.', 404, 'NOT_FOUND'));

  const attachedProducts = await Product.countDocuments({ category: category._id });
  if (attachedProducts > 0) {
    return next(
      new AppError(
        `Cannot delete "${category.name}" because ${attachedProducts} product(s) are assigned to it. Reassign or remove them first.`,
        409,
        'CATEGORY_IN_USE'
      )
    );
  }

  await category.deleteOne();
  await logAdminAction(req.user._id, 'DELETE_CATEGORY', 'Category', category._id, `Deleted category ${category.name}`);

  res.json({ success: true, message: `Category "${category.name}" deleted.` });
});

// ================= ORDERS =================
export const adminListOrders = asyncHandler(async (req, res) => {
  const { q, orderStatus, paymentStatus, dateFrom, dateTo, page = 1, limit = 15 } = req.query;
  const filter = {};

  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ orderNumber: regex }, { contactEmail: regex }, { 'shippingAddress.fullName': regex }];
  }
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
  });
});

export const adminGetOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email phone').lean();
  if (!order) return next(new AppError('Order not found.', 404, 'NOT_FOUND'));

  res.json({
    success: true,
    data: {
      order,
      allowedNextStatuses: ALLOWED_ADMIN_STATUS_TRANSITIONS[order.orderStatus] || [],
    },
  });
});

export const adminUpdateOrder = asyncHandler(async (req, res, next) => {
  const { orderStatus, trackingNumber, carrier, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return next(new AppError('Order not found.', 404, 'NOT_FOUND'));

  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (carrier !== undefined) order.carrier = carrier;

  if (orderStatus && orderStatus !== order.orderStatus) {
    const allowed = ALLOWED_ADMIN_STATUS_TRANSITIONS[order.orderStatus] || [];
    if (!allowed.includes(orderStatus)) {
      return next(
        new AppError(
          `Transition from "${order.orderStatus}" to "${orderStatus}" is not permitted.`,
          400,
          'INVALID_STATUS_TRANSITION'
        )
      );
    }

    if (orderStatus === 'cancelled' || orderStatus === 'refunded') {
      await restoreStockForOrder(order);
      if (orderStatus === 'refunded') {
        order.paymentStatus = 'refunded';
      } else if (order.paymentStatus === 'pending') {
        order.paymentStatus = 'cancelled';
      }
      order.cancellationRequest.requested = false;
    }

    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note || `Status updated to ${orderStatus} by admin.`,
      changedBy: req.user._id,
    });
  }

  await order.save();
  await logAdminAction(
    req.user._id,
    'UPDATE_ORDER',
    'Order',
    order._id,
    `Updated order ${order.orderNumber}`,
    { orderStatus, trackingNumber }
  );

  res.json({
    success: true,
    message: 'Order updated successfully.',
    data: {
      order,
      allowedNextStatuses: ALLOWED_ADMIN_STATUS_TRANSITIONS[order.orderStatus] || [],
    },
  });
});

// ================= USERS =================
export const adminListUsers = asyncHandler(async (req, res) => {
  const { q, role, status, page = 1, limit = 15 } = req.query;
  const filter = {};
  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }
  if (role) filter.role = role;
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('name email phone role status lastLoginAt createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const orderStats = await Order.aggregate([
    { $match: { user: { $in: userIds } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: {
          $sum: {
            $cond: [{ $in: ['$paymentStatus', ['paid', 'demo_paid']] }, '$pricing.totalAmount', 0],
          },
        },
      },
    },
  ]);
  const statsMap = new Map(orderStats.map((s) => [String(s._id), s]));

  res.json({
    success: true,
    data: {
      users: users.map((u) => ({
        ...u,
        orderCount: statsMap.get(String(u._id))?.orderCount || 0,
        totalSpent: statsMap.get(String(u._id))?.totalSpent || 0,
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
  });
});

export const adminUpdateUserStatus = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404, 'NOT_FOUND'));

  if (String(user._id) === String(req.user._id)) {
    return next(new AppError('You cannot suspend your own account.', 400, 'SELF_ACTION_FORBIDDEN'));
  }
  if (user.role === 'admin') {
    return next(
      new AppError('Admin account statuses cannot be altered through this endpoint.', 403, 'FORBIDDEN')
    );
  }

  user.status = req.body.status;
  if (req.body.status === 'suspended') {
    user.tokenVersion += 1;
  }
  await user.save();
  await logAdminAction(
    req.user._id,
    'UPDATE_USER_STATUS',
    'User',
    user._id,
    `Set ${user.email} status to ${user.status}`
  );

  res.json({
    success: true,
    message: `User status updated to ${user.status}.`,
    data: { user },
  });
});

// ================= COUPONS =================
export const adminListCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: { coupons } });
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.toUpperCase(),
    startsAt: req.body.startsAt ? new Date(req.body.startsAt) : new Date(),
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
  });
  await logAdminAction(req.user._id, 'CREATE_COUPON', 'Coupon', coupon._id, `Created coupon ${coupon.code}`);

  res.status(201).json({
    success: true,
    message: `Coupon "${coupon.code}" created.`,
    data: { coupon },
  });
});

export const adminUpdateCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return next(new AppError('Coupon not found.', 404, 'NOT_FOUND'));

  Object.assign(coupon, {
    ...req.body,
    code: req.body.code.toUpperCase(),
    startsAt: req.body.startsAt ? new Date(req.body.startsAt) : coupon.startsAt,
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null,
  });
  await coupon.save();
  await logAdminAction(req.user._id, 'UPDATE_COUPON', 'Coupon', coupon._id, `Updated coupon ${coupon.code}`);

  res.json({
    success: true,
    message: `Coupon "${coupon.code}" updated.`,
    data: { coupon },
  });
});

export const adminDeleteCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) return next(new AppError('Coupon not found.', 404, 'NOT_FOUND'));
  await coupon.deleteOne();
  await logAdminAction(req.user._id, 'DELETE_COUPON', 'Coupon', coupon._id, `Deleted coupon ${coupon.code}`);
  res.json({ success: true, message: `Coupon "${coupon.code}" deleted.` });
});

// ================= REVIEWS =================
export const adminListReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const reviews = await Review.find(filter)
    .populate('product', 'name slug')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { reviews } });
});

export const adminUpdateReviewStatus = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) return next(new AppError('Review not found.', 404, 'NOT_FOUND'));

  review.status = req.body.status;
  await review.save();
  await recalculateProductRating(review.product);
  await logAdminAction(
    req.user._id,
    'MODERATE_REVIEW',
    'Review',
    review._id,
    `Marked review ${review.status}`
  );

  res.json({
    success: true,
    message: `Review marked as ${review.status}.`,
    data: { review },
  });
});

export const adminDeleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) return next(new AppError('Review not found.', 404, 'NOT_FOUND'));

  const productId = review.product;
  await review.deleteOne();
  await recalculateProductRating(productId);
  res.json({ success: true, message: 'Review deleted.' });
});

// ================= SETTINGS & AUDIT =================
export const adminGetSettings = asyncHandler(async (_req, res) => {
  const settings = await getStoreSettings();
  const recentAuditLogs = await AuditLog.find()
    .populate('actor', 'name email')
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  res.json({ success: true, data: { settings, recentAuditLogs } });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    { $set: req.body },
    { new: true, upsert: true, runValidators: true }
  );
  await logAdminAction(req.user._id, 'UPDATE_SETTINGS', 'StoreSettings', settings._id, 'Updated store settings');

  res.json({
    success: true,
    message: 'Store settings saved.',
    data: { settings },
  });
});

export const adminListMessages = asyncHandler(async (_req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json({ success: true, data: { messages } });
});
