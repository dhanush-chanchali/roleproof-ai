import { NextResponse } from "next/server";
import { z } from "zod";
import { searchJobs } from "@/lib/server/jobs";
import { handle, requireUser } from "@/lib/server/session";
import { rateLimit } from "@/lib/server/security";
import { logAgentRun } from "@/lib/server/agent-log";
import { searchDirectory } from "@/data/companies";
export const dynamic = "force-dynamic";

const Q = z.object({
  q: z.string().trim().min(2, "Type a role, skill or company to search.").max(80),
  location: z.string().trim().max(60).optional(),
  workplace: z.enum(["any", "remote", "hybrid", "onsite"]).optional(),
  employment: z.enum(["any", "internship", "full-time"]).optional(),
  level: z.enum(["any", "intern", "entry", "mid"]).optional(),
  company: z.string().trim().max(60).optional(),
});

/** Job Discovery Agent endpoint: GET /api/jobs/search?q=…&location=…&workplace=…&employment=…&level=…&company=… */
export const GET = handle(async (req: Request) => {
  const u = await requireUser();
  const rl = rateLimit(`jobs:${u.id}`, 30, 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: "You're searching very quickly — give it a few seconds." }, { status: 429 });
  const params = Object.fromEntries(new URL(req.url).searchParams.entries());
  const p = Q.safeParse(params);
  if (!p.success) return NextResponse.json({ ok: false, error: p.error.issues[0]?.message ?? "Invalid search." }, { status: 400 });
  const t0 = Date.now();
  // If a company with a public job board is named, include its own board too.
  const boards = p.data.company ? searchDirectory(p.data.company).filter((c) => c.ats).slice(0, 1).map((c) => ({ ats: c.ats!, name: c.name })) : [];
  const res = await searchJobs(p.data, boards);
  await logAgentRun(u.id, "job-discovery", t0, "live", res.providers.some((x) => x.ok), `${res.jobs.length} jobs`);
  return NextResponse.json(res);
});
