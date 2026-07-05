import { NextResponse } from 'next/server';
import { createUser, getUserByEmail, claimAnonymousSession, logUsageEvent } from '@/lib/db';
import { hashPassword, setAuthCookie, validateEmail, validateName, validatePassword } from '@/lib/auth';
import { getSessionId } from '@/lib/session';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: Request) {
  if (isRateLimited(`signup:${getClientKey(request)}`, 10, 60_000)) return rateLimitResponse();

  try {
    const { name, email, password } = await request.json();

    const nameError = validateName(name);
    if (nameError) return NextResponse.json({ error: nameError }, { status: 400 });
    const emailError = validateEmail(email);
    if (emailError) return NextResponse.json({ error: emailError }, { status: 400 });
    const passwordError = validatePassword(password);
    if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });

    const existing = await getUserByEmail(email);
    if (existing) {
      return NextResponse.json(
        { error: 'An account with that email already exists. Try logging in instead.' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser(name.trim(), email, passwordHash);

    await setAuthCookie({ userId: user.id, email: user.email, name: user.name });

    // If they'd already been using the app as a guest, keep their history and score.
    const sessionId = await getSessionId();
    if (sessionId) await claimAnonymousSession(user.id, sessionId);

    await logUsageEvent({ userId: user.id, sessionId: null, eventType: 'signup' });

    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'Something went wrong creating your account. Please try again.' },
      { status: 500 }
    );
  }
}
