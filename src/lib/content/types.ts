/**
 * Content types for the learning ecosystem (courses, mock tests, cheat sheets) and work simulations.
 * Data files in /src/data implement these; skill names must be canonical names from /src/lib/taxonomy.ts.
 */

/* ---------------- Courses ---------------- */
export type CourseTrack = "Programming" | "Web" | "Backend" | "Data" | "AI" | "Cloud & DevOps" | "CS Fundamentals";

export type Lesson = {
  id: string;
  title: string;
  minutes: number;
  /** Paragraphs. Inline code may be wrapped in `backticks`. */
  body: string[];
  keyPoints: string[];
  example?: { lang: string; code: string; caption?: string };
  exercise?: { prompt: string; hint: string; solution: string };
};

export type QuizQuestion = {
  id: string;
  q: string;
  options: string[];
  /** Index into options. */
  answer: number;
  explanation: string;
  /** Short topic label used for weak-topic analysis, e.g. "List comprehensions". */
  topic: string;
};

export type CourseModule = { id: string; title: string; summary: string; lessons: Lesson[]; quiz: QuizQuestion[] };

export type FreeResource = { title: string; url: string; provider: string; note: string };

export type Course = {
  id: string;
  title: string;
  track: CourseTrack;
  level: "Beginner" | "Intermediate";
  /** Canonical taxonomy skill names this course teaches. */
  skills: string[];
  summary: string;
  objectives: string[];
  hours: number;
  modules: CourseModule[];
  /** Genuinely free, official/open external resources only. */
  resources: FreeResource[];
};

/* ---------------- Mock tests ---------------- */
export const MOCK_TOPICS = [
  "python", "javascript", "java", "react", "sql", "dsa", "oop", "os", "networks", "dbms", "git", "ml", "system-design", "cloud",
  "aptitude-quant", "aptitude-logical", "verbal",
] as const;
export type MockTopic = (typeof MOCK_TOPICS)[number];

export type MockQuestion = {
  id: string;
  topic: MockTopic;
  difficulty: "easy" | "medium" | "hard";
  kind: "mcq" | "code-output";
  q: string;
  /** For code-output questions: the snippet whose output is asked. */
  code?: string;
  options: string[];
  answer: number;
  explanation: string;
  /** Fine-grained sub-topic for weak-area analysis, e.g. "Joins", "Recursion". */
  subtopic: string;
};

/* ---------------- Cheat sheets ---------------- */
export type CheatItem = { label: string; code?: string; note: string };
export type CheatSheet = {
  id: string;
  title: string;
  category: "Python" | "Java" | "JavaScript" | "React" | "SQL" | "Git" | "Linux" | "DSA" | "Machine Learning" | "System Design" | "Cloud";
  summary: string;
  sections: { title: string; items: CheatItem[] }[];
};

/* ---------------- Work simulations ---------------- */
export type SimKind = "js-function" | "js-debug" | "sql-query" | "written";
export type SimCategory =
  | "Debugging" | "Coding" | "SQL" | "API implementation" | "System design" | "Code review" | "Technical explanation" | "Workplace scenario";
export type SimDifficulty = "intern" | "entry" | "junior";
export type RoleFamily = "frontend" | "backend" | "fullstack" | "data" | "ml" | "devops" | "uiux" | "product";

/** A rubric criterion. Each inner array is a group of alternatives; a group counts as covered if any alternative appears (case-insensitive). */
export type RubricCriterion = {
  id: string;
  label: string;
  /** Job competency this maps to, e.g. "REST API design", "Authentication & security". */
  competency: string;
  /** Canonical taxonomy skill this criterion evidences. */
  skill: string;
  dimension: "understanding" | "quality" | "edge-cases" | "security" | "approach";
  weight: number;
  keywords: string[][];
};

export type SimTest = { name: string; args: unknown[]; expected: unknown; hidden?: boolean; edge?: boolean };

export type SimTemplate = {
  id: string;
  title: string;
  kind: SimKind;
  category: SimCategory;
  roles: RoleFamily[];
  /** Canonical taxonomy skills this challenge produces evidence for. */
  skills: string[];
  difficulty: SimDifficulty;
  minutes: number;
  /** May contain {company}, {role} and {project} placeholders. */
  scenario: string;
  task: string;
  requirements: string[];
  constraints: string[];
  expectedOutcome: string;
  language: "javascript" | "sql" | "text";
  starter: string;
  /** js-function / js-debug: name of the function the candidate must implement. */
  entry?: string;
  tests?: SimTest[];
  sql?: { schema: string; reference: string; orderMatters: boolean };
  rubric: RubricCriterion[];
  /** Reference solution, used to validate tests; shown after submission. */
  reference: string;
};
