import { MOCK_GITHUB } from "@/data/github";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = new URL(req.url).searchParams.get("user")?.trim().replace(/^@/, "") ?? "";
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(user)) return Response.json({ ok: false, message: "That doesn't look like a valid GitHub username." });
  const mock = MOCK_GITHUB[user.toLowerCase()];
  const demo = new URL(req.url).searchParams.get("demo") === "1";
  if (demo && mock) return Response.json({ ok: true, repos: mock.length, snapshot: true });
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(`https://api.github.com/users/${user}`, { headers: { "user-agent": "skillproof-demo" }, signal: ctrl.signal, cache: "no-store" });
    clearTimeout(t);
    if (r.status === 404) return Response.json({ ok: false, message: `No GitHub user called “${user}”. Check the spelling, or skip this step.` });
    if (!r.ok) return mock ? Response.json({ ok: true, repos: mock.length, snapshot: true }) : Response.json({ ok: false, message: "GitHub is rate-limiting right now. You can continue — we'll try again during the run." });
    const j = (await r.json()) as { public_repos: number; name: string | null };
    return Response.json({ ok: true, repos: j.public_repos, name: j.name });
  } catch {
    return mock ? Response.json({ ok: true, repos: mock.length, snapshot: true }) : Response.json({ ok: false, message: "Couldn't reach GitHub. You can continue — we'll try again during the run." });
  }
}
