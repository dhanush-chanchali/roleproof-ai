"use client";
import { Award, BookOpen, Check, ListChecks } from "lucide-react";
import { TECHSNAP_EVIDENCE } from "@/data/techsnap";
import { VERIFY_QUIZ_THRESHOLD } from "@/lib/graph";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ICON = { quiz: ListChecks, certificate: Award, article: BookOpen } as const;

export function TechsnapStep({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-muted">
          Quizzes scored {VERIFY_QUIZ_THRESHOLD}%+ and certificates <span className="text-lvl-verified">verify</span> a skill. Articles add context to your learning plan.
        </p>
        <div className="flex gap-2">
          <button onClick={() => onChange(TECHSNAP_EVIDENCE.map((e) => e.id))} className="text-[12.5px] font-medium text-accent-text hover:underline">
            Select all
          </button>
          <span className="text-subtle">·</span>
          <button onClick={() => onChange([])} className="text-[12.5px] font-medium text-muted hover:text-fg">
            Clear
          </button>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {TECHSNAP_EVIDENCE.map((e) => {
          const on = selected.includes(e.id);
          const Icon = ICON[e.kind];
          const verifies = e.kind === "certificate" || (e.kind === "quiz" && (e.score ?? 0) >= VERIFY_QUIZ_THRESHOLD);
          return (
            <button key={e.id} onClick={() => toggle(e.id)} className={cn("flex items-start gap-3 rounded-xl border bg-surface p-3.5 text-left transition-all hover:bg-surface-2/60", on && "border-accent/50 bg-accent/[0.05]")} aria-pressed={on}>
              <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md ring-1 ring-inset transition-colors", on ? "bg-accent text-accent-fg ring-transparent" : "ring-border")}>{on && <Check className="size-3.5" />}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[12px] capitalize text-subtle">
                  <Icon className="size-3.5" /> {e.kind}
                </p>
                <p className="mt-0.5 text-[13px] font-medium leading-snug">{e.title}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge>{e.skill}</Badge>
                  {e.score !== undefined && <Badge tone={verifies ? "success" : "warn"}>{e.score}%</Badge>}
                  {verifies && <Badge tone="success">Verifies</Badge>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
