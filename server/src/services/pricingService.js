import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { roundCurrency, toPaise, fromPaise } from '../utils/currency.js';
import { AppError } from '../utils/AppError.js';

export async function getStoreSettings() {
  let settings = await StoreSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await StoreSettings.create({ key: 'default' });
  }
  return settings;
}

export async function evaluateCoupon(code, subtotal) {
  if (!code) return { coupon: null, discountAmount: 0, error: null };

  const normalized = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon) {
    return { coupon: null, discountAmount: 0, error: `Coupon "${normalized}" was not found.` };
  }
  if (!coupon.isActive) {
    return { coupon: null, discountAmount: 0, error: `Coupon "${normalized}" is currently inactive.` };
  }
  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) {
    return { coupon: null, discountAmount: 0, error: `Coupon "${normalized}" is not active yet.` };
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    return { coupon: null, discountAmount: 0, error: `Coupon "${normalized}" has expired.` };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      coupon: null,
      discountAmount: 0,
      error: `Coupon "${normalized}" has reached its usage limit.`,
    };
  }
  if (subtotal < coupon.minOrderValue) {
    return {
      coupon: null,
      discountAmount: 0,
      error: `Minimum order value of ₹${coupon.minOrderValue.toLocaleString('en-IN')} required for "${normalized}".`,
    };
  }

  let discountPaise = 0;
  const subtotalPaise = toPaise(subtotal);

  if (coupon.discountType === 'percentage') {
    discountPaise = Math.round((subtotalPaise * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount > 0) {
      discountPaise = Math.min(discountPaise, toPaise(coupon.maxDiscountAmount));
    }
  } else {
    discountPaise = toPaise(coupon.discountValue);
  }

  // Never allow discount to exceed subtotal (prevents negative totals)
  discountPaise = Math.max(0, Math.min(discountPaise, subtotalPaise));

  return {
    coupon,
    discountAmount: fromPaise(discountPaise),
    error: null,
  };
}

/**
 * Re-prices cart items strictly from the database.
 * Never trusts client-supplied prices, names, or totals.
 */
