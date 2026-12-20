"use client";
import { Briefcase, Check } from "lucide-react";
import { useMemo } from "react";
import { Textarea } from "@/components/ui/input";
import { SAMPLE_JOBS } from "@/data/jobs";
import { parseJobOffline } from "@/lib/fallback/job";
import { cn } from "@/lib/utils";

export function JobStep({ value, jobId, onChange, error }: { value: string; jobId?: string; onChange: (text: string, jobId?: string) => void; error?: string }) {
  const preview = useMemo(() => (value.trim().length >= 60 ? parseJobOffline(value) : null), [value]);
  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <p className="mb-3 text-[13px] font-medium">Pick a sample role</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {SAMPLE_JOBS.map((j) => {
            const active = jobId === j.id;
            return (
              <button
                key={j.id}
                onClick={() => onChange(j.text, j.id)}
                className={cn("flex items-start gap-3 rounded-xl border bg-surface p-3 text-left transition-all hover:border-fg/20 hover:bg-surface-2/60", active && "border-accent/50 bg-accent/[0.06]")}
              >
                <div className={cn("grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset", active ? "bg-accent text-accent-fg ring-transparent" : "bg-surface-2 text-muted ring-border")}>
                  {active ? <Check className="size-4" /> : <Briefcase className="size-4" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{j.title}</p>
                  <p className="truncate text-[12px] text-subtle">{j.company}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-[13px] font-medium">…or paste any job description</p>
        <Textarea value={value} onChange={(e) => onChange(e.target.value, undefined)} placeholder="Paste the full job description, including requirements…" className="min-h-[300px] text-[13px]" invalid={!!error} />
        {error ? (
          <p className="text-[12.5px] text-danger">{error}</p>
        ) : preview ? (
          <p className="text-[12.5px] text-subtle">
            Detected <span className="font-medium text-fg">{preview.role}</span> · {preview.requirements.filter((r) => r.type === "must-have").length} must-haves · {preview.requirements.filter((r) => r.type === "nice-to-have").length} nice-to-haves
          </p>
        ) : null}
      </div>
    </div>
  );
}
