import { env } from '../config/env';
import { logger } from '../config/logger';
import { expireStaleOffers } from '../services/waitlist.service';

let timer: NodeJS.Timeout | null = null;
let running = false;

export function startWaitlistExpiryJob(): void {
  if (timer) return;
  timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const count = await expireStaleOffers();
      if (count > 0) {
        logger.info({ expiredCount: count }, 'Waitlist expiry sweep processed stale offers');
      }
    } catch (err) {
      logger.error({ err: (err as Error).message }, 'Waitlist expiry sweep error');
    } finally {
      running = false;
    }
  }, env.WAITLIST_SWEEP_INTERVAL_MS);
  timer.unref();
}

export function stopWaitlistExpiryJob(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
