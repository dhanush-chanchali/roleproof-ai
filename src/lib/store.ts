"use client";

import { useMemo } from "react";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { AnswerEvaluation, MatchResult, MissionVerification, RunResult, WorkspaceInput } from "./schemas";
import { buildGraph, EMPTY_PROGRESS, type Progress } from "./graph";
import { classify, computeMatch, diffMatches, type Change } from "./match";
import { EMPTY_CAREER, uid, XP, type Activity, type ActivityType, type CareerState } from "./career";
import { careerProgress, withCareer } from "./evidence";
import { useShallow } from "zustand/react/shallow";

export type MissionStatus = "todo" | "doing" | "submitted" | "verified";
export type MissionState = { status: MissionStatus; repo?: string; writeup?: string; verification?: MissionVerification };
export type ImprovementState = { status: "pending" | "accepted" | "rejected"; text?: string; confirmed?: boolean };
export type HistoryPoint = { at: string; fit: number; readiness: number; label: string };
export type Reassessment = { at: string; beforeFit: number; afterFit: number; beforeReady: number; afterReady: number; changes: Change[] };

export type Interview = {
  project: string;
  questions: { id: string; q: string; dimension: string }[];
  answers: Record<string, string>;
  bullets: { original: string; improved: string; facts: string[]; status: "pending" | "approved" | "rejected" }[];
  updatedAt: string;
};

export type ResumeTemplate = "classic" | "modern" | "compact";
export type ResumeDraft = {
  template: ResumeTemplate;
  headline: string;
  summary: string;
  contact: string;
  skillsOverride: string;
  hidden: Record<string, boolean>;
};

export type Workspace = {
  id: string;
  createdAt: string;
  input: WorkspaceInput & { jobId?: string };
  run: RunResult | null;
  baseline: MatchResult | null;
  progress: Progress;
  evaluations: Record<string, { answer: string; evaluation: AnswerEvaluation }>;
  missions: Record<string, MissionState>;
  improvements: Record<string, ImprovementState>;
  /** Techsnap articles the candidate marked as read (articleId → ISO date). Optional: older saves lack it. */
  readArticles?: Record<string, string>;
  /** Achievement Elicitation interviews, keyed by project name. */
  interviews?: Record<string, Interview>;
  /** Candidate's own explanations for claims that need validation (self-reported — never raises a level). */
  clarifications?: Record<string, { text: string; at: string }>;
  /** Resume Builder edits + chosen template. */
  resumeDraft?: ResumeDraft;
  history: HistoryPoint[];
  lastReassess: Reassessment | null;
  lastAssessed: MatchResult | null;
};

type State = CareerState & {
  workspaces: Record<string, Workspace>;
  activeId: string | null;
  demoMode: boolean;
  draft: (WorkspaceInput & { jobId?: string }) | null;
  setDemoMode: (v: boolean) => void;
  setDraft: (d: (WorkspaceInput & { jobId?: string }) | null) => void;
  createWorkspace: (input: WorkspaceInput & { jobId?: string }) => string;
  setActive: (id: string) => void;
  setRun: (id: string, run: RunResult) => void;
  update: (id: string, fn: (w: Workspace) => Workspace) => void;
  reset: () => void;
  /** Update user-level career data. */
  patch: (fn: (s: CareerState) => Partial<CareerState>) => void;
  /** Log a meaningful activity (drives streaks, XP and badges). */
  log: (type: ActivityType, label: string, ref?: string) => void;
};

/**
 * localStorage, always wrapped in try/catch (private mode, quota, SSR), and namespaced per signed-in user
 * so two people sharing a browser never see each other's data. With no user, nothing is read or written.
 */
let storageUser: string | null = null;
const userKey = (k: string) => `${k}:${storageUser}`;
const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      if (!storageUser || typeof window === "undefined") return null;
      return window.localStorage.getItem(userKey(k));
    } catch {
      return null;
    }
  },
  setItem: (k, v) => {
    try {
      if (!storageUser) return;
      window.localStorage.setItem(userKey(k), v);
    } catch {
      /* quota exceeded or storage disabled — keep working in memory */
    }
  },
  removeItem: (k) => {
    try {
      if (!storageUser) return;
      window.localStorage.removeItem(userKey(k));
    } catch {
      /* ignore */
    }
  },
};

