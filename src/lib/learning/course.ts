/** Course progress + deterministic "learning companion" analysis. Pure — no store or React imports. */
import type { CourseProgress, QuizAttempt } from "../career";
import type { Course, Lesson, MockQuestion, MockTopic } from "../content/types";
import { MOCK_TOPICS } from "../content/types";
import { LEARN_PASS, TOPIC_SKILLS } from "../evidence";
import { canonical } from "../taxonomy";

export const freshProgress = (at = new Date().toISOString()): CourseProgress => ({ startedAt: at, lessons: {}, quizzes: {} });

export const lessonTotal = (c: Course) => c.modules.reduce((n, m) => n + m.lessons.length, 0);

export function lessonsDone(c: Course, p: CourseProgress | undefined): number {
  if (!p) return 0;
  return c.modules.reduce((n, m) => n + m.lessons.filter((l) => p.lessons[l.id]).length, 0);
}

export const pctOf = (a: QuizAttempt) => (a.total ? Math.round((a.score / a.total) * 100) : 0);

/** Best quiz percentage for a module, or null when never attempted. */
export function bestQuiz(p: CourseProgress | undefined, moduleId: string): number | null {
  const xs = p?.quizzes[moduleId];
  if (!xs?.length) return null;
  return Math.max(...xs.map(pctOf));
}

export function moduleDone(c: Course, p: CourseProgress | undefined, moduleId: string): boolean {
  const m = c.modules.find((x) => x.id === moduleId);
  if (!m || !p) return false;
  const lessons = m.lessons.every((l) => p.lessons[l.id]);
  const quiz = m.quiz.length === 0 || (bestQuiz(p, m.id) ?? 0) >= LEARN_PASS;
  return lessons && quiz;
}

/** All lessons done and every module quiz has a best score ≥ LEARN_PASS. */
export function isCourseComplete(c: Course, p: CourseProgress | undefined): boolean {
  return !!p && c.modules.every((m) => moduleDone(c, p, m.id));
}

export function courseStatus(c: Course, p: CourseProgress | undefined): "new" | "in-progress" | "complete" {
  if (!p) return "new";
  if (p.completedAt) return "complete";
  const touched = Object.keys(p.lessons).length > 0 || Object.keys(p.quizzes).length > 0;
  return touched ? "in-progress" : "new";
}

/** Most recent activity timestamp on a course (for sorting "Continue learning"). */
export function lastTouched(p: CourseProgress): string {
  const ts = [p.startedAt, ...Object.values(p.lessons), ...Object.values(p.quizzes).flatMap((xs) => xs.map((x) => x.at))];
  return ts.sort().at(-1) ?? p.startedAt;
}

/** First lesson not yet completed (for "resume" links). */
export function nextLesson(c: Course, p: CourseProgress | undefined): { moduleId: string; lesson: Lesson } | null {
  for (const m of c.modules) for (const l of m.lessons) if (!p?.lessons[l.id]) return { moduleId: m.id, lesson: l };
  return null;
}

/* ---------------- Weak-topic analysis ---------------- */

export type WeakTopic = { topic: string; misses: number; attempts: number; stillWeak: boolean; moduleIds: string[] };

/**
 * Aggregate wrongTopics across every quiz attempt. A topic is "still weak" when the latest attempt of a module
 * that tests it still got it wrong; topics only missed in older attempts are shown as improving.
 */
export function weakTopics(c: Course, p: CourseProgress | undefined): WeakTopic[] {
  if (!p) return [];
  const map = new Map<string, WeakTopic>();
  for (const m of c.modules) {
    const xs = p.quizzes[m.id] ?? [];
    if (!xs.length) continue;
    const latest = new Set(xs[xs.length - 1].wrongTopics);
    for (const a of xs) {
      for (const t of a.wrongTopics) {
        const cur = map.get(t) ?? { topic: t, misses: 0, attempts: 0, stillWeak: false, moduleIds: [] };
        cur.misses += 1;
        if (!cur.moduleIds.includes(m.id)) cur.moduleIds.push(m.id);
        if (latest.has(t)) cur.stillWeak = true;
        map.set(t, cur);
      }
    }
    for (const w of Array.from(map.values())) if (w.moduleIds.includes(m.id)) w.attempts = Math.max(w.attempts, xs.length);
  }
  return Array.from(map.values()).sort((a, b) => Number(b.stillWeak) - Number(a.stillWeak) || b.misses - a.misses || a.topic.localeCompare(b.topic));
}

