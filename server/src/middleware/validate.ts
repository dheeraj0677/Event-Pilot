import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { BadRequestError } from '../utils/errors';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          throw new BadRequestError('Invalid URL parameters', 'VALIDATION_ERROR', result.error.flatten());
        }
        req.params = result.data;
      }
      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          throw new BadRequestError('Invalid query parameters', 'VALIDATION_ERROR', result.error.flatten());
        }
        req.query = result.data;
      }
      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          throw new BadRequestError('Invalid request payload', 'VALIDATION_ERROR', result.error.flatten());
        }
        req.body = result.data;
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}
