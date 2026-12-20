"use client";
import { motion } from "framer-motion";
import { FileText, Quote } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { CandidateProfile, RequirementMatch } from "@/lib/schemas";
import { STATUS_META } from "@/lib/levels";
import { LevelBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function RequirementsTable({ reqs, selected, onSelect }: { reqs: RequirementMatch[]; selected: string | null; onSelect: (id: string) => void }) {
  const sorted = useMemo(() => [...reqs].sort((a, b) => b.weight - a.weight), [reqs]);
  return (
    <div className="overflow-hidden rounded-2xl border bg-surface shadow-card">
      <div className="grid grid-cols-[1.3fr_0.8fr_0.9fr_0.7fr] gap-3 border-b bg-surface-2/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">
        <span>Requirement</span>
        <span>Status</span>
        <span>Evidence level</span>
        <span className="text-right">Confidence</span>
      </div>
      <div className="divide-y">
        {sorted.map((r) => {
          const active = selected === r.reqId;
          return (
            <button key={r.reqId} onClick={() => onSelect(r.reqId)} className={cn("grid w-full grid-cols-[1.3fr_0.8fr_0.9fr_0.7fr] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60", active && "bg-accent/[0.06]")}>
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  {active && <motion.span layoutId="req-dot" className="size-1.5 rounded-full bg-accent" />}
                  <span className="truncate text-[13.5px] font-medium">{r.skill}</span>
                </span>
                <span className="text-[11.5px] text-subtle">{r.type === "must-have" ? "Must-have" : "Nice-to-have"}</span>
              </span>
              <span>
                <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset", STATUS_META[r.status].cls)}>{STATUS_META[r.status].label}</span>
              </span>
              <span>{r.level ? <LevelBadge level={r.level} /> : <span className="text-[12px] text-subtle">—</span>}</span>
              <span className="flex items-center justify-end gap-2">
                <span className="hidden h-1 w-14 rounded-full bg-surface-2 sm:block">
                  <span className="block h-full rounded-full bg-accent/80" style={{ width: `${r.confidence}%` }} />
                </span>
                <span className="tabular w-7 text-right text-[12.5px] font-medium">{r.confidence}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ResumePanel({ profile, req }: { profile: CandidateProfile; req: RequirementMatch | null }) {
  const quotes = useMemo(() => new Set((req?.evidence ?? []).filter((e) => e.type === "resume" || e.type === "hidden").map((e) => e.quote.trim())), [req]);
  const external = (req?.evidence ?? []).filter((e) => e.type !== "resume" && e.type !== "hidden");
  const first = useRef<HTMLParagraphElement | null>(null);
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (first.current && box.current) box.current.scrollTo({ top: first.current.offsetTop - box.current.offsetTop - 60, behavior: "smooth" });
  }, [req]);
  let marked = false;
  const strip = (l: string) => l.replace(/^\s*[-•*]\s+/, "").trim();
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border bg-surface shadow-card lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:self-start">
      <div className="border-b px-4 py-3">
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <FileText className="size-4 text-muted" /> {req ? `Evidence for ${req.skill}` : "Your resume"}
        </p>
        <p className="mt-0.5 text-[12px] text-subtle">{req ? req.reasoning : "Select a requirement to highlight the lines that support it."}</p>
      </div>
      {external.length > 0 && (
        <div className="space-y-1.5 border-b bg-surface-2/40 px-4 py-3">
          {external.slice(0, 3).map((e) => (
            <div key={e.id} className="flex gap-2 text-[12px]">
              <Quote className="mt-0.5 size-3 shrink-0 text-lvl-demonstrated" />
              <span className="min-w-0"><span className="font-medium text-fg">{e.label}</span> <span className="text-muted">— {e.quote.slice(0, 120)}{e.quote.length > 120 ? "…" : ""}</span></span>
            </div>
          ))}
        </div>
      )}
      <div ref={box} className="scrollbar-thin relative max-h-[460px] flex-1 overflow-y-auto lg:max-h-none px-4 py-3 font-mono text-[12px] leading-relaxed">
        {profile.sections.map((s) => (
          <div key={s.title} className="mb-3">
            {s.title !== "Header" && <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-subtle">{s.title}</p>}
            {s.lines.map((l, i) => {
              const hit = quotes.has(strip(l)) || quotes.has(l.trim());
              const ref = hit && !marked ? ((marked = true), first) : undefined;
              return (
                <p key={i} ref={ref} className={cn("rounded px-1.5 py-0.5 transition-colors duration-300", hit ? "bg-accent/15 text-fg ring-1 ring-inset ring-accent/40" : "text-muted")}>
                  {l}
                </p>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
