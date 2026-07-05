import { NextResponse } from 'next/server';
import { getCurrentSession, clearAuthCookie } from '@/lib/auth';
import { getUserById } from '@/lib/db';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ user: null });

  const user = await getUserById(session.userId);
  if (!user) {
    // The account behind this token was deleted — don't keep trusting the cookie.
    await clearAuthCookie();
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } });
}
