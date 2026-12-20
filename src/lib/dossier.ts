/**
 * Recruiter Evidence Dossier — deterministic assembly from the candidate's own evidence.
 * Every row says how it is known: Verified / Defended / Demonstrated (evidence) / Self-reported.
 * The dossier is a snapshot: a shared link shows exactly what the candidate approved, nothing live.
 */
import { z } from "zod";
import type { CareerState, CertStatus } from "./career";
import { contradictions } from "./claims/engine";
import { gapIntelligence, type GapKind } from "./gaps";
import { LEVEL_RANK, LEVELS, type CandidateProfile, type EvidenceGraph, type JobRequirements, type Level, type MatchResult, type ProjectEvidence } from "./schemas";
import type { Workspace } from "./store";
import { canonical } from "./taxonomy";

const Ev = z.object({ type: z.string().max(40), label: z.string().max(200), quote: z.string().max(400) });
export const DossierSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string().max(40),
  candidate: z.object({ name: z.string().max(120), headline: z.string().max(200), email: z.string().max(200).optional(), education: z.string().max(300), experience: z.string().max(400) }),
  target: z.object({ role: z.string().max(160), company: z.string().max(160), seniority: z.string().max(40) }),
  fit: z.object({ overall: z.number().min(0).max(100), readiness: z.number().min(0).max(100), verdict: z.string().max(40), why: z.string().max(800) }),
  requirements: z.array(z.object({ skill: z.string().max(80), type: z.enum(["must-have", "nice-to-have"]), status: z.enum(["met", "partial", "hidden", "missing"]), level: z.enum(LEVELS).nullable(), evidence: z.array(Ev).max(4) })).max(40),
  strengths: z.object({ technical: z.array(z.string().max(200)).max(8), communication: z.array(z.string().max(240)).max(6) }),
  projects: z.array(z.object({ title: z.string().max(160), url: z.string().max(300).optional(), source: z.string().max(40), skills: z.array(z.string().max(60)).max(14), note: z.string().max(400) })).max(12),
  assessments: z.array(z.object({ kind: z.enum(["Project defense", "Work simulation", "Skill mission", "Mock test"]), title: z.string().max(200), result: z.string().max(80), date: z.string().max(40).optional() })).max(20),
  certifications: z.array(z.object({ name: z.string().max(160), issuer: z.string().max(120), status: z.enum(["verified", "pending", "unable", "expired", "candidate"]), method: z.string().max(160), url: z.string().max(300).optional(), flag: z.string().max(120).optional() })).max(15),
  unverified: z.array(z.object({ skill: z.string().max(80), why: z.string().max(300) })).max(15),
  gaps: z.array(z.object({ skill: z.string().max(80), kind: z.enum(["communication", "evidence", "transferable", "skill"]), why: z.string().max(400) })).max(15),
  interviewQuestions: z.array(z.object({ q: z.string().max(400), why: z.string().max(240), skill: z.string().max(80) })).max(10),
  lens: z.object({ shortlist: z.string().max(600), strongest: z.array(z.string().max(300)).max(6), verify: z.array(z.string().max(300)).max(6), investigate: z.array(z.string().max(300)).max(6), differentiator: z.string().max(600) }),
  privacy: z.object({ includesEmail: z.boolean(), includesPrivateRepos: z.boolean() }),
});
export type Dossier = z.infer<typeof DossierSchema>;
export type DossierOptions = { includeEmail: boolean; includePrivateRepos: boolean };

export const BASIS: Record<Level, string> = { VERIFIED: "Verified", DEFENDED: "Defended in assessment", DEMONSTRATED: "Evidence-backed", CLAIMED: "Self-reported" };

type Input = { w: Workspace; graph: EvidenceGraph; match: MatchResult; profile: CandidateProfile; job: JobRequirements; proof: ProjectEvidence[]; career: Pick<CareerState, "sims" | "certs" | "tests">; opts: DossierOptions };

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Recruiter-facing authenticity note — only when there's something to check. */
function certFlag(c: CareerState["certs"][number]): string | undefined {
  const a = c.authenticity;
  if (!a) return undefined;
  if (a.ai === "declared") return "File declares AI generation";
  if (a.ai === "likely") return "Possible AI or editing signals in the file";
  if (a.verdict === "high-risk") return "Authenticity signals: high risk";
  if (a.verdict === "review") return "Authenticity signals: worth checking";
  return undefined;
}

