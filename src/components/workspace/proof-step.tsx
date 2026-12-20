"use client";
import { CheckCircle2, Globe, Loader2, XCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/ui/icons";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export function ProofStep({ github, portfolio, onChange }: { github: string; portfolio: string; onChange: (p: { githubUser?: string; portfolioText?: string }) => void }) {
  const demo = useStore((s) => s.demoMode);
  const [check, setCheck] = useState<{ state: "idle" | "loading" | "ok" | "err"; msg?: string }>({ state: "idle" });
  const verify = async () => {
    if (!github.trim()) return;
    setCheck({ state: "loading" });
    try {
      const r = await fetch(`/api/github?user=${encodeURIComponent(github.trim())}${demo ? "&demo=1" : ""}`);
      const j = (await r.json()) as { ok: boolean; repos?: number; message?: string; snapshot?: boolean };
      setCheck(j.ok ? { state: "ok", msg: `Found ${j.repos} public repos${j.snapshot ? " (saved snapshot)" : ""}.` } : { state: "err", msg: j.message });
    } catch {
      setCheck({ state: "err", msg: "Couldn't reach GitHub. You can still continue." });
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-5 rounded-2xl border bg-surface p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-surface-2 ring-1 ring-inset ring-border">
            <Github className="size-4" />
          </div>
          <div>
            <p className="text-[14px] font-semibold">GitHub</p>
            <p className="text-[12.5px] text-muted">We read public repos, languages, stars, last commits and READMEs.</p>
          </div>
        </div>
        <Field label="GitHub username" optional hint="Public data only — no login needed.">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-subtle">github.com/</span>
              <Input
                value={github}
                onChange={(e) => {
                  onChange({ githubUser: e.target.value });
                  setCheck({ state: "idle" });
                }}
                onBlur={verify}
                placeholder="username"
                className="pl-[92px]"
              />
            </div>
            <Button variant="secondary" onClick={verify} disabled={!github.trim()} loading={check.state === "loading"}>
              Check
            </Button>
          </div>
        </Field>
        {check.state === "ok" && (
          <p className="flex items-center gap-2 text-[12.5px] text-lvl-verified">
            <CheckCircle2 className="size-4" /> {check.msg}
          </p>
        )}
        {check.state === "err" && (
          <p className="flex items-center gap-2 text-[12.5px] text-danger">
            <XCircle className="size-4" /> {check.msg}
          </p>
        )}
        {check.state === "loading" && (
          <p className="flex items-center gap-2 text-[12.5px] text-subtle">
            <Loader2 className="size-4 animate-spin" /> Checking…
          </p>
        )}
      </div>
      <div className="space-y-5 rounded-2xl border bg-surface p-5">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-surface-2 ring-1 ring-inset ring-border">
            <Globe className="size-4" />
          </div>
          <div>
            <p className="text-[14px] font-semibold">Portfolio</p>
            <p className="text-[12.5px] text-muted">A link, or a description of work that isn&apos;t on GitHub (Kaggle, Behance, a live site).</p>
          </div>
        </div>
        <Field label="Portfolio URL or text" optional>
          <Textarea value={portfolio} onChange={(e) => onChange({ portfolioText: e.target.value })} placeholder="e.g. Kaggle notebook ‘Zomato EDA’ — cleaned 50k rows, seaborn charts…" className="min-h-[120px] text-[13px]" />
        </Field>
      </div>
    </div>
  );
}
