import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true },
    image: { type: String, default: '' },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    variantLabel: { type: String, default: '' },
    unitPrice: { type: Number, required: true, min: 0 },
    originalUnitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true, default: 'India' },
  },
  { _id: false }
);

const statusEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: '' },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    shippingAddress: {
      type: shippingAddressSnapshotSchema,
      required: true,
    },
    shippingMethod: {
      type: String,
      enum: ['standard', 'express'],
      default: 'standard',
    },
    pricing: {
      currency: { type: String, default: 'INR' },
      subtotal: { type: Number, required: true, min: 0 },
      discountAmount: { type: Number, default: 0, min: 0 },
      shippingAmount: { type: Number, default: 0, min: 0 },
      taxRatePercent: { type: Number, default: 0, min: 0 },
      taxAmount: { type: Number, default: 0, min: 0 },
      totalAmount: { type: Number, required: true, min: 0 },
    },
    couponSnapshot: {
      couponId: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon', default: null },
      code: { type: String, default: null },
      discountType: { type: String, default: null },
      discountValue: { type: Number, default: null },
    },
    paymentMode: {
      type: String,
      enum: ['razorpay', 'demo'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'demo_paid', 'failed', 'cancelled', 'refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: [
        'pending_payment',
        'confirmed',
        'processing',
        'packed',
        'shipped',
        'delivered',
        'cancelled',
        'refunded',
      ],
      default: 'pending_payment',
      index: true,
    },
    paymentDetails: {
      gatewayOrderId: { type: String, default: null, index: true },
      gatewayPaymentId: { type: String, default: null },
      verifiedAt: { type: Date, default: null },
      failureReason: { type: String, default: null },
      demoNonceHash: { type: String, select: false, default: null },
    },
    stockDeducted: {
      type: Boolean,
      default: false,
    },
    cartCleared: {
      type: Boolean,
      default: false,
    },
    trackingNumber: {
      type: String,
      trim: true,
      default: '',
    },
    carrier: {
      type: String,
      trim: true,
      default: '',
    },
    customerNote: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    cancellationRequest: {
      requested: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      requestedAt: { type: Date, default: null },
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
    statusHistory: {
      type: [statusEventSchema],
      default: [],
    },
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1 });
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const Order = mongoose.model('Order', orderSchema);
