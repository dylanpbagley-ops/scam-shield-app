import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { getCurrentSession } from '@/lib/auth';
import { getTrustedContact, createSecondOpinionRequest, listSecondOpinionsForUser, logUsageEvent } from '@/lib/db';
import { sendSecondOpinionEmail } from '@/lib/notify';
import { manipulationProfileToTacticNames, toRiskLevel } from '@/lib/risk';
import { isRateLimited, rateLimitResponse } from '@/lib/rate-limit';
import { getAppUrl } from '@/lib/url';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  const requests = await listSecondOpinionsForUser(session.userId);
  return NextResponse.json({ requests });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'Please log in first.' }, { status: 401 });

  if (isRateLimited(`second-opinion:${session.userId}`, 20, 60_000)) return rateLimitResponse();

  try {
    const { contactId, messageText, question, verdict, riskLevel, whyThisMatters, manipulationProfile } = await request.json();

    if (!contactId || !messageText) {
      return NextResponse.json({ error: 'Missing message details.' }, { status: 400 });
    }

    const contact = await getTrustedContact(Number(contactId), session.userId);
    if (!contact) {
      return NextResponse.json({ error: 'That trusted contact could not be found.' }, { status: 404 });
    }
    if (!contact.email && !contact.phone) {
      return NextResponse.json(
        { error: 'This contact needs an email or phone number on file — add one to send a Second Opinion request.' },
        { status: 400 }
      );
    }

    const token = randomBytes(24).toString('hex');
    const tactics = manipulationProfileToTacticNames(manipulationProfile);
    const aiSummary = JSON.stringify({
      verdict: verdict || 'Suspicious message',
      riskLevel: toRiskLevel(riskLevel),
      whyThisMatters: typeof whyThisMatters === 'string' && whyThisMatters.trim() ? whyThisMatters.trim().slice(0, 400) : null,
      tactics,
    });

    const replyUrl = `${getAppUrl(request)}/second-opinion/${token}`;

    // A contact who prefers texting shouldn't also get an email they didn't
    // ask for — the "Text This Link" action (surfaced client-side) is the
    // delivery path instead. Anyone else with an email on file still gets
    // the zero-tap email send.
    const emailSent =
      contact.email && contact.preferred_method !== 'text'
        ? await sendSecondOpinionEmail({
            to: contact.email,
            requesterName: session.name,
            messageText: String(messageText).slice(0, 2000),
            tactics,
            question: question ? String(question).slice(0, 500) : null,
            replyUrl,
          })
        : false;

    const saved = await createSecondOpinionRequest({
      userId: session.userId,
      contactId: contact.id,
      token,
      messageText: String(messageText).slice(0, 2000),
      aiSummary,
      question: question ? String(question).slice(0, 500) : null,
      emailSent,
    });

    await logUsageEvent({ userId: session.userId, sessionId: null, eventType: 'second_opinion_sent' });

    return NextResponse.json({
      request: saved,
      contactName: contact.name,
      contactPhone: contact.phone,
      emailSent,
      shareUrl: replyUrl,
    });
  } catch (error) {
    console.error('Create second opinion error:', error);
    return NextResponse.json({ error: 'Could not send that request. Please try again.' }, { status: 500 });
  }
}
