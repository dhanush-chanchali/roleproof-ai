"use client";
import { useState } from "react";
import type { MockQuestion } from "@/lib/content/types";
import { TOPIC_LABEL } from "@/lib/learning/mock-tests";
import { cn } from "@/lib/utils";
import { CodeBlock } from "./code-block";
import { optionState, QuizOption } from "./quiz-option";

/** Self-checking review question: pick an option to reveal the answer and explanation. Not recorded. */
export function PracticeQuestion({ q, n }: { q: MockQuestion; n: number }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const revealed = chosen !== null;
  return (
    <div className="space-y-2 rounded-xl border bg-surface p-3">
      <p className="text-[11px] text-subtle">{TOPIC_LABEL[q.topic]} · {q.subtopic} · {q.difficulty}</p>
      <p className="text-[13px] font-medium leading-relaxed">{n}. {q.q}</p>
      {q.code && <CodeBlock code={q.code} copy={false} />}
      <div className="space-y-1.5" role="radiogroup" aria-label={`Practice question ${n}`}>
        {q.options.map((o, i) => (
          <QuizOption key={i} name={`Practice question ${n}`} label={o} index={i} disabled={revealed} state={optionState(i, chosen, q.answer, revealed)} onClick={() => setChosen(i)} />
        ))}
      </div>
      {revealed && (
        <p className={cn("rounded-lg px-2.5 py-2 text-[12.5px] leading-relaxed", chosen === q.answer ? "bg-lvl-verified/[0.07]" : "bg-danger/[0.06]")}>
          <b>{chosen === q.answer ? "Correct." : "Not quite."}</b> {q.explanation}
        </p>
      )}
    </div>
  );
}
