import { NextResponse } from 'next/server';
import { listChecksForIdentity } from '@/lib/db';
import { getIdentity } from '@/lib/identity';

export async function GET() {
  const identity = await getIdentity(false);
  if (!identity.userId && !identity.sessionId) {
    return NextResponse.json({ checks: [] });
  }

  const checks = await listChecksForIdentity(identity.userId, identity.sessionId);
  return NextResponse.json({ checks });
}
