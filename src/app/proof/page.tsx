"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Network, ScanSearch, ShieldAlert, Split } from "lucide-react";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { ClaimRowView } from "@/components/proof/claim-row";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Notice } from "@/components/ui/states";
import { claimToProof, type Assessment, type ClaimRow } from "@/lib/claims/engine";
import { gapIntelligence, GAP_META, type GapKind } from "@/lib/gaps";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const FILTERS: ("All" | Assessment)[] = ["All", "Needs validation", "Partially supported", "Implied — not claimed", "Supported"];

function Summary({ rows }: { rows: ClaimRow[] }) {
  const c = (a: Assessment) => rows.filter((r) => r.assessment === a).length;
  const items: [string, number, string][] = [
    ["Supported", c("Supported"), "text-lvl-verified"],
    ["Partially supported", c("Partially supported"), "text-lvl-demonstrated"],
    ["Needs validation", c("Needs validation"), "text-warn"],
    ["Implied, not claimed", c("Implied — not claimed"), "text-lvl-defended"],
    ["Contradictions", rows.filter((r) => r.contradictions.length).length, "text-danger"],
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {items.map(([l, n, tone]) => (
        <Card key={l} className="p-4">
          <p className={cn("tabular text-[26px] font-semibold leading-none", tone)}>{n}</p>
          <p className="mt-1.5 text-[12.5px] text-muted">{l}</p>
        </Card>
      ))}
    </div>
  );
}

export default function ProofPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const update = useStore((s) => s.update);
  return (
    <Gate emptyTitle="No claims to check yet" emptyBody="Run an analysis and the Claim-to-Proof engine will map every skill on your resume to the evidence behind it.">
      {({ w, d }) => (
        <ProofBody
          rows={claimToProof(d.graph, d.profile, d.job, d.proof.items)}
          gaps={gapIntelligence(d.graph, d.match)}
          filter={filter}
          setFilter={setFilter}
          clar={w.clarifications ?? {}}
          onClarify={(skill, text) => update(w.id, (x) => ({ ...x, clarifications: { ...(x.clarifications ?? {}), [skill]: { text, at: new Date().toISOString() } } }))}
          role={d.job.role}
        />
      )}
    </Gate>
  );
}

function ProofBody({ rows, gaps, filter, setFilter, clar, onClarify, role }: { rows: ClaimRow[]; gaps: ReturnType<typeof gapIntelligence>; filter: (typeof FILTERS)[number]; setFilter: (f: (typeof FILTERS)[number]) => void; clar: Record<string, { text: string; at: string }>; onClarify: (s: string, t: string) => void; role: string }) {
  const shown = useMemo(() => rows.filter((r) => filter === "All" || r.assessment === filter), [rows, filter]);
  const byKind = (k: GapKind) => gaps.filter((g) => g.kind === k);
  return (
    <div className="container space-y-6 pb-10">
      <PageHeader
        eyebrow="Claim-to-Proof Intelligence Engine"
        title="Every claim, mapped to its evidence"
        description={`Each skill from your resume, your work and the ${role} requirements — with the evidence found, how relevant it is, and what still needs validating.`}
        actions={<Button asChild variant="secondary"><Link href="/graph"><Network /> View as graph</Link></Button>}
      />
      <Summary rows={rows} />
      <Notice icon={<ShieldAlert />}>Code in a repository shows a skill was used — it is never treated as proof of authorship or mastery on its own. Defenses, simulations and issuer-verified credentials raise confidence further.</Notice>
      <Card>
        <CardHeader icon={<ScanSearch />} title="Claim-to-proof map" subtitle="Click a row for sources, contradictions and how to validate it." />
        <div className="scrollbar-thin mt-4 flex gap-1.5 overflow-x-auto px-5 pb-3">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn("shrink-0 rounded-full border px-3 py-1 text-[12.5px]", filter === f ? "border-accent/50 bg-accent/10 font-medium" : "text-muted hover:bg-surface-2")}>
              {f} <span className="tabular text-subtle">{f === "All" ? rows.length : rows.filter((r) => r.assessment === f).length}</span>
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,1.3fr)_110px_minmax(0,1.6fr)_170px_28px] gap-3 border-y bg-surface-2/40 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle max-md:hidden">
          <span>Skill</span><span>Claim</span><span>Evidence</span><span>Assessment</span><span />
        </div>
        <div>
          {shown.map((r) => <ClaimRowView key={r.skill} row={r} clarification={clar[r.skill]} onClarify={(t) => onClarify(r.skill, t)} />)}
          {!shown.length && <p className="p-6 text-center text-[13px] text-muted">Nothing in this category.</p>}
        </div>
      </Card>
      <Card>
        <CardHeader icon={<Split />} title="Gap intelligence" subtitle="Why each gap exists — so you fix the right thing (wording, evidence, or the skill itself)." />
        <CardBody className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(["communication", "evidence", "transferable", "skill"] as GapKind[]).map((k) => (
            <div key={k} className="rounded-xl border p-3">
              <p className={cn("text-[13px] font-semibold", GAP_META[k].tone)}>{GAP_META[k].label} <span className="tabular text-subtle">({byKind(k).length})</span></p>
              <p className="text-[12px] text-subtle">{GAP_META[k].short}</p>
              <ul className="mt-3 space-y-2.5">
                {byKind(k).slice(0, 5).map((g) => (
                  <li key={g.skill} className="text-[12.5px]">
                    <span className="font-medium">{g.skill}</span>{g.mustHave && <span className="ml-1 text-[10.5px] uppercase text-accent-text">must-have</span>}
                    <span className="block leading-relaxed text-muted">{g.why}</span>
                  </li>
                ))}
                {!byKind(k).length && <li className="text-[12.5px] text-subtle">None 🎉</li>}
              </ul>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
