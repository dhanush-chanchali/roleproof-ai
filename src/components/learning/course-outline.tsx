"use client";
import { CheckCircle2, Circle, ClipboardCheck, Info } from "lucide-react";
import type { CourseProgress } from "@/lib/career";
import type { Course } from "@/lib/content/types";
import { LEARN_PASS } from "@/lib/evidence";
import { bestQuiz, moduleDone } from "@/lib/learning/course";
import { cn } from "@/lib/utils";

export type Selection = { kind: "overview" } | { kind: "lesson"; moduleId: string; lessonId: string } | { kind: "quiz"; moduleId: string };

export function CourseOutline({ course, progress, sel, onSelect }: { course: Course; progress?: CourseProgress; sel: Selection; onSelect: (s: Selection) => void }) {
  const item = (active: boolean) =>
    cn("flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors", active ? "bg-accent/12 text-fg ring-1 ring-inset ring-accent/30" : "text-muted hover:bg-surface-2 hover:text-fg");
  return (
    <nav aria-label="Course outline" className="space-y-4">
      <button type="button" onClick={() => onSelect({ kind: "overview" })} className={item(sel.kind === "overview")} aria-current={sel.kind === "overview" ? "page" : undefined}>
        <Info className="mt-0.5 size-3.5 shrink-0" /> Course overview
      </button>
      {course.modules.map((m, mi) => {
        const best = bestQuiz(progress, m.id);
        const done = moduleDone(course, progress, m.id);
        return (
          <div key={m.id}>
            <p className="mb-1 flex items-center gap-1.5 px-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">
              {done && <CheckCircle2 className="size-3.5 text-lvl-verified" aria-label="Module complete" />}
              Module {mi + 1} · {m.title}
            </p>
            <ul className="space-y-0.5">
              {m.lessons.map((l) => {
                const active = sel.kind === "lesson" && sel.lessonId === l.id;
                const complete = !!progress?.lessons[l.id];
                return (
                  <li key={l.id}>
                    <button type="button" onClick={() => onSelect({ kind: "lesson", moduleId: m.id, lessonId: l.id })} className={item(active)} aria-current={active ? "page" : undefined}>
                      {complete ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-lvl-verified" aria-label="Completed" /> : <Circle className="mt-0.5 size-3.5 shrink-0 text-subtle" aria-label="Not completed" />}
                      <span className="min-w-0 flex-1">{l.title}</span>
                      <span className="shrink-0 text-[11px] text-subtle">{l.minutes}m</span>
                    </button>
                  </li>
                );
              })}
              {m.quiz.length > 0 && (
                <li>
                  <button type="button" onClick={() => onSelect({ kind: "quiz", moduleId: m.id })} className={item(sel.kind === "quiz" && sel.moduleId === m.id)}>
                    <ClipboardCheck className={cn("mt-0.5 size-3.5 shrink-0", best !== null && best >= LEARN_PASS ? "text-lvl-verified" : "text-subtle")} />
                    <span className="min-w-0 flex-1">Module quiz</span>
                    {best !== null && <span className={cn("shrink-0 text-[11px] font-medium", best >= LEARN_PASS ? "text-lvl-verified" : "text-warn")}>best {best}%</span>}
                  </button>
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
