import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const AUTH_COOKIE_NAME = 'cf_token';

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) {
    return next(new AppError('Authentication required. Please sign in.', 401, 'UNAUTHORIZED'));
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    const code = err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return next(new AppError('Your session has expired. Please sign in again.', 401, code));
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    return next(new AppError('Account no longer exists.', 401, 'UNAUTHORIZED'));
  }
  if (user.status !== 'active') {
    return next(new AppError('Your account has been suspended. Please contact support.', 403, 'ACCOUNT_SUSPENDED'));
  }
  if (typeof decoded.tv === 'number' && decoded.tv !== user.tokenVersion) {
    return next(new AppError('Session invalidated. Please sign in again.', 401, 'SESSION_REVOKED'));
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (user && user.status === 'active' && decoded.tv === user.tokenVersion) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for optional auth routes
  }
  next();
});

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError('You do not have permission to access this resource.', 403, 'FORBIDDEN')
    );
  }
  next();
};
