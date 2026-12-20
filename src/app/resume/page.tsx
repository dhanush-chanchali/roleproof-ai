"use client";
import { Download, FileCheck2, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { EmptyState, Notice } from "@/components/ui/states";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ImprovementCard } from "@/components/resume/improvement-card";
import { ResumePreview } from "@/components/resume/preview";
import { AtsPanel } from "@/components/resume/ats-panel";
import { BuilderPanel } from "@/components/resume/builder-panel";
import { applyDraft, atsCheck, emptyDraft } from "@/lib/resume-builder";
import { buildResumeDoc, isApplied } from "@/lib/resume-doc";
import { useStore, type ResumeDraft, type Workspace } from "@/lib/store";
import type { EvidenceGraph, JobRequirements } from "@/lib/schemas";

function Studio({ w, graph, job }: { w: Workspace; graph: EvidenceGraph; job: JobRequirements }) {
  const update = useStore((s) => s.update);
  const [filter, setFilter] = useState("all");
  const [tab, setTab] = useState("improve");
  const [busy, setBusy] = useState(false);
  const run = w.run!;
  const imps = run.strategy.improvements;
  const base = useMemo(() => buildResumeDoc(run.profile, graph, imps, w.improvements, w.interviews), [run.profile, graph, imps, w.improvements, w.interviews]);
  const draft = w.resumeDraft ?? emptyDraft(base);
  const doc = useMemo(() => applyDraft(base, w.resumeDraft), [base, w.resumeDraft]);
  const ats = useMemo(() => atsCheck(doc, job), [doc, job]);
  const sources = useMemo(() => [...run.profile.sections.flatMap((x) => x.lines), ...graph.skills.map((n) => n.skill), ...run.proof.items.map((p) => `${p.title} ${p.description} ${p.skills.join(", ")}`)], [run, graph]);
  const setDraft = (d: ResumeDraft | undefined) => update(w.id, (x) => ({ ...x, resumeDraft: d }));
  const applied = imps.filter((i) => isApplied(i, w.improvements[i.id])).length;
  const flagged = imps.filter((i) => i.needsConfirmation).length;
  const pending = imps.filter((i) => (w.improvements[i.id]?.status ?? "pending") === "pending").length;
  const shown = imps.filter((i) => filter === "all" || (filter === "flagged" ? i.needsConfirmation : (w.improvements[i.id]?.status ?? "pending") === filter));

  const exportPdf = async () => {
    setBusy(true);
    try {
      const { downloadResumePdf } = await import("@/components/resume/pdf-doc");
      await downloadResumePdf(doc, draft.template);
      toast.success("Resume exported", { description: "ATS-friendly PDF with only evidence-backed changes." });
    } catch (e) {
      console.error(e);
      toast.error("Couldn't create the PDF", { description: "Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Resume Intelligence"
        title="Rewrites backed by evidence — never invented."
        description="Review evidence-backed rewrites, build your resume from three ATS-safe templates, and check how a tracking system reads it for this job."
        actions={<Button onClick={exportPdf} loading={busy}><Download /> Export PDF</Button>}
      />
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="mb-5">
              <TabsTrigger value="improve">Improvements</TabsTrigger>
              <TabsTrigger value="build">Builder &amp; templates</TabsTrigger>
              <TabsTrigger value="ats">ATS check · {ats.score}</TabsTrigger>
            </TabsList>
          </Tabs>
          {tab === "build" && <BuilderPanel draft={draft} base={base} sources={sources} onChange={setDraft} onReset={() => setDraft(undefined)} />}
          {tab === "ats" && <AtsPanel score={ats.score} items={ats.items} />}
          {tab === "improve" && (<>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList>
                <TabsTrigger value="all">All · {imps.length}</TabsTrigger>
                <TabsTrigger value="pending">To review · {pending}</TabsTrigger>
                <TabsTrigger value="accepted">Accepted · {imps.filter((i) => w.improvements[i.id]?.status === "accepted").length}</TabsTrigger>
                <TabsTrigger value="flagged">Flagged · {flagged}</TabsTrigger>
              </TabsList>
            </Tabs>
            {pending > 0 && (
              <Button size="sm" variant="secondary" onClick={() => update(w.id, (x) => ({ ...x, improvements: Object.fromEntries(imps.map((i) => [i.id, !i.needsConfirmation && (x.improvements[i.id]?.status ?? "pending") === "pending" ? { ...x.improvements[i.id], status: "accepted" as const } : x.improvements[i.id] ?? { status: "pending" as const }])) }))}>
                <FileCheck2 /> Accept all evidence-backed
              </Button>
            )}
          </div>
          <Notice icon={<ShieldCheck className="text-lvl-verified" />} className="mb-4">
            <span className="font-medium text-fg">Honesty guard is on.</span> Rewrites only use facts from your resume, GitHub and Techsnap evidence. New claims are flagged and excluded until you confirm them.
          </Notice>
          <div className="space-y-3">
            {shown.length ? (
              shown.map((imp) => (
                <ImprovementCard key={imp.id} imp={imp} st={w.improvements[imp.id] ?? { status: "pending" }} onChange={(st) => update(w.id, (x) => ({ ...x, improvements: { ...x.improvements, [imp.id]: st } }))} />
              ))
            ) : (
              <EmptyState icon={<FileCheck2 />} title="Nothing here" body="No suggestions match this filter." />
            )}
          </div>
          </>)}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-semibold">Live preview</p>
            <span className="text-[12px] text-subtle">{applied} change{applied === 1 ? "" : "s"} applied · highlighted · {draft.template}</span>
          </div>
          <div className="scrollbar-thin max-h-[calc(100vh-10rem)] overflow-y-auto rounded-xl">
            <ResumePreview doc={doc} template={draft.template} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResumePage() {
  return <Gate>{({ w, d }) => <Studio w={w} graph={d.graph} job={d.job} />}</Gate>;
}
