import { NextResponse } from 'next/server';
import { getSecondOpinionByToken, replyToSecondOpinionByToken } from '@/lib/db';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  if (isRateLimited(`second-opinion-reply:${getClientKey(request)}`, 20, 60_000)) return rateLimitResponse();

  try {
    const { reply } = await request.json();
    if (!reply || !String(reply).trim()) {
      return NextResponse.json({ error: 'Please enter a reply before sending.' }, { status: 400 });
    }

    const existing = await getSecondOpinionByToken(token);
    if (!existing) {
      return NextResponse.json({ error: 'This link is invalid or has expired.' }, { status: 404 });
    }

    await replyToSecondOpinionByToken(token, String(reply).trim().slice(0, 2000));

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Second opinion reply error:', error);
    return NextResponse.json({ error: 'Could not save your reply. Please try again.' }, { status: 500 });
  }
}