const STOP = new Set(["and", "the", "with", "for", "from", "into", "vs", "of", "in", "on", "to", "a", "an", "basics", "using", "how", "what"]);
export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s/-]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w.length >= 3 && !STOP.has(w))
    .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w));
}

/** How strongly a piece of text relates to a topic label: full phrase = 3, each shared token = 1. */
export function topicScore(topic: string, text: string): number {
  const t = text.toLowerCase();
  if (t.includes(topic.toLowerCase())) return 3;
  const have = new Set(tokens(text));
  return tokens(topic).filter((w) => have.has(w)).length;
}

export type Revision = { moduleId: string; lesson: Lesson; topics: string[] };

/** Lessons whose title / key points mention a weak topic. Lessons in the module that tested the topic rank first. */
export function revisionLessons(c: Course, weak: WeakTopic[], max = 4): Revision[] {
  const out = new Map<string, Revision & { score: number }>();
  for (const w of weak.filter((x) => x.stillWeak).concat(weak.filter((x) => !x.stillWeak)).slice(0, 6)) {
    for (const m of c.modules) {
      const own = w.moduleIds.includes(m.id);
      for (const l of m.lessons) {
        const s = topicScore(w.topic, [l.title, ...l.keyPoints].join(" \n "));
        if (s === 0) continue;
        const score = s + (own ? 2 : 0) + (w.stillWeak ? 1 : 0);
        const cur = out.get(l.id) ?? { moduleId: m.id, lesson: l, topics: [], score: 0 };
        if (!cur.topics.includes(w.topic)) cur.topics.push(w.topic);
        cur.score += score;
        out.set(l.id, cur);
      }
    }
  }
  return Array.from(out.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((r) => ({ moduleId: r.moduleId, lesson: r.lesson, topics: r.topics }));
}

/* ---------------- Course ↔ mock-test topics ---------------- */

const EXTRA_TOPIC_SKILLS: Partial<Record<MockTopic, string[]>> = {
  javascript: ["Node.js", "Express.js", "DOM Manipulation", "TypeScript"],
  dsa: ["Problem Solving"],
  dbms: ["SQL", "PostgreSQL"],
  sql: ["Databases", "PostgreSQL"],
  "system-design": ["API Design", "Caching", "REST APIs"],
  cloud: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "CI/CD"],
  networks: ["Networking"],
  ml: ["scikit-learn", "Model Evaluation", "Feature Engineering", "LLMs", "NLP", "Deep Learning"],
  oop: ["Java", "Clean Code"],
  git: ["CI/CD"],
};

/** Mock-test topics that practise a course's skills. */
export function courseMockTopics(c: Course): MockTopic[] {
  const skills = new Set(c.skills.map((s) => canonical(s)));
  return MOCK_TOPICS.filter((t) => [...(TOPIC_SKILLS[t] ?? []), ...(EXTRA_TOPIC_SKILLS[t] ?? [])].some((s) => skills.has(canonical(s))));
}

/** Small deterministic PRNG (mulberry32) seeded from a string. */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(xs: readonly T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Review questions from the mock bank: subtopics matching a weak topic score highest, then questions from the
 * course's mock topics. `seed` varies the pick so "new set" gives different questions.
 */
export function practiceQuestions(c: Course, weak: WeakTopic[], bank: readonly MockQuestion[], seed: string, n = 3): MockQuestion[] {
  const topics = new Set(courseMockTopics(c));
  const rnd = seeded(`${c.id}:${seed}`);
  const pool = topics.size ? bank.filter((q) => topics.has(q.topic)) : bank;
  const scored = shuffle(pool, rnd)
    .map((q) => ({ q, s: 1 + rnd() * 1.5 + Math.max(0, ...weak.map((w) => topicScore(w.topic, `${q.subtopic} ${q.q}`) * (w.stillWeak ? 2 : 1))) }))
    .sort((a, b) => b.s - a.s);
  const out: MockQuestion[] = [];
  const subs = new Set<string>();
  for (const x of scored) {
    if (out.length >= n) break;
    if (subs.has(`${x.q.topic}:${x.q.subtopic}`) && scored.length > n * 2) continue;
    subs.add(`${x.q.topic}:${x.q.subtopic}`);
    out.push(x.q);
  }
  return out;
}
