import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { generateRandomHex, safeEqual } from '../utils/crypto';
import { ForbiddenError } from '../utils/errors';
import { CSRF_COOKIE_NAME } from './auth';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PATHS = new Set([
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/google',
  '/api/v1/auth/csrf',
]);

export function issueCsrfCookie(res: Response): string {
  const token = generateRandomHex(24);
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by frontend JS to echo in X-CSRF-Token header
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next();

  const fullPath = `${req.baseUrl || ''}${req.path || ''}`.replace(/\/+$/, '');
  if (EXEMPT_PATHS.has(fullPath) || EXEMPT_PATHS.has(req.originalUrl.split('?')[0])) {
    return next();
  }

  // Non-cookie Bearer clients aren't vulnerable to browser CSRF
  if (!req.cookies?.ep_access && !req.cookies?.ep_refresh && req.headers.authorization?.startsWith('Bearer ')) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    cookieToken.length < 16 ||
    !safeEqual(cookieToken, headerToken)
  ) {
    return next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_INVALID'));
  }

  next();
}
