"use client";
import { Award, BarChart3, Briefcase, LineChart, ShieldQuestion, Target } from "lucide-react";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { HistoryChart, LevelDistribution } from "@/components/dashboard/charts";
import { ReassessCard } from "@/components/dashboard/reassess";
import { NextActionCard } from "@/components/dashboard/next-action";
import { GigList } from "@/components/dashboard/gigs";
import { Momentum } from "@/components/dashboard/momentum";
import { CareerOverview } from "@/components/dashboard/career-overview";
import { Welcome } from "@/components/dashboard/welcome";
import { levelCounts } from "@/lib/graph";
import { useCountUp } from "@/components/ui/score-ring";

function Stat({ label, value, suffix, icon: Icon, hint }: { label: string; value: number; suffix?: string; icon: typeof Award; hint: string }) {
  const n = useCountUp(value);
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between text-muted"><span className="text-[12.5px] font-medium">{label}</span><Icon className="size-4" /></div>
      <p className="mt-3 text-[2rem] font-semibold leading-none tracking-tight"><span className="tabular">{n}</span>{suffix && <span className="text-lg text-muted">{suffix}</span>}</p>
      <p className="mt-2 text-[12px] text-subtle">{hint}</p>
    </Card>
  );
}

export default function DashboardPage() {
  return (
    <Gate empty={<Welcome />}>
      {({ w, d }) => {
        const counts = levelCounts({ skills: d.graph.skills.filter((s) => s.explicit || s.hidden || s.requiredBy.length) });
        const missions = d.profile && w.run ? w.run.strategy.missions : [];
        const doneMissions = missions.filter((m) => w.missions[m.id]?.status === "verified").length;
        return (
          <div className="container pb-10">
            <PageHeader eyebrow="Job readiness dashboard" title={<>Ready for {d.job.role}{d.job.company ? <span className="text-muted"> at {d.job.company}</span> : null}?</>} description="Readiness weighs every requirement by how strongly it's proven — not by keywords." />
            <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <Card className="flex flex-col items-center gap-8 p-6 sm:flex-row sm:justify-around">
                <div className="text-center">
                  <ScoreRing value={d.match.readiness} label="%" sublabel="Readiness" />
                </div>
                <div className="text-center">
                  <ScoreRing value={d.match.overallFit} size={140} stroke={10} color="hsl(var(--lvl-demonstrated))" sublabel="Fit" />
                  <p className="mt-2 text-[12.5px] text-muted">{d.match.verdict} match</p>
                </div>
              </Card>
              <NextActionCard w={w} match={d.match} />
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <Stat label="Demonstrated or better" value={counts.DEMONSTRATED + counts.DEFENDED + counts.VERIFIED} icon={Award} hint={`${counts.VERIFIED} verified · ${counts.DEFENDED} defended`} />
              <Stat label="Needs validation" value={d.match.requirements.filter((r) => r.status === "partial" || (r.status === "met" && r.level === "CLAIMED")).length} icon={ShieldQuestion} hint="Claimed for this role, not yet proven" />
              <Stat label="Must-haves met" value={d.match.requirements.filter((r) => r.type === "must-have" && r.status === "met").length} suffix={`/${d.match.requirements.filter((r) => r.type === "must-have").length}`} icon={Target} hint="Backed by real evidence" />
              <Stat label="Missions verified" value={doneMissions} suffix={`/${missions.length}`} icon={Briefcase} hint="From your career plan" />
            </div>

            <div className="mt-5"><CareerOverview w={w} job={d.job} graph={d.graph} match={d.match} /></div>
            <div className="mt-5"><Momentum /></div>

            <div id="reassess" className="mt-5 scroll-mt-24"><ReassessCard w={w} /></div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader title="Evidence-level distribution" subtitle="Skills relevant to you and this role" icon={<BarChart3 />} />
                <div className="px-3 pb-4 pt-3"><LevelDistribution counts={counts} /></div>
              </Card>
              <Card>
                <CardHeader title="Score history" subtitle={`${w.history.length} assessment${w.history.length === 1 ? "" : "s"} · readiness and fit`} icon={<LineChart />} />
                <div className="px-3 pb-4 pt-3"><HistoryChart history={w.history} /></div>
              </Card>
            </div>

            <Card className="mt-5">
              <CardHeader title="Matching st. Gigs" subtitle="Real paid work on Student Tribe, ranked by how well your proof covers each gig" icon={<Briefcase />} />
              <div className="mt-3 border-t"><GigList graph={d.graph} /></div>
            </Card>
          </div>
        );
      }}
    </Gate>
  );
}
