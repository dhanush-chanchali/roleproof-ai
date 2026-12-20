"use client";
import { Bot, CheckCircle2, CircleAlert, Info, ShieldAlert, ShieldCheck, ShieldQuestion, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AI_VERDICT_LABEL, VERDICT_LABEL, type AiVerdict, type AuthSignal, type AuthVerdict, type Authenticity } from "@/lib/certs-authenticity";
import { cn } from "@/lib/utils";

const VERDICT: Record<AuthVerdict, { tone: "success" | "warn" | "danger"; icon: React.ReactNode; bar: string }> = {
  consistent: { tone: "success", icon: <ShieldCheck />, bar: "bg-lvl-verified" },
  review: { tone: "warn", icon: <ShieldQuestion />, bar: "bg-warn" },
  "high-risk": { tone: "danger", icon: <ShieldAlert />, bar: "bg-danger" },
};
const AI_TONE: Record<AiVerdict, "danger" | "warn" | "success" | "neutral"> = { declared: "danger", likely: "warn", "none-found": "success", "not-checkable": "neutral" };
const AI_SHORT: Record<AiVerdict, string> = { declared: "AI-generated", likely: "Possibly AI", "none-found": "No AI signals", "not-checkable": "AI: not checkable" };
const GROUP: Record<AuthSignal["group"], string> = { ai: "AI generation", editing: "File & editing", content: "Content", issuer: "Issuer & link" };
const LEVEL_ICON: Record<AuthSignal["level"], React.ReactNode> = {
  ok: <CheckCircle2 className="text-lvl-verified" />,
  info: <Info className="text-subtle" />,
  warn: <CircleAlert className="text-warn" />,
  risk: <ShieldAlert className="text-danger" />,
};

/** Compact chips for a list row. */
export function AuthenticityChips({ a }: { a: Authenticity }) {
  return (
    <>
      <Badge tone={AI_TONE[a.ai]}><Sparkles /> {AI_SHORT[a.ai]}</Badge>
      {a.verdict !== "consistent" && <Badge tone={VERDICT[a.verdict].tone}>{VERDICT[a.verdict].icon} {a.verdict === "review" ? "Review" : "High risk"}</Badge>}
    </>
  );
}

/** Full, explainable authenticity report. */
export function AuthenticityReport({ a, compact = false }: { a: Authenticity; compact?: boolean }) {
  const v = VERDICT[a.verdict];
  const groups = (Object.keys(GROUP) as AuthSignal["group"][]).map((g) => ({ g, items: a.signals.filter((s) => s.group === g) })).filter((x) => x.items.length);
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border bg-surface-2/40 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Is it AI-made?</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold"><Bot className="size-4 text-muted" /> {AI_VERDICT_LABEL[a.ai]}</p>
        </div>
        <div className="rounded-xl border bg-surface-2/40 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Consistency</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold [&_svg]:size-4">{v.icon} {VERDICT_LABEL[a.verdict]}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" role="meter" aria-valuenow={a.score} aria-valuemin={0} aria-valuemax={100} aria-label="Consistency score">
            <div className={cn("h-full rounded-full transition-all duration-700", v.bar)} style={{ width: `${Math.max(4, a.score)}%` }} />
          </div>
        </div>
      </div>
      <p className="text-[12.5px] leading-relaxed text-muted">{a.summary}</p>
      {groups.map(({ g, items }) => (
        <div key={g}>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">{GROUP[g]}</p>
          <ul className="space-y-1.5">
            {items.map((s) => (
              <li key={s.id} className="flex gap-2.5 text-[12.5px] [&_svg]:mt-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0">
                {LEVEL_ICON[s.level]}
                <span><span className="font-medium text-fg">{s.label}</span>{!compact && <span className="block text-muted">{s.detail}</span>}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {a.reviewer && a.reviewer.notes.length > 0 && (
        <div className="rounded-xl border border-accent/25 bg-accent/[0.05] p-3">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-accent-text"><Sparkles className="size-3.5" /> AI reviewer notes</p>
          <ul className="list-disc space-y-0.5 pl-4 text-[12.5px] text-muted">{a.reviewer.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      )}
      <p className="text-[11px] leading-relaxed text-subtle">Signals help you decide what to check. They can&apos;t prove a certificate real or fake — only the issuer can, and only issuer checks can mark it Verified.</p>
    </div>
  );
}
