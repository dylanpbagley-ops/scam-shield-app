import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { findFixedScenario, buildScenarioSystemPrompt } from '@/lib/scenario-prompts';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const MAX_REPLY_LENGTH = 1000;
const MAX_TURNS = 40;

type ChatMessage = { role: string; content: string };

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

    const cleanMessages: { role: 'user' | 'assistant'; content: string }[] = messages
      .filter((m: unknown): m is ChatMessage => !!m && typeof m === 'object' && typeof (m as ChatMessage).content === 'string')
      .map((m: ChatMessage) => ({
        role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.content.slice(0, MAX_REPLY_LENGTH),
      }));

    const completion = await openai.chat.completions.create({
      model: "openai/gpt-oss-20b",
      reasoning_format: "hidden",
      messages: [
        { role: "system", content: buildScenarioSystemPrompt(persona) },
        ...cleanMessages,
      ],
    });

    const reply = completion.choices[0].message?.content || "No response generated.";
    return NextResponse.json({ reply });
    
  } catch (error) {
    console.error("AI Chat Error:", error);
    return NextResponse.json({ error: "Failed to generate reply" }, { status: 500 });
  }
}