"use client";
import { motion } from "framer-motion";
import { Info, Loader2, ShieldCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { TestHistory } from "@/components/learning/test-history";
import { TestResults } from "@/components/learning/test-results";
import { TestRunner, type Submission } from "@/components/learning/test-runner";
import { TestSetup, toQuery, type TestParams } from "@/components/learning/test-setup";
import { PageHeader } from "@/components/shell/page-header";
import { Card } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api";
import { uid, type TestAttempt } from "@/lib/career";
import { MOCK_TOPICS, type MockTopic } from "@/lib/content/types";
import { LEARN_PASS } from "@/lib/evidence";
import { useHydrated, useWorkspace } from "@/lib/hooks";
import { TEST_ROLES, type GradeResult, type TestMode, type TestRole, type TestSpec } from "@/lib/learning/mock-tests";
import { useStore } from "@/lib/store";

type Phase =
  | { kind: "setup" }
  | { kind: "running"; spec: TestSpec }
  | { kind: "grading"; spec: TestSpec; sub: Submission }
  | { kind: "grade-error"; spec: TestSpec; sub: Submission; error: string }
  | { kind: "results"; spec: TestSpec; grade: GradeResult; durationS: number };

function guessRole(role: string): TestRole {
  const r = role.toLowerCase();
  if (/full.?stack|sde|software/.test(r)) return "fullstack";
  if (/front|ui|react/.test(r)) return "frontend";
  if (/devops|cloud|sre|platform/.test(r)) return "devops";
  if (/\bml\b|machine|ai\b|deep/.test(r)) return "ml";
  if (/data|analyst|bi\b/.test(r)) return "data";
  return "backend";
}

const isTopic = (x: string | null): x is MockTopic => !!x && (MOCK_TOPICS as readonly string[]).includes(x);
const isRole = (x: string | null): x is TestRole => !!x && (TEST_ROLES as readonly string[]).includes(x);
const isMode = (x: string | null): x is TestMode => x === "topic" || x === "role" || x === "company" || x === "aptitude";

function TestsInner() {
  const h = useHydrated();
  const ws = useWorkspace();
  const sp = useSearchParams();
  const tests = useStore((s) => s.tests);
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [params, setParams] = useState<TestParams>({ mode: "topic", topic: null, role: "backend", company: "", difficulty: "mixed", count: 10 });
  const [phase, setPhase] = useState<Phase>({ kind: "setup" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const job = ws.state === "ready" ? ws.d.job : null;
    const topic = sp.get("topic");
    const role = sp.get("role");
    const mode = sp.get("mode");
    setParams((p) => ({
      ...p,
      mode: isMode(mode) ? mode : isTopic(topic) ? "topic" : isRole(role) ? "role" : p.mode,
      topic: isTopic(topic) ? topic : p.topic,
      role: isRole(role) ? role : job ? guessRole(job.role) : p.role,
      company: sp.get("company")?.slice(0, 80) ?? job?.company ?? p.company,
    }));
  }, [sp, ws.state]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase.kind]);

  const bestByTopic = useMemo(() => {
    const out: Partial<Record<MockTopic, number>> = {};
    for (const t of tests) {
      if (t.topics.length !== 1 || !t.total) continue;
      const pct = Math.round((t.correct / t.total) * 100);
      out[t.topics[0]] = Math.max(out[t.topics[0]] ?? 0, pct);
    }
    return out;
  }, [tests]);

  async function start(p: TestParams = params) {
    setLoading(true);
    setError(null);
    const r = await api<{ test: TestSpec }>(`/api/mock-tests?${toQuery(p)}`);
    setLoading(false);
    if (!r.ok) return setError(r.error);
    if (!r.data.test.questions.length) return setError("No questions matched these settings. Try another difficulty or mode.");
    if (r.data.test.note) toast(r.data.test.note);
    setPhase({ kind: "running", spec: r.data.test });
  }

  async function grade(spec: TestSpec, sub: Submission) {
    setPhase({ kind: "grading", spec, sub });
    const r = await api<GradeResult>("/api/mock-tests", { method: "POST", json: { ids: spec.questions.map((q) => q.id), answers: sub.answers } });
    if (!r.ok) return setPhase({ kind: "grade-error", spec, sub, error: r.error });
    const g = r.data;
    const pct = g.total ? Math.round((g.correct / g.total) * 100) : 0;
    const attempt: TestAttempt = {
      id: uid("test"), at: new Date().toISOString(), title: spec.title, mode: spec.mode, topics: spec.topics,
      total: g.total, correct: g.correct, durationS: sub.durationS, timeLimitS: spec.timeLimitS, bySubtopic: g.bySubtopic,
    };
    patch((s) => ({ tests: [attempt, ...s.tests].slice(0, 100) }));
    log("mock-test", `${spec.title}: ${pct}%`, `test:${attempt.id}`);
    setPhase({ kind: "results", spec, grade: g, durationS: sub.durationS });
  }

  if (!h || ws.state === "loading") return <PageSkeleton />;
  const inTest = phase.kind === "running" || phase.kind === "grading";

  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Mock Tests"
        title={inTest ? "Test in progress" : "Timed practice tests"}
        description="Topic, role, company-oriented and aptitude tests from an original question bank. Answers are graded on the server and you get explanations, weak-topic analysis and free revision links."
      />
      {phase.kind === "setup" && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
          <TestSetup value={params} onChange={setParams} onStart={() => void start()} loading={loading} error={error} bestByTopic={bestByTopic} />
          <Notice icon={<ShieldCheck />}>A single-topic test at {LEARN_PASS}%+ counts as <b>learning evidence</b> for that skill. It never marks a skill as Demonstrated or Verified — pass a work simulation for that.</Notice>
          <TestHistory tests={tests} />
        </motion.div>
      )}
      {phase.kind === "running" && (
        <>
          {phase.spec.disclaimer && <Notice tone="warn" icon={<Info />} className="mb-4">{phase.spec.disclaimer}</Notice>}
          <TestRunner key={phase.spec.seed} spec={phase.spec} onSubmit={(sub) => void grade(phase.spec, sub)} onQuit={() => setPhase({ kind: "setup" })} />
        </>
      )}
      {phase.kind === "grading" && (
        <Card className="flex flex-col items-center gap-3 p-10 text-center">
          <Loader2 className="size-6 animate-spin text-accent-text" />
          <p className="text-h3">{phase.sub.auto ? "Time's up — grading your answers…" : "Grading your answers…"}</p>
        </Card>
      )}
      {phase.kind === "grade-error" && (
        <ErrorState title="Couldn't grade your test" body={`${phase.error} Your answers are kept — try again.`} onRetry={() => void grade(phase.spec, phase.sub)} />
      )}
      {phase.kind === "results" && (
        <TestResults
          spec={phase.spec}
          grade={phase.grade}
          durationS={phase.durationS}
          onRetake={() => {
            setPhase({ kind: "setup" });
            void start();
          }}
          onNew={() => setPhase({ kind: "setup" })}
        />
      )}
    </div>
  );
}

export default function TestsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TestsInner />
    </Suspense>
  );
}
