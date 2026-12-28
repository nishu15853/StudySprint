import type { NextFunction, Request, Response } from 'express';
import { type ZodTypeAny } from 'zod';
import { AppError } from '../utils/errors.js';

export function validateBody<T extends ZodTypeAny>(schema: T) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.length > 0 ? issue.path.join('.') : 'body';
        if (!fieldErrors[key]) fieldErrors[key] = [];
        fieldErrors[key].push(issue.message);
      }
      const firstMessage = result.error.issues[0]?.message ?? 'Invalid request payload.';
      next(new AppError(400, firstMessage, 'VALIDATION_ERROR', fieldErrors));
      return;
    }

    req.body = result.data;
    next();
  };
}
