import type { NextFunction, Request, Response } from 'express';
import { getUserById, updateUserProfile } from '../services/authService.js';
import { AppError } from '../utils/errors.js';
import type { UpdateProfileInput } from '../validators/authValidator.js';

export async function handleGetProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
    }

    const user = await getUserById(userId);
    if (!user) {
      throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
    }

    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.session?.userId;
    if (!userId) {
      throw new AppError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
    }

    const user = await updateUserProfile(userId, req.body as UpdateProfileInput);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
