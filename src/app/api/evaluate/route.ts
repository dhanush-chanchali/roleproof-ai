import { z } from "zod";
import { DefenseQuestionSchema } from "@/lib/schemas";
import { runEvaluateAgent } from "@/lib/agents/defense";
import { activeProvider } from "@/lib/llm";

export const runtime = "nodejs";
const Body = z.object({ question: DefenseQuestionSchema, answer: z.string().trim().min(1, "Write an answer first.").max(5000), demoMode: z.boolean().default(false) });

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const r = await runEvaluateAgent(p.data.question, p.data.answer, { useLLM: !p.data.demoMode && !!activeProvider() });
  return Response.json({ evaluation: r.data, source: r.source });
}
