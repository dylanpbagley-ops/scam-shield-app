import { NextResponse } from 'next/server';
import { setCheckOutcome } from '@/lib/db';
import { getIdentity } from '@/lib/identity';

const VALID_OUTCOMES = ['scam', 'legitimate', 'unsure'];

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const checkId = Number(id);
  if (!Number.isInteger(checkId)) {
    return NextResponse.json({ error: 'Invalid check.' }, { status: 400 });
  }

  const { outcome } = await request.json();
  if (!VALID_OUTCOMES.includes(outcome)) {
    return NextResponse.json({ error: 'Invalid outcome.' }, { status: 400 });
  }

  const identity = await getIdentity(false);
  if (!identity.userId && !identity.sessionId) {
    return NextResponse.json({ error: 'No history found for this device yet.' }, { status: 404 });
  }

  const updated = await setCheckOutcome(checkId, { userId: identity.userId, sessionId: identity.sessionId }, outcome);
  if (!updated) {
    return NextResponse.json({ error: 'That check could not be found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
