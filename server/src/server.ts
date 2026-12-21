import { createApp } from './app';
import { connectDB, disconnectDB, isUsingInMemoryDB } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { startWaitlistExpiryJob, stopWaitlistExpiryJob } from './jobs/waitlistExpiry.job';
import { User } from './models';
import { seedDemoData } from './seeds/seed';

async function bootstrap() {
  await connectDB();

  // When running local zero-setup in-memory DB, auto-seed rich demo data so app is ready immediately
  if (isUsingInMemoryDB() && env.ALLOW_DEMO_SEED) {
    const count = await User.countDocuments({});
    if (count === 0) {
      logger.info('In-memory database is empty — seeding EventPilot demo dataset...');
      await seedDemoData({ reset: false });
    }
  }

  const app = createApp();
  startWaitlistExpiryJob();

  const server = app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, inMemory: isUsingInMemoryDB() },
      `EventPilot API running on http://localhost:${env.PORT}`
    );
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down EventPilot API gracefully...');
    stopWaitlistExpiryJob();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  logger.error({ err: (err as Error).message }, 'Fatal startup failure');
  process.exit(1);
});
