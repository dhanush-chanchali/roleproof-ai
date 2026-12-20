"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Building2, CheckCircle2, Clock, FlaskConical, ListChecks, Play, Send, Target, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { ResultPanel } from "@/components/simulation/result-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { CodeEditor } from "@/components/ui/code-editor";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState, Notice } from "@/components/ui/states";
import { SIM_TEMPLATES } from "@/data/simulations";
import { api } from "@/lib/api";
import { uid, type SimAttempt, type SimResult } from "@/lib/career";
import type { RoleFamily, SimTemplate } from "@/lib/content/types";
import type { TestResult } from "@/lib/simulation/core";
import type { TestSummary } from "@/lib/simulation/evaluate";
import { personalise, recommendChallenges, type Recommendation } from "@/lib/simulation/generate";
import { runJs, runSql } from "@/lib/simulation/runner";
import { useHydrated, useWorkspace } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

const FAMILIES: RoleFamily[] = ["backend", "frontend", "fullstack", "data", "ml", "devops", "product", "uiux"];

function summarise(results: TestResult[], compileError?: string): TestSummary {
  return {
    passed: results.filter((r) => r.passed).length,
    total: results.length,
    hiddenPassed: results.filter((r) => r.hidden && r.passed).length,
    hiddenTotal: results.filter((r) => r.hidden).length,
    edgePassed: results.filter((r) => r.edge && r.passed).length,
    edgeTotal: results.filter((r) => r.edge).length,
    details: results.map((r) => ({ name: r.name, passed: r.passed, hidden: r.hidden, detail: r.error ?? (r.hidden ? undefined : r.passed ? undefined : `expected ${r.expected}, got ${r.received}`) })),
    compileError,
  };
}

