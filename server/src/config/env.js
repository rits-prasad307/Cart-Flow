import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env if present, then fallback to root .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

const isPlaceholder = (value) => {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized === '' ||
    normalized.startsWith('replace_with_') ||
    normalized.includes('your_') ||
    normalized === 'changeme'
  );
};

export function validateEnv({ requireDb = true, requireSecrets = true } = {}) {
  const missing = [];

  if (requireDb && !process.env.MONGODB_URI && process.env.USE_MEMORY_DB !== 'true' && !isTest) {
    missing.push(
      'MONGODB_URI (set a MongoDB connection string in server/.env, or USE_MEMORY_DB=true for ephemeral local demo)'
    );
  }

  if (requireSecrets && !isTest) {
    if (isPlaceholder(process.env.JWT_SECRET)) {
      missing.push('JWT_SECRET (provide a strong random secret in server/.env)');
    }
    if (isPlaceholder(process.env.COOKIE_SECRET)) {
      missing.push('COOKIE_SECRET (provide a strong random secret in server/.env)');
    }
  }

  if (isProd && process.env.USE_MEMORY_DB === 'true') {
    throw new Error('FATAL: USE_MEMORY_DB=true is strictly forbidden in production.');
  }

  if (isProd && process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    throw new Error('FATAL: JWT_SECRET must be at least 32 characters long in production.');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s):\n  - ${missing.join('\n  - ')}\nCopy .env.example to server/.env and configure these values.`
    );
  }
}

export const env = {
  nodeEnv,
  isProd,
  isTest,
  isDev: !isProd && !isTest,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: process.env.MONGODB_URI || '',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true' && !isProd,
  jwtSecret: process.env.JWT_SECRET || (isTest ? 'test-jwt-secret-key-cart-flow-2026-secure' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecret: process.env.COOKIE_SECRET || (isTest ? 'test-cookie-secret-key-cart-flow-2026' : ''),
  razorpayKeyId: isPlaceholder(process.env.RAZORPAY_KEY_ID) ? '' : process.env.RAZORPAY_KEY_ID.trim(),
  razorpayKeySecret: isPlaceholder(process.env.RAZORPAY_KEY_SECRET)
    ? ''
    : process.env.RAZORPAY_KEY_SECRET.trim(),
  razorpayWebhookSecret: isPlaceholder(process.env.RAZORPAY_WEBHOOK_SECRET)
    ? ''
    : process.env.RAZORPAY_WEBHOOK_SECRET.trim(),
  emailHost: isPlaceholder(process.env.EMAIL_HOST) ? '' : process.env.EMAIL_HOST.trim(),
  emailPort: Number(process.env.EMAIL_PORT) || 587,
  emailSecure: process.env.EMAIL_SECURE === 'true',
  emailUser: isPlaceholder(process.env.EMAIL_USER) ? '' : process.env.EMAIL_USER.trim(),
  emailPassword: isPlaceholder(process.env.EMAIL_PASSWORD) ? '' : process.env.EMAIL_PASSWORD.trim(),
  emailFrom: process.env.EMAIL_FROM || 'Cart Flow <no-reply@cartflow.example>',
  maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB) || 5,
  uploadDir: path.resolve(__dirname, '../../uploads'),
};

export const isRazorpayConfigured = () => Boolean(env.razorpayKeyId && env.razorpayKeySecret);
export const isEmailConfigured = () => Boolean(env.emailHost && env.emailUser && env.emailPassword);
