import { BadgeCheck, Clock, IndianRupee, MapPin } from "lucide-react";
import { ST_GIGS } from "@/data/techsnap";
import { rankGigs } from "@/lib/match";
import type { EvidenceGraph } from "@/lib/schemas";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function GigList({ graph }: { graph: EvidenceGraph }) {
  // Only gigs the candidate has real overlap with; a 0% row is noise, not a lead.
  const ranked = rankGigs(graph, ST_GIGS).filter((r) => r.fit >= 25).slice(0, 6);
  if (!ranked.length) return <p className="px-5 py-6 text-[13px] text-muted">No st. Gigs overlap with your proven skills yet. Verify a skill on your Career Plan and they’ll show up here.</p>;
  return (
    <div className="divide-y">
      {ranked.map(({ gig, fit, applyReady, missing }) => (
        <div key={gig.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-medium">{gig.title}</p>
              {applyReady ? <Badge tone="success"><BadgeCheck /> Apply-ready</Badge> : <Badge>Prove {missing.slice(0, 2).join(", ")}</Badge>}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-subtle">
              <span>{gig.company}</span>
              <span className="flex items-center gap-1"><IndianRupee className="size-3" />{gig.payInr.toLocaleString("en-IN")}/{gig.payUnit}</span>
              <span className="flex items-center gap-1"><Clock className="size-3" />{gig.duration}</span>
              <span className="flex items-center gap-1"><MapPin className="size-3" />{gig.remote ? "Remote" : "On-site"}</span>
            </div>
          </div>
          <div className="flex w-full items-center gap-3 sm:w-40">
            <div className="h-1.5 flex-1 rounded-full bg-surface-2"><div className={cn("h-full rounded-full", applyReady ? "bg-lvl-verified" : "bg-accent/70")} style={{ width: `${fit}%` }} /></div>
            <span className="tabular w-9 text-right text-[13px] font-semibold">{fit}%</span>
          </div>
        </div>
      ))}
    </div>
  );
}
