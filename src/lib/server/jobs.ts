import "server-only";
/**
 * Job Discovery Agent — provider-based, permitted sources only.
 * Keyless public APIs: Arbeitnow, Remote OK, Jobicy. Company job boards: Greenhouse, Lever, Ashby (public embed APIs).
 * Keyed (optional): Adzuna, Jooble. LinkedIn / Indeed / Naukri / Wellfound / Internshala have no permitted API → official search links.
 * Every listing carries its source + original URL; nothing is invented, and results are cached to respect provider rate guidance.
 */
import type { AtsRef, JobListing, JobSearchQuery, JobSearchResult, JobSourceId, ProviderStatus } from "@/lib/jobs/types";

const UA = "RoleProofAI/1.0 (+career intelligence prototype)";
const STALE_DAYS = 30;

/* ---------------- utils ---------------- */
type CacheEntry = { at: number; value: unknown };
type G = { __rpJobCache?: Map<string, CacheEntry> };
const g = globalThis as G;
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<{ value: T; cached: boolean }> {
  g.__rpJobCache ??= new Map();
  const hit = g.__rpJobCache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return { value: hit.value as T, cached: true };
  const value = await fn();
  g.__rpJobCache.set(key, { at: Date.now(), value });
  if (g.__rpJobCache.size > 200) g.__rpJobCache.delete(g.__rpJobCache.keys().next().value as string);
  return { value, cached: false };
}

async function getJSON<T>(url: string, init: RequestInit = {}, timeoutMs = 9000): Promise<T> {
  const r = await fetch(url, { ...init, headers: { "user-agent": UA, accept: "application/json", ...(init.headers ?? {}) }, signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as T;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…", bull: "•" };
export function htmlToText(html: string): string {
  let s = html;
  // Some feeds double-escape their HTML.
  if (/&lt;\/?[a-z]/i.test(s)) s = s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  s = s
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d|\/ul|\/ol|\/tr)\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : " ";
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    });
  return s.replace(/[ \t\u00a0]+/g, " ").replace(/\n\s*\n+/g, "\n").replace(/^\s+|\s+$/g, "");
}

export function inferLevel(title: string, text = ""): JobListing["level"] {
  const t = title.toLowerCase();
  if (/\bintern(ship)?\b|\btrainee\b|\bwerkstudent|\bpraktikum/.test(t)) return "intern";
  if (/\b(senior|sr\.?|lead|principal|staff|head|director|manager|architect)\b/.test(t)) return "senior";
  if (/\b(junior|jr\.?|entry|graduate|fresher|associate|new grad)\b/.test(t)) return "entry";
  if (/\bmid\b|\bii\b|\b2\b/.test(t)) return "mid";
  const x = text.toLowerCase();
  if (/\b(0|1)\s*[-–to]+\s*(2|3)\s+years|\bfreshers?\b|\bno experience\b|\bentry[- ]level\b/.test(x)) return "entry";
  if (/\b(5|6|7|8)\+?\s+years/.test(x)) return "senior";
  if (/\b(3|4)\+?\s+years/.test(x)) return "mid";
  return "unknown";
}

function inferEmployment(...hints: string[]): JobListing["employment"] {
  const h = hints.join(" ").toLowerCase();
  if (/intern|praktikum|werkstudent|trainee/.test(h)) return "internship";
  if (/part[ _-]?time/.test(h)) return "part-time";
  if (/contract|freelance|temporary/.test(h)) return "contract";
  if (/full[ _-]?time|permanent|fulltime/.test(h)) return "full-time";
  return "unknown";
}

function isStale(postedAt: string | null, expiresAt?: string | null) {
  if (expiresAt && Date.parse(expiresAt) < Date.now()) return true;
  return !!postedAt && Date.now() - Date.parse(postedAt) > STALE_DAYS * 86_400_000;
}

function listing(p: Omit<JobListing, "stale" | "fetchedAt" | "description"> & { description: string; fetchedAt: string }): JobListing {
  const description = p.description.length > 6000 ? `${p.description.slice(0, 6000)}…` : p.description;
  return { ...p, description, stale: isStale(p.postedAt, p.expiresAt) };
}

