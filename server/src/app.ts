import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import swaggerUi from 'swagger-ui-express';
import { allowedOrigins, env } from './config/env';
import { logger } from './config/logger';
import { csrfProtection } from './middleware/csrf';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimit';
import apiRouter from './routes';

export function createApp() {
  const app = express();

  // Trust reverse proxy (Render / Vercel) for accurate IP rate limiting & Secure cookies
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true); // curl / Postman / server-to-server
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  if (env.NODE_ENV !== 'test') {
    app.use(
      pinoHttp({
        logger,
        autoLogging: {
          ignore: (req) => req.url === '/api/v1/health',
        },
      })
    );
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(generalLimiter);
  app.use(csrfProtection);

  // Swagger / OpenAPI docs
  const openApiPath = path.resolve(__dirname, '../../docs/openapi.yaml');
  if (fs.existsSync(openApiPath)) {
    try {
      const spec = yaml.load(fs.readFileSync(openApiPath, 'utf8')) as Record<string, unknown>;
      app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: 'EventPilot API Docs' }));
    } catch (err) {
      logger.warn({ err: (err as Error).message }, 'Failed to mount OpenAPI docs');
    }
  }

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
