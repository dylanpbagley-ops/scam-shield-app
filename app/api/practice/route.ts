import { NextResponse } from 'next/server';
import { findFixedScenario, buildScenarioSystemPrompt } from '@/lib/scenario-prompts';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';
import { runPlainChat } from '@/lib/practice-ai';

const MAX_REPLY_LENGTH = 1000;
const MAX_TURNS = 40;

type ChatMessage = { role: string; content: string };
type CleanMessage = { role: 'user' | 'assistant'; content: string };

export async function POST(req: Request) {
  if (isRateLimited(`practice:${getClientKey(req)}`, 40, 60_000)) return rateLimitResponse();

  try {
    // The client no longer sends a raw system prompt (previously
    // `scenarioPrompt`, used verbatim). Instead it sends either a known
    // scenarioId, or a personaDescription for a scenario it generated via
    // /api/practice/scenario — either way, the actual system prompt is
    // always assembled here, wrapped in the same safety rules every time.
    const { messages, scenarioId, personaDescription } = await req.json();

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_TURNS) {
      return NextResponse.json({ error: 'Invalid conversation.' }, { status: 400 });
    }

    let persona: string | undefined;
    if (scenarioId) {
      const fixed = findFixedScenario(String(scenarioId));
      persona = fixed?.personaDescription;
    }
    if (!persona && personaDescription) {
      persona = String(personaDescription);
    }
    if (!persona) {
      return NextResponse.json({ error: 'Unknown scenario.' }, { status: 400 });
    }

    const rawClean: CleanMessage[] = messages
      .filter((m: unknown): m is ChatMessage => !!m && typeof m === 'object' && typeof (m as ChatMessage).content === 'string')
      .map((m: ChatMessage) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content.slice(0, MAX_REPLY_LENGTH),
      }));

    // Claude's API requires the message list to start with "user" and to
    // strictly alternate roles (no two consecutive messages with the same
    // role) — Groq/OpenAI-style APIs don't enforce this, so this app's own
    // message list was never guaranteed to satisfy it. In normal use this
    // chat is already one clean turn each way, but this guards against any
    // edge case (a client retry, a dropped turn) producing a list that would
    // otherwise make the Claude call fail outright: it drops a leading
    // non-user message, and merges any run of consecutive same-role
    // messages into one, joined by a newline, preserving all the text.
    const cleanMessages: CleanMessage[] = [];
    for (const m of rawClean) {
      const last = cleanMessages[cleanMessages.length - 1];
      if (last && last.role === m.role) {
        last.content = `${last.content}\n${m.content}`;
      } else {
        cleanMessages.push({ ...m });
      }
    }
    while (cleanMessages.length > 0 && cleanMessages[0].role !== 'user') {
      cleanMessages.shift();
    }

    if (cleanMessages.length === 0) {
      return NextResponse.json({ error: 'Invalid conversation.' }, { status: 400 });
    }

    const reply = await runPlainChat({
      system: buildScenarioSystemPrompt(persona),
      messages: cleanMessages,
    });

    return NextResponse.json({ reply });
    
  } catch (error) {
    console.error("AI Chat Error:", error);
    return NextResponse.json({ error: "Failed to generate reply" }, { status: 500 });
  }
}
