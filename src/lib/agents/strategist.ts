import { MissionVerificationSchema, StrategySchema, LEVEL_RANK, type CandidateProfile, type EvidenceGraph, type MatchResult, type Mission, type ProjectEvidence, type Strategy } from "../schemas";
import { strategizeOffline, verifyMissionOffline } from "../fallback/strategist";
import { TECHSNAP_ARTICLES } from "@/data/techsnap";
import { findSkills } from "../taxonomy";
import { withFallback, type AgentCtx } from "./run";

const SYSTEM = `You are the SkillProof Career Strategist. Close the candidate's gaps for the target job with:
(a) missions: 1 small concrete task per gap (max 4): id "m-<skill-slug>", skill, title, summary, steps[], acceptanceCriteria[] (3–4 checkable items), estimatedHours (0.5–8).
(b) learning: up to 5 picks ONLY from the given Techsnap article catalog: articleId, skill, reason.
(c) improvements: evidence-backed resume rewrites: id, section, original (exact resume text), improved, evidenceUsed[] (cite repos/evidence), needsConfirmation, confirmationQuestion, claimedSkill.
HONESTY GUARD: a rewrite may only use facts in the evidence list. If it adds any skill or fact not backed by evidence, set needsConfirmation=true, put the new skill in claimedSkill, and ask "Did you actually use X in this project?". Never invent numbers.`;

/** Enforce the honesty guard on any rewrite: new, unproven skills always require confirmation. */
export function guardImprovements(s: Strategy, graph: EvidenceGraph): Strategy {
  const proven = new Set(graph.skills.filter((n) => LEVEL_RANK[n.level] >= 1).map((n) => n.skill));
  const improvements = s.improvements.map((imp) => {
    const before = new Set(findSkills(imp.original).map((h) => h.skill.name));
    const added = findSkills(imp.improved).map((h) => h.skill.name).filter((x) => !before.has(x) && !proven.has(x));
    if (!added.length || imp.needsConfirmation) return imp;
    return { ...imp, needsConfirmation: true, claimedSkill: added[0], confirmationQuestion: `Did you actually use ${added[0]} here? We found no evidence for it.` };
  });
  const valid = new Set(TECHSNAP_ARTICLES.map((a) => a.id));
  return { ...s, improvements, learning: s.learning.filter((l) => valid.has(l.articleId)) };
}

export function runStrategistAgent(profile: CandidateProfile, graph: EvidenceGraph, match: MatchResult, evidence: ProjectEvidence[], ctx: AgentCtx) {
  const gaps = match.requirements.filter((r) => r.status !== "met").map((r) => `${r.skill} (${r.type}, ${r.status})`);
  return withFallback(
    ctx,
    {
      schema: StrategySchema,
      system: SYSTEM,
      user: `Return {"missions":[],"learning":[],"improvements":[]}.
GAPS: ${gaps.join("; ")}
PROVEN SKILLS: ${graph.skills.filter((n) => LEVEL_RANK[n.level] >= 1).map((n) => n.skill).join(", ")}
EVIDENCE: ${evidence.map((e) => `${e.title}: ${e.description.slice(0, 160)}`).join(" | ")}
RESUME PROJECTS: ${profile.projects.map((p) => `${p.name}: ${p.bullets.join(" / ")}`).join("\n")}
RESUME EXPERIENCE: ${profile.experience.map((e) => `${e.title} at ${e.org}: ${e.bullets.join(" / ")}`).join("\n")}
TECHSNAP CATALOG: ${TECHSNAP_ARTICLES.map((a) => `${a.id}=${a.title} [${a.topic}]`).join("; ")}`,
      post: (s) => guardImprovements(s, graph),
    },
    () => strategizeOffline(profile, graph, match, evidence),
  );
}

const VERIFY_SYSTEM = `You verify SkillProof missions. Given a mission's acceptance criteria, a repo link and the candidate's write-up, decide which criteria are met. Pass only if the repo link is a GitHub repository URL and at least 60% of criteria are clearly addressed. Return missionId, passed, feedback (2 sentences), criteriaMet[], criteriaMissed[] (copied from the criteria).`;

export function runVerifyAgent(m: Mission, repo: string, writeup: string, ctx: AgentCtx) {
  const urlOk = /^https?:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(repo.trim());
  return withFallback(
    ctx,
    {
      schema: MissionVerificationSchema,
      system: VERIFY_SYSTEM,
      user: `MISSION (${m.skill}): ${m.title}\nCRITERIA: ${JSON.stringify(m.acceptanceCriteria)}\nREPO: ${repo}\nWRITE-UP: ${writeup}\nReturn missionId "${m.id}".`,
      post: (v) => ({ ...v, missionId: m.id, passed: v.passed && urlOk }),
    },
    () => verifyMissionOffline(m, repo, writeup),
  );
}
