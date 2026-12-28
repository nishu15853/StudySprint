import argon2 from 'argon2';
import { UserModel, toSafeUser, type UserDocument } from '../models/User.js';
import type { SafeUser } from '../types/auth.js';
import { AppError } from '../utils/errors.js';
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../validators/authValidator.js';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB (OWASP recommended baseline for Argon2id)
  timeCost: 2,
  parallelism: 1,
} as const;

export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(passwordHash: string, plainPassword: string): Promise<boolean> {
  try {
    return await argon2.verify(passwordHash, plainPassword);
  } catch {
    return false;
  }
}

export async function registerUser(input: RegisterInput): Promise<SafeUser> {
  const existing = await UserModel.findOne({ email: input.email }).select('_id').lean();
  if (existing) {
    throw new AppError(
      409,
      'An account with this email already exists.',
      'EMAIL_TAKEN',
      { email: ['An account with this email already exists.'] },
    );
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const user: UserDocument = await UserModel.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
    return toSafeUser(user);
  } catch (err: unknown) {
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000
    ) {
      throw new AppError(
        409,
        'An account with this email already exists.',
        'EMAIL_TAKEN',
        { email: ['An account with this email already exists.'] },
      );
    }
    throw err;
  }
}

export async function authenticateUser(input: LoginInput): Promise<SafeUser> {
  const user = await UserModel.findOne({ email: input.email }).select('+passwordHash');

  if (!user) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const isValid = await verifyPassword(user.passwordHash, input.password);
  if (!isValid) {
    throw new AppError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  return toSafeUser(user);
}

export async function getUserById(userId: string): Promise<SafeUser | null> {
  const user = await UserModel.findById(userId);
  return user ? toSafeUser(user) : null;
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<SafeUser> {
  const updates: Record<string, string | undefined> = {};

  if (input.name !== undefined) updates.name = input.name;
  if (input.university !== undefined) updates.university = input.university || undefined;
  if (input.course !== undefined) updates.course = input.course || undefined;
  if (input.semester !== undefined) updates.semester = input.semester || undefined;
  if (input.avatar !== undefined) updates.avatar = input.avatar || undefined;

  const setOps: Record<string, string> = {};
  const unsetOps: Record<string, 1> = {};

  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) unsetOps[key] = 1;
    else setOps[key] = value;
  }

  const updateQuery: { $set?: Record<string, string>; $unset?: Record<string, 1> } = {};
  if (Object.keys(setOps).length > 0) updateQuery.$set = setOps;
  if (Object.keys(unsetOps).length > 0) updateQuery.$unset = unsetOps;

  const updated = await UserModel.findByIdAndUpdate(userId, updateQuery, {
    new: true,
    runValidators: true,
  });

  if (!updated) {
    throw new AppError(404, 'User account not found.', 'USER_NOT_FOUND');
  }

  return toSafeUser(updated);
}
