import type { Gig } from "@/data/techsnap";
import type { Buckets, CandidateProfile, EvidenceGraph, JobRequirements, MatchResult, RequirementMatch, SkillNode, Subscores } from "./schemas";
import { LEVEL_RANK } from "./schemas";
import { canonical, childrenOf, findSkills } from "./taxonomy";
import { clamp, listJoin } from "./text";

const COVERAGE = { met: 1, partial: 0.6, hidden: 0.5, missing: 0 } as const;

function nodeFor(g: EvidenceGraph, skill: string): { node: SkillNode | null; via: string | null } {
  const c = canonical(skill);
  const direct = g.skills.find((s) => s.skill === c);
  // A proven child skill (e.g. Jest for "Testing", Express for "REST APIs") also counts.
  const kids = childrenOf(c);
  const child = g.skills
    .filter((s) => kids.includes(s.skill))
    .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.confidence - a.confidence)[0];
  if (direct && (!child || LEVEL_RANK[direct.level] >= LEVEL_RANK[child.level])) return { node: direct, via: null };
  if (child && LEVEL_RANK[child.level] >= 1) return { node: { ...child, confidence: Math.round(child.confidence * 0.9) }, via: child.skill };
  return { node: direct ?? null, via: null };
}

export function matchRequirements(g: EvidenceGraph, job: JobRequirements): RequirementMatch[] {
  return job.requirements.map((r) => {
    const { node, via } = nodeFor(g, r.skill);
    const viaTxt = via ? ` (via ${via})` : "";
    if (!node) {
      return { reqId: r.id, skill: r.skill, type: r.type, weight: r.weight, status: "missing", level: null, confidence: 0, evidence: [], reasoning: `No trace of ${r.skill} in your resume, GitHub or Techsnap evidence.` };
    }
    const status: RequirementMatch["status"] = LEVEL_RANK[node.level] >= 1 ? "met" : node.explicit ? "partial" : "hidden";
    const proof = node.sources.filter((s) => s.type !== "resume" && s.type !== "hidden");
    const reasoning =
      status === "met"
        ? `${node.level === "VERIFIED" ? "Verified" : node.level === "DEFENDED" ? "Defended" : "Demonstrated"}${viaTxt} by ${listJoin(Array.from(new Set(proof.map((p) => p.label))), 2)}.`
        : status === "partial"
          ? `Listed on your resume${viaTxt}, but nothing proves it yet.`
          : `Not listed, but your work implies it${viaTxt}. Add it — and prove it.`;
    return { reqId: r.id, skill: r.skill, type: r.type, weight: r.weight, status, level: node.level, confidence: node.confidence, evidence: node.sources.slice(0, 6), reasoning };
  });
}

function subscores(profile: CandidateProfile, job: JobRequirements, reqs: RequirementMatch[], boosts: { acceptedRewrites: number }): Subscores {
  const W = reqs.reduce((a, r) => a + r.weight, 0) || 1;
  const skills = (100 * reqs.reduce((a, r) => a + r.weight * COVERAGE[r.status], 0)) / W;
  const provenW = reqs.filter((r) => r.status === "met").reduce((a, r) => a + r.weight, 0) / W;

  const reqSkills = new Set(job.requirements.map((r) => canonical(r.skill)));
  const expText = profile.experience.flatMap((e) => [e.title, ...e.bullets]).join(" ");
  const expHits = findSkills(expText).map((h) => h.skill.name);
  const expRel = expHits.length ? expHits.filter((s) => reqSkills.has(s)).length / expHits.length : 0;
  const experienceRelevance = 30 + Math.min(30, profile.experience.length * 15) + 40 * expRel;

  const projects = 25 + Math.min(30, profile.projects.length * 10) + 45 * provenW;

  const bullets = [...profile.experience.flatMap((e) => e.bullets), ...profile.projects.flatMap((p) => p.bullets)];
  const withNumbers = bullets.filter((b) => /\d/.test(b)).length;
  const impact = 30 + (bullets.length ? (60 * withNumbers) / bullets.length : 0) + Math.min(15, boosts.acceptedRewrites * 4);

  const titles = new Set(profile.sections.map((s) => s.title));
  const words = profile.sections.flatMap((s) => s.lines).join(" ").split(/\s+/).length;
  const atsReadability =
    (profile.email ? 15 : 0) +
    (titles.has("Education") ? 15 : 0) +
    (titles.has("Skills") ? 20 : 0) +
    (titles.has("Experience") || titles.has("Projects") ? 20 : 0) +
    (bullets.length >= 4 ? 15 : 5) +
    (words >= 150 && words <= 900 ? 15 : 5) +
    Math.min(10, boosts.acceptedRewrites * 3);

  const yrs = profile.experience.length;
  const seniorityFit = { intern: 92, entry: yrs >= 1 ? 88 : 80, junior: yrs >= 1 ? 78 : 62, mid: 40, senior: 22 }[job.seniority];

  const r = (n: number) => clamp(Math.round(n));
  return { skills: r(skills), experienceRelevance: r(experienceRelevance), projects: r(projects), impact: r(impact), atsReadability: r(atsReadability), seniorityFit: r(seniorityFit) };
}

