import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { toRiskLevel } from '@/lib/risk';
import { recordCheck, logUsageEvent } from '@/lib/db';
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

const MAX_MESSAGE_LENGTH = 5000;

export async function POST(req: Request) {
  if (isRateLimited(`analyze:${getClientKey(req)}`, 20, 60_000)) return rateLimitResponse();

  try {
    const { message, inputType } = await req.json();

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Please paste or type a message to check.' }, { status: 400 });
    }
    const trimmedMessage = message.trim().slice(0, MAX_MESSAGE_LENGTH);

    const completion = await openai.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content: `You are analyzing a message for manipulation tactics used by scammers.

          Write in plain, direct language: short sentences, no em dashes, no hedging filler like "it's worth noting" or "in today's world."

          Return ONLY a JSON object with this exact structure:
          {
            "verdict": "A short, punchy summary (e.g., High-Pressure Scam, Suspicious Alert, Safe Message)",
            "riskLevel": "One of exactly: danger, caution, unsure, safe. Use unsure when the message is genuinely ambiguous and you can't confidently place it in another category. This is a real, valid answer, not a fallback.",
            "whyThisMatters": "ONE sentence, referencing specific details from THIS message (what it asks for, how it asks, what it claims), stating the concrete real-world fact that makes it suspicious or reassuring. Not a generic tactic name; point at the actual content. Example style: 'This message asks you to act within the hour and pay by gift card. Real banks never ask for either.' If risk level is safe, explain briefly what makes it look legitimate instead.",
            "manipulationProfile": {
              "urgency": 0-100,
              "authority": 0-100,
              "fear": 0-100,
              "isolation": 0-100,
              "reward": 0-100
            },
            "nextStep": "A short, concrete, reassuring instruction for what the person should do next, matched to riskLevel:
- If riskLevel is danger: the message is a clear scam. Say so plainly — do not engage, do not click any links, do not call any number or reply to any address in the message, and delete it (or hang up if it's a call). Do NOT suggest verifying with the real organization here; there's nothing to verify, since a clear scam doesn't become legitimate by checking. Recommend reporting it (e.g. to the FTC) only if that fits naturally.
- If riskLevel is caution: something is questionable but not definitively fake. Recommend a specific independent verification action (call the organization using a number from their real website, statement, or the back of a card, never a number or link from the message itself).
- If riskLevel is unsure: same as caution — recommend a specific independent verification action, not just 'be careful.'
- If riskLevel is safe: briefly confirm there's nothing to act on."
          }`
        },
        {
          role: "user",
          content: trimmedMessage
        }
      ],
      response_format: { type: "json_object" },
      // Groq-only field (not in the official OpenAI SDK types); safe to send,
      // but needs the `as any` cast below on the call to satisfy the type-checker.
      reasoning_format: "hidden",
    } as GroqChatCompletionParams);

    const raw = JSON.parse(completion.choices[0].message?.content || '{}');
    const result = {
      verdict: typeof raw.verdict === 'string' ? raw.verdict : 'Unable to determine',
      riskLevel: toRiskLevel(raw.riskLevel),
      whyThisMatters: typeof raw.whyThisMatters === 'string' && raw.whyThisMatters.trim()
        ? raw.whyThisMatters.trim().slice(0, 400)
        : null,
      manipulationProfile: {
        urgency: Number(raw.manipulationProfile?.urgency) || 0,
        authority: Number(raw.manipulationProfile?.authority) || 0,
        fear: Number(raw.manipulationProfile?.fear) || 0,
        isolation: Number(raw.manipulationProfile?.isolation) || 0,
        reward: Number(raw.manipulationProfile?.reward) || 0,
      },
      nextStep: typeof raw.nextStep === 'string' ? raw.nextStep : 'When in doubt, contact the organization directly using a number or address you already know and trust.',
    };

    const identity = await getIdentity(true);
    const checkId = await recordCheck({
      userId: identity.userId,
      sessionId: identity.sessionId,
      inputType: inputType === 'photo' ? 'photo' : 'text',
      messageText: trimmedMessage,
      verdict: result.verdict,
      riskLevel: result.riskLevel,
      whyThisMatters: result.whyThisMatters,
      tactics: result.manipulationProfile,
      nextStep: result.nextStep,
    });

    await logUsageEvent({ 
      userId: identity.userId, 
      sessionId: identity.sessionId, 
      eventType: 'analyze_run', 
      metadata: { riskLevel: result.riskLevel } 
    });

    return NextResponse.json({ ...result, checkId });

  } catch (error) {
    console.error("Analyzer Error:", error);
    return NextResponse.json({ error: "The analyzer encountered an error. Please try again." }, { status: 500 });
  }
}