const STOP = new Set(["and", "or", "the", "a", "an", "in", "for", "of", "to", "with", "at", "job", "jobs", "role", "remote", "india", "hybrid"]);
export function queryTokens(q: string): string[] {
  return q.toLowerCase().split(/[^a-z0-9+#.]+/).filter((t) => t.length > 1 && !STOP.has(t));
}

/** Relevance: title hits weigh most. Requires a title or tag hit so results stay on-topic. */
export function relevance(j: JobListing, tokens: string[]): number {
  if (!tokens.length) return 1;
  const title = j.title.toLowerCase();
  const tags = j.tags.join(" ").toLowerCase();
  const desc = j.description.slice(0, 3000).toLowerCase();
  let score = 0;
  let anchor = false;
  for (const t of tokens) {
    const stem = t.length > 5 ? t.slice(0, t.length - 1) : t;
    const variants = t === "intern" ? ["intern", "internship", "werkstudent", "praktik"] : t === "fresher" ? ["fresher", "graduate", "junior", "entry"] : [stem];
    if (variants.some((v) => title.includes(v))) {
      score += 3;
      anchor = true;
    } else if (variants.some((v) => tags.includes(v))) {
      score += 2;
      anchor = true;
    } else if (variants.some((v) => desc.includes(v))) score += 1;
  }
  return anchor ? score : 0;
}

/* ---------------- providers ---------------- */
type Provider = { id: JobSourceId; name: string; url: string; enabled: () => boolean; search: (q: JobSearchQuery) => Promise<JobListing[]> };

type ArbeitnowJob = { slug: string; company_name: string; title: string; description: string; remote: boolean; url: string; tags: string[]; job_types: string[]; location: string; created_at: number };
const arbeitnow: Provider = {
  id: "arbeitnow",
  name: "Arbeitnow",
  url: "https://www.arbeitnow.com",
  enabled: () => true,
  async search() {
    const { value } = await cached("arbeitnow:all", 30 * 60_000, async () => {
      const pages = await Promise.allSettled([1, 2].map((p) => getJSON<{ data: ArbeitnowJob[] }>(`https://www.arbeitnow.com/api/job-board-api?page=${p}`)));
      return pages.flatMap((p) => (p.status === "fulfilled" ? p.value.data : []));
    });
    const now = new Date().toISOString();
    return value.map((j) => {
      const description = htmlToText(j.description);
      const postedAt = new Date(j.created_at * 1000).toISOString();
      return listing({
        id: `arbeitnow:${j.slug}`, title: j.title, company: j.company_name, location: j.location || (j.remote ? "Remote" : "—"),
        workplace: j.remote ? "remote" : "onsite", employment: inferEmployment(j.title, ...j.job_types), level: inferLevel(j.title, description),
        postedAt, source: { id: "arbeitnow", name: "Arbeitnow", url: "https://www.arbeitnow.com" }, url: j.url, applyUrl: j.url, description, tags: j.tags ?? [], fetchedAt: now,
      });
    });
  },
};

type RemoteOkJob = { id?: string; slug?: string; date?: string; company?: string; position?: string; tags?: string[]; description?: string; location?: string; salary_min?: number; salary_max?: number; apply_url?: string; url?: string; legal?: string };
const remoteok: Provider = {
  id: "remoteok",
  name: "Remote OK",
  url: "https://remoteok.com",
  enabled: () => true,
  async search(q) {
    const tag = queryTokens(q.q).find((t) => !["developer", "engineer", "intern", "internship", "fresher", "junior", "senior"].includes(t)) ?? "dev";
    const { value } = await cached(`remoteok:${tag}`, 30 * 60_000, () => getJSON<RemoteOkJob[]>(`https://remoteok.com/api?tag=${encodeURIComponent(tag)}`));
    const now = new Date().toISOString();
    return value
      .filter((j) => !j.legal && j.position && j.url)
      .map((j) => {
        const description = htmlToText(j.description ?? "");
        const salary = j.salary_min && j.salary_max ? `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k` : null;
        return listing({
          id: `remoteok:${j.id ?? j.slug}`, title: j.position ?? "", company: j.company ?? "—", location: j.location || "Remote", workplace: "remote",
          employment: inferEmployment(j.position ?? "", ...(j.tags ?? [])), level: inferLevel(j.position ?? "", description), postedAt: j.date ?? null,
          source: { id: "remoteok", name: "Remote OK", url: "https://remoteok.com" }, url: j.url ?? "", applyUrl: j.url ?? "", description, tags: j.tags ?? [], salary, fetchedAt: now,
        });
      });
  },
};

type JobicyJob = { id: number; url: string; jobTitle: string; companyName: string; jobIndustry?: string[]; jobType?: string[]; jobGeo?: string; jobLevel?: string; jobDescription?: string; jobExcerpt?: string; pubDate?: string; expiryDate?: string; annualSalaryMin?: number; annualSalaryMax?: number; salaryCurrency?: string };
const jobicy: Provider = {
  id: "jobicy",
  name: "Jobicy",
  url: "https://jobicy.com",
  enabled: () => true,
  async search(q) {
    const tag = queryTokens(q.q).slice(0, 3).join(" ") || "developer";
    const { value } = await cached(`jobicy:${tag}`, 30 * 60_000, () => getJSON<{ jobs?: JobicyJob[] }>(`https://jobicy.com/api/v2/remote-jobs?count=50&tag=${encodeURIComponent(tag)}`));
    const now = new Date().toISOString();
    return (value.jobs ?? []).map((j) => {
      const description = htmlToText(j.jobDescription ?? j.jobExcerpt ?? "");
      const salary = j.annualSalaryMin && j.annualSalaryMax ? `${j.salaryCurrency ?? ""} ${j.annualSalaryMin.toLocaleString()}–${j.annualSalaryMax.toLocaleString()}`.trim() : null;
      return listing({
        id: `jobicy:${j.id}`, title: htmlToText(j.jobTitle), company: htmlToText(j.companyName), location: j.jobGeo ? `Remote · ${j.jobGeo}` : "Remote", workplace: "remote",
        employment: inferEmployment(...(j.jobType ?? []), j.jobTitle), level: j.jobLevel && /entry|junior/i.test(j.jobLevel) ? "entry" : inferLevel(j.jobTitle, description),
        postedAt: j.pubDate ?? null, expiresAt: j.expiryDate ?? null, source: { id: "jobicy", name: "Jobicy", url: "https://jobicy.com" }, url: j.url, applyUrl: j.url, description,
        tags: j.jobIndustry ?? [], salary, fetchedAt: now,
      });
    });
  },
};

type AdzunaJob = { id: string; title: string; company?: { display_name?: string }; location?: { display_name?: string }; description: string; redirect_url: string; created: string; contract_time?: string; contract_type?: string; salary_min?: number; salary_max?: number };
const adzuna: Provider = {
  id: "adzuna",
  name: "Adzuna",
  url: "https://www.adzuna.com",
  enabled: () => !!(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
  async search(q) {
    const country = (process.env.ADZUNA_COUNTRY || "in").toLowerCase();
    const p = new URLSearchParams({ app_id: process.env.ADZUNA_APP_ID ?? "", app_key: process.env.ADZUNA_APP_KEY ?? "", results_per_page: "40", what: q.q, "content-type": "application/json" });
    if (q.location && !/remote/i.test(q.location)) p.set("where", q.location);
    if (q.company) p.set("company", q.company);
    const { value } = await cached(`adzuna:${p.get("what")}:${p.get("where")}:${q.company ?? ""}`, 30 * 60_000, () => getJSON<{ results: AdzunaJob[] }>(`https://api.adzuna.com/v1/api/jobs/${country}/search/1?${p}`));
    const now = new Date().toISOString();
    return value.results.map((j) => {
      const description = htmlToText(j.description);
      return listing({
        id: `adzuna:${j.id}`, title: htmlToText(j.title), company: j.company?.display_name ?? "—", location: j.location?.display_name ?? "—",
        workplace: /remote/i.test(`${j.title} ${description}`) ? "remote" : "unknown", employment: inferEmployment(j.title, j.contract_time ?? "", j.contract_type ?? ""),
        level: inferLevel(j.title, description), postedAt: j.created, source: { id: "adzuna", name: "Adzuna", url: "https://www.adzuna.com" }, url: j.redirect_url, applyUrl: j.redirect_url,
        description, tags: [], salary: j.salary_min ? `${Math.round(j.salary_min).toLocaleString()}${j.salary_max ? `–${Math.round(j.salary_max).toLocaleString()}` : ""}` : null, fetchedAt: now,
      });
    });
  },
};

type JoobleJob = { id: number | string; title: string; location: string; snippet: string; salary: string; source: string; type: string; link: string; company: string; updated: string };
const jooble: Provider = {
  id: "jooble",
  name: "Jooble",
  url: "https://jooble.org",
  enabled: () => !!process.env.JOOBLE_API_KEY,
  async search(q) {
    const body = { keywords: q.q, location: q.location && !/remote/i.test(q.location) ? q.location : "" };
    const { value } = await cached(`jooble:${body.keywords}:${body.location}`, 30 * 60_000, () =>
      getJSON<{ jobs: JoobleJob[] }>(`https://jooble.org/api/${process.env.JOOBLE_API_KEY}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    );
    const now = new Date().toISOString();
    return value.jobs.map((j) => {
      const description = htmlToText(j.snippet);
      return listing({
        id: `jooble:${j.id}`, title: htmlToText(j.title), company: j.company || "—", location: j.location || "—", workplace: /remote/i.test(`${j.title} ${j.location}`) ? "remote" : "unknown",
        employment: inferEmployment(j.type, j.title), level: inferLevel(j.title, description), postedAt: j.updated || null, source: { id: "jooble", name: "Jooble", url: "https://jooble.org" },
        url: j.link, applyUrl: j.link, description, tags: [], salary: j.salary || null, fetchedAt: now,
      });
    });
  },
};

export const KEYLESS: Provider[] = [arbeitnow, remoteok, jobicy];
export const KEYED: Provider[] = [adzuna, jooble];

/* ---------------- company job boards (Greenhouse / Lever / Ashby) ---------------- */
type GhJob = { id: number; title: string; absolute_url: string; updated_at: string; first_published?: string; location?: { name?: string }; content?: string; metadata?: unknown };
type LeverJob = { id: string; text: string; hostedUrl: string; applyUrl: string; createdAt: number; categories?: { location?: string; commitment?: string; team?: string }; descriptionPlain?: string; additionalPlain?: string; lists?: { text: string; content: string }[]; workplaceType?: string };
type AshbyJob = { id: string; title: string; jobUrl: string; applyUrl?: string; publishedAt?: string; location?: string; isRemote?: boolean; workplaceType?: string; employmentType?: string; descriptionPlain?: string; descriptionHtml?: string; isListed?: boolean };

export async function fetchBoard(ats: AtsRef, companyName: string): Promise<{ jobs: JobListing[]; sourceUrl: string; cached: boolean }> {
  const now = new Date().toISOString();
  if (ats.provider === "greenhouse") {
    const url = `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(ats.token)}/jobs?content=true`;
    const { value, cached: c } = await cached(`gh:${ats.token}`, 60 * 60_000, () => getJSON<{ jobs: GhJob[] }>(url, {}, 15_000));
    const jobs = value.jobs.map((j) => {
      const description = htmlToText(j.content ?? "");
      return listing({
        id: `greenhouse:${ats.token}:${j.id}`, title: j.title, company: companyName, location: j.location?.name ?? "—", workplace: /remote/i.test(j.location?.name ?? "") ? "remote" : /hybrid/i.test(j.location?.name ?? "") ? "hybrid" : "onsite",
        employment: inferEmployment(j.title), level: inferLevel(j.title, description), postedAt: j.first_published ?? j.updated_at ?? null,
        source: { id: "greenhouse", name: `${companyName} careers (Greenhouse)`, url: `https://boards.greenhouse.io/${ats.token}` }, url: j.absolute_url, applyUrl: j.absolute_url, description, tags: [], fetchedAt: now,
      });
    });
    return { jobs, sourceUrl: `https://boards.greenhouse.io/${ats.token}`, cached: c };
  }
  if (ats.provider === "lever") {
    const url = `https://api.lever.co/v0/postings/${encodeURIComponent(ats.token)}?mode=json`;
    const { value, cached: c } = await cached(`lever:${ats.token}`, 60 * 60_000, () => getJSON<LeverJob[]>(url, {}, 15_000));
    const jobs = value.map((j) => {
      const description = [j.descriptionPlain ?? "", ...(j.lists ?? []).map((l) => `${l.text}\n${htmlToText(l.content)}`), j.additionalPlain ?? ""].join("\n").trim();
      const loc = j.categories?.location ?? "—";
      return listing({
        id: `lever:${ats.token}:${j.id}`, title: j.text, company: companyName, location: loc, workplace: j.workplaceType === "remote" ? "remote" : j.workplaceType === "hybrid" ? "hybrid" : j.workplaceType === "onsite" ? "onsite" : "unknown",
        employment: inferEmployment(j.categories?.commitment ?? "", j.text), level: inferLevel(j.text, description), postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
        source: { id: "lever", name: `${companyName} careers (Lever)`, url: `https://jobs.lever.co/${ats.token}` }, url: j.hostedUrl, applyUrl: j.applyUrl || j.hostedUrl, description, tags: j.categories?.team ? [j.categories.team] : [], fetchedAt: now,
      });
    });
    return { jobs, sourceUrl: `https://jobs.lever.co/${ats.token}`, cached: c };
  }
  const url = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(ats.token)}`;
  const { value, cached: c } = await cached(`ashby:${ats.token}`, 60 * 60_000, () => getJSON<{ jobs: AshbyJob[] }>(url, {}, 15_000));
  const jobs = value.jobs
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const description = j.descriptionPlain ?? htmlToText(j.descriptionHtml ?? "");
      return listing({
        id: `ashby:${ats.token}:${j.id}`, title: j.title, company: companyName, location: j.location ?? "—", workplace: j.isRemote || j.workplaceType === "Remote" ? "remote" : j.workplaceType === "Hybrid" ? "hybrid" : "onsite",
        employment: inferEmployment(j.employmentType ?? "", j.title), level: inferLevel(j.title, description), postedAt: j.publishedAt ?? null,
        source: { id: "ashby", name: `${companyName} careers (Ashby)`, url: `https://jobs.ashbyhq.com/${ats.token}` }, url: j.jobUrl, applyUrl: j.applyUrl || j.jobUrl, description, tags: [], fetchedAt: now,
      });
    });
  return { jobs, sourceUrl: `https://jobs.ashbyhq.com/${ats.token}`, cached: c };
}

