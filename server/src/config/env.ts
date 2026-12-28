import dotenv from 'dotenv';
import { z } from 'zod';

// Load local server/.env when present (never overrides explicit process env vars)
dotenv.config();

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    MONGODB_URI: z
      .string()
      .trim()
      .min(1, 'MONGODB_URI is required')
      .refine(
        (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
        'MONGODB_URI must start with mongodb:// or mongodb+srv://',
      ),
    SESSION_SECRET: z.string().min(16, 'SESSION_SECRET must be at least 16 characters long'),
    CLIENT_URL: z
      .url('CLIENT_URL must be a valid URL')
      .default(process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.SESSION_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['SESSION_SECRET'],
        message: 'SESSION_SECRET must be at least 32 characters long in production',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid server environment configuration:\n${details}`);
  }

  cachedEnv = {
    ...parsed.data,
    CLIENT_URL: parsed.data.CLIENT_URL.replace(/\/+$/, ''),
  };
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
