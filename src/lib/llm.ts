/**
 * Server-only, provider-agnostic LLM wrapper.
 * Uses LLM_PROVIDER if set, else whichever key is configured: ANTHROPIC_API_KEY (default) → OPENAI_API_KEY → GEMINI_API_KEY.
 * Every call returns strict JSON validated with zod, retries once on invalid output, and times out after 45s.
 */
import Anthropic from "@anthropic-ai/sdk";
import type { ZodType } from "zod";

export type Provider = "anthropic" | "openai" | "gemini";
const TIMEOUT_MS = 45_000;

export function activeProvider(): Provider | null {
  if (typeof window !== "undefined") return null; // never in the browser
  // Explicit choice wins. "anthropic" also covers an `ant auth login` profile, which the SDK reads on its own.
  const forced = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (forced === "offline") return null;
  if (forced === "anthropic" || forced === "openai" || forced === "gemini") return forced;
  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return null;
}

export class LLMError extends Error {}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.search(/[[{]/);
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (start < 0 || end < start) throw new LLMError("No JSON object in model output");
  return JSON.parse(cleaned.slice(start, end + 1));
}

let anthropic: Anthropic | null = null;

async function callAnthropic(system: string, user: string): Promise<string> {
  anthropic ??= new Anthropic({ maxRetries: 0, timeout: TIMEOUT_MS });
  const res = await anthropic.beta.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "low" },
    // If the primary model declines, the API re-runs the request on a fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: user }],
  });
  if (res.stop_reason === "refusal") throw new LLMError("Model declined the request");
  return res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
}

async function callOpenAI(system: string, user: string, signal: AbortSignal): Promise<string> {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!r.ok) throw new LLMError(`OpenAI ${r.status}`);
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
  return j.choices?.[0]?.message?.content ?? "";
}

async function callGemini(system: string, user: string, signal: AbortSignal): Promise<string> {
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    signal,
    headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });
  if (!r.ok) throw new LLMError(`Gemini ${r.status}`);
  const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}

async function raw(provider: Provider, system: string, user: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    if (provider === "anthropic") return await Promise.race([callAnthropic(system, user), new Promise<never>((_, rej) => ctrl.signal.addEventListener("abort", () => rej(new LLMError("Timed out"))))]);
    if (provider === "openai") return await callOpenAI(system, user, ctrl.signal);
    return await callGemini(system, user, ctrl.signal);
  } finally {
    clearTimeout(timer);
  }
}

const JSON_RULES = "Respond with a single JSON object only — no prose, no markdown fences. Never invent facts about the candidate.";

/** Call the configured model and return zod-validated JSON. Throws LLMError when no provider or output stays invalid. */
export async function callJSON<T>(schema: ZodType<T>, system: string, user: string): Promise<T> {
  const provider = activeProvider();
  if (!provider) throw new LLMError("No LLM key configured");
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt = attempt === 0 ? user : `${user}\n\nYour previous reply was invalid (${lastErr.slice(0, 400)}). Return corrected JSON that matches the schema exactly.`;
    const text = await raw(provider, `${system}\n\n${JSON_RULES}`, prompt);
    try {
      const parsed = schema.safeParse(extractJson(text));
      if (parsed.success) return parsed.data;
      lastErr = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      lastErr = e instanceof Error ? e.message : "parse error";
    }
  }
  throw new LLMError(`Invalid model output after retry: ${lastErr}`);
}
