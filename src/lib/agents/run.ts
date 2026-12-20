import { activeProvider, callJSON } from "../llm";
import type { ZodType } from "zod";

export type AgentCtx = { useLLM: boolean };
export type AgentOut<T> = { data: T; source: "llm" | "offline" };

/** Try the LLM, validate, post-process; on any failure use the deterministic fallback. */
export async function withFallback<T>(
  ctx: AgentCtx,
  llm: { schema: ZodType<T>; system: string; user: string; post?: (t: T) => T } | null,
  fallback: () => T,
): Promise<AgentOut<T>> {
  if (ctx.useLLM && llm && activeProvider()) {
    try {
      const out = await callJSON(llm.schema, llm.system, llm.user);
      return { data: llm.post ? llm.post(out) : out, source: "llm" };
    } catch (e) {
      console.warn("[agent] LLM failed, using offline analyzer:", e instanceof Error ? e.message : e);
    }
  }
  return { data: fallback(), source: "offline" };
}
