import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import { startTestDb, clearTestDb, stopTestDb } from './helpers/testDb.js';
import { runSeed } from '../src/scripts/seed.js';
import { User } from '../src/models/User.js';
import { Product } from '../src/models/Product.js';
import { Category } from '../src/models/Category.js';
import { Order } from '../src/models/Order.js';
import { signAuthToken } from '../src/services/tokenService.js';

const app = createApp();

// Helper to obtain CSRF cookie + header from an agent
async function getCsrfAgent() {
  const agent = request.agent(app);
  const csrfRes = await agent.get('/api/v1/auth/csrf');
  const token = csrfRes.body.data.csrfToken;
  return { agent, csrfToken: token };
}

describe('Cart Flow REST API Integration Tests', () => {
  beforeAll(async () => {
    await startTestDb();
  });

  afterAll(async () => {
    await stopTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
    await runSeed({ silent: true });
  });

  describe('Health & Catalog', () => {
    it('returns healthy status', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.service).toBe('cart-flow-api');
    });

    it('lists seeded categories and products with filters and sorting', async () => {
      const catRes = await request(app).get('/api/v1/categories');
      expect(catRes.status).toBe(200);
      expect(catRes.body.data.categories.length).toBeGreaterThanOrEqual(5);

      const prodRes = await request(app).get('/api/v1/products?limit=40');
      expect(prodRes.status).toBe(200);
      expect(prodRes.body.data.products.length).toBeGreaterThanOrEqual(30);

      const filtered = await request(app).get('/api/v1/products?category=bags-wallets&sort=price_asc');
      expect(filtered.status).toBe(200);
      expect(filtered.body.data.products.length).toBeGreaterThan(0);
      expect(filtered.body.data.products.every((p) => p.category.slug === 'bags-wallets')).toBe(true);

      const prices = filtered.body.data.products.map((p) => p.salePrice ?? p.price);
      const sorted = [...prices].sort((a, b) => a - b);
      expect(prices).toEqual(sorted);

      const under199 = await request(app).get('/api/v1/products?maxPrice=199&sort=price_asc');
      expect(under199.status).toBe(200);
      expect(under199.body.data.products.length).toBeGreaterThanOrEqual(5);
      expect(under199.body.data.products.every((p) => (p.salePrice ?? p.price) <= 199)).toBe(true);

      const essentials = await request(app).get('/api/v1/products?tag=everyday-essentials');
      expect(essentials.status).toBe(200);
      expect(essentials.body.data.products.length).toBeGreaterThanOrEqual(8);
    });

    it('returns 404 for unknown product slug', async () => {
      const res = await request(app).get('/api/v1/products/does-not-exist-xyz');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('searches products by keyword', async () => {
      const res = await request(app).get('/api/v1/products?q=kurti');
      expect(res.status).toBe(200);
      expect(res.body.data.products.some((p) => p.slug === 'printed-straight-cotton-kurti')).toBe(true);
    });

    it('ensures every seeded product has valid primary image metadata and accurate local assets', async () => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const res = await request(app).get('/api/v1/products?limit=50');
      expect(res.status).toBe(200);
      const products = res.body.data.products;
      expect(products.length).toBe(32);

      const seenPrimaryUrls = new Set();
      for (const product of products) {
        expect(Array.isArray(product.images) && product.images.length > 0).toBe(true);
        const primary = product.images.find((i) => i.isPrimary) || product.images[0];
        expect(primary.url).toMatch(/^(https?:\/\/|\/images\/|\/uploads\/)/);
        expect(primary.alt && primary.alt.trim().length > 2).toBe(true);

        // No two products should share the exact same primary image URL
        expect(seenPrimaryUrls.has(primary.url)).toBe(false);
        seenPrimaryUrls.add(primary.url);

        if (primary.url.startsWith('/images/')) {
          const diskPath = path.resolve(process.cwd(), '../client/public', primary.url.slice(1));
          expect(fs.existsSync(diskPath)).toBe(true);
        }
      }

      // Specific regression check for reported mismatches
      const clawClips = products.find((p) => p.slug === 'matte-hair-claw-clip-set');
      expect(clawClips.images[0].url).toBe('/images/prod-hair-claw-clips.jpg');

      const coinPouch = products.find((p) => p.slug === 'mini-canvas-zip-coin-pouch');
      expect(coinPouch.images[0].url).toBe('/images/prod-coin-pouch.jpg');

      const sandals = products.find((p) => p.slug === 'everyday-flat-strappy-sandals');
      expect(sandals.images[0].url).toBe('/images/prod-flat-sandals.jpg');

      const stand = products.find((p) => p.slug === 'foldable-metal-tabletop-phone-stand');
      expect(stand.images[0].url).toBe('/images/prod-phone-stand.jpg');

      const earphoneCase = products.find((p) => p.slug === 'hard-shell-earphone-cable-case');
      expect(earphoneCase.images[0].url).toBe('/images/prod-earphone-case.jpg');
    });
  });

  describe('Authentication & Authorization', () => {
    it('registers, logs in, rejects invalid credentials, and enforces protected routes', async () => {
      const { agent, csrfToken } = await getCsrfAgent();

      // Unauthenticated protected route check
      const meUnauth = await agent.get('/api/v1/auth/me');
      expect(meUnauth.status).toBe(401);

      // Register
      const regRes = await agent
        .post('/api/v1/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Priya Sharma',
          email: 'priya@example.com',
          password: 'Password123',
          confirmPassword: 'Password123',
        });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.user.role).toBe('customer');
      expect(regRes.body.data.user.passwordHash).toBeUndefined();

      // Protected /me works with HTTP-only cookie
      const meRes = await agent.get('/api/v1/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('priya@example.com');

      // Normal customer cannot access admin routes
      const adminDenied = await agent.get('/api/v1/admin/analytics');
      expect(adminDenied.status).toBe(403);

      // Profile endpoint cannot escalate role
      await agent
        .patch('/api/v1/users/profile')
        .set('X-CSRF-Token', csrfToken)
        .send({ name: 'Priya S.', role: 'admin' });
      const checkUser = await User.findOne({ email: 'priya@example.com' });
      expect(checkUser.role).toBe('customer');

      // Invalid password rejected on login
      const badLogin = await agent
        .post('/api/v1/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'priya@example.com', password: 'WrongPassword1' });
      expect(badLogin.status).toBe(401);

      // Logout clears cookie
      const logoutRes = await agent.post('/api/v1/auth/logout').set('X-CSRF-Token', csrfToken);
      expect(logoutRes.status).toBe(200);
      const afterLogout = await agent.get('/api/v1/auth/me');
      expect(afterLogout.status).toBe(401);
    });

    it('rejects state-changing cookie requests without valid CSRF token', async () => {
      const { agent } = await getCsrfAgent();
      const res = await agent.post('/api/v1/auth/login').send({
        email: 'a@b.com',
        password: 'Password123',
      });
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_INVALID');
    });
  });

  describe('Cart Calculations, Stock Validation, Coupons & Checkout', () => {
    it('recalculates cart totals server-side, validates stock & coupons, and completes idempotent demo checkout', async () => {
      const { agent, csrfToken } = await getCsrfAgent();

      await agent
        .post('/api/v1/auth/register')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Aarav Patel',
          email: 'aarav@example.com',
          password: 'Password123',
          confirmPassword: 'Password123',
        });

      const product = await Product.findOne({ slug: 'minimalist-analog-leather-strap-watch' });
      const outOfStock = await Product.findOne({ slug: 'everyday-flat-strappy-sandals' });
      const initialStock = product.stock;

      // Reject out-of-stock add
      const oosRes = await agent
        .post('/api/v1/cart/items')
        .set('X-CSRF-Token', csrfToken)
        .send({ productId: String(outOfStock._id), quantity: 1 });
      expect(oosRes.status).toBe(400);
      expect(oosRes.body.error.code).toBe('OUT_OF_STOCK');

      // Reject quantity exceeding stock
      const tooManyRes = await agent
        .post('/api/v1/cart/items')
        .set('X-CSRF-Token', csrfToken)
        .send({ productId: String(product._id), quantity: initialStock + 5 });
      expect(tooManyRes.status).toBe(400);
      expect(tooManyRes.body.error.code).toBe('INSUFFICIENT_STOCK');

      // Add valid item (attempting to sneak a fake price should be ignored)
      const addRes = await agent
        .post('/api/v1/cart/items')
        .set('X-CSRF-Token', csrfToken)
        .send({ productId: String(product._id), quantity: 1, price: 1 });
      expect(addRes.status).toBe(201);
      expect(addRes.body.data.pricing.subtotal).toBe(product.salePrice);

      // Apply invalid coupon -> rejected
      const badCoupon = await agent
        .post('/api/v1/cart/coupon')
        .set('X-CSRF-Token', csrfToken)
        .send({ code: 'FAKECODE99' });
      expect(badCoupon.status).toBe(400);

      // Apply valid WELCOME10 coupon (10% off 599 = 59.9)
      const goodCoupon = await agent
        .post('/api/v1/cart/coupon')
        .set('X-CSRF-Token', csrfToken)
        .send({ code: 'WELCOME10' });
      expect(goodCoupon.status).toBe(200);
      expect(goodCoupon.body.data.pricing.discountAmount).toBe(59.9);

      // Save address
      const addrRes = await agent
        .post('/api/v1/users/addresses')
        .set('X-CSRF-Token', csrfToken)
        .send({
          fullName: 'Aarav Patel',
          phone: '9876543210',
          line1: '21 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          postalCode: '400020',
          country: 'India',
        });
      expect(addrRes.status).toBe(201);
      const addressId = addrRes.body.data.addresses[0]._id;

      // Checkout with idempotency key
      const idemKey = `test-idem-${crypto.randomUUID()}`;
      const checkoutRes = await agent
        .post('/api/v1/orders/checkout')
        .set('X-CSRF-Token', csrfToken)
        .send({ addressId, shippingMethod: 'standard', idempotencyKey: idemKey });
      expect(checkoutRes.status).toBe(201);
      const { order, payment } = checkoutRes.body.data;
      expect(order.paymentStatus).toBe('pending');
      expect(payment.provider).toBe('demo');

      // Duplicate checkout with same idempotency key returns same order (no duplicate)
      const dupCheckout = await agent
        .post('/api/v1/orders/checkout')
        .set('X-CSRF-Token', csrfToken)
        .send({ addressId, shippingMethod: 'standard', idempotencyKey: idemKey });
      expect(dupCheckout.body.data.order._id).toBe(order._id);

      // Verify demo payment with bogus nonce -> rejected
      const badNonce = await agent
        .post('/api/v1/payments/verify/demo')
        .set('X-CSRF-Token', csrfToken)
        .send({
          orderId: order._id,
          gatewayOrderId: payment.gatewayOrderId,
          demoNonce: 'invalid-fake-nonce-123456',
          outcome: 'success',
        });
      expect(badNonce.status).toBe(400);

      // Verify demo payment with genuine server-issued nonce
      const verifyRes = await agent
        .post('/api/v1/payments/verify/demo')
        .set('X-CSRF-Token', csrfToken)
        .send({
          orderId: order._id,
          gatewayOrderId: payment.gatewayOrderId,
          demoNonce: payment.demoNonce,
          outcome: 'success',
        });
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.order.paymentStatus).toBe('demo_paid');
      expect(verifyRes.body.data.order.orderStatus).toBe('confirmed');

      // Duplicate verification call is idempotent (stock deducted only once)
      const dupVerify = await agent
        .post('/api/v1/payments/verify/demo')
        .set('X-CSRF-Token', csrfToken)
        .send({
          orderId: order._id,
          gatewayOrderId: payment.gatewayOrderId,
          demoNonce: payment.demoNonce,
          outcome: 'success',
        });
      expect(dupVerify.status).toBe(200);

      const updatedProduct = await Product.findById(product._id);
      expect(updatedProduct.stock).toBe(initialStock - 1);

      // Cart cleared after confirmed payment
      const cartAfter = await agent.get('/api/v1/cart');
      expect(cartAfter.body.data.items.length).toBe(0);

      // Another user cannot view this order (ownership enforced)
      const otherUser = await User.create({
        name: 'Other User',
        email: 'other@example.com',
        passwordHash: await User.hashPassword('Password123'),
        role: 'customer',
      });
      const otherToken = signAuthToken(otherUser);
      const unauthorizedView = await request(app)
        .get(`/api/v1/orders/${order._id}`)
        .set('Authorization', `Bearer ${otherToken}`);
      expect(unauthorizedView.status).toBe(403);
    });
  });

  describe('Admin Dashboard, Products, Orders & RBAC', () => {
    it('allows admins to manage products, update valid order fulfillment statuses, and view real analytics', async () => {
      const admin = await User.create({
        name: 'Site Admin',
        email: 'admin@cartflow.test',
        passwordHash: await User.hashPassword('AdminPass123'),
        role: 'admin',
      });
      const adminToken = signAuthToken(admin);
      const category = await Category.findOne({ slug: 'accessories' });

      // Create product
      const createRes = await request(app)
        .post('/api/v1/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Atelier Cufflink Set',
          sku: 'CF-TEST-999',
          description: 'Hand-finished brushed brass cufflink set for testing.',
          category: String(category._id),
          price: 4990,
          stock: 10,
          isPublished: true,
        });
      expect(createRes.status).toBe(201);
      const prodId = createRes.body.data.product._id;

      // Reject duplicate SKU
      const dupSku = await request(app)
        .post('/api/v1/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Duplicate SKU Item',
          sku: 'CF-TEST-999',
          description: 'Duplicate SKU should be rejected by server.',
          category: String(category._id),
          price: 3990,
          stock: 5,
        });
      expect(dupSku.status).toBe(409);

      // Update product
      const updRes = await request(app)
        .put(`/api/v1/admin/products/${prodId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Atelier Cufflink Set Updated',
          sku: 'CF-TEST-999',
          description: 'Updated brushed brass cufflink set for testing.',
          category: String(category._id),
          price: 5290,
          salePrice: 4490,
          stock: 8,
        });
      expect(updRes.status).toBe(200);
      expect(updRes.body.data.product.salePrice).toBe(4490);

      // Order lifecycle transition validation
      const customer = await User.create({
        name: 'Buyer One',
        email: 'buyer1@test.com',
        passwordHash: await User.hashPassword('BuyerPass123'),
        role: 'customer',
      });
      const order = await Order.create({
        orderNumber: 'CF-TEST-0001',
        user: customer._id,
        contactEmail: customer.email,
        items: [
          {
            product: prodId,
            name: 'Test Atelier Cufflink Set',
            slug: 'test-atelier-cufflink-set',
            sku: 'CF-TEST-999',
            unitPrice: 4490,
            originalUnitPrice: 5290,
            quantity: 1,
            lineTotal: 4490,
          },
        ],
        shippingAddress: {
          fullName: 'Buyer One',
          phone: '9988776655',
          line1: '10 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560001',
          country: 'India',
        },
        pricing: {
          currency: 'INR',
          subtotal: 4490,
          discountAmount: 0,
          shippingAmount: 0,
          taxRatePercent: 12,
          taxAmount: 538.8,
          totalAmount: 5028.8,
        },
        paymentMode: 'demo',
        paymentStatus: 'demo_paid',
        orderStatus: 'confirmed',
        stockDeducted: true,
      });

      // Illegal jump confirmed -> delivered rejected
      const badTransition = await request(app)
        .patch(`/api/v1/admin/orders/${order._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ orderStatus: 'delivered' });
      expect(badTransition.status).toBe(400);

      // Legal transition confirmed -> shipped
      const shipRes = await request(app)
        .patch(`/api/v1/admin/orders/${order._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ orderStatus: 'processing', trackingNumber: 'BD-123456', carrier: 'BlueDart' });
      expect(shipRes.status).toBe(200);
      expect(shipRes.body.data.order.orderStatus).toBe('processing');
      expect(shipRes.body.data.order.trackingNumber).toBe('BD-123456');

      // Analytics derive real totals from DB
      const analyticsRes = await request(app)
        .get('/api/v1/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.data.metrics.totalOrders).toBe(1);
      expect(analyticsRes.body.data.metrics.demoRevenue).toBeCloseTo(5028.8, 1);

      // Cannot delete category with attached products
      const delCatRes = await request(app)
        .delete(`/api/v1/admin/categories/${category._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delCatRes.status).toBe(409);

      // Delete created product
      const delProdRes = await request(app)
        .delete(`/api/v1/admin/products/${prodId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delProdRes.status).toBe(200);
    });
  });

  describe('Newsletter & Contact Forms', () => {
    it('validates and stores newsletter subscriptions and contact inquiries', async () => {
      const { agent, csrfToken } = await getCsrfAgent();

      const badEmail = await agent
        .post('/api/v1/newsletter')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'not-an-email' });
      expect(badEmail.status).toBe(400);

      const goodEmail = await agent
        .post('/api/v1/newsletter')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'collector@example.com' });
      expect(goodEmail.status).toBe(201);

      const contactRes = await agent
        .post('/api/v1/contact')
        .set('X-CSRF-Token', csrfToken)
        .send({
          name: 'Vikram Sen',
          email: 'vikram@example.com',
          subject: 'Sizing guidance',
          message: 'Could you share the shoulder width for the Siena blazer in size M?',
        });
      expect(contactRes.status).toBe(201);
      expect(contactRes.body.data.deliveryStatus).toBe('stored_only');
    });
  });

  describe('Payment Signatures, Webhooks, Failed/Cancelled Flows & Password Reset', () => {
    it('handles failed and cancelled demo payments without deducting stock or clearing cart', async () => {
      const { agent, csrfToken } = await getCsrfAgent();
      await agent.post('/api/v1/auth/register').set('X-CSRF-Token', csrfToken).send({
        name: 'Karan Verma',
        email: 'karan@example.com',
        password: 'Password123',
        confirmPassword: 'Password123',
      });

      const product = await Product.findOne({ slug: 'matte-ceramic-coffee-chai-mug' });
      const initialStock = product.stock;
      await agent
        .post('/api/v1/cart/items')
        .set('X-CSRF-Token', csrfToken)
        .send({ productId: String(product._id), quantity: 2 });

      const addrRes = await agent.post('/api/v1/users/addresses').set('X-CSRF-Token', csrfToken).send({
        fullName: 'Karan Verma',
        phone: '9876501234',
        line1: '55 Park Street',
        city: 'Kolkata',
        state: 'West Bengal',
        postalCode: '700016',
      });
      const addressId = addrRes.body.data.addresses[0]._id;

      // Failed payment outcome
      const chkFail = await agent
        .post('/api/v1/orders/checkout')
        .set('X-CSRF-Token', csrfToken)
        .send({ addressId, idempotencyKey: 'fail-flow-key-12345' });
      const failOrder = chkFail.body.data.order;
      const failPay = chkFail.body.data.payment;

      const failRes = await agent
        .post('/api/v1/payments/verify/demo')
        .set('X-CSRF-Token', csrfToken)
        .send({
          orderId: failOrder._id,
          gatewayOrderId: failPay.gatewayOrderId,
          demoNonce: failPay.demoNonce,
          outcome: 'failed',
        });
      expect(failRes.status).toBe(200);
      expect(failRes.body.data.order.paymentStatus).toBe('failed');
      expect((await Product.findById(product._id)).stock).toBe(initialStock);

      // Cancelled payment outcome
      const chkCancel = await agent
        .post('/api/v1/orders/checkout')
        .set('X-CSRF-Token', csrfToken)
        .send({ addressId, idempotencyKey: 'cancel-flow-key-12345' });
      const cancelOrder = chkCancel.body.data.order;
      const cancelPay = chkCancel.body.data.payment;

      const cancelRes = await agent
        .post('/api/v1/payments/verify/demo')
        .set('X-CSRF-Token', csrfToken)
        .send({
          orderId: cancelOrder._id,
          gatewayOrderId: cancelPay.gatewayOrderId,
          demoNonce: cancelPay.demoNonce,
          outcome: 'cancelled',
        });
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.order.paymentStatus).toBe('cancelled');
      expect(cancelRes.body.data.order.orderStatus).toBe('cancelled');
      expect((await Product.findById(product._id)).stock).toBe(initialStock);

      const cartAfter = await agent.get('/api/v1/cart');
      expect(cartAfter.body.data.items.length).toBe(1);
    });

    it('verifies Razorpay HMAC signatures, rejects bad signatures, prevents paid downgrade, and deduplicates webhooks', async () => {
      const { env } = await import('../src/config/env.js');
      const { PaymentTransaction } = await import('../src/models/PaymentTransaction.js');
      const prevKeyId = env.razorpayKeyId;
      const prevKeySecret = env.razorpayKeySecret;
      const prevWebhookSecret = env.razorpayWebhookSecret;

      env.razorpayKeyId = 'rzp_test_fixture_id';
      env.razorpayKeySecret = 'rzp_test_fixture_secret_value';
      env.razorpayWebhookSecret = 'rzp_test_webhook_secret_value';

      try {
        const user = await User.create({
          name: 'Neha Rao',
          email: 'neha@example.com',
          passwordHash: await User.hashPassword('Password123'),
          role: 'customer',
        });
        const token = signAuthToken(user);
        const product = await Product.findOne({ slug: 'slim-bi-fold-everyday-wallet' });
        const initialStock = product.stock;

        const rzpOrderId = 'order_test_hmac_001';
        const rzpPaymentId = 'pay_test_hmac_001';
        const order = await Order.create({
          orderNumber: 'CF-RZP-0001',
          user: user._id,
          contactEmail: user.email,
          items: [
            {
              product: product._id,
              name: product.name,
              slug: product.slug,
              sku: product.sku,
              unitPrice: product.price,
              originalUnitPrice: product.price,
              quantity: 1,
              lineTotal: product.price,
            },
          ],
          shippingAddress: {
            fullName: 'Neha Rao',
            phone: '9811122233',
            line1: '12 Connaught Place',
            city: 'New Delhi',
            state: 'Delhi',
            postalCode: '110001',
            country: 'India',
          },
          pricing: {
            currency: 'INR',
            subtotal: product.price,
            discountAmount: 0,
            shippingAmount: 49,
            taxRatePercent: 12,
            taxAmount: 39.48,
            totalAmount: product.price + 49 + 39.48,
          },
          paymentMode: 'razorpay',
          paymentStatus: 'pending',
          orderStatus: 'pending_payment',
          paymentDetails: { gatewayOrderId: rzpOrderId },
        });

        await PaymentTransaction.create({
          order: order._id,
          user: user._id,
          provider: 'razorpay',
          gatewayOrderId: rzpOrderId,
          amountPaise: Math.round(order.pricing.totalAmount * 100),
          currency: 'INR',
          status: 'created',
        });

        // 1. Reject invalid Razorpay signature
        const badSigRes = await request(app)
          .post('/api/v1/payments/verify/razorpay')
          .set('Authorization', `Bearer ${token}`)
          .send({
            orderId: String(order._id),
            razorpay_order_id: rzpOrderId,
            razorpay_payment_id: rzpPaymentId,
            razorpay_signature: 'invalid_signature_hex',
          });
        expect(badSigRes.status).toBe(400);
        expect(badSigRes.body.error.code).toBe('INVALID_SIGNATURE');
        expect((await Order.findById(order._id)).paymentStatus).toBe('failed');

        // 2. Accept valid Razorpay HMAC-SHA256 signature
        const validSignature = crypto
          .createHmac('sha256', env.razorpayKeySecret)
          .update(`${rzpOrderId}|${rzpPaymentId}`)
          .digest('hex');

        const goodSigRes = await request(app)
          .post('/api/v1/payments/verify/razorpay')
          .set('Authorization', `Bearer ${token}`)
          .send({
            orderId: String(order._id),
            razorpay_order_id: rzpOrderId,
            razorpay_payment_id: rzpPaymentId,
            razorpay_signature: validSignature,
          });
        expect(goodSigRes.status).toBe(200);
        expect(goodSigRes.body.data.order.paymentStatus).toBe('paid');
        expect((await Product.findById(product._id)).stock).toBe(initialStock - 1);

        // 3. Replaying invalid signature against ALREADY PAID order must NOT downgrade status
        const replayBad = await request(app)
          .post('/api/v1/payments/verify/razorpay')
          .set('Authorization', `Bearer ${token}`)
          .send({
            orderId: String(order._id),
            razorpay_order_id: rzpOrderId,
            razorpay_payment_id: rzpPaymentId,
            razorpay_signature: 'tampered_sig',
          });
        expect(replayBad.status).toBe(200);
        expect(replayBad.body.data.alreadyProcessed).toBe(true);
        expect((await Order.findById(order._id)).paymentStatus).toBe('paid');

        // 4. Webhook signature rejection & deterministic duplicate deduplication (no event-id header)
        const webhookBody = JSON.stringify({
          event: 'payment.captured',
          payload: { payment: { entity: { id: rzpPaymentId, order_id: rzpOrderId } } },
        });
        const badWebhook = await request(app)
          .post('/api/v1/payments/razorpay/webhook')
          .set('Content-Type', 'application/json')
          .set('x-razorpay-signature', 'wrong_webhook_sig')
          .send(webhookBody);
        expect(badWebhook.status).toBe(400);

        const validWebhookSig = crypto
          .createHmac('sha256', env.razorpayWebhookSecret)
          .update(webhookBody)
          .digest('hex');

        const wh1 = await request(app)
          .post('/api/v1/payments/razorpay/webhook')
          .set('Content-Type', 'application/json')
          .set('x-razorpay-signature', validWebhookSig)
          .send(webhookBody);
        expect(wh1.status).toBe(200);

        const wh2 = await request(app)
          .post('/api/v1/payments/razorpay/webhook')
          .set('Content-Type', 'application/json')
          .set('x-razorpay-signature', validWebhookSig)
          .send(webhookBody);
        expect(wh2.status).toBe(200);
        expect(wh2.body.duplicate).toBe(true);
        expect((await Product.findById(product._id)).stock).toBe(initialStock - 1);
      } finally {
        env.razorpayKeyId = prevKeyId;
        env.razorpayKeySecret = prevKeySecret;
        env.razorpayWebhookSecret = prevWebhookSecret;
      }
    });

    it('enforces single-use expiring password reset tokens', async () => {
      const { agent, csrfToken } = await getCsrfAgent();
      await agent.post('/api/v1/auth/register').set('X-CSRF-Token', csrfToken).send({
        name: 'Sonia Jain',
        email: 'sonia@example.com',
        password: 'OldPassword1',
        confirmPassword: 'OldPassword1',
      });

      const forgotRes = await agent
        .post('/api/v1/auth/forgot-password')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'sonia@example.com' });
      expect(forgotRes.status).toBe(200);
      const resetToken = forgotRes.body.data.devResetInfo.token;
      expect(resetToken).toBeTruthy();

      const resetRes = await agent
        .post('/api/v1/auth/reset-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          token: resetToken,
          password: 'NewPassword2',
          confirmPassword: 'NewPassword2',
        });
      expect(resetRes.status).toBe(200);

      // Reusing the same token must fail
      const reuseRes = await agent
        .post('/api/v1/auth/reset-password')
        .set('X-CSRF-Token', csrfToken)
        .send({
          token: resetToken,
          password: 'AnotherPassword3',
          confirmPassword: 'AnotherPassword3',
        });
      expect(reuseRes.status).toBe(400);
      expect(reuseRes.body.error.code).toBe('INVALID_RESET_TOKEN');

      // New password logs in; old password rejected
      const oldLogin = await agent
        .post('/api/v1/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'sonia@example.com', password: 'OldPassword1' });
      expect(oldLogin.status).toBe(401);

      const newLogin = await agent
        .post('/api/v1/auth/login')
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'sonia@example.com', password: 'NewPassword2' });
      expect(newLogin.status).toBe(200);
    });
  });
});
