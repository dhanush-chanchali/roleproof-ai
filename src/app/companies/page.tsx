"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, Building2, ClipboardPaste, ExternalLink, GitCompareArrows, Plus, Radio, Search, SearchX } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { DataProvenance, RequirementFacts, SkillDemandBoard } from "@/components/companies/skill-demand";
import { CompanyReadiness } from "@/components/companies/readiness";
import { WhatIf } from "@/components/companies/what-if";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState, Notice } from "@/components/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { analyzePostings, profileToRequirements } from "@/lib/jobs/analyze";
import type { CompanyInfo, CompanySkillProfile, JobListing } from "@/lib/jobs/types";
import { uid } from "@/lib/career";
import { useStore } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

type SkillsResp = { live: boolean; company: CompanyInfo; profile?: CompanySkillProfile; reason?: string; empty?: boolean; titles?: string[]; totalPostings?: number; jobs?: JobListing[] };

function CompanyCard({ c, onOpen }: { c: CompanyInfo; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="group flex flex-col rounded-2xl border bg-surface p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-fg/20">
      <div className="flex items-start justify-between gap-2">
        <span className="grid size-10 place-items-center rounded-xl bg-surface-2 text-[15px] font-semibold ring-1 ring-inset ring-border">{c.name[0]}</span>
        {c.ats ? <Badge tone="success"><Radio /> Live postings</Badge> : <Badge>Careers page</Badge>}
      </div>
      <p className="mt-3 font-semibold">{c.name}</p>
      <p className="text-[12.5px] text-muted">{c.industry}</p>
      <p className="mt-2 line-clamp-2 text-[12.5px] text-subtle">{c.overview}</p>
    </button>
  );
}

