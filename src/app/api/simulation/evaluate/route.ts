import { NextResponse } from "next/server";
import { z } from "zod";
import { SIM_TEMPLATES } from "@/data/simulations";
import { evaluateSubmission } from "@/lib/simulation/evaluate";
import { callJSON, activeProvider } from "@/lib/llm";
import { handle, requireUser } from "@/lib/server/session";
import { rateLimit } from "@/lib/server/security";
import { parseBody } from "@/lib/server/users";
import { logAgentRun } from "@/lib/server/agent-log";

const Detail = z.object({ name: z.string().max(200), passed: z.boolean(), hidden: z.boolean(), detail: z.string().max(400).optional() });
const Body = z.object({
  templateId: z.string().max(80),
  code: z.string().max(20_000),
  notes: z.string().max(6_000),
  company: z.string().max(80).optional(),
  role: z.string().max(80).optional(),
  tests: z.object({ passed: z.number().int().min(0), total: z.number().int().min(0), hiddenPassed: z.number().int().min(0), hiddenTotal: z.number().int().min(0), edgePassed: z.number().int().min(0), edgeTotal: z.number().int().min(0), details: z.array(Detail).max(30), compileError: z.string().max(400).optional() }).nullable(),
  useAi: z.boolean().optional(),
});
const Feedback = z.object({ strengths: z.array(z.string().max(240)).max(5), improvements: z.array(z.string().max(240)).max(6) });

/** POST /api/simulation/evaluate — rubric + test-based scoring (deterministic), optional AI reviewer feedback. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`sim:${u.id}`, 20, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many submissions — wait a moment." }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const t = SIM_TEMPLATES.find((x) => x.id === b.data.templateId);
  if (!t) return NextResponse.json({ ok: false, error: "Unknown challenge." }, { status: 404 });
  const t0 = Date.now();
  const result = evaluateSubmission(t, b.data.code, b.data.notes, b.data.tests);
  // Optional AI reviewer: qualitative feedback only — the score stays deterministic and explainable.
  if (b.data.useAi && activeProvider()) {
    try {
      const fb = await callJSON(
        Feedback,
        "You are a senior engineer reviewing a candidate's short work-sample submission. Give specific, kind, actionable feedback grounded ONLY in the submission. Never invent facts about the candidate.",
        JSON.stringify({ challenge: { title: t.title, task: t.task, requirements: t.requirements, rubric: t.rubric.map((r) => r.label) }, submission: { code: b.data.code.slice(0, 8000), notes: b.data.notes.slice(0, 3000) }, testResults: b.data.tests, deterministicScore: result.score, schema: "{strengths: string[], improvements: string[]}" }),
      );
      result.strengths = fb.strengths.length ? fb.strengths : result.strengths;
      result.improvements = fb.improvements.length ? fb.improvements : result.improvements;
      result.source = "llm";
    } catch {
      /* keep deterministic feedback */
    }
  }
  await logAgentRun(u.id, "work-simulation", t0, result.source === "llm" ? "llm" : "offline", true, `${t.id}: ${result.score}`);
  return NextResponse.json({ ok: true, result });
});
