import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'API endpoint not found.', 'NOT_FOUND'));
}

export function createErrorHandler(isProduction: boolean) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: {
          code: err.code,
          message: err.message,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        },
      });
      return;
    }

    // Handle malformed JSON request bodies
    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Request body contains invalid JSON.',
        },
      });
      return;
    }

    // Handle oversized request bodies
    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request body exceeds the allowed size limit.',
        },
      });
      return;
    }

    // Handle Mongoose validation errors
    if (err instanceof mongoose.Error.ValidationError) {
      const fieldErrors: Record<string, string[]> = {};
      for (const [key, value] of Object.entries(err.errors)) {
        fieldErrors[key] = [value.message];
      }
      res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid data provided.',
          fieldErrors,
        },
      });
      return;
    }

    // Handle Mongoose cast errors
    if (err instanceof mongoose.Error.CastError) {
      res.status(400).json({
        error: {
          code: 'INVALID_IDENTIFIER',
          message: 'Invalid resource identifier.',
        },
      });
      return;
    }

    // Log internal errors without exposing sensitive payloads or tokens
    if (!isProduction) {
      console.error('[StudySprint Error]', err instanceof Error ? err.message : 'Unknown error');
    } else {
      console.error('[StudySprint Error] Unhandled internal server error.');
    }

    res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong on the server. Please try again later.',
      },
    });
  };
}
