"use client";
import { AlertTriangle, Check, Eye, EyeOff, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Notice } from "@/components/ui/states";
import { factCheck } from "@/lib/achievements";
import type { ResumeDoc } from "@/lib/resume-doc";
import { SECTIONS, TEMPLATES, type SectionId } from "@/lib/resume-builder";
import type { ResumeDraft } from "@/lib/store";
import { cn } from "@/lib/utils";

const LABEL: Record<SectionId, string> = { summary: "Summary", skills: "Skills", experience: "Experience", projects: "Projects", education: "Education", extra: "Other sections" };

export function BuilderPanel({ draft, base, sources, onChange, onReset }: { draft: ResumeDraft; base: ResumeDoc; sources: string[]; onChange: (d: ResumeDraft) => void; onReset: () => void }) {
  const issues = useMemo(() => factCheck(`${draft.headline}\n${draft.summary}\n${draft.skillsOverride}`, sources), [draft.headline, draft.summary, draft.skillsOverride, sources]);
  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[13px] font-semibold">Template</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" onClick={() => onChange({ ...draft, template: t.id })} className={cn("rounded-xl border p-3 text-left transition-colors", draft.template === t.id ? "border-accent/60 bg-accent/[0.07]" : "hover:bg-surface-2/50")} aria-pressed={draft.template === t.id}>
              <div className={cn("mb-2 h-16 overflow-hidden rounded-md bg-white p-1.5", t.id === "modern" && "border-t-4 border-[#0B1530]")}>
                <div className={cn("h-1.5 w-1/2 rounded-sm", t.id === "modern" ? "bg-[#0B1530]" : "bg-neutral-800")} />
                {[0, 1, 2].map((i) => <div key={i} className={cn("mt-1.5 space-y-0.5", t.id === "compact" && "mt-1")}><div className={cn("h-px w-full", t.id === "modern" ? "bg-[#C9A24B]" : "bg-neutral-300")} /><div className="h-1 w-5/6 rounded-sm bg-neutral-200" /></div>)}
              </div>
              <p className="flex items-center gap-1.5 text-[13px] font-medium">{draft.template === t.id && <Check className="size-3.5 text-accent-text" />}{t.name}</p>
              <p className="text-[11.5px] text-subtle">{t.blurb}</p>
            </button>
          ))}
        </div>
      </div>
      <Field label="Headline"><Input value={draft.headline} onChange={(e) => onChange({ ...draft, headline: e.target.value })} maxLength={140} placeholder="e.g. Frontend developer · React, TypeScript" /></Field>
      <Field label="Contact line" hint="Email · phone · city · GitHub / portfolio links"><Input value={draft.contact} onChange={(e) => onChange({ ...draft, contact: e.target.value })} maxLength={200} /></Field>
      <Field label="Summary"><Textarea value={draft.summary} onChange={(e) => onChange({ ...draft, summary: e.target.value })} maxLength={700} className="min-h-[96px]" placeholder="2–3 lines: who you are, what you've built, what role you want." /></Field>
      <Field label="Skills (optional override)" hint={`Comma-separated. Leave empty to use your evidence-ordered skills: ${base.skills.slice(0, 6).join(", ")}…`}><Input value={draft.skillsOverride} onChange={(e) => onChange({ ...draft, skillsOverride: e.target.value })} maxLength={600} /></Field>
      {issues.length > 0 && <Notice tone="warn" icon={<AlertTriangle />}>Honesty check: {issues.map((i) => i.message).join(" ")} It isn&apos;t in your resume or evidence — keep it only if it&apos;s true, and be ready to prove it.</Notice>}
      <div>
        <p className="mb-2 text-[13px] font-semibold">Sections</p>
        <div className="flex flex-wrap gap-2">
          {SECTIONS.map((sec) => {
            const hidden = !!draft.hidden[sec];
            return <Button key={sec} size="sm" variant={hidden ? "ghost" : "secondary"} onClick={() => onChange({ ...draft, hidden: { ...draft.hidden, [sec]: !hidden } })} aria-pressed={!hidden}>{hidden ? <EyeOff /> : <Eye />} {LABEL[sec]}</Button>;
          })}
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onReset}><RotateCcw /> Reset builder edits</Button>
    </div>
  );
}
