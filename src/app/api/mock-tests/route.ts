import { NextResponse } from "next/server";
import { z } from "zod";
import { MOCK_QUESTIONS } from "@/data/mock-questions";
import { MOCK_TOPICS, type MockQuestion, type MockTopic } from "@/lib/content/types";
import { seeded, shuffle } from "@/lib/learning/course";
import {
  APTITUDE_MIX, COMPANY_MIX, ROLE_LABEL, ROLE_MIX, TEST_ROLES, TOPIC_LABEL, companyDisclaimer, secondsFor,
  type GradeResult, type PublicQuestion, type TestDifficulty, type TestSpec,
} from "@/lib/learning/mock-tests";
import { rateLimit } from "@/lib/server/security";
import { handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";

const Query = z
  .object({
    mode: z.enum(["topic", "role", "company", "aptitude"]),
    topic: z.enum(MOCK_TOPICS).optional(),
    role: z.enum(TEST_ROLES).optional(),
    company: z.string().trim().max(80).optional().default(""),
    count: z.coerce.number().int().min(5, "Pick at least 5 questions.").max(30, "At most 30 questions per test.").default(10),
    difficulty: z.enum(["mixed", "easy", "medium", "hard"]).default("mixed"),
    seed: z.string().trim().max(40).regex(/^[\w-]*$/, "Invalid seed.").optional(),
  })
  .refine((q) => q.mode !== "topic" || !!q.topic, { message: "Choose a topic." })
  .refine((q) => q.mode !== "role" || !!q.role, { message: "Choose a role." });

const Body = z.object({
  ids: z.array(z.string().trim().min(1).max(40)).min(1, "No questions to grade.").max(60),
  answers: z.record(z.string(), z.number().int().min(0).max(9).nullable()),
});

const BY_ID = new Map(MOCK_QUESTIONS.map((q) => [q.id, q]));
const RANK = { easy: 0, medium: 1, hard: 2 } as const;
/** Explicit allow-list so answers/explanations can never leak to the client. */
const strip = (q: MockQuestion): PublicQuestion => ({
  id: q.id, topic: q.topic, difficulty: q.difficulty, kind: q.kind, q: q.q, ...(q.code ? { code: q.code } : {}), options: q.options, subtopic: q.subtopic,
});

/** Weighted round-robin over the topic mix; each topic pool is shuffled, preferred difficulty first. */
function pick(mix: MockTopic[], count: number, difficulty: TestDifficulty, rnd: () => number) {
  const pools = new Map<MockTopic, MockQuestion[]>();
  for (const t of Array.from(new Set(mix))) {
    const pool = shuffle(MOCK_QUESTIONS.filter((q) => q.topic === t), rnd);
    if (difficulty !== "mixed") pool.sort((a, b) => Math.abs(RANK[a.difficulty] - RANK[difficulty]) - Math.abs(RANK[b.difficulty] - RANK[difficulty]));
    pools.set(t, pool);
  }
  const order = shuffle(mix, rnd);
  const out: MockQuestion[] = [];
  while (out.length < count && Array.from(pools.values()).some((p) => p.length)) {
    for (const t of order) {
      if (out.length >= count) break;
      const q = pools.get(t)?.shift();
      if (q) out.push(q);
    }
  }
  return shuffle(out, rnd);
}

/** GET /api/mock-tests — build a timed test (answers are never sent to the client). */
export const GET = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`mock-get:${u.id}`, 30, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many tests started — wait a minute." }, { status: 429 });
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid test settings." }, { status: 400 });
  const q = parsed.data;
  const seed = q.seed || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const rnd = seeded(seed);

  let mix: MockTopic[];
  let title: string;
  let disclaimer: string | undefined;
  if (q.mode === "topic" && q.topic) {
    mix = [q.topic];
    title = `${TOPIC_LABEL[q.topic]} test`;
  } else if (q.mode === "role" && q.role) {
    mix = ROLE_MIX[q.role];
    title = `${ROLE_LABEL[q.role]} role test`;
  } else if (q.mode === "company") {
    mix = COMPANY_MIX;
    title = q.company ? `${q.company} — company-oriented practice` : "Company-oriented practice";
    disclaimer = companyDisclaimer(q.company);
  } else {
    mix = APTITUDE_MIX;
    title = "Aptitude test";
  }

  const picked = pick(mix, q.count, q.difficulty, rnd);
  const notes: string[] = [];
  if (picked.length < q.count) notes.push(`Only ${picked.length} questions are available for this selection.`);
  if (q.difficulty !== "mixed") {
    const off = picked.filter((x) => x.difficulty !== q.difficulty).length;
    if (off > 0) notes.push(`${off} of ${picked.length} questions are not ${q.difficulty} — the bank ran short, so we topped up with the nearest difficulty.`);
  }

  const test: TestSpec = {
    title: q.difficulty === "mixed" ? title : `${title} (${q.difficulty})`,
    mode: q.mode,
    topics: Array.from(new Set(picked.map((x) => x.topic))),
    timeLimitS: picked.reduce((s, x) => s + secondsFor(x), 0),
    seed,
    difficulty: q.difficulty,
    disclaimer,
    note: notes.length ? notes.join(" ") : undefined,
    questions: picked.map(strip),
  };
  return NextResponse.json({ ok: true, test });
});

/** POST /api/mock-tests — grade answers server-side. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`mock-post:${u.id}`, 30, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many submissions — wait a minute." }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const ids = Array.from(new Set(b.data.ids));
  const unknown = ids.find((id) => !BY_ID.has(id));
  if (unknown) return NextResponse.json({ ok: false, error: `Unknown question: ${unknown}` }, { status: 400 });

  const out: GradeResult = { results: [], total: ids.length, correct: 0, bySubtopic: {} };
  for (const id of ids) {
    const q = BY_ID.get(id) as MockQuestion;
    const raw = b.data.answers[id];
    const chosen = typeof raw === "number" && raw < q.options.length ? raw : null;
    const correct = chosen === q.answer;
    if (correct) out.correct += 1;
    const s = (out.bySubtopic[q.subtopic] ??= { correct: 0, total: 0 });
    s.total += 1;
    if (correct) s.correct += 1;
    out.results.push({ id, chosen, correct, answer: q.answer, explanation: q.explanation, subtopic: q.subtopic, topic: q.topic });
  }
  return NextResponse.json({ ok: true, ...out });
});
