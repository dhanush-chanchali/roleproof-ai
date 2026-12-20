import { NextResponse } from "next/server";
import { z } from "zod";
import { recommendChallenges } from "@/lib/simulation/generate";
import { handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";
import { RequirementSchema } from "@/lib/schemas";

const Body = z.object({
  role: z.string().max(120),
  company: z.string().max(120).optional().default(""),
  seniority: z.enum(["intern", "entry", "junior", "mid", "senior"]).default("entry"),
  requirements: z.array(RequirementSchema).max(40),
  experienceYears: z.number().min(0).max(40).default(0),
});

/** POST /api/simulation/generate — ranked, job-derived challenges for a requirement set (no candidate data needed). */
export const POST = handle(async (req: Request) => {
  await requireUser();
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const recs = recommendChallenges({ role: b.data.role, company: b.data.company, seniority: b.data.seniority, requirements: b.data.requirements, responsibilities: [] }, null, b.data.experienceYears);
  return NextResponse.json({ ok: true, challenges: recs.map((r) => ({ id: r.template.id, title: r.template.title, category: r.template.category, difficulty: r.difficulty, reason: r.reason, skills: r.targetSkills })) });
});
