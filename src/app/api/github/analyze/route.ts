import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, requireUser } from "@/lib/server/session";
import { analyzeRepos, snapshotFor } from "@/lib/server/github";
import { rateLimit } from "@/lib/server/security";
import { parseBody } from "@/lib/server/users";
import { logAgentRun } from "@/lib/server/agent-log";
import type { GithubAnalyzeResult } from "@/lib/github/types";
export const dynamic = "force-dynamic";

const Body = z.object({ user: z.string().regex(/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i, "Invalid username"), repos: z.array(z.string().regex(/^[\w.-]{1,100}$/)).min(1, "Pick at least one repository.").max(8, "Pick up to 8 repositories.") });

/** POST /api/github/analyze — inspect selected repositories (languages, frameworks, structure, docs, tests, contribution share). */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`ghan:${u.id}`, 10, 60_000).ok) return NextResponse.json({ ok: false, error: "Slow down a little — try again in a minute." }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const t0 = Date.now();
  const snapFirst = snapshotFor(b.data.user);
  if (snapFirst) {
    await logAgentRun(u.id, "github-intelligence", t0, "cache", true, "sample profile");
    const out: GithubAnalyzeResult = { ok: true, user: b.data.user, authenticated: false, snapshot: true, notice: "Sample candidate — this is bundled, fictional repository data, not a live GitHub account.", repos: snapFirst.filter((x) => b.data.repos.includes(x.name)), rateRemaining: null, analysedAt: new Date().toISOString() };
    return NextResponse.json(out);
  }
  try {
    const r = await analyzeRepos(b.data.user, b.data.repos, process.env.GITHUB_TOKEN ?? null);
    if (!r.repos.length) throw new Error("none");
    await logAgentRun(u.id, "github-intelligence", t0, "live", true, `${r.repos.length} repos`);
    const out: GithubAnalyzeResult = { ok: true, user: b.data.user, authenticated: false, snapshot: false, notice: "", repos: r.repos, rateRemaining: r.remaining, analysedAt: new Date().toISOString() };
    return NextResponse.json(out);
  } catch {
    const snap = snapshotFor(b.data.user);
    await logAgentRun(u.id, "github-intelligence", t0, snap ? "cache" : "live", !!snap, "fallback");
    if (snap) {
      const out: GithubAnalyzeResult = { ok: true, user: b.data.user, authenticated: false, snapshot: true, notice: "GitHub is rate-limiting or unreachable, so this is a saved snapshot of the sample profile.", repos: snap.filter((x) => b.data.repos.includes(x.name)), rateRemaining: 0, analysedAt: new Date().toISOString() };
      return NextResponse.json(out);
    }
    return NextResponse.json({ ok: false, error: "GitHub didn't return these repositories (rate limit or network). Try again in a few minutes." }, { status: 502 });
  }
});
