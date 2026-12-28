import { z } from 'zod';

const emailField = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(254, 'Email cannot exceed 254 characters')
  .email('Enter a valid email address');

const passwordField = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters long')
  .max(128, 'Password cannot exceed 128 characters')
  .refine((val) => /[a-z]/.test(val), 'Password must include a lowercase letter')
  .refine((val) => /[A-Z]/.test(val), 'Password must include an uppercase letter')
  .refine((val) => /\d/.test(val), 'Password must include a number');

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters`)
    .optional()
    .transform((val) => (val === undefined ? undefined : val));

const optionalAvatarUrl = z
  .string()
  .trim()
  .max(500, 'Avatar URL cannot exceed 500 characters')
  .refine(
    (val) => {
      if (val === '') return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    'Avatar must be a valid http or https URL',
  )
  .optional();

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: 'Full name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(80, 'Name cannot exceed 80 characters'),
    email: emailField,
    password: passwordField,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailField,
    password: z
      .string({ required_error: 'Password is required' })
      .min(1, 'Password is required')
      .max(128, 'Password cannot exceed 128 characters'),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(80, 'Name cannot exceed 80 characters')
      .optional(),
    university: optionalText(120, 'University'),
    course: optionalText(120, 'Course'),
    semester: optionalText(40, 'Semester'),
    avatar: optionalAvatarUrl,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one profile field to update',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