const newId = () => `ws_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const useStore = create<State>()(
  persist(
    (set) => ({
      ...EMPTY_CAREER,
      workspaces: {},
      activeId: null,
      demoMode: false,
      draft: null,
      setDemoMode: (v) => set({ demoMode: v }),
      setDraft: (d) => set({ draft: d }),
      createWorkspace: (input) => {
        const id = newId();
        const ws: Workspace = {
          id,
          createdAt: new Date().toISOString(),
          input,
          run: null,
          baseline: null,
          progress: EMPTY_PROGRESS,
          evaluations: {},
          missions: {},
          improvements: {},
          history: [],
          lastReassess: null,
          lastAssessed: null,
        };
        set((s) => ({ workspaces: { ...s.workspaces, [id]: ws }, activeId: id }));
        return id;
      },
      setActive: (id) => set({ activeId: id }),
      setRun: (id, run) =>
        set((s) => {
          const w = s.workspaces[id];
          if (!w) return s;
          const graph = buildGraph(run.profile, run.job, run.proof.items, EMPTY_PROGRESS);
          const m = computeMatch(run.profile, run.job, graph);
          const missions = Object.fromEntries(run.strategy.missions.map((x) => [x.id, { status: "todo" as MissionStatus }]));
          const improvements = Object.fromEntries(run.strategy.improvements.map((x) => [x.id, { status: "pending" as const }]));
          return {
            workspaces: {
              ...s.workspaces,
              [id]: {
                ...w,
                run,
                baseline: m,
                lastAssessed: m,
                progress: EMPTY_PROGRESS,
                evaluations: {},
                missions,
                improvements,
                lastReassess: null,
                history: [{ at: run.ranAt, fit: m.overallFit, readiness: m.readiness, label: "Initial" }],
              },
            },
          };
        }),
      update: (id, fn) => set((s) => (s.workspaces[id] ? { workspaces: { ...s.workspaces, [id]: fn(s.workspaces[id]) } } : s)),
      reset: () => set({ workspaces: {}, activeId: null, draft: null, ...EMPTY_CAREER }),
      patch: (fn) => set((s) => fn(s)),
      log: (type, label, ref) =>
        set((s) => {
          // Same action on the same item counts once (e.g. re-completing a lesson).
          if (ref && s.activity.some((a) => a.type === type && a.ref === ref)) return s;
          const a: Activity = { id: uid("act"), type, at: new Date().toISOString(), xp: XP[type], label, ref };
          return { activity: [...s.activity, a].slice(-2000) };
        }),
    }),
    {
      name: "roleproof:v2",
      storage: createJSONStorage(() => safeStorage),
      version: 2,
      skipHydration: true,
      merge: (persisted, current) => ({ ...current, ...EMPTY_CAREER, ...(persisted as Partial<State>) }),
    },
  ),
);

const BLANK = { workspaces: {}, activeId: null, draft: null, demoMode: false, ...EMPTY_CAREER };

/** Point persistence at a user's namespace and load their data (or a clean slate). */
export async function switchUser(userId: string | null) {
  storageUser = null;
  useStore.setState(BLANK);
  storageUser = userId;
  if (userId) await useStore.persist.rehydrate();
}

/** Remove everything stored on this device for the current user. */
export function wipeLocalData() {
  try {
    if (storageUser) window.localStorage.removeItem(`roleproof:v2:${storageUser}`);
  } catch {
    /* ignore */
  }
  storageUser = null;
  useStore.setState(BLANK);
}

export function useActive(): Workspace | null {
  return useStore((s) => (s.activeId ? s.workspaces[s.activeId] ?? null : null));
}

/** Evidence graph, live match and buckets — recomputed deterministically from the workspace. */
/** User-level evidence (passed simulations, issuer-verified certifications, learning) for every workspace. */
export function useCareerEvidence() {
  const src = useStore(useShallow((s) => ({ sims: s.sims, certs: s.certs, learning: s.learning, tests: s.tests })));
  return useMemo(() => careerProgress(src), [src]);
}

export function useDerived(w: Workspace | null) {
  const extra = useCareerEvidence();
  return useMemo(() => {
    if (!w?.run) return null;
    const { profile, job, proof } = w.run;
    const graph = buildGraph(profile, job, proof.items, withCareer(w.progress, extra));
    const accepted = Object.values(w.improvements).filter((i) => i.status === "accepted").length;
    const match = computeMatch(profile, job, graph, { acceptedRewrites: accepted });
    const buckets = classify(graph, match);
    return { graph, match, buckets, profile, job, proof };
  }, [w, extra]);
}

export function reassess(w: Workspace): Workspace {
  if (!w.run) return w;
  const { profile, job, proof } = w.run;
  const graph = buildGraph(profile, job, proof.items, withCareer(w.progress, careerProgress(useStore.getState())));
  const accepted = Object.values(w.improvements).filter((i) => i.status === "accepted").length;
  const after = computeMatch(profile, job, graph, { acceptedRewrites: accepted });
  const before = w.lastAssessed ?? w.baseline ?? after;
  const point: HistoryPoint = { at: new Date().toISOString(), fit: after.overallFit, readiness: after.readiness, label: `Reassess ${w.history.length}` };
  return {
    ...w,
    lastAssessed: after,
    history: [...w.history, point],
    lastReassess: { at: point.at, beforeFit: before.overallFit, afterFit: after.overallFit, beforeReady: before.readiness, afterReady: after.readiness, changes: diffMatches(before, after) },
  };
}
