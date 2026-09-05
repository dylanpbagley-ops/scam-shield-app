import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { recordPracticeSession, logUsageEvent } from '@/lib/db';
import { getIdentity } from '@/lib/identity';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// Groq's API accepts a `reasoning_format` field on chat completions that
// isn't in the official OpenAI SDK's TypeScript types (Groq's API is
// OpenAI-compatible but has some Groq-only extensions). This local type
// widens the params type just enough to include it, so the request stays
// fully type-checked everywhere else.
type GroqChatCompletionParams = OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & {
  reasoning_format?: "hidden" | "parsed" | "raw";
};

export async function POST(req: Request) {
  if (isRateLimited(`debrief:${getClientKey(req)}`, 20, 60_000)) return rateLimitResponse();

  try {
    const { messages, scenarioTitle, scenarioSource } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Nothing to review yet.' }, { status: 400 });
    }

    const completion = await openai.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `You are an expert fraud detection AI analyzing a simulated conversation between a User and a Scammer.
          Review the chat history and identify the specific psychological manipulation tactics used by the Scammer in each of their messages.

          Write in plain, direct language: short sentences, no em dashes, no filler.

          Return ONLY a JSON object with this exact structure:
          {
            "overallFeedback": "A short, encouraging sentence about how the user handled the pressure.",
            "recognizedTactics": ["List 1-2 tactics the user successfully pushed back against"],
            "missedCues": ["List 1-2 tactics the user fell for or failed to question"],
            "replay": [
              {
                "role": "assistant or user",
                "content": "the actual message text from the chat log",
                "tacticUsed": "Name the specific tactic used here (e.g., False Authority, Urgency, Isolation, Fear) or 'None'",
                "explanation": "A very brief 1-sentence explanation of why this tactic was used, or how the user handled it."
              }
            ]
          }`
        },
        {
          role: "user",
          content: JSON.stringify(messages)
        }
      ],
      response_format: { type: "json_object" },
      // Groq-only field (not in the official OpenAI SDK types); safe to send,
      // but needs the `as any` cast below on the call to satisfy the type-checker.
      reasoning_format: "hidden",
    } as GroqChatCompletionParams);

    const result = JSON.parse(completion.choices[0].message?.content || '{}');
    const recognizedTactics = Array.isArray(result.recognizedTactics) ? result.recognizedTactics : [];
    const missedCues = Array.isArray(result.missedCues) ? result.missedCues : [];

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

    return NextResponse.json({ ...result, recognizedTactics, missedCues, scenariosCompleted });
    
  } catch (error) {
    console.error("Debrief Error:", error);
    return NextResponse.json({ error: "Failed to generate debrief" }, { status: 500 });
  }
}