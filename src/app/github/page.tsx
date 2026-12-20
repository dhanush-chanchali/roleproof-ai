"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { GitBranch, Link2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { RepoCard } from "@/components/github/repo-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api";
import type { GithubAnalyzeResult, RepoAnalysis, RepoSummary } from "@/lib/github/types";
import type { ProjectEvidence } from "@/lib/schemas";
import { useActive, useStore } from "@/lib/store";
import { canonical } from "@/lib/taxonomy";
import { cn, timeAgo } from "@/lib/utils";

function GithubInner() {
  const w = useActive();
  const update = useStore((s) => s.update);
  const log = useStore((s) => s.log);
  const [username, setUsername] = useState("");
  const [list, setList] = useState<{ state: "idle" | "loading" | "error" | "done"; repos: RepoSummary[]; error?: string; snapshot?: boolean; remaining?: number | null }>({ state: "idle", repos: [] });
  const [sel, setSel] = useState<string[]>([]);
  const [showForks, setShowForks] = useState(false);
  const [an, setAn] = useState<{ state: "idle" | "loading" | "error" | "done"; data?: GithubAnalyzeResult; error?: string }>({ state: "idle" });

  useEffect(() => {
    setUsername((u) => u || w?.input.githubUser || "");
  }, [w]);

  async function loadRepos() {
    if (!username.trim()) return;
    setList({ state: "loading", repos: [] });
    const r = await api<{ repos: RepoSummary[]; snapshot: boolean; rateRemaining: number | null }>(`/api/github/repos?user=${encodeURIComponent(username.trim())}`);
    if (!r.ok) return setList({ state: "error", repos: [], error: r.error });
    setList({ state: "done", repos: r.data.repos, snapshot: r.data.snapshot, remaining: r.data.rateRemaining });
    setSel(r.data.repos.filter((x) => !x.fork).slice(0, 6).map((x) => x.name));
  }

  async function analyse() {
    setAn({ state: "loading" });
    const r = await api<GithubAnalyzeResult>("/api/github/analyze", { method: "POST", json: { user: username.trim(), repos: sel } });
    if (!r.ok) return setAn({ state: "error", error: r.error });
    setAn({ state: "done", data: r.data });
    log("github", `Analysed ${r.data.repos.length} GitHub repositories`, `gh:${username}:${sel.join(",")}`);
  }

  const required = useMemo(() => new Set((w?.run?.job.requirements ?? []).map((r) => canonical(r.skill))), [w]);
  const hits = (r: RepoAnalysis) => r.skills.filter((s) => required.has(canonical(s)));

  function useAsEvidence() {
    if (!w?.run || !an.data) return;
    const items: ProjectEvidence[] = an.data.repos.map((r) => ({
      id: `gh-${r.name}`, source: "github", kind: "repo", title: r.name, url: r.url, description: (r.readme.excerpt || r.description || r.name).slice(0, 600),
      skills: r.skills, meta: { stars: r.stars, languages: r.languages.map((l) => l.name), lastCommit: r.pushedAt.slice(0, 10), private: r.private },
    }));
    update(w.id, (x) => (x.run ? { ...x, input: { ...x.input, githubUser: username.trim() }, run: { ...x.run, proof: { ...x.run.proof, items: [...x.run.proof.items.filter((i) => i.source !== "github"), ...items] } } } : x));
    toast.success("Evidence graph updated", { description: `${items.length} repositories now back your skills. Reassess on the dashboard to see the change.` });
  }

  const repos = list.repos.filter((r) => showForks || !r.fork);
  return (
    <div className="container space-y-6 pb-10">
      <PageHeader eyebrow="Proof-of-Work Intelligence" title="GitHub Intelligence" description="Inspect your repositories for real implementation evidence — languages, frameworks, structure, documentation, tests and your share of the commits — and map it to your target job." />
      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void loadRepos(); }}>
            <label className="flex-1">
              <span className="mb-1.5 block text-[13px] font-medium">GitHub username</span>
              <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. priya-codes" />
            </label>
            <Button type="submit" className="mt-auto h-11" loading={list.state === "loading"}>Load repositories</Button>
          </form>
          <p className="rounded-xl border bg-surface-2/40 p-3 text-[12.5px] text-muted lg:w-[380px]"><Link2 className="mr-1 inline size-3.5" />Reads public repositories by username only — no GitHub sign-in, nothing private.</p>
        </div>
      </Card>

      {list.state === "idle" && <EmptyState icon={<GitBranch />} title="Load your repositories" body="Enter your GitHub username. We only read public data." />}
      {list.state === "loading" && <Skeleton className="h-48 rounded-2xl" />}
      {list.state === "error" && <ErrorState title="Couldn't load repositories" body={list.error ?? ""} onRetry={() => void loadRepos()} />}
      {list.state === "done" && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] font-semibold">Choose repositories to analyse <span className="font-normal text-subtle">({sel.length}/8 selected)</span></p>
            <label className="flex items-center gap-2 text-[12.5px] text-muted"><input type="checkbox" checked={showForks} onChange={(e) => setShowForks(e.target.checked)} className="accent-[hsl(var(--accent))]" /> Show forks</label>
          </div>
          {list.snapshot && <Notice tone="warn" className="mt-3">Sample candidate — showing bundled, fictional repository data, not a live GitHub account.</Notice>}
          {repos.length === 0 ? <p className="mt-4 text-[13px] text-muted">No public repositories found.</p> : (
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {repos.map((r) => {
                const on = sel.includes(r.name);
                return (
                  <label key={r.name} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3 transition-colors", on ? "border-accent/50 bg-accent/[0.05]" : "hover:bg-surface-2/50")}>
                    <input type="checkbox" checked={on} onChange={() => setSel((s) => (on ? s.filter((x) => x !== r.name) : s.length >= 8 ? s : [...s, r.name]))} className="mt-1 accent-[hsl(var(--accent))]" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[13.5px] font-medium">{r.private && <Lock className="size-3" />}{r.name}{r.fork && <Badge>fork</Badge>}</span>
                      <span className="line-clamp-1 text-[12px] text-muted">{r.description || "No description"}</span>
                      <span className="text-[11.5px] text-subtle">{r.language ?? "—"} · ★ {r.stars} · {timeAgo(r.pushedAt)}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
          <div className="mt-4 flex items-center gap-3">
            <Button onClick={() => void analyse()} loading={an.state === "loading"} disabled={!sel.length}>Analyse {sel.length} repositor{sel.length === 1 ? "y" : "ies"}</Button>
            {typeof list.remaining === "number" && <span className="text-[12px] text-subtle">GitHub API calls left this hour: {list.remaining}</span>}
          </div>
        </Card>
      )}

      {an.state === "loading" && <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>}
      {an.state === "error" && <ErrorState title="Analysis failed" body={an.error ?? ""} onRetry={() => void analyse()} />}
      {an.state === "done" && an.data && (
        <>
          {an.data.notice && <Notice tone="warn">{an.data.notice}</Notice>}
          <Notice icon={<ShieldCheck />}>Repository evidence shows a skill was <i>used</i>. Commit share helps, but it never proves authorship or mastery on its own — defend the skill or pass a simulation to go further.</Notice>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] font-semibold">{an.data.repos.length} repositories analysed · {Array.from(new Set(an.data.repos.flatMap((r) => r.skills))).length} skills found</p>
            {w?.run ? <Button onClick={useAsEvidence}><GitBranch /> Use as evidence in my analysis</Button> : <span className="text-[12.5px] text-subtle">Run an analysis to attach this evidence.</span>}
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {an.data.repos.map((r) => <RepoCard key={r.name} r={r} requiredHits={hits(r)} />)}
          </div>
        </>
      )}
    </div>
  );
}

export default function GithubPage() {
  return (
    <Suspense>
      <GithubInner />
    </Suspense>
  );
}
