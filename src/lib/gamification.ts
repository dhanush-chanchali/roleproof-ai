/** Streaks, XP and badges — computed from meaningful activity only (opening the app never counts). Pure functions. */
import type { Activity, CareerState } from "./career";
import type { Workspace } from "./store";

const dayKey = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const prevDay = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1).toISOString());
};

export type StreakInfo = { current: number; longest: number; activeToday: boolean; days: Set<string> };

export function streakInfo(activity: Activity[], now = new Date()): StreakInfo {
  const days = new Set(activity.map((a) => dayKey(a.at)));
  const today = dayKey(now.toISOString());
  const activeToday = days.has(today);
  // A streak survives until the end of the next day.
  let cursor = activeToday ? today : prevDay(today);
  let current = 0;
  while (days.has(cursor)) {
    current++;
    cursor = prevDay(cursor);
  }
  let longest = 0;
  const sorted = Array.from(days).sort();
  let run = 0;
  let last: string | null = null;
  for (const d of sorted) {
    run = last && prevDay(d) === last ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = d;
  }
  return { current, longest, activeToday, days };
}

export function xpInfo(activity: Activity[]) {
  const xp = activity.reduce((n, a) => n + a.xp, 0);
  // Level n needs 150·n·(n−1)/2 XP: 0, 150, 450, 900, 1500…
  let level = 1;
  while (xp >= (150 * level * (level + 1)) / 2) level++;
  const floor = (150 * (level - 1) * level) / 2;
  const ceil = (150 * level * (level + 1)) / 2;
  return { xp, level, into: xp - floor, span: ceil - floor };
}

export type BadgeDef = { id: string; title: string; criteria: string; tone: "gold" | "blue" | "purple" | "green" };
export type Badge = BadgeDef & { earned: boolean; progress: number };

type Ctx = CareerState & { workspaces: Record<string, Workspace> };

const DEFS: (BadgeDef & { eval: (c: Ctx, s: StreakInfo) => number })[] = [
  { id: "first-analysis", title: "First Resume Analysis", criteria: "Run your first resume-to-job analysis.", tone: "gold", eval: (c) => (Object.values(c.workspaces).some((w) => w.run) ? 1 : 0) },
  {
    id: "github-explorer", title: "GitHub Explorer", criteria: "Analyse GitHub repositories as evidence.", tone: "blue",
    eval: (c) => (c.activity.some((a) => a.type === "github") || Object.values(c.workspaces).some((w) => w.run?.proof.items.some((i) => i.source === "github")) ? 1 : 0),
  },
  {
    id: "pow-pioneer", title: "Proof-of-Work Pioneer", criteria: "Have 3+ repositories mapped to skills in one analysis.", tone: "blue",
    eval: (c) => Math.min(1, Math.max(0, ...Object.values(c.workspaces).map((w) => (w.run?.proof.items.filter((i) => i.source === "github" && i.skills.length).length ?? 0) / 3))),
  },
  {
    id: "skillproof-verified", title: "SkillProof Defended", criteria: "Score 4/5 or more on a project-specific defense question.", tone: "purple",
    eval: (c) => (Object.values(c.workspaces).some((w) => Object.keys(w.progress.defended).length > 0) ? 1 : 0),
  },
  { id: "challenge-solver", title: "Challenge Solver", criteria: "Pass a job-specific work simulation (score ≥ 70).", tone: "green", eval: (c) => (c.sims.some((s) => s.result?.passed) ? 1 : 0) },
  {
    id: "interview-ready", title: "Interview Ready", criteria: "Reach 75% readiness for a target job after reassessment.", tone: "green",
    eval: (c) => Math.min(1, Math.max(0, ...Object.values(c.workspaces).map((w) => (w.lastAssessed?.readiness ?? 0) / 75))),
  },
  { id: "credential", title: "Verified Credential", criteria: "Add a certification confirmed by its issuer.", tone: "green", eval: (c) => (c.certs.some((x) => x.status === "verified") ? 1 : 0) },
  { id: "course-finisher", title: "Course Finisher", criteria: "Complete every lesson in a free course.", tone: "gold", eval: (c) => (Object.values(c.learning).some((p) => p.completedAt) ? 1 : 0) },
  { id: "test-ace", title: "Mock Test Ace", criteria: "Score 80% or more on a mock test.", tone: "gold", eval: (c) => (c.tests.some((t) => t.total && t.correct / t.total >= 0.8) ? 1 : 0) },
  { id: "consistent-learner", title: "Consistent Learner", criteria: "Keep a 7-day streak of meaningful activity.", tone: "gold", eval: (_c, s) => Math.min(1, s.longest / 7) },
  {
    id: "career-explorer", title: "Career Explorer", criteria: "Compare 2+ career targets or track 3+ applications.", tone: "blue",
    eval: (c) => Math.min(1, Math.max(c.targets.length / 2, c.applications.length / 3)),
  },
];

export function badges(c: Ctx): Badge[] {
  const s = streakInfo(c.activity);
  return DEFS.map(({ eval: ev, ...d }) => {
    const progress = Math.max(0, Math.min(1, ev(c, s)));
    return { ...d, progress, earned: progress >= 1 };
  });
}
