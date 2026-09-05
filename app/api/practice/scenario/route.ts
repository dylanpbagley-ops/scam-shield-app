import { NextResponse } from 'next/server';
import { buildScenarioGeneratorPrompt } from '@/lib/scenario-prompts';
import { isRateLimited, getClientKey, rateLimitResponse } from '@/lib/rate-limit';
import { runJsonChat } from '@/lib/practice-ai';

const MAX_DESCRIPTION_LENGTH = 300;

const SCENARIO_SCHEMA = {
  title: { type: 'string', description: 'A short 3-6 word scenario name' },
  description: { type: 'string', description: 'One sentence describing what the user will practice recognizing' },
  personaDescription: { type: 'string', description: "2-3 sentences describing who the scammer is pretending to be and what they want, written so another AI can role-play the part" },
  startMessage: { type: 'string', description: 'The scammer\'s opening message or line, written exactly as they would actually send or say it' },
};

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

    const raw = await runJsonChat({
      system: prompt,
      userContent: 'Generate the scenario now.',
      jsonSchema: SCENARIO_SCHEMA,
      temperature: mode === 'random' ? 1.1 : 0.8,
    });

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
