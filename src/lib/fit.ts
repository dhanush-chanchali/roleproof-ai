"use client";
/** Candidate fit against any requirement set (live jobs, company profiles, what-if targets) using the same evidence engine. */
import { useMemo } from "react";
import { buildGraph, type Progress } from "./graph";
import { computeMatch } from "./match";
import type { CandidateProfile, JobRequirements, MatchResult, ProjectEvidence } from "./schemas";
import { parseJobOffline } from "./fallback/job";
import { findSkills } from "./taxonomy";
import { slug } from "./text";
import { useActive, useCareerEvidence } from "./store";
import { withCareer } from "./evidence";
import type { JobListing } from "./jobs/types";

export type FitCtx = { profile: CandidateProfile; proof: ProjectEvidence[]; progress: Progress; experienceYears: number };

/** The active workspace's candidate + all evidence, or null if no analysis exists yet. */
export function useFitContext(): FitCtx | null {
  const w = useActive();
  const extra = useCareerEvidence();
  return useMemo(() => {
    if (!w?.run) return null;
    return { profile: w.run.profile, proof: w.run.proof.items, progress: withCareer(w.progress, extra), experienceYears: w.run.profile.experience.length };
  }, [w, extra]);
}

export function requirementsFromSkills(role: string, company: string, skills: { skill: string; weight: number; type: "must-have" | "nice-to-have" }[], seniority: JobRequirements["seniority"] = "entry"): JobRequirements {
  return {
    role,
    company,
    seniority,
    responsibilities: [],
    requirements: skills.map((s) => ({ id: `req-${slug(s.skill)}`, skill: s.skill, type: s.type, weight: s.weight, description: `${s.skill} (${s.type})` })),
  };
}

export function requirementsFromJob(job: JobListing): JobRequirements {
  const parsed = parseJobOffline(`${job.title} – ${job.company}\n${job.description}`);
  if (parsed.requirements.length) return { ...parsed, role: job.title, company: job.company };
  const tagSkills = Array.from(new Set(findSkills(`${job.title} ${job.tags.join(" ")}`).map((h) => h.skill.name)));
  return requirementsFromSkills(job.title, job.company, tagSkills.map((s) => ({ skill: s, weight: 2, type: "must-have" as const })), parsed.seniority);
}

export type FitClass = "Strong match" | "Potential match" | "Stretch opportunity" | "Not currently suitable";
export type Fit = { match: MatchResult; cls: FitClass; reason: string; proven: string[]; claimed: string[]; missing: string[] };

export function fitAgainst(ctx: FitCtx, req: JobRequirements, level: JobListing["level"] = "unknown"): Fit | null {
  if (!req.requirements.length) return null;
  const graph = buildGraph(ctx.profile, req, ctx.proof, ctx.progress);
  const match = computeMatch(ctx.profile, req, graph);
  const proven = match.requirements.filter((r) => r.status === "met").map((r) => r.skill);
  const claimed = match.requirements.filter((r) => r.status === "partial" || r.status === "hidden").map((r) => r.skill);
  const missing = match.requirements.filter((r) => r.status === "missing").map((r) => r.skill);
  const missingMust = match.requirements.filter((r) => r.status === "missing" && r.type === "must-have").map((r) => r.skill);
  const senior = level === "senior" || req.seniority === "senior" || req.seniority === "mid";
  let cls: FitClass;
  if (senior && ctx.experienceYears < 2) cls = match.overallFit >= 60 ? "Stretch opportunity" : "Not currently suitable";
  else if (match.overallFit >= 72 && missingMust.length <= 1) cls = "Strong match";
  else if (match.overallFit >= 55) cls = "Potential match";
  else if (match.overallFit >= 40) cls = "Stretch opportunity";
  else cls = "Not currently suitable";
  const lead = senior && ctx.experienceYears < 2 ? "This is a mid/senior-level role and your profile shows limited professional experience. " : "";
  const reason =
    lead +
    (proven.length ? `Evidence covers ${proven.slice(0, 3).join(", ")}${proven.length > 3 ? ` +${proven.length - 3}` : ""}. ` : "None of its requirements are backed by evidence yet. ") +
    (claimed.length ? `${claimed.slice(0, 3).join(", ")} ${claimed.length === 1 ? "is" : "are"} claimed but unproven. ` : "") +
    (missingMust.length ? `Missing must-haves: ${missingMust.slice(0, 3).join(", ")}.` : missing.length ? `Gaps are only nice-to-haves (${missing.slice(0, 2).join(", ")}).` : "No missing skills.");
  return { match, cls, reason, proven, claimed, missing };
}

export const FIT_TONE: Record<FitClass, string> = {
  "Strong match": "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/30",
  "Potential match": "bg-lvl-demonstrated/10 text-lvl-demonstrated ring-lvl-demonstrated/30",
  "Stretch opportunity": "bg-warn/10 text-warn ring-warn/30",
  "Not currently suitable": "bg-surface-2 text-muted ring-border",
};
