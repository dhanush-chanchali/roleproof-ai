"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, Bot, Check, FolderKanban, MessageSquareText, RotateCcw, SkipForward, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, Notice } from "@/components/ui/states";
import { answered, factCheck, type ElicitQuestion } from "@/lib/achievements";
import { api } from "@/lib/api";
import { useWorkspace } from "@/lib/hooks";
import type { CandidateProfile } from "@/lib/schemas";
import { useStore, type Interview } from "@/lib/store";
import { findSkills } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

type Project = CandidateProfile["projects"][number];
type Bullet = Interview["bullets"][number];

function BulletReview({ b, sources, onChange }: { b: Bullet; sources: string[]; onChange: (b: Bullet) => void }) {
  const [editing, setEditing] = useState(false);
  const issues = useMemo(() => factCheck(b.improved, sources), [b.improved, sources]);
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("rounded-2xl border bg-surface p-4", b.status === "approved" && "border-lvl-verified/40 bg-lvl-verified/[0.04]", b.status === "rejected" && "opacity-60")}>
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">Original</p>
          <p className="mt-1 text-[13px] text-muted">{b.original || <span className="italic">New bullet — nothing on your resume said this yet.</span>}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-text">Improved, from your answers</p>
          {editing ? (
            <Textarea autoFocus value={b.improved} onChange={(e) => onChange({ ...b, improved: e.target.value })} className="mt-1 min-h-[80px] text-[13px]" />
          ) : (
            <p className="mt-1 text-[13.5px] font-medium leading-relaxed">{b.improved}</p>
          )}
        </div>
      </div>
      {issues.length > 0 && (
        <Notice tone="warn" icon={<AlertTriangle />} className="mt-3">
          Honesty check: {issues.map((i) => i.message).join(" ")} Edit it out or add it to your answers if it&apos;s true.
        </Notice>
      )}
      {b.facts.length > 0 && <p className="mt-3 text-[11.5px] text-subtle">Built from your answers: {b.facts.map((f) => `“${f.length > 60 ? `${f.slice(0, 60)}…` : f}”`).join(" · ")}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" disabled={issues.length > 0 || b.improved.trim().length < 10} onClick={() => { setEditing(false); onChange({ ...b, status: "approved" }); }}><Check /> {b.status === "approved" ? "Approved" : "Approve"}</Button>
        <Button size="sm" variant="secondary" onClick={() => setEditing((e) => !e)}>{editing ? "Done editing" : "Edit"}</Button>
        <Button size="sm" variant="ghost" onClick={() => onChange({ ...b, status: b.status === "rejected" ? "pending" : "rejected" })}><X /> {b.status === "rejected" ? "Undo reject" : "Reject"}</Button>
      </div>
    </motion.div>
  );
}

