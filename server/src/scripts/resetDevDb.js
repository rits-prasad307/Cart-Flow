import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Coupon } from '../models/Coupon.js';
import { Review } from '../models/Review.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { PaymentTransaction } from '../models/PaymentTransaction.js';
import { Newsletter } from '../models/Newsletter.js';
import { ContactMessage } from '../models/ContactMessage.js';
import { runSeed } from './seed.js';
import { logger } from '../utils/logger.js';

async function resetDevDb() {
  if (env.isProd) {
    throw new Error('FATAL: Database reset script is disabled in production.');
  }

  const rl = readline.createInterface({ input, output });
  const answer = await rl.question(
    'This will DELETE all catalog, cart, order, review, and message records (users preserved) and re-seed demo data.\nType RESET to confirm: '
  );
  rl.close();

  if (answer.trim() !== 'RESET') {
    logger.info('Database reset cancelled.');
    return;
  }

  await connectDB();
  await Promise.all([
    Product.deleteMany({}),
    Category.deleteMany({}),
    Coupon.deleteMany({}),
    Review.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
    PaymentTransaction.deleteMany({}),
    Newsletter.deleteMany({}),
    ContactMessage.deleteMany({}),
  ]);

  await runSeed();
  await disconnectDB();
  logger.info('Development database reset and re-seeded successfully.');
}

resetDevDb().catch((err) => {
  logger.error(`Reset failed: ${err.message}`);
  process.exit(1);
});
