import { NextResponse } from "next/server";
import { companyById } from "@/data/companies";
import { fetchBoard, queryTokens, relevance } from "@/lib/server/jobs";
import { analyzePostings } from "@/lib/jobs/analyze";
import { handle, requireUser } from "@/lib/server/session";
import { logAgentRun } from "@/lib/server/agent-log";
import type { AtsRef, CompanyInfo } from "@/lib/jobs/types";
export const dynamic = "force-dynamic";

function resolve(id: string, name: string | null): CompanyInfo | null {
  const dir = companyById(id);
  if (dir) return dir;
  const m = /^ats-(greenhouse|lever|ashby)-([a-z0-9-]{2,60})$/.exec(id);
  if (!m) return null;
  const ats: AtsRef = { provider: m[1] as AtsRef["provider"], token: m[2] };
  const nm = (name ?? m[2]).slice(0, 60);
  return { id, name: nm, industry: "Discovered via public job board", hq: "—", overview: "", careersUrl: "", ats, origin: "discovered" };
}

/** GET /api/companies/{id}/skills?role= — skill demand from the company's CURRENT public postings (never invented). */
export const GET = handle(async (req: Request, { params }: { params: { id: string } }) => {
  const u = await requireUser();
  const url = new URL(req.url);
  const role = (url.searchParams.get("role") ?? "").trim().slice(0, 80);
  const company = resolve(params.id, url.searchParams.get("name"));
  if (!company) return NextResponse.json({ ok: false, error: "Unknown company." }, { status: 404 });
  if (!company.ats)
    return NextResponse.json({ ok: true, live: false, company, reason: `${company.name} doesn't publish a public job-board feed we're permitted to read. Paste a few of their current job descriptions to analyse them, or open their careers page.` });
  const t0 = Date.now();
  try {
    const { jobs, sourceUrl } = await fetchBoard(company.ats, company.name);
    const tokens = queryTokens(role);
    const matched = tokens.length ? jobs.filter((j) => relevance(j, tokens) >= 3) : jobs;
    const sample = matched.slice(0, 60);
    const titles = Array.from(new Set(jobs.map((j) => j.title.replace(/\s*[,(–-].*$/, "")))).slice(0, 40);
    if (!sample.length)
      return NextResponse.json({ ok: true, live: true, company, empty: true, totalPostings: jobs.length, titles, reason: `${company.name} has ${jobs.length} open posting${jobs.length === 1 ? "" : "s"} right now, but none match “${role}”. Try one of their current titles.` });
    const profile = analyzePostings(company, role, sample.map((j) => ({ title: j.title, description: j.description, url: j.url, location: j.location, postedAt: j.postedAt })), { basis: "live", source: { name: `${company.name} public job board (${company.ats.provider})`, url: sourceUrl }, total: jobs.length });
    await logAgentRun(u.id, "company-intelligence", t0, "live", true, `${company.name}: ${sample.length} postings`);
    return NextResponse.json({ ok: true, live: true, company, profile, titles, jobs: sample.slice(0, 25) });
  } catch (e) {
    await logAgentRun(u.id, "company-intelligence", t0, "live", false, e instanceof Error ? e.message : "failed");
    return NextResponse.json({ ok: false, error: `Couldn't reach ${company.name}'s job board right now. Try again in a minute, or paste job descriptions instead.` }, { status: 502 });
  }
});
