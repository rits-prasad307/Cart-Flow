import crypto from 'node:crypto';
import { Order } from '../models/Order.js';
import { PaymentTransaction } from '../models/PaymentTransaction.js';
import {
  getPaymentCapabilities,
  verifyRazorpaySignature,
  verifyDemoNonce,
  verifyWebhookSignature,
} from '../services/paymentService.js';
import { finalizePaidOrder } from '../services/orderService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

export const getCapabilities = asyncHandler(async (_req, res) => {
  res.json({ success: true, data: getPaymentCapabilities() });
});

export const verifyRazorpayPayment = asyncHandler(async (req, res, next) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const order = await Order.findById(orderId);
  if (!order) {
    return next(new AppError('Order not found.', 404, 'ORDER_NOT_FOUND'));
  }
  if (String(order.user) !== String(req.user._id)) {
    return next(new AppError('Unauthorized payment verification attempt.', 403, 'FORBIDDEN'));
  }
  if (order.paymentMode !== 'razorpay') {
    return next(new AppError('This order was not created for Razorpay.', 400, 'PAYMENT_MODE_MISMATCH'));
  }
  if (order.paymentDetails.gatewayOrderId !== razorpay_order_id) {
    return next(new AppError('Payment order mismatch.', 400, 'ORDER_MISMATCH'));
  }

  // Never allow a replay or bad signature to downgrade an already-paid order
  if (order.paymentStatus === 'paid' || order.paymentStatus === 'demo_paid') {
    return res.json({
      success: true,
      message: 'Payment was already verified.',
      data: { order, alreadyProcessed: true },
    });
  }

  const valid = verifyRazorpaySignature({
    gatewayOrderId: razorpay_order_id,
    gatewayPaymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!valid) {
    order.paymentStatus = 'failed';
    order.paymentDetails.failureReason = 'Invalid payment signature.';
    await order.save();
    await PaymentTransaction.updateOne(
      { gatewayOrderId: razorpay_order_id },
      { $set: { status: 'failed', failureReason: 'Signature verification failed' } }
    );
    return next(new AppError('Payment signature verification failed.', 400, 'INVALID_SIGNATURE'));
  }

  const result = await finalizePaidOrder({
    orderId: order._id,
    gatewayOrderId: razorpay_order_id,
    gatewayPaymentId: razorpay_payment_id,
    paymentMode: 'razorpay',
    signatureVerified: true,
  });

  res.json({
    success: true,
    message: result.alreadyProcessed
      ? 'Payment was already verified.'
      : 'Payment verified and order confirmed.',
    data: { order: result.order, alreadyProcessed: result.alreadyProcessed },
  });
});

export const verifyDemoPayment = asyncHandler(async (req, res, next) => {
  if (env.isProd) {
    return next(new AppError('Demo payments are disabled in production.', 403, 'DEMO_DISABLED'));
  }

  const { orderId, gatewayOrderId, demoNonce, outcome } = req.body;
  const order = await Order.findById(orderId).select('+paymentDetails.demoNonceHash');

  if (!order) {
    return next(new AppError('Order not found.', 404, 'ORDER_NOT_FOUND'));
  }
  if (String(order.user) !== String(req.user._id)) {
    return next(new AppError('Unauthorized demo payment attempt.', 403, 'FORBIDDEN'));
  }
  if (order.paymentMode !== 'demo') {
    return next(new AppError('Order is not in local demo payment mode.', 400, 'PAYMENT_MODE_MISMATCH'));
  }
  if (order.paymentDetails.gatewayOrderId !== gatewayOrderId) {
    return next(new AppError('Demo payment order ID mismatch.', 400, 'ORDER_MISMATCH'));
  }

  // Already confirmed idempotency check
  if (order.paymentStatus === 'demo_paid') {
    return res.json({
      success: true,
      message: 'Demo payment was already confirmed.',
      data: { order, alreadyProcessed: true },
    });
  }

  const nonceValid = verifyDemoNonce(demoNonce, order.paymentDetails.demoNonceHash);
  if (!nonceValid) {
    return next(
      new AppError('Invalid demo payment verification token.', 400, 'INVALID_DEMO_TOKEN')
    );
  }

  if (outcome === 'failed' || outcome === 'cancelled') {
    order.paymentStatus = outcome;
    order.orderStatus = outcome === 'cancelled' ? 'cancelled' : 'pending_payment';
    if (outcome === 'cancelled') {
      order.paymentDetails.demoNonceHash = null;
    }
    order.paymentDetails.failureReason =
      outcome === 'cancelled'
        ? 'Demo payment cancelled by user.'
        : 'Demo payment simulated as declined.';
    order.statusHistory.push({
      status: order.orderStatus,
      note: order.paymentDetails.failureReason,
      changedBy: req.user._id,
    });
    await order.save();
    await PaymentTransaction.updateOne(
      { gatewayOrderId },
      { $set: { status: outcome, failureReason: order.paymentDetails.failureReason } }
    );
    return res.json({
      success: true,
      message: order.paymentDetails.failureReason,
      data: { order },
    });
  }

  const demoPaymentId = `demo_pay_${crypto.randomBytes(10).toString('hex')}`;
  const result = await finalizePaidOrder({
    orderId: order._id,
    gatewayOrderId,
    gatewayPaymentId: demoPaymentId,
    paymentMode: 'demo',
    signatureVerified: true,
  });

  res.json({
    success: true,
    message: 'Demo payment confirmed (local demonstration only — not a real transaction).',
    data: { order: result.order, alreadyProcessed: result.alreadyProcessed },
  });
});

