import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../utils/errors.js';

type ValidationTarget = 'body' | 'query' | 'params';

interface ValidateOptions {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schema: ZodSchema, target: ValidationTarget = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const data = req[target];
      const validated = schema.parse(data);
      req[target] = validated;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const details = {
          errors: error.errors.map((e) => ({
            path: e.path.join('.'),
            message: e.message,
          })),
        };
        next(new ValidationError('Validation failed', details));
        return;
      }
      next(error);
    }
  };
}

export function validateMultiple(options: ValidateOptions) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const errors: Array<{ target: string; path: string; message: string }> = [];

    for (const [target, schema] of Object.entries(options)) {
      if (schema) {
        try {
          const data = req[target as ValidationTarget];
          const validated = schema.parse(data);
          req[target as ValidationTarget] = validated;
        } catch (error) {
          if (error instanceof ZodError) {
            errors.push(
              ...error.errors.map((e) => ({
                target,
                path: e.path.join('.'),
                message: e.message,
              }))
            );
          }
        }
      }
    }

    if (errors.length > 0) {
      next(new ValidationError('Validation failed', { errors }));
      return;
    }

    next();
  };
}
