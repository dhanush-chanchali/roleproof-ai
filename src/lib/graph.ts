import type { CandidateProfile, EvidenceGraph, JobRequirements, Level, ProjectEvidence, SkillNode, SourceRef } from "./schemas";
import { LEVEL_RANK } from "./schemas";
import { canonical, categoryOf } from "./taxonomy";
import { clamp } from "./text";

export type Progress = {
  defended: Record<string, { questionId: string; score: number; answer: string }>;
  verified: Record<string, { missionId: string; repo: string }>;
  /** Passed job-specific work simulations (score ≥ pass mark) → VERIFIED. */
  simulated?: Record<string, { attemptId: string; title: string; score: number }>;
  /** Certifications confirmed by the issuer's own verification endpoint → VERIFIED. Self-reported ones never count. */
  certified?: Record<string, { certId: string; name: string; issuer: string }>;
  /** Learning evidence (course quizzes, mock tests). Raises confidence only — never the level. */
  learned?: Record<string, { source: string; score: number }>;
};
export const EMPTY_PROGRESS: Progress = { defended: {}, verified: {} };

export const VERIFY_QUIZ_THRESHOLD = 70;

/** Techsnap evidence that verifies a skill on its own: passed quizzes and certificates. */
export const isVerifyingEvidence = (e: ProjectEvidence) =>
  e.source === "techsnap" && (e.kind === "certificate" || (e.kind === "quiz" && (e.meta.score ?? 0) >= VERIFY_QUIZ_THRESHOLD));
/** Evidence that demonstrates a skill: real work in a repo or portfolio. */
const isDemonstrating = (e: ProjectEvidence) => e.source === "github" || e.source === "portfolio";

/**
 * Unified Skill Evidence Graph — deterministic.
 * Merges resume claims, implied skills, proof-of-work, Techsnap evidence, defense answers and missions
 * into one node per skill with an evidence level and a 0–100 confidence.
 */
export function buildGraph(profile: CandidateProfile, job: JobRequirements, evidence: ProjectEvidence[], progress: Progress = EMPTY_PROGRESS): EvidenceGraph {
  const nodes = new Map<string, SkillNode>();
  const node = (raw: string): SkillNode => {
    const skill = canonical(raw);
    let n = nodes.get(skill);
    if (!n) {
      n = { skill, category: categoryOf(skill), level: "CLAIMED", confidence: 0, explicit: false, hidden: false, sources: [], requiredBy: [] };
      nodes.set(skill, n);
    }
    return n;
  };

  profile.skills.forEach((s, i) => {
    const n = node(s.name);
    n.explicit = true;
    s.sourceLines.forEach((q, j) => n.sources.push({ id: `res-${i}-${j}`, type: "resume", label: "Resume", quote: q }));
  });
  profile.hiddenSkills.forEach((s, i) => {
    const n = node(s.name);
    if (!n.explicit) n.hidden = true;
    s.sourceLines.forEach((q, j) => n.sources.push({ id: `hid-${i}-${j}`, type: "hidden", label: "Implied by your work", quote: q }));
  });

  // Evidence only attaches to skills the candidate claims, implies, or the job needs — or that a repo clearly shows.
  for (const e of evidence) {
    for (const s of e.skills) {
      const n = node(s);
      const type: SourceRef["type"] = e.source;
      const label = e.source === "github" ? `GitHub · ${e.title}` : e.source === "portfolio" ? "Portfolio" : `Techsnap · ${e.kind}`;
      n.sources.push({ id: `${e.id}-${n.skill}`, type, label, quote: e.description });
    }
  }

  Object.entries(progress.defended).forEach(([skill, d]) => {
    const n = node(skill);
    n.sources.push({ id: `def-${d.questionId}`, type: "defense", label: `Defended · ${d.score}/5`, quote: d.answer.slice(0, 220) });
  });
  Object.entries(progress.verified).forEach(([skill, v]) => {
    const n = node(skill);
    n.sources.push({ id: `mis-${v.missionId}`, type: "mission", label: "Mission verified", quote: v.repo });
  });
  Object.entries(progress.simulated ?? {}).forEach(([skill, v]) => {
    const n = node(skill);
    n.sources.push({ id: `sim-${v.attemptId}-${n.skill}`, type: "simulation", label: `Work simulation · ${v.score}%`, quote: v.title });
  });
  Object.entries(progress.certified ?? {}).forEach(([skill, v]) => {
    const n = node(skill);
    n.sources.push({ id: `cert-${v.certId}-${n.skill}`, type: "certification", label: `Certification · ${v.issuer}`, quote: `${v.name} — confirmed by the issuer's verification endpoint` });
  });
  // Learning evidence only attaches to skills that already exist in the graph (claimed, implied, required or evidenced).
  Object.entries(progress.learned ?? {}).forEach(([skill, v]) => {
    const n = nodes.get(canonical(skill));
    if (n) n.sources.push({ id: `learn-${n.skill}-${v.source}`, type: "learning", label: `Learning · ${v.score}%`, quote: v.source });
  });

  job.requirements.forEach((r) => node(r.skill).requiredBy.push(r.id));

  for (const n of Array.from(nodes.values())) {
    const ev = evidence.filter((e) => e.skills.some((s) => canonical(s) === n.skill));
    const demo = ev.filter(isDemonstrating);
    const verifying = ev.filter(isVerifyingEvidence);
    const articles = ev.filter((e) => e.kind === "article").length;
    const resumeLines = n.sources.filter((s) => s.type === "resume").length;
    const defended = !!progress.defended[n.skill];
    const mission = !!progress.verified[n.skill] || !!progress.simulated?.[n.skill];
    const certified = !!progress.certified?.[n.skill];
    const learned = progress.learned?.[n.skill] ? 1 : 0;

    let level: Level = "CLAIMED";
    if (demo.length) level = "DEMONSTRATED";
    if (defended) level = "DEFENDED";
    if (mission || verifying.length || certified) level = "VERIFIED";

    let conf = 0;
    if (level === "CLAIMED") conf = (n.explicit ? 32 : n.hidden ? 24 : 0) + Math.min(10, Math.max(0, resumeLines - 1) * 5) + Math.min(6, articles * 3) + learned * 4;
    if (level === "DEMONSTRATED") conf = 58 + Math.min(18, demo.length * 6) + (n.explicit ? 2 : 0) + Math.min(4, articles * 2) + learned * 2;
    if (level === "DEFENDED") conf = 80 + Math.min(8, demo.length * 4) + Math.round((progress.defended[n.skill]?.score ?? 4) - 4) * 2;
    if (level === "VERIFIED") conf = 88 + (mission ? 6 : 0) + (verifying.length || certified ? 3 : 0) + (demo.length ? 3 : 0) + (defended ? 2 : 0);
    n.level = level;
    n.confidence = clamp(Math.round(conf));
  }

  // Drop nodes with nothing behind them (e.g. a job requirement the candidate has no trace of) — they stay "missing" in matching.
  const skills = Array.from(nodes.values())
    .filter((n) => n.sources.length > 0)
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.confidence - a.confidence);
  return { skills };
}

export function levelCounts(g: EvidenceGraph): Record<Level, number> {
  const c: Record<Level, number> = { CLAIMED: 0, DEMONSTRATED: 0, DEFENDED: 0, VERIFIED: 0 };
  g.skills.forEach((s) => c[s.level]++);
  return c;
}
