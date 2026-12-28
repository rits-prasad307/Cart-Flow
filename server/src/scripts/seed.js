import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { connectDB, disconnectDB } from '../config/db.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { StoreSettings } from '../models/StoreSettings.js';
import { logger } from '../utils/logger.js';

const DEMO_PRICE_NOTE =
  'Illustrative demo pricing aligned with typical Indian marketplace ranges (Flipkart / Meesho style). Not a live verified listing.';

const CATEGORIES = [
  {
    name: "Women's Clothing",
    slug: 'women-clothing',
    description: 'Comfortable everyday cotton kurtis, casual tops, floral midi dresses, and relaxed denim priced for daily wear.',
    image: '/images/cat-apparel.jpg',
    displayOrder: 1,
    isFeatured: true,
  },
  {
    name: "Men's Clothing",
    slug: 'men-clothing',
    description: 'Breathable cotton T-shirts, casual Mandarin-collar shirts, slim jeans, and everyday chinos.',
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
    displayOrder: 2,
    isFeatured: true,
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    description: 'Lightweight daily-wear slides, flat strappy sandals, canvas loafers, and budget casual sneakers.',
    image: '/images/cat-footwear.jpg',
    displayOrder: 3,
    isFeatured: true,
  },
  {
    name: 'Bags & Wallets',
    slug: 'bags-wallets',
    description: 'Everyday canvas totes, college backpacks, crossbody slings, bi-fold wallets, and compact coin pouches.',
    image: '/images/cat-bags.jpg',
    displayOrder: 4,
    isFeatured: true,
  },
  {
    name: 'Watches & Accessories',
    slug: 'accessories',
    description: 'Clean everyday analog watches, UV400 sunglasses, hair claw clips, minimalist earrings, and belts.',
    image: '/images/cat-accessories.jpg',
    displayOrder: 5,
    isFeatured: true,
  },
  {
    name: 'Home & Kitchen',
    slug: 'home-kitchen',
    description: 'Stainless steel water bottles, ceramic mugs, cushion covers, storage jars, jar candles, and desk trays.',
    image: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80',
    displayOrder: 6,
    isFeatured: true,
  },
  {
    name: 'Mobile Accessories',
    slug: 'mobile-accessories',
    description: 'Slim matte phone cases, braided fast-charging cables, foldable phone stands, and earphone pouches.',
    image: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=900&q=80',
    displayOrder: 7,
    isFeatured: true,
  },
];

