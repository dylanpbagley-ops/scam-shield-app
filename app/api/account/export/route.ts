import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { exportUserData } from '@/lib/db';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const data = await exportUserData(session.userId);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="scam-shield-data-${session.userId}.json"`,
    },
  });
}
