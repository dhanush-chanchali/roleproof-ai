"use client";
import { Brain, Briefcase, Building2, Calculator, Clock, Info, Layers, Play } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ErrorState, Notice } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MOCK_TOPICS, type MockTopic } from "@/lib/content/types";
import { APTITUDE_MIX, companyDisclaimer, ROLE_LABEL, ROLE_MIX, TEST_ROLES, TOPIC_LABEL, type TestDifficulty, type TestMode, type TestRole } from "@/lib/learning/mock-tests";
import { cn } from "@/lib/utils";

export type TestParams = { mode: TestMode; topic: MockTopic | null; role: TestRole; company: string; difficulty: TestDifficulty; count: number };

const MODES: { id: TestMode; label: string; icon: ReactNode }[] = [
  { id: "topic", label: "By topic", icon: <Layers /> },
  { id: "role", label: "By role", icon: <Briefcase /> },
  { id: "company", label: "Company practice", icon: <Building2 /> },
  { id: "aptitude", label: "Aptitude", icon: <Calculator /> },
];

export function toQuery(p: TestParams, seed?: string): string {
  const q = new URLSearchParams({ mode: p.mode, count: String(p.count), difficulty: p.difficulty });
  if (p.mode === "topic" && p.topic) q.set("topic", p.topic);
  if (p.mode === "role") q.set("role", p.role);
  if (p.mode === "company" && p.company.trim()) q.set("company", p.company.trim());
  if (seed) q.set("seed", seed);
  return q.toString();
}

export function TestSetup({ value, onChange, onStart, loading, error, bestByTopic }: {
  value: TestParams;
  onChange: (p: TestParams) => void;
  onStart: () => void;
  loading: boolean;
  error: string | null;
  bestByTopic: Partial<Record<MockTopic, number>>;
}) {
  const set = (x: Partial<TestParams>) => onChange({ ...value, ...x });
  const canStart = value.mode !== "topic" || value.topic !== null;
  const approxMin = Math.round((value.count * 67) / 60);
  return (
    <Card>
      <CardBody className="space-y-5">
        <Tabs value={value.mode} onValueChange={(v) => set({ mode: v as TestMode })}>
          <TabsList className="flex w-full flex-wrap sm:inline-flex sm:w-auto">
            {MODES.map((m) => <TabsTrigger key={m.id} value={m.id} className="flex-1 sm:flex-none">{m.icon} {m.label}</TabsTrigger>)}
          </TabsList>
        </Tabs>

        {value.mode === "topic" && (
          <div>
            <p className="mb-2 text-[13px] font-medium">Choose a topic</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" role="radiogroup" aria-label="Topic">
              {MOCK_TOPICS.map((t) => {
                const best = bestByTopic[t];
                const active = value.topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => set({ topic: t })}
                    className={cn("flex min-h-[64px] flex-col justify-between rounded-xl border px-3 py-2.5 text-left transition-colors", active ? "border-accent/60 bg-accent/10" : "bg-surface hover:border-fg/20 hover:bg-surface-2/50")}
                  >
                    <span className="text-[13px] font-medium leading-snug">{TOPIC_LABEL[t]}</span>
                    <span className={cn("text-[11px]", best === undefined ? "text-subtle" : best >= 70 ? "text-lvl-verified" : "text-warn")}>{best === undefined ? "Not attempted" : `Best ${best}%`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {value.mode === "role" && (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,280px)_1fr] sm:items-end">
            <Field label="Role family">
              <Select value={value.role} onChange={(e) => set({ role: e.target.value as TestRole })} aria-label="Role family" className="w-full">
                {TEST_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </Select>
            </Field>
            <p className="pb-2 text-[12.5px] text-muted">Mix: {Array.from(new Set(ROLE_MIX[value.role])).map((t) => TOPIC_LABEL[t]).join(" · ")}</p>
          </div>
        )}

        {value.mode === "company" && (
          <div className="space-y-3">
            <Field label="Company (optional)" hint="Used to label your practice set.">
              <Input value={value.company} onChange={(e) => set({ company: e.target.value.slice(0, 80) })} placeholder="e.g. Infosys, Zoho, Razorpay" maxLength={80} />
            </Field>
            <Notice tone="warn" icon={<Info />}>{companyDisclaimer(value.company.trim())}</Notice>
          </div>
        )}

        {value.mode === "aptitude" && (
          <Notice icon={<Brain />}>Quantitative aptitude, logical reasoning and verbal ability — {APTITUDE_MIX.map((t) => TOPIC_LABEL[t]).join(", ")}.</Notice>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[200px_200px_1fr] lg:items-end">
          <Field label="Difficulty">
            <Select value={value.difficulty} onChange={(e) => set({ difficulty: e.target.value as TestDifficulty })} aria-label="Difficulty" className="w-full">
              <option value="mixed">Mixed</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
          </Field>
          <Field label="Questions">
            <Select value={String(value.count)} onChange={(e) => set({ count: Number(e.target.value) })} aria-label="Number of questions" className="w-full">
              {[5, 10, 15, 20, 25, 30].map((n) => <option key={n} value={n}>{n} questions</option>)}
            </Select>
          </Field>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-1 lg:justify-end">
            <span className="flex items-center gap-1.5 text-[12.5px] text-subtle"><Clock className="size-3.5" /> about {approxMin} min · timed</span>
            <Button onClick={onStart} loading={loading} disabled={!canStart}><Play /> Start test</Button>
          </div>
        </div>
        {!canStart && <p className="text-[12.5px] text-subtle">Pick a topic to start.</p>}
        {error && <ErrorState title="Couldn't start the test" body={error} onRetry={onStart} />}
      </CardBody>
    </Card>
  );
}
