import mongoose from 'mongoose';
import { env } from './env';
import { logger } from './logger';

let replSetInstance: { getUri: () => string; stop: () => Promise<boolean> } | null = null;

export async function connectDB(overrideUri?: string): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.host;
  }

  let uri = overrideUri || env.MONGODB_URI;

  if (!overrideUri && env.USE_IN_MEMORY_DB && env.NODE_ENV !== 'production') {
    // Dynamic import so mongodb-memory-server is never required in production builds
    const { MongoMemoryReplSet } = await import('mongodb-memory-server');
    const replSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    replSetInstance = replSet;
    uri = replSet.getUri('eventpilot');
    logger.warn('Running with in-memory MongoDB replica set (development/demo mode only).');
  }

  await mongoose.connect(uri, {
    autoIndex: env.NODE_ENV !== 'production',
  });

  logger.info({ db: mongoose.connection.name }, 'Connected to MongoDB');
  return uri;
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (replSetInstance) {
    await replSetInstance.stop();
    replSetInstance = null;
  }
}

export function isUsingInMemoryDB(): boolean {
  return replSetInstance !== null;
}
