"use client";
import { CheckCircle2, CircleDashed, Clock, Play, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Level, Mission, MissionVerification } from "@/lib/schemas";
import type { MissionState } from "@/lib/store";
import { Sheet } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Textarea } from "@/components/ui/input";
import { LevelUpgrade } from "@/components/ui/level-upgrade";
import { ErrorState } from "@/components/ui/states";
import { sampleSubmission } from "@/lib/fallback/strategist";

export function MissionSheet({ m, st, level, open, onOpenChange, onChange, demoMode, showSample, githubUser }: {
  m: Mission | null; st: MissionState | undefined; level: Level | null; open: boolean; onOpenChange: (o: boolean) => void;
  onChange: (s: MissionState, verified?: boolean) => void; demoMode: boolean; showSample: boolean; githubUser: string;
}) {
  const [repo, setRepo] = useState("");
  const [writeup, setWriteup] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [upgraded, setUpgraded] = useState<Level | null>(null);
  useEffect(() => {
    setRepo(st?.repo ?? "");
    setWriteup(st?.writeup ?? "");
    setErr(null);
    setUpgraded(null);
  }, [m?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  const status = st?.status ?? "todo";
  const v = st?.verification;

  const submit = async () => {
    if (!/^https?:\/\//.test(repo.trim())) return setErr("Add a link to your public GitHub repo.");
    if (writeup.trim().split(/\s+/).length < 10) return setErr("Add a short write-up explaining how you met the acceptance criteria.");
    setBusy(true);
    setErr(null);
    onChange({ status: "submitted", repo, writeup, verification: st?.verification });
    try {
      const r = await fetch("/api/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mission: m, repo, writeup, demoMode }) });
      const j = (await r.json()) as { verification?: MissionVerification; error?: string };
      if (!r.ok || !j.verification) throw new Error(j.error ?? "Verification failed");
      await new Promise((res) => setTimeout(res, 600));
      if (j.verification.passed) {
        setUpgraded(level ?? "CLAIMED");
        toast.success(`${m.skill} is now Verified`, { description: "Mission passed every check." });
      }
      onChange({ status: j.verification.passed ? "verified" : "submitted", repo, writeup, verification: j.verification }, j.verification.passed);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={m.title} description={m.summary}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="accent">{m.skill}</Badge>
        <Badge><Clock /> ~{m.estimatedHours}h</Badge>
        <Badge tone={status === "verified" ? "success" : "neutral"} className="capitalize">{status === "doing" ? "In progress" : status === "todo" ? "To do" : status}</Badge>
      </div>

      <h4 className="mb-2 mt-6 text-[12px] font-semibold uppercase tracking-wider text-subtle">Steps</h4>
      <ol className="space-y-2">
        {m.steps.map((s, i) => (
          <li key={s} className="flex gap-3 text-[13.5px]"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted">{i + 1}</span>{s}</li>
        ))}
      </ol>

      <h4 className="mb-2 mt-6 text-[12px] font-semibold uppercase tracking-wider text-subtle">Acceptance criteria</h4>
      <ul className="space-y-1.5">
        {m.acceptanceCriteria.map((c) => {
          const met = v?.criteriaMet.includes(c);
          const missed = v?.criteriaMissed.includes(c);
          return (
            <li key={c} className="flex gap-2 text-[13.5px]">
              {met ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lvl-verified" /> : <CircleDashed className={missed ? "mt-0.5 size-4 shrink-0 text-warn" : "mt-0.5 size-4 shrink-0 text-subtle"} />}
              <span className={met ? "text-fg" : "text-muted"}>{c}</span>
            </li>
          );
        })}
      </ul>

      {status === "todo" ? (
        <Button className="mt-6 w-full" onClick={() => onChange({ status: "doing" })}><Play /> Start mission</Button>
      ) : status === "verified" ? (
        <div className="mt-6 space-y-3">
          {upgraded !== null ? <LevelUpgrade skill={m.skill} from={upgraded ?? "CLAIMED"} to="VERIFIED" /> : null}
          <div className="rounded-xl border border-lvl-verified/30 bg-lvl-verified/[0.07] p-4 text-[13px]">
            <p className="font-medium text-lvl-verified">Verified</p>
            <p className="mt-1 text-muted">{v?.feedback}</p>
            <p className="mt-2 truncate text-[12px] text-subtle">{st?.repo}</p>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-4 rounded-2xl border bg-surface-2/30 p-4">
          <p className="text-[14px] font-semibold">Submit your work</p>
          <Field label="Public GitHub repo">
            <Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="https://github.com/you/project" />
          </Field>
          <Field label="Short write-up" hint="Explain how your work meets each acceptance criterion.">
            <Textarea value={writeup} onChange={(e) => setWriteup(e.target.value)} className="min-h-[120px] text-[13px]" placeholder="What you built, and how it meets the criteria…" />
          </Field>
          {v && !v.passed && <ErrorState title="Not verified yet" body={v.feedback} />}
          {err && <ErrorState title="Can't submit yet" body={err} />}
          <div className="flex flex-wrap gap-2">
            <Button onClick={submit} loading={busy}>Submit for verification</Button>
            {showSample && <Button variant="ghost" onClick={() => { const s = sampleSubmission(m, githubUser); setRepo(s.repo); setWriteup(s.writeup); }}><Wand2 /> Fill sample submission</Button>}
          </div>
        </div>
      )}
    </Sheet>
  );
}
