import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import { listTrustedContacts, createTrustedContact } from '@/lib/db';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const contacts = await listTrustedContacts(session.userId);
  return NextResponse.json({ contacts });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  try {
    const { name, relationship, email, phone, preferredMethod } = await request.json();

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Please enter the person's name." }, { status: 400 });
    }
    if (!email && !phone) {
      return NextResponse.json({ error: 'Please add an email or phone number so we can reach them.' }, { status: 400 });
    }

    const contact = await createTrustedContact(session.userId, {
      name: String(name).trim().slice(0, 100),
      relationship: relationship ? String(relationship).trim().slice(0, 50) : undefined,
      email: email ? String(email).trim().slice(0, 200) : undefined,
      phone: phone ? String(phone).trim().slice(0, 30) : undefined,
      preferredMethod: ['email', 'text', 'both'].includes(preferredMethod) ? preferredMethod : 'email',
    });

    return NextResponse.json({ contact });
  } catch (error) {
    console.error('Create contact error:', error);
    return NextResponse.json({ error: 'Could not save that contact. Please try again.' }, { status: 500 });
  }
}
