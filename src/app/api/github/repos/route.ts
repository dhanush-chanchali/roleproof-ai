import { NextResponse } from "next/server";
import { handle, requireUser } from "@/lib/server/session";
import { GithubError, listRepos } from "@/lib/server/github";
import { rateLimit } from "@/lib/server/security";
import { MOCK_GITHUB } from "@/data/github";
export const dynamic = "force-dynamic";

/** GET /api/github/repos?user= — list a user's public repositories to choose from. */
export const GET = handle(async (req: Request) => {
  const u = await requireUser();
  const url = new URL(req.url);
  const user = (url.searchParams.get("user") ?? "").trim().replace(/^@|^https?:\/\/github\.com\//, "").replace(/\/.*$/, "");
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(user)) return NextResponse.json({ ok: false, error: "Enter a valid GitHub username." }, { status: 400 });
  if (!rateLimit(`ghlist:${u.id}`, 20, 60_000).ok) return NextResponse.json({ ok: false, error: "Slow down a little — try again in a minute." }, { status: 429 });
  const token = process.env.GITHUB_TOKEN ?? null;
  const mock = MOCK_GITHUB[user.toLowerCase()];
  const sample = () => NextResponse.json({ ok: true, user, snapshot: true, sample: true, authenticated: false, rateRemaining: null, repos: (mock ?? []).map((m) => ({ name: m.name, description: m.description, private: false, fork: false, stars: m.stars, pushedAt: m.lastCommit, language: m.languages[0] ?? null, url: `https://github.com/${user}/${m.name}` })) });
  // Fictional sample handles never hit the live API (a real account may share the name).
  if (mock) return sample();
  try {
    const r = await listRepos(user, token, false);
    return NextResponse.json({ ok: true, user, repos: r.repos, authenticated: false, rateRemaining: r.remaining, snapshot: false });
  } catch (e) {
    if (e instanceof GithubError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
    return NextResponse.json({ ok: false, error: "Couldn't reach GitHub. Check your connection and try again." }, { status: 502 });
  }
});
