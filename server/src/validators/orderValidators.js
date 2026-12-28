import { z } from 'zod';
import { objectIdSchema } from './authValidators.js';

export const cartItemAddSchema = z.object({
  productId: objectIdSchema,
  variantId: objectIdSchema.nullable().optional().default(null),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(50),
});

export const cartSyncSchema = z.object({
  items: z
    .array(
      z.object({
        productId: objectIdSchema,
        variantId: objectIdSchema.nullable().optional().default(null),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .max(50),
});

export const applyCouponSchema = z.object({
  code: z.string().trim().min(2, 'Please enter a coupon code').max(40),
});

export const checkoutCreateOrderSchema = z.object({
  addressId: objectIdSchema.optional(),
  shippingAddress: z
    .object({
      fullName: z.string().trim().min(2).max(100),
      phone: z.string().trim().regex(/^[+\d\s-]{8,20}$/, 'Invalid phone number'),
      line1: z.string().trim().min(4).max(180),
      line2: z.string().trim().max(180).optional().default(''),
      city: z.string().trim().min(2).max(80),
      state: z.string().trim().min(2).max(80),
      postalCode: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit PIN code'),
      country: z.string().trim().min(2).max(60).optional().default('India'),
    })
    .optional(),
  contactEmail: z.string().trim().email('Valid contact email required').toLowerCase().optional(),
  shippingMethod: z.enum(['standard', 'express']).optional().default('standard'),
  couponCode: z.string().trim().max(40).nullable().optional().default(null),
  customerNote: z.string().trim().max(400).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(100).optional(),
});

export const verifyRazorpaySchema = z.object({
  orderId: objectIdSchema,
  razorpay_order_id: z.string().trim().min(1),
  razorpay_payment_id: z.string().trim().min(1),
  razorpay_signature: z.string().trim().min(1),
});

export const verifyDemoPaymentSchema = z.object({
  orderId: objectIdSchema,
  gatewayOrderId: z.string().trim().min(1),
  demoNonce: z.string().trim().min(16),
  outcome: z.enum(['success', 'failed', 'cancelled']).optional().default('success'),
});

export const paymentFailureSchema = z.object({
  orderId: objectIdSchema,
  reason: z.string().trim().max(300).optional().default('Payment cancelled or failed by user.'),
  status: z.enum(['failed', 'cancelled']).optional().default('failed'),
});

export const cancelOrderRequestSchema = z.object({
  reason: z.string().trim().min(5, 'Please provide a brief cancellation reason').max(400),
});
