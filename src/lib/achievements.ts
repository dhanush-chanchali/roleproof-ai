/**
 * Achievement Elicitation Agent — deterministic core.
 * Asks about what a project bullet leaves out, then writes bullets ONLY from facts the candidate confirmed.
 * A fact check rejects any number or skill that is not in the original text or the candidate's answers.
 */
import type { CandidateProfile } from "./schemas";
import { findSkills, categoryOf } from "./taxonomy";

export type Dimension = "scope" | "tech" | "auth" | "data" | "problem" | "contribution" | "deployment" | "testing" | "outcome";
export type ElicitQuestion = { id: string; q: string; dimension: Dimension; hint: string };
export type DraftBullet = { original: string; improved: string; facts: string[] };
export type FactIssue = { kind: "number" | "skill" | "claim"; value: string; message: string };

type Project = CandidateProfile["projects"][number];

const DB_CATS = new Set(["Database"]);
const has = (re: RegExp, t: string) => re.test(t);

export const projectText = (p: Project) => [p.name, p.description, ...p.bullets, p.tech.join(", ")].join("\n");

/** Which dimensions the resume already communicates for this project. */
export function covered(p: Project): Record<Dimension, boolean> {
  const t = projectText(p);
  const skills = findSkills(t).map((h) => h.skill.name);
  return {
    scope: p.bullets.length >= 3,
    tech: p.tech.length >= 3 || skills.length >= 4,
    auth: has(/\b(auth|login|sign[- ]?in|jwt|oauth|session)/i, t),
    data: skills.some((s) => DB_CATS.has(categoryOf(s))),
    problem: has(/\b(optimi[sz]|reduc|improv|fix|solv|debug|bottleneck)/i, t),
    contribution: has(/\b(solo|team|led|individual|i (built|designed|wrote)|owned)\b/i, t),
    deployment: has(/\b(deploy|vercel|netlify|heroku|render\.com|hosted|live at|aws|play store|app store)/i, t),
    testing: has(/\b(test|jest|pytest|cypress|vitest|ci\b|github actions)/i, t),
    outcome: has(/\d/, p.bullets.join(" ")),
  };
}

export function interviewQuestions(p: Project): ElicitQuestion[] {
  const c = covered(p);
  const n = p.name;
  const all: ElicitQuestion[] = [
    { id: "scope", dimension: "scope", q: `What were the main modules or features you built in ${n}?`, hint: "List them, e.g. product catalogue, cart, checkout, admin dashboard." },
    { id: "tech", dimension: "tech", q: `Which languages, frameworks, libraries and tools did you actually use in ${n}?`, hint: "Only what you used yourself." },
    { id: "auth", dimension: "auth", q: `Did ${n} have user accounts or login? If yes, how did you implement authentication?`, hint: "e.g. JWT in HttpOnly cookies, Firebase Auth, sessions — or just say no." },
    { id: "data", dimension: "data", q: `Where did ${n} store its data — which database, and why did you choose it?`, hint: "e.g. MongoDB for flexible product documents. Say “none” if it had no database." },
    { id: "problem", dimension: "problem", q: `What was the hardest technical problem you hit in ${n}, and how did you solve it?`, hint: "One concrete problem and your fix." },
    { id: "contribution", dimension: "contribution", q: `Was ${n} a solo or team project? What exactly was your individual contribution?`, hint: "Be precise — recruiters will ask." },
    { id: "deployment", dimension: "deployment", q: `Did you deploy ${n}? Where, and is it publicly accessible?`, hint: "e.g. Vercel + Render. Say no if it only ran locally." },
    { id: "testing", dimension: "testing", q: `Did you write tests or set up automated checks (CI) for ${n}?`, hint: "Which kind and with what tool — or no." },
    { id: "outcome", dimension: "outcome", q: `Was ${n} used by anyone, or did you measure any result?`, hint: "Only numbers you can back up (users, response time, grade). Leave blank if none." },
  ];
  const missing = all.filter((q) => !c[q.dimension]);
  // Contribution and the hardest problem are always worth asking — they're what interviewers probe first.
  const must = all.filter((q) => (q.dimension === "contribution" || q.dimension === "problem") && !missing.includes(q));
  return [...missing, ...must].slice(0, 7);
}

