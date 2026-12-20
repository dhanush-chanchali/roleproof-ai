"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, CheckCircle2, ListChecks, NotebookTabs, RotateCcw, Settings2, Target, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/ui/score-ring";
import { Notice } from "@/components/ui/states";
import { CHEATSHEETS } from "@/data/cheatsheets";
import { courseById } from "@/data/courses";
import type { MockTopic } from "@/lib/content/types";
import { LEARN_PASS, TOPIC_SKILLS } from "@/lib/evidence";
import { fmtClock, TOPIC_LABEL, TOPIC_REVISION, type GradeResult, type TestSpec } from "@/lib/learning/mock-tests";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";
import { optionState, QuizOption } from "./quiz-option";

export function TestResults({ spec, grade, durationS, onRetake, onNew }: { spec: TestSpec; grade: GradeResult; durationS: number; onRetake: () => void; onNew: () => void }) {
  const [onlyWrong, setOnlyWrong] = useState(false);
  const pct = grade.total ? Math.round((grade.correct / grade.total) * 100) : 0;
  const byId = useMemo(() => new Map(grade.results.map((r) => [r.id, r])), [grade]);

  const subs = useMemo(() => {
    const topicOf = new Map(grade.results.map((r) => [r.subtopic, r.topic]));
    return Object.entries(grade.bySubtopic)
      .map(([name, s]) => ({ name, topic: topicOf.get(name) as MockTopic, ...s, pct: Math.round((s.correct / s.total) * 100) }))
      .sort((a, b) => a.pct - b.pct || b.total - a.total || a.name.localeCompare(b.name));
  }, [grade]);
  const weak = subs.filter((s) => s.pct < LEARN_PASS);

  const revision = useMemo(() => {
    const topics = Array.from(new Set(weak.map((w) => w.topic)));
    return topics.map((t) => {
      const r = TOPIC_REVISION[t];
      const sheet = r.sheet ? CHEATSHEETS.find((c) => c.id === r.sheet) ?? null : null;
      const course = r.course ? courseById(r.course) ?? null : null;
      return { topic: t, sheet, course, subtopics: weak.filter((w) => w.topic === t).map((w) => w.name) };
    });
  }, [weak]);

  const single = spec.topics.length === 1 ? spec.topics[0] : null;
  const evidence = single && pct >= LEARN_PASS && (TOPIC_SKILLS[single]?.length ?? 0) > 0;
  const shown = spec.questions.filter((q) => !onlyWrong || !byId.get(q.id)?.correct);

  return (
    <div className="space-y-5">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="flex flex-col items-center gap-6 p-6 md:flex-row">
          <ScoreRing value={pct} size={150} label="%" sublabel="score" color={pct >= LEARN_PASS ? "hsl(var(--lvl-verified))" : pct >= 50 ? "hsl(var(--warn))" : "hsl(var(--danger))"} />
          <div className="min-w-0 flex-1 text-center md:text-left">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Results</p>
            <h2 className="mt-1 text-h2">{spec.title}</h2>
            <p className="mt-1 text-[13.5px] text-muted">{grade.correct}/{grade.total} correct · {fmtClock(durationS)} used of {fmtClock(spec.timeLimitS)}</p>
            {evidence && single && <p className="mt-2 text-[12.5px] text-lvl-verified">≥ {LEARN_PASS}% on a single-topic test — recorded as learning evidence for {TOPIC_SKILLS[single]?.join(", ")}.</p>}
            {spec.disclaimer && <p className="mt-2 text-[12px] text-subtle">{spec.disclaimer}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              <Button onClick={onRetake}><RotateCcw /> Retake with new questions</Button>
              <Button variant="secondary" onClick={onNew}><Settings2 /> New test</Button>
            </div>
          </div>
        </Card>
      </motion.div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<Target />} title="Weak topics" subtitle="Sub-topics sorted from weakest to strongest" />
          <CardBody>
            <ul className="space-y-3">
              {subs.map((s) => (
                <li key={s.name}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[13px]">
                    <span className="min-w-0 truncate">{s.name} <span className="text-[11.5px] text-subtle">· {TOPIC_LABEL[s.topic]}</span></span>
                    <span className={cn("shrink-0 tabular text-[12px] font-medium", s.pct >= LEARN_PASS ? "text-lvl-verified" : s.pct >= 50 ? "text-warn" : "text-danger")}>{s.correct}/{s.total}</span>
                  </div>
                  <Progress value={s.pct} barClassName={s.pct >= LEARN_PASS ? "bg-lvl-verified" : s.pct >= 50 ? "bg-warn" : "bg-danger"} />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<BookOpen />} title="Recommended revision" subtitle={weak.length ? "Free material for the topics you missed" : "No weak topics in this test"} />
          <CardBody className="space-y-3">
            {weak.length === 0 && <p className="text-[13px] text-muted">Every sub-topic scored {LEARN_PASS}% or more. Try a harder difficulty or a different mode.</p>}
            {revision.map((r) => (
              <div key={r.topic} className="rounded-xl border p-3">
                <p className="text-[13.5px] font-medium">{TOPIC_LABEL[r.topic]}</p>
                <p className="text-[12px] text-subtle">Missed: {r.subtopics.join(", ")}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {r.sheet && <Button size="sm" variant="secondary" asChild><Link href={`/cheatsheets?sheet=${r.sheet.id}`}><NotebookTabs /> {r.sheet.title}</Link></Button>}
                  {r.course && <Button size="sm" variant="secondary" asChild><Link href={`/learn/${r.course.id}`}><BookOpen /> {r.course.title}</Link></Button>}
                  {!r.sheet && !r.course && <Button size="sm" variant="secondary" onClick={onRetake}><RotateCcw /> Practise with a fresh set</Button>}
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          icon={<ListChecks />}
          title="Answers & explanations"
          action={
            <label className="flex shrink-0 items-center gap-2 text-[12.5px] text-muted">
              <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} className="accent-[hsl(var(--accent))]" /> Only incorrect
            </label>
          }
        />
        <CardBody>
          {shown.length === 0 ? (
            <Notice>All answers correct — nothing to review.</Notice>
          ) : (
            <ol className="space-y-6">
              {shown.map((q) => {
                const r = byId.get(q.id);
                if (!r) return null;
                const n = spec.questions.indexOf(q) + 1;
                return (
                  <li key={q.id} className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.correct ? <CheckCircle2 className="size-4 text-lvl-verified" aria-label="Correct" /> : <XCircle className="size-4 text-danger" aria-label="Incorrect" />}
                      <span className="text-[12.5px] text-subtle">Q{n} · {TOPIC_LABEL[r.topic]} · {r.subtopic}</span>
                      {r.chosen === null && <Badge tone="warn">Not answered</Badge>}
                    </div>
                    <p className="text-[14px] font-medium leading-relaxed">{q.q}</p>
                    {q.code && <CodeBlock code={q.code} copy={false} />}
                    <div className="space-y-1.5" role="radiogroup" aria-label={`Question ${n} options`}>
                      {q.options.map((o, i) => <QuizOption key={i} name={`Q${n}`} label={o} index={i} disabled state={optionState(i, r.chosen, r.answer, true)} />)}
                    </div>
                    <p className="rounded-lg bg-surface-2/60 px-3 py-2 text-[13px] leading-relaxed text-muted">{r.explanation}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