const PRODUCTS = [
  // ================= WOMEN'S CLOTHING (5) =================
  {
    name: 'Classic Purple & Gold Border Cotton Saree',
    slug: 'printed-straight-cotton-kurti',
    sku: 'CF-WMN-001',
    categorySlug: 'women-clothing',
    brand: 'Aarohi Daily',
    price: 549,
    salePrice: 449,
    stock: 48,
    shortDescription: 'Everyday woven purple cotton-blend saree finished with a gold zari-style border.',
    description: 'Lightweight festive and casual-wear drape in deep plum purple paired with a contrast magenta piping and traditional gold-toned woven border.',
    materials: 'Cotton Silk Blend',
    careInstructions: 'Gentle hand wash cold separately.',
    images: [
      { url: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80', alt: 'Classic Purple and Gold Border Cotton Saree', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-WMN-001-STD', label: 'Free Size (5.5m + Blouse)', size: 'Free Size', color: 'Purple & Gold', stock: 48 },
    ],
    tags: ['saree', 'ethnic', 'cotton', 'women', 'everyday-essentials', 'kurti'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 142,
  },
  {
    name: 'Women Black Graphic Cropped Cotton Top',
    slug: 'women-ribbed-cotton-round-neck-top',
    sku: 'CF-WMN-002',
    categorySlug: 'women-clothing',
    brand: 'Nitya Basics',
    price: 299,
    salePrice: 249,
    stock: 56,
    shortDescription: 'Soft black cropped round-neck cotton T-shirt with white graphic print.',
    description: 'A relaxed everyday casual tee that pairs smoothly with high-waist jeans, joggers, or layered shirts. Soft knitted cotton retains shape after repeated washes.',
    materials: '100% Combed Cotton',
    careInstructions: 'Machine wash cold inside out; dry in shade.',
    images: [
      { url: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=80', alt: 'Women Black Graphic Cropped Cotton Top', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-WMN-002-S', label: 'S · Black', size: 'S', color: 'Black', stock: 16 },
      { sku: 'CF-WMN-002-M', label: 'M · Black', size: 'M', color: 'Black', stock: 22 },
      { sku: 'CF-WMN-002-L', label: 'L · Black', size: 'L', color: 'Black', stock: 18 },
    ],
    tags: ['top', 't-shirt', 'women', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 118,
  },
  {
    name: 'Floral A-Line Midi Cotton Dress',
    slug: 'floral-a-line-midi-cotton-dress',
    sku: 'CF-WMN-003',
    categorySlug: 'women-clothing',
    brand: 'Aarohi Daily',
    price: 799,
    salePrice: 699,
    stock: 28,
    shortDescription: 'Airy knee-to-midi A-line casual dress with side pockets and soft lining.',
    description: 'Easy weekend styling with a comfortable elasticated waist, breathable woven cotton fabric, and subtle botanical print designed for all-day comfort.',
    materials: '100% Woven Cotton',
    careInstructions: 'Cold gentle wash. Warm iron on reverse.',
    images: [
      { url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', alt: 'Floral A-Line Midi Dress', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-WMN-003-S', label: 'S', size: 'S', stock: 8 },
      { sku: 'CF-WMN-003-M', label: 'M', size: 'M', stock: 12 },
      { sku: 'CF-WMN-003-L', label: 'L', size: 'L', stock: 8 },
    ],
    tags: ['dress', 'floral', 'midi', 'women'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 64,
  },
  {
    name: 'Patched Distressed Blue Denim Jeans',
    slug: 'relaxed-fit-high-waist-denim-jeans',
    sku: 'CF-WMN-004',
    categorySlug: 'women-clothing',
    brand: 'Denim Yard',
    price: 899,
    salePrice: 799,
    stock: 25,
    shortDescription: 'Mid-rise washed blue jeans featuring casual knee distress and embroidered patches.',
    description: 'Everyday street-style denim with comfortable stretch, five-pocket layout, distressed knee detail, and playful stitched badges.',
    materials: '98% Cotton Denim, 2% Lycra',
    careInstructions: 'Wash inside out in cold water.',
    images: [
      { url: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=900&q=80', alt: 'Patched Distressed Blue Denim Jeans', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-WMN-004-28', label: 'Waist 28 · Washed Blue', size: '28', color: 'Blue', stock: 7 },
      { sku: 'CF-WMN-004-30', label: 'Waist 30 · Washed Blue', size: '30', color: 'Blue', stock: 10 },
      { sku: 'CF-WMN-004-32', label: 'Waist 32 · Washed Blue', size: '32', color: 'Blue', stock: 8 },
    ],
    tags: ['jeans', 'denim', 'women'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 91,
  },
  {
    name: 'Cream Tailored Cotton-Linen Blazer',
    slug: 'cotton-linen-blend-short-kurti-top',
    sku: 'CF-WMN-005',
    categorySlug: 'women-clothing',
    brand: 'Aarohi Daily',
    price: 949,
    salePrice: 849,
    stock: 38,
    shortDescription: 'Single-button ivory cotton-linen casual blazer ideal for office and evening layering.',
    description: 'Clean structured silhouette cut from a breathable cotton-linen weave with notched lapels, front flap pockets, and single button closure.',
    materials: 'Cotton Linen Blend',
    careInstructions: 'Dry clean or gentle cold hand wash.',
    images: [
      { url: '/images/cat-apparel.jpg', alt: 'Cream Tailored Cotton-Linen Blazer', isPrimary: true },
    ],
    tags: ['blazer', 'linen', 'women', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 53,
  },

  // ================= MEN'S CLOTHING (5) =================
  {
    name: 'Classic Solid Cotton Round-Neck T-Shirt',
    slug: 'classic-solid-cotton-t-shirt',
    sku: 'CF-MEN-001',
    categorySlug: 'men-clothing',
    brand: 'Nitya Basics',
    price: 299,
    salePrice: 249,
    stock: 72,
    shortDescription: 'Combed 180 GSM regular-fit everyday cotton tee that stays crisp wash after wash.',
    description: 'Pre-shrunk, breathable single-jersey cotton built for humid Indian summers. Clean crew neckline and double-stitched hem make it an easy daily staple.',
    materials: '100% Combed Cotton (180 GSM)',
    careInstructions: 'Machine wash cold. Do not bleach.',
    images: [
      { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', alt: 'Solid Cotton Round-Neck T-Shirt', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-MEN-001-M', label: 'M · Off White', size: 'M', color: 'Off White', stock: 24 },
      { sku: 'CF-MEN-001-L', label: 'L · Off White', size: 'L', color: 'Off White', stock: 28 },
      { sku: 'CF-MEN-001-XL', label: 'XL · Charcoal', size: 'XL', color: 'Charcoal', stock: 20 },
    ],
    tags: ['t-shirt', 'men', 'cotton', 'everyday-essentials'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 196,
  },
  {
    name: 'Chambray Micro-Print Casual Cotton Shirt',
    slug: 'men-mandarin-collar-casual-shirt',
    sku: 'CF-MEN-002',
    categorySlug: 'men-clothing',
    brand: 'Kora Everyday',
    price: 499,
    salePrice: 449,
    stock: 36,
    shortDescription: 'Indigo chambray button-down shirt with subtle woven micro-dot pattern.',
    description: 'Smart yet relaxed regular-fit shirt featuring a classic spread collar, chest pocket, and three-quarter cuffed sleeves that look tidy tucked or untucked.',
    materials: '100% Washed Cotton Chambray',
    careInstructions: 'Machine wash cold; medium iron.',
    images: [
      { url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80', alt: 'Chambray Micro-Print Casual Cotton Shirt', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-MEN-002-M', label: 'M · Chambray Blue', size: 'M', color: 'Blue', stock: 12 },
      { sku: 'CF-MEN-002-L', label: 'L · Chambray Blue', size: 'L', color: 'Blue', stock: 14 },
      { sku: 'CF-MEN-002-XL', label: 'XL · Chambray Blue', size: 'XL', color: 'Blue', stock: 10 },
    ],
    tags: ['shirt', 'casual', 'men', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 112,
  },
  {
    name: 'Men Stretch Slim-Fit Cotton Chinos',
    slug: 'men-stretch-slim-fit-chinos',
    sku: 'CF-MEN-003',
    categorySlug: 'men-clothing',
    brand: 'Denim Yard',
    price: 699,
    salePrice: 649,
    stock: 30,
    shortDescription: 'Comfortable tapered everyday khaki trousers with slight elastane stretch.',
    description: 'Breathable twill fabric tailored for smart-casual commutes and office days. Features zip fly, deep side pockets, and buttoned welt back pockets.',
    materials: '97% Cotton Twill, 3% Elastane',
    careInstructions: 'Cold machine wash; iron inside out.',
    images: [
      { url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80', alt: 'Men Cotton Chinos', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-MEN-003-30', label: 'Waist 30 · Khaki', size: '30', color: 'Khaki', stock: 10 },
      { sku: 'CF-MEN-003-32', label: 'Waist 32 · Khaki', size: '32', color: 'Khaki', stock: 12 },
      { sku: 'CF-MEN-003-34', label: 'Waist 34 · Khaki', size: '34', color: 'Khaki', stock: 8 },
    ],
    tags: ['trousers', 'chinos', 'men'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 59,
  },
  {
    name: 'Printed Cotton Crew-Length Socks (Red Lips)',
    slug: 'cotton-ankle-socks-pack-of-3',
    sku: 'CF-MEN-004',
    categorySlug: 'men-clothing',
    brand: 'Nitya Basics',
    price: 149,
    salePrice: 119,
    stock: 95,
    shortDescription: 'Breathable white mid-calf cotton crew socks featuring bold red lip motif print.',
    description: 'Soft everyday unisex novelty socks knitted with comfortable stretch cuffs and breathable combed cotton yarn.',
    materials: '80% Combed Cotton, 18% Polyamide, 2% Spandex',
    careInstructions: 'Machine wash warm.',
    images: [
      { url: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=900&q=80', alt: 'Printed Cotton Crew-Length Socks', isPrimary: true },
    ],
    tags: ['socks', 'under-199', 'everyday-essentials', 'unisex'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 230,
  },
  {
    name: 'Unisex Oversized Graphic Cotton Tee',
    slug: 'unisex-oversized-graphic-cotton-tee',
    sku: 'CF-MEN-005',
    categorySlug: 'men-clothing',
    brand: 'Kora Everyday',
    price: 399,
    salePrice: 349,
    stock: 44,
    shortDescription: 'Relaxed drop-shoulder cotton T-shirt with clean minimalist line artwork.',
    description: 'Modern roomy fit crafted from heavier breathable cotton jersey for comfortable campus and weekend layering.',
    materials: '100% Cotton (200 GSM)',
    careInstructions: 'Wash inside out; avoid ironing directly on print.',
    images: [
      { url: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80', alt: 'Oversized Casual T-Shirt', isPrimary: true },
    ],
    tags: ['t-shirt', 'oversized', 'men', 'women'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 77,
  },

  // ================= FOOTWEAR (4) =================
  {
    name: 'Tan & Black Low-Top Casual Sneakers',
    slug: 'lightweight-minimalist-casual-sneakers',
    sku: 'CF-FTW-001',
    categorySlug: 'footwear',
    brand: 'Stride Everyday',
    price: 999,
    salePrice: 899,
    stock: 34,
    shortDescription: 'Tan canvas and black collar low-top casual sneakers with crisp white rubber sole.',
    description: 'Everyday walking and college sneakers built with soft padded collar, stitched flexible rubber sole, and warm tan lace-up upper.',
    materials: 'Canvas & Synthetic Upper · Cushioned Insole · Rubber Sole',
    careInstructions: 'Wipe gently with damp cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80', alt: 'Tan and Black Low-Top Casual Sneakers', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-FTW-001-7', label: 'UK 7 · Tan', size: 'UK 7', color: 'Tan', stock: 8 },
      { sku: 'CF-FTW-001-8', label: 'UK 8 · Tan', size: 'UK 8', color: 'Tan', stock: 12 },
      { sku: 'CF-FTW-001-9', label: 'UK 9 · Tan', size: 'UK 9', color: 'Tan', stock: 8 },
      { sku: 'CF-FTW-001-10', label: 'UK 10 · Tan', size: 'UK 10', color: 'Tan', stock: 6 },
    ],
    tags: ['sneakers', 'shoes', 'casual', 'footwear'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 134,
  },
  {
    name: 'Double-Buckle Comfort Cork Sandals',
    slug: 'soft-cushion-eva-slide-slippers',
    sku: 'CF-FTW-002',
    categorySlug: 'footwear',
    brand: 'Stride Everyday',
    price: 499,
    salePrice: 399,
    stock: 60,
    shortDescription: 'Taupe double-strap adjustable buckle slip-on sandals with contoured footbed.',
    description: 'Supportive daily-wear slip-on sandals featuring twin metal buckles, soft suede-style lining, and contoured cork-look sole for comfortable home and casual wear.',
    materials: 'Faux Suede Straps · Contoured Cork-Blend Footbed',
    careInstructions: 'Wipe clean with dry cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=900&q=80', alt: 'Double-Buckle Comfort Cork Sandals', isPrimary: true },
    ],
    tags: ['slippers', 'sandals', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 205,
  },
  {
    name: 'Crimson Mesh Daily Walking Shoes',
    slug: 'mesh-breathable-daily-walking-shoes',
    sku: 'CF-FTW-003',
    categorySlug: 'footwear',
    brand: 'Pace India',
    price: 1199,
    salePrice: 1099,
    stock: 22,
    shortDescription: 'Lightweight crimson-red knitted mesh lace-up shoes for daily walks and commutes.',
    description: 'Flexible cushioned outsole softens impact on concrete sidewalks while breathable knitted upper keeps feet cool throughout the day.',
    materials: 'Engineered Mesh Upper · Phylon Sole',
    careInstructions: 'Brush off dust; spot clean with mild soap.',
    images: [
      { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80', alt: 'Crimson Mesh Daily Walking Shoes', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-FTW-003-8', label: 'UK 8', size: 'UK 8', stock: 8 },
      { sku: 'CF-FTW-003-9', label: 'UK 9', size: 'UK 9', stock: 8 },
      { sku: 'CF-FTW-003-10', label: 'UK 10', size: 'UK 10', stock: 6 },
    ],
    tags: ['shoes', 'sneakers', 'walking', 'footwear'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 68,
  },
  {
    name: 'Everyday Flat Strappy Sandals',
    slug: 'everyday-flat-strappy-sandals',
    sku: 'CF-FTW-004',
    categorySlug: 'footwear',
    brand: 'Stride Everyday',
    price: 349,
    salePrice: null,
    stock: 0,
    shortDescription: 'Soft cushioned flat tan sandals with thin ankle buckle strap — awaiting restock.',
    description: 'Versatile ethnic and casual flat sandals pairing effortlessly with kurtis, palazzos, and cotton dresses. Currently out of stock until next batch.',
    materials: 'Faux Leather Upper · TPR Sole',
    careInstructions: 'Keep dry and wipe clean.',
    images: [
      { url: '/images/prod-flat-sandals.jpg', alt: 'Flat Tan Strappy Buckle Sandals', isPrimary: true },
    ],
    tags: ['sandals', 'women', 'restock'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 84,
  },

  // ================= BAGS & WALLETS (5) =================
  {
    name: 'Structured Everyday Faux-Leather Tote Bag',
    slug: 'structured-everyday-tote-bag',
    sku: 'CF-BAG-001',
    categorySlug: 'bags-wallets',
    brand: 'Craft Carry',
    price: 649,
    salePrice: 549,
    stock: 34,
    shortDescription: 'Roomy cognac tote bag sized comfortably for notebooks, tiffin, and a 14" laptop.',
    description: 'Practical daily work and college tote featuring sturdy shoulder straps, full zip closure, inner zip divider pocket, and easy-wipe pebbled finish.',
    materials: 'Pebbled Synthetic PU · Polyester Lining',
    careInstructions: 'Wipe clean with a soft dry cloth.',
    images: [
      { url: '/images/cat-bags.jpg', alt: 'Structured Everyday Tote Bag', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-BAG-001-COG', label: 'Cognac Tan', color: 'Cognac', stock: 20 },
      { sku: 'CF-BAG-001-BLK', label: 'Charcoal Black', color: 'Black', stock: 14 },
    ],
    tags: ['handbag', 'tote', 'bag', 'everyday-essentials'],
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 168,
  },
  {
    name: 'Compact Crossbody Sling Bag',
    slug: 'compact-crossbody-sling-bag',
    sku: 'CF-BAG-002',
    categorySlug: 'bags-wallets',
    brand: 'Craft Carry',
    price: 449,
    salePrice: 399,
    stock: 42,
    shortDescription: 'Lightweight everyday burgundy sling bag with adjustable strap for phone & keys.',
    description: 'Hands-free essential for market runs, metro commutes, and casual evenings. Holds a smartphone, slim wallet, lip balm, and earphones with ease.',
    materials: 'Smooth Faux Leather · Metal Clasp',
    careInstructions: 'Wipe clean with dry cloth.',
    images: [
      { url: '/images/promo-atelier.jpg', alt: 'Compact Crossbody Sling Bag', isPrimary: true },
    ],
    tags: ['sling', 'crossbody', 'bag', 'women'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 121,
  },
  {
    name: 'Slim Bi-Fold Everyday Wallet',
    slug: 'slim-bi-fold-everyday-wallet',
    sku: 'CF-BAG-003',
    categorySlug: 'bags-wallets',
    brand: 'Craft Carry',
    price: 329,
    salePrice: 279,
    stock: 64,
    shortDescription: 'Front-pocket friendly wallet with 6 card slots, coin flap, and dual currency sleeves.',
    description: 'Clean stitched everyday wallet designed to hold Indian currency notes flat without adding pocket bulk.',
    materials: 'Textured Faux Leather',
    careInstructions: 'Avoid soaking in water.',
    images: [
      { url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80', alt: 'Slim Bi-Fold Everyday Wallet', isPrimary: true },
    ],
    tags: ['wallet', 'men', 'everyday-essentials', 'gift'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 187,
  },
  {
    name: 'Water-Resistant College & Laptop Backpack',
    slug: 'water-resistant-college-laptop-backpack',
    sku: 'CF-BAG-004',
    categorySlug: 'bags-wallets',
    brand: 'Urban Sack',
    price: 799,
    salePrice: 699,
    stock: 29,
    shortDescription: '24L everyday commuter backpack with padded 15.6" laptop sleeve and bottle holder.',
    description: 'Balanced shoulder padding, durable zippers, and light splash-resistant polyester make this a reliable daily companion for college and office.',
    materials: 'Splash-Resistant Polyester',
    careInstructions: 'Hand wipe with damp cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', alt: 'College & Laptop Backpack', isPrimary: true },
    ],
    tags: ['backpack', 'bag', 'college', 'laptop'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 109,
  },
  {
    name: 'Mini Canvas Zip Coin & Card Pouch',
    slug: 'mini-canvas-zip-coin-pouch',
    sku: 'CF-BAG-005',
    categorySlug: 'bags-wallets',
    brand: 'Urban Sack',
    price: 149,
    salePrice: 129,
    stock: 80,
    shortDescription: 'Handy pocket pouch for loose coins, metro cards, keys, and wired earphones.',
    description: 'Durable cotton canvas outer with smooth metal zip and keyring loop so tiny essentials never get lost inside large bags.',
    materials: 'Cotton Canvas',
    careInstructions: 'Spot clean gently.',
    images: [
      { url: '/images/prod-coin-pouch.jpg', alt: 'Mini Beige Canvas Zip Coin and Card Pouch with Keyring', isPrimary: true },
    ],
    tags: ['pouch', 'under-199', 'everyday-essentials', 'wallet'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 144,
  },

  // ================= WATCHES & ACCESSORIES (5) =================
  {
    name: 'Minimalist Analog Leather-Strap Watch',
    slug: 'minimalist-analog-leather-strap-watch',
    sku: 'CF-ACC-001',
    categorySlug: 'accessories',
    brand: 'Tempo Basics',
    price: 699,
    salePrice: 599,
    stock: 30,
    shortDescription: 'Clean 38mm everyday quartz wristwatch with tan faux-leather strap and crisp dial.',
    description: 'Lightweight daily timepiece designed to pair easily with both formal shirts and casual kurtas. Battery installed and ready to wear.',
    materials: 'Alloy Case · Mineral Glass · Faux Leather Strap',
    careInstructions: 'Splash resistant; avoid submerging.',
    images: [
      { url: '/images/cat-accessories.jpg', alt: 'Minimalist Analog Watch & Sunglasses', isPrimary: true },
      { url: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80', alt: 'Watch dial detail' },
    ],
    tags: ['watch', 'analog', 'accessories', 'gift'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 151,
  },
  {
    name: 'Round Gold-Frame UV400 Sunglasses',
    slug: 'retro-tortoise-uv400-sunglasses',
    sku: 'CF-ACC-002',
    categorySlug: 'accessories',
    brand: 'Tempo Basics',
    price: 299,
    salePrice: 249,
    stock: 48,
    shortDescription: 'Lightweight slim gold-tone round metal-frame sunglasses with dark tinted UV400 lenses.',
    description: 'Comfortable nose pads and durable thin temples built for sunny commutes, bike rides, and weekend travel.',
    materials: 'Metal Alloy Frame · UV400 Tinted Lenses',
    careInstructions: 'Store in cloth sleeve; wipe with microfiber cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80', alt: 'Round Gold-Frame UV400 Sunglasses', isPrimary: true },
    ],
    tags: ['sunglasses', 'accessories', 'unisex', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 92,
  },
  {
    name: 'Matte Hair Claw Clip Set (Pack of 4)',
    slug: 'matte-hair-claw-clip-set',
    sku: 'CF-ACC-003',
    categorySlug: 'accessories',
    brand: 'Aarohi Daily',
    price: 99,
    salePrice: 79,
    stock: 110,
    shortDescription: 'Non-slip neutral matte claw clips in ivory, beige, espresso brown, and black.',
    description: 'Strong spring grip holds thick or fine hair comfortably through classes, workouts, or humid commutes without pulling.',
    materials: 'Matte ABS Plastic · Metal Spring',
    careInstructions: 'Wipe dry after moisture.',
    images: [
      { url: '/images/prod-hair-claw-clips.jpg', alt: 'Set of 4 Matte Hair Claw Clips in ivory, beige, brown, and black', isPrimary: true },
    ],
    tags: ['hair-clips', 'under-199', 'accessories', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 280,
  },
  {
    name: 'Royal Blue Crystal Drop Earrings',
    slug: 'gold-tone-pearl-stud-earrings',
    sku: 'CF-ACC-004',
    categorySlug: 'accessories',
    brand: 'Sora Fashion',
    price: 199,
    salePrice: 159,
    stock: 68,
    shortDescription: 'Silver-tone statement drop earrings with faceted royal blue centre stones.',
    description: 'Festive yet lightweight fashion earrings framed with clear baguette crystals that pair effortlessly with sarees, kurtis, and evening wear.',
    materials: 'Silver-Tone Alloy · Acrylic & Glass Crystals',
    careInstructions: 'Keep away from perfume and store in zip pouch.',
    images: [
      { url: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80', alt: 'Royal Blue Crystal Drop Earrings', isPrimary: true },
    ],
    tags: ['earrings', 'jewelry', 'under-199', 'women'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 127,
  },
  {
    name: 'Classic Casual Reversible Belt',
    slug: 'classic-casual-reversible-belt',
    sku: 'CF-ACC-005',
    categorySlug: 'accessories',
    brand: 'Craft Carry',
    price: 299,
    salePrice: 249,
    stock: 46,
    shortDescription: 'Rotating buckle faux-leather belt in black on one side and brown on the other.',
    description: 'Two versatile looks in one slim everyday belt—twist the brushed metal buckle to match jeans, chinos, or formal trousers.',
    materials: 'Synthetic PU · Zinc Alloy Buckle',
    careInstructions: 'Wipe clean with dry cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80', alt: 'Classic Reversible Belt', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-ACC-005-32', label: 'Size 32', size: '32', stock: 16 },
      { sku: 'CF-ACC-005-34', label: 'Size 34', size: '34', stock: 18 },
      { sku: 'CF-ACC-005-36', label: 'Size 36', size: '36', stock: 12 },
    ],
    tags: ['belt', 'men', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 98,
  },

  // ================= HOME & KITCHEN (4) =================
  {
    name: 'Matte Ceramic Coffee & Chai Mug (320ml)',
    slug: 'matte-ceramic-coffee-chai-mug',
    sku: 'CF-HOM-001',
    categorySlug: 'home-kitchen',
    brand: 'Ghar Craft',
    price: 199,
    salePrice: 179,
    stock: 54,
    shortDescription: 'Microwave-safe speckled stoneware mug with comfortable wide handle.',
    description: 'Sturdy everyday desk and breakfast mug glazed in warm cream with matte finish that keeps chai or coffee cozy.',
    materials: 'Glazed Ceramic Stoneware (320 ml)',
    careInstructions: 'Microwave and dishwasher safe.',
    images: [
      { url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=80', alt: 'Matte Ceramic Coffee Mug', isPrimary: true },
    ],
    tags: ['mug', 'kitchen', 'under-199', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 162,
  },
  {
    name: 'Insulated Stainless Steel Water Bottle (750ml)',
    slug: 'insulated-stainless-steel-water-bottle',
    sku: 'CF-HOM-002',
    categorySlug: 'home-kitchen',
    brand: 'Ghar Craft',
    price: 449,
    salePrice: 399,
    stock: 40,
    shortDescription: 'Leak-proof double-wall steel flask for office, gym, and college backpacks.',
    description: 'BPA-free food-grade stainless steel interior keeps drinks cool for hours with a wide mouth that fits ice cubes and cleans easily.',
    materials: '304 Stainless Steel · Silicone Seal',
    careInstructions: 'Hand wash with mild soap and bottle brush.',
    images: [
      { url: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80', alt: 'Insulated Stainless Steel Water Bottle', isPrimary: true },
    ],
    tags: ['bottle', 'kitchen', 'everyday-essentials'],
    isFeatured: true,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 175,
  },
  {
    name: 'Vanilla & Sandalwood Glass Jar Candle',
    slug: 'vanilla-sandalwood-glass-jar-candle',
    sku: 'CF-HOM-003',
    categorySlug: 'home-kitchen',
    brand: 'Ghar Craft',
    price: 279,
    salePrice: 249,
    stock: 46,
    shortDescription: 'Hand-poured scented soy-blend jar candle offering ~28 hours of warm glow.',
    description: 'Mild comforting aroma of vanilla bean and soft sandalwood housed in a reusable amber-tinted glass jar with cotton wick.',
    materials: 'Soy Wax Blend · Cotton Wick · Glass Jar',
    careInstructions: 'Trim wick to 5mm before lighting.',
    images: [
      { url: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80', alt: 'Vanilla Sandalwood Jar Candle', isPrimary: true },
    ],
    tags: ['candle', 'decor', 'home', 'gift'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 95,
  },
  {
    name: 'Minimalist Wooden Desk Organizer Tray',
    slug: 'minimalist-wooden-desk-organizer-tray',
    sku: 'CF-HOM-004',
    categorySlug: 'home-kitchen',
    brand: 'Ghar Craft',
    price: 349,
    salePrice: 299,
    stock: 31,
    shortDescription: 'Compact entryway & study tray for keys, glasses, watches, and pens.',
    description: 'Keep bedside tables and study desks neat with this smooth sanded catchall tray finished in natural light wood tone.',
    materials: 'Engineered Natural Wood · Matte Coat',
    careInstructions: 'Wipe with dry soft cloth.',
    images: [
      { url: 'https://images.unsplash.com/photo-1544890023-22d480ec4862?auto=format&fit=crop&w=900&q=80', alt: 'Minimalist Wooden Desk Organizer Tray holding keys, watch, wallet, and pens', isPrimary: true },
    ],
    tags: ['decor', 'organizer', 'home', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 54,
  },

  // ================= MOBILE ACCESSORIES (4) =================
  {
    name: 'Matte Black Slim Smartphone Cover',
    slug: 'matte-liquid-silicone-phone-case',
    sku: 'CF-MOB-001',
    categorySlug: 'mobile-accessories',
    brand: 'ByteCase',
    price: 199,
    salePrice: 149,
    stock: 90,
    shortDescription: 'Slim matte black raised-edge bumper case protecting screen and body.',
    description: 'Grippy minimalist protective cover designed to resist everyday scratches and desk bumps without adding bulk.',
    materials: 'Soft Matte Silicone / TPU',
    careInstructions: 'Wipe clean with damp tissue.',
    images: [
      { url: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?auto=format&fit=crop&w=900&q=80', alt: 'Matte Black Slim Smartphone Cover', isPrimary: true },
    ],
    variants: [
      { sku: 'CF-MOB-001-BLK', label: 'Matte Black', color: 'Black', stock: 90 },
    ],
    tags: ['phone-case', 'mobile', 'under-199', 'everyday-essentials'],
    isFeatured: true,
    isNewArrival: true,
    isBestSeller: true,
    salesCount: 245,
  },
  {
    name: 'White Fast-Charging Adapter & USB-C Cable',
    slug: 'braided-fast-charging-usb-c-cable',
    sku: 'CF-MOB-002',
    categorySlug: 'mobile-accessories',
    brand: 'ByteCase',
    price: 499,
    salePrice: 449,
    stock: 85,
    shortDescription: 'Compact white wall power adapter paired with a fast-charging USB-C cable.',
    description: 'Reliable daily charging combo suitable for USB-C smartphones, tablets, and wireless audio cases at home or while travelling.',
    materials: 'ABS Adapter Shell · PVC USB-C Cable',
    careInstructions: 'Coil loosely after use.',
    images: [
      { url: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80', alt: 'White Fast-Charging Adapter and USB-C Cable', isPrimary: true },
    ],
    tags: ['cable', 'charger', 'usb-c', 'mobile', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: true,
    salesCount: 214,
  },
  {
    name: 'Foldable Metal Tabletop Phone Stand',
    slug: 'foldable-metal-tabletop-phone-stand',
    sku: 'CF-MOB-003',
    categorySlug: 'mobile-accessories',
    brand: 'ByteCase',
    price: 149,
    salePrice: 119,
    stock: 65,
    shortDescription: 'Brushed silver adjustable-angle aluminium desk stand for video calls and lectures.',
    description: 'Anti-slip silicone pads keep smartphones steady in portrait or landscape mode while leaving the charging port open below.',
    materials: 'Brushed Aluminium Alloy · Silicone Grip Pads',
    careInstructions: 'Wipe clean with dry cloth.',
    images: [
      { url: '/images/prod-phone-stand.jpg', alt: 'Foldable Brushed Silver Aluminium Tabletop Phone Stand', isPrimary: true },
    ],
    tags: ['stand', 'mobile', 'under-199', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: true,
    isBestSeller: false,
    salesCount: 108,
  },
  {
    name: 'Everyday Hard-Shell Earphone & Cable Case',
    slug: 'hard-shell-earphone-cable-case',
    sku: 'CF-MOB-004',
    categorySlug: 'mobile-accessories',
    brand: 'ByteCase',
    price: 129,
    salePrice: 99,
    stock: 70,
    shortDescription: 'Compact matte charcoal zip organizer protecting earbuds, chargers, and adapters.',
    description: 'Splash-resistant textured EVA shell with smooth zip closure prevents tangled wires in college and travel bags.',
    materials: 'EVA Hard Shell · Mesh Interior',
    careInstructions: 'Wipe exterior with damp cloth.',
    images: [
      { url: '/images/prod-earphone-case.jpg', alt: 'Compact Matte Charcoal Hard-Shell Zip Earphone and Cable Case', isPrimary: true },
    ],
    tags: ['earphone-case', 'mobile', 'under-199', 'everyday-essentials'],
    isFeatured: false,
    isNewArrival: false,
    isBestSeller: false,
    salesCount: 132,
  },
];

const COUPONS = [
  {
    code: 'WELCOME10',
    description: '10% off orders above ₹299 (up to ₹200)',
    discountType: 'percentage',
    discountValue: 10,
    minOrderValue: 299,
    maxDiscountAmount: 200,
    isActive: true,
  },
  {
    code: 'SAVE100',
    description: 'Flat ₹100 off orders above ₹699',
    discountType: 'fixed',
    discountValue: 100,
    minOrderValue: 699,
    maxDiscountAmount: null,
    isActive: true,
  },
  {
    code: 'EVERYDAY15',
    description: '15% off everyday bundles above ₹999 (up to ₹300)',
    discountType: 'percentage',
    discountValue: 15,
    minOrderValue: 999,
    maxDiscountAmount: 300,
    isActive: true,
  },
];

const DEMO_REVIEWS = [
  {
    productSlug: 'printed-straight-cotton-kurti',
    authorName: 'Sneha Nair (Demo Review)',
    rating: 5,
    title: 'Light and comfortable for college',
    comment: 'Really soft cotton for the price and the ivory print looks neat even after two gentle washes. True to size M.',
  },
  {
    productSlug: 'classic-solid-cotton-t-shirt',
    authorName: 'Rahul Verma (Demo Review)',
    rating: 5,
    title: 'Solid daily-wear cotton tee',
    comment: 'Good fabric thickness for ₹249—doesn’t feel flimsy or see-through. Ordered a second charcoal one.',
  },
  {
    productSlug: 'structured-everyday-tote-bag',
    authorName: 'Pooja Desai (Demo Review)',
    rating: 4,
    title: 'Fits my laptop and tiffin easily',
    comment: 'Practical zipper top and clean cognac finish. Great value for everyday office commutes.',
  },
  {
    productSlug: 'matte-liquid-silicone-phone-case',
    authorName: 'Aditya Kulkarni (Demo Review)',
    rating: 5,
    title: 'Nice matte grip for ₹149',
    comment: 'Soft lining inside and good raised lip around the camera bump. No smudges after a week.',
  },
  {
    productSlug: 'insulated-stainless-steel-water-bottle',
    authorName: 'Meera Joshi (Demo Review)',
    rating: 5,
    title: 'Zero leaks in my backpack',
    comment: 'Carries nicely to class and stays cool through afternoon lectures. Easy wide-mouth cleaning.',
  },
];

export async function runSeed({ silent = false } = {}) {
  const checkedAt = new Date();
  const categoryMap = new Map();

  for (const catData of CATEGORIES) {
    const category = await Category.findOneAndUpdate(
      { slug: catData.slug },
      { $set: catData },
      { new: true, upsert: true, runValidators: true }
    );
    categoryMap.set(catData.slug, category._id);
  }

  const productMap = new Map();
  for (const prod of PRODUCTS) {
    const { categorySlug, ...fields } = prod;
    const categoryId = categoryMap.get(categorySlug);
    const totalStock =
      fields.variants && fields.variants.length > 0
        ? fields.variants.reduce((sum, v) => sum + v.stock, 0)
        : fields.stock;

    const existing = await Product.findOne({ slug: fields.slug });
    if (existing) {
      // Refresh demo catalog image/metadata in place without touching real orders or users
      if (existing.isDemoData) {
        existing.name = fields.name;
        existing.shortDescription = fields.shortDescription;
        existing.description = fields.description;
        existing.materials = fields.materials;
        existing.images = fields.images;
        existing.priceReferenceNote = DEMO_PRICE_NOTE;
        existing.priceCheckedAt = checkedAt;
        await existing.save();
      }
      productMap.set(fields.slug, existing);
      continue;
    }

    const created = await Product.create({
      ...fields,
      category: categoryId,
      stock: totalStock,
      isDemoData: true,
      priceReferenceNote: DEMO_PRICE_NOTE,
      priceCheckedAt: checkedAt,
    });
    productMap.set(fields.slug, created);
  }

  for (const couponData of COUPONS) {
    await Coupon.findOneAndUpdate(
      { code: couponData.code },
      { $setOnInsert: couponData },
      { upsert: true, new: true }
    );
  }

  await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    {
      $setOnInsert: {
        key: 'default',
        tagline: 'Everyday Style, Thoughtfully Priced',
        freeShippingThreshold: 499,
        standardShippingFee: 49,
        expressShippingFee: 99,
        announcementText:
          'Free standard delivery across India on orders over ₹499 · Code WELCOME10 for 10% off',
      },
    },
    { upsert: true, new: true }
  );

  for (const rev of DEMO_REVIEWS) {
    const product = productMap.get(rev.productSlug);
    if (!product) continue;

    const exists = await Review.findOne({
      product: product._id,
      authorName: rev.authorName,
      isDemo: true,
    });
    if (!exists) {
      await Review.create({
        product: product._id,
        user: null,
        authorName: rev.authorName,
        rating: rev.rating,
        title: rev.title,
        comment: rev.comment,
        status: 'approved',
        isVerifiedPurchase: false,
        isDemo: true,
      });

      const [stats] = await Review.aggregate([
        { $match: { product: product._id, status: 'approved' } },
        { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]);
      if (stats) {
        await Product.updateOne(
          { _id: product._id },
          { $set: { ratingAverage: Math.round(stats.avg * 10) / 10, ratingCount: stats.count } }
        );
      }
    }
  }

  if (!silent) {
    logger.info(
      `Seed complete: ${CATEGORIES.length} categories, ${PRODUCTS.length} demo products (affordable INR pricing), ${COUPONS.length} coupons, ${DEMO_REVIEWS.length} demo reviews.`
    );
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  connectDB()
    .then(() => runSeed())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error(`Seed failed: ${err.message}`);
      process.exit(1);
    });
}
