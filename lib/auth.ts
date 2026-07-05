import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'ss_auth';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

// A dev-only fallback keeps `npm run dev` working the moment you clone the
// repo. Production deployments MUST set a real JWT_SECRET (see .env.example)
// — this warning is deliberately loud so it isn't missed.
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.warn(
    '[auth] JWT_SECRET is not set — using an insecure development-only fallback. ' +
    'Set JWT_SECRET before deploying, or all issued sessions become invalid (and forgeable) between restarts.'
  );
}
const EFFECTIVE_SECRET = JWT_SECRET || 'dev-only-insecure-secret-do-not-use-in-production';

export type SessionPayload = { userId: number; email: string; name: string };

export function signToken(payload: SessionPayload): string {
  return jwt.sign(payload, EFFECTIVE_SECRET, { expiresIn: TOKEN_TTL_SECONDS });
}

export function verifyToken(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, EFFECTIVE_SECRET) as SessionPayload;
  } catch {
    return null;
  }
}

export async function setAuthCookie(payload: SessionPayload): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, signToken(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_TTL_SECONDS,
    path: '/',
  });
}

export async function clearAuthCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Kept intentionally simple (length over complexity rules) so the app
// doesn't force a tech-savvy-only password scheme onto its target audience.
export function validatePassword(password: string): string | null {
  if (!password || password.length < 8) return 'Please use a password with at least 8 characters.';
  if (password.length > 200) return 'That password is too long.';
  return null;
}

export function validateEmail(email: string): string | null {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.';
  return null;
}

export function validateName(name: string): string | null {
  if (!name || !name.trim()) return 'Please enter your name.';
  if (name.trim().length > 100) return 'That name is too long.';
  return null;
}
