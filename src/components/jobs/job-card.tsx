"use client";
import { motion } from "framer-motion";
import { AlertTriangle, BookmarkCheck, BookmarkPlus, ChevronDown, ExternalLink, MapPin } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FIT_TONE, type Fit } from "@/lib/fit";
import type { JobListing } from "@/lib/jobs/types";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

export function FitChip({ fit }: { fit: Fit | null }) {
  if (!fit) return <Badge>Fit unknown</Badge>;
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", FIT_TONE[fit.cls])}>{fit.cls} · {fit.match.overallFit}</span>;
}

const LEVEL: Record<JobListing["level"], string> = { intern: "Internship", entry: "Entry level", mid: "Mid level", senior: "Senior", unknown: "Level not stated" };
const WORK: Record<JobListing["workplace"], string> = { remote: "Remote", hybrid: "Hybrid", onsite: "On-site", unknown: "Workplace not stated" };

export function JobCard({ job, fit, saved, onSave }: { job: JobListing; fit: Fit | null | undefined; saved: boolean; onSave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.article layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border bg-surface shadow-card">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {fit !== undefined && <FitChip fit={fit} />}
            {job.stale && (
              <Badge tone="warn">
                <AlertTriangle /> Possibly stale
              </Badge>
            )}
          </div>
          <h3 className="mt-2 text-[15px] font-semibold leading-snug">{job.title}</h3>
          <p className="mt-0.5 text-[13.5px] text-muted">{job.company}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-subtle">
            <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {job.location}</span>
            <span>{WORK[job.workplace]}</span>
            <span>{LEVEL[job.level]}</span>
            {job.employment !== "unknown" && <span className="capitalize">{job.employment.replace("-", " ")}</span>}
            {job.salary && <span>{job.salary}</span>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col sm:items-end">
          <Button size="sm" asChild>
            <a href={job.applyUrl} target="_blank" rel="noopener noreferrer">
              Apply on source <ExternalLink />
            </a>
          </Button>
          <Button size="sm" variant={saved ? "secondary" : "outline"} onClick={onSave} disabled={saved}>
            {saved ? <BookmarkCheck /> : <BookmarkPlus />} {saved ? "Tracked" : "Save to tracker"}
          </Button>
        </div>
      </div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 border-t px-4 py-2.5 text-left text-[12.5px] text-muted hover:bg-surface-2/50" aria-expanded={open}>
        <span>
          Posted {timeAgo(job.postedAt)} · via{" "}
          <a href={job.url} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()} className="font-medium text-fg underline-offset-4 hover:underline">
            {job.source.name}
          </a>{" "}
          · checked {timeAgo(job.fetchedAt)}
        </span>
        <span className="flex items-center gap-1 text-fg">
          {open ? "Hide" : "Why this fit"} <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open && (
        <div className="space-y-3 border-t px-4 py-4 text-[13px]">
          {fit ? (
            <>
              <p className="leading-relaxed text-muted">{fit.reason}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  ["Proven", fit.proven, "text-lvl-verified"],
                  ["Claimed, unproven", fit.claimed, "text-warn"],
                  ["Missing", fit.missing, "text-danger"],
                ].map(([label, list, cls]) => (
                  <div key={label as string}>
                    <p className={cn("text-[11.5px] font-semibold uppercase tracking-wider", cls as string)}>{label as string}</p>
                    <p className="mt-1 text-muted">{(list as string[]).length ? (list as string[]).join(", ") : "—"}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-muted">{fit === null ? "We couldn't extract clear skill requirements from this listing." : "Run an analysis to see how your evidence fits this job."}</p>
          )}
          <p className="whitespace-pre-line rounded-xl bg-surface-2/60 p-3 text-[12.5px] leading-relaxed text-muted">{job.description.slice(0, 900)}{job.description.length > 900 ? "…" : ""}</p>
          <p className="text-[11.5px] text-subtle">Posted {fmtDate(job.postedAt)}{job.expiresAt ? ` · expires ${fmtDate(job.expiresAt)}` : ""}. Listing content belongs to {job.source.name}; RoleProof never applies on your behalf.</p>
        </div>
      )}
    </motion.article>
  );
}
