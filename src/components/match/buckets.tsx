import { CircleDashed, EyeOff, ShieldCheck, XCircle } from "lucide-react";
import type { Buckets as B, EvidenceGraph } from "@/lib/schemas";
import { SkillChip } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const META = [
  { key: "proven", title: "Strong & Proven", body: "Backed by real evidence.", icon: ShieldCheck, cls: "text-lvl-verified", bar: "bg-lvl-verified" },
  { key: "unproven", title: "Claimed but Unproven", body: "Listed — nothing proves it yet.", icon: CircleDashed, cls: "text-lvl-claimed", bar: "bg-lvl-claimed" },
  { key: "hidden", title: "Hidden", body: "Your work shows it; your resume doesn't say it.", icon: EyeOff, cls: "text-lvl-defended", bar: "bg-lvl-defended" },
  { key: "missing", title: "Missing", body: "The job needs it; we found no trace.", icon: XCircle, cls: "text-danger", bar: "bg-danger" },
] as const;

export function BucketGrid({ buckets, graph }: { buckets: B; graph: EvidenceGraph }) {
  const lvl = (s: string) => graph.skills.find((n) => n.skill === s)?.level;
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {META.map((m) => {
        const items = buckets[m.key];
        return (
          <div key={m.key} className="relative overflow-hidden rounded-2xl border bg-surface p-4 shadow-card">
            <div className={cn("absolute inset-x-0 top-0 h-0.5", m.bar)} />
            <div className="flex items-center justify-between">
              <p className={cn("flex items-center gap-2 text-[13.5px] font-semibold", m.cls)}>
                <m.icon className="size-4" /> {m.title}
              </p>
              <span className="tabular text-[13px] font-semibold text-muted">{items.length}</span>
            </div>
            <p className="mt-1 text-[12px] text-subtle">{m.body}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {items.length ? items.slice(0, 14).map((s) => <SkillChip key={s} name={s} level={m.key === "missing" ? undefined : lvl(s)} className="text-[12px]" />) : <span className="text-[12.5px] text-subtle">None</span>}
              {items.length > 14 && <span className="self-center text-[12px] text-subtle">+{items.length - 14}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
