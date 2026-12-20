"use client";
import { motion } from "framer-motion";
import { CheckCircle2, Eye, EyeOff, Sparkles, XCircle } from "lucide-react";
import { useState } from "react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { ScoreRing } from "@/components/ui/score-ring";
import { Button } from "@/components/ui/button";
import type { SimDimension, SimResult } from "@/lib/career";
import type { SimTemplate } from "@/lib/content/types";
import { dimLabel, SIM_PASS_MARK } from "@/lib/simulation/evaluate";
import { cn } from "@/lib/utils";

export function ResultPanel({ r, t }: { r: SimResult; t: SimTemplate }) {
  const [ref, setRef] = useState(false);
  const dims = Object.entries(r.dimensions) as [SimDimension, number][];
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={cn(r.passed && "ring-1 ring-lvl-verified/40")}>
        <CardHeader icon={<Sparkles />} title={r.passed ? "Passed — evidence added to your Skill Passport" : "Not passed yet — here's how to get there"} subtitle={`Pass mark ${SIM_PASS_MARK}. ${r.source === "llm" ? "Feedback written by the AI reviewer; the score is deterministic." : "Deterministic rubric + test evaluation."}`} />
        <CardBody className="grid gap-6 lg:grid-cols-[180px_1fr]">
          <div className="flex flex-col items-center">
            <ScoreRing value={r.score} size={150} label="Score" color={r.passed ? "hsl(var(--lvl-verified))" : "hsl(var(--warn))"} />
            {r.tests.total > 0 && <p className="mt-2 text-[12.5px] text-muted">{r.tests.passed}/{r.tests.total} tests · {r.tests.hiddenPassed}/{r.tests.hiddenTotal} hidden</p>}
          </div>
          <div className="space-y-5">
            <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {dims.map(([d, v]) => (
                <div key={d}>
                  <div className="flex justify-between text-[12.5px]"><span className="text-muted">{dimLabel(d)}</span><span className="tabular">{v}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><motion.span initial={{ width: 0 }} animate={{ width: `${v}%` }} className={cn("block h-full rounded-full", v >= 70 ? "bg-lvl-verified" : v >= 45 ? "bg-warn" : "bg-danger")} /></div>
                </div>
              ))}
            </div>
            <div>
              <p className="mb-2 text-[13px] font-semibold">Job competencies</p>
              <div className="flex flex-wrap gap-2">
                {r.competencies.map((c) => (
                  <span key={c.competency} className={cn("rounded-lg border px-2.5 py-1 text-[12px]", c.score >= 60 ? "border-lvl-verified/30 bg-lvl-verified/[0.07]" : "")}>{c.competency} <span className="tabular text-subtle">{c.score}</span></span>
                ))}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-[13px] font-semibold text-lvl-verified">Strengths</p>
                <ul className="mt-1.5 space-y-1 text-[12.5px] text-muted">{r.strengths.length ? r.strengths.map((s) => <li key={s}>• {s}</li>) : <li>—</li>}</ul>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-warn">Improve</p>
                <ul className="mt-1.5 space-y-1 text-[12.5px] text-muted">{r.improvements.length ? r.improvements.map((s) => <li key={s}>• {s}</li>) : <li>—</li>}</ul>
              </div>
            </div>
            {r.tests.details.length > 0 && (
              <ul className="grid gap-1 text-[12.5px] sm:grid-cols-2">
                {r.tests.details.map((d, i) => (
                  <li key={i} className="flex items-center gap-1.5">{d.passed ? <CheckCircle2 className="size-3.5 text-lvl-verified" /> : <XCircle className="size-3.5 text-danger" />}<span className={cn(!d.passed && "text-muted")}>{d.hidden ? `Hidden test ${i + 1}` : d.name}</span></li>
                ))}
              </ul>
            )}
            <div>
              <Button size="sm" variant="ghost" onClick={() => setRef((x) => !x)}>{ref ? <EyeOff /> : <Eye />} {ref ? "Hide" : "Show"} reference solution</Button>
              {ref && <CodeEditor value={t.reference} readOnly language={t.language} minRows={6} className="mt-2" />}
            </div>
          </div>
        </CardBody>
      </Card>
    </motion.div>
  );
}