export function computeMatch(profile: CandidateProfile, job: JobRequirements, g: EvidenceGraph, boosts = { acceptedRewrites: 0 }): MatchResult {
  const requirements = matchRequirements(g, job);
  const s = subscores(profile, job, requirements, boosts);
  const overallFit = clamp(Math.round(s.skills * 0.4 + s.projects * 0.2 + s.experienceRelevance * 0.1 + s.impact * 0.1 + s.atsReadability * 0.1 + s.seniorityFit * 0.1));
  const W = requirements.reduce((a, r) => a + r.weight, 0) || 1;
  const readiness = clamp(Math.round(requirements.reduce((a, r) => a + r.weight * r.confidence, 0) / W));
  const verdict = overallFit >= 72 ? "Strong" : overallFit >= 50 ? "Moderate" : "Weak";

  const must = requirements.filter((r) => r.type === "must-have");
  const mustMet = must.filter((r) => r.status === "met");
  const unproven = requirements.filter((r) => r.status === "partial" || r.status === "hidden");
  const missing = requirements.filter((r) => r.status === "missing").sort((a, b) => b.weight - a.weight);
  const why = [
    `You meet ${mustMet.length} of ${must.length} must-haves for ${job.role} with real evidence${mustMet.length ? ` (${listJoin(mustMet.map((r) => r.skill), 3)})` : ""}.`,
    unproven.length
      ? `${unproven.length} requirement${unproven.length > 1 ? "s are" : " is"} only claimed or implied — ${listJoin(unproven.map((r) => r.skill), 3)} — so a recruiter has to take your word for ${unproven.length > 1 ? "them" : "it"}.`
      : `Every skill you claim for this role is backed by evidence.`,
    missing.length
      ? `The biggest gap${missing.length > 1 ? "s are" : " is"} ${listJoin(missing.map((r) => r.skill), 3)}; proving ${missing.length > 1 ? "these" : "this"} would lift your fit the most.`
      : `There are no missing skills — defend and verify what you have to push readiness higher.`,
  ].join(" ");

  return { overallFit, readiness, verdict, why, subscores: s, requirements };
}

export function classify(g: EvidenceGraph, match: MatchResult): Buckets {
  const relevant = (n: SkillNode) => n.explicit || n.hidden || n.requiredBy.length > 0 || LEVEL_RANK[n.level] >= 1;
  const nodes = g.skills.filter(relevant);
  return {
    proven: nodes.filter((n) => LEVEL_RANK[n.level] >= 1 && (n.explicit || n.hidden || n.requiredBy.length)).map((n) => n.skill),
    unproven: nodes.filter((n) => n.level === "CLAIMED" && n.explicit).map((n) => n.skill),
    hidden: nodes.filter((n) => n.level === "CLAIMED" && !n.explicit && n.hidden).map((n) => n.skill),
    missing: match.requirements.filter((r) => r.status === "missing").map((r) => r.skill),
  };
}

export type Change = { skill: string; from: string; to: string; delta: number };

export function diffMatches(before: MatchResult, after: MatchResult): Change[] {
  return after.requirements
    .map((a) => {
      const b = before.requirements.find((x) => x.reqId === a.reqId);
      const from = b?.level ?? "MISSING";
      const to = a.level ?? "MISSING";
      return { skill: a.skill, from, to, delta: a.confidence - (b?.confidence ?? 0) };
    })
    .filter((c) => c.from !== c.to || c.delta !== 0)
    .sort((x, y) => y.delta - x.delta);
}

export function rankGigs(g: EvidenceGraph, gigs: Gig[]) {
  return gigs
    .map((gig) => {
      const per = gig.skills.map((s) => {
        const { node } = nodeFor(g, s);
        return { skill: s, conf: node ? node.confidence : 0, proven: !!node && LEVEL_RANK[node.level] >= 1 };
      });
      const fit = Math.round(per.reduce((a, p) => a + p.conf, 0) / per.length);
      const applyReady = per.every((p) => p.proven) && fit >= 65;
      return { gig, fit, applyReady, missing: per.filter((p) => !p.proven).map((p) => p.skill) };
    })
    .sort((a, b) => b.fit - a.fit);
}
