"use client";
import { AlertTriangle, CheckCircle2, CircleDashed, ExternalLink, Lock, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { RepoAnalysis } from "@/lib/github/types";
import { cn, timeAgo } from "@/lib/utils";

const LANG_COLORS = ["bg-lvl-demonstrated", "bg-accent", "bg-lvl-defended", "bg-lvl-verified", "bg-warn", "bg-subtle"];

export function RepoCard({ r, requiredHits }: { r: RepoAnalysis; requiredHits: string[] }) {
  const checks: [string, boolean][] = [
    ["Tests", r.structure.tests],
    ["CI", r.structure.ci],
    ["Docker", r.structure.docker],
    ["Docs", r.structure.docs],
    ["Setup guide", r.readme.setup],
    ["Live demo", r.readme.demo],
  ];
  return (
    <Card className="flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[15px] font-semibold hover:underline">
            {r.private && <Lock className="size-3.5 text-subtle" />} {r.name} <ExternalLink className="size-3.5 text-subtle" />
          </a>
          <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{r.description || r.readme.excerpt || "No description."}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="tabular text-[22px] font-semibold leading-none">{r.quality}</p>
          <p className="text-[11px] text-subtle">quality signals</p>
        </div>
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-2">
        {r.languages.map((l, i) => (
          <span key={l.name} className={LANG_COLORS[i % LANG_COLORS.length]} style={{ width: `${l.pct}%` }} title={`${l.name} ${l.pct}%`} />
        ))}
      </div>
      <p className="mt-1.5 text-[12px] text-muted">{r.languages.map((l) => `${l.name} ${l.pct}%`).join(" · ") || "Languages unavailable"}</p>
      <div className="mt-3 grid grid-cols-3 gap-1.5 text-[12px]">
        {checks.map(([l, ok]) => (
          <span key={l} className={cn("flex items-center gap-1", ok ? "text-fg" : "text-subtle")}>
            {ok ? <CheckCircle2 className="size-3.5 text-lvl-verified" /> : <CircleDashed className="size-3.5" />} {l}
          </span>
        ))}
      </div>
      {r.frameworks.length > 0 && <p className="mt-3 text-[12.5px]"><span className="text-subtle">Frameworks from {r.manifests[0]}:</span> {r.frameworks.join(", ")}</p>}
      {r.contribution && r.contribution.share !== null && (
        <div className="mt-3">
          <div className="flex justify-between text-[12px]"><span className="text-subtle">Your share of commits</span><span className="tabular">{r.contribution.yourCommits}/{r.contribution.totalCommits} · {r.contribution.share}%</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-lvl-demonstrated" style={{ width: `${r.contribution.share}%` }} /></div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.skills.slice(0, 12).map((s) => (
          <Badge key={s} tone={requiredHits.includes(s) ? "accent" : "neutral"}>{s}</Badge>
        ))}
      </div>
      {requiredHits.length > 0 && <p className="mt-2 text-[12px] text-accent-text">Evidences {requiredHits.length} job requirement{requiredHits.length > 1 ? "s" : ""}: {requiredHits.join(", ")}</p>}
      {(r.signals.length > 0 || r.cautions.length > 0) && (
        <ul className="mt-3 space-y-1 border-t pt-3 text-[12px]">
          {r.cautions.map((c) => <li key={c} className="flex items-start gap-1.5 text-warn"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {c}</li>)}
        </ul>
      )}
      <p className="mt-auto pt-3 text-[11.5px] text-subtle"><Star className="mr-1 inline size-3" />{r.stars} · last push {timeAgo(r.pushedAt)}{r.license ? ` · ${r.license}` : ""}</p>
    </Card>
  );
}
