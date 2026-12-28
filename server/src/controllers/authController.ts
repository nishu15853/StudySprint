import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import {
  authenticateUser,
  getUserById,
  registerUser,
} from '../services/authService.js';
import {
  createCsrfToken,
  CSRF_COOKIE_NAME,
  getCsrfCookieOptions,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME,
} from '../utils/cookies.js';
import { AppError } from '../utils/errors.js';
import type { LoginInput, RegisterInput } from '../validators/authValidator.js';

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export async function issueCsrfToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const isProduction = getEnv().NODE_ENV === 'production';
    const existingCookie =
      typeof req.cookies?.[CSRF_COOKIE_NAME] === 'string' &&
      req.cookies[CSRF_COOKIE_NAME].length >= 32
        ? req.cookies[CSRF_COOKIE_NAME]
        : null;

    const token = req.session?.csrfToken ?? existingCookie ?? createCsrfToken();

    if (req.session?.userId) {
      req.session.csrfToken = token;
      await saveSession(req);
    }

    res.cookie(CSRF_COOKIE_NAME, token, getCsrfCookieOptions(isProduction));
    res.status(200).json({ csrfToken: token });
  } catch (err) {
    next(err);
  }
}

export async function handleRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const isProduction = getEnv().NODE_ENV === 'production';
    const user = await registerUser(req.body as RegisterInput);

    // Prevent session fixation by regenerating session ID on authentication
    await regenerateSession(req);
    const csrfToken = createCsrfToken();
    req.session.userId = user.id;
    req.session.csrfToken = csrfToken;
    await saveSession(req);

    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions(isProduction));
    res.status(201).json({ user, csrfToken });
  } catch (err) {
    next(err);
  }
}

export async function handleLogin(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const isProduction = getEnv().NODE_ENV === 'production';
    const user = await authenticateUser(req.body as LoginInput);

    // Prevent session fixation by regenerating session ID on login
    await regenerateSession(req);
    const csrfToken = createCsrfToken();
    req.session.userId = user.id;
    req.session.csrfToken = csrfToken;
    await saveSession(req);

    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions(isProduction));
    res.status(200).json({ user, csrfToken });
  } catch (err) {
    next(err);
  }
}

export async function handleLogout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const isProduction = getEnv().NODE_ENV === 'production';
    await destroySession(req);

    const sessionOpts = getSessionCookieOptions(isProduction);
    const csrfOpts = getCsrfCookieOptions(isProduction);
    res.clearCookie(SESSION_COOKIE_NAME, { ...sessionOpts, maxAge: undefined });
    res.clearCookie(CSRF_COOKIE_NAME, { ...csrfOpts, maxAge: undefined });

    res.status(200).json({ message: 'Signed out successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function handleGetMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const isProduction = getEnv().NODE_ENV === 'production';
    const userId = req.session?.userId;
    if (!userId) {
      throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
    }

    const user = await getUserById(userId);
    if (!user) {
      await destroySession(req);
      throw new AppError(401, 'Your session is no longer valid.', 'UNAUTHORIZED');
    }

    let csrfToken = req.session.csrfToken;
    if (!csrfToken) {
      csrfToken = createCsrfToken();
      req.session.csrfToken = csrfToken;
      await saveSession(req);
    }

    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions(isProduction));
    res.status(200).json({ user, csrfToken });
  } catch (err) {
    next(err);
  }
}
