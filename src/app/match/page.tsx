"use client";
import { ArrowRight, Network, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { Notice } from "@/components/ui/states";
import { SubscoreList, SubscoreRadar } from "@/components/match/radar";
import { BucketGrid } from "@/components/match/buckets";
import { RequirementsTable, ResumePanel } from "@/components/match/requirements";

export default function MatchPage() {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <Gate>
      {({ d }) => {
        const req = d.match.requirements.find((r) => r.reqId === sel) ?? null;
        const tone = d.match.verdict === "Strong" ? "success" : d.match.verdict === "Moderate" ? "warn" : "danger";
        return (
          <div className="container pb-10">
            <PageHeader
              eyebrow="Match results"
              title={<>{d.profile.name} → {d.job.role}</>}
              description={d.job.company ? `${d.job.company} · ${d.job.seniority} level · ${d.job.requirements.length} requirements` : `${d.job.requirements.length} requirements`}
              actions={
                <>
                  <Button variant="secondary" asChild><Link href="/graph"><Network /> Evidence graph</Link></Button>
                  <Button asChild><Link href="/defense"><Shield /> Defend your skills</Link></Button>
                </>
              }
            />
            {d.proof.notice && <Notice tone="warn" className="mb-5">{d.proof.notice}</Notice>}

            <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
              <Card className="flex flex-col justify-between gap-6 p-6">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                <ScoreRing value={d.match.overallFit} sublabel="Overall fit" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={tone} className="px-2.5 py-1 text-xs">{d.match.verdict} match</Badge>
                    <Badge tone="accent" className="px-2.5 py-1 text-xs">Readiness {d.match.readiness}%</Badge>
                  </div>
                  <p className="mt-2 text-[12px] font-semibold uppercase tracking-wider text-subtle">Why</p>
                  <p className="mt-1 text-[14.5px] leading-relaxed text-fg/90">{d.match.why}</p>
                </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { k: "Must-haves met", v: `${d.match.requirements.filter((r) => r.type === "must-have" && r.status === "met").length}/${d.match.requirements.filter((r) => r.type === "must-have").length}` },
                    { k: "Skills with proof", v: d.buckets.proven.length },
                    { k: "Unproven claims", v: d.buckets.unproven.length },
                    { k: "Gaps to close", v: d.buckets.missing.length },
                  ].map((x) => (
                    <div key={x.k} className="rounded-xl border bg-surface-2/40 px-3.5 py-3">
                      <p className="tabular text-xl font-semibold">{x.v}</p>
                      <p className="mt-0.5 text-[12px] text-subtle">{x.k}</p>
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <CardHeader title="Fit breakdown" subtitle="Six signals a recruiter weighs" icon={<Sparkles />} />
                <div className="px-2"><SubscoreRadar s={d.match.subscores} /></div>
                <div className="px-5 pb-5"><SubscoreList s={d.match.subscores} /></div>
              </Card>
            </div>

            <h2 className="mb-1 mt-12 text-h2">Requirement by requirement</h2>
            <p className="mb-5 text-[13.5px] text-muted">Click any row to see the exact lines and evidence behind it.</p>
            <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
              <RequirementsTable reqs={d.match.requirements} selected={sel} onSelect={setSel} />
              <ResumePanel profile={d.profile} req={req} />
            </div>

            <h2 className="mb-1 mt-12 text-h2">Skill & evidence classification</h2>
            <p className="mb-5 text-[13.5px] text-muted">Every skill, sorted by how much proof stands behind it.</p>
            <BucketGrid buckets={d.buckets} graph={d.graph} />

            <Card className="mt-10 flex flex-col items-start justify-between gap-4 p-6 md:flex-row md:items-center">
              <div>
                <p className="text-h3">Turn claims into proof</p>
                <p className="mt-1 text-[13.5px] text-muted">
                  {d.buckets.unproven.length + d.buckets.hidden.length} skills are unproven or hidden. Answer questions about your own projects to defend them.
                </p>
              </div>
              <Button asChild><Link href="/defense">Start SkillProof Defense <ArrowRight /></Link></Button>
            </Card>
          </div>
        );
      }}
    </Gate>
  );
}
