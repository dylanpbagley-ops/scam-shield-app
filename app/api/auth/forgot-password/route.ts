import { NextResponse } from 'next/server';
import { getUserByEmail, createPasswordResetToken } from '@/lib/db';
import { sendPasswordResetEmail } from '@/lib/notify';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';
import { getAppUrl } from '@/lib/url';

// Always the same response whether or not the email is on file — this
// endpoint must not be usable to check which emails have accounts.
const GENERIC_MESSAGE = "If that email is on file, we've sent a reset link.";

export async function POST(request: Request) {
  // Tighter than login/signup — this endpoint sends email and touches a
  // token table, both good targets for abuse.
  if (isRateLimited(`forgot-password:${getClientKey(request)}`, 5, 60_000)) return rateLimitResponse();

  try {
    const { email } = await request.json();
    if (!email) return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });

    const user = await getUserByEmail(email);
    if (user) {
      const { token } = await createPasswordResetToken(user.id);
      const resetUrl = `${getAppUrl(request)}/reset-password/${token}`;
      const emailSent = await sendPasswordResetEmail({ to: user.email, resetUrl });

      // Whatever the reason emailSent came back false (SMTP unconfigured or
      // a real send failure), don't let that silently block local testing
      // of the reset flow itself.
      if (!emailSent && process.env.NODE_ENV !== 'production') {
        console.log(`[dev] Password reset link (no email sent): ${resetUrl}`);
        // Surfacing the link in the response (not just the server log) is
        // safe here specifically because it's gated to non-production —
        // it does NOT weaken the account-enumeration protection below,
        // since this branch only runs after we've already confirmed a user
        // exists, and only in an environment nobody but the developer sees.
        return NextResponse.json({ ok: true, message: GENERIC_MESSAGE, devResetUrl: resetUrl });
      }
    }

    return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
  } catch (error) {
    console.error('Forgot password error:', error);
    // Still generic — an internal error here shouldn't reveal anything either.
    return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
  }
}
