import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  createPasswordResetToken,
  hashToken,
} from '../services/tokenService.js';
import { sendPasswordResetEmail } from '../services/emailService.js';
import { issueCsrfCookie } from '../middleware/csrf.js';
import { env } from '../config/env.js';

export const getCsrf = asyncHandler(async (req, res) => {
  const token = issueCsrfCookie(req, res);
  res.json({ success: true, data: { csrfToken: token } });
});

export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS'));
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: 'customer', // Never allow client to register as admin
    lastLoginAt: new Date(),
  });

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  issueCsrfCookie(req, res);

  res.status(201).json({
    success: true,
    message: 'Welcome to Cart Flow! Your account has been created.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'));
  }

  if (user.status !== 'active') {
    return next(
      new AppError('Your account has been suspended. Please contact concierge support.', 403, 'ACCOUNT_SUSPENDED')
    );
  }

  const valid = await user.comparePassword(password);
  if (!valid) {
    return next(new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS'));
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  setAuthCookie(res, token);
  issueCsrfCookie(req, res);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: { user },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'You have been signed out.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  issueCsrfCookie(req, res);
  res.json({
    success: true,
    data: { user: req.user },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  // Always return a neutral success response to prevent account enumeration
  let devResetInfo = null;

  if (user && user.status === 'active') {
    const { rawToken, tokenHash, expiresAt } = createPasswordResetToken();
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = expiresAt;
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${rawToken}`;
    const mailResult = await sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      resetUrl,
    });

    if (!mailResult.delivered && !env.isProd) {
      // Safe local-development fallback clearly marked as dev preview
      devResetInfo = {
        deliveryMode: 'development_preview',
        note: 'Email SMTP is not configured locally. Use this single-use reset link within 30 minutes.',
        resetUrl,
        token: rawToken,
        expiresAt,
      };
    }
  }

  res.json({
    success: true,
    message:
      'If an account exists for that email address, password reset instructions have been prepared.',
    ...(devResetInfo ? { data: { devResetInfo } } : { data: {} }),
  });
});

export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    return next(
      new AppError('This password reset link is invalid or has expired.', 400, 'INVALID_RESET_TOKEN')
    );
  }

  user.passwordHash = await User.hashPassword(password);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  user.tokenVersion += 1; // Invalidate existing sessions
  await user.save();

  const authToken = signAuthToken(user);
  setAuthCookie(res, authToken);
  issueCsrfCookie(req, res);

  res.json({
    success: true,
    message: 'Your password has been updated. You are now signed in.',
    data: { user },
  });
});
