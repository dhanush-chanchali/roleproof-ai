import { NextResponse } from "next/server";
import { z } from "zod";
import { draftBullets, factCheck, interviewQuestions } from "@/lib/achievements";
import { activeProvider, callJSON } from "@/lib/llm";
import { logAgentRun } from "@/lib/server/agent-log";
import { rateLimit } from "@/lib/server/security";
import { handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";

const Project = z.object({ name: z.string().min(1).max(120), description: z.string().max(1000), bullets: z.array(z.string().max(600)).max(12), tech: z.array(z.string().max(60)).max(30) });
const Body = z.object({ step: z.enum(["questions", "bullets"]), project: Project, answers: z.record(z.string(), z.string().max(1200)).optional().default({}), useAi: z.boolean().optional() });
const LlmBullets = z.object({ bullets: z.array(z.object({ original: z.string().max(600), improved: z.string().min(10).max(320) })).min(1).max(4) });

/**
 * POST /api/achievement-discovery/interview
 * step=questions → project-specific interview questions for what the resume leaves out.
 * step=bullets   → truthful bullets from confirmed answers. LLM output (optional) is fact-checked; anything
 *                  that introduces a number, skill or claim the candidate didn't state is dropped.
 */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`ach:${u.id}`, 30, 60_000).ok) return NextResponse.json({ ok: false, error: "Slow down a little — try again in a minute." }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const { project, answers } = b.data;
  if (b.data.step === "questions") return NextResponse.json({ ok: true, questions: interviewQuestions(project) });

  const t0 = Date.now();
  const sources = [project.name, project.description, ...project.bullets, project.tech.join(", "), ...Object.values(answers)];
  const offline = draftBullets(project, answers);
  let bullets = offline.map((x) => ({ ...x, source: "offline" as const }));
  let source: "llm" | "offline" = "offline";
  let rejected = 0;
  if (b.data.useAi && activeProvider()) {
    try {
      const out = await callJSON(
        LlmBullets,
        "You are the Achievement Elicitation Agent. Rewrite resume bullets for ONE project using ONLY facts in the candidate's original bullets and interview answers. NEVER add numbers, metrics, user counts, revenue, team size, technologies or achievements that are not stated. Action verb first, one line each, past tense, no first person. Return JSON {bullets:[{original, improved}]} where original is the exact original bullet being replaced, or \"\" for a new bullet.",
        JSON.stringify({ project, answers }),
      );
      const safe = out.bullets.filter((x) => factCheck(x.improved, sources).length === 0);
      rejected = out.bullets.length - safe.length;
      if (safe.length) {
        bullets = safe.map((x) => ({ original: project.bullets.includes(x.original) ? x.original : "", improved: x.improved, facts: [], source: "offline" as const }));
        source = "llm";
      }
    } catch {
      /* deterministic drafts stand */
    }
  }
  await logAgentRun(u.id, "achievement-elicitation", t0, source, true, `${project.name}: ${bullets.length} bullets${rejected ? `, ${rejected} rejected by fact check` : ""}`);
  return NextResponse.json({ ok: true, source, rejected, bullets: bullets.map(({ original, improved, facts }) => ({ original, improved, facts })) });
});
