"use client";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ClipboardCheck, RotateCcw, Send } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState, Notice } from "@/components/ui/states";
import type { QuizAttempt } from "@/lib/career";
import type { CourseModule } from "@/lib/content/types";
import { LEARN_PASS } from "@/lib/evidence";
import { pctOf } from "@/lib/learning/course";
import { cn, timeAgo } from "@/lib/utils";
import { optionState, QuizOption } from "./quiz-option";
import { InlineText } from "./rich-text";

export function ModuleQuiz({ module: m, attempts, onSubmit, onContinue }: { module: CourseModule; attempts: QuizAttempt[]; onSubmit: (a: QuizAttempt) => void; onContinue?: () => void }) {
  const [mode, setMode] = useState<"one" | "all">("one");
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizAttempt | null>(null);

  if (m.quiz.length === 0) return <EmptyState icon={<ClipboardCheck />} title="No quiz for this module" body="Complete the lessons to finish this module." />;

  const answered = m.quiz.filter((q) => answers[q.id] !== undefined).length;
  const revealed = result !== null;
  const best = attempts.length ? Math.max(...attempts.map(pctOf)) : null;

  function submit() {
    const wrong = m.quiz.filter((q) => answers[q.id] !== q.answer);
    const a: QuizAttempt = { score: m.quiz.length - wrong.length, total: m.quiz.length, at: new Date().toISOString(), wrongTopics: Array.from(new Set(wrong.map((q) => q.topic))) };
    setResult(a);
    onSubmit(a);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function retake() {
    setAnswers({});
    setResult(null);
    setIdx(0);
  }

  const shown = mode === "all" || revealed ? m.quiz : [m.quiz[idx]];
  const pct = result ? pctOf(result) : 0;

  return (
    <Card>
      <CardHeader
        icon={<ClipboardCheck />}
        title={`Module quiz · ${m.title}`}
        subtitle={`${m.quiz.length} questions · pass mark ${LEARN_PASS}%${best !== null ? ` · your best ${best}% (${attempts.length} attempt${attempts.length === 1 ? "" : "s"}, last ${timeAgo(attempts[attempts.length - 1].at)})` : ""}`}
        action={
          !revealed && (
            <div className="flex shrink-0 flex-col rounded-lg border p-0.5 text-[12px] sm:flex-row" role="group" aria-label="Question layout">
              {(["one", "all"] as const).map((x) => (
                <button key={x} type="button" aria-pressed={mode === x} onClick={() => setMode(x)} className={cn("rounded-md px-2 py-1", mode === x ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}>
                  {x === "one" ? "One at a time" : "All at once"}
                </button>
              ))}
            </div>
          )
        }
      />
      <CardBody className="space-y-5">
        {result && (
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-4 rounded-xl border bg-surface-2/40 p-4 sm:flex-row">
            <ScoreRing value={pct} size={112} stroke={9} label="%" sublabel="score" color={pct >= LEARN_PASS ? "hsl(var(--lvl-verified))" : "hsl(var(--warn))"} />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-h3">{result.score}/{result.total} correct · {pct >= LEARN_PASS ? "Passed" : "Not passed yet"}</p>
              <p className="mt-1 text-[13px] text-muted">
                {pct >= LEARN_PASS ? "Nice work — this module's quiz counts towards completing the course." : `You need ${LEARN_PASS}% to pass. Review the explanations below, revise, and retake.`}
              </p>
              {result.wrongTopics.length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                  <span className="text-[12px] text-subtle">Revise:</span>
                  {result.wrongTopics.map((t) => <Badge key={t} tone="warn">{t}</Badge>)}
                </div>
              )}
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                <Button size="sm" variant="secondary" onClick={retake}><RotateCcw /> Retake quiz</Button>
                {onContinue && pct >= LEARN_PASS && <Button size="sm" onClick={onContinue}>Continue <ArrowRight /></Button>}
              </div>
            </div>
          </motion.div>
        )}

        {!revealed && mode === "one" && (
          <div className="flex items-center gap-3 text-[12px] text-subtle">
            <span className="shrink-0">Question {idx + 1} of {m.quiz.length}</span>
            <Progress value={((idx + 1) / m.quiz.length) * 100} />
            <span className="shrink-0">{answered} answered</span>
          </div>
        )}

        <ol className="space-y-6">
          {shown.map((q) => {
            const n = m.quiz.indexOf(q) + 1;
            const chosen = answers[q.id];
            return (
              <li key={q.id}>
                <p className="mb-2.5 text-[14.5px] font-medium leading-relaxed"><span className="text-subtle">{n}. </span><InlineText text={q.q} /></p>
                <div className="space-y-2" role="radiogroup" aria-label={`Question ${n}`}>
                  {q.options.map((o, i) => (
                    <QuizOption key={i} name={`Question ${n}`} label={o} index={i} disabled={revealed} state={optionState(i, chosen, revealed ? q.answer : null, revealed)} onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
                  ))}
                </div>
                {revealed && (
                  <p className={cn("mt-2.5 rounded-lg px-3 py-2 text-[13px] leading-relaxed", chosen === q.answer ? "bg-lvl-verified/[0.07]" : "bg-danger/[0.06]")}>
                    <b>{chosen === q.answer ? "Correct." : "Not quite."}</b> <InlineText text={q.explanation} /> <span className="text-subtle">· {q.topic}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>

        {!revealed && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            {mode === "one" && (
              <>
                <Button size="sm" variant="ghost" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}><ArrowLeft /> Previous</Button>
                {idx < m.quiz.length - 1 && <Button size="sm" variant="secondary" onClick={() => setIdx((i) => i + 1)}>Next <ArrowRight /></Button>}
              </>
            )}
            <div className="ml-auto flex items-center gap-3">
              {answered < m.quiz.length && <span className="text-[12px] text-subtle">{m.quiz.length - answered} unanswered</span>}
              <Button size="sm" onClick={submit} disabled={answered < m.quiz.length}><Send /> Submit quiz</Button>
            </div>
          </div>
        )}
        {!revealed && answered < m.quiz.length && mode === "one" && idx === m.quiz.length - 1 && (
          <Notice>Answer every question to submit. Use Previous to go back to any you skipped.</Notice>
        )}
      </CardBody>
    </Card>
  );
}
