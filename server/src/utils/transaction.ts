import mongoose, { ClientSession } from 'mongoose';

const MAX_RETRIES = 6;

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { errorLabels?: string[]; code?: number; codeName?: string };
  if (Array.isArray(e.errorLabels) && e.errorLabels.includes('TransientTransactionError')) {
    return true;
  }
  return e.code === 112 || e.codeName === 'WriteConflict';
}

export async function withTransaction<T>(
  fn: (session: ClientSession) => Promise<T>
): Promise<T> {
  let attempt = 0;
  while (true) {
    attempt += 1;
    const session = await mongoose.startSession();
    try {
      let result!: T;
      await session.withTransaction(
        async () => {
          result = await fn(session);
        },
        {
          readConcern: { level: 'snapshot' },
          writeConcern: { w: 'majority' },
        }
      );
      return result;
    } catch (err) {
      if (isTransientError(err) && attempt < MAX_RETRIES) {
        const delayMs = 20 * attempt + Math.floor(Math.random() * 40);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }
}
