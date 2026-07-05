import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { getSecondOpinionByToken, resolveSecondOpinion } from '@/lib/db';
import { sendResolutionEmail } from '@/lib/notify';

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const { token } = await params;

  try {
    const { outcome } = await request.json().catch(() => ({ outcome: null }));
    const validOutcome = ['scam', 'legitimate', 'unsure'].includes(outcome) ? outcome : null;

    const existing = await getSecondOpinionByToken(token);
    if (!existing || existing.user_id !== session.userId) {
      return NextResponse.json({ error: 'Request not found.' }, { status: 404 });
    }

    const updated = await resolveSecondOpinion(existing.id as number, session.userId, validOutcome);
    if (!updated) {
      return NextResponse.json({ error: 'Could not update that request.' }, { status: 500 });
    }

    if (existing.contact_email) {
      await sendResolutionEmail({ to: existing.contact_email as string, requesterName: session.name }).catch(() => {});
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Resolve second opinion error:', error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