const NEG = /^\s*(no|nope|none|n\/a|na|not really|didn'?t|did not|nothing|-)\b/i;
const clean = (s: string) => s.trim().replace(/\s+/g, " ").replace(/[.;,\s]+$/, "");
/** Lower-case the first letter unless the first word is a product/technology name (Vercel, React…). */
const lowerFirst = (s: string) => {
  const first = s.split(/\s/)[0] ?? "";
  return /^[A-Z][a-z]/.test(s) && !findSkills(first).length && first !== "I" ? s[0].toLowerCase() + s.slice(1) : s;
};
const NON_STACK = new Set(["Professional", "CS Fundamentals", "Engineering", "Product", "Design", "Quality"]);
const CONCEPTS = new Set(["Authentication", "Deployment", "REST APIs", "Databases", "Web Development", "Full-Stack Development", "Backend Development", "Frontend Development"]);
const isStack = (s: string) => !NON_STACK.has(categoryOf(s)) && !CONCEPTS.has(s);
export const answered = (a?: string) => !!a && a.trim().length > 1 && !NEG.test(a);

function list(items: string[]): string {
  const u = Array.from(new Set(items.map(clean).filter(Boolean)));
  if (u.length <= 1) return u[0] ?? "";
  return `${u.slice(0, -1).join(", ")} and ${u[u.length - 1]}`;
}

function features(a: string): string[] {
  return a
    .split(/\n|,|;|\band\b|•|\s-\s/)
    .map((x) => clean(x.replace(/^\s*(i built|built|i made|made|a|an|the)\s+/i, "")))
    .filter((x) => x.length > 2 && x.length < 60)
    .map(lowerFirst)
    .slice(0, 5);
}

/** Turns confirmed answers into up to 3 bullets. Uses no fact that the candidate did not give. */
export function draftBullets(p: Project, answers: Record<string, string>): DraftBullet[] {
  const a = (k: Dimension) => (answered(answers[k]) ? answers[k] : "");
  const original = p.bullets[0] ?? p.description;
  const techSkills = Array.from(new Set([...p.tech, ...findSkills(`${a("tech")}, ${a("data")}, ${a("auth")}`).map((h) => h.skill.name)])).filter(isStack);
  const feat = a("scope") ? features(a("scope")) : [];
  if (a("auth") && !feat.some((f) => /auth|login/i.test(f))) feat.unshift("authentication");
  const out: DraftBullet[] = [];

  const core = techSkills.filter((s) => !DB_CATS.has(categoryOf(s))).slice(0, 4);
  const db = techSkills.filter((s) => DB_CATS.has(categoryOf(s)));
  const lead = core.length ? `${core[0]}-based ` : "";
  const parts = [`Built ${p.name}, a ${lead}${clean(p.description.split(/[.;]/)[0] || "application").replace(/^(a|an)\s+/i, "")}`];
  if (feat.length) parts.push(`with ${list(feat)}`);
  const stack = [...core.slice(1), ...db];
  if (stack.length) parts.push(`using ${list(stack)}`);
  out.push({ original, improved: `${parts.join(" ")}.`, facts: [a("scope"), a("tech"), a("auth"), a("data")].filter(Boolean) });

  const cap = (x: string) => x.replace(/^./, (c) => c.toUpperCase());
  const yes = (x: string) => clean(x).replace(/^(yes|yeah|yep)[,.]?\s*/i, "");
  const second: string[] = [];
  if (a("contribution")) second.push(cap(yes(a("contribution")).replace(/^(my contribution was|my role was)\s+/i, "")));
  if (a("deployment")) {
    const d = yes(a("deployment"));
    second.push(`Deployed ${/^(on|to|at|using|via)\b/i.test(d) ? "" : "on "}${lowerFirst(d)}`);
  }
  if (a("testing")) second.push(`Tested with ${lowerFirst(yes(a("testing"))).replace(/^(with|using)\s+/i, "")}`);
  if (second.length) out.push({ original: "", improved: `${second.join(". ")}.`, facts: [a("contribution"), a("deployment"), a("testing")].filter(Boolean) });

  if (a("problem")) {
    const prob = lowerFirst(clean(a("problem")));
    const outcome = a("outcome") ? ` — ${lowerFirst(clean(a("outcome")))}` : "";
    out.push({ original: "", improved: `Resolved a key challenge: ${prob.replace(/^(the hardest (problem|part) was|it was)\s+/i, "")}${outcome}.`, facts: [a("problem"), a("outcome")].filter(Boolean) });
  } else if (a("outcome")) {
    out.push({ original: "", improved: `Result: ${lowerFirst(clean(a("outcome")))}.`, facts: [a("outcome")] });
  }
  return out.map((b) => ({ ...b, improved: b.improved.replace(/\s+/g, " ").replace(/\.\./g, ".") }));
}

const NUM = /\d+(?:[.,]\d+)?\s*(?:%|x|k|\+)?/gi;
const BANNED = /\b(revenue|profit|million|crore|lakh|award[- ]winning|industry[- ]leading)\b/i;

/** Returns every number or skill in `text` that the candidate never stated. Empty = safe. */
export function factCheck(text: string, sources: string[]): FactIssue[] {
  const raw = sources.join("\n");
  const src = raw.toLowerCase();
  const issues: FactIssue[] = [];
  const nums = text.match(NUM) ?? [];
  for (const n of nums) {
    const core = n.replace(/[^\d.,]/g, "");
    if (core && !src.includes(core)) issues.push({ kind: "number", value: n.trim(), message: `“${n.trim()}” isn't in your answers or resume.` });
  }
  const srcSkills = new Set(findSkills(raw).map((h) => h.skill.name));
  for (const h of findSkills(text)) {
    if (categoryOf(h.skill.name) === "Professional") continue; // soft-skill words ("solved") aren't factual claims
    if (!srcSkills.has(h.skill.name)) issues.push({ kind: "skill", value: h.skill.name, message: `${h.skill.name} isn't something you confirmed.` });
  }
  const b = text.match(BANNED);
  if (b && !src.includes(b[0].toLowerCase())) issues.push({ kind: "claim", value: b[0], message: `“${b[0]}” is a claim you didn't make.` });
  return issues;
}
