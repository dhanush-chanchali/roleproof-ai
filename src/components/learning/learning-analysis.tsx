"use client";
import Link from "next/link";
import { BookOpenCheck, Brain, FlaskConical, NotebookTabs, RefreshCw, ShieldAlert, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Notice } from "@/components/ui/states";
import { CHEATSHEETS } from "@/data/cheatsheets";
import { MOCK_QUESTIONS } from "@/data/mock-questions";
import type { CourseProgress } from "@/lib/career";
import type { Course } from "@/lib/content/types";
import { LEARN_PASS } from "@/lib/evidence";
import { bestQuiz, courseMockTopics, lessonsDone, lessonTotal, moduleDone, practiceQuestions, revisionLessons, weakTopics } from "@/lib/learning/course";
import { TOPIC_REVISION } from "@/lib/learning/mock-tests";
import { cheatsheetFor, simsFor } from "@/lib/recommend";
import { canonical } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";
import { PracticeQuestion } from "./practice-question";

function Stat({ value, label, tone }: { value: string; label: string; tone?: "good" | "warn" }) {
  return (
    <div className="rounded-xl border bg-surface-2/40 px-3 py-2">
      <p className={cn("tabular text-[18px] font-semibold leading-none", tone === "good" && "text-lvl-verified", tone === "warn" && "text-warn")}>{value}</p>
      <p className="mt-1 text-[11px] text-subtle">{label}</p>
    </div>
  );
}

