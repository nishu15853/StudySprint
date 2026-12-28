import type { NextFunction, Request, Response } from 'express';
import { getUserById } from '../services/authService.js';
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  timingSafeTokenEqual,
} from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const userId = req.session?.userId;
  if (!userId) {
    next(new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED'));
    return;
  }

  getUserById(userId)
    .then((user) => {
      if (!user) {
        req.session.destroy(() => {
          next(new AppError(401, 'Your session is no longer valid. Please sign in again.', 'UNAUTHORIZED'));
        });
        return;
      }
      next();
    })
    .catch(next);
}

export function createCsrfProtection(allowedOrigin: string) {
  const normalizedAllowedOrigin = new URL(allowedOrigin).origin;

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    // 1. Validate Origin/Referer when supplied by browsers
    const originHeader = req.get('origin');
    if (originHeader) {
      try {
        if (new URL(originHeader).origin !== normalizedAllowedOrigin) {
          next(new AppError(403, 'Request origin is not allowed.', 'CSRF_ORIGIN_MISMATCH'));
          return;
        }
      } catch {
        next(new AppError(403, 'Invalid request origin.', 'CSRF_ORIGIN_INVALID'));
        return;
      }
    } else {
      const refererHeader = req.get('referer');
      if (refererHeader) {
        try {
          if (new URL(refererHeader).origin !== normalizedAllowedOrigin) {
            next(new AppError(403, 'Request referrer is not allowed.', 'CSRF_REFERER_MISMATCH'));
            return;
          }
        } catch {
          next(new AppError(403, 'Invalid request referrer.', 'CSRF_REFERER_INVALID'));
          return;
        }
      }
    }

    // 2. Validate double-submit cookie token + session-bound CSRF token (when present)
    const headerToken = req.get(CSRF_HEADER_NAME);
    const cookieToken =
      typeof req.cookies?.[CSRF_COOKIE_NAME] === 'string'
        ? req.cookies[CSRF_COOKIE_NAME]
        : '';

    if (!headerToken || !cookieToken || !timingSafeTokenEqual(headerToken, cookieToken)) {
      next(new AppError(403, 'Invalid or missing CSRF token.', 'CSRF_TOKEN_INVALID'));
      return;
    }

    const sessionToken = req.session?.csrfToken;
    if (sessionToken && !timingSafeTokenEqual(headerToken, sessionToken)) {
      next(new AppError(403, 'Session CSRF token mismatch.', 'CSRF_TOKEN_MISMATCH'));
      return;
    }

    next();
  };
}
