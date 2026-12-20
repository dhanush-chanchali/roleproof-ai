/**
 * Adaptive Career Roadmap — pure. Built from the CURRENT evidence graph's gaps for a target, so it adapts
 * as soon as a challenge, defense, course quiz or credential changes the evidence: closed gaps fall away,
 * and their completed steps are kept as "done" from the activity history.
 */
import type { CareerState } from "./career";
import { gapIntelligence, type GapItem } from "./gaps";
import { coursesFor, simsFor } from "./recommend";
import { LEVEL_RANK, type EvidenceGraph, type JobRequirements, type MatchResult } from "./schemas";
import { canonical } from "./taxonomy";

export type StepKind = "communicate" | "defend" | "learn" | "simulate" | "test" | "apply";
export type Step = { id: string; kind: StepKind; title: string; detail: string; skill?: string; hours: number; href: string; done: boolean };
export type Stage = { week: number; title: string; hours: number; steps: Step[] };
export type Roadmap = { stages: Stage[]; totalHours: number; capacity: number; overflow: Step[]; doneCount: number; gapCount: number; readiness: number };

const KIND_TITLE: Record<StepKind, string> = { communicate: "Say it", defend: "Defend it", learn: "Learn it", simulate: "Prove it", test: "Check it", apply: "Apply" };
export const STEP_META = KIND_TITLE;

type Ctx = { job: JobRequirements; graph: EvidenceGraph; match: MatchResult; career: Pick<CareerState, "sims" | "learning" | "tests" | "certs" | "applications">; weeks: number; hoursPerWeek: number; defendedSkills: string[] };

function stepsFor(g: GapItem, ctx: Ctx): Step[] {
  const sk = g.skill;
  const key = canonical(sk);
  const out: Step[] = [];
  const passedSim = ctx.career.sims.some((s) => s.result?.passed && s.result.competencies.some((c) => canonical(c.skill) === key && c.score >= 60));
  if (g.kind === "communication") {
    out.push({ id: `com-${key}`, kind: "communicate", skill: sk, hours: 1, href: "/achievements", title: `Put ${sk} on your resume`, detail: "Your evidence proves it but your resume never says it. Run the achievement interview and approve a bullet that names it.", done: false });
    return out;
  }
  if (g.kind === "evidence") {
    const defended = ctx.defendedSkills.map(canonical).includes(key);
    out.push({ id: `def-${key}`, kind: "defend", skill: sk, hours: 1, href: "/defense", title: `Defend your ${sk} claim`, detail: "Answer project-specific questions about how you used it.", done: defended });
  }
  const course = coursesFor(sk, 1)[0];
  if (g.kind !== "evidence" && course) {
    const p = ctx.career.learning[course.id];
    const done = !!p?.completedAt;
    out.push({ id: `learn-${key}-${course.id}`, kind: "learn", skill: sk, hours: g.kind === "transferable" ? Math.max(3, Math.round(course.hours / 2)) : course.hours, href: `/learn/${course.id}`, title: `${g.kind === "transferable" ? "Bridge to" : "Learn"} ${sk}: ${course.title}`, detail: g.kind === "transferable" && g.related ? `You already have ${g.related}; focus on the modules that differ.` : `${course.modules.length} modules with quizzes. Learning alone doesn't prove the skill — the next step does.`, done });
  }
  const sim = simsFor(sk, 1)[0];
  if (sim) out.push({ id: `sim-${key}-${sim.id}`, kind: "simulate", skill: sk, hours: Math.max(1, Math.round(sim.minutes / 60)), href: `/simulations?template=${sim.id}&company=${encodeURIComponent(ctx.job.company ?? "")}&role=${encodeURIComponent(ctx.job.role)}`, title: `Prove ${sk}: ${sim.title}`, detail: `A ${sim.minutes}-minute job-realistic task. Passing (≥70) makes ${sk} Verified.`, done: passedSim });
  return out;
}

export function buildRoadmap(ctx: Ctx): Roadmap {
  const gaps = gapIntelligence(ctx.graph, ctx.match);
  // Already-closed skills from earlier work stay visible as done steps so progress isn't invisible.
  const closed: Step[] = [];
  for (const n of ctx.graph.skills) {
    if (!n.requiredBy.length || LEVEL_RANK[n.level] < 3) continue;
    const src = n.sources.find((s) => s.type === "simulation" || s.type === "certification" || s.type === "mission");
    if (src) closed.push({ id: `closed-${n.skill}`, kind: src.type === "simulation" ? "simulate" : "learn", skill: n.skill, hours: 0, href: "/passport", title: `${n.skill} verified`, detail: src.label, done: true });
  }
  const pending = gaps.flatMap((g) => stepsFor(g, ctx));
  const steps = [...pending];

  const mustTopics = ctx.job.requirements.filter((r) => r.type === "must-have").length;
  const tested = ctx.career.tests.some((t) => t.mode === "role" && t.total && t.correct / t.total >= 0.7);
  steps.push({ id: "test-role", kind: "test", hours: 1, href: "/tests", title: `Role mock test for ${ctx.job.role}`, detail: `Timed practice across the ${mustTopics} must-have areas; review weak topics.`, done: tested });
  const applied = ctx.career.applications.some((a) => ["applied", "assessment", "interview", "offer"].includes(a.status));
  steps.push({ id: "apply", kind: "apply", hours: 2, href: "/jobs", title: "Shortlist and apply to matching roles", detail: "Use Job Discovery to find Strong/Potential matches, save them to the tracker and apply on the source site.", done: applied });

  // Order: quick wins (say it, defend it) → learn → prove → check → apply. Pack into weekly capacity.
  const order: Record<StepKind, number> = { communicate: 0, defend: 1, learn: 2, simulate: 3, test: 4, apply: 5 };
  const todo = steps.filter((s) => !s.done).sort((a, b) => order[a.kind] - order[b.kind]);
  const weeks = Math.max(1, Math.min(26, ctx.weeks));
  const cap = Math.max(2, Math.min(60, ctx.hoursPerWeek));
  const stages: Stage[] = Array.from({ length: weeks }, (_, i) => ({ week: i + 1, title: "", hours: 0, steps: [] }));
  const overflow: Step[] = [];
  let w = 0;
  for (const s of todo) {
    // The apply step always lands in the final week.
    const target = s.kind === "apply" ? weeks - 1 : w;
    let placed = false;
    for (let k = target; k < weeks; k++) {
      if (stages[k].hours + s.hours <= cap || (stages[k].steps.length === 0 && s.hours > cap)) {
        stages[k].steps.push(s);
        stages[k].hours += s.hours;
        if (s.kind !== "apply") w = k;
        placed = true;
        break;
      }
    }
    if (!placed) overflow.push(s);
  }
  stages.forEach((st) => {
    const kinds = Array.from(new Set(st.steps.map((s) => s.kind)));
    st.title = kinds.length ? kinds.map((k) => KIND_TITLE[k]).join(" · ") : "Buffer — revise and catch up";
  });
  const done = [...closed, ...steps.filter((s) => s.done)];
  if (done.length) stages[0].steps.unshift(...done.map((d) => ({ ...d, hours: 0 })));
  return { stages, totalHours: todo.reduce((a, s) => a + s.hours, 0), capacity: weeks * cap, overflow, doneCount: done.length, gapCount: gaps.length, readiness: ctx.match.readiness };
}