/** Probe the three public board APIs for a company slug (used for companies outside the directory). */
export async function discoverBoard(slugs: string[]): Promise<AtsRef | null> {
  for (const token of slugs) {
    const probes: [AtsRef["provider"], string][] = [
      ["greenhouse", `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}`],
      ["lever", `https://api.lever.co/v0/postings/${encodeURIComponent(token)}?mode=json&limit=1`],
      ["ashby", `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(token)}`],
    ];
    const found = await Promise.all(
      probes.map(async ([provider, url]) => {
        try {
          const { value } = await cached(`probe:${url}`, 6 * 60 * 60_000, async () => {
            const r = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(6000), cache: "no-store" });
            if (!r.ok) return false;
            const j = (await r.json()) as unknown;
            if (provider === "lever") return Array.isArray(j) && j.length > 0;
            if (provider === "ashby") return !!(j as { jobs?: unknown[] }).jobs?.length;
            return typeof (j as { name?: unknown }).name === "string";
          });
          return value ? ({ provider, token } as AtsRef) : null;
        } catch {
          return null;
        }
      }),
    );
    const hit = found.find(Boolean);
    if (hit) return hit;
  }
  return null;
}

/* ---------------- search ---------------- */
export function officialLinks(q: string, location?: string) {
  const qq = encodeURIComponent(q);
  const ll = encodeURIComponent(location ?? "");
  const naukri = `${q} jobs${location ? ` in ${location}` : ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [
    { name: "LinkedIn Jobs", url: `https://www.linkedin.com/jobs/search/?keywords=${qq}${location ? `&location=${ll}` : ""}`, note: "No public jobs API — opens LinkedIn's own search." },
    { name: "Indeed", url: `https://in.indeed.com/jobs?q=${qq}${location ? `&l=${ll}` : ""}`, note: "Opens Indeed India search." },
    { name: "Naukri", url: `https://www.naukri.com/${naukri}`, note: "Opens Naukri search." },
    { name: "Internshala", url: `https://internshala.com/internships/keywords-${qq}`, note: "Internships for students in India." },
    { name: "Wellfound", url: "https://wellfound.com/jobs", note: "Startup jobs (sign-in required on their site)." },
    { name: "Google Jobs", url: `https://www.google.com/search?q=${encodeURIComponent(`${q} jobs ${location ?? ""}`.trim())}&ibp=htl;jobs`, note: "Google's job search panel." },
  ];
}