export function buildDossier({ w, graph, match, profile, job, proof, career, opts }: Input): Dossier {
  const reqs = match.requirements.map((r) => ({
    skill: r.skill,
    type: r.type,
    status: r.status,
    level: r.level,
    evidence: r.evidence.filter((e) => opts.includePrivateRepos || !isPrivateRef(e.id, proof)).slice(0, 3).map((e) => ({ type: e.type, label: cut(e.label, 200), quote: cut(e.quote, 400) })),
  }));

  const must = reqs.filter((r) => r.type === "must-have");
  const backed = (r: (typeof reqs)[number]) => r.status === "met" && !!r.level && LEVEL_RANK[r.level] >= 1;
  const strongReqs = must.filter(backed).sort((a, b) => LEVEL_RANK[b.level!] - LEVEL_RANK[a.level!]);
  const claimedReqs = reqs.filter((r) => r.status === "partial" || (r.status === "met" && r.level === "CLAIMED"));
  const missingMust = must.filter((r) => r.status === "missing");

  // Technical strengths: highest-evidence skills that the job asks for first.
  const tech = graph.skills
    .filter((n) => LEVEL_RANK[n.level] >= 1)
    .sort((a, b) => Number(b.requiredBy.length > 0) - Number(a.requiredBy.length > 0) || LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.confidence - a.confidence)
    .slice(0, 8)
    .map((n) => `${n.skill} — ${BASIS[n.level].toLowerCase()} (${n.sources.filter((s) => s.type !== "resume" && s.type !== "hidden").map((s) => s.label).slice(0, 2).join("; ") || "resume"})`);

  const evals = Object.values(w.evaluations);
  const avgDefense = evals.length ? evals.reduce((a, e) => a + e.evaluation.score, 0) / evals.length : 0;
  const approvedAch = Object.values(w.interviews ?? {}).flatMap((iv) => iv.bullets.filter((b) => b.status === "approved"));
  const repos = proof.filter((p) => p.source === "github" && (opts.includePrivateRepos || !p.meta.private));
  const documented = repos.filter((p) => p.description.length > 120).length;
  const communication: string[] = [];
  if (evals.length) communication.push(`Explains technical decisions — SkillProof project defense average ${avgDefense.toFixed(1)}/5 across ${evals.length} question${evals.length > 1 ? "s" : ""}.`);
  if (approvedAch.length) communication.push(`Articulates project contributions — ${approvedAch.length} achievement bullet${approvedAch.length > 1 ? "s" : ""} written from candidate-confirmed facts.`);
  if (documented) communication.push(`Documents work — ${documented} repositor${documented > 1 ? "ies have" : "y has"} a substantive README.`);
  const simsWithNotes = career.sims.filter((s) => s.result && s.notes.trim().split(/\s+/).length >= 25).length;
  if (simsWithNotes) communication.push(`Writes up reasoning — approach notes submitted with ${simsWithNotes} work simulation${simsWithNotes > 1 ? "s" : ""}.`);

  const assessments: Dossier["assessments"] = [];
  for (const q of w.run?.defense ?? []) {
    const e = w.evaluations[q.id];
    if (e) assessments.push({ kind: "Project defense", title: `${q.skill} — ${cut(q.question, 140)}`, result: `${e.evaluation.score}/5` });
  }
  for (const s of career.sims.filter((x) => x.result).slice(0, 8)) assessments.push({ kind: "Work simulation", title: `${s.title}${s.company ? ` (${s.company})` : ""}`, result: `${s.result!.score}/100 ${s.result!.passed ? "· passed" : "· not passed"}`, date: (s.submittedAt ?? s.startedAt).slice(0, 10) });
  for (const [id, m] of Object.entries(w.missions)) {
    if (m.status !== "verified") continue;
    const mission = w.run?.strategy.missions.find((x) => x.id === id);
    if (mission) assessments.push({ kind: "Skill mission", title: `${mission.skill} — ${cut(mission.title, 140)}`, result: "Verified" });
  }
  for (const t of career.tests.slice(0, 4)) assessments.push({ kind: "Mock test", title: t.title, result: `${t.correct}/${t.total}`, date: t.at.slice(0, 10) });

  const contra = contradictions(profile, proof);
  const unverified = claimedReqs.map((r) => ({ skill: r.skill, why: contra.get(canonical(r.skill))?.[0] ?? `Listed on the resume; no repository, assessment or verified credential backs it yet.` }));
  const gaps = gapIntelligence(graph, match).slice(0, 12).map((g) => ({ skill: g.skill, kind: g.kind as GapKind, why: cut(g.why, 400) }));

  // Interview questions aimed at exactly what the evidence can't settle.
  const iq: Dossier["interviewQuestions"] = [];
  for (const [skill, msgs] of Array.from(contra.entries()).slice(0, 2)) iq.push({ skill, q: `Your resume ties ${skill} to a project whose repository doesn't show it. Where exactly did you use ${skill}, and what did you build with it?`, why: cut(msgs[0], 240) });
  for (const r of claimedReqs.filter((x) => x.type === "must-have").slice(0, 3)) {
    const quote = r.evidence.find((e) => e.type === "resume")?.quote;
    iq.push({ skill: r.skill, q: quote ? `You wrote “${cut(quote, 120)}”. Walk me through a concrete ${r.skill} problem you solved there and how you debugged it.` : `Describe the most complex thing you've built with ${r.skill}. What would you do differently now?`, why: "Must-have that is only self-reported so far." });
  }
  for (const r of strongReqs.filter((x) => x.level === "DEMONSTRATED").slice(0, 2)) {
    const repo = r.evidence.find((e) => e.type === "github")?.label;
    iq.push({ skill: r.skill, q: `${repo ? `In ${repo}, ` : ""}which part of the ${r.skill} code did you write yourself, and what trade-off did you make?`, why: "Repository evidence shows use, not authorship — confirm ownership." });
  }
  for (const r of missingMust.slice(0, 2)) iq.push({ skill: r.skill, q: `This role needs ${r.skill}. What's the closest thing you've done, and how would you ramp up in your first month?`, why: "Must-have with no evidence yet." });

  const total = must.length || 1;
  const shortlist =
    strongReqs.length / total >= 0.6
      ? `Worth shortlisting for ${job.role}: ${strongReqs.length} of ${must.length} must-haves are backed by evidence beyond the resume, including ${strongReqs.slice(0, 3).map((r) => r.skill).join(", ")}.`
      : strongReqs.length
        ? `A potential fit for ${job.role}: ${strongReqs.length} of ${must.length} must-haves are evidence-backed (${strongReqs.slice(0, 3).map((r) => r.skill).join(", ")}); the rest still rest on resume claims or are missing.`
        : `Not yet strongly evidenced for ${job.role}: none of the ${must.length} must-haves has evidence beyond the resume. Consider a screening task first.`;
  const verifiedExtras = [
    ...career.certs.filter((c) => c.status === "verified").map((c) => `issuer-verified ${c.name}`),
    ...career.sims.filter((s) => s.result?.passed).map((s) => `passed a job-realistic “${s.title}” simulation (${s.result!.score}/100)`),
  ];
  const hiddenProven = graph.skills.filter((n) => !n.explicit && LEVEL_RANK[n.level] >= 1).map((n) => n.skill);
  const differentiator = verifiedExtras.length
    ? `Goes beyond claims: ${verifiedExtras.slice(0, 3).join("; ")}.`
    : hiddenProven.length
      ? `Under-sells themselves: evidence shows ${hiddenProven.slice(0, 4).join(", ")} that the resume never mentions.`
      : approvedAch.length
        ? `Concrete about their work: ${approvedAch.length} confirmed achievement bullets with specific features and ownership.`
        : "No distinctive verified evidence yet beyond the resume.";

  const projects = [...repos, ...proof.filter((p) => p.source !== "github")].slice(0, 10).map((p) => ({
    title: p.title,
    url: p.url || undefined,
    source: p.source === "github" ? "GitHub repository" : p.source === "portfolio" ? "Portfolio" : "Techsnap",
    skills: p.skills.slice(0, 14),
    note: cut(p.description, 400),
  }));

  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    candidate: {
      name: profile.name,
      headline: profile.headline,
      email: opts.includeEmail && profile.email ? profile.email : undefined,
      education: cut(profile.education.map((e) => `${e.degree}, ${e.institution}${e.period ? ` (${e.period})` : ""}`).join(" · "), 300),
      experience: cut(profile.experience.map((e) => `${e.title}, ${e.org}`).join(" · ") || "No formal experience listed — projects below.", 400),
    },
    target: { role: job.role, company: job.company || "", seniority: job.seniority },
    fit: { overall: match.overallFit, readiness: match.readiness, verdict: match.verdict, why: cut(match.why, 800) },
    requirements: reqs.slice(0, 40),
    strengths: { technical: tech, communication: communication.slice(0, 6) },
    projects,
    assessments: assessments.slice(0, 20),
    certifications: career.certs.slice(0, 15).map((c) => ({ name: c.name, issuer: c.issuer, status: c.status as CertStatus, method: c.method, url: c.url || undefined, flag: certFlag(c) })),
    unverified: unverified.slice(0, 15),
    gaps,
    interviewQuestions: iq.slice(0, 10),
    lens: {
      shortlist,
      strongest: strongReqs.slice(0, 5).map((r) => `${r.skill} — ${BASIS[r.level!].toLowerCase()}${r.evidence[0] ? ` via ${r.evidence.find((e) => e.type !== "resume")?.label ?? r.evidence[0].label}` : ""}`),
      verify: unverified.slice(0, 5).map((u) => `${u.skill}: ${u.why}`),
      investigate: iq.slice(0, 4).map((q) => q.q),
      differentiator,
    },
    privacy: { includesEmail: !!(opts.includeEmail && profile.email), includesPrivateRepos: opts.includePrivateRepos },
  };

  function isPrivateRef(refId: string, items: ProjectEvidence[]) {
    return items.some((p) => p.meta.private && refId.startsWith(`${p.id}-`));
  }
}

export const nodeLevel = (g: EvidenceGraph, skill: string): Level | null => g.skills.find((n) => n.skill === canonical(skill))?.level ?? null;
