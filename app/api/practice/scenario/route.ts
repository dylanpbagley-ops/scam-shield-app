import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { buildScenarioGeneratorPrompt } from '@/lib/scenario-prompts';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const MAX_DESCRIPTION_LENGTH = 300;

export async function POST(req: Request) {
  if (isRateLimited(`practice-scenario:${getClientKey(req)}`, 15, 60_000)) return rateLimitResponse();

  try {
    const { mode, description } = await req.json();

    if (mode !== 'custom' && mode !== 'random') {
      return NextResponse.json({ error: 'Invalid scenario mode.' }, { status: 400 });
    }
    if (mode === 'custom' && (!description || !String(description).trim())) {
      return NextResponse.json({ error: 'Please describe the kind of scenario you want to practice.' }, { status: 400 });
    }

    const prompt = buildScenarioGeneratorPrompt(mode, description ? String(description).slice(0, MAX_DESCRIPTION_LENGTH) : undefined);

    const completion = await openai.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [{ role: 'system', content: prompt }],
      response_format: { type: 'json_object' },
      reasoning_format: "hidden",
      temperature: mode === 'random' ? 1.1 : 0.8,
    });

    const raw = JSON.parse(completion.choices[0].message?.content || '{}');

    const scenario = {
      id: `generated-${Date.now()}`,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 60) : 'Custom Scenario',
      description: typeof raw.description === 'string' && raw.description.trim() ? raw.description.trim().slice(0, 200) : 'Practice spotting the tactics in this scenario.',
      startMessage: typeof raw.startMessage === 'string' && raw.startMessage.trim() ? raw.startMessage.trim().slice(0, 600) : "Hello, I'm reaching out about an urgent matter regarding your account.",
      personaDescription: typeof raw.personaDescription === 'string' && raw.personaDescription.trim() ? raw.personaDescription.trim().slice(0, 600) : 'A generic scammer attempting a common financial scam.',
      source: mode as 'custom' | 'random',
    };

    return NextResponse.json({ scenario });
  } catch (error) {
    console.error('Scenario generation error:', error);
    return NextResponse.json({ error: 'Could not come up with a scenario right now. Please try again.' }, { status: 500 });
  }
}
