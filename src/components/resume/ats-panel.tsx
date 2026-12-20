import { CheckCircle2, CircleAlert } from "lucide-react";
import { ScoreRing } from "@/components/ui/score-ring";
import type { AtsItem } from "@/lib/resume-builder";
import { cn } from "@/lib/utils";

export function AtsPanel({ score, items }: { score: number; items: AtsItem[] }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-5 rounded-2xl border bg-surface p-4">
        <ScoreRing value={score} size={104} stroke={9} label="ATS" color={score >= 80 ? "hsl(var(--lvl-verified))" : score >= 60 ? "hsl(var(--warn))" : "hsl(var(--danger))"} />
        <p className="text-[13px] leading-relaxed text-muted">How easily an applicant-tracking system can parse your resume and match it to <b>this</b> job. It checks structure and keywords — it never rewards keyword stuffing, and it&apos;s not a hiring prediction.</p>
      </div>
      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.id} className={cn("flex gap-3 rounded-xl border p-3", !i.ok && "border-warn/30 bg-warn/[0.05]")}>
            {i.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lvl-verified" /> : <CircleAlert className="mt-0.5 size-4 shrink-0 text-warn" />}
            <span className="text-[13px]"><span className="block font-medium">{i.label}</span><span className="text-[12.5px] text-muted">{i.detail}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
