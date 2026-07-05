import { NextResponse } from 'next/server';
import { getCurrentSession, clearAuthCookie } from '@/lib/auth';
import { deleteUserAccount } from '@/lib/db';

export async function POST() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  await deleteUserAccount(session.userId);
  await clearAuthCookie();
  return NextResponse.json({ ok: true });
}
