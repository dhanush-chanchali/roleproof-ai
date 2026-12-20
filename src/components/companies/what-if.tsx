"use client";
import { useMemo, useState } from "react";
import { GitCompareArrows, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState, Notice } from "@/components/ui/states";
import { SAMPLE_JOBS } from "@/data/jobs";
import { parseJobOffline } from "@/lib/fallback/job";
import { FIT_TONE, fitAgainst, requirementsFromSkills, useFitContext, type Fit } from "@/lib/fit";
import { uid, type Target } from "@/lib/career";
import { useActive, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function targetFromJd(role: string, company: string, text: string, basis: Target["basis"]): Target {
  const j = parseJobOffline(text);
  return { id: uid("tgt"), role, company, basis, createdAt: new Date().toISOString(), skills: j.requirements.map((r) => ({ skill: r.skill, weight: r.weight, type: r.type })) };
}

export function WhatIf() {
  const ctx = useFitContext();
  const w = useActive();
  const targets = useStore((s) => s.targets);
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [sample, setSample] = useState("");

  const results = useMemo(() => {
    if (!ctx) return [];
    return targets.map((t) => ({ t, fit: fitAgainst(ctx, requirementsFromSkills(t.role, t.company, t.skills)) })).filter((x): x is { t: Target; fit: Fit } => !!x.fit);
  }, [ctx, targets]);

  const best = [...results].sort((a, b) => b.fit.match.readiness - a.fit.match.readiness)[0];
  const shared = useMemo(() => {
    const count = new Map<string, number>();
    results.forEach((r) => r.fit.missing.concat(r.fit.claimed).forEach((s) => count.set(s, (count.get(s) ?? 0) + 1)));
    return Array.from(count.entries()).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([s]) => s).slice(0, 6);
  }, [results]);

  function add(t: Target) {
    if (targets.length >= 4) return toast.error("Compare up to 4 targets — remove one first.");
    patch((s) => ({ targets: [...s.targets, t] }));
    log("analysis", `Added target ${t.role} at ${t.company}`, `target:${t.role}:${t.company}`);
  }

  if (!ctx) return <EmptyState icon={<GitCompareArrows />} title="Compare career targets" body="Run an analysis first, then compare how your evidence fits up to four companies or roles." action={{ label: "Start an analysis", href: "/workspace" }} />;

  return (
    <div className="space-y-5">
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <p className="flex-1 text-[13.5px] text-muted">Add targets from Company Explorer (“Add to what-if”), your current analysis, or a sample role. Up to 4.</p>
        {w?.run && !targets.some((t) => t.role === w.run!.job.role) && (
          <Button size="sm" variant="secondary" onClick={() => add({ id: uid("tgt"), role: w.run!.job.role, company: w.run!.job.company || "Current target", basis: "pasted", createdAt: new Date().toISOString(), skills: w.run!.job.requirements.map((r) => ({ skill: r.skill, weight: r.weight, type: r.type })) })}>
            <Plus /> Current target job
          </Button>
        )}
        <div className="flex gap-2">
          <Select value={sample} onChange={(e) => setSample(e.target.value)} aria-label="Sample role">
            <option value="">Add a sample role…</option>
            {SAMPLE_JOBS.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </Select>
          <Button size="sm" className="h-10" disabled={!sample} onClick={() => { const j = SAMPLE_JOBS.find((x) => x.id === sample); if (j) add(targetFromJd(j.title, `${j.company} (sample JD)`, j.text, "sample")); setSample(""); }}>Add</Button>
        </div>
      </Card>

      {results.length === 0 ? (
        <EmptyState icon={<GitCompareArrows />} title="No targets yet" body="Add two or more targets to see how required skills and your gaps change between them." />
      ) : (
        <>
          {best && results.length > 1 && (
            <Notice tone="accent" icon={<Sparkles />}>
              Your current evidence fits <b>{best.t.role}</b> at <b>{best.t.company}</b> best (readiness {best.fit.match.readiness}%).
              {shared.length ? ` Skills that unlock several targets at once: ${shared.join(", ")} — prioritise these.` : ""}
            </Notice>
          )}
          <div className={cn("grid gap-4", results.length > 2 ? "xl:grid-cols-4 md:grid-cols-2" : "md:grid-cols-2")}>
            {results.map(({ t, fit }) => (
              <Card key={t.id} className={cn("flex flex-col p-4", best?.t.id === t.id && results.length > 1 && "ring-1 ring-accent/50")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold">{t.role}</p>
                    <p className="truncate text-[12.5px] text-muted">{t.company}</p>
                    <p className="mt-1 text-[11px] uppercase tracking-wider text-subtle">{t.basis === "live" ? "From live postings" : t.basis === "sample" ? "Sample JD" : "From a JD"}</p>
                  </div>
                  <button onClick={() => patch((s) => ({ targets: s.targets.filter((x) => x.id !== t.id) }))} className="grid size-8 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger" aria-label="Remove target"><Trash2 className="size-4" /></button>
                </div>
                <div className="my-4 flex justify-center"><ScoreRing value={fit.match.readiness} size={104} label="Readiness" /></div>
                <span className={cn("mx-auto inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ring-1 ring-inset", FIT_TONE[fit.cls])}>{fit.cls}</span>
                <dl className="mt-4 space-y-2 text-[12.5px]">
                  <div><dt className="text-lvl-verified">Proven ({fit.proven.length})</dt><dd className="text-muted">{fit.proven.slice(0, 5).join(", ") || "—"}</dd></div>
                  <div><dt className="text-warn">Unproven ({fit.claimed.length})</dt><dd className="text-muted">{fit.claimed.slice(0, 5).join(", ") || "—"}</dd></div>
                  <div><dt className="text-danger">Missing ({fit.missing.length})</dt><dd className="text-muted">{fit.missing.slice(0, 5).join(", ") || "—"}</dd></div>
                </dl>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
