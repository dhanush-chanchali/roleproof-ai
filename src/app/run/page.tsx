"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Boxes, BrainCircuit, Briefcase, Check, FileText, GitFork, Loader2, Network, RotateCcw, Scale, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, Notice } from "@/components/ui/states";
import { ScoreRing } from "@/components/ui/score-ring";
import { useHydrated } from "@/lib/hooks";
import { AGENT_IDS, type AgentEvent, type AgentId, type AgentStatus, type RunResult } from "@/lib/schemas";
import { useActive, useDerived, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const AGENTS: Record<AgentId, { name: string; output: string; icon: typeof FileText }> = {
  resume: { name: "Resume Intelligence Agent", output: "Candidate profile", icon: FileText },
  job: { name: "Job Intelligence Agent", output: "Job requirements", icon: Briefcase },
  proof: { name: "Proof-of-Work Agent", output: "Project evidence", icon: GitFork },
  graph: { name: "Unified Skill Evidence Graph", output: "Evidence levels", icon: Network },
  match: { name: "Contextual Job Matching", output: "Fit & reasoning", icon: Scale },
  classify: { name: "Skill & Evidence Classification", output: "4 evidence buckets", icon: Boxes },
  defense: { name: "SkillProof Defense Agent", output: "Project questions", icon: Shield },
  strategist: { name: "Career Strategist Agent", output: "Missions · reads · rewrites", icon: BrainCircuit },
};

const STAGES: { title: string; hint: string; ids: AgentId[] }[] = [
  { title: "Intake", hint: "Three agents in parallel", ids: ["resume", "job", "proof"] },
  { title: "Evidence & matching", hint: "Deterministic graph + contextual match", ids: ["graph", "match", "classify"] },
  { title: "Prove & plan", hint: "Challenge claims, close gaps", ids: ["defense", "strategist"] },
];

type AgentState = { status: AgentStatus; summary: string; source?: AgentEvent["source"] };
const initial = (): Record<AgentId, AgentState> => Object.fromEntries(AGENT_IDS.map((a) => [a, { status: "queued", summary: "Waiting" }])) as Record<AgentId, AgentState>;

const started = new Set<string>();

function StatusPill({ s }: { s: AgentStatus }) {
  if (s === "running")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/12 px-2 py-0.5 text-[11px] font-medium text-accent-text ring-1 ring-inset ring-accent/30">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
        </span>
        Running
      </span>
    );
  if (s === "done") return <Badge tone="success"><Check /> Done</Badge>;
  if (s === "error") return <Badge tone="danger">Error</Badge>;
  return <Badge>Queued</Badge>;
}

