import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { logger } from '../utils/logger.js';

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Cart Flow Admin').trim();

  if (!email || !password || password.startsWith('replace_with_')) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be configured in server/.env (no hardcoded passwords allowed). Run again after setting them.'
    );
  }

  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  await connectDB();

  const existing = await User.findOne({ email });
  const passwordHash = await User.hashPassword(password);

  if (existing) {
    existing.role = 'admin';
    existing.status = 'active';
    existing.passwordHash = passwordHash;
    existing.name = name;
    await existing.save();
    logger.info(`Updated existing admin account: ${email}`);
  } else {
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      status: 'active',
    });
    logger.info(`Created admin account: ${email}`);
  }

  await disconnectDB();
}

seedAdmin().catch((err) => {
  logger.error(`Admin seed failed: ${err.message}`);
  process.exit(1);
});
