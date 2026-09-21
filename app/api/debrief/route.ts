import { NextResponse } from 'next/server';
import { recordPracticeSession, logUsageEvent } from '@/lib/db';
import { getIdentity } from '@/lib/identity';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';
import { runJsonChat } from '@/lib/practice-ai';

const DEBRIEF_SYSTEM_PROMPT = `You are an expert fraud detection AI analyzing a simulated conversation between a User and a Scammer.
Review the chat history and identify the specific psychological manipulation tactics used by the Scammer in each of their messages.

Write in plain, direct language: short sentences, no em dashes, no filler.

Return the result using the return_result tool, with this structure:
- overallFeedback: A short, encouraging sentence about how the user handled the pressure.
- recognizedTactics: List 1-2 tactics the user successfully pushed back against.
- missedCues: List 1-2 tactics the user fell for or failed to question.
- replay: For each message in the chat log, in order, note the role (assistant or user), the message content, the specific tactic used (e.g., False Authority, Urgency, Isolation, Fear) or 'None', and a very brief 1-sentence explanation of why this tactic was used or how the user handled it.`;

const DEBRIEF_SCHEMA = {
  overallFeedback: { type: 'string', description: 'A short, encouraging sentence about how the user handled the pressure.' },
  recognizedTactics: { type: 'array', items: { type: 'string' }, description: '1-2 tactics the user successfully pushed back against' },
  missedCues: { type: 'array', items: { type: 'string' }, description: '1-2 tactics the user fell for or failed to question' },
  replay: {
    type: 'array',
    description: 'One entry per message in the chat log, in order',
    items: {
      type: 'object',
      properties: {
        role: { type: 'string', enum: ['assistant', 'user'] },
        content: { type: 'string', description: 'the actual message text from the chat log' },
        tacticUsed: { type: 'string', description: "Name of the tactic used, or 'None'" },
        explanation: { type: 'string', description: 'A very brief 1-sentence explanation' },
      },
      required: ['role', 'content', 'tacticUsed', 'explanation'],
    },
  },
};

export async function POST(req: Request) {
  if (isRateLimited(`debrief:${getClientKey(req)}`, 20, 60_000)) return rateLimitResponse();

  try {
    const { messages, scenarioTitle, scenarioSource } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Nothing to review yet.' }, { status: 400 });
    }

    const result = await runJsonChat({
      system: DEBRIEF_SYSTEM_PROMPT,
      userContent: JSON.stringify(messages),
      // One replay entry per chat message (up to MAX_TURNS = 40 in
      // /api/practice), each with a tactic name + 1-sentence explanation.
      // The previous 1024-token default could truncate this mid-response
      // on longer conversations, which crashed the debrief screen on the
      // client (it expected `replay` to always be a full array). Sized
      // generously for the longest conversations this app allows.
      maxTokens: 4096,
      jsonSchema: DEBRIEF_SCHEMA,
    });
    const recognizedTactics = Array.isArray(result.recognizedTactics)
      ? result.recognizedTactics.filter((t): t is string => typeof t === 'string')
      : [];
    const missedCues = Array.isArray(result.missedCues)
      ? result.missedCues.filter((t): t is string => typeof t === 'string')
      : [];
    // Defensive: sanitize `replay` the same way, so a malformed or partial
    // AI response (wrong provider, truncation, a future prompt change)
    // degrades to an empty replay list instead of crashing the debrief
    // screen, which used to call `.filter()` directly on whatever came
    // back here, even if it wasn't an array.
    const replay = Array.isArray(result.replay)
      ? result.replay.filter(
          (item): item is { role: string; content: string; tacticUsed: string; explanation: string } =>
            !!item &&
            typeof item === 'object' &&
            (item as Record<string, unknown>).role !== undefined &&
            typeof (item as Record<string, unknown>).content === 'string' &&
            typeof (item as Record<string, unknown>).tacticUsed === 'string' &&
            typeof (item as Record<string, unknown>).explanation === 'string'
        )
      : [];
    const overallFeedback = typeof result.overallFeedback === 'string'
      ? result.overallFeedback
      : "Here's how your conversation went.";

    const identity = await getIdentity(true);
    const { scenariosCompleted } = await recordPracticeSession({
      userId: identity.userId,
      sessionId: identity.sessionId,
      scenarioTitle: typeof scenarioTitle === 'string' ? scenarioTitle : 'Practice Scenario',
      scenarioSource: scenarioSource === 'custom' || scenarioSource === 'random' ? scenarioSource : 'fixed',
      transcript: messages,
      recognizedCount: recognizedTactics.length,
      missedCount: missedCues.length,
    });
    await logUsageEvent({ userId: identity.userId, sessionId: identity.sessionId, eventType: 'practice_scenario_finished' });

    return NextResponse.json({
      overallFeedback,
      recognizedTactics,
      missedCues,
      replay,
      scenariosCompleted,
    });
    
  } catch (error) {
    console.error("Debrief Error:", error);
    return NextResponse.json({ error: "Failed to generate debrief" }, { status: 500 });
  }
}
