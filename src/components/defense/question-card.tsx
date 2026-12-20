"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronDown, CircleDashed, Lightbulb, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { AnswerEvaluation, DefenseQuestion, Level } from "@/lib/schemas";
import { Button } from "@/components/ui/button";
import { Badge, LevelBadge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { LevelUpgrade } from "@/components/ui/level-upgrade";
import { ErrorState } from "@/components/ui/states";
import { sampleAnswer } from "@/lib/fallback/defense";
import { cn } from "@/lib/utils";

const DIFF = { easy: "success", medium: "warn", hard: "danger" } as const;

function ScoreDots({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.08, type: "spring", stiffness: 400 }} className="relative block size-3 overflow-hidden rounded-full bg-surface-2 ring-1 ring-inset ring-border">
          <span className={cn("absolute inset-y-0 left-0", score >= 4 ? "bg-lvl-defended" : "bg-warn")} style={{ width: score >= i ? "100%" : score >= i - 0.5 ? "50%" : "0%" }} />
        </motion.span>
      ))}
    </div>
  );
}

export function QuestionCard({
  q, index, level, prior, showSample, onEvaluated, demoMode,
}: {
  q: DefenseQuestion; index: number; level: Level | null; prior?: { answer: string; evaluation: AnswerEvaluation }; showSample: boolean; demoMode: boolean;
  onEvaluated: (answer: string, e: AnswerEvaluation, levelBefore: Level | null) => void;
}) {
  const [answer, setAnswer] = useState(prior?.answer ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [upgrade, setUpgrade] = useState<{ from: Level; to: Level } | null>(null);
  const ev = prior?.evaluation;
  const words = answer.trim().split(/\s+/).filter(Boolean).length;

  const evaluate = async () => {
    if (words < 3) {
      setErr("Write a few sentences about what you actually did.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch("/api/evaluate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, answer, demoMode }) });
      const j = (await r.json()) as { evaluation?: AnswerEvaluation; error?: string };
      if (!r.ok || !j.evaluation) throw new Error(j.error ?? "Evaluation failed");
      const before = level;
      onEvaluated(answer, j.evaluation, before);
      if (j.evaluation.score >= 4 && before !== "VERIFIED" && before !== "DEFENDED") {
        setUpgrade({ from: before ?? "CLAIMED", to: "DEFENDED" });
        toast.success(`${q.skill} is now Defended`, { description: `Scored ${j.evaluation.score}/5.` });
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Evaluation failed");
    } finally {
      setBusy(false);
    }
  };

  const passed = ev && ev.score >= 4;
  return (
    <motion.div layout className={cn("rounded-2xl border bg-surface shadow-card", passed && "border-lvl-defended/35")}>
      <div className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted ring-1 ring-inset ring-border">{index + 1}</span>
          <span className="text-[13.5px] font-semibold">{q.skill}</span>
          {level ? <LevelBadge level={level} /> : <Badge>Not yet on your graph</Badge>}
          <Badge tone={DIFF[q.difficulty]} className="capitalize">{q.difficulty}</Badge>
          <span className="ml-auto truncate rounded-md bg-surface-2 px-2 py-0.5 text-[11.5px] text-muted">Project: {q.project}</span>
        </div>
        <p className="mt-4 text-[16px] font-medium leading-snug text-balance">{q.question}</p>

        <button onClick={() => setHint((h) => !h)} className="mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted hover:text-fg">
          <Lightbulb className="size-3.5" /> What a good answer covers <ChevronDown className={cn("size-3.5 transition-transform", hint && "rotate-180")} />
        </button>
        <AnimatePresence>
          {hint && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-2 space-y-1 overflow-hidden">
              {q.whatAGoodAnswerCovers.map((c) => <li key={c} className="flex gap-2 text-[13px] text-muted"><CircleDashed className="mt-0.5 size-3.5 shrink-0" />{c}</li>)}
            </motion.ul>
          )}
        </AnimatePresence>

        <Textarea value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Explain it the way you would in an interview — what you built, the decisions you made, and why." className="mt-4 min-h-[130px]" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={evaluate} loading={busy}>{ev ? "Re-evaluate" : "Evaluate answer"}</Button>
          {showSample && (
            <Button variant="ghost" onClick={() => setAnswer(sampleAnswer(q))}><Wand2 /> Fill sample answer</Button>
          )}
          <span className="ml-auto text-[12px] text-subtle">{words} words</span>
        </div>
        {err && <ErrorState className="mt-3" title="Couldn't evaluate" body={err} />}
      </div>

      <AnimatePresence>
        {ev && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden border-t bg-surface-2/30">
            <div className="space-y-4 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="tabular text-2xl font-semibold">{ev.score}<span className="text-base text-muted">/5</span></span>
                <ScoreDots score={ev.score} />
                {passed ? <Badge tone="success"><CheckCircle2 /> Defended</Badge> : <Badge tone="warn">Stays Claimed — try again</Badge>}
              </div>
              <p className="text-[13.5px] leading-relaxed">{ev.feedback}</p>
              <div className="grid gap-3 md:grid-cols-2">
                {ev.coveredPoints.length > 0 && (
                  <div><p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-lvl-verified">You covered</p>
                    <ul className="space-y-1">{ev.coveredPoints.map((p) => <li key={p} className="flex gap-2 text-[12.5px] text-muted"><CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-lvl-verified" />{p}</li>)}</ul></div>
                )}
                {ev.missingPoints.length > 0 && (
                  <div><p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-warn">Missing</p>
                    <ul className="space-y-1">{ev.missingPoints.map((p) => <li key={p} className="flex gap-2 text-[12.5px] text-muted"><CircleDashed className="mt-0.5 size-3.5 shrink-0 text-warn" />{p}</li>)}</ul></div>
                )}
              </div>
              {ev.tip && <p className="flex gap-2 rounded-xl bg-warn/[0.07] p-3 text-[12.5px]"><Lightbulb className="mt-0.5 size-3.5 shrink-0 text-warn" />{ev.tip}</p>}
              {upgrade && <LevelUpgrade skill={q.skill} from={upgrade.from} to={upgrade.to} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
