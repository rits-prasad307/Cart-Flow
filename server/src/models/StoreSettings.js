import mongoose from 'mongoose';

const storeSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    storeName: { type: String, default: 'Cart Flow' },
    tagline: { type: String, default: 'Everyday Style, Thoughtfully Priced' },
    currency: { type: String, default: 'INR' },
    currencySymbol: { type: String, default: '₹' },
    freeShippingThreshold: { type: Number, default: 499, min: 0 },
    standardShippingFee: { type: Number, default: 49, min: 0 },
    expressShippingFee: { type: Number, default: 99, min: 0 },
    taxRatePercent: { type: Number, default: 12, min: 0, max: 50 },
    announcementText: {
      type: String,
      default: 'Free standard delivery across India on orders over ₹499 · Code WELCOME10 for 10% off',
    },
    supportEmail: { type: String, default: 'concierge@cartflow.example' },
    supportPhone: { type: String, default: '+91 22 4890 1234' },
    storeAddress: {
      type: String,
      default: '14 Kala Ghoda Heritage Lane, Fort, Mumbai 400001, India',
    },
    returnWindowDays: { type: Number, default: 14, min: 0, max: 90 },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model('StoreSettings', storeSettingsSchema);