function AgentCard({ id, st }: { id: AgentId; st: AgentState }) {
  const a = AGENTS[id];
  const running = st.status === "running";
  const done = st.status === "done";
  return (
    <motion.div layout className={cn("relative overflow-hidden rounded-2xl border bg-surface p-4 transition-colors duration-300", running && "border-accent/50 shadow-glow", done && "border-lvl-verified/25")}>
      {running && <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden"><div className="h-full w-1/3 animate-shimmer bg-gradient-to-r from-transparent via-accent to-transparent" style={{ animationDuration: "1.1s" }} /></div>}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <motion.div
            animate={done ? { scale: [1, 1.15, 1] } : {}}
            transition={{ duration: 0.4 }}
            className={cn(
              "grid size-9 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-colors",
              done ? "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/25" : running ? "bg-accent/12 text-accent-text ring-accent/30" : "bg-surface-2 text-subtle ring-border",
            )}
          >
            {running ? <Loader2 className="size-4 animate-spin" /> : <a.icon className="size-4" />}
          </motion.div>
          <div className="min-w-0">
            <p className={cn("truncate text-[13.5px] font-semibold", st.status === "queued" && "text-muted")}>{a.name}</p>
            <p className="truncate text-[11.5px] text-subtle">→ {a.output}</p>
          </div>
        </div>
        <StatusPill s={st.status} />
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={st.summary} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={cn("mt-3 min-h-[2.5em] text-[12.5px] leading-snug", done ? "text-fg" : "text-muted")}>
          {st.summary}
        </motion.p>
      </AnimatePresence>
      {done && st.source && (
        <span className="mt-1 inline-block text-[10.5px] font-medium uppercase tracking-wider text-subtle">{st.source === "llm" ? "LLM" : "Offline analyzer"}</span>
      )}
    </motion.div>
  );
}

export default function RunPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const w = useActive();
  const demo = useStore((s) => s.demoMode);
  const setRun = useStore((s) => s.setRun);
  const logActivity = useStore((s) => s.log);
  const d = useDerived(w);
  const [agents, setAgents] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [countdown, setCountdown] = useState(4);
  const ctrl = useRef<AbortController | null>(null);

  const start = useCallback(async () => {
    if (!w) return;
    setError(null);
    setAgents(initial());
    setPhase("running");
    ctrl.current?.abort();
    ctrl.current = new AbortController();
    const { jobId: _jobId, ...input } = w.input;
    void _jobId;
    try {
      const r = await fetch("/api/orchestrate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        // Sample workspaces always use their cached, deterministic outputs.
        body: JSON.stringify({ input, demoMode: demo || !!w.input.sampleId }),
        signal: ctrl.current.signal,
      });
      if (!r.ok || !r.body) {
        const j = (await r.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? `Request failed (${r.status})`);
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let got = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const p of parts) {
          const line = p.replace(/^data: /, "");
          if (!line.trim()) continue;
          const msg = JSON.parse(line) as AgentEvent | { type: "result"; result: RunResult } | { type: "error"; message: string };
          if (msg.type === "agent") setAgents((a) => ({ ...a, [msg.agent]: { status: msg.status, summary: msg.summary, source: msg.source } }));
          else if (msg.type === "result") {
            got = true;
            setRun(w.id, msg.result);
            logActivity("analysis", `Analysed resume for ${msg.result.job.role}`, `run:${w.id}:${msg.result.ranAt}`);
            setPhase("done");
          } else if (msg.type === "error") throw new Error(msg.message);
        }
      }
      if (!got) throw new Error("The run ended before results arrived.");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Something went wrong");
      setPhase("idle");
      started.delete(w.id);
    }
  }, [w, demo, setRun, logActivity]);

  useEffect(() => {
    if (!hydrated || !w || w.run || started.has(w.id)) return;
    started.add(w.id);
    start();
  }, [hydrated, w, start]);

  useEffect(() => {
    if (phase !== "done") return;
    if (countdown <= 0) {
      router.push("/match");
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, countdown, router]);

  if (!hydrated) return <PageSkeleton />;
  if (!w)
    return (
      <div className="container py-16">
        <EmptyState icon={<Sparkles />} title="Nothing to run yet" body="Set up a workspace first — or try a sample from the home page." action={{ label: "Set up workspace", href: "/workspace" }} />
      </div>
    );

  const finished = w.run && phase !== "running";
  const doneCount = AGENT_IDS.filter((a) => agents[a].status === "done").length;
  const pct = finished ? 100 : Math.round((doneCount / AGENT_IDS.length) * 100);
  const running = AGENT_IDS.find((a) => agents[a].status === "running");

  return (
    <div className="container pb-10 pt-10">
      <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Central Agent Orchestrator</p>
          <h1 className="text-h1">{finished ? "Analysis complete." : "Your agents are on it."}</h1>
          <p className="mt-2 text-[15px] text-muted">
            {finished ? "Every claim has been linked to evidence — or flagged." : running ? `${AGENTS[running].name}: ${agents[running].summary}` : "Spinning up the pipeline…"}
          </p>
        </div>
        <div className="w-full md:w-80">
          <div className="mb-2 flex justify-between text-[12px] text-muted">
            <span>{finished ? AGENT_IDS.length : doneCount} of {AGENT_IDS.length} agents</span>
            <span className="tabular font-medium text-fg">{pct}%</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>
      </div>

      {error && <ErrorState className="mb-6" title="The run hit a problem" body={`${error}. Your inputs are saved — try again.`} onRetry={() => { if (w) { started.add(w.id); start(); } }} />}

      {finished && phase !== "done" && !error ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border bg-surface p-10 text-center">
          <p className="text-muted">This workspace was already analyzed.</p>
          <div className="flex gap-2">
            <Button asChild><Link href="/match">View results <ArrowRight /></Link></Button>
            <Button variant="secondary" onClick={() => { started.add(w.id); start(); }}><RotateCcw /> Run again</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {STAGES.map((s, si) => (
            <div key={s.title}>
              <div className="mb-3 flex items-center gap-3">
                <span className="grid size-6 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted ring-1 ring-inset ring-border">{si + 1}</span>
                <p className="text-[13px] font-semibold">{s.title}</p>
                <p className="text-[12px] text-subtle">{s.hint}</p>
              </div>
              <div className={cn("grid gap-3", s.ids.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2")}>
                {s.ids.map((id) => <AgentCard key={id} id={id} st={agents[id]} />)}
              </div>
              {si < STAGES.length - 1 && (
                <div className="flex justify-center py-1.5">
                  <motion.div className="h-6 w-px bg-gradient-to-b from-border to-accent/60" animate={{ opacity: s.ids.every((id) => agents[id].status === "done") ? 1 : 0.35 }} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {phase === "done" && d && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex flex-col items-center gap-6 rounded-3xl border border-accent/30 bg-surface p-6 shadow-glow md:flex-row">
            <ScoreRing value={d.match.overallFit} size={120} stroke={10} sublabel="Fit" />
            <div className="flex-1 text-center md:text-left">
              <p className="text-h2">
                {d.match.verdict} fit for {d.job.role}
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{d.match.why.split(". ")[0]}.</p>
              {d.proof.notice && <Notice className="mt-3" tone="warn">{d.proof.notice}</Notice>}
            </div>
            <div className="flex flex-col items-center gap-2">
              <Button size="lg" asChild>
                <Link href="/match">
                  See full results <ArrowRight />
                </Link>
              </Button>
              <span className="text-[12px] text-subtle">Continuing in {countdown}s…</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
