import { z } from 'zod';
import { objectIdSchema } from './authValidators.js';

export const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a rating between 1 and 5').max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(8, 'Review must be at least 8 characters').max(1200),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').max(160).toLowerCase(),
  source: z.string().trim().max(40).optional().default('homepage'),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(160).toLowerCase(),
  subject: z.string().trim().min(3, 'Please enter a subject').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

const variantSchema = z.object({
  sku: z.string().trim().min(2).max(60).toUpperCase(),
  label: z.string().trim().min(1).max(60),
  color: z.string().trim().max(40).optional().default(''),
  size: z.string().trim().max(30).optional().default(''),
  stock: z.coerce.number().int().min(0),
  priceOverride: z.coerce.number().min(0).nullable().optional().default(null),
});

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .refine(
      (val) => val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/'),
      'Image URL must be a valid HTTP(S) URL or relative path'
    ),
  alt: z.string().trim().max(180).optional().default(''),
  isPrimary: z.boolean().optional().default(false),
});

export const adminProductSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name is required').max(140),
    slug: z.string().trim().max(160).optional(),
    sku: z.string().trim().min(2, 'SKU is required').max(60).toUpperCase(),
    shortDescription: z.string().trim().max(300).optional().default(''),
    description: z.string().trim().min(10, 'Description is required').max(4000),
    category: objectIdSchema,
    brand: z.string().trim().max(80).optional().default('Cart Flow Atelier'),
    price: z.coerce.number().min(1, 'Price must be at least 1'),
    salePrice: z.coerce.number().min(0).nullable().optional().default(null),
    stock: z.coerce.number().int().min(0).default(0),
    lowStockThreshold: z.coerce.number().int().min(0).optional().default(5),
    images: z.array(imageSchema).max(8).optional().default([]),
    variants: z.array(variantSchema).max(30).optional().default([]),
    tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
    materials: z.string().trim().max(300).optional().default(''),
    careInstructions: z.string().trim().max(300).optional().default(''),
    isPublished: z.boolean().optional().default(true),
    isFeatured: z.boolean().optional().default(false),
    isNewArrival: z.boolean().optional().default(false),
    isBestSeller: z.boolean().optional().default(false),
  })
  .refine(
    (d) => d.salePrice === null || d.salePrice === undefined || d.salePrice < d.price,
    { message: 'Sale price must be strictly lower than regular price', path: ['salePrice'] }
  );

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).optional().default(''),
  image: z.string().trim().max(500).optional().default(''),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const adminOrderUpdateSchema = z.object({
  orderStatus: z
    .enum([
      'confirmed',
      'processing',
      'packed',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
    ])
    .optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  carrier: z.string().trim().max(80).optional(),
  note: z.string().trim().max(300).optional().default(''),
});

export const adminUserStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

export const adminCouponSchema = z
  .object({
    code: z.string().trim().min(2).max(40).toUpperCase(),
    description: z.string().trim().max(200).optional().default(''),
    discountType: z.enum(['percentage', 'fixed']),
    discountValue: z.coerce.number().min(1),
    minOrderValue: z.coerce.number().min(0).optional().default(0),
    maxDiscountAmount: z.coerce.number().min(0).nullable().optional().default(null),
    startsAt: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}/)).optional(),
    expiresAt: z
      .string()
      .datetime()
      .or(z.string().regex(/^\d{4}-\d{2}-\d{2}/))
      .nullable()
      .optional()
      .default(null),
    usageLimit: z.coerce.number().int().min(1).nullable().optional().default(null),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (d) => (d.discountType === 'percentage' ? d.discountValue <= 90 : true),
    { message: 'Percentage discount cannot exceed 90%', path: ['discountValue'] }
  );

export const adminReviewStatusSchema = z.object({
  status: z.enum(['approved', 'pending', 'rejected']),
});

export const adminSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().max(120).optional().default(''),
  currencySymbol: z.string().trim().min(1).max(5).optional().default('₹'),
  freeShippingThreshold: z.coerce.number().min(0),
  standardShippingFee: z.coerce.number().min(0),
  expressShippingFee: z.coerce.number().min(0),
  taxRatePercent: z.coerce.number().min(0).max(50),
  announcementText: z.string().trim().max(240).optional().default(''),
  supportEmail: z.string().trim().email(),
  supportPhone: z.string().trim().max(30),
  storeAddress: z.string().trim().max(300),
  returnWindowDays: z.coerce.number().int().min(0).max(90),
});
