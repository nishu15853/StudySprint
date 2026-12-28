import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  handleGetMe,
  handleLogin,
  handleLogout,
  handleRegister,
  issueCsrfToken,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { loginSchema, registerSchema } from '../validators/authValidator.js';

export function createAuthRouter(options: { enableRateLimit?: boolean } = {}): Router {
  const router = Router();
  const useRateLimit = options.enableRateLimit ?? true;

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts. Please try again in a few minutes.',
      },
    },
  });

  const applyLimiter = useRateLimit ? [authLimiter] : [];

  router.get('/csrf', issueCsrfToken);
  router.post('/register', ...applyLimiter, validateBody(registerSchema), handleRegister);
  router.post('/login', ...applyLimiter, validateBody(loginSchema), handleLogin);
  router.post('/logout', handleLogout);
  router.get('/me', requireAuth, handleGetMe);

  return router;
}
