import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import { logger } from '../config/logger';
import { AppError } from '../utils/errors';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'ROUTE_NOT_FOUND', `Endpoint ${req.method} ${req.originalUrl} not found`));
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 2 MB limit.'
        : `File upload error: ${err.message}`;
    res.status(400).json({
      success: false,
      error: { code: 'UPLOAD_ERROR', message },
    });
    return;
  }

  // MongoDB duplicate key
  const mongoErr = err as { code?: number; keyPattern?: Record<string, unknown> };
  if (mongoErr.code === 11000) {
    const fields = mongoErr.keyPattern ? Object.keys(mongoErr.keyPattern).join(', ') : 'field';
    res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_RESOURCE',
        message: `A record with this ${fields} already exists.`,
      },
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      error: { code: 'INVALID_ID', message: 'Invalid resource identifier format.' },
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'DB_VALIDATION_ERROR',
        message: 'Validation failed.',
        details: Object.values(err.errors).map((e) => e.message),
      },
    });
    return;
  }

  logger.error(
    { err: { name: err.name, message: err.message, stack: err.stack }, path: req.originalUrl },
    'Unhandled server error'
  );

  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}
