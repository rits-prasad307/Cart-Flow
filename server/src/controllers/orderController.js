import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { PaymentTransaction } from '../models/PaymentTransaction.js';
import { computeCartPricing } from '../services/pricingService.js';
import { createPaymentOrder, getPaymentCapabilities } from '../services/paymentService.js';
import { generateOrderNumber } from '../services/orderService.js';
import { toPaise } from '../utils/currency.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createCheckoutOrder = asyncHandler(async (req, res, next) => {
  const {
    addressId,
    shippingAddress,
    contactEmail,
    shippingMethod = 'standard',
    couponCode,
    customerNote = '',
    idempotencyKey,
  } = req.body;

  // Idempotency guard against accidental double-clicks / duplicate submissions
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      user: req.user._id,
      idempotencyKey,
    });
    if (existingOrder) {
      const tx = await PaymentTransaction.findOne({ order: existingOrder._id }).sort({
        createdAt: -1,
      });
      return res.json({
        success: true,
        message: 'Existing order retrieved.',
        data: {
          order: existingOrder,
          payment: tx
            ? {
                provider: tx.provider,
                gatewayOrderId: tx.gatewayOrderId,
                amountPaise: tx.amountPaise,
                currency: tx.currency,
                keyId: getPaymentCapabilities().keyId,
                alreadyPaid:
                  existingOrder.paymentStatus === 'paid' ||
                  existingOrder.paymentStatus === 'demo_paid',
              }
            : null,
        },
      });
    }
  }

  // Resolve shipping address (saved address owned by user, or validated inline address)
  let resolvedAddress = null;
  if (addressId) {
    const saved = req.user.addresses.id(addressId);
    if (!saved) {
      return next(new AppError('Selected shipping address was not found.', 404, 'ADDRESS_NOT_FOUND'));
    }
    resolvedAddress = {
      fullName: saved.fullName,
      phone: saved.phone,
      line1: saved.line1,
      line2: saved.line2 || '',
      city: saved.city,
      state: saved.state,
      postalCode: saved.postalCode,
      country: saved.country || 'India',
    };
  } else if (shippingAddress) {
    resolvedAddress = shippingAddress;
  } else {
    return next(new AppError('Please provide a delivery address.', 400, 'ADDRESS_REQUIRED'));
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    return next(new AppError('Your shopping bag is empty.', 400, 'EMPTY_CART'));
  }

  const effectiveCoupon = couponCode !== undefined ? couponCode : cart.couponCode;

  // Strictly recompute prices, coupon, tax, shipping, and verify stock from MongoDB
  const priced = await computeCartPricing(cart.items, {
    couponCode: effectiveCoupon,
    shippingMethod,
    strictStock: true,
  });

  if (priced.items.length === 0) {
    return next(new AppError('No available items in your shopping bag.', 400, 'EMPTY_CART'));
  }

  if (effectiveCoupon && priced.couponError) {
    return next(new AppError(priced.couponError, 400, 'INVALID_COUPON'));
  }

  const capabilities = getPaymentCapabilities();

  const order = new Order({
    orderNumber: generateOrderNumber(),
    user: req.user._id,
    contactEmail: contactEmail || req.user.email,
    items: priced.items.map((item) => ({
      product: item.productId,
      name: item.name,
      slug: item.slug,
      sku: item.sku,
      image: item.image,
      variantId: item.variantId,
      variantLabel: item.variantLabel,
      unitPrice: item.unitPrice,
      originalUnitPrice: item.originalUnitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    shippingAddress: resolvedAddress,
    shippingMethod,
    pricing: {
      currency: priced.pricing.currency,
      subtotal: priced.pricing.subtotal,
      discountAmount: priced.pricing.discountAmount,
      shippingAmount: priced.pricing.shippingAmount,
      taxRatePercent: priced.pricing.taxRatePercent,
      taxAmount: priced.pricing.taxAmount,
      totalAmount: priced.pricing.totalAmount,
    },
    couponSnapshot: priced.appliedCoupon
      ? {
          couponId: priced.appliedCoupon.id,
          code: priced.appliedCoupon.code,
          discountType: priced.appliedCoupon.discountType,
          discountValue: priced.appliedCoupon.discountValue,
        }
      : { couponId: null, code: null, discountType: null, discountValue: null },
    paymentMode: capabilities.mode,
    paymentStatus: 'pending',
    orderStatus: 'pending_payment',
    customerNote,
    idempotencyKey: idempotencyKey || null,
    statusHistory: [
      {
        status: 'pending_payment',
        note: 'Order created. Awaiting payment verification.',
        changedBy: req.user._id,
      },
    ],
  });

  const gatewayOrder = await createPaymentOrder(order);
  order.paymentDetails.gatewayOrderId = gatewayOrder.gatewayOrderId;
  order.paymentDetails.demoNonceHash = gatewayOrder.demoNonceHash;

  await order.save();

  await PaymentTransaction.create({
    order: order._id,
    user: req.user._id,
    provider: gatewayOrder.provider,
    gatewayOrderId: gatewayOrder.gatewayOrderId,
    amountPaise: toPaise(order.pricing.totalAmount),
    currency: order.pricing.currency,
    status: 'created',
  });

  res.status(201).json({
    success: true,
    message: 'Order created. Complete payment to confirm.',
    data: {
      order,
      payment: {
        provider: gatewayOrder.provider,
        gatewayOrderId: gatewayOrder.gatewayOrderId,
        amountPaise: gatewayOrder.amountPaise,
        currency: gatewayOrder.currency,
        keyId: gatewayOrder.keyId,
        demoNonce: gatewayOrder.demoNonce,
        demoModeNotice: capabilities.demoModeNotice,
      },
    },
  });
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(30, Math.max(1, Math.floor(Number(req.query.limit) || 10)));
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  res.json({
    success: true,
    data: {
      orders,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    },
  });
});

export const getMyOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) {
    return next(new AppError('Order not found.', 404, 'NOT_FOUND'));
  }
  // Enforce strict ownership (admins can use admin endpoint or view own)
  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    return next(new AppError('You do not have access to this order.', 403, 'FORBIDDEN'));
  }
  res.json({ success: true, data: { order } });
});

export const requestOrderCancellation = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found.', 404, 'NOT_FOUND'));
  }
  if (String(order.user) !== String(req.user._id)) {
    return next(new AppError('You do not have access to this order.', 403, 'FORBIDDEN'));
  }

  const cancellable = ['pending_payment', 'confirmed', 'processing', 'packed'];
  if (!cancellable.includes(order.orderStatus)) {
    return next(
      new AppError(
        `Orders in "${order.orderStatus}" status cannot be cancelled. Please contact concierge support.`,
        400,
        'CANNOT_CANCEL'
      )
    );
  }

  if (order.orderStatus === 'pending_payment') {
    order.orderStatus = 'cancelled';
    order.paymentStatus = 'cancelled';
    order.statusHistory.push({
      status: 'cancelled',
      note: `Cancelled by customer before payment: ${req.body.reason}`,
      changedBy: req.user._id,
    });
  } else {
    order.cancellationRequest = {
      requested: true,
      reason: req.body.reason,
      requestedAt: new Date(),
    };
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Cancellation requested by customer: ${req.body.reason}`,
      changedBy: req.user._id,
    });
  }

  await order.save();
  res.json({
    success: true,
    message:
      order.orderStatus === 'cancelled'
        ? 'Your order has been cancelled.'
        : 'Cancellation request submitted for review.',
    data: { order },
  });
});
