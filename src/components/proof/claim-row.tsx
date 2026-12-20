"use client";
import Link from "next/link";
import { AlertOctagon, ChevronDown, FlaskConical, GitBranch, MessageSquareText, Send } from "lucide-react";
import { useState } from "react";
import { LevelBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import type { Assessment, ClaimRow } from "@/lib/claims/engine";
import { simsFor } from "@/lib/recommend";
import { cn, timeAgo } from "@/lib/utils";

export const ASSESS_TONE: Record<Assessment, string> = {
  Supported: "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/30",
  "Partially supported": "bg-lvl-demonstrated/10 text-lvl-demonstrated ring-lvl-demonstrated/30",
  "Needs validation": "bg-warn/10 text-warn ring-warn/30",
  "Implied — not claimed": "bg-lvl-defended/10 text-lvl-defended ring-lvl-defended/30",
};

export function ClaimRowView({ row, clarification, onClarify }: { row: ClaimRow; clarification?: { text: string; at: string }; onClarify: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(clarification?.text ?? "");
  const sim = row.assessment !== "Supported" ? simsFor(row.skill, 1)[0] : undefined;
  return (
    <div className="border-b last:border-b-0">
      <button onClick={() => setOpen((o) => !o)} className="grid w-full grid-cols-[minmax(0,1.3fr)_110px_minmax(0,1.6fr)_170px_28px] items-center gap-3 px-4 py-3 text-left text-[13px] hover:bg-surface-2/40 max-md:grid-cols-[1fr_auto]" aria-expanded={open}>
        <span className="min-w-0">
          <span className="flex items-center gap-2 font-medium">
            {row.skill}
            {row.required && <span className="rounded bg-accent/12 px-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-accent-text">Job</span>}
            {row.contradictions.length > 0 && <AlertOctagon className="size-3.5 text-danger" aria-label="Contradiction" />}
          </span>
          <span className="block text-[11.5px] text-subtle">{row.category}</span>
        </span>
        <span className="text-muted max-md:hidden">{row.claim}</span>
        <span className="truncate text-muted max-md:hidden">{row.evidence.length ? row.evidence.map((e) => e.kind).filter((v, i, a) => a.indexOf(v) === i).join(" · ") : "No evidence found"}</span>
        <span className="flex items-center gap-2 max-md:justify-end">
          <span className={cn("rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", ASSESS_TONE[row.assessment])}>{row.assessment}</span>
          <span className="tabular text-[12px] text-subtle max-md:hidden">{row.confidence}%</span>
        </span>
        <ChevronDown className={cn("size-4 text-subtle transition-transform max-md:hidden", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-5 bg-surface-2/30 px-4 py-4 text-[13px] lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center gap-2"><LevelBadge level={row.level} /> <span className="text-subtle">Confidence {row.confidence}/100</span></div>
            <p className="leading-relaxed text-muted">{row.explanation}</p>
            {row.contradictions.map((c) => (
              <p key={c} className="flex items-start gap-2 rounded-xl border border-danger/25 bg-danger/[0.06] p-2.5 text-[12.5px]"><AlertOctagon className="mt-0.5 size-3.5 shrink-0 text-danger" /> {c}</p>
            ))}
            <ul className="space-y-2">
              {row.evidence.map((e, i) => (
                <li key={i} className="rounded-xl border bg-surface p-2.5">
                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-subtle">{e.kind} · {e.label}</p>
                  <p className="mt-1 line-clamp-3 text-[12.5px] text-muted">“{e.quote}”</p>
                </li>
              ))}
              {!row.evidence.length && <li className="text-subtle">No supporting source yet.</li>}
            </ul>
          </div>
          <div className="space-y-3">
            {row.question && (
              <div className="rounded-xl border bg-surface p-3">
                <p className="text-[12.5px] font-medium">Clarify this claim</p>
                <p className="mt-1 text-[12.5px] text-muted">{row.question}</p>
                <Textarea value={text} onChange={(e) => setText(e.target.value)} className="mt-2 min-h-[80px] text-[13px]" placeholder="Your explanation (stays self-reported until proven)" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11.5px] text-subtle">{clarification ? `Saved ${timeAgo(clarification.at)}` : "Self-reported context is shown to you and, if you choose, recruiters — it never raises the level."}</span>
                  <Button size="sm" variant="secondary" disabled={text.trim().length < 10} onClick={() => onClarify(text.trim())}><Send /> Save</Button>
                </div>
              </div>
            )}
            {row.assessment !== "Supported" && (
              <div className="flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline"><Link href="/defense"><MessageSquareText /> Defend it</Link></Button>
                {sim && <Button asChild size="sm" variant="outline"><Link href={`/simulations?template=${sim.id}`}><FlaskConical /> {sim.category} challenge</Link></Button>}
                <Button asChild size="sm" variant="ghost"><Link href="/github"><GitBranch /> Add repo evidence</Link></Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
