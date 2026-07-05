import { NextResponse } from 'next/server';
import { getAdminSummary } from '@/lib/db';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: Request) {
  // Deliberately basic: one shared password, checked against ADMIN_SECRET.
  // This is meant for "am I the developer checking usage", not for a
  // multi-admin production system — see README for that caveat.
  if (isRateLimited(`admin:${getClientKey(request)}`, 10, 60_000)) return rateLimitResponse();

  const configured = process.env.ADMIN_SECRET;
  if (!configured) {
    return NextResponse.json({ error: 'The admin dashboard is not enabled. Set ADMIN_SECRET to turn it on.' }, { status: 404 });
  }

  const { password } = await request.json().catch(() => ({ password: '' }));
  if (password !== configured) {
    return NextResponse.json({ error: 'Incorrect password.' }, { status: 401 });
  }

  const summary = await getAdminSummary();
  return NextResponse.json({ summary });
}
