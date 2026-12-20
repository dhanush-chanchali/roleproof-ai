"use client";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Dumbbell, Eye, EyeOff, Lightbulb, ListChecks, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import type { Lesson } from "@/lib/content/types";
import { fmtDate } from "@/lib/utils";
import { CodeBlock } from "./code-block";
import { InlineText } from "./rich-text";

function Exercise({ ex }: { ex: NonNullable<Lesson["exercise"]> }) {
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);
  const [attempt, setAttempt] = useState("");
  return (
    <div className="rounded-xl border bg-surface-2/40 p-4">
      <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-subtle"><Dumbbell className="size-3.5" /> Exercise</p>
      <p className="mt-1.5 text-[14px] leading-relaxed"><InlineText text={ex.prompt} /></p>
      <label className="mt-3 block">
        <span className="mb-1 block text-[12px] text-subtle">Your attempt (scratchpad — not saved or graded)</span>
        <CodeEditor value={attempt} onChange={setAttempt} minRows={6} language="scratch" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => setHint((v) => !v)} aria-expanded={hint}>
          {hint ? <EyeOff /> : <Lightbulb />} {hint ? "Hide hint" : "Reveal hint"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setSolution((v) => !v)} aria-expanded={solution}>
          {solution ? <EyeOff /> : <Eye />} {solution ? "Hide solution" : "Reveal solution"}
        </Button>
      </div>
      {hint && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-lg border border-warn/25 bg-warn/[0.07] px-3 py-2 text-[13px] leading-relaxed">
          <InlineText text={ex.hint} />
        </motion.p>
      )}
      {solution && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-3">
          <CodeBlock code={ex.solution} lang="solution" />
        </motion.div>
      )}
    </div>
  );
}

export function LessonReader({
  lesson, moduleTitle, position, completedAt, onToggleComplete, onPrev, onNext, nextLabel,
}: {
  lesson: Lesson;
  moduleTitle: string;
  position: { index: number; total: number };
  completedAt?: string;
  onToggleComplete: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  nextLabel?: string;
}) {
  return (
    <Card>
      <CardBody className="space-y-5">
        <div>
          <p className="text-[12px] font-medium text-subtle">{moduleTitle} · Lesson {position.index} of {position.total}</p>
          <h2 className="mt-1 text-h2">{lesson.title}</h2>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge><Clock /> {lesson.minutes} min</Badge>
            {completedAt && <Badge tone="success"><CheckCircle2 /> Completed {fmtDate(completedAt)}</Badge>}
          </div>
        </div>
        <div className="space-y-3 text-[14.5px] leading-[1.75] text-fg/90">
          {lesson.body.map((p, i) => <p key={i}><InlineText text={p} /></p>)}
        </div>
        {lesson.keyPoints.length > 0 && (
          <div className="rounded-xl border border-accent/25 bg-accent/[0.06] p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-accent-text"><ListChecks className="size-3.5" /> Key points</p>
            <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed">
              {lesson.keyPoints.map((k) => (
                <li key={k} className="flex gap-2"><CheckCircle2 className="mt-1 size-3.5 shrink-0 text-accent-text" /><InlineText text={k} /></li>
              ))}
            </ul>
          </div>
        )}
        {lesson.example && (
          <figure>
            <p className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-subtle">Worked example</p>
            <CodeEditor value={lesson.example.code} readOnly language={lesson.example.lang} minRows={Math.min(24, lesson.example.code.split("\n").length)} />
            {lesson.example.caption && <figcaption className="mt-1.5 text-[12.5px] text-muted"><InlineText text={lesson.example.caption} /></figcaption>}
          </figure>
        )}
        {lesson.exercise && <Exercise key={lesson.id} ex={lesson.exercise} />}
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button variant="ghost" size="sm" onClick={onPrev} disabled={!onPrev}><ArrowLeft /> Previous</Button>
          <div className="ml-auto flex flex-wrap gap-2">
            {completedAt ? (
              <Button variant="ghost" size="sm" onClick={onToggleComplete}><RotateCcw /> Mark as not done</Button>
            ) : (
              <Button size="sm" onClick={onToggleComplete}><CheckCircle2 /> Mark lesson complete</Button>
            )}
            {onNext && <Button variant="secondary" size="sm" onClick={onNext}>{nextLabel ?? "Next"} <ArrowRight /></Button>}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
