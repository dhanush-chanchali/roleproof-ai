import "server-only";
import { z } from "zod";
import { COMPANIES } from "@/data/companies";
import { activeProvider, callJSON } from "../llm";
import type { JobListing } from "../jobs/types";
import { Bm25, tokenize, type Hit, type RagDoc } from "../rag/bm25";
import { staticIndex } from "../rag/corpus";
import { searchJobs } from "./jobs";

/* ---------- Inputs ---------- */
export const CandidateContextSchema = z.object({
  name: z.string().max(120),
  targetRole: z.string().max(160),
  targetCompany: z.string().max(160).default(""),
  readiness: z.number().min(0).max(100),
  fit: z.number().min(0).max(100),
  proven: z.array(z.string().max(80)).max(30),
  claimed: z.array(z.string().max(80)).max(30),
  missing: z.array(z.string().max(80)).max(30),
  gaps: z.array(z.object({ skill: z.string().max(80), kind: z.string().max(30), why: z.string().max(300) })).max(12),
  nextSteps: z.array(z.string().max(200)).max(8),
  projects: z.array(z.string().max(160)).max(10),
  applications: z.array(z.object({ role: z.string().max(160), company: z.string().max(160), status: z.string().max(30) })).max(15),
  streak: z.number().min(0).max(10000).default(0),
});
export type CandidateContext = z.infer<typeof CandidateContextSchema>;
export const ChatBodySchema = z.object({
  message: z.string().trim().min(1, "Ask a question.").max(1500),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) })).max(12).default([]),
  context: CandidateContextSchema.nullable().default(null),
  useAi: z.boolean().default(true),
});

export type MentorSource = { n: number; title: string; kind: string; href?: string; snippet: string };
export type MentorReply = { answer: string; sources: MentorSource[]; agents: string[]; followUps: string[]; offline: boolean; intent: Intent };

/* ---------- Intent router (orchestrator) ---------- */
type Intent = "jobs" | "company" | "resume" | "interview" | "certification" | "github" | "plan" | "learning" | "general";
const AGENTS: Record<Intent, string[]> = {
  jobs: ["Job Discovery Agent", "Career Strategist Agent"],
  company: ["Job Intelligence Agent", "Career Strategist Agent"],
  resume: ["Resume Intelligence Agent", "Achievement Elicitation Agent"],
  interview: ["SkillProof Verification Agent", "Recruiter Intelligence Agent"],
  certification: ["Certification Intelligence Agent"],
  github: ["GitHub Intelligence Agent", "Claim-to-Proof Agent"],
  plan: ["Career Strategist Agent", "Learning Recommendation Agent"],
  learning: ["Learning Recommendation Agent"],
  general: ["Learning Recommendation Agent"],
};

const CITIES = ["bengaluru", "bangalore", "hyderabad", "pune", "chennai", "mumbai", "delhi", "gurgaon", "gurugram", "noida", "kolkata", "ahmedabad", "remote", "india", "berlin", "london"];

