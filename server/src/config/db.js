import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let memoryServerInstance = null;

mongoose.set('strictQuery', true);

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = env.mongodbUri;

  if (env.useMemoryDb && !uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    uri = memoryServerInstance.getUri('cartflow');
    logger.warn(
      'Running with ephemeral in-memory MongoDB (USE_MEMORY_DB=true). Data resets on restart.'
    );
  } else if (env.useMemoryDb && uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    uri = memoryServerInstance.getUri('cartflow');
    logger.warn('USE_MEMORY_DB=true overrides MONGODB_URI with ephemeral in-memory MongoDB.');
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Start MongoDB locally, set a MongoDB Atlas URI in server/.env, or set USE_MEMORY_DB=true for ephemeral local demos.'
    );
  }

  const conn = await mongoose.connect(uri, {
    autoIndex: !env.isProd,
    serverSelectionTimeoutMS: 10000,
  });

  logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}

export function isTransactionSupported() {
  const topology = mongoose.connection.client?.topology;
  const description = topology?.s?.description || topology?.description;
  if (!description) return false;
  return description.type === 'ReplicaSetWithPrimary' || description.type === 'Sharded';
}
