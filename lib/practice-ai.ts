// Provider switch for the Practice Studio features (scenario generator,
// scammer chat, and debrief). Controlled by AI_PROVIDER in .env.local:
//   AI_PROVIDER=groq    (default if unset) — original Groq/Llama setup
//   AI_PROVIDER=claude  — routes these 3 features through the Claude API
//     using the $ balance loaded there, instead of Groq
//
// The message analyzer (app/api/analyze/route.ts) is NOT affected by this
// setting — it always uses Groq, since its usage volume is far below any
// limit and there was no reason to touch it.
//
// To switch back to Groq at any time: change AI_PROVIDER back to "groq"
// (or delete the line) in .env.local and redeploy. No code needs to change.

import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

export type PracticeAIProvider = "groq" | "claude";

export function getPracticeAIProvider(): PracticeAIProvider {
  const raw = (process.env.AI_PROVIDER || "groq").trim().toLowerCase();
  return raw === "claude" ? "claude" : "groq";
}

// Groq client (OpenAI-compatible), reused by all 3 Groq-mode calls.
export const groqClient = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

// Claude client, only constructed when actually needed (avoids requiring
// ANTHROPIC_API_KEY to be set at all when running in Groq mode).
//
// ANTHROPIC_WORKSPACE_ID: only needed if the API key is an "unscoped"
// (multi-workspace / organization-level) key rather than one created
// already bound to a single workspace. Anthropic rejects unscoped keys
// with a 400 unless this header names which workspace to bill/run against.
// Safe to leave unset if the key is already workspace-scoped — the header
// is simply omitted in that case.
let _anthropicClient: Anthropic | null = null;
export function getAnthropicClient(): Anthropic {
  if (!_anthropicClient) {
    const workspaceId = process.env.ANTHROPIC_WORKSPACE_ID;
    _anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      defaultHeaders: workspaceId ? { "anthropic-workspace-id": workspaceId } : undefined,
    });
  }
  return _anthropicClient;
}

// Model names, one place to change them later.
export const GROQ_CHAT_MODEL = "openai/gpt-oss-20b";
export const CLAUDE_CHAT_MODEL = "claude-haiku-4-5";

/**
 * Runs a plain (non-JSON) chat completion through whichever provider is
 * active, and returns the reply text. Used by the scammer role-play chat.
 */
export async function runPlainChat(params: {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
}): Promise<string> {
  const provider = getPracticeAIProvider();

  if (provider === "claude") {
    const client = getAnthropicClient();
    const response = await client.messages.create({
      model: CLAUDE_CHAT_MODEL,
      max_tokens: 300,
      system: params.system,
      messages: params.messages,
    });
    const textBlock = response.content.find((b) => b.type === "text");
    return textBlock && textBlock.type === "text" ? textBlock.text : "No response generated.";
  }

  // Groq path (original behavior)
  const completion = await groqClient.chat.completions.create({
    model: GROQ_CHAT_MODEL,
    reasoning_format: "hidden",
    messages: [{ role: "system", content: params.system }, ...params.messages],
  } as GroqChatCompletionParams);
  return completion.choices[0].message?.content || "No response generated.";
}

/**
 * Runs a chat completion that must return a single JSON object, through
 * whichever provider is active, and returns the parsed object. Used by the
 * scenario generator and the debrief.
 *
 * On Claude, JSON-only output isn't a response_format flag like OpenAI/Groq
 * — it's done by forcing a single tool call with a matching input schema
 * (Claude's documented way to get guaranteed-structured output) and reading
 * the tool call's input back out.
 */
export async function runJsonChat(params: {
  system: string;
  userContent: string;
  jsonSchema: Record<string, unknown>;
  temperature?: number;
  // Ceiling for the model's JSON response. The debrief's replay array grows
  // with conversation length (one entry per message), so callers with
  // potentially long output should pass a higher value than the default —
  // a truncated tool call previously produced malformed JSON that crashed
  // the debrief screen on render (missing `replay` -> `.filter` on
  // undefined). Default kept modest since most callers (e.g. the scenario
  // generator) return small, fixed-shape objects.
  maxTokens?: number;
}): Promise<Record<string, unknown>> {
  const provider = getPracticeAIProvider();

  if (provider === "claude") {
    const client = getAnthropicClient();
    const response = await client.messages.create({
      model: CLAUDE_CHAT_MODEL,
      max_tokens: params.maxTokens ?? 1024,
      temperature: params.temperature,
      system: params.system,
      messages: [{ role: "user", content: params.userContent }],
      tools: [
        {
          name: "return_result",
          description: "Return the result as structured data matching the given schema.",
          input_schema: {
            type: "object",
            properties: params.jsonSchema,
            required: Object.keys(params.jsonSchema),
          },
        },
      ],
      tool_choice: { type: "tool", name: "return_result" },
    });
    // If Claude hit the token ceiling mid tool-call, the JSON it was
    // building got cut off. The SDK still hands back a tool_use block in
    // that case, but its `input` can be missing required fields (e.g. a
    // dropped `replay` array), which used to reach the client as a
    // "successful" response with a shape the UI couldn't render. Fail
    // loudly here instead, so the caller's try/catch turns it into a
    // proper error response the UI already knows how to show.
    if (response.stop_reason === "max_tokens") {
      throw new Error("Claude response was truncated before completing (hit max_tokens).");
    }
    const toolBlock = response.content.find((b) => b.type === "tool_use");
    if (toolBlock && toolBlock.type === "tool_use") {
      return toolBlock.input as Record<string, unknown>;
    }
    return {};
  }

  // Groq path (original behavior)
  const completion = await groqClient.chat.completions.create({
    model: GROQ_CHAT_MODEL,
    messages: [
      { role: "system", content: params.system },
      { role: "user", content: params.userContent },
    ],
    response_format: { type: "json_object" },
    reasoning_format: "hidden",
    temperature: params.temperature,
  } as GroqChatCompletionParams);
  return JSON.parse(completion.choices[0].message?.content || "{}");
}

type GroqChatCompletionParams = OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & {
  reasoning_format?: "hidden" | "parsed" | "raw";
};
