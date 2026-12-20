"use client";
import { motion } from "framer-motion";
import { BookOpen, CheckCircle2, ClipboardCheck, FlaskConical, Map as MapIcon, MessageSquareText, PenLine, Send, ShieldCheck, Timer } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { Select } from "@/components/ui/select";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, Notice } from "@/components/ui/states";
import { requirementsFromSkills, useFitContext } from "@/lib/fit";
import { buildGraph } from "@/lib/graph";
import { useWorkspace } from "@/lib/hooks";
import { computeMatch } from "@/lib/match";
import { buildRoadmap, STEP_META, type StepKind } from "@/lib/roadmap";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const ICON: Record<StepKind, React.ReactNode> = { communicate: <PenLine />, defend: <ShieldCheck />, learn: <BookOpen />, simulate: <FlaskConical />, test: <ClipboardCheck />, apply: <Send /> };
const TONE: Record<StepKind, string> = { communicate: "text-lvl-defended bg-lvl-defended/10", defend: "text-lvl-defended bg-lvl-defended/10", learn: "text-lvl-demonstrated bg-lvl-demonstrated/10", simulate: "text-lvl-verified bg-lvl-verified/10", test: "text-warn bg-warn/10", apply: "text-accent-text bg-accent/10" };

export default function RoadmapPage() {
  const ws = useWorkspace();
  const ctx = useFitContext();
  const sims = useStore((s) => s.sims);
  const learning = useStore((s) => s.learning);
  const tests = useStore((s) => s.tests);
  const certs = useStore((s) => s.certs);
  const applications = useStore((s) => s.applications);
  const targets = useStore((s) => s.targets);
  const settings = useStore((s) => s.roadmap);
  const patch = useStore((s) => s.patch);

  const plan = useMemo(() => {
    if (ws.state !== "ready" || !ctx) return null;
    const t = settings.targetId ? targets.find((x) => x.id === settings.targetId) : null;
    const job = t ? requirementsFromSkills(t.role, t.company, t.skills, ws.d.job.seniority) : ws.d.job;
    const graph = t ? buildGraph(ctx.profile, job, ctx.proof, ctx.progress) : ws.d.graph;
    const match = t ? computeMatch(ctx.profile, job, graph) : ws.d.match;
    const defendedSkills = (ws.w.run?.defense ?? []).filter((q) => (ws.w.evaluations[q.id]?.evaluation.score ?? 0) >= 4).map((q) => q.skill);
    return { job, roadmap: buildRoadmap({ job, graph, match, career: { sims, learning, tests, certs, applications }, weeks: settings.weeks, hoursPerWeek: settings.hoursPerWeek, defendedSkills }) };
  }, [ws, ctx, settings, targets, sims, learning, tests, certs, applications]);

  if (ws.state === "loading") return <PageSkeleton />;
  if (ws.state === "empty" || !plan)
    return (
      <div className="container py-10">
        <EmptyState icon={<MapIcon />} title="No analysis yet" body="Your roadmap is built from your evidence gaps for a target role — run an analysis first." action={{ label: "Start an analysis", href: "/workspace" }} />
      </div>
    );
  const { roadmap: r, job } = plan;
  const set = (p: Partial<typeof settings>) => patch((s) => ({ roadmap: { ...s.roadmap, ...p } }));
  const fits = r.totalHours <= r.capacity;

  return (
    <div className="container pb-10">
      <PageHeader eyebrow="Career Strategist Agent" title="Your adaptive career roadmap" description="A week-by-week plan built from your current evidence gaps. It re-plans itself as you defend skills, pass simulations, finish courses and verify credentials." />
      <Card className="mb-6 grid gap-5 p-5 md:grid-cols-[auto_1fr] md:items-center">
        <ScoreRing value={r.readiness} size={112} label="Readiness" />
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-[12.5px]"><span className="mb-1 block font-medium">Target</span>
            <Select value={settings.targetId ?? ""} onChange={(e) => set({ targetId: e.target.value || null })} className="w-full" aria-label="Target">
              <option value="">{ws.d.job.role}{ws.d.job.company ? ` · ${ws.d.job.company}` : ""} (current analysis)</option>
              {targets.map((t) => <option key={t.id} value={t.id}>{t.role} · {t.company}</option>)}
            </Select>
          </label>
          <label className="text-[12.5px]"><span className="mb-1 block font-medium">Preparation time</span>
            <Select value={String(settings.weeks)} onChange={(e) => set({ weeks: Number(e.target.value) })} className="w-full" aria-label="Weeks">{[2, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n} weeks</option>)}</Select>
          </label>
          <label className="text-[12.5px]"><span className="mb-1 block font-medium">Hours per week</span>
            <Select value={String(settings.hoursPerWeek)} onChange={(e) => set({ hoursPerWeek: Number(e.target.value) })} className="w-full" aria-label="Hours per week">{[4, 6, 8, 10, 15, 20].map((n) => <option key={n} value={n}>{n} h / week</option>)}</Select>
          </label>
          <p className="text-[12.5px] text-muted sm:col-span-3">{r.gapCount} gap{r.gapCount === 1 ? "" : "s"} for {job.role}{job.company ? ` at ${job.company}` : ""} · {r.totalHours} h of work planned against {r.capacity} h available · {r.doneCount} step{r.doneCount === 1 ? "" : "s"} done{targets.length === 0 ? " · add more targets from Company Explorer → What-if" : ""}</p>
        </div>
      </Card>
      {!fits && <Notice tone="warn" icon={<Timer />} className="mb-5">This plan needs about {r.totalHours} h but you have {r.capacity} h. {r.overflow.length} step{r.overflow.length === 1 ? "" : "s"} didn&apos;t fit — add time, or tackle must-haves first.</Notice>}
      <ol className="relative space-y-5 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-px before:bg-border">
        {r.stages.map((st, i) => (
          <motion.li key={st.week} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="relative pl-12">
            <span className={cn("absolute left-0 top-1 grid size-10 place-items-center rounded-full border bg-surface text-[13px] font-semibold", st.steps.some((s) => !s.done) ? "border-accent/50 text-accent-text" : "text-subtle")}>W{st.week}</span>
            <div className="mb-2 flex items-baseline justify-between gap-3"><p className="text-[15px] font-semibold">{st.title}</p><span className="tabular text-[12px] text-subtle">{st.hours} h</span></div>
            {st.steps.length === 0 ? <p className="text-[13px] text-muted">Use this week to revise weak topics from your mock tests or polish a project README.</p> : (
              <div className="grid gap-2.5 md:grid-cols-2">
                {st.steps.map((s) => (
                  <Link key={s.id} href={s.href} className={cn("group flex gap-3 rounded-2xl border bg-surface p-3.5 transition-all hover:-translate-y-0.5 hover:border-accent/40", s.done && "opacity-70")}>
                    <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl [&_svg]:size-4", s.done ? "bg-lvl-verified/10 text-lvl-verified" : TONE[s.kind])}>{s.done ? <CheckCircle2 /> : ICON[s.kind]}</span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5"><span className={cn("text-[13.5px] font-medium", s.done && "line-through decoration-subtle")}>{s.title}</span></span>
                      <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{s.detail}</span>
                      <span className="mt-1.5 flex gap-1.5"><Badge>{STEP_META[s.kind]}</Badge>{s.hours > 0 && <Badge>{s.hours} h</Badge>}{s.done && <Badge tone="success">done</Badge>}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </motion.li>
        ))}
      </ol>
      {r.overflow.length > 0 && (
        <Card className="mt-6 p-5">
          <p className="text-[14px] font-semibold">Didn&apos;t fit in this timeline</p>
          <ul className="mt-2 space-y-1 text-[13px] text-muted">{r.overflow.map((s) => <li key={s.id}>• <Link href={s.href} className="hover:underline">{s.title}</Link> <span className="text-subtle">({s.hours} h)</span></li>)}</ul>
        </Card>
      )}
      <Notice icon={<MessageSquareText />} className="mt-6">Want to talk it through? Ask the <Link href="/mentor" className="underline">AI Career Mentor</Link> what to prioritise this week.</Notice>
    </div>
  );
}
