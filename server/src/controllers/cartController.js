import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeCartPricing } from '../services/pricingService.js';

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [], couponCode: null });
  }
  return cart;
}

async function buildCartResponse(cart, shippingMethod = 'standard') {
  const priced = await computeCartPricing(cart.items, {
    couponCode: cart.couponCode,
    shippingMethod,
  });

  // If stored coupon is no longer valid, keep message clear
  const itemCount = priced.items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: priced.items,
    itemCount,
    issues: priced.issues,
    appliedCoupon: priced.appliedCoupon,
    couponCode: cart.couponCode,
    couponError: priced.couponError,
    pricing: priced.pricing,
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const shippingMethod = req.query.shippingMethod === 'express' ? 'express' : 'standard';
  const data = await buildCartResponse(cart, shippingMethod);
  res.json({ success: true, data });
});

export const previewCart = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const couponCode = req.body.couponCode ? String(req.body.couponCode).trim().toUpperCase() : null;
  const shippingMethod = req.body.shippingMethod === 'express' ? 'express' : 'standard';

  const priced = await computeCartPricing(
    items.map((i) => ({
      product: i.productId,
      variantId: i.variantId || null,
      quantity: i.quantity,
    })),
    { couponCode, shippingMethod }
  );

  const itemCount = priced.items.reduce((sum, item) => sum + item.quantity, 0);
  res.json({
    success: true,
    data: {
      items: priced.items,
      itemCount,
      issues: priced.issues,
      appliedCoupon: priced.appliedCoupon,
      couponCode,
      couponError: priced.couponError,
      pricing: priced.pricing,
    },
  });
});

export const addCartItem = asyncHandler(async (req, res, next) => {
  const { productId, variantId, quantity } = req.body;

  const product = await Product.findOne({ _id: productId, isPublished: true });
  if (!product) {
    return next(new AppError('Product not found or unavailable.', 404, 'NOT_FOUND'));
  }

  let variant = null;
  if (product.variants.length > 0) {
    if (!variantId) {
      return next(new AppError('Please select a variant before adding to cart.', 400, 'VARIANT_REQUIRED'));
    }
    variant = product.variants.id(variantId);
    if (!variant) {
      return next(new AppError('Selected variant was not found.', 400, 'INVALID_VARIANT'));
    }
  }

  const availableStock = variant ? variant.stock : product.stock;
  if (availableStock <= 0) {
    return next(new AppError(`${product.name} is currently out of stock.`, 400, 'OUT_OF_STOCK'));
  }

  const cart = await getOrCreateCart(req.user._id);
  const existing = cart.items.find(
    (item) =>
      String(item.product) === String(productId) &&
      String(item.variantId || '') === String(variantId || '')
  );

  const nextQty = existing ? existing.quantity + quantity : quantity;
  if (nextQty > availableStock) {
    return next(
      new AppError(
        `Only ${availableStock} unit(s) of ${product.name} available in stock.`,
        400,
        'INSUFFICIENT_STOCK'
      )
    );
  }

  if (existing) {
    existing.quantity = nextQty;
  } else {
    cart.items.push({
      product: product._id,
      variantId: variant ? variant._id : null,
      variantLabel: variant ? variant.label : '',
      quantity,
    });
  }

  await cart.save();
  const data = await buildCartResponse(cart);

  res.status(201).json({
    success: true,
    message: `${product.name} added to your bag.`,
    data,
  });
});

export const updateCartItem = asyncHandler(async (req, res, next) => {
  const { quantity } = req.body;
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);

  if (!item) {
    return next(new AppError('Cart item not found.', 404, 'NOT_FOUND'));
  }

  const product = await Product.findById(item.product);
  if (!product || !product.isPublished) {
    return next(new AppError('This product is no longer available.', 400, 'ITEM_UNAVAILABLE'));
  }

  const variant = item.variantId ? product.variants.id(item.variantId) : null;
  const availableStock = variant ? variant.stock : product.stock;

  if (quantity > availableStock) {
    return next(
      new AppError(
        `Only ${availableStock} unit(s) available in stock.`,
        400,
        'INSUFFICIENT_STOCK'
      )
    );
  }

  item.quantity = quantity;
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({ success: true, data });
});

export const removeCartItem = asyncHandler(async (req, res, next) => {
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);

  if (!item) {
    return next(new AppError('Cart item not found.', 404, 'NOT_FOUND'));
  }

  item.deleteOne();
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({
    success: true,
    message: 'Item removed from bag.',
    data,
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  cart.couponCode = null;
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({
    success: true,
    message: 'Your shopping bag has been cleared.',
    data,
  });
});

export const syncGuestCart = asyncHandler(async (req, res) => {
  const guestItems = req.body.items || [];
  const cart = await getOrCreateCart(req.user._id);

  for (const gItem of guestItems) {
    const product = await Product.findOne({ _id: gItem.productId, isPublished: true });
    if (!product) continue;

    const variant =
      gItem.variantId && product.variants.length > 0 ? product.variants.id(gItem.variantId) : null;
    const availableStock = variant ? variant.stock : product.stock;
    if (availableStock <= 0) continue;

    const existing = cart.items.find(
      (i) =>
        String(i.product) === String(product._id) &&
        String(i.variantId || '') === String(variant ? variant._id : '')
    );

    if (existing) {
      existing.quantity = Math.min(availableStock, existing.quantity + gItem.quantity);
    } else {
      cart.items.push({
        product: product._id,
        variantId: variant ? variant._id : null,
        variantLabel: variant ? variant.label : '',
        quantity: Math.min(availableStock, gItem.quantity),
      });
    }
  }

  await cart.save();
  const data = await buildCartResponse(cart);
  res.json({
    success: true,
    message: 'Your shopping bag has been synchronized.',
    data,
  });
});

export const applyCouponToCart = asyncHandler(async (req, res, next) => {
  const code = req.body.code.toUpperCase();
  const cart = await getOrCreateCart(req.user._id);

  const priced = await computeCartPricing(cart.items, { couponCode: code });
  if (priced.couponError) {
    return next(new AppError(priced.couponError, 400, 'INVALID_COUPON'));
  }

  cart.couponCode = code;
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({
    success: true,
    message: `Coupon "${code}" applied successfully.`,
    data,
  });
});

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.couponCode = null;
  await cart.save();

  const data = await buildCartResponse(cart);
  res.json({
    success: true,
    message: 'Coupon removed.',
    data,
  });
});