function InterviewPanel({ p, iv, onSave }: { p: Project; iv: Interview | undefined; onSave: (iv: Interview) => void }) {
  const log = useStore((s) => s.log);
  const [questions, setQuestions] = useState<ElicitQuestion[] | null>(iv ? iv.questions.map((q) => ({ ...q, hint: "", dimension: q.dimension as ElicitQuestion["dimension"] })) : null);
  const [answers, setAnswers] = useState<Record<string, string>>(iv?.answers ?? {});
  const [step, setStep] = useState(iv ? Math.min(iv.questions.length, Object.keys(iv.answers).length) : 0);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState<"q" | "b" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [useAi, setUseAi] = useState(false);
  const bullets = iv?.bullets ?? [];
  const sources = useMemo(() => [p.name, p.description, ...p.bullets, p.tech.join(", "), ...Object.values(answers)], [p, answers]);
  const resumeSkills = useMemo(() => new Set(findSkills(sources.slice(0, 4).join("\n")).map((h) => h.skill.name)), [sources]);
  const surfaced = useMemo(() => Array.from(new Set(findSkills(Object.values(answers).filter(answered).join("\n")).map((h) => h.skill.name))).filter((s) => !resumeSkills.has(s)), [answers, resumeSkills]);

  const persist = (patch: Partial<Interview>) => onSave({ project: p.name, questions: (questions ?? []).map(({ id, q, dimension }) => ({ id, q, dimension })), answers, bullets, updatedAt: new Date().toISOString(), ...patch });

  async function start() {
    setLoading("q");
    setError(null);
    const r = await api<{ questions: ElicitQuestion[] }>("/api/achievement-discovery/interview", { method: "POST", json: { step: "questions", project: p } });
    setLoading(null);
    if (!r.ok) return setError(r.error);
    setQuestions(r.data.questions);
    setAnswers({});
    setStep(0);
    // Keep already-approved bullets (they're on the resume); clear pending drafts from the previous round.
    persist({ questions: r.data.questions.map(({ id, q, dimension }) => ({ id, q, dimension })), answers: {}, bullets: bullets.filter((b) => b.status === "approved") });
  }

  function next(skip = false) {
    if (!questions) return;
    const q = questions[step];
    const nextAnswers = { ...answers, [q.id]: skip ? "" : draft.trim() };
    setAnswers(nextAnswers);
    setDraft("");
    setStep(step + 1);
    persist({ answers: nextAnswers });
  }

  async function generate() {
    setLoading("b");
    setError(null);
    const r = await api<{ bullets: { original: string; improved: string; facts: string[] }[]; source: "llm" | "offline"; rejected: number }>("/api/achievement-discovery/interview", { method: "POST", json: { step: "bullets", project: p, answers, useAi } });
    setLoading(null);
    if (!r.ok) return setError(r.error);
    persist({ answers, bullets: r.data.bullets.map((b) => ({ ...b, status: "pending" as const })) });
    if (r.data.rejected) toast(`${r.data.rejected} AI suggestion${r.data.rejected > 1 ? "s" : ""} dropped by the honesty check`);
  }

  function setBullet(i: number, b: Bullet) {
    const was = bullets[i]?.status;
    const nextB = bullets.map((x, j) => (j === i ? b : x));
    persist({ bullets: nextB });
    if (b.status === "approved" && was !== "approved") {
      log("achievement", `Approved an achievement bullet for ${p.name}`, `ach:${p.name}:${i}`);
      toast.success("Saved to your resume", { description: "It now appears in Resume Studio and your PDF export." });
    }
  }

  if (!questions) {
    return (
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent-text"><Bot className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">Let&apos;s talk about {p.name}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">I&apos;ll ask a few short questions about what your resume leaves out — features, your role, the hardest problem, deployment. Then I&apos;ll write stronger bullets using only what you confirm.</p>
            <ul className="mt-3 space-y-1 text-[12.5px] text-subtle">{p.bullets.slice(0, 3).map((b) => <li key={b}>• {b}</li>)}</ul>
            {error && <ErrorState className="mt-4" title="Couldn't start the interview" body={error} onRetry={() => void start()} />}
            <Button className="mt-4" onClick={() => void start()} loading={loading === "q"}><MessageSquareText /> Start interview</Button>
          </div>
        </div>
      </Card>
    );
  }

  const done = step >= questions.length;
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader icon={<MessageSquareText />} title={`Interview · ${p.name}`} subtitle={done ? "All questions answered — review your answers or generate bullets." : `Question ${step + 1} of ${questions.length}`} />
        <CardBody className="space-y-3">
          {questions.slice(0, Math.min(step + 1, questions.length)).map((q, i) => (
            <div key={q.id} className="space-y-2">
              <div className="flex gap-2.5">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/10 text-accent-text"><Bot className="size-3.5" /></span>
                <div className="rounded-2xl rounded-tl-sm bg-surface-2/70 px-3.5 py-2 text-[13.5px]">{q.q}{i === step && q.hint && <span className="mt-0.5 block text-[12px] text-subtle">{q.hint}</span>}</div>
              </div>
              {i < step && (
                <div className="flex justify-end">
                  <div className={cn("max-w-[85%] rounded-2xl rounded-tr-sm px-3.5 py-2 text-[13.5px]", answers[q.id] ? "bg-accent/15" : "border border-dashed text-subtle")}>{answers[q.id] || "Skipped"}</div>
                </div>
              )}
            </div>
          ))}
          {!done && (
            <div className="space-y-2 pt-1">
              <Textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && draft.trim()) next(); }} placeholder="Your answer — only what's true. Say “no” if it doesn't apply." className="min-h-[80px]" />
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={() => next()} disabled={!draft.trim()}>Answer <ArrowRight /></Button>
                <Button size="sm" variant="ghost" onClick={() => next(true)}><SkipForward /> Skip</Button>
                <span className="ml-auto text-[11.5px] text-subtle">⌘/Ctrl + Enter to send</span>
              </div>
            </div>
          )}
          {done && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <Button onClick={() => void generate()} loading={loading === "b"} disabled={!Object.values(answers).some(answered)}><Sparkles /> {bullets.length ? "Regenerate bullets" : "Write my bullets"}</Button>
              <Button variant="ghost" onClick={() => void start()}><RotateCcw /> Restart interview</Button>
              <label className="ml-auto flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="accent-[hsl(var(--accent))]" /> Polish with AI (still fact-checked)</label>
            </div>
          )}
          {error && <ErrorState title="Couldn't write bullets" body={error} onRetry={() => void generate()} />}
        </CardBody>
      </Card>

      {surfaced.length > 0 && (
        <Notice tone="accent" icon={<Sparkles />}>
          <b>Hidden skills surfaced:</b> {surfaced.join(", ")}. These are self-reported for now — <Link href="/defense" className="underline">defend them</Link> or <Link href="/simulations" className="underline">pass a simulation</Link> to turn them into evidence.
        </Notice>
      )}

      <AnimatePresence>
        {bullets.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between"><p className="text-h3">Review side by side</p><p className="text-[12.5px] text-subtle">Nothing is saved to your resume until you approve it.</p></div>
            {bullets.map((b, i) => <BulletReview key={i} b={b} sources={sources} onChange={(nb) => setBullet(i, nb)} />)}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AchievementsPage() {
  const ws = useWorkspace();
  const update = useStore((s) => s.update);
  const [sel, setSel] = useState(0);
  if (ws.state === "loading") return <PageSkeleton />;
  if (ws.state === "empty")
    return (
      <div className="container py-10">
        <EmptyState icon={<FolderKanban />} title="No analysis yet" body="Run an analysis first — the agent interviews you about the projects on your resume." action={{ label: "Start an analysis", href: "/workspace" }} />
      </div>
    );
  const { w, d } = ws;
  const projects = d.profile.projects;
  const p = projects[Math.min(sel, projects.length - 1)];
  const approvedTotal = Object.values(w.interviews ?? {}).reduce((a, iv) => a + iv.bullets.filter((b) => b.status === "approved").length, 0);
  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Achievement Elicitation Agent"
        title="Discover what your resume forgot to say"
        description="A short interview per project uncovers features, ownership, problems solved and deployment — then writes truthful bullets from your confirmed answers only. No invented numbers, users, revenue or team sizes."
        actions={approvedTotal > 0 ? <Button variant="secondary" asChild><Link href="/resume">{approvedTotal} approved · open Resume Studio <ArrowRight /></Link></Button> : undefined}
      />
      {projects.length === 0 ? (
        <EmptyState icon={<FolderKanban />} title="No projects found on this resume" body="Add a Projects section to your resume and re-run the analysis — projects are where hidden achievements usually live." action={{ label: "New analysis", href: "/workspace" }} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav className="space-y-1.5" aria-label="Projects">
            {projects.map((x, i) => {
              const iv = w.interviews?.[x.name];
              const n = iv?.bullets.filter((b) => b.status === "approved").length ?? 0;
              return (
                <button key={x.name} onClick={() => setSel(i)} className={cn("w-full rounded-xl border px-3.5 py-3 text-left transition-colors", i === sel ? "border-accent/50 bg-accent/[0.06]" : "bg-surface hover:bg-surface-2/60")}>
                  <span className="block truncate text-[13.5px] font-medium">{x.name}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-subtle">
                    {n > 0 ? <Badge tone="success">{n} approved</Badge> : iv ? <Badge tone="warn">in progress</Badge> : <span>{x.bullets.length} bullet{x.bullets.length === 1 ? "" : "s"} · not interviewed</span>}
                  </span>
                </button>
              );
            })}
          </nav>
          <InterviewPanel key={`${w.id}:${p.name}`} p={p} iv={w.interviews?.[p.name]} onSave={(iv) => update(w.id, (x) => ({ ...x, interviews: { ...(x.interviews ?? {}), [p.name]: iv } }))} />
        </div>
      )}
    </div>
  );
}