function Picker({ recs, onPick, ctx, setCtx }: { recs: Recommendation[] | null; onPick: (t: SimTemplate) => void; ctx: { company: string; role: string }; setCtx: (c: { company: string; role: string }) => void }) {
  const [fam, setFam] = useState<RoleFamily | "all">("all");
  const sims = useStore((s) => s.sims);
  const best = (id: string) => Math.max(-1, ...sims.filter((x) => x.templateId === id && x.result).map((x) => x.result!.score));
  const all = SIM_TEMPLATES.filter((t) => fam === "all" || t.roles.includes(fam));
  return (
    <div className="space-y-6">
      <Card className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className="text-[12.5px]"><span className="mb-1 flex items-center gap-1.5 font-medium"><Building2 className="size-3.5" /> Company context</span><Input value={ctx.company} onChange={(e) => setCtx({ ...ctx, company: e.target.value })} placeholder="e.g. Razorpay" /></label>
        <label className="text-[12.5px]"><span className="mb-1 flex items-center gap-1.5 font-medium"><Target className="size-3.5" /> Role</span><Input value={ctx.role} onChange={(e) => setCtx({ ...ctx, role: e.target.value })} placeholder="e.g. Backend Developer Intern" /></label>
        <p className="self-end pb-2 text-[12px] text-subtle sm:max-w-[220px]">Scenarios are written for this company and role.</p>
      </Card>
      {recs && recs.length > 0 && (
        <div>
          <h2 className="mb-3 text-h3">Recommended for your target</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recs.map((r) => (
              <button key={r.template.id} onClick={() => onPick(r.template)} className="group flex flex-col rounded-2xl border bg-surface p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40">
                <div className="flex flex-wrap items-center gap-1.5"><Badge tone="accent">{r.template.category}</Badge><Badge>{r.template.difficulty}</Badge><Badge><Clock /> {r.template.minutes} min</Badge></div>
                <p className="mt-3 font-semibold leading-snug">{r.template.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{r.reason}</p>
                <p className="mt-auto pt-3 text-[11.5px] text-subtle">Evidence for: {r.template.skills.join(", ")}{best(r.template.id) >= 0 ? ` · best ${best(r.template.id)}` : ""}</p>
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-h3">All challenges</h2>
          <Select value={fam} onChange={(e) => setFam(e.target.value as RoleFamily | "all")} aria-label="Role family">
            <option value="all">All roles</option>
            {FAMILIES.map((f) => <option key={f} value={f}>{f}</option>)}
          </Select>
        </div>
        <div className="divide-y rounded-2xl border bg-surface">
          {all.map((t) => (
            <button key={t.id} onClick={() => onPick(t)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/50">
              <span className="min-w-0"><span className="block truncate text-[13.5px] font-medium">{t.title}</span><span className="text-[12px] text-subtle">{t.category} · {t.difficulty} · {t.minutes} min · {t.roles.join(", ")}</span></span>
              {best(t.id) >= 0 ? <Badge tone={best(t.id) >= 70 ? "success" : "warn"}>best {best(t.id)}</Badge> : <Play className="size-4 text-subtle" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Workspace({ t, ctx, project, workspaceId, onBack }: { t: SimTemplate; ctx: { company: string; role: string }; project: string; workspaceId: string | null; onBack: () => void }) {
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [code, setCode] = useState(t.starter);
  const [notes, setNotes] = useState("");
  const [run, setRun] = useState<{ state: "idle" | "running" | "done"; results: TestResult[]; compileError?: string; preview?: { columns: string[]; rows: unknown[][] } }>({ state: "idle", results: [] });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [started] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [useAi, setUseAi] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const v = { company: ctx.company, role: ctx.role, project };
  const elapsed = Math.floor((now - started) / 1000);
  const exec = t.kind !== "written";

  async function runTests() {
    setRun({ state: "running", results: [] });
    const r = t.kind === "sql-query" ? await runSql(t, code) : await runJs(t, code);
    setRun({ state: "done", ...r });
    return r;
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    const r = exec ? await runTests() : null;
    const res = await api<{ result: SimResult }>("/api/simulation/evaluate", { method: "POST", json: { templateId: t.id, code, notes, company: ctx.company, role: ctx.role, tests: r ? summarise(r.results, r.compileError) : null, useAi } });
    setSubmitting(false);
    if (!res.ok) return setError(res.error);
    setResult(res.data.result);
    const at = new Date().toISOString();
    const attempt: SimAttempt = { id: uid("sim"), templateId: t.id, workspaceId, company: ctx.company, role: ctx.role, difficulty: t.difficulty, title: t.title, startedAt: new Date(started).toISOString(), submittedAt: at, code, notes, result: res.data.result };
    patch((s) => ({ sims: [attempt, ...s.sims].slice(0, 100) }));
    if (res.data.result.passed) {
      log("simulation", `Passed: ${t.title}`, `sim:${t.id}`);
      toast.success("Simulation passed", { description: `${t.skills.join(", ")} now carry work-simulation evidence. Reassess to update readiness.` });
    } else toast("Evaluation ready", { description: `Score ${res.data.result.score}. Review the feedback and try again.` });
  }

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" /> All challenges</button>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card>
          <CardHeader icon={<FlaskConical />} title={t.title} subtitle={`${t.category} · ${t.difficulty} level · ~${t.minutes} min · ${ctx.role || "Role"}${ctx.company ? ` at ${ctx.company}` : ""}`} />
          <CardBody className="space-y-4 text-[13.5px] leading-relaxed">
            <p className="text-muted">{personalise(t.scenario, v)}</p>
            <div className="rounded-xl border bg-surface-2/40 p-3"><p className="text-[12px] font-semibold uppercase tracking-wider text-subtle">Your task</p><p className="mt-1">{personalise(t.task, v)}</p></div>
            <div><p className="font-medium">Requirements</p><ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{t.requirements.map((x) => <li key={x}>{personalise(x, v)}</li>)}</ul></div>
            <div><p className="font-medium">Constraints</p><ul className="mt-1 list-disc space-y-1 pl-5 text-muted">{t.constraints.map((x) => <li key={x}>{x}</li>)}</ul></div>
            <div><p className="font-medium">Expected outcome</p><p className="text-muted">{t.expectedOutcome}</p></div>
            <div>
              <p className="flex items-center gap-1.5 font-medium"><ListChecks className="size-4" /> How you&apos;ll be evaluated</p>
              <ul className="mt-1 space-y-1 text-[12.5px] text-muted">
                {exec && <li>• Functional correctness — {t.tests?.length ?? 3} tests ({t.tests?.filter((x) => x.hidden).length ?? 1} hidden)</li>}
                {t.rubric.map((r) => <li key={r.id}>• {r.label} <span className="text-subtle">({r.competency})</span></li>)}
              </ul>
            </div>
          </CardBody>
        </Card>
        <div className="space-y-4">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className={cn("flex items-center gap-1.5", elapsed > t.minutes * 60 ? "text-warn" : "text-muted")}><Clock className="size-3.5" /> {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} / {t.minutes}:00 suggested</span>
            <button onClick={() => setCode(t.starter)} className="text-subtle hover:text-fg">Reset starter</button>
          </div>
          <CodeEditor value={code} onChange={setCode} language={t.language === "text" ? "notes" : t.language} minRows={t.kind === "written" ? 18 : 20} />
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium">{t.kind === "written" ? "Additional notes" : "Approach notes"} <span className="font-normal text-subtle">— decisions, edge cases, security, trade-offs</span></span>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[90px]" placeholder="e.g. I validate the id before querying, return 401 when the bearer token is missing…" />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {exec && <Button variant="secondary" onClick={() => void runTests()} loading={run.state === "running"}><Play /> Run tests</Button>}
            <Button onClick={() => void submit()} loading={submitting}><Send /> Submit for evaluation</Button>
            <label className="ml-auto flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="accent-[hsl(var(--accent))]" /> AI reviewer feedback (uses the configured LLM)</label>
          </div>
          {exec && <p className="text-[11.5px] text-subtle">Tests run in a sandboxed Web Worker{t.kind === "sql-query" ? " / in-browser SQLite" : ""} on your device with a time limit.</p>}
          {run.state === "done" && (
            <Card className="p-4 text-[12.5px]">
              {run.compileError ? <ErrorState title="Couldn't run" body={run.compileError} /> : (
                <ul className="space-y-1.5">
                  {run.results.map((r, i) => (
                    <li key={i} className="flex items-start gap-2">
                      {r.passed ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-lvl-verified" /> : <XCircle className="mt-0.5 size-3.5 shrink-0 text-danger" />}
                      <span>{r.hidden ? `Hidden test ${i + 1}` : r.name}{!r.passed && !r.hidden && (r.error ? <span className="block text-muted">{r.error}</span> : <span className="block text-muted">expected {r.expected} · got {r.received}</span>)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {run.preview && run.preview.columns.length > 0 && (
                <div className="scrollbar-thin mt-3 overflow-x-auto"><table className="w-full text-left font-mono text-[11.5px]"><thead><tr>{run.preview.columns.map((c) => <th key={c} className="border-b px-2 py-1 text-subtle">{c}</th>)}</tr></thead><tbody>{run.preview.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="border-b border-border/50 px-2 py-1">{String(cell)}</td>)}</tr>)}</tbody></table></div>
              )}
            </Card>
          )}
          {error && <ErrorState title="Evaluation failed" body={error} onRetry={() => void submit()} />}
        </div>
      </div>
      {result && <ResultPanel r={result} t={t} />}
    </div>
  );
}

function SimInner() {
  const params = useSearchParams();
  const h = useHydrated();
  const ws = useWorkspace();
  const sims = useStore((s) => s.sims);
  const [picked, setPicked] = useState<SimTemplate | null>(null);
  const [ctx, setCtx] = useState({ company: "", role: "" });
  useEffect(() => {
    const job = ws.state === "ready" ? ws.d.job : null;
    setCtx({ company: params.get("company") ?? job?.company ?? "", role: params.get("role") ?? job?.role ?? "" });
    const tid = params.get("template");
    if (tid) setPicked(SIM_TEMPLATES.find((t) => t.id === tid) ?? null);
    // only on first load / when params change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, ws.state]);
  const recs = useMemo(() => (ws.state === "ready" ? recommendChallenges(ws.d.job, ws.d.match, ws.d.profile.experience.length) : null), [ws]);
  if (!h || ws.state === "loading") return <PageSkeleton />;
  const project = ws.state === "ready" ? ws.d.profile.projects[0]?.name ?? "" : "";
  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Adaptive Job-Specific Work Simulation"
        title={picked ? "Work simulation" : "Prove it with a realistic work sample"}
        description="Short assignments derived from the exact job requirements and your evidence gaps — not a generic coding test. Submissions are evaluated and mapped to job competencies; passing adds Verified evidence."
      />
      {ws.state !== "ready" && !picked && <Notice tone="accent" className="mb-5">Run an analysis to get challenges tailored to your target job and gaps. You can still try any challenge below.</Notice>}
      {picked ? (
        <Workspace key={picked.id} t={picked} ctx={ctx} project={project} workspaceId={ws.state === "ready" ? ws.w.id : null} onBack={() => setPicked(null)} />
      ) : (
        <>
          <Picker recs={recs} onPick={setPicked} ctx={ctx} setCtx={setCtx} />
          {sims.length > 0 && (
            <Card className="mt-6">
              <CardHeader icon={<ListChecks />} title="Your attempts" />
              <ul className="mt-3 divide-y text-[13px]">
                {sims.slice(0, 8).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <span className="min-w-0"><span className="block truncate">{s.title}</span><span className="text-[12px] text-subtle">{s.role}{s.company ? ` · ${s.company}` : ""} · {timeAgo(s.submittedAt)}</span></span>
                    {s.result && <Badge tone={s.result.passed ? "success" : "warn"}>{s.result.score}{s.result.passed ? " · passed" : ""}</Badge>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

export default function SimulationsPage() {
  return (
    <Suspense>
      <SimInner />
    </Suspense>
  );
}
