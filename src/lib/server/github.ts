import "server-only";
/**
 * GitHub Intelligence Agent. Uses the signed-in user's GitHub OAuth token only if they connected it
 * (private repos only with the `repo` scope they explicitly granted); otherwise GITHUB_TOKEN or anonymous public API.
 */
import { MOCK_GITHUB } from "@/data/github";
import type { GithubAnalyzeResult, RepoAnalysis, RepoSummary } from "@/lib/github/types";
import { canonical, findSkills } from "@/lib/taxonomy";

const LANG: Record<string, string> = { "Jupyter Notebook": "Python", Dockerfile: "Docker", Shell: "Bash", SCSS: "CSS", Vue: "Vue.js", "C#": "C#" };
const IGNORE_LANG = new Set(["Makefile", "Procfile", "Batchfile", "PowerShell", "Roff", "Smarty", "Nix"]);

type GH = { token: string | null; remaining: number | null };
async function gh<T>(ctx: GH, path: string, raw = false): Promise<{ status: number; data: T | null; text: string }> {
  const headers: Record<string, string> = { "user-agent": "roleproof-ai", accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json", "x-github-api-version": "2022-11-28" };
  if (ctx.token) headers.authorization = `Bearer ${ctx.token}`;
  const r = await fetch(`https://api.github.com${path}`, { headers, signal: AbortSignal.timeout(9000), cache: "no-store" });
  const rem = r.headers.get("x-ratelimit-remaining");
  if (rem) ctx.remaining = Number(rem);
  if (!r.ok) return { status: r.status, data: null, text: "" };
  if (raw) return { status: r.status, data: null, text: await r.text() };
  return { status: r.status, data: (await r.json()) as T, text: "" };
}

export class GithubError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type ApiRepo = { name: string; description: string | null; private: boolean; fork: boolean; stargazers_count: number; forks_count: number; pushed_at: string; created_at: string; language: string | null; html_url: string; topics?: string[]; license?: { spdx_id?: string } | null; owner: { login: string } };

export async function listRepos(user: string, token: string | null, includePrivate: boolean): Promise<{ repos: RepoSummary[]; remaining: number | null }> {
  const ctx: GH = { token, remaining: null };
  const path = includePrivate && token ? `/user/repos?per_page=60&sort=pushed&affiliation=owner` : `/users/${encodeURIComponent(user)}/repos?per_page=60&sort=pushed`;
  const res = await gh<ApiRepo[]>(ctx, path);
  if (res.status === 404) throw new GithubError(404, `No GitHub user called “${user}”.`);
  if (res.status === 403 || res.status === 429) throw new GithubError(429, "GitHub's API rate limit was reached. Try again later, or connect GitHub for a higher limit.");
  if (!res.data) throw new GithubError(502, "GitHub didn't respond. Try again in a moment.");
  return {
    remaining: ctx.remaining,
    repos: res.data.map((r) => ({ name: r.name, description: r.description ?? "", private: r.private, fork: r.fork, stars: r.stargazers_count, pushedAt: r.pushed_at, language: r.language, url: r.html_url })),
  };
}

function frameworksFrom(manifest: string, file: string): string[] {
  let text = "";
  if (file === "package.json") {
    try {
      const j = JSON.parse(manifest) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      text = Object.keys({ ...j.dependencies, ...j.devDependencies }).map((d) => d.replace(/^@[^/]+\//, "").replace(/[-_.]/g, " ")).join(", ");
    } catch {
      return [];
    }
  } else text = manifest.replace(/[=<>~^!].*$/gm, "").replace(/[-_]/g, " ");
  return Array.from(new Set(findSkills(text).map((h) => h.skill.name)));
}

export async function analyzeRepos(owner: string, names: string[], token: string | null): Promise<{ repos: RepoAnalysis[]; remaining: number | null }> {
  const ctx: GH = { token, remaining: null };
  const repos = await Promise.all(
    names.slice(0, 8).map(async (name): Promise<RepoAnalysis | null> => {
      const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
      const meta = await gh<ApiRepo>(ctx, base);
      if (!meta.data) return null;
      const r = meta.data;
      const [langs, root, readme, contrib] = await Promise.all([
        gh<Record<string, number>>(ctx, `${base}/languages`),
        gh<{ name: string; type: string }[]>(ctx, `${base}/contents/`),
        gh<null>(ctx, `${base}/readme`, true),
        gh<{ login: string; contributions: number }[]>(ctx, `${base}/contributors?per_page=30`),
      ]);
      const files = (root.data ?? []).map((f) => f.name);
      const lower = files.map((f) => f.toLowerCase());
      const manifestName = ["package.json", "requirements.txt", "pyproject.toml", "pom.xml", "build.gradle", "go.mod", "Cargo.toml", "composer.json", "Gemfile"].find((m) => files.includes(m));
      const manifest = manifestName ? await gh<null>(ctx, `${base}/contents/${manifestName}`, true) : null;
      const total = Object.values(langs.data ?? {}).reduce((a, b) => a + b, 0) || 1;
      const languages = Object.entries(langs.data ?? {})
        .filter(([l]) => !IGNORE_LANG.has(l))
        .map(([l, b]) => ({ name: l, pct: Math.round((b / total) * 100) }))
        .filter((l) => l.pct > 0)
        .slice(0, 6);
      const frameworks = manifest?.text ? frameworksFrom(manifest.text, manifestName ?? "") : [];
      const rd = readme.text ?? "";
      const words = rd.split(/\s+/).filter(Boolean).length;
      const structure = {
        tests: lower.some((f) => /^(tests?|__tests__|spec|cypress|e2e)$/.test(f) || /\.(test|spec)\./.test(f)) || /jest|vitest|pytest|mocha|junit|testing library/i.test(manifest?.text ?? ""),
        ci: lower.includes(".github") || lower.includes(".gitlab-ci.yml") || lower.includes(".circleci"),
        docker: lower.some((f) => f === "dockerfile" || f.startsWith("docker-compose")),
        docs: lower.includes("docs") || words > 250,
        env: lower.includes(".env.example") || lower.includes(".env.sample"),
        srcDir: lower.some((f) => ["src", "app", "lib", "server", "client"].includes(f)),
        rootFiles: files.slice(0, 30),
      };
      const mine = (contrib.data ?? []).find((c) => c.login.toLowerCase() === owner.toLowerCase());
      const totalCommits = (contrib.data ?? []).reduce((a, c) => a + c.contributions, 0);
      const contribution = contrib.data ? { yourCommits: mine?.contributions ?? 0, totalCommits, share: totalCommits ? Math.round(((mine?.contributions ?? 0) / totalCommits) * 100) : null, contributors: contrib.data.length } : null;
      const readmeText = rd.replace(/```[\s\S]*?```/g, " ").replace(/[#*`>\[\]()!_|-]+/g, " ").replace(/\s+/g, " ");
      const skills = new Set<string>(["Git", "GitHub"]);
      languages.forEach((l) => skills.add(canonical(LANG[l.name] ?? l.name)));
      frameworks.forEach((f) => skills.add(f));
      findSkills(`${r.description ?? ""} ${(r.topics ?? []).join(" ").replace(/-/g, " ")} ${readmeText.slice(0, 4000)}`).forEach((h) => !["Professional"].includes(h.skill.category) && skills.add(h.skill.name));
      if (structure.tests) skills.add("Testing");
      if (structure.docker) skills.add("Docker");
      if (structure.ci) skills.add("CI/CD");
      const signals: string[] = [];
      const cautions: string[] = [];
      if (structure.tests) signals.push("Has automated tests");
      if (structure.ci) signals.push("CI workflow configured");
      if (structure.docker) signals.push("Containerised (Docker)");
      if (words > 150) signals.push(`Documented README (${words} words)`);
      if (/npm (run|install|i)\b|pip install|yarn |pnpm |docker (run|compose)|getting started|setup|installation/i.test(rd)) signals.push("Setup instructions");
      if (/https?:\/\/\S+\.(vercel\.app|netlify\.app|herokuapp\.com|onrender\.com|github\.io)|live demo|demo:/i.test(rd)) signals.push("Live demo linked");
      if (r.fork) cautions.push("This is a fork — code may not be yours.");
      if (contribution && contribution.share !== null && contribution.share < 50 && contribution.contributors > 1) cautions.push(`You authored ${contribution.share}% of commits — shared project.`);
      if (!rd) cautions.push("No README — reviewers can't tell what it does.");
      if (Date.now() - Date.parse(r.pushed_at) > 365 * 86_400_000) cautions.push("No activity in over a year.");
      const quality = Math.min(100, 20 + (structure.tests ? 20 : 0) + (structure.ci ? 12 : 0) + (structure.docker ? 8 : 0) + Math.min(20, Math.round(words / 25)) + (signals.includes("Setup instructions") ? 10 : 0) + (signals.includes("Live demo linked") ? 10 : 0));
      return {
        name: r.name, url: r.html_url, description: r.description ?? "", private: r.private, stars: r.stargazers_count, forks: r.forks_count, pushedAt: r.pushed_at, createdAt: r.created_at,
        license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : null, topics: r.topics ?? [], languages, frameworks, manifests: manifestName ? [manifestName] : [],
        structure, readme: { present: !!rd, words, headings: (rd.match(/^#{1,3} /gm) ?? []).length, setup: signals.includes("Setup instructions"), demo: signals.includes("Live demo linked"), excerpt: readmeText.trim().slice(0, 400) },
        contribution, skills: Array.from(skills), quality, signals, cautions,
      };
    }),
  );
  return { repos: repos.filter((x): x is RepoAnalysis => !!x), remaining: ctx.remaining };
}

/** Saved snapshot for the sample candidates when GitHub is unreachable/rate-limited (clearly labelled). */
export function snapshotFor(user: string): RepoAnalysis[] | null {
  const mock = MOCK_GITHUB[user.toLowerCase()];
  if (!mock) return null;
  return mock.map((m) => {
    const skills = new Set<string>(["Git", "GitHub", ...m.languages.map((l) => canonical(LANG[l] ?? l))]);
    findSkills(`${m.description} ${m.topics.join(" ")} ${m.readme}`).forEach((h) => h.skill.category !== "Professional" && skills.add(h.skill.name));
    const words = m.readme.split(/\s+/).length;
    return {
      name: m.name, url: `https://github.com/${user}/${m.name}`, description: m.description, private: false, stars: m.stars, forks: 0, pushedAt: m.lastCommit, createdAt: m.lastCommit, license: null, topics: m.topics,
      languages: m.languages.map((l, i) => ({ name: l, pct: i === 0 ? 70 : Math.round(30 / Math.max(1, m.languages.length - 1)) })), frameworks: [], manifests: [],
      structure: { tests: /test|jest|pytest/i.test(m.readme), ci: false, docker: /docker/i.test(m.readme), docs: words > 60, env: false, srcDir: true, rootFiles: [] },
      readme: { present: true, words, headings: 0, setup: /install|run/i.test(m.readme), demo: false, excerpt: m.readme.slice(0, 400) },
      contribution: null, skills: Array.from(skills), quality: 40, signals: ["Saved snapshot"], cautions: ["Snapshot data — structure and contribution details unavailable."],
    };
  });
}

export type { GithubAnalyzeResult };