export function LearningAnalysis({ course, progress, onOpenLesson }: { course: Course; progress?: CourseProgress; onOpenLesson: (moduleId: string, lessonId: string) => void }) {
  const [seed, setSeed] = useState<number | null>(null);
  const weak = useMemo(() => weakTopics(course, progress), [course, progress]);
  const revise = useMemo(() => revisionLessons(course, weak), [course, weak]);
  const practice = useMemo(() => (seed === null ? [] : practiceQuestions(course, weak, MOCK_QUESTIONS, String(seed))), [course, weak, seed]);
  const sim = useMemo(() => {
    // Candidates from the shared recommender, ranked by how many of this course's skills they evidence.
    const own = new Set(course.skills.map((s) => canonical(s)));
    const cands = Array.from(new Map(course.skills.flatMap((s) => simsFor(s, 2)).map((t) => [t.id, t])).values());
    return cands.map((t) => ({ t, n: t.skills.filter((s) => own.has(canonical(s))).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.t ?? null;
  }, [course]);
  const sheet = useMemo(() => {
    // Exact category match first (cheatsheetFor's substring match maps "JavaScript" to the Java sheet).
    const exact = course.skills.map((s) => CHEATSHEETS.find((c) => c.category.toLowerCase() === canonical(s).toLowerCase())).find(Boolean);
    const viaTopic = courseMockTopics(course).map((t) => TOPIC_REVISION[t].sheet).find(Boolean);
    return exact ?? course.skills.map((s) => cheatsheetFor(s)).find((x) => x !== null) ?? CHEATSHEETS.find((c) => c.id === viaTopic) ?? null;
  }, [course]);

  const modulesDone = course.modules.filter((m) => moduleDone(course, progress, m.id)).length;
  const bests = course.modules.map((m) => bestQuiz(progress, m.id)).filter((x): x is number => x !== null);
  const avg = bests.length ? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length) : null;
  const done = lessonsDone(course, progress);
  const total = lessonTotal(course);
  const attempts = Object.values(progress?.quizzes ?? {}).reduce((n, xs) => n + xs.length, 0);

  let headline: string;
  if (!progress || (done === 0 && attempts === 0)) headline = "Start the first lesson — your analysis builds as you learn and take module quizzes.";
  else if (progress.completedAt) headline = "Course complete. Lock it in with a work simulation so recruiters see proof, not just learning.";
  else if (weak.some((w) => w.stillWeak)) headline = `Focus next on ${weak.filter((w) => w.stillWeak).slice(0, 2).map((w) => w.topic).join(" and ")} — they're still costing you quiz marks.`;
  else if (attempts === 0) headline = `${done}/${total} lessons done. Take a module quiz to see where you stand.`;
  else headline = "No open weak spots — keep going through the remaining lessons and quizzes.";

  return (
    <Card>
      <CardHeader icon={<Brain />} title="Live learning analysis" subtitle="Your learning companion — updates as you study" />
      <CardBody className="space-y-5">
        <p className="text-[13px] leading-relaxed">{headline}</p>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={`${modulesDone}/${course.modules.length}`} label="modules done" tone={modulesDone === course.modules.length ? "good" : undefined} />
          <Stat value={avg === null ? "—" : `${avg}%`} label="quiz average" tone={avg === null ? undefined : avg >= LEARN_PASS ? "good" : "warn"} />
          <Stat value={String(attempts)} label="quiz attempts" />
        </div>

        <section>
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-subtle">Weak topics</h4>
          {weak.length === 0 ? (
            <p className="text-[12.5px] text-muted">{attempts ? "None — every quiz question answered correctly so far." : "Appears after your first module quiz."}</p>
          ) : (
            <ul className="space-y-1.5">
              {weak.slice(0, 6).map((w) => (
                <li key={w.topic} className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="flex min-w-0 items-center gap-1.5">
                    {w.stillWeak ? <TrendingDown className="size-3.5 shrink-0 text-warn" /> : <TrendingUp className="size-3.5 shrink-0 text-lvl-verified" />}
                    <span className="truncate">{w.topic}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <span className="text-[11px] text-subtle">missed {w.misses}×</span>
                    <Badge tone={w.stillWeak ? "warn" : "success"}>{w.stillWeak ? "still weak" : "improving"}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {revise.length > 0 && (
          <section>
            <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-subtle">Revise these lessons</h4>
            <ul className="space-y-1">
              {revise.map((r) => (
                <li key={r.lesson.id}>
                  <button type="button" onClick={() => onOpenLesson(r.moduleId, r.lesson.id)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-surface-2">
                    <BookOpenCheck className="mt-0.5 size-3.5 shrink-0 text-accent-text" />
                    <span className="min-w-0"><span className="block">{r.lesson.title}</span><span className="text-[11.5px] text-subtle">covers {r.topics.join(", ")}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-subtle">Practice questions</h4>
            {seed !== null && <button type="button" onClick={() => setSeed(null)} className="text-[12px] text-subtle hover:text-fg">Hide</button>}
          </div>
          {seed === null ? (
            <Button size="sm" variant="secondary" className="w-full" onClick={() => setSeed(Date.now())}>
              <Sparkles /> Generate 3 review questions
            </Button>
          ) : practice.length === 0 ? (
            <p className="text-[12.5px] text-muted">No matching questions in the practice bank for this course yet.</p>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11.5px] text-subtle">{weak.length ? "Targeted at your weak topics" : "Drawn from this course's skills"} · not recorded</p>
              {practice.map((q, i) => <PracticeQuestion key={`${seed}-${q.id}`} q={q} n={i + 1} />)}
              <Button size="sm" variant="ghost" className="w-full" onClick={() => setSeed(Date.now())}><RefreshCw /> New set</Button>
            </div>
          )}
        </section>

        {(sim || sheet) && (
          <section className="space-y-2">
            <h4 className="text-[12px] font-semibold uppercase tracking-wider text-subtle">Next step</h4>
            {sim && (
              <Link href={`/simulations?template=${sim.id}`} className="flex items-start gap-2.5 rounded-xl border p-3 text-[13px] transition-colors hover:border-accent/40 hover:bg-surface-2/40">
                <FlaskConical className="mt-0.5 size-4 shrink-0 text-accent-text" />
                <span className="min-w-0"><span className="block font-medium">Work simulation: {sim.title}</span><span className="text-[11.5px] text-subtle">{sim.category} · ~{sim.minutes} min · proves {sim.skills.join(", ")}</span></span>
              </Link>
            )}
            {sheet && (
              <Link href={`/cheatsheets?sheet=${sheet.id}`} className="flex items-start gap-2.5 rounded-xl border p-3 text-[13px] transition-colors hover:border-accent/40 hover:bg-surface-2/40">
                <NotebookTabs className="mt-0.5 size-4 shrink-0 text-accent-text" />
                <span className="min-w-0"><span className="block font-medium">Cheat sheet: {sheet.title}</span><span className="text-[11.5px] text-subtle">Quick reference for revision</span></span>
              </Link>
            )}
          </section>
        )}

        <Notice tone="warn" icon={<ShieldAlert />}>
          Course completion is learning evidence — it never marks a skill as Demonstrated or Verified on its own. Pass a work simulation to prove it.
        </Notice>
      </CardBody>
    </Card>
  );
}
