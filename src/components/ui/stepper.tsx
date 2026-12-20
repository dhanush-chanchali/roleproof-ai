"use client";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stepper({ steps, current, onSelect, completed }: { steps: { title: string; hint: string }[]; current: number; onSelect?: (i: number) => void; completed: boolean[] }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-4">
      {steps.map((s, i) => {
        const done = completed[i] && i !== current;
        const active = i === current;
        const reachable = onSelect && (i <= current || completed.slice(0, i).every(Boolean));
        return (
          <li key={s.title}>
            <button
              type="button"
              disabled={!reachable}
              onClick={() => reachable && onSelect?.(i)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all",
                active ? "border-accent/50 bg-accent/[0.07] shadow-glow" : "bg-surface hover:bg-surface-2",
                !reachable && "cursor-not-allowed opacity-60",
              )}
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ring-1 ring-inset tabular",
                  done ? "bg-lvl-verified text-white ring-transparent" : active ? "bg-accent text-accent-fg ring-transparent" : "bg-surface-2 text-muted ring-border",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-fg">{s.title}</span>
                <span className="block truncate text-[11.5px] text-subtle">{s.hint}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
