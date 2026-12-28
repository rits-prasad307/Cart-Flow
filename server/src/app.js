import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { handleRazorpayWebhook } from './controllers/paymentController.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { csrfProtection } from './middleware/csrf.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { stripMongoOperators } from './utils/sanitize.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  // Security headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Narrow CORS configuration
  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || env.isDev) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'Idempotency-Key'],
    })
  );

  // Mount Razorpay webhook BEFORE express.json() so raw body HMAC verification works accurately
  app.post(
    '/api/v1/payments/razorpay/webhook',
    express.raw({ type: 'application/json', limit: '1mb' }),
    handleRazorpayWebhook
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser(env.cookieSecret));

  // Sanitize incoming body & query against MongoDB operator injection
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object') {
      req.body = stripMongoOperators(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      req.query = stripMongoOperators(req.query);
    }
    next();
  });

  // Serve locally uploaded product images safely
  app.use(
    '/uploads',
    express.static(env.uploadDir, {
      index: false,
      dotfiles: 'ignore',
      maxAge: '7d',
    })
  );

  // Rate limit API traffic
  app.use('/api/v1', apiLimiter);

  // CSRF protection on state-changing requests under cookie auth
  app.use('/api/v1', csrfProtection);

  // Mount versioned REST API
  app.use('/api/v1', apiRoutes);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      message: 'Cart Flow API is running. Visit /api/v1/health for service status.',
    });
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
