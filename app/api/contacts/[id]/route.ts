import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { deleteTrustedContact } from '@/lib/db';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const { id } = await params;
  const contactId = Number(id);
  if (!Number.isInteger(contactId)) {
    return NextResponse.json({ error: 'Invalid contact.' }, { status: 400 });
  }

  const deleted = await deleteTrustedContact(contactId, session.userId);
  if (!deleted) {
    return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
