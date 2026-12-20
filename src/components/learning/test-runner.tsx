"use client";
import { ArrowLeft, ArrowRight, Clock, Flag, LogOut, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Notice } from "@/components/ui/states";
import { fmtClock, TOPIC_LABEL, type TestSpec } from "@/lib/learning/mock-tests";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";
import { optionState, QuizOption } from "./quiz-option";

export type Submission = { answers: Record<string, number | null>; durationS: number; auto: boolean };

export function TestRunner({ spec, onSubmit, onQuit }: { spec: TestSpec; onSubmit: (s: Submission) => void; onQuit: () => void }) {
  const qs = spec.questions;
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const sent = useRef(false);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const remaining = Math.max(0, spec.timeLimitS - Math.floor((now - started) / 1000));

  const finish = useCallback(
    (auto: boolean) => {
      if (sent.current) return;
      sent.current = true;
      const a = answersRef.current;
      onSubmit({ answers: Object.fromEntries(qs.map((q) => [q.id, a[q.id] ?? null])), durationS: Math.min(spec.timeLimitS, Math.round((Date.now() - started) / 1000)), auto });
    },
    [onSubmit, qs, spec.timeLimitS, started],
  );

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (remaining > 0 || sent.current) return;
    toast("Time's up", { description: "Your test was submitted automatically." });
    finish(true);
  }, [remaining, finish]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (sent.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const q = qs[idx];
  const answered = qs.filter((x) => answers[x.id] !== undefined).length;
  const unanswered = qs.length - answered;
  const low = remaining <= 60;
  const toggleFlag = () => setFlags((f) => {
    const n = new Set(f);
    if (n.has(q.id)) n.delete(q.id);
    else n.add(q.id);
    return n;
  });

  return (
    <div className="space-y-4">
      <Card className="sticky top-16 z-10 flex flex-wrap items-center gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{spec.title}</p>
          <p className="text-[12px] text-subtle">{answered}/{qs.length} answered{flags.size ? ` · ${flags.size} flagged` : ""}</p>
        </div>
        <div role="timer" aria-live={low ? "assertive" : "off"} aria-label={`Time remaining ${fmtClock(remaining)}`} className={cn("flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[15px] font-semibold tabular ring-1 ring-inset", low ? "bg-danger/10 text-danger ring-danger/30" : "bg-surface-2 ring-border")}>
          <Clock className="size-4" /> {fmtClock(remaining)}
        </div>
        <Button size="sm" onClick={() => (unanswered || flags.size ? setConfirming(true) : finish(false))}><Send /> Submit</Button>
      </Card>

      {confirming && (
        <Notice tone="warn" className="items-center">
          <div className="flex flex-wrap items-center gap-3">
            <span>{unanswered > 0 && `${unanswered} unanswered`}{unanswered > 0 && flags.size > 0 && " · "}{flags.size > 0 && `${flags.size} flagged for review`}. Submit anyway? Unanswered questions count as wrong.</span>
            <span className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>Keep reviewing</Button>
              <Button size="sm" onClick={() => finish(false)}>Submit now</Button>
            </span>
          </div>
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <Card>
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[12.5px] font-medium text-subtle">Question {idx + 1} of {qs.length}</span>
              <Badge>{TOPIC_LABEL[q.topic]}</Badge>
              <Badge>{q.difficulty}</Badge>
              {q.kind === "code-output" && <Badge tone="accent">code output</Badge>}
            </div>
            <p className="text-[15px] font-medium leading-relaxed">{q.q}</p>
            {q.code && <CodeBlock code={q.code} copy={false} />}
            <div className="space-y-2" role="radiogroup" aria-label={`Question ${idx + 1}`}>
              {q.options.map((o, i) => (
                <QuizOption key={i} name={`Question ${idx + 1}`} label={o} index={i} state={optionState(i, answers[q.id], null, false)} onClick={() => setAnswers((a) => ({ ...a, [q.id]: i }))} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <Button size="sm" variant="ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ArrowLeft /> Previous</Button>
              <Button size="sm" variant={flags.has(q.id) ? "secondary" : "ghost"} onClick={toggleFlag} aria-pressed={flags.has(q.id)}>
                <Flag className={cn(flags.has(q.id) && "fill-warn text-warn")} /> {flags.has(q.id) ? "Flagged" : "Flag for review"}
              </Button>
              {answers[q.id] !== undefined && (
                <Button size="sm" variant="ghost" onClick={() => setAnswers((a) => { const n = { ...a }; delete n[q.id]; return n; })}>Clear answer</Button>
              )}
              <div className="ml-auto">
                {idx < qs.length - 1 ? (
                  <Button size="sm" variant="secondary" onClick={() => setIdx(idx + 1)}>Next <ArrowRight /></Button>
                ) : (
                  <Button size="sm" onClick={() => (unanswered || flags.size ? setConfirming(true) : finish(false))}><Send /> Finish test</Button>
                )}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="h-fit p-4">
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-subtle">Question navigator</p>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {qs.map((x, i) => {
              const a = answers[x.id] !== undefined;
              const f = flags.has(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Go to question ${i + 1}${a ? ", answered" : ", not answered"}${f ? ", flagged" : ""}`}
                  aria-current={i === idx ? "step" : undefined}
                  className={cn(
                    "relative grid h-9 place-items-center rounded-lg text-[12.5px] font-medium ring-1 ring-inset transition-colors",
                    a ? "bg-accent/15 text-accent-text ring-accent/30" : "bg-surface-2 text-muted ring-border hover:text-fg",
                    i === idx && "ring-2 ring-accent",
                  )}
                >
                  {i + 1}
                  {f && <Flag className="absolute -right-1 -top-1 size-3 fill-warn text-warn" />}
                </button>
              );
            })}
          </div>
          <ul className="mt-3 space-y-1 text-[11.5px] text-subtle">
            <li className="flex items-center gap-2"><span className="size-3 rounded bg-accent/15 ring-1 ring-inset ring-accent/30" /> Answered</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded bg-surface-2 ring-1 ring-inset ring-border" /> Not answered</li>
            <li className="flex items-center gap-2"><Flag className="size-3 fill-warn text-warn" /> Flagged for review</li>
          </ul>
          <Button size="sm" variant="ghost" className="mt-4 w-full" onClick={() => { if (window.confirm("Quit this test? Your answers won't be saved.")) { sent.current = true; onQuit(); } }}>
            <LogOut /> Quit without saving
          </Button>
        </Card>
      </div>
    </div>
  );
}
