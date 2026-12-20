"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Briefcase, ExternalLink, Search, SearchX, Wifi, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { JobCard } from "@/components/jobs/job-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api";
import { fitAgainst, requirementsFromJob, useFitContext, type Fit, type FitClass } from "@/lib/fit";
import type { JobListing, JobSearchResult } from "@/lib/jobs/types";
import { useActive, useStore } from "@/lib/store";
import { uid, type Application } from "@/lib/career";
import { cn } from "@/lib/utils";

const EXAMPLES = ["Frontend developer", "Python developer intern", "Data analyst", "Machine learning intern", "Backend engineer", "DevOps"];
const CLASSES: (FitClass | "All")[] = ["All", "Strong match", "Potential match", "Stretch opportunity", "Not currently suitable"];

export default function JobsPage() {
  const w = useActive();
  const ctx = useFitContext();
  const apps = useStore((s) => s.applications);
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [workplace, setWorkplace] = useState("any");
  const [employment, setEmployment] = useState("any");
  const [level, setLevel] = useState("any");
  const [state, setState] = useState<"idle" | "loading" | "error" | "done">("idle");
  const [error, setError] = useState("");
  const [res, setRes] = useState<JobSearchResult | null>(null);
  const [cls, setCls] = useState<FitClass | "All">("All");

  async function search(query = q) {
    if (query.trim().length < 2) return setError("Type a role, skill or company to search."), setState("error");
    setQ(query);
    setState("loading");
    const p = new URLSearchParams({ q: query, workplace, employment, level });
    if (location.trim()) p.set("location", location.trim());
    const r = await api<JobSearchResult>(`/api/jobs/search?${p}`);
    if (!r.ok) {
      setError(r.error);
      setState("error");
      return;
    }
    setRes(r.data);
    setCls("All");
    setState("done");
  }

  const fits = useMemo(() => {
    const m = new Map<string, Fit | null>();
    if (!res || !ctx) return m;
    res.jobs.forEach((j) => m.set(j.id, fitAgainst(ctx, requirementsFromJob(j), j.level)));
    return m;
  }, [res, ctx]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: res?.jobs.length ?? 0 };
    fits.forEach((f) => f && (c[f.cls] = (c[f.cls] ?? 0) + 1));
    return c;
  }, [fits, res]);

  const order: Record<FitClass, number> = { "Strong match": 0, "Potential match": 1, "Stretch opportunity": 2, "Not currently suitable": 3 };
  const shown = (res?.jobs ?? [])
    .filter((j) => cls === "All" || fits.get(j.id)?.cls === cls)
    .sort((a, b) => {
      const fa = fits.get(a.id);
      const fb = fits.get(b.id);
      if (!fa || !fb) return 0;
      return order[fa.cls] - order[fb.cls] || fb.match.overallFit - fa.match.overallFit;
    });

  function save(job: JobListing) {
    if (apps.some((a) => a.job.id === job.id)) return;
    const now = new Date().toISOString();
    const a: Application = { id: uid("app"), job, status: "saved", notes: "", reminder: "", createdAt: now, updatedAt: now, history: [{ status: "saved", at: now }] };
    patch((s) => ({ applications: [a, ...s.applications] }));
    log("application", `Saved ${job.title} at ${job.company}`, job.id);
    toast.success("Saved to your Application Tracker", { action: { label: "Open", onClick: () => (window.location.href = "/applications") } });
  }

  const role = w?.run?.job.role;
  return (
    <div className="container">
      <PageHeader
        eyebrow="Job Discovery Agent"
        title="Find real openings — and see where you fit"
        description="Live listings from permitted job APIs and company job boards, each matched against your Skill Passport. We never invent vacancies and never apply on your behalf."
      />
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void search();
          }}
          className="grid gap-3 lg:grid-cols-[1.6fr_1fr_auto]"
        >
          <label className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Role, skill or company — e.g. React developer intern" className="pl-10" aria-label="Search jobs" />
          </label>
          <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (e.g. Bengaluru, Remote)" aria-label="Location" />
          <Button type="submit" loading={state === "loading"} className="h-11">
            Search jobs
          </Button>
          <div className="flex flex-wrap gap-2 lg:col-span-3">
            <Select value={workplace} onChange={(e) => setWorkplace(e.target.value)} aria-label="Workplace">
              <option value="any">Any workplace</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </Select>
            <Select value={employment} onChange={(e) => setEmployment(e.target.value)} aria-label="Job type">
              <option value="any">Internship or full-time</option>
              <option value="internship">Internship</option>
              <option value="full-time">Full-time</option>
            </Select>
            <Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Experience level">
              <option value="any">Any level</option>
              <option value="intern">Intern</option>
              <option value="entry">Entry / fresher</option>
              <option value="mid">Mid</option>
            </Select>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              {role && (
                <button type="button" onClick={() => void search(role.replace(/\s*[–—-].*$/, ""))} className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-[12.5px] font-medium text-accent-text hover:bg-accent/15">
                  Use my target: {role.replace(/\s*[–—-].*$/, "")}
                </button>
              )}
              {EXAMPLES.slice(0, role ? 3 : 6).map((x) => (
                <button key={x} type="button" onClick={() => void search(x)} className="rounded-full border px-3 py-1 text-[12.5px] text-muted hover:bg-surface-2 hover:text-fg">
                  {x}
                </button>
              ))}
            </div>
          </div>
        </form>
      </Card>

      {!ctx && (
        <Notice tone="accent" className="mt-4">
          <Link href="/workspace" className="font-medium underline-offset-4 hover:underline">Run an analysis</Link> to see your evidence-based fit for every listing.
        </Notice>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0">
          {state === "idle" && <EmptyState icon={<Briefcase />} title="Search live openings" body="Try a role like “Frontend developer intern” or pick a suggestion above. Results come from Arbeitnow, Remote OK, Jobicy and company job boards." />}
          {state === "loading" && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          )}
          {state === "error" && <ErrorState title="Search failed" body={error} onRetry={() => void search()} />}
          {state === "done" && res && (
            <>
              <div className="scrollbar-thin mb-4 flex gap-1.5 overflow-x-auto pb-1">
                {CLASSES.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCls(c)}
                    disabled={c !== "All" && !ctx}
                    className={cn("shrink-0 rounded-full border px-3 py-1 text-[12.5px] transition-colors disabled:opacity-40", cls === c ? "border-accent/50 bg-accent/10 font-medium text-fg" : "text-muted hover:bg-surface-2")}
                  >
                    {c} <span className="tabular text-subtle">{counts[c] ?? 0}</span>
                  </button>
                ))}
              </div>
              {shown.length === 0 ? (
                <EmptyState icon={<SearchX />} title="No matching openings" body={res.jobs.length ? "No listings in this fit category. Try another tab." : "No permitted source has listings for this search right now. Broaden the role or location, or use the official search links."} />
              ) : (
                <div className="space-y-3">
                  {shown.map((j) => (
                    <JobCard key={j.id} job={j} fit={ctx ? fits.get(j.id) ?? null : undefined} saved={apps.some((a) => a.job.id === j.id)} onSave={() => save(j)} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <aside className="space-y-4">
          <Card className="p-4">
            <h3 className="text-[13.5px] font-semibold">Sources</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">Only official or permitted APIs and public company job boards. Listings link back to their source.</p>
            <ul className="mt-3 space-y-2 text-[12.5px]">
              {(res?.providers ?? [
                { id: "arbeitnow", name: "Arbeitnow", ok: true, count: 0 },
                { id: "jobicy", name: "Jobicy", ok: true, count: 0 },
                { id: "remoteok", name: "Remote OK", ok: true, count: 0 },
              ]).map((p) => (
                <li key={p.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5">{p.ok ? <Wifi className="size-3.5 text-lvl-verified" /> : <WifiOff className="size-3.5 text-danger" />} {p.name}</span>
                  <span className="tabular text-subtle">{res ? (p.ok ? `${p.count} scanned` : "unavailable") : "ready"}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-2 text-subtle"><span>Adzuna · Jooble</span><span>add API key</span></li>
            </ul>
          </Card>
          <Card className="p-4">
            <h3 className="text-[13.5px] font-semibold">Search on other platforms</h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">These platforms don&apos;t offer a permitted public API, so we open their own search instead of scraping them.</p>
            <ul className="mt-3 space-y-1.5">
              {(res?.links ?? []).length ? (
                res!.links.map((l) => (
                  <li key={l.name}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-lg px-2 py-1.5 text-[13px] hover:bg-surface-2">
                      {l.name} <ExternalLink className="size-3.5 text-subtle" />
                    </a>
                  </li>
                ))
              ) : (
                <li className="text-[12.5px] text-subtle">Run a search to get direct links for LinkedIn, Indeed, Naukri, Internshala, Wellfound and Google Jobs.</li>
              )}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
