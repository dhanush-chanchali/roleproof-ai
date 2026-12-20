"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, RefreshCcw, TrendingUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LevelBadge } from "@/components/ui/badge";
import { useCountUp } from "@/components/ui/score-ring";
import { LEVELS, type Level } from "@/lib/schemas";
import { reassess, useStore, type Workspace } from "@/lib/store";
import { cn } from "@/lib/utils";

function Num({ v, className }: { v: number; className?: string }) {
  const n = useCountUp(v, 1.4);
  return <span className={cn("tabular", className)}>{n}</span>;
}
const isLevel = (x: string): x is Level => (LEVELS as readonly string[]).includes(x);

export function ReassessCard({ w }: { w: Workspace }) {
  const update = useStore((s) => s.update);
  const [busy, setBusy] = useState(false);
  const r = w.lastReassess;
  const go = async () => {
    setBusy(true);
    await new Promise((res) => setTimeout(res, 900));
    let next: Workspace | null = null;
    update(w.id, (x) => (next = reassess(x)));
    setBusy(false);
    const lr = (next as Workspace | null)?.lastReassess;
    if (lr) {
      const d = lr.afterReady - lr.beforeReady;
      toast.success(d > 0 ? `Readiness up ${d} points` : d === 0 ? "No change yet" : `Readiness down ${-d} points`, { description: d > 0 ? "Every point is backed by new evidence." : "Defend a skill or complete a mission, then reassess." });
    }
  };
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-h3"><TrendingUp className="size-4 text-accent-text" /> Reassess for target job</p>
          <p className="mt-1 text-[13px] text-muted">Re-runs matching on your updated evidence graph and shows exactly what moved.</p>
        </div>
        <Button onClick={go} loading={busy} size="lg">{!busy && <RefreshCcw />} Reassess now</Button>
      </div>
      <AnimatePresence mode="wait">
        {r && (
          <motion.div key={r.at} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="border-t bg-surface-2/30">
            <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr]">
              <div className="flex items-center gap-6">
                {[
                  { k: "Readiness", a: r.beforeReady, b: r.afterReady, suffix: "%" },
                  { k: "Fit", a: r.beforeFit, b: r.afterFit, suffix: "" },
                ].map((x) => (
                  <div key={x.k}>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">{x.k}</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="tabular text-xl text-muted">{x.a}{x.suffix}</span>
                      <ArrowRight className="size-4 self-center text-subtle" />
                      <span className="text-3xl font-semibold"><Num v={x.b} />{x.suffix}</span>
                      {x.b !== x.a && <span className={cn("text-[13px] font-semibold", x.b > x.a ? "text-lvl-verified" : "text-danger")}>{x.b > x.a ? "+" : ""}{x.b - x.a}</span>}
                    </div>
                  </div>
                ))}
              </div>
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">What changed</p>
                {r.changes.length ? (
                  <ul className="space-y-1.5">
                    {r.changes.slice(0, 6).map((c, i) => (
                      <motion.li key={c.skill} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.07 }} className="flex flex-wrap items-center gap-2 text-[13px]">
                        <span className="font-medium">{c.skill}</span>
                        {isLevel(c.from) ? <LevelBadge level={c.from} /> : <span className="text-[11px] text-subtle">Missing</span>}
                        <ArrowRight className="size-3 text-subtle" />
                        {isLevel(c.to) ? <LevelBadge level={c.to} /> : <span className="text-[11px] text-subtle">Missing</span>}
                        <span className={cn("ml-auto tabular text-[12px] font-semibold", c.delta >= 0 ? "text-lvl-verified" : "text-danger")}>{c.delta >= 0 ? "+" : ""}{c.delta}</span>
                      </motion.li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] text-muted">No evidence changed since the last assessment. Defend a skill or complete a mission first.</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