export function route(msg: string): { intent: Intent; company: (typeof COMPANIES)[number] | null } {
  const m = msg.toLowerCase();
  const company = COMPANIES.find((c) => [c.name, ...(c.aliases ?? [])].some((n) => new RegExp(`\\b${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(m))) ?? null;
  const jobWords = /\b(jobs?|openings?|vacanc\w*|internships?|hiring|positions?|roles? (in|at|near)|find .* (role|job|internship))\b/.test(m) && !/\bjob description\b/.test(m);
  if (jobWords && /\b(find|show|any|search|list|current|open|available|latest|where can i)\b/.test(m)) return { intent: "jobs", company };
  if (/\b(certif\w*|credential|badge|credly)\b/.test(m)) return { intent: "certification", company };
  if (/\b(resume|cv|bullet|ats|summary|headline)\b/.test(m)) return { intent: "resume", company };
  if (/\binterview|recruiter|hr round|behaviou?ral\b/.test(m)) return { intent: "interview", company };
  if (/\b(github|repo|repositor\w*|portfolio|open source)\b/.test(m)) return { intent: "github", company };
  if (company) return { intent: "company", company };
  if (/\b(next|plan|roadmap|priorit\w*|ready|readiness|improve|focus|weak|gap|week)\b/.test(m)) return { intent: "plan", company };
  if (/\b(learn|course|study|explain|what is|how does|difference between|cheat ?sheet|practice|mock test)\b/.test(m)) return { intent: "learning", company };
  return { intent: "general", company };
}

/* ---------- Retrieval ---------- */
/** The platform guide that always grounds an intent, so the mentor explains RoleProof's own rules from its docs. */
const ANCHOR: Partial<Record<Intent, string>> = { certification: "certs", resume: "achievements", interview: "dossier", github: "claim-to-proof", jobs: "jobs", plan: "roadmap" };
function profileDocs(c: CandidateContext): RagDoc[] {
  const docs: RagDoc[] = [
    { id: "me:target", title: "Your target and readiness", kind: "Your profile", href: "/dashboard", text: `${c.name} is targeting ${c.targetRole}${c.targetCompany ? ` at ${c.targetCompany}` : ""}. Current job readiness ${c.readiness}% and evidence fit ${c.fit}. Learning streak ${c.streak} days.` },
    { id: "me:skills", title: "Your evidence-backed and claimed skills", kind: "Your profile", href: "/passport", text: `Evidence-backed skills: ${c.proven.join(", ") || "none yet"}. Claimed but not yet proven: ${c.claimed.join(", ") || "none"}. Missing for the target: ${c.missing.join(", ") || "none"}.` },
  ];
  if (c.gaps.length) docs.push({ id: "me:gaps", title: "Your gaps for the target role", kind: "Your profile", href: "/proof", text: c.gaps.map((g) => `${g.skill} (${g.kind} gap): ${g.why}`).join(" ") });
  if (c.nextSteps.length) docs.push({ id: "me:plan", title: "Your roadmap — next steps", kind: "Your profile", href: "/roadmap", text: `Next steps in your roadmap: ${c.nextSteps.join("; ")}.` });
  if (c.projects.length) docs.push({ id: "me:projects", title: "Your projects", kind: "Your profile", href: "/achievements", text: `Projects on your resume: ${c.projects.join("; ")}.` });
  if (c.applications.length) docs.push({ id: "me:apps", title: "Your applications", kind: "Your profile", href: "/applications", text: c.applications.map((a) => `${a.role} at ${a.company}: ${a.status}`).join("; ") });
  return docs;
}

function bestSentences(text: string, q: string, n = 2): string {
  const qt = new Set(tokenize(q));
  const sents = text.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  const scored = sents.map((s, i) => ({ s, i, v: tokenize(s).filter((t) => qt.has(t)).length }));
  const top = scored.sort((a, b) => b.v - a.v || a.i - b.i).slice(0, n).sort((a, b) => a.i - b.i);
  return (top.length ? top.map((x) => x.s).join(" ") : text.slice(0, 240)).slice(0, 420);
}

/* ---------- Live jobs tool ---------- */
function jobQuery(msg: string, ctx: CandidateContext | null) {
  const m = msg.toLowerCase();
  const location = CITIES.find((c) => new RegExp(`\\b${c}\\b`).test(m));
  const cleaned = m
    .replace(/\b(find|show|me|any|search|list|current|open|available|latest|where|can|i|for|some|please|jobs?|openings?|vacancies|positions?|roles?|in|at|near|the|a|an|get|apply|to)\b/g, " ")
    .replace(new RegExp(`\\b(${CITIES.join("|")})\\b`, "g"), " ")
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const internship = /intern/.test(m);
  return { q: cleaned.replace(/\binternships?\b/, "").trim() || ctx?.targetRole || "software developer", location: location && location !== "remote" ? location : undefined, workplace: location === "remote" ? ("remote" as const) : ("any" as const), employment: internship ? ("internship" as const) : ("any" as const) };
}

type LiveJobs = { jobs: JobListing[]; q: string; weak: boolean };
async function liveJobs(msg: string, ctx: CandidateContext | null): Promise<LiveJobs | null> {
  const q = jobQuery(msg, ctx);
  try {
    const r = await Promise.race([searchJobs({ q: q.q, location: q.location, workplace: q.workplace, employment: q.employment }), new Promise<null>((res) => setTimeout(() => res(null), 14_000))]);
    if (!r) return null;
    const words = tokenize(q.q);
    const CITY_ALIASES: Record<string, string[]> = { bengaluru: ["bengaluru", "bangalore"], bangalore: ["bengaluru", "bangalore"], gurgaon: ["gurgaon", "gurugram"], gurugram: ["gurgaon", "gurugram"] };
    const places = q.location ? CITY_ALIASES[q.location] ?? [q.location] : [];
    const inPlace = (j: JobListing) => !places.length || j.workplace === "remote" || places.some((p) => (j.location ?? "").toLowerCase().includes(p));
    const titleHit = (j: JobListing) => words.some((w) => new Set(tokenize(j.title)).has(w));
    const tagHit = (j: JobListing) => words.some((w) => new Set(tokenize(j.tags.join(" "))).has(w));
    const relevant = r.jobs.filter(inPlace).filter((j) => words.length === 0 || titleHit(j) || tagHit(j)).sort((a, b) => Number(titleHit(b)) - Number(titleHit(a)));
    const exact = relevant.filter(titleHit);
    return { jobs: (exact.length ? exact : relevant).slice(0, 5), weak: !exact.length && relevant.length > 0, q: [q.q, q.location ?? (q.workplace === "remote" ? "remote" : "")].filter(Boolean).join(" · ") };
  } catch {
    return null;
  }
}

/* ---------- Generation ---------- */
const LlmOut = z.object({ answer: z.string().min(1).max(3000), followUps: z.array(z.string().max(140)).max(3).default([]) });

const SYSTEM = `You are the RoleProof Career Mentor, a 24/7 career assistant for students and early-career engineers.
Answer ONLY from the numbered SOURCES provided (platform guides, free course lessons, cheat sheets, company directory facts, live job listings, and the candidate's own profile when present). Cite sources inline like [1] or [2][3].
Rules:
- If the sources don't contain the answer, say so plainly and suggest where in RoleProof to look. Never guess.
- Never invent company hiring requirements, job vacancies, salaries, or the candidate's achievements, experience or skills.
- Current job-market information may only come from LIVE JOB sources; mention their posting dates and that listings can go stale.
- Never promise the candidate will be hired.
- Be warm, concrete and brief: under 170 words, short paragraphs or bullet points ("- "), plain text (bold with **text** is allowed).
Return JSON: {"answer": string, "followUps": [up to 3 short follow-up questions the candidate might ask next]}.`;

function compose(intent: Intent, msg: string, sources: MentorSource[], ctx: CandidateContext | null, live: LiveJobs | null, company: (typeof COMPANIES)[number] | null): string {
  const cite = (s: MentorSource) => `[${s.n}]`;
  const kb = sources.filter((s) => s.kind !== "Live job" && s.kind !== "Your profile");
  const lines: string[] = [];
  if (intent === "jobs") {
    const jobsSrc = sources.filter((s) => s.kind === "Live job");
    if (!live) lines.push("I couldn't reach the live job sources just now, so I won't guess at openings. Try **Job Discovery** in a minute — it also links to LinkedIn, Naukri and Indeed searches.");
    else if (!jobsSrc.length) lines.push(`No current listings matched “${live.q}” in our permitted sources. Broaden the role or location in **Job Discovery**, or use its official LinkedIn / Naukri / Indeed search links.`);
    else {
      lines.push(live.weak ? `No job titles matched “${live.q}” exactly. These listings are only tagged with it by their source, so check them carefully:` : `Here are current listings for “${live.q}” from permitted public sources:`);
      jobsSrc.forEach((s) => lines.push(`- ${s.title} ${cite(s)}`));
      lines.push("Open **Job Discovery** to see how well each one fits your evidence and save it to your tracker. Listings can close at any time — check the posting date.");
    }
    return lines.join("\n");
  }
  if (intent === "company" && company) {
    const co = sources.find((s) => s.kind === "Company directory");
    lines.push(`${company.name}: ${company.overview}${co ? ` ${cite(co)}` : ""}`);
    lines.push(company.ats ? `${company.name} publishes a public job feed, so **Company Explorer** can analyse its current postings for your role — skills in demand, experience and education asks, with the number of postings analysed.` : `${company.name} doesn't publish a public job feed, so I won't guess their requirements. Paste job descriptions from their careers page (${company.careersUrl}) into **Company Explorer** to analyse them.`);
    if (ctx) lines.push(`Then the readiness report compares that against your evidence for ${ctx.targetRole}.`);
    return lines.join("\n\n");
  }
  if ((intent === "plan" || intent === "general") && ctx && /\b(next|what should|priorit|focus|ready|improve|plan|week)\b/i.test(msg)) {
    const me = sources.find((s) => s.title.startsWith("Your roadmap")) ?? sources.find((s) => s.kind === "Your profile");
    lines.push(`You're at **${ctx.readiness}% readiness** for ${ctx.targetRole}${me ? ` ${cite(me)}` : ""}.`);
    const must = ctx.gaps.slice(0, 3);
    if (must.length) {
      lines.push("Focus here first:");
      must.forEach((g) => lines.push(`- **${g.skill}** — ${g.kind === "communication" ? "your evidence proves it; add it to your resume" : g.kind === "evidence" ? "you claim it; defend it or pass a work simulation" : g.kind === "transferable" ? "close to something you know; a short bridge course + simulation" : "learn it, then prove it with a simulation"}.`));
    }
    if (ctx.nextSteps[0]) lines.push(`Your roadmap's next step: ${ctx.nextSteps[0]}.`);
    return lines.join("\n");
  }
  if (!kb.length && !sources.length) return "I don't have reliable information on that in my sources, so I won't guess. Try rephrasing, or browse **Free Courses** and **Cheat Sheets** — and for live market questions, ask me to find jobs for a role and city.";
  const top = kb.slice(0, 3);
  if (top.length) {
    lines.push(intent === "learning" ? "Here's a quick explanation from the course material:" : "Here's what I found:");
    top.forEach((s) => lines.push(`- ${s.snippet} ${cite(s)}`));
  }
  const mine = sources.find((s) => s.kind === "Your profile");
  if (ctx && mine) lines.push(`For you specifically: ${mine.snippet} ${cite(mine)}`);
  return lines.join("\n");
}

function followUpsFor(intent: Intent, ctx: CandidateContext | null): string[] {
  const g = ctx?.gaps[0]?.skill;
  const base: Record<Intent, string[]> = {
    jobs: ["Which of these fits my evidence best?", "How do I prepare for an internship interview?"],
    company: ["What should I improve before applying there?", "Find openings at this company"],
    resume: ["How do I write a strong project bullet?", "What is an evidence gap?"],
    interview: ["What will a recruiter probe in my profile?", "Give me a practice question on my weakest skill"],
    certification: ["Which certification helps my target role?", "Why is my credential pending?"],
    github: ["How does GitHub evidence affect my readiness?", "What makes a repository convincing?"],
    plan: ["What should I do this week?", g ? `How do I prove ${g}?` : "How is readiness calculated?"],
    learning: [g ? `Which course covers ${g}?` : "Which course should I start with?", "Give me a cheat sheet for SQL joins"],
    general: ["What should I do next?", "Find internships for my target role"],
  };
  return base[intent];
}

export async function mentorReply(body: z.infer<typeof ChatBodySchema>): Promise<MentorReply> {
  const { message, context: ctx } = body;
  const { intent, company } = route(message);
  const agents = ["Orchestrator", ...AGENTS[intent]];

  const qt = Array.from(new Set(tokenize(message)));
  // Keep a hit only if it covers most of the question's content words — vague or off-topic questions get
  // "I don't know" instead of loosely related text.
  const covers = (h: Hit) => {
    if (qt.length < 2) return h.score > 2;
    const dt = new Set(tokenize(`${h.doc.title} ${h.doc.text}`));
    return qt.filter((t) => dt.has(t)).length / qt.length >= 0.6;
  };
  const kbHits = staticIndex()
    .search(message, 8, (d) => (intent === "plan" ? d.kind === "Platform guide" : intent === "company" ? true : d.kind !== "Company directory" || !!company))
    .filter(covers);
  const profileHits: Hit[] = ctx ? new Bm25(profileDocs(ctx)).search(`${message} target readiness gap next skills`, 2) : [];
  const live = intent === "jobs" ? await liveJobs(message, ctx) : null;
  if (live) agents.push("Live job sources");

  const sources: MentorSource[] = [];
  const push = (s: Omit<MentorSource, "n">) => sources.push({ ...s, n: sources.length + 1 });
  const anchor = ANCHOR[intent];
  if (anchor) {
    const d = staticIndex().docs.find((x) => x.id === `doc:${anchor}`);
    if (d) push({ title: d.title, kind: d.kind, href: d.href, snippet: d.text.slice(0, 600) });
  }
  if (company && intent === "company") {
    const d = staticIndex().docs.find((x) => x.id === `company:${company.id}`);
    if (d) push({ title: d.title, kind: d.kind, href: d.href, snippet: d.text.slice(0, 420) });
  }
  for (const j of live?.jobs ?? []) push({ title: `${j.title} — ${j.company}${j.location ? `, ${j.location}` : ""}${j.postedAt ? ` (posted ${j.postedAt.slice(0, 10)})` : ""}`, kind: "Live job", href: j.applyUrl || j.url, snippet: `${j.source.name} · ${j.workplace} · ${j.level}. ${j.description.slice(0, 220)}` });
  for (const h of profileHits) push({ title: h.doc.title, kind: h.doc.kind, href: h.doc.href, snippet: bestSentences(h.doc.text, message, 3) });
  for (const h of kbHits.filter((h) => h.score > 1.2).slice(0, intent === "jobs" ? 2 : 4)) if (!sources.some((s) => s.title === h.doc.title)) push({ title: h.doc.title, kind: h.doc.kind, href: h.doc.href, snippet: bestSentences(h.doc.text, message) });

  if (body.useAi && activeProvider()) {
    try {
      const out = await callJSON(
        LlmOut,
        SYSTEM,
        JSON.stringify({
          question: message,
          conversation: body.history.slice(-6),
          sources: sources.map((s) => ({ n: s.n, kind: s.kind, title: s.title, text: s.snippet })),
          note: ctx ? "The candidate allowed you to use their profile (kind: Your profile)." : "The candidate's profile is not available; answer generally.",
        }),
      );
      return { answer: out.answer, sources, agents: [...agents, "Generative AI"], followUps: out.followUps.length ? out.followUps : followUpsFor(intent, ctx), offline: false, intent };
    } catch {
      /* fall through to grounded offline composer */
    }
  }
  return { answer: compose(intent, message, sources, ctx, live, company), sources, agents, followUps: followUpsFor(intent, ctx), offline: true, intent };
}
