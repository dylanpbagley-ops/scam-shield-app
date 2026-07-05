import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';

const COOKIE_NAME = 'ss_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

// Guests can use the checker and practice studio without an account. This
// gives each guest a stable anonymous id (no personal info in it) so their
// history and Scam Resistance Score still work on this device, and so usage
// can be counted even before someone signs up. If they later create an
// account, claimAnonymousSession() in lib/db.ts folds this history into it.
export async function getOrCreateSessionId(): Promise<string> {
  const store = await cookies();
  const existing = store.get(COOKIE_NAME)?.value;
  if (existing) return existing;

  const id = randomUUID();
  store.set(COOKIE_NAME, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: MAX_AGE_SECONDS,
    path: '/',
  });
  return id;
}

export async function getSessionId(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value || null;
}

export async function clearSessionId(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
