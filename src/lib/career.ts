/** User-level (cross-workspace) career data types: learning, tests, certifications, simulations, applications, mentor. */
import type { Authenticity } from "./certs-authenticity";
import type { MockTopic, RubricCriterion } from "./content/types";
import type { JobListing } from "./jobs/types";

export type ActivityType =
  | "analysis" | "lesson" | "quiz" | "course" | "mock-test" | "simulation" | "mission" | "defense" | "certification" | "github" | "achievement" | "application";

/** Only meaningful actions are logged; opening the app never counts towards streaks. */
export type Activity = { id: string; type: ActivityType; at: string; xp: number; label: string; ref?: string };

export type QuizAttempt = { score: number; total: number; at: string; wrongTopics: string[] };
export type CourseProgress = {
  startedAt: string;
  lessons: Record<string, string>;
  quizzes: Record<string, QuizAttempt[]>;
  completedAt?: string;
};

export type TestAttempt = {
  id: string;
  at: string;
  title: string;
  mode: "topic" | "role" | "company" | "aptitude";
  topics: MockTopic[];
  total: number;
  correct: number;
  durationS: number;
  timeLimitS: number;
  bySubtopic: Record<string, { correct: number; total: number }>;
};

export type CertStatus = "verified" | "pending" | "unable" | "expired" | "candidate";
export type Certification = {
  id: string;
  name: string;
  issuer: string;
  credentialId: string;
  url: string;
  issuedOn: string;
  expiresOn: string;
  fileName?: string;
  status: CertStatus;
  /** How the status was determined, e.g. "Open Badges assertion (issuer-hosted)". */
  method: string;
  detail: string;
  checkedAt?: string;
  skills: string[];
  /** How the candidate added it. */
  source?: "link" | "file" | "text";
  /** Authenticity signals (AI generation, editing, consistency). Advisory only — never sets status. */
  authenticity?: Authenticity;
};

export type SimDimension = RubricCriterion["dimension"] | "correctness";
export type SimResult = {
  score: number;
  passed: boolean;
  dimensions: Partial<Record<SimDimension, number>>;
  tests: { passed: number; total: number; hiddenPassed: number; hiddenTotal: number; details: { name: string; passed: boolean; hidden: boolean; detail?: string }[] };
  competencies: { competency: string; skill: string; score: number }[];
  strengths: string[];
  improvements: string[];
  source: "llm" | "offline";
};
export type SimAttempt = {
  id: string;
  templateId: string;
  workspaceId: string | null;
  company: string;
  role: string;
  difficulty: string;
  title: string;
  startedAt: string;
  submittedAt?: string;
  code: string;
  notes: string;
  result?: SimResult;
};

export const APP_STATUSES = ["saved", "interested", "planned", "applied", "assessment", "interview", "rejected", "offer"] as const;
export type AppStatus = (typeof APP_STATUSES)[number];
export type Application = {
  id: string;
  job: JobListing;
  status: AppStatus;
  notes: string;
  reminder: string;
  createdAt: string;
  updatedAt: string;
  history: { status: AppStatus; at: string }[];
};

export type Target = {
  id: string;
  company: string;
  role: string;
  companyId?: string;
  /** Requirement skills for this target (from live postings, pasted JDs, or a sample JD). */
  skills: { skill: string; weight: number; type: "must-have" | "nice-to-have" }[];
  basis: "live" | "pasted" | "sample";
  createdAt: string;
};

export type ChatSource = { n: number; title: string; kind: string; href?: string; snippet: string };
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string; at: string; sources?: ChatSource[]; agents?: string[]; offline?: boolean; followUps?: string[] };
export type Conversation = { id: string; title: string; createdAt: string; messages: ChatMessage[] };

export type RoadmapSettings = { weeks: number; hoursPerWeek: number; targetId: string | null };

export type CareerState = {
  learning: Record<string, CourseProgress>;
  tests: TestAttempt[];
  certs: Certification[];
  sims: SimAttempt[];
  applications: Application[];
  targets: Target[];
  activity: Activity[];
  chats: Conversation[];
  roadmap: RoadmapSettings;
  prefs: { mentorUsesProfile: boolean };
};

export const EMPTY_CAREER: CareerState = {
  learning: {},
  tests: [],
  certs: [],
  sims: [],
  applications: [],
  targets: [],
  activity: [],
  chats: [],
  roadmap: { weeks: 6, hoursPerWeek: 8, targetId: null },
  prefs: { mentorUsesProfile: true },
};

export const XP: Record<ActivityType, number> = {
  analysis: 50, lesson: 10, quiz: 20, course: 100, "mock-test": 30, simulation: 80, mission: 80, defense: 40, certification: 60, github: 30, achievement: 40, application: 15,
};

export const uid = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
