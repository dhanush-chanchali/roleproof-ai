"use client";
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, FlaskConical, GraduationCap, ShieldAlert, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState, Notice } from "@/components/ui/states";
import { FIT_TONE, fitAgainst, requirementsFromSkills, useFitContext } from "@/lib/fit";
import { profileToRequirements } from "@/lib/jobs/analyze";
import type { CompanySkillProfile } from "@/lib/jobs/types";
import { buildGraph } from "@/lib/graph";
import { gapIntelligence, GAP_META } from "@/lib/gaps";
import { coursesFor, simsFor } from "@/lib/recommend";
import { useStore } from "@/lib/store";
import { canonical } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

/** Company Readiness Analyzer: Skill Passport vs this company's requirement profile. Never a hiring prediction. */
export function CompanyReadiness({ p }: { p: CompanySkillProfile }) {
  const ctx = useFitContext();
  const certs = useStore((s) => s.certs);
  const report = useMemo(() => {
    if (!ctx) return null;
    const req = requirementsFromSkills(p.role || "Target role", p.company.name, profileToRequirements(p));
    const fit = fitAgainst(ctx, req);
    if (!fit) return null;
    const graph = buildGraph(ctx.profile, req, ctx.proof, ctx.progress);
    const gaps = gapIntelligence(graph, fit.match);
    const projects = ctx.proof
      .map((e) => ({ e, hits: e.skills.filter((s) => req.requirements.some((r) => canonical(r.skill) === canonical(s))) }))
      .filter((x) => x.hits.length)
      .sort((a, b) => b.hits.length - a.hits.length)
      .slice(0, 4);
    const focus = [...fit.missing, ...fit.claimed].slice(0, 4);
    const sims = Array.from(new Map(focus.flatMap((s) => simsFor(s, 1)).map((t) => [t.id, t])).values()).slice(0, 3);
    const courses = Array.from(new Map(fit.missing.flatMap((s) => coursesFor(s, 1)).map((c) => [c.id, c])).values()).slice(0, 3);
    return { fit, gaps, projects, sims, courses };
  }, [ctx, p]);

  if (!ctx)
    return <EmptyState icon={<Target />} title="See your readiness for this company" body="Run an analysis first — we'll compare your evidence with these requirements." action={{ label: "Start an analysis", href: "/workspace" }} />;
  if (!report) return <Notice>Not enough recognisable technical requirements to compare against.</Notice>;
  const { fit, gaps, projects, sims, courses } = report;
  const certNeeds = p.certifications.map((c) => c.label);
  return (
    <Card>
      <CardHeader icon={<Target />} title={`Company Readiness — ${p.company.name}${p.role ? ` · ${p.role}` : ""}`} subtitle="How your evidence lines up with what these postings ask for, and what to improve before applying." />
      <CardBody className="space-y-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ScoreRing value={fit.match.readiness} size={112} label="Readiness" />
          <div className="min-w-0 flex-1">
            <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-medium ring-1 ring-inset", FIT_TONE[fit.cls])}>{fit.cls} · fit {fit.match.overallFit}</span>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">{fit.reason}</p>
            <p className="mt-2 flex items-start gap-1.5 text-[12px] text-subtle"><ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> Readiness reflects evidence coverage of the analysed postings — it is not a prediction of selection.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            ["Demonstrated", fit.proven, "text-lvl-verified"],
            ["Partially demonstrated", fit.match.requirements.filter((r) => r.status === "partial").map((r) => r.skill), "text-warn"],
            ["Hidden (implied)", fit.match.requirements.filter((r) => r.status === "hidden").map((r) => r.skill), "text-lvl-defended"],
            ["Not in evidence yet", fit.missing, "text-danger"],
          ].map(([t, list, tone]) => (
            <div key={t as string} className="rounded-xl border p-3">
              <p className={cn("text-[12px] font-semibold uppercase tracking-wider", tone as string)}>{t as string}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{(list as string[]).join(", ") || "—"}</p>
            </div>
          ))}
        </div>
        {gaps.length > 0 && (
          <div>
            <p className="mb-2 text-[13px] font-semibold">Gap intelligence</p>
            <ul className="divide-y rounded-xl border">
              {gaps.slice(0, 8).map((g) => (
                <li key={g.skill} className="grid gap-1 p-3 text-[13px] sm:grid-cols-[180px_1fr]">
                  <span>
                    <span className="font-medium">{g.skill}</span>
                    <span className={cn("block text-[11.5px]", GAP_META[g.kind].tone)}>{GAP_META[g.kind].label}{g.mustHave ? " · high demand" : ""}</span>
                  </span>
                  <span className="text-muted">{g.why}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border p-3">
            <p className="text-[13px] font-semibold">Relevant projects</p>
            <ul className="mt-2 space-y-1.5 text-[12.5px] text-muted">
              {projects.length ? projects.map((x) => <li key={x.e.id}><span className="text-fg">{x.e.title}</span> — {x.hits.join(", ")}</li>) : <li>No project evidence maps to these requirements yet.</li>}
            </ul>
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-[13px] font-semibold">Certifications</p>
            <p className="mt-2 text-[12.5px] text-muted">{certNeeds.length ? `Mentioned: ${certNeeds.join(", ")}.` : "No certifications mentioned in these postings."}</p>
            <p className="mt-1 text-[12.5px] text-muted">You have {certs.filter((c) => c.status === "verified").length} issuer-verified credential(s).</p>
            <Link href="/certifications" className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-accent-text hover:underline">Manage certifications <ArrowRight className="size-3" /></Link>
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-[13px] font-semibold">Recommended next steps</p>
            <ul className="mt-2 space-y-1.5 text-[12.5px]">
              {sims.map((t) => (
                <li key={t.id}><Link href={`/simulations?template=${t.id}&company=${encodeURIComponent(p.company.name)}&role=${encodeURIComponent(p.role || "Engineer")}`} className="flex items-center gap-1.5 hover:underline"><FlaskConical className="size-3.5 text-accent-text" /> {t.title}</Link></li>
              ))}
              {courses.map((c) => (
                <li key={c.id}><Link href={`/learn/${c.id}`} className="flex items-center gap-1.5 hover:underline"><GraduationCap className="size-3.5 text-lvl-demonstrated" /> {c.title}</Link></li>
              ))}
              {!sims.length && !courses.length && <li className="text-muted">You cover these requirements — defend and verify to strengthen them.</li>}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="secondary"><Link href="/roadmap">Build a roadmap for this target <ArrowRight /></Link></Button>
          <Button asChild size="sm" variant="ghost"><Link href="/proof">See claim-to-proof details</Link></Button>
        </div>
      </CardBody>
    </Card>
  );
}
