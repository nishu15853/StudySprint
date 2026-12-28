import crypto from 'node:crypto';
import type { CookieOptions } from 'express';

export const SESSION_COOKIE_NAME = 'studyos.sid';
export const CSRF_COOKIE_NAME = 'studyos.csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function createCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function timingSafeTokenEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getSessionCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}

export function getCsrfCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: false,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  };
}
