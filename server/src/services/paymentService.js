import crypto from 'node:crypto';
import { env, isRazorpayConfigured } from '../config/env.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { toPaise } from '../utils/currency.js';
import { AppError } from '../utils/AppError.js';

export function getPaymentCapabilities() {
  const razorpayReady = isRazorpayConfigured();
  return {
    razorpayConfigured: razorpayReady,
    mode: razorpayReady ? 'razorpay' : 'demo',
    keyId: razorpayReady ? env.razorpayKeyId : null,
    demoModeNotice: razorpayReady
      ? null
      : 'Razorpay credentials are not configured. Local Demonstration Payment Mode is active — payments are simulated for project evaluation and are NOT real transactions.',
  };
}

/**
 * Creates a gateway order (real Razorpay order when configured,
 * or a server-signed demo order nonce when running in Local Demo Mode).
 */
export async function createPaymentOrder(order) {
  const amountPaise = toPaise(order.pricing.totalAmount);
  const currency = order.pricing.currency || 'INR';

  if (amountPaise <= 0) {
    throw new AppError('Order amount must be greater than zero.', 400, 'INVALID_AMOUNT');
  }

  const client = getRazorpayClient();

  if (client) {
    const rzpOrder = await client.orders.create({
      amount: amountPaise,
      currency,
      receipt: order.orderNumber,
      notes: {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
      },
    });
    return {
      provider: 'razorpay',
      gatewayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: env.razorpayKeyId,
      demoNonce: null,
      demoNonceHash: null,
    };
  }

  // Clearly labelled local demonstration mode (not allowed in production unless explicitly intended)
  if (env.isProd) {
    throw new AppError(
      'Payment gateway is not configured for production. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.',
      503,
      'PAYMENT_UNAVAILABLE'
    );
  }

  const demoOrderId = `demo_ord_${crypto.randomBytes(10).toString('hex')}`;
  const demoNonce = crypto.randomBytes(24).toString('hex');
  const demoNonceHash = crypto.createHash('sha256').update(demoNonce).digest('hex');

  return {
    provider: 'demo',
    gatewayOrderId: demoOrderId,
    amountPaise,
    currency,
    keyId: null,
    demoNonce,
    demoNonceHash,
  };
}

/**
 * Verifies Razorpay HMAC-SHA256 payment signature using timing-safe comparison.
 */
export function verifyRazorpaySignature({ gatewayOrderId, gatewayPaymentId, signature }) {
  if (!isRazorpayConfigured()) {
    throw new AppError('Razorpay is not configured on the server.', 503, 'PAYMENT_UNAVAILABLE');
  }
  if (!gatewayOrderId || !gatewayPaymentId || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${gatewayOrderId}|${gatewayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(String(signature), 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Verifies server-issued demo payment nonce using timing-safe comparison.
 */
export function verifyDemoNonce(demoNonce, storedHash) {
  if (!demoNonce || !storedHash) return false;
  const candidateHash = crypto.createHash('sha256').update(String(demoNonce)).digest('hex');
  const a = Buffer.from(candidateHash, 'utf8');
  const b = Buffer.from(storedHash, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay webhook HMAC-SHA256 signature against the raw JSON body.
 */
export function verifyWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!env.razorpayWebhookSecret || !signatureHeader || !rawBodyBuffer) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signatureHeader), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