export async function computeCartPricing(rawItems, { couponCode = null, shippingMethod = 'standard', strictStock = false } = {}) {
  const settings = await getStoreSettings();

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      items: [],
      issues: [],
      appliedCoupon: null,
      couponError: null,
      pricing: {
        currency: settings.currency,
        currencySymbol: settings.currencySymbol,
        subtotal: 0,
        discountAmount: 0,
        shippingAmount: 0,
        taxRatePercent: settings.taxRatePercent,
        taxAmount: 0,
        totalAmount: 0,
        freeShippingThreshold: settings.freeShippingThreshold,
        standardShippingFee: settings.standardShippingFee,
        expressShippingFee: settings.expressShippingFee,
        amountToFreeShipping: settings.freeShippingThreshold,
      },
    };
  }

  const productIds = [...new Set(rawItems.map((i) => String(i.product?._id || i.product)))];
  const products = await Product.find({ _id: { $in: productIds } }).populate('category', 'name slug');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const pricedItems = [];
  const issues = [];
  let subtotalPaise = 0;

  for (const item of rawItems) {
    const prodId = String(item.product?._id || item.product);
    const product = productMap.get(prodId);
    const qty = Math.floor(Number(item.quantity) || 0);

    if (qty < 1) {
      issues.push({ productId: prodId, code: 'INVALID_QTY', message: 'Quantity must be at least 1.' });
      continue;
    }

    if (!product || !product.isPublished) {
      issues.push({
        productId: prodId,
        itemId: item._id ? String(item._id) : null,
        code: 'UNAVAILABLE',
        message: 'A product in your cart is no longer available.',
      });
      if (strictStock) {
        throw new AppError('One or more items in your cart are no longer available.', 400, 'ITEM_UNAVAILABLE');
      }
      continue;
    }

    let variant = null;
    if (item.variantId && product.variants.length > 0) {
      variant = product.variants.id(item.variantId);
    }

    const availableStock = variant ? variant.stock : product.stock;
    const originalUnitPrice = roundCurrency(
      variant && variant.priceOverride !== null && variant.priceOverride !== undefined
        ? variant.priceOverride
        : product.price
    );
    const effectiveUnitPrice = roundCurrency(
      variant && variant.priceOverride !== null && variant.priceOverride !== undefined
        ? variant.priceOverride
        : product.salePrice !== null && product.salePrice !== undefined
          ? product.salePrice
          : product.price
    );

    const outOfStock = availableStock <= 0;
    const insufficientStock = qty > availableStock;

    if (outOfStock) {
      issues.push({
        productId: prodId,
        itemId: item._id ? String(item._id) : null,
        code: 'OUT_OF_STOCK',
        message: `${product.name} is currently out of stock.`,
      });
      if (strictStock) {
        throw new AppError(`${product.name} is currently out of stock.`, 400, 'OUT_OF_STOCK');
      }
    } else if (insufficientStock) {
      issues.push({
        productId: prodId,
        itemId: item._id ? String(item._id) : null,
        code: 'INSUFFICIENT_STOCK',
        message: `Only ${availableStock} unit(s) of ${product.name} available.`,
      });
      if (strictStock) {
        throw new AppError(
          `Only ${availableStock} unit(s) of ${product.name} available in stock.`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }
    }

    const unitPricePaise = toPaise(effectiveUnitPrice);
    const lineTotalPaise = unitPricePaise * qty;
    if (!outOfStock) {
      subtotalPaise += lineTotalPaise;
    }

    const primaryImg = product.images.find((img) => img.isPrimary) || product.images[0];

    pricedItems.push({
      _id: item._id ? String(item._id) : undefined,
      productId: String(product._id),
      slug: product.slug,
      name: product.name,
      sku: variant ? variant.sku : product.sku,
      brand: product.brand,
      category: product.category,
      image: primaryImg ? primaryImg.url : '',
      variantId: variant ? String(variant._id) : null,
      variantLabel: variant ? variant.label : item.variantLabel || '',
      quantity: qty,
      availableStock,
      originalUnitPrice,
      unitPrice: effectiveUnitPrice,
      lineTotal: fromPaise(lineTotalPaise),
      inStock: !outOfStock,
      insufficientStock,
    });
  }

  const subtotal = fromPaise(subtotalPaise);

  let couponResult = { coupon: null, discountAmount: 0, error: null };
  if (couponCode) {
    couponResult = await evaluateCoupon(couponCode, subtotal);
  }

  const discountPaise = Math.min(toPaise(couponResult.discountAmount), subtotalPaise);
  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);

  let shippingPaise = 0;
  if (subtotalPaise > 0) {
    if (shippingMethod === 'express') {
      shippingPaise = toPaise(settings.expressShippingFee);
    } else {
      shippingPaise =
        taxablePaise >= toPaise(settings.freeShippingThreshold)
          ? 0
          : toPaise(settings.standardShippingFee);
    }
  }

  const taxPaise = Math.round((taxablePaise * Number(settings.taxRatePercent || 0)) / 100);
  const totalPaise = Math.max(0, taxablePaise + taxPaise + shippingPaise);
  const amountToFreeShipping = fromPaise(
    Math.max(0, toPaise(settings.freeShippingThreshold) - taxablePaise)
  );

  return {
    items: pricedItems,
    issues,
    appliedCoupon: couponResult.coupon
      ? {
          id: String(couponResult.coupon._id),
          code: couponResult.coupon.code,
          description: couponResult.coupon.description,
          discountType: couponResult.coupon.discountType,
          discountValue: couponResult.coupon.discountValue,
          discountAmount: fromPaise(discountPaise),
        }
      : null,
    couponError: couponResult.error,
    pricing: {
      currency: settings.currency,
      currencySymbol: settings.currencySymbol,
      subtotal,
      discountAmount: fromPaise(discountPaise),
      shippingAmount: fromPaise(shippingPaise),
      taxRatePercent: settings.taxRatePercent,
      taxAmount: fromPaise(taxPaise),
      totalAmount: fromPaise(totalPaise),
      freeShippingThreshold: settings.freeShippingThreshold,
      standardShippingFee: settings.standardShippingFee,
      expressShippingFee: settings.expressShippingFee,
      amountToFreeShipping,
    },
  };
}
