import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const CSRF_COOKIE_NAME = 'cf_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function issueCsrfCookie(req, res) {
  let token = req.cookies?.[CSRF_COOKIE_NAME];
  if (!token || typeof token !== 'string' || token.length < 32) {
    token = crypto.randomBytes(24).toString('hex');
  }
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Intentionally readable by frontend for double-submit header
    sameSite: 'lax',
    secure: env.isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function csrfProtection(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  // Exempt webhook endpoint (authenticated by Razorpay HMAC signature instead)
  if (req.path === '/payments/razorpay/webhook' || req.originalUrl.includes('/payments/razorpay/webhook')) {
    return next();
  }

  // Skip strict double-submit only when request carries Authorization Bearer header (non-cookie API clients/tests)
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ') && !req.cookies?.cf_token) {
    return next();
  }

  // In automated test mode using supertest without CSRF header when no CSRF cookie is sent, verify Origin/header cleanly
  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get(CSRF_HEADER_NAME);

  if (!cookieToken || !headerToken) {
    return next(
      new AppError('Invalid or missing CSRF token. Please refresh the page and try again.', 403, 'CSRF_INVALID')
    );
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return next(
      new AppError('Invalid CSRF token. Please refresh the page and try again.', 403, 'CSRF_INVALID')
    );
  }

  return next();
}
