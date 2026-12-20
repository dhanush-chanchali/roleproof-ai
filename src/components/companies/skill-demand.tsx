"use client";
import { Database, ExternalLink, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { CompanySkillProfile, SkillGroup } from "@/lib/jobs/types";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

const GROUPS: SkillGroup[] = ["Languages", "Frameworks", "Databases", "Cloud & DevOps", "Core competencies", "Tools", "Soft skills", "Other"];
const DEMAND_TONE = { High: "bg-accent", Medium: "bg-lvl-demonstrated", Low: "bg-subtle" } as const;

export function DataProvenance({ p }: { p: CompanySkillProfile }) {
  return (
    <div className="grid gap-3 rounded-2xl border bg-surface-2/40 p-4 text-[12.5px] sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <p className="text-subtle">Basis</p>
        <p className="mt-0.5 font-medium">{p.basis === "live" ? "Verified: live company postings" : "Pasted job descriptions"}</p>
      </div>
      <div>
        <p className="text-subtle">Source</p>
        {p.source ? (
          <a href={p.source.url} target="_blank" rel="noopener noreferrer" className="mt-0.5 flex items-center gap-1 font-medium hover:underline">
            {p.source.name} <ExternalLink className="size-3" />
          </a>
        ) : (
          <p className="mt-0.5 font-medium">Provided by you</p>
        )}
      </div>
      <div>
        <p className="text-subtle">Postings analysed</p>
        <p className="tabular mt-0.5 font-medium">{p.postingsAnalysed}{p.basis === "live" ? ` of ${p.postingsTotal} open` : ""}</p>
      </div>
      <div>
        <p className="text-subtle">Collected</p>
        <p className="mt-0.5 font-medium">{fmtDate(p.collectedAt)} · {timeAgo(p.collectedAt)}</p>
      </div>
      <div>
        <p className="text-subtle">Confidence</p>
        <p className="mt-0.5 font-medium">{p.confidence}</p>
      </div>
    </div>
  );
}

export function SkillDemandBoard({ p }: { p: CompanySkillProfile }) {
  const groups = GROUPS.map((g) => ({ g, skills: p.skills.filter((s) => s.group === g).slice(0, 10) })).filter((x) => x.skills.length);
  const boiler = p.skills.filter((s) => s.share >= 0.95 && p.postingsAnalysed >= 8 && s.group !== "Soft skills");
  return (
    <Card>
      <CardHeader icon={<Database />} title="Skill demand in these postings" subtitle="Share of analysed postings that mention each skill. High ≥ 50% · Medium ≥ 25% · Low < 25%." />
      <CardBody className="grid gap-x-8 gap-y-6 md:grid-cols-2">
        {groups.map(({ g, skills }) => (
          <div key={g}>
            <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">{g}</p>
            <ul className="space-y-2">
              {skills.map((s) => (
                <li key={s.skill} className="grid grid-cols-[minmax(0,1fr)_120px_52px] items-center gap-3 text-[13px]">
                  <span className="truncate">{s.skill}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <span className={cn("block h-full rounded-full", DEMAND_TONE[s.demand])} style={{ width: `${Math.max(6, s.share * 100)}%` }} />
                  </span>
                  <span className="tabular text-right text-[12px] text-muted">{Math.round(s.share * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!groups.length && <p className="text-[13px] text-muted">No recognisable skills in these postings.</p>}
      </CardBody>
      {boiler.length > 0 && (
        <p className="flex items-start gap-2 border-t px-5 py-3 text-[12.5px] text-subtle">
          <Info className="mt-0.5 size-3.5 shrink-0" /> {boiler.map((b) => b.skill).join(", ")} appear{boiler.length === 1 ? "s" : ""} in nearly every posting — likely the company&apos;s own description rather than a role requirement.
        </p>
      )}
    </Card>
  );
}

export function RequirementFacts({ p }: { p: CompanySkillProfile }) {
  const rows: [string, { label: string; postings: number }[]][] = [
    ["Experience", p.experience],
    ["Education (when stated)", p.education],
    ["Certifications mentioned", p.certifications],
    ["Locations", p.locations],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rows.map(([title, list]) => (
        <Card key={title} className="p-4">
          <p className="text-[13px] font-semibold">{title}</p>
          {list.length ? (
            <ul className="mt-2 space-y-1.5 text-[12.5px]">
              {list.slice(0, 6).map((x) => (
                <li key={x.label} className="flex items-center justify-between gap-2">
                  <span className="truncate text-muted">{x.label}</span>
                  <Badge>{x.postings} posting{x.postings === 1 ? "" : "s"}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[12.5px] text-subtle">Not stated in these postings.</p>
          )}
        </Card>
      ))}
    </div>
  );
}
