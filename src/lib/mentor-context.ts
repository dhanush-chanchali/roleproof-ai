"use client";
/** Builds the candidate context the mentor may use — only when the candidate allows it in settings. */
import { useMemo } from "react";
import { gapIntelligence } from "./gaps";
import { streakInfo } from "./gamification";
import { useWorkspace } from "./hooks";
import { buildRoadmap } from "./roadmap";
import { useStore } from "./store";

export type MentorContext = {
  name: string; targetRole: string; targetCompany: string; readiness: number; fit: number;
  proven: string[]; claimed: string[]; missing: string[];
  gaps: { skill: string; kind: string; why: string }[];
  nextSteps: string[]; projects: string[];
  applications: { role: string; company: string; status: string }[];
  streak: number;
};

export function useMentorContext(): MentorContext | null {
  const ws = useWorkspace();
  const allowed = useStore((s) => s.prefs.mentorUsesProfile);
  const sims = useStore((s) => s.sims);
  const learning = useStore((s) => s.learning);
  const tests = useStore((s) => s.tests);
  const certs = useStore((s) => s.certs);
  const applications = useStore((s) => s.applications);
  const activity = useStore((s) => s.activity);
  const roadmap = useStore((s) => s.roadmap);
  return useMemo(() => {
    if (!allowed || ws.state !== "ready") return null;
    const { d, w } = ws;
    const defendedSkills = (w.run?.defense ?? []).filter((q) => (w.evaluations[q.id]?.evaluation.score ?? 0) >= 4).map((q) => q.skill);
    const plan = buildRoadmap({ job: d.job, graph: d.graph, match: d.match, career: { sims, learning, tests, certs, applications }, weeks: roadmap.weeks, hoursPerWeek: roadmap.hoursPerWeek, defendedSkills });
    const req = d.match.requirements;
    return {
      name: d.profile.name.slice(0, 120),
      targetRole: d.job.role.slice(0, 160),
      targetCompany: (d.job.company ?? "").slice(0, 160),
      readiness: d.match.readiness,
      fit: d.match.overallFit,
      proven: req.filter((r) => r.status === "met" && r.level && r.level !== "CLAIMED").map((r) => r.skill).slice(0, 30),
      claimed: req.filter((r) => r.status === "partial" || (r.status === "met" && r.level === "CLAIMED")).map((r) => r.skill).slice(0, 30),
      missing: req.filter((r) => r.status === "missing").map((r) => r.skill).slice(0, 30),
      gaps: gapIntelligence(d.graph, d.match).slice(0, 12).map((g) => ({ skill: g.skill.slice(0, 80), kind: g.kind, why: g.why.slice(0, 300) })),
      nextSteps: plan.stages.flatMap((s) => s.steps).filter((s) => !s.done).slice(0, 5).map((s) => s.title.slice(0, 200)),
      projects: d.profile.projects.map((p) => `${p.name}${p.tech.length ? ` (${p.tech.slice(0, 4).join(", ")})` : ""}`.slice(0, 160)).slice(0, 10),
      applications: applications.slice(0, 15).map((a) => ({ role: a.job.title.slice(0, 160), company: a.job.company.slice(0, 160), status: a.status })),
      streak: streakInfo(activity).current,
    };
  }, [allowed, ws, sims, learning, tests, certs, applications, activity, roadmap]);
}
