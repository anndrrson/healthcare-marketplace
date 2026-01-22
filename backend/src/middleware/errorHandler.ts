import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError, ValidationError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export const errorHandler: ErrorRequestHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Log the error
  logger.error({
    err,
    message: err.message,
    stack: err.stack,
  });

  // Handle Zod validation errors
  if (err instanceof ZodError) {
    const validationError = new ValidationError('Validation failed', {
      errors: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
    res.status(validationError.statusCode).json({
      error: {
        message: validationError.message,
        code: validationError.code,
        details: validationError.details,
      },
    });
    return;
  }

  // Handle our custom errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        message: err.message,
        code: err.code,
        ...(err.details && { details: err.details }),
      },
    });
    return;
  }

  // Handle PostgreSQL errors
  if ((err as NodeJS.ErrnoException).code) {
    const pgError = err as NodeJS.ErrnoException & { code: string; detail?: string };

    // Unique violation
    if (pgError.code === '23505') {
      res.status(409).json({
        error: {
          message: 'Resource already exists',
          code: 'CONFLICT',
          details: { detail: pgError.detail },
        },
      });
      return;
    }

    // Foreign key violation
    if (pgError.code === '23503') {
      res.status(400).json({
        error: {
          message: 'Referenced resource not found',
          code: 'FOREIGN_KEY_VIOLATION',
          details: { detail: pgError.detail },
        },
      });
      return;
    }
  }

  // Default to internal server error
  res.status(500).json({
    error: {
      message:
        process.env.NODE_ENV === 'production'
          ? 'Internal server error'
          : err.message,
      code: 'INTERNAL_ERROR',
    },
  });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({
    error: {
      message: 'Route not found',
      code: 'NOT_FOUND',
    },
  });
};
