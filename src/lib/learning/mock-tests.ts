/** Mock-test types and topic metadata shared by the /tests page and /api/mock-tests. Pure — no answers here. */
import type { MockQuestion, MockTopic } from "../content/types";

export type TestMode = "topic" | "role" | "company" | "aptitude";
export type TestDifficulty = "mixed" | "easy" | "medium" | "hard";
export const TEST_ROLES = ["backend", "frontend", "fullstack", "data", "ml", "devops"] as const;
export type TestRole = (typeof TEST_ROLES)[number];

/** A question as sent to the client: no answer, no explanation. */
export type PublicQuestion = Omit<MockQuestion, "answer" | "explanation">;

export type TestSpec = {
  title: string;
  mode: TestMode;
  topics: MockTopic[];
  timeLimitS: number;
  seed: string;
  difficulty: TestDifficulty;
  /** Shown above the test, e.g. the company-practice disclaimer. */
  disclaimer?: string;
  /** Set when not enough questions matched the requested difficulty. */
  note?: string;
  questions: PublicQuestion[];
};

export type GradedQuestion = { id: string; chosen: number | null; correct: boolean; answer: number; explanation: string; subtopic: string; topic: MockTopic };
export type GradeResult = { results: GradedQuestion[]; total: number; correct: number; bySubtopic: Record<string, { correct: number; total: number }> };

export const TOPIC_LABEL: Record<MockTopic, string> = {
  python: "Python", javascript: "JavaScript", java: "Java", react: "React", sql: "SQL", dsa: "Data Structures & Algorithms", oop: "OOP",
  os: "Operating Systems", networks: "Computer Networks", dbms: "DBMS", git: "Git", ml: "Machine Learning", "system-design": "System Design",
  cloud: "Cloud", "aptitude-quant": "Quantitative Aptitude", "aptitude-logical": "Logical Reasoning", verbal: "Verbal Ability",
};

export const ROLE_LABEL: Record<TestRole, string> = {
  backend: "Backend Developer", frontend: "Frontend Developer", fullstack: "Full-stack Developer", data: "Data Analyst", ml: "ML Engineer", devops: "DevOps Engineer",
};

/** Role family → topic mix. A topic listed twice gets twice the share of questions. */
export const ROLE_MIX: Record<TestRole, MockTopic[]> = {
  backend: ["sql", "dbms", "dsa", "oop", "system-design", "javascript", "java", "sql", "dsa"],
  frontend: ["javascript", "react", "dsa", "git", "javascript", "react"],
  fullstack: ["javascript", "react", "sql", "dsa", "system-design", "git", "dbms"],
  data: ["sql", "python", "ml", "aptitude-quant", "sql", "python"],
  ml: ["python", "ml", "dsa", "aptitude-quant", "ml", "python"],
  devops: ["cloud", "git", "os", "networks", "system-design", "cloud"],
};

/** Company-oriented practice: DSA / aptitude / core CS heavy, like typical campus online assessments. */
export const COMPANY_MIX: MockTopic[] = ["dsa", "dsa", "dsa", "aptitude-quant", "aptitude-quant", "aptitude-logical", "aptitude-logical", "verbal", "oop", "os", "networks", "dbms", "sql"];
export const APTITUDE_MIX: MockTopic[] = ["aptitude-quant", "aptitude-logical", "verbal"];

export const companyDisclaimer = (company: string) =>
  `Company-oriented practice for ${company || "campus placements"}: a DSA, aptitude and core-CS mix modelled on common online-assessment patterns. This is NOT ${company ? `${company}'s` : "any company's"} real test and uses no leaked questions.`;

/** Revision material per topic: cheat-sheet id and course id (validated against the catalogue at use site). */
export const TOPIC_REVISION: Record<MockTopic, { sheet?: string; course?: string }> = {
  python: { sheet: "cs-python", course: "c-python" },
  javascript: { sheet: "cs-javascript", course: "c-javascript" },
  java: { sheet: "cs-java", course: "c-java" },
  react: { sheet: "cs-react", course: "c-react" },
  sql: { sheet: "cs-sql", course: "c-sql" },
  dsa: { sheet: "cs-dsa", course: "c-dsa" },
  oop: { sheet: "cs-java", course: "c-java" },
  os: { sheet: "cs-linux" },
  networks: { sheet: "cs-cloud", course: "c-cloud" },
  dbms: { sheet: "cs-sql", course: "c-sql" },
  git: { sheet: "cs-git", course: "c-devops" },
  ml: { sheet: "cs-ml", course: "c-ml" },
  "system-design": { sheet: "cs-system-design", course: "c-system-design" },
  cloud: { sheet: "cs-cloud", course: "c-cloud" },
  "aptitude-quant": {},
  "aptitude-logical": {},
  verbal: {},
};

/** Seconds allowed per question (~60–75s, a little extra for code-reading). */
export function secondsFor(q: Pick<MockQuestion, "difficulty" | "kind">): number {
  const base = q.difficulty === "easy" ? 60 : q.difficulty === "medium" ? 68 : 75;
  return q.kind === "code-output" ? base + 7 : base;
}

export const fmtClock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
