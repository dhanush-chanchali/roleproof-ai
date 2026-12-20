"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Quote, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { EvidenceFlow } from "@/components/graph/flow";
import { Button } from "@/components/ui/button";
import { LevelBadge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { LEVELS, type Level } from "@/lib/schemas";
import { LEVEL_META, UPGRADE_HINT } from "@/lib/levels";
import { cn } from "@/lib/utils";

export default function GraphPage() {
  const [levels, setLevels] = useState<Set<Level>>(new Set(LEVELS));
  const [onlyJob, setOnlyJob] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  // Turning off the last visible level shows every level again, so a click always does something.
  const toggle = (l: Level) => setLevels((s) => { const n = new Set(s); if (n.has(l)) n.delete(l); else n.add(l); return n.size ? n : new Set(LEVELS); });
  return (
    <Gate>
      {({ d }) => {
        const node = sel ? d.graph.skills.find((s) => s.skill === sel) : null;
        const req = sel ? d.match.requirements.find((r) => r.skill === sel) : null;
        return (
          <div className="container pb-10">
            <PageHeader eyebrow="Unified skill evidence graph" title="Every claim, linked to its proof." description="Sources on the left, your skills in the middle, the job's requirements on the right. Click any skill to see the evidence behind it." />
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {LEVELS.map((l) => (
                <button key={l} type="button" aria-pressed={levels.has(l)} onClick={() => toggle(l)} className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all", levels.has(l) ? "bg-surface text-fg" : "bg-transparent text-subtle opacity-60")}>
                  <span className={cn("size-2 rounded-full", LEVEL_META[l].dot)} />
                  {LEVEL_META[l].label}
                  <span className="tabular text-subtle">{d.graph.skills.filter((s) => s.level === l && (s.explicit || s.hidden || s.requiredBy.length)).length}</span>
                </button>
              ))}
              <label className="ml-auto flex items-center gap-2 text-[12.5px] text-muted">
                <Switch checked={onlyJob} onCheckedChange={setOnlyJob} /> Only job-relevant
              </label>
            </div>
            <div className="relative h-[680px] overflow-hidden rounded-2xl border bg-surface/60">
              <EvidenceFlow graph={d.graph} job={d.job} match={d.match} evidence={d.proof.items} levels={levels} onlyJob={onlyJob} selected={sel} onSelect={setSel} />
              <div className="pointer-events-none absolute left-3 top-3 flex gap-4 rounded-xl border bg-surface/90 px-3 py-2 text-[11.5px] text-muted backdrop-blur">
                <span>Sources</span><ArrowRight className="size-3 self-center" /><span>Skills</span><ArrowRight className="size-3 self-center" /><span>Requirements</span>
                <span className="ml-2 border-l pl-3">Dashed = claimed only</span>
              </div>
              <AnimatePresence>
                {node && (
                  <motion.aside initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} className="scrollbar-thin absolute bottom-3 right-3 top-3 z-10 w-[340px] overflow-y-auto rounded-2xl border bg-surface p-5 shadow-lift">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-h2">{node.skill}</p>
                        <p className="text-[12px] text-subtle">{node.category}{node.hidden && !node.explicit ? " · hidden skill" : ""}</p>
                      </div>
                      <button onClick={() => setSel(null)} className="grid size-7 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label="Close"><X className="size-4" /></button>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <LevelBadge level={node.level} size="md" />
                      <span className="tabular text-[13px] text-muted">Confidence <span className="font-semibold text-fg">{node.confidence}</span>/100</span>
                    </div>
                    {req && <p className="mt-3 rounded-lg bg-surface-2/60 px-3 py-2 text-[12.5px] text-muted">{req.type === "must-have" ? "Must-have" : "Nice-to-have"} for this job — {req.reasoning}</p>}
                    <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wider text-subtle">Evidence · {node.sources.length}</p>
                    <div className="space-y-2">
                      {node.sources.slice(0, 8).map((s) => (
                        <div key={s.id} className="rounded-xl border bg-bg/40 p-3">
                          <p className="text-[11.5px] font-medium text-muted">{s.label}</p>
                          <p className="mt-1 flex gap-1.5 text-[12.5px] leading-relaxed"><Quote className="mt-0.5 size-3 shrink-0 text-subtle" />{s.quote.slice(0, 200)}{s.quote.length > 200 ? "…" : ""}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-wider text-subtle">How to upgrade</p>
                    <p className="text-[13px] leading-relaxed">{UPGRADE_HINT[node.level]}</p>
                    {node.level !== "VERIFIED" && (
                      <Button asChild size="sm" className="mt-3 w-full"><Link href={node.level === "DEFENDED" ? "/plan" : "/defense"}>{node.level === "DEFENDED" ? "Find a mission" : "Defend this skill"} <ArrowRight /></Link></Button>
                    )}
                  </motion.aside>
                )}
              </AnimatePresence>
            </div>
          </div>
        );
      }}
    </Gate>
  );
}
