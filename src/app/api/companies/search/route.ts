import { NextResponse } from "next/server";
import { COMPANIES, searchDirectory } from "@/data/companies";
import { discoverBoard } from "@/lib/server/jobs";
import { handle, requireUser } from "@/lib/server/session";
import type { CompanyInfo } from "@/lib/jobs/types";
export const dynamic = "force-dynamic";

/** GET /api/companies/search?q= — curated directory first; otherwise try to discover the company's public job board. */
export const GET = handle(async (req: Request) => {
  await requireUser();
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  const dir = searchDirectory(q);
  if (!q || dir.length) return NextResponse.json({ ok: true, companies: q ? dir : COMPANIES, discovered: false });
  const base = q.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const slugs = Array.from(new Set([base.replace(/\s+/g, ""), base.replace(/\s+/g, "-"), base.split(" ")[0]])).filter((s) => s.length >= 2).slice(0, 3);
  const ats = await discoverBoard(slugs);
  if (!ats) return NextResponse.json({ ok: true, companies: [], discovered: false });
  const name = q.replace(/\b\w/g, (c) => c.toUpperCase());
  const c: CompanyInfo = { id: `ats-${ats.provider}-${ats.token}`, name, industry: "Discovered via public job board", hq: "—", overview: `Found ${name}'s public ${ats.provider} job board. Company details aren't curated yet.`, careersUrl: ats.provider === "greenhouse" ? `https://boards.greenhouse.io/${ats.token}` : ats.provider === "lever" ? `https://jobs.lever.co/${ats.token}` : `https://jobs.ashbyhq.com/${ats.token}`, ats, origin: "discovered" };
  return NextResponse.json({ ok: true, companies: [c], discovered: true });
});
