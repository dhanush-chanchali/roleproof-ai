import { MOCK_GITHUB, type MockRepo } from "@/data/github";
import type { ProofOfWork } from "../schemas";
import { portfolioToEvidence, repoToEvidence, techsnapToEvidence } from "../fallback/proof";

type Opts = { githubUser: string; portfolioText: string; techsnapIds: string[]; offline: boolean };

async function gh<T>(url: string, accept = "application/vnd.github+json"): Promise<{ status: number; data: T | null; text?: string }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(url, { headers: { accept, "user-agent": "skillproof-demo" }, signal: ctrl.signal, cache: "no-store" });
    if (!r.ok) return { status: r.status, data: null };
    if (accept.includes("raw")) return { status: r.status, data: null, text: await r.text() };
    return { status: r.status, data: (await r.json()) as T };
  } finally {
    clearTimeout(t);
  }
}

type ApiRepo = { name: string; description: string | null; stargazers_count: number; pushed_at: string; topics?: string[]; fork: boolean; language: string | null };

async function fetchRepos(user: string): Promise<{ repos: MockRepo[] | null; status: number }> {
  const list = await gh<ApiRepo[]>(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=12`);
  if (!list.data) return { repos: null, status: list.status };
  const own = list.data.filter((r) => !r.fork).slice(0, 6);
  const repos = await Promise.all(
    own.map(async (r) => {
      const [langs, readme] = await Promise.all([
        gh<Record<string, number>>(`https://api.github.com/repos/${user}/${r.name}/languages`).catch(() => ({ data: null })),
        gh<null>(`https://api.github.com/repos/${user}/${r.name}/readme`, "application/vnd.github.raw").catch(() => ({ text: "" })),
      ]);
      return {
        name: r.name,
        description: r.description ?? "",
        languages: langs.data ? Object.keys(langs.data).slice(0, 4) : r.language ? [r.language] : [],
        topics: r.topics ?? [],
        stars: r.stargazers_count,
        lastCommit: r.pushed_at.slice(0, 10),
        readme: ("text" in readme ? readme.text ?? "" : "").replace(/[#*`>\[\]()!_-]+/g, " ").replace(/\s+/g, " ").slice(0, 1200),
      };
    }),
  );
  return { repos, status: 200 };
}

/** Proof-of-Work Intelligence Agent: GitHub repos + portfolio + Techsnap evidence → skill-mapped evidence. */
export async function runProofAgent(o: Opts): Promise<{ data: ProofOfWork; source: "llm" | "offline" }> {
  const user = o.githubUser.trim().replace(/^@|^https?:\/\/github\.com\//, "").replace(/\/.*$/, "");
  let repos: MockRepo[] = [];
  let notice = "";
  if (user) {
    const mock = MOCK_GITHUB[user.toLowerCase()];
    // Sample candidates are fictional: their handles always resolve to the bundled sample data, never to
    // whichever real GitHub account happens to share the name.
    if (mock) repos = mock;
    else {
      try {
        const res = await fetchRepos(user);
        if (res.repos) repos = res.repos;
        else if (mock) {
          repos = mock;
          notice = "GitHub is rate-limiting us right now, so we're showing a saved snapshot of this profile.";
        } else if (res.status === 404) notice = `We couldn't find a GitHub user called “${user}”. Check the spelling — you can still continue without it.`;
        else notice = "GitHub didn't respond, so repo evidence was skipped this time.";
      } catch {
        if (mock) {
          repos = mock;
          notice = "GitHub is unreachable, so we're showing a saved snapshot of this profile.";
        } else notice = "GitHub is unreachable right now, so repo evidence was skipped.";
      }
    }
  }
  const items = [...repos.map((r) => repoToEvidence(user, r)), ...portfolioToEvidence(o.portfolioText), ...techsnapToEvidence(o.techsnapIds)];
  return { data: { items, notice }, source: "offline" };
}
