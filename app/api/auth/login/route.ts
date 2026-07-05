import { NextResponse } from 'next/server';
import { getUserByEmail, claimAnonymousSession, logUsageEvent } from '@/lib/db';
import { comparePassword, setAuthCookie } from '@/lib/auth';
import { getSessionId } from '@/lib/session';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

const GENERIC_ERROR = "That email and password don't match. Please try again.";

export async function POST(request: Request) {
  // A tighter limit here than signup — this is the endpoint a password-guessing attempt would hit.
  if (isRateLimited(`login:${getClientKey(request)}`, 15, 60_000)) return rateLimitResponse();

  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    await setAuthCookie({ userId: user.id, email: user.email, name: user.name });

    const sessionId = await getSessionId();
    if (sessionId) await claimAnonymousSession(user.id, sessionId);

    await logUsageEvent({ userId: user.id, sessionId: null, eventType: 'login' });

    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Something went wrong signing you in. Please try again.' }, { status: 500 });
  }
}