export const reportPaymentFailure = asyncHandler(async (req, res, next) => {
  const { orderId, reason, status } = req.body;
  const order = await Order.findById(orderId);
  if (!order) {
    return next(new AppError('Order not found.', 404, 'ORDER_NOT_FOUND'));
  }
  if (String(order.user) !== String(req.user._id)) {
    return next(new AppError('Forbidden.', 403, 'FORBIDDEN'));
  }

  // Never downgrade an already paid order
  if (order.paymentStatus === 'paid' || order.paymentStatus === 'demo_paid') {
    return res.json({ success: true, data: { order } });
  }

  order.paymentStatus = status;
  order.paymentDetails.failureReason = reason;
  if (status === 'cancelled') {
    order.orderStatus = 'cancelled';
  }
  order.statusHistory.push({
    status: order.orderStatus,
    note: `Payment ${status}: ${reason}`,
    changedBy: req.user._id,
  });
  await order.save();

  if (order.paymentDetails.gatewayOrderId) {
    await PaymentTransaction.updateOne(
      { gatewayOrderId: order.paymentDetails.gatewayOrderId },
      { $set: { status, failureReason: reason } }
    );
  }

  res.json({
    success: true,
    message: `Payment marked as ${status}.`,
    data: { order },
  });
});

export const handleRazorpayWebhook = asyncHandler(async (req, res, next) => {
  const signature = req.get('x-razorpay-signature');
  const rawBody = req.body;

  if (!verifyWebhookSignature(rawBody, signature)) {
    return next(new AppError('Invalid webhook signature.', 400, 'INVALID_WEBHOOK_SIGNATURE'));
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    return next(new AppError('Malformed webhook JSON.', 400, 'INVALID_JSON'));
  }

  const eventType = payload.event;
  const paymentEntity = payload?.payload?.payment?.entity;

  if (!paymentEntity?.order_id) {
    return res.json({ received: true });
  }

  const gatewayOrderId = paymentEntity.order_id;
  const gatewayPaymentId = paymentEntity.id;
  const eventId =
    req.get('x-razorpay-event-id') || `${eventType}_${gatewayPaymentId || gatewayOrderId}`;

  const existingTx = await PaymentTransaction.findOne({ gatewayOrderId });
  if (!existingTx) {
    logger.warn(`Webhook received for unknown gatewayOrderId: ${gatewayOrderId}`);
    return res.json({ received: true });
  }

  // Idempotency guard for duplicate webhook deliveries
  if (existingTx.processedEvents.includes(eventId)) {
    return res.json({ received: true, duplicate: true });
  }

  if (eventType === 'payment.captured') {
    await finalizePaidOrder({
      orderId: existingTx.order,
      gatewayOrderId,
      gatewayPaymentId,
      paymentMode: 'razorpay',
      signatureVerified: true,
      eventId,
    });
  } else if (eventType === 'payment.failed') {
    const order = await Order.findById(existingTx.order);
    if (order && order.paymentStatus !== 'paid' && order.paymentStatus !== 'demo_paid') {
      order.paymentStatus = 'failed';
      order.paymentDetails.failureReason =
        paymentEntity.error_description || 'Payment failed at gateway.';
      await order.save();
    }
    await PaymentTransaction.updateOne(
      { gatewayOrderId },
      {
        $set: {
          status: 'failed',
          failureReason: paymentEntity.error_description || 'Payment failed',
        },
        $addToSet: { processedEvents: eventId },
      }
    );
  }

  res.json({ received: true });
});
