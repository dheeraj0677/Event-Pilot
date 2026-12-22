import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/eventpilot?replicaSet=rs0'),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
    .default('dev-only-insecure-access-secret-replace-in-production-0001'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters')
    .default('dev-only-insecure-refresh-secret-replace-in-production-0002'),
  QR_TOKEN_SECRET: z
    .string()
    .min(32, 'QR_TOKEN_SECRET must be at least 32 characters')
    .default('dev-only-insecure-qr-aes-secret-replace-in-production-0003'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  WAITLIST_SWEEP_INTERVAL_MS: z.coerce.number().int().min(5000).default(60000),
  ALLOW_DEMO_SEED: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  ALLOWED_STUDENT_EMAIL_DOMAINS: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  SMTP_FROM: z.string().optional().default('EventPilot <noreply@eventpilot.local>'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

if (env.NODE_ENV === 'production') {
  if (env.USE_IN_MEMORY_DB) {
    throw new Error('USE_IN_MEMORY_DB cannot be enabled in production.');
  }
  if (
    env.JWT_ACCESS_SECRET.startsWith('dev-only-') ||
    env.JWT_REFRESH_SECRET.startsWith('dev-only-') ||
    env.QR_TOKEN_SECRET.startsWith('dev-only-')
  ) {
    throw new Error('Production secrets must be explicitly set via environment variables.');
  }
}

export const allowedOrigins = env.ALLOWED_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
