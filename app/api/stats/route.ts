import { NextResponse } from 'next/server';
import { getStatsForIdentity } from '@/lib/db';
import { getIdentity } from '@/lib/identity';

export async function GET() {
  const identity = await getIdentity(false);
  const stats = await getStatsForIdentity(identity.userId, identity.sessionId);
  return NextResponse.json({ stats, loggedIn: !!identity.userId });
}
