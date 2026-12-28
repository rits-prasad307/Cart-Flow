import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { PaymentTransaction } from '../models/PaymentTransaction.js';
import { isTransactionSupported } from '../config/db.js';
import { AppError } from '../utils/AppError.js';

export function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CF-${datePart}-${randPart}`;
}

/**
 * Safely deducts stock for an order's items using atomic conditional updates
 * (and a MongoDB transaction when replica set / sharded cluster is available).
 * On standalone MongoDB, performs guarded $gte updates with compensating rollback on failure.
 */
async function deductStockForOrder(order, session = null) {
  if (order.stockDeducted) return;

  const updated = [];
  try {
    for (const item of order.items) {
      let res;
      if (item.variantId) {
        res = await Product.updateOne(
          {
            _id: item.product,
            variants: {
              $elemMatch: { _id: item.variantId, stock: { $gte: item.quantity } },
            },
          },
          {
            $inc: {
              'variants.$.stock': -item.quantity,
              salesCount: item.quantity,
            },
          },
          session ? { session } : {}
        );
      } else {
        res = await Product.updateOne(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity, salesCount: item.quantity } },
          session ? { session } : {}
        );
      }

      if (res.modifiedCount === 0) {
        throw new AppError(
          `Insufficient stock for "${item.name}" while confirming your order.`,
          409,
          'INSUFFICIENT_STOCK'
        );
      }
      updated.push(item);
    }
  } catch (err) {
    // Compensating rollback for standalone MongoDB deployments
    if (!session) {
      for (const item of updated) {
        if (item.variantId) {
          await Product.updateOne(
            { _id: item.product, 'variants._id': item.variantId },
            { $inc: { 'variants.$.stock': item.quantity, salesCount: -item.quantity } }
          );
        } else {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity, salesCount: -item.quantity } }
          );
        }
      }
    }
    throw err;
  }
}

export async function restoreStockForOrder(order) {
  if (!order.stockDeducted) return;

  for (const item of order.items) {
    if (item.variantId) {
      await Product.updateOne(
        { _id: item.product, 'variants._id': item.variantId },
        { $inc: { 'variants.$.stock': item.quantity, salesCount: -item.quantity } }
      );
    } else {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity, salesCount: -item.quantity } }
      );
    }
  }
  order.stockDeducted = false;
}

/**
 * Idempotently finalizes payment for an order.
 * Safe against duplicate frontend verification calls or duplicate webhooks.
 */
export async function finalizePaidOrder({
  orderId,
  gatewayOrderId,
  gatewayPaymentId,
  paymentMode,
  signatureVerified,
  eventId = null,
}) {
  const execute = async (session) => {
    const order = await Order.findById(orderId).session(session);
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    const isAlreadyPaid =
      order.paymentStatus === 'paid' || order.paymentStatus === 'demo_paid';

    if (isAlreadyPaid) {
      // Idempotent return — never deduct stock or increment coupon twice
      if (eventId) {
        await PaymentTransaction.updateOne(
          { gatewayOrderId },
          { $addToSet: { processedEvents: eventId } },
          session ? { session } : {}
        );
      }
      return { order, alreadyProcessed: true };
    }

    await deductStockForOrder(order, session);

    if (order.couponSnapshot?.couponId) {
      await Coupon.updateOne(
        { _id: order.couponSnapshot.couponId },
        { $inc: { usedCount: 1 } },
        session ? { session } : {}
      );
    }

    const nextPaymentStatus = paymentMode === 'demo' ? 'demo_paid' : 'paid';
    const note =
      paymentMode === 'demo'
        ? 'Local demo payment confirmed (not a real transaction).'
        : 'Payment verified via Razorpay.';

    order.paymentStatus = nextPaymentStatus;
    order.orderStatus = 'confirmed';
    order.stockDeducted = true;
    order.paymentDetails.gatewayPaymentId = gatewayPaymentId;
    order.paymentDetails.verifiedAt = new Date();
    order.paymentDetails.failureReason = null;
    order.paymentDetails.demoNonceHash = null;
    order.statusHistory.push({
      status: 'confirmed',
      note,
    });

    // Clear only purchased items from the user's cart after successful payment confirmation
    if (!order.cartCleared) {
      const cart = await Cart.findOne({ user: order.user }).session(session);
      if (cart) {
        const purchasedKeys = new Set(
          order.items.map((i) => `${String(i.product)}::${i.variantId ? String(i.variantId) : ''}`)
        );
        cart.items = cart.items.filter(
          (ci) => !purchasedKeys.has(`${String(ci.product)}::${ci.variantId ? String(ci.variantId) : ''}`)
        );
        if (cart.couponCode === order.couponSnapshot?.code) {
          cart.couponCode = null;
        }
        await cart.save(session ? { session } : undefined);
      }
      order.cartCleared = true;
    }

    await order.save(session ? { session } : undefined);

    const txUpdate = {
      status: paymentMode === 'demo' ? 'demo_captured' : 'captured',
      gatewayPaymentId,
      signatureVerified,
      failureReason: null,
    };
    const updateDoc = eventId
      ? { $set: txUpdate, $addToSet: { processedEvents: eventId } }
      : { $set: txUpdate };

    await PaymentTransaction.updateOne(
      { gatewayOrderId },
      updateDoc,
      session ? { session } : {}
    );

    return { order, alreadyProcessed: false };
  };

  if (isTransactionSupported()) {
    const session = await mongoose.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await execute(session);
      });
      return result;
    } finally {
      await session.endSession();
    }
  }

  return execute(null);
}

export const ALLOWED_ADMIN_STATUS_TRANSITIONS = {
  pending_payment: ['cancelled'],
  confirmed: ['processing', 'packed', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};
