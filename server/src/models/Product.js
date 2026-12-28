import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema(
  {
    sku: { type: String, required: true, trim: true, uppercase: true },
    label: { type: String, required: true, trim: true, maxlength: 60 },
    color: { type: String, trim: true, maxlength: 40, default: '' },
    size: { type: String, trim: true, maxlength: 30, default: '' },
    stock: { type: Number, required: true, min: 0, default: 0 },
    priceOverride: { type: Number, min: 0, default: null },
  },
  { _id: true }
);

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, trim: true, maxlength: 180, default: '' },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 60,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 4000,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    brand: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Cart Flow Atelier',
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price must be non-negative'],
    },
    salePrice: {
      type: Number,
      min: [0, 'Sale price must be non-negative'],
      default: null,
      validate: {
        validator(val) {
          if (val === null || val === undefined) return true;
          return val < this.price;
        },
        message: 'Sale price must be lower than the regular price',
      },
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
      index: true,
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    variants: {
      type: [variantSchema],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
    materials: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    careInstructions: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isNewArrival: {
      type: Boolean,
      default: false,
      index: true,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
      index: true,
    },
    salesCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isDemoData: {
      type: Boolean,
      default: false,
    },
    priceReferenceNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    priceCheckedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ isPublished: 1, price: 1 });
productSchema.index({ isPublished: 1, createdAt: -1 });
productSchema.index({ isPublished: 1, salesCount: -1 });

productSchema.virtual('effectivePrice').get(function effectivePrice() {
  return this.salePrice !== null && this.salePrice !== undefined ? this.salePrice : this.price;
});

productSchema.virtual('totalStock').get(function totalStock() {
  if (this.variants && this.variants.length > 0) {
    return this.variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  }
  return this.stock;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

export const Product = mongoose.model('Product', productSchema);
