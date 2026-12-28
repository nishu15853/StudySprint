import { Router } from 'express';
import { handleGetProfile, handleUpdateProfile } from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { updateProfileSchema } from '../validators/authValidator.js';

export function createUserRouter(): Router {
  const router = Router();

  router.get('/profile', requireAuth, handleGetProfile);
  router.patch('/profile', requireAuth, validateBody(updateProfileSchema), handleUpdateProfile);

  return router;
}
