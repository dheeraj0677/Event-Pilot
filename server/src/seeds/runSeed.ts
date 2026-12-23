import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { seedDemoData } from './seed';
import { seedManualTestFixtures } from './manualTestFixtures';

async function main() {
  if (env.NODE_ENV === 'production' && !env.ALLOW_DEMO_SEED) {
    throw new Error('Refusing to run demo seed in production without ALLOW_DEMO_SEED=true.');
  }
  const reset = process.argv.includes('--reset');
  const manualOnly = process.argv.includes('--manual');
  await connectDB();
  if (!manualOnly) {
    await seedDemoData({ reset });
  }
  await seedManualTestFixtures();
  await disconnectDB();
  logger.info('Seed script complete.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
