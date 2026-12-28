import { env, validateEnv } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

async function startServer() {
  validateEnv();
  await connectDB();

  // When running with ephemeral in-memory MongoDB for local demo preview, auto-seed catalog & sample admin
  if (env.useMemoryDb) {
    const { runSeed } = await import('./scripts/seed.js');
    await runSeed({ silent: true });
    logger.info('Seeded demo catalog into ephemeral in-memory MongoDB.');
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    logger.info(`Cart Flow API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  const shutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled Promise Rejection:', { reason: String(reason) });
  });
}

startServer().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});
