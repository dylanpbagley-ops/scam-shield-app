import { NextResponse } from 'next/server';
import {
  getUserByEmail,
  getValidPasswordResetCode,
  markPasswordResetCodeUsed,
  updateUserPassword,
  logUsageEvent,
} from '@/lib/db';
import { hashPassword, setAuthCookie, validatePassword } from '@/lib/auth';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

const INVALID_CODE_ERROR = 'That code is incorrect or has expired. Please request a new one.';

export async function POST(request: Request) {
  if (isRateLimited(`reset-password:${getClientKey(request)}`, 10, 60_000)) return rateLimitResponse();

  try {
    const { email, code, password } = await request.json();
    if (!email || !code) return NextResponse.json({ error: INVALID_CODE_ERROR }, { status: 400 });

    const passwordError = validatePassword(password);
    if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });

    // Same generic error whether the email doesn't exist or the code is
    // wrong/expired — this endpoint must not be usable to check which
    // emails have accounts.
    const user = await getUserByEmail(email);
    if (!user) return NextResponse.json({ error: INVALID_CODE_ERROR }, { status: 400 });

    const resetCode = await getValidPasswordResetCode(user.id, String(code).trim());
    if (!resetCode) return NextResponse.json({ error: INVALID_CODE_ERROR }, { status: 400 });

    const passwordHash = await hashPassword(password);
    await updateUserPassword(user.id, passwordHash);
    await markPasswordResetCodeUsed(resetCode.id);

    // Auto-login on success, matching login/signup — don't make someone
    // reset their password and then separately log in.
    await setAuthCookie({ userId: user.id, email: user.email, name: user.name });
    await logUsageEvent({ userId: user.id, sessionId: null, eventType: 'password_reset' });

    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Something went wrong resetting your password. Please try again.' }, { status: 500 });
  }
}
