import OpenAI from "openai";
import type { ChatMessage, ChatCompletionOptions } from "@/types";

// ---------------------------------------------------------------------------
// Provider Configuration
// ---------------------------------------------------------------------------

interface AiProvider {
  name: string;
  available: boolean;
  client: OpenAI;
  defaultModel: string;
}

function buildProviders(): AiProvider[] {
  const providers: AiProvider[] = [];

  // Primary: Heroku AI (OpenAI-compatible)
  if (process.env.INFERENCE_URL && process.env.INFERENCE_KEY) {
    providers.push({
      name: "heroku",
      available: true,
      client: new OpenAI({
        baseURL: process.env.INFERENCE_URL,
        apiKey: process.env.INFERENCE_KEY,
      }),
      defaultModel: process.env.INFERENCE_MODEL ?? "claude-3-5-sonnet",
    });
  }

  // Secondary: OpenAI
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      name: "openai",
      available: true,
      client: new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      }),
      defaultModel: "gpt-4o-mini",
    });
  }

  // Tertiary: Anthropic (via OpenAI-compatible proxy or direct)
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      name: "anthropic",
      available: true,
      client: new OpenAI({
        baseURL: "https://api.anthropic.com/v1/",
        apiKey: process.env.ANTHROPIC_API_KEY,
        defaultHeaders: {
          "anthropic-version": "2023-06-01",
        },
      }),
      defaultModel: "claude-3-5-haiku-20241022",
    });
  }

  return providers;
}

let _providers: AiProvider[] | null = null;

function getProviders(): AiProvider[] {
  if (!_providers) {
    _providers = buildProviders();
  }
  return _providers;
}

// ---------------------------------------------------------------------------
// Chat Completion with Fallback
// ---------------------------------------------------------------------------

/**
 * Send a chat completion request, trying providers in priority order.
 * Returns the assistant's response text.
 */
export async function chatCompletion(
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<string> {
  const { temperature = 0.3, maxTokens = 1024, systemPrompt } = options;
  const providers = getProviders();

  if (providers.length === 0) {
    throw new Error(
      "No AI provider configured. Set INFERENCE_URL+INFERENCE_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY."
    );
  }

  const formattedMessages: OpenAI.ChatCompletionMessageParam[] = [];
  if (systemPrompt) {
    formattedMessages.push({ role: "system", content: systemPrompt });
  }
  for (const msg of messages) {
    formattedMessages.push({ role: msg.role, content: msg.content });
  }

  let lastError: Error | null = null;

  for (const provider of providers) {
    try {
      const model = options.model ?? provider.defaultModel;
      const response = await provider.client.chat.completions.create({
        model,
        messages: formattedMessages,
        temperature,
        max_tokens: maxTokens,
      });

      const content = response.choices?.[0]?.message?.content;
      if (content) return content;

      throw new Error(`Empty response from ${provider.name}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(
        `AI provider "${provider.name}" failed: ${lastError.message}. Trying next...`
      );
    }
  }

  throw new Error(
    `All AI providers failed. Last error: ${lastError?.message ?? "unknown"}`
  );
}

// ---------------------------------------------------------------------------
// Content Moderation
// ---------------------------------------------------------------------------

const MODERATION_PROMPT = `You are a content moderation system for a luxury goods marketplace.
Analyze the following text and respond with a JSON object:
{
  "safe": true/false,
  "reason": "brief reason if unsafe, null if safe"
}

Flag content that contains:
- Hate speech, harassment, or threats
- Explicit sexual content
- Scams or fraudulent patterns (e.g., "wire money directly", "too good to be true" pricing)
- Prohibited items (weapons, drugs, counterfeit goods)
- Spam or repetitive promotional content

Do NOT flag:
- Normal product descriptions
- Price negotiations
- Friendly conversation
- Luxury brand names (they are expected on this platform)

Respond ONLY with the JSON object, no other text.`;

/**
 * Run AI-based content moderation on text.
 * Returns { safe, reason } indicating if content is appropriate.
 */
export async function moderate(
  text: string
): Promise<{ safe: boolean; reason: string | null }> {
  try {
    const result = await chatCompletion(
      [{ role: "user", content: text }],
      {
        systemPrompt: MODERATION_PROMPT,
        temperature: 0.1,
        maxTokens: 200,
      }
    );

    const parsed = JSON.parse(result);
    return {
      safe: Boolean(parsed.safe),
      reason: parsed.reason ?? null,
    };
  } catch (err) {
    // If AI moderation fails, log and allow (fail open for availability)
    console.error("AI moderation failed:", err);
    return { safe: true, reason: null };
  }
}
