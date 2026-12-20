"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { BellRing, ClipboardList, ExternalLink, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, Notice } from "@/components/ui/states";
import { FitChip } from "@/components/jobs/job-card";
import { APP_STATUSES, uid, type Application, type AppStatus } from "@/lib/career";
import { fitAgainst, requirementsFromJob, useFitContext } from "@/lib/fit";
import { useHydrated } from "@/lib/hooks";
import type { JobListing } from "@/lib/jobs/types";
import { useStore } from "@/lib/store";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

const STATUS_LABEL: Record<AppStatus, string> = {
  saved: "Saved", interested: "Interested", planned: "Application planned", applied: "Applied", assessment: "Assessment", interview: "Interview", rejected: "Rejected", offer: "Offer received",
};
const STATUS_DOT: Record<AppStatus, string> = {
  saved: "bg-subtle", interested: "bg-lvl-demonstrated", planned: "bg-accent", applied: "bg-lvl-defended", assessment: "bg-warn", interview: "bg-lvl-verified", rejected: "bg-danger", offer: "bg-lvl-verified",
};

function ManualDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [f, setF] = useState({ title: "", company: "", location: "", url: "", description: "" });
  const valid = f.title.trim() && f.company.trim() && (!f.url || /^https?:\/\//.test(f.url));
  function add() {
    const now = new Date().toISOString();
    const job: JobListing = {
      id: uid("manual"), title: f.title.trim(), company: f.company.trim(), location: f.location.trim() || "—", workplace: "unknown", employment: "unknown", level: "unknown", postedAt: null,
      source: { id: "arbeitnow", name: "Added manually", url: f.url || "" }, url: f.url, applyUrl: f.url, description: f.description.trim(), tags: [], fetchedAt: now, stale: false,
    };
    const a: Application = { id: uid("app"), job, status: "interested", notes: "", reminder: "", createdAt: now, updatedAt: now, history: [{ status: "interested", at: now }] };
    patch((s) => ({ applications: [a, ...s.applications] }));
    log("application", `Tracked ${job.title} at ${job.company}`, job.id);
    setF({ title: "", company: "", location: "", url: "", description: "" });
    onOpenChange(false);
    toast.success("Added to your tracker");
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Track an application" description="Add a job you found elsewhere (LinkedIn, Naukri, a referral…). Paste the description to see your fit.">
      <div className="space-y-4">
        <Field label="Job title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Company"><Input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field>
        <Field label="Location" optional><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
        <Field label="Job posting URL" optional error={f.url && !/^https?:\/\//.test(f.url) ? "Use a full https:// link." : undefined}><Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://" /></Field>
        <Field label="Job description" optional hint="Used only on this device to compute your fit."><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="min-h-[160px]" /></Field>
        <Button onClick={add} disabled={!valid} className="w-full">Add to tracker</Button>
      </div>
    </Sheet>
  );
}

function DetailSheet({ app, onClose }: { app: Application | null; onClose: () => void }) {
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const ctx = useFitContext();
  const fit = useMemo(() => (app && ctx && app.job.description ? fitAgainst(ctx, requirementsFromJob(app.job), app.job.level) : null), [app, ctx]);
  if (!app) return null;
  const set = (fn: (a: Application) => Application) => patch((s) => ({ applications: s.applications.map((x) => (x.id === app.id ? { ...fn(x), updatedAt: new Date().toISOString() } : x)) }));
  return (
    <Sheet open={!!app} onOpenChange={(o) => !o && onClose()} title={app.job.title} description={`${app.job.company} · ${app.job.location}`}>
      <div className="space-y-5">
        {fit && (
          <div className="rounded-xl border p-3">
            <FitChip fit={fit} />
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{fit.reason}</p>
          </div>
        )}
        <Field label="Stage">
          <Select
            value={app.status}
            onChange={(e) => {
              const status = e.target.value as AppStatus;
              set((a) => ({ ...a, status, history: [...a.history, { status, at: new Date().toISOString() }] }));
              if (status === "applied") log("application", `Applied to ${app.job.title} at ${app.job.company}`, `${app.job.id}:applied`);
            }}
            className="w-full"
          >
            {APP_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Reminder" optional hint="Shows on your dashboard when it's due.">
          <Input type="date" value={app.reminder} onChange={(e) => set((a) => ({ ...a, reminder: e.target.value }))} />
        </Field>
        <Field label="Notes" optional>
          <Textarea value={app.notes} onChange={(e) => set((a) => ({ ...a, notes: e.target.value }))} placeholder="Referral contact, interview prep, salary notes…" />
        </Field>
        <div>
          <p className="text-[13px] font-medium">History</p>
          <ol className="mt-2 space-y-1.5 border-l pl-4 text-[12.5px] text-muted">
            {app.history.map((h, i) => (
              <li key={i} className="relative"><span className={cn("absolute -left-[21px] top-1.5 size-2 rounded-full", STATUS_DOT[h.status])} />{STATUS_LABEL[h.status]} · {fmtDate(h.at)}</li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2 border-t pt-4">
          {app.job.applyUrl && (
            <Button asChild size="sm"><a href={app.job.applyUrl} target="_blank" rel="noopener noreferrer">Open posting <ExternalLink /></a></Button>
          )}
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              patch((s) => ({ applications: s.applications.filter((x) => x.id !== app.id) }));
              onClose();
              toast("Removed from tracker");
            }}
          >
            <Trash2 /> Remove
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

export default function ApplicationsPage() {
  const h = useHydrated();
  const apps = useStore((s) => s.applications);
  const [manual, setManual] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const due = apps.filter((a) => a.reminder && a.reminder <= today && !["rejected", "offer"].includes(a.status));
  if (!h) return <PageSkeleton />;
  return (
    <div className="container">
      <PageHeader
        eyebrow="Application Tracker"
        title="Every application, one board"
        description="Save jobs from Job Discovery or add your own. Move them through stages, keep notes and set reminders. RoleProof never applies for you."
        actions={<Button onClick={() => setManual(true)}><Plus /> Add application</Button>}
      />
      {due.length > 0 && (
        <Notice tone="warn" icon={<BellRing />} className="mb-5">
          {due.length} reminder{due.length > 1 ? "s" : ""} due: {due.slice(0, 3).map((a) => `${a.job.title} (${a.job.company})`).join(", ")}
        </Notice>
      )}
      {apps.length === 0 ? (
        <EmptyState icon={<ClipboardList />} title="No applications tracked yet" body="Find openings in Job Discovery and save the ones that fit, or add a job you found elsewhere." action={{ label: "Discover jobs", href: "/jobs" }} />
      ) : (
        <div className="scrollbar-thin -mx-5 overflow-x-auto px-5 pb-4">
          <div className="grid min-w-[1180px] grid-cols-8 gap-3">
            {APP_STATUSES.map((s) => {
              const col = apps.filter((a) => a.status === s);
              return (
                <div key={s} className="flex min-h-[320px] flex-col rounded-2xl border bg-surface-2/40 p-2">
                  <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-medium"><span className={cn("size-2 rounded-full", STATUS_DOT[s])} />{STATUS_LABEL[s]}</span>
                    <span className="tabular text-[12px] text-subtle">{col.length}</span>
                  </div>
                  <div className="space-y-2">
                    {col.map((a) => (
                      <button key={a.id} onClick={() => setOpenId(a.id)} className="w-full rounded-xl border bg-surface p-2.5 text-left shadow-card transition-colors hover:border-fg/20">
                        <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{a.job.title}</p>
                        <p className="mt-0.5 truncate text-[11.5px] text-muted">{a.job.company}</p>
                        <p className="mt-1.5 flex items-center justify-between text-[11px] text-subtle">
                          <span>{timeAgo(a.updatedAt)}</span>
                          {a.reminder && <span className={cn(a.reminder <= today ? "text-warn" : "")}>⏰ {a.reminder.slice(5)}</span>}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="mt-4 text-[12.5px] text-subtle">
        Tip: find more openings in <Link href="/jobs" className="underline-offset-4 hover:underline">Job Discovery</Link>. Tracker data stays on this device under your account.
      </p>
      <ManualDialog open={manual} onOpenChange={setManual} />
      <DetailSheet app={apps.find((a) => a.id === openId) ?? null} onClose={() => setOpenId(null)} />
    </div>
  );
}
