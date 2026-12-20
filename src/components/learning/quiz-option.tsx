"use client";
import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type OptionState = "idle" | "selected" | "correct" | "wrong" | "missed";

/** One answer choice. "missed" = the correct answer the learner didn't pick. */
export function QuizOption({ label, index, state, onClick, disabled, name }: { label: string; index: number; state: OptionState; onClick?: () => void; disabled?: boolean; name: string }) {
  const letter = String.fromCharCode(65 + index);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={state === "selected" || state === "correct" || state === "wrong"}
      aria-label={`${name} option ${letter}: ${label}`}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13.5px] leading-relaxed transition-colors disabled:cursor-default",
        state === "idle" && "bg-surface hover:border-fg/20 hover:bg-surface-2/60",
        state === "selected" && "border-accent/60 bg-accent/10",
        state === "correct" && "border-lvl-verified/50 bg-lvl-verified/10",
        state === "missed" && "border-lvl-verified/50 border-dashed bg-lvl-verified/[0.05]",
        state === "wrong" && "border-danger/50 bg-danger/[0.08]",
      )}
    >
      <span className={cn("grid size-5 shrink-0 place-items-center rounded-md text-[11px] font-semibold ring-1 ring-inset", state === "selected" ? "bg-accent text-accent-fg ring-accent" : "bg-surface-2 text-muted ring-border")}>{letter}</span>
      <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{label}</span>
      {(state === "correct" || state === "missed") && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lvl-verified" />}
      {state === "wrong" && <XCircle className="mt-0.5 size-4 shrink-0 text-danger" />}
    </button>
  );
}

export function optionState(i: number, chosen: number | null | undefined, answer: number | null, revealed: boolean): OptionState {
  if (!revealed || answer === null) return chosen === i ? "selected" : "idle";
  if (i === answer) return chosen === i ? "correct" : "missed";
  return chosen === i ? "wrong" : "idle";
}
