"use client";
import { ArrowRight, BellRing, Building2, History, KanbanSquare, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import type { MatchResult, EvidenceGraph, JobRequirements } from "@/lib/schemas";
import { buildRoadmap } from "@/lib/roadmap";
import { useStore, type Workspace } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

const OPEN = ["saved", "interested", "planned", "applied", "assessment", "interview"] as const;

export function CareerOverview({ w, job, graph, match }: { w: Workspace; job: JobRequirements; graph: EvidenceGraph; match: MatchResult }) {
  const sims = useStore((s) => s.sims);
  const learning = useStore((s) => s.learning);
  const tests = useStore((s) => s.tests);
  const certs = useStore((s) => s.certs);
  const applications = useStore((s) => s.applications);
  const targets = useStore((s) => s.targets);
  const activity = useStore((s) => s.activity);
  const roadmap = useStore((s) => s.roadmap);

  const next = useMemo(() => {
    const defendedSkills = (w.run?.defense ?? []).filter((q) => (w.evaluations[q.id]?.evaluation.score ?? 0) >= 4).map((q) => q.skill);
    const r = buildRoadmap({ job, graph, match, career: { sims, learning, tests, certs, applications }, weeks: roadmap.weeks, hoursPerWeek: roadmap.hoursPerWeek, defendedSkills });
    return r.stages.flatMap((s) => s.steps.map((x) => ({ ...x, week: s.week }))).filter((s) => !s.done).slice(0, 3);
  }, [w, job, graph, match, sims, learning, tests, certs, applications, roadmap]);

  const active = applications.filter((a) => (OPEN as readonly string[]).includes(a.status));
  const today = new Date().toISOString().slice(0, 10);
  const due = applications.filter((a) => a.reminder && a.reminder <= today && (OPEN as readonly string[]).includes(a.status));
  const byStage = OPEN.map((s) => ({ s, n: applications.filter((a) => a.status === s).length })).filter((x) => x.n);
  const companies = Array.from(new Set([job.company, ...targets.map((t) => t.company)].filter(Boolean))) as string[];

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="flex flex-col">
        <CardHeader icon={<MapIcon />} title="Roadmap — up next" action={<Link href="/roadmap" className="text-[12.5px] font-medium text-accent-text hover:underline">Open</Link>} />
        <ul className="flex-1 space-y-2 px-5 pb-5 pt-3">
          {next.length === 0 && <li className="text-[13px] text-muted">Nothing pending — every gap for this role has a closing step done. Reassess to confirm.</li>}
          {next.map((s) => (
            <li key={s.id}><Link href={s.href} className="group flex items-start gap-2.5 rounded-xl border p-2.5 text-[13px] hover:border-accent/40"><Badge>W{s.week}</Badge><span className="min-w-0 flex-1"><span className="line-clamp-2">{s.title}</span><span className="text-[11.5px] text-subtle">{s.hours} h</span></span><ArrowRight className="mt-0.5 size-3.5 text-subtle transition-transform group-hover:translate-x-0.5" /></Link></li>
          ))}
        </ul>
      </Card>
      <Card className="flex flex-col">
        <CardHeader icon={<KanbanSquare />} title="Applications" subtitle={`${active.length} active`} action={<Link href="/applications" className="text-[12.5px] font-medium text-accent-text hover:underline">Tracker</Link>} />
        <div className="flex-1 space-y-3 px-5 pb-5 pt-3 text-[13px]">
          {applications.length === 0 ? (
            <p className="text-muted">No applications tracked yet. <Link href="/jobs" className="text-accent-text hover:underline">Find matching jobs</Link> and save them here.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">{byStage.map((x) => <Badge key={x.s} tone={x.s === "interview" || x.s === "assessment" ? "accent" : "neutral"}>{x.n} {x.s === "planned" ? "planned" : x.s}</Badge>)}</div>
          )}
          {due.length > 0 && (
            <div className="rounded-xl border border-warn/30 bg-warn/[0.07] p-2.5">
              <p className="flex items-center gap-1.5 text-[12.5px] font-medium"><BellRing className="size-3.5 text-warn" />{due.length} reminder{due.length > 1 ? "s" : ""} due</p>
              <ul className="mt-1 space-y-0.5 text-[12px] text-muted">{due.slice(0, 3).map((a) => <li key={a.id} className="truncate">{a.job.title} · {a.job.company}</li>)}</ul>
            </div>
          )}
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-subtle"><Building2 className="size-3.5" />Target companies</p>
            {companies.length ? <div className="flex flex-wrap gap-1.5">{companies.slice(0, 6).map((c) => <Link key={c} href={`/companies?q=${encodeURIComponent(c)}`}><Badge>{c}</Badge></Link>)}</div> : <p className="text-[12.5px] text-muted"><Link href="/companies" className="text-accent-text hover:underline">Explore companies</Link> to add targets.</p>}
          </div>
        </div>
      </Card>
      <Card className="flex flex-col">
        <CardHeader icon={<History />} title="Recent achievements" />
        <ul className="flex-1 space-y-2 px-5 pb-5 pt-3 text-[13px]">
          {activity.length === 0 && <li className="text-muted">Your proofs, lessons and applications will appear here.</li>}
          {activity.slice(-5).reverse().map((a) => (
            <li key={a.id} className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="line-clamp-1">{a.label}</span><span className="text-[11.5px] text-subtle">{timeAgo(a.at)}</span></span><span className="tabular shrink-0 text-[12px] font-medium text-accent-text">+{a.xp} XP</span></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
