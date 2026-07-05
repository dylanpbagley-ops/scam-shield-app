import { NextResponse } from 'next/server';
import { listChecksForIdentity } from '@/lib/db';
import { getIdentity } from '@/lib/identity';

export async function GET() {
  const identity = await getIdentity(false);
  if (!identity.userId && !identity.sessionId) {
    return NextResponse.json({ checks: [], summary: { total: 0, scam: 0, legitimate: 0, unsure: 0 } });
  }

  const checks = await listChecksForIdentity(identity.userId, identity.sessionId);

  const summary = { total: checks.length, scam: 0, legitimate: 0, unsure: 0 };
  for (const c of checks) {
    if (c.outcome === 'scam') summary.scam += 1;
    else if (c.outcome === 'legitimate') summary.legitimate += 1;
    else if (c.outcome === 'unsure') summary.unsure += 1;
  }

  return NextResponse.json({ checks, summary });
}