function Explorer() {
  const [q, setQ] = useState("");
  const [list, setList] = useState<CompanyInfo[] | null>(null);
  const [listState, setListState] = useState<"loading" | "ready" | "error">("loading");
  const [company, setCompany] = useState<CompanyInfo | null>(null);
  const [role, setRole] = useState("Software engineer");
  const [state, setState] = useState<"idle" | "loading" | "error" | "done">("idle");
  const [err, setErr] = useState("");
  const [resp, setResp] = useState<SkillsResp | null>(null);
  const [pasted, setPasted] = useState("");
  const [pastedProfile, setPastedProfile] = useState<CompanySkillProfile | null>(null);
  const patch = useStore((s) => s.patch);
  const targets = useStore((s) => s.targets);

  async function find(query = q) {
    setListState("loading");
    const r = await api<{ companies: CompanyInfo[]; discovered: boolean }>(`/api/companies/search?q=${encodeURIComponent(query)}`);
    if (!r.ok) return setListState("error");
    setList(r.data.companies);
    setListState("ready");
  }
  useEffect(() => {
    void find("");
    // initial directory load only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function analyse(c = company, r = role) {
    if (!c) return;
    setState("loading");
    setPastedProfile(null);
    const res = await api<SkillsResp>(`/api/companies/${encodeURIComponent(c.id)}/skills?role=${encodeURIComponent(r)}&name=${encodeURIComponent(c.name)}`);
    if (!res.ok) {
      setErr(res.error);
      return setState("error");
    }
    setResp(res.data);
    setState("done");
  }

  function open(c: CompanyInfo) {
    setCompany(c);
    setResp(null);
    setPasted("");
    setPastedProfile(null);
    void analyse(c, role);
  }

  function analysePasted() {
    if (!company) return;
    const parts = pasted.split(/\n-{3,}\n/).map((t) => t.trim()).filter((t) => t.length > 80);
    if (!parts.length) return toast.error("Paste at least one full job description (separate several with a line of ---).");
    const postings = parts.map((t, i) => ({ title: t.split("\n")[0].slice(0, 90) || `JD ${i + 1}`, description: t, url: "", location: "", postedAt: null }));
    setPastedProfile(analyzePostings(company, role, postings, { basis: "pasted", source: null, total: postings.length }));
  }

  const profile = pastedProfile ?? resp?.profile ?? null;

  function addTarget() {
    if (!profile || !company) return;
    if (targets.length >= 4) return toast.error("Compare up to 4 targets — remove one in the What-if tab.");
    patch((s) => ({ targets: [...s.targets, { id: uid("tgt"), company: company.name, companyId: company.id, role: role || "Role", basis: profile.basis, createdAt: new Date().toISOString(), skills: profileToRequirements(profile) }] }));
    toast.success("Added to What-if comparison");
  }

  if (!company)
    return (
      <div className="space-y-5">
        <form onSubmit={(e) => { e.preventDefault(); void find(); }} className="flex gap-2">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any company — Google, Stripe, Razorpay, Notion…" className="pl-10" aria-label="Search companies" />
          </label>
          <Button type="submit" className="h-11">Search</Button>
        </form>
        {listState === "loading" && <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>}
        {listState === "error" && <ErrorState body="Couldn't load companies." onRetry={() => void find()} />}
        {listState === "ready" && list && (list.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map((c) => <CompanyCard key={c.id} c={c} onOpen={() => open(c)} />)}</div>
        ) : (
          <EmptyState icon={<SearchX />} title={`No public job board found for “${q}”`} body="We searched our directory and the Greenhouse, Lever and Ashby public boards. You can still analyse this company by pasting its job descriptions — pick any card and use “Paste JDs”, or check the spelling." />
        ))}
      </div>
    );

  return (
    <div className="space-y-5">
      <button onClick={() => setCompany(null)} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" /> All companies</button>
      <Card className="p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface-2 text-lg font-semibold ring-1 ring-inset ring-border">{company.name[0]}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-h2">{company.name}</h2>
              {company.ats ? <Badge tone="success"><Radio /> Live public postings · {company.ats.provider}</Badge> : <Badge>No permitted live feed</Badge>}
            </div>
            <p className="text-[13px] text-muted">{company.industry} · {company.hq}</p>
            {company.overview && <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">{company.overview}</p>}
          </div>
          {company.careersUrl && <Button asChild variant="secondary" size="sm"><a href={company.careersUrl} target="_blank" rel="noopener noreferrer">Careers page <ExternalLink /></a></Button>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void analyse(); }} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role, e.g. Software Engineer Intern, Data Analyst" aria-label="Role" className="sm:max-w-md" />
          <Button type="submit" loading={state === "loading"} className="h-11">Analyse requirements</Button>
        </form>
        {resp?.titles && resp.titles.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="text-[12px] text-subtle">Current titles:</span>
            {resp.titles.slice(0, 10).map((t) => (
              <button key={t} onClick={() => { setRole(t); void analyse(company, t); }} className="rounded-full border px-2.5 py-0.5 text-[12px] text-muted hover:bg-surface-2 hover:text-fg">{t}</button>
            ))}
          </div>
        )}
      </Card>

      {state === "loading" && <div className="space-y-3"><Skeleton className="h-20 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>}
      {state === "error" && <ErrorState title="Couldn't analyse this company" body={err} onRetry={() => void analyse()} />}
      {state === "done" && resp && !profile && (
        <Notice tone={resp.live ? "neutral" : "warn"}>{resp.reason}</Notice>
      )}

      {state === "done" && resp && (!resp.live || resp.empty) && (
        <Card className="p-5">
          <p className="flex items-center gap-2 text-[14px] font-semibold"><ClipboardPaste className="size-4 text-accent-text" /> Paste {company.name} job descriptions</p>
          <p className="mt-1 text-[13px] text-muted">Copy 2–5 current postings from their careers page. Separate them with a line containing only <code>---</code>. Analysis runs on your device and is labelled as pasted, not verified.</p>
          <Textarea value={pasted} onChange={(e) => setPasted(e.target.value)} className="mt-3 min-h-[180px]" placeholder={"Software Engineer Intern – " + company.name + "\nMinimum qualifications…\n---\nSecond job description…"} />
          <Button className="mt-3" onClick={analysePasted} disabled={pasted.trim().length < 80}>Analyse pasted JDs</Button>
        </Card>
      )}

      {profile && (
        <>
          <DataProvenance p={profile} />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={addTarget}><Plus /> Add to what-if comparison</Button>
            {profile.notes.map((n) => <span key={n} className="text-[12.5px] text-subtle">{n}</span>)}
          </div>
          <CompanyReadiness p={profile} />
          <SkillDemandBoard p={profile} />
          <RequirementFacts p={profile} />
          {profile.basis === "live" && profile.postings.length > 0 && (
            <Card className="p-4">
              <p className="text-[13.5px] font-semibold">Postings analysed</p>
              <ul className="mt-2 divide-y text-[13px]">
                {profile.postings.slice(0, 12).map((p) => (
                  <li key={p.url} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0"><span className="block truncate">{p.title}</span><span className="text-[12px] text-subtle">{p.location} · {timeAgo(p.postedAt)}</span></span>
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-subtle hover:text-fg" aria-label={`Open ${p.title}`}><ExternalLink className="size-4" /></a>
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

export default function CompaniesPage() {
  return (
    <div className="container">
      <PageHeader
        eyebrow="Company Intelligence"
        title="What does this company actually ask for?"
        description="Skill demand parsed from a company's current public postings — with source, dates and sample size — then compared with your Skill Passport. Nothing here is invented or inferred from reputation."
      />
      <Tabs defaultValue="explore">
        <TabsList className="mb-5">
          <TabsTrigger value="explore"><Building2 /> Explore companies</TabsTrigger>
          <TabsTrigger value="whatif"><GitCompareArrows /> What-if simulator</TabsTrigger>
        </TabsList>
        <TabsContent value="explore"><Explorer /></TabsContent>
        <TabsContent value="whatif"><WhatIf /></TabsContent>
      </Tabs>
    </div>
  );
}
