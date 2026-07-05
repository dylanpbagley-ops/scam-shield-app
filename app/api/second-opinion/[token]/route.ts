import { NextResponse } from 'next/server';
import { getSecondOpinionByToken, getUserById } from '@/lib/db';

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  const row = await getSecondOpinionByToken(token);
  if (!row) {
    return NextResponse.json({ error: 'This link is invalid or has expired.' }, { status: 404 });
  }

  const requester = await getUserById(row.user_id as number);
  let summary: { verdict?: string; riskLevel?: string; whyThisMatters?: string | null; tactics?: string[] } = {};
  try {
    summary = row.ai_summary ? JSON.parse(row.ai_summary as string) : {};
  } catch {
    summary = {};
  }

  return NextResponse.json({
    requesterName: requester?.name || 'A Scam Shield user',
    contactName: row.contact_name,
    messageText: row.message_text,
    question: row.question,
    status: row.status,
    contactReply: row.contact_reply,
    verdict: summary.verdict || null,
    riskLevel: summary.riskLevel || null,
    whyThisMatters: summary.whyThisMatters || null,
    tactics: summary.tactics || [],
    createdAt: row.created_at,
  });
}