export async function searchJobs(q: JobSearchQuery, extraBoards: { ats: AtsRef; name: string }[] = []): Promise<JobSearchResult> {
  const providers = [...KEYLESS, ...KEYED.filter((p) => p.enabled())];
  const statuses: ProviderStatus[] = [];
  const all: JobListing[] = [];
  await Promise.all([
    ...providers.map(async (p) => {
      try {
        const jobs = await p.search(q);
        all.push(...jobs);
        statuses.push({ id: p.id, name: p.name, ok: true, count: jobs.length });
      } catch (e) {
        statuses.push({ id: p.id, name: p.name, ok: false, count: 0, error: e instanceof Error ? e.message : "failed" });
      }
    }),
    ...extraBoards.map(async (b) => {
      try {
        const { jobs } = await fetchBoard(b.ats, b.name);
        all.push(...jobs);
        statuses.push({ id: b.ats.provider, name: `${b.name} (${b.ats.provider})`, ok: true, count: jobs.length });
      } catch (e) {
        statuses.push({ id: b.ats.provider, name: `${b.name} (${b.ats.provider})`, ok: false, count: 0, error: e instanceof Error ? e.message : "failed" });
      }
    }),
  ]);

  const tokens = queryTokens(q.q);
  const loc = q.location?.trim().toLowerCase() ?? "";
  const company = q.company?.trim().toLowerCase() ?? "";
  const seen = new Set<string>();
  const scored = all
    .map((j) => ({ j, r: relevance(j, tokens) }))
    .filter(({ j, r }) => {
      if (r <= 0) return false;
      if (company && !j.company.toLowerCase().includes(company)) return false;
      if (loc && !/remote/.test(loc) && !j.location.toLowerCase().includes(loc) && j.workplace !== "remote") return false;
      if (loc && /remote/.test(loc) && j.workplace !== "remote") return false;
      if (q.workplace && q.workplace !== "any" && j.workplace !== q.workplace) return false;
      if (q.employment && q.employment !== "any" && j.employment !== q.employment && !(q.employment === "internship" && j.level === "intern")) return false;
      if (q.level && q.level !== "any" && j.level !== q.level && j.level !== "unknown") return false;
      const key = `${j.company}|${j.title}`.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.r - a.r || Number(a.j.stale) - Number(b.j.stale) || (Date.parse(b.j.postedAt ?? "") || 0) - (Date.parse(a.j.postedAt ?? "") || 0))
    .slice(0, 80)
    .map(({ j }) => j);

  return { ok: true, query: q, jobs: scored, providers: statuses.sort((a, b) => a.name.localeCompare(b.name)), links: officialLinks(q.q, q.location), fetchedAt: new Date().toISOString() };
}
