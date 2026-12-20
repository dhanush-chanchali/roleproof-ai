import { Award, BadgeCheck, BriefcaseBusiness, ClipboardCheck, FolderGit2, HelpCircle, Lightbulb, MessagesSquare, Search, ShieldCheck, Sparkles, Target, TriangleAlert } from "lucide-react";
import { CERT_STATUS } from "@/components/certs/status";
import { Badge, LevelBadge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BASIS, type Dossier } from "@/lib/dossier";
import { GAP_META } from "@/lib/gaps";
import { cn } from "@/lib/utils";

const STATUS_TONE = { met: "success", partial: "warn", hidden: "accent", missing: "danger" } as const;
const STATUS_LABEL = { met: "Met", partial: "Partially", hidden: "Hidden", missing: "Missing" } as const;

function LensItem({ icon, q, children }: { icon: React.ReactNode; q: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-surface-2/30 p-4">
      <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-accent-text [&_svg]:size-3.5">{icon}{q}</p>
      <div className="mt-2 text-[13.5px] leading-relaxed">{children}</div>
    </div>
  );
}

const List = ({ items, empty }: { items: string[]; empty: string }) =>
  items.length ? <ul className="space-y-1.5">{items.map((x) => <li key={x} className="flex gap-2"><span className="mt-[9px] size-1 shrink-0 rounded-full bg-subtle" />{x}</li>)}</ul> : <p className="text-muted">{empty}</p>;

/** Presentational, server-safe: used in-app and on the public /d/[token] page. */
export function DossierView({ d, publicView = false }: { d: Dossier; publicView?: boolean }) {
  const must = d.requirements.filter((r) => r.type === "must-have");
  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-accent/[0.10] via-transparent to-transparent p-6 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Recruiter Evidence Dossier</p>
              <h2 className="mt-1.5 text-[26px] font-semibold tracking-tight">{d.candidate.name}</h2>
              {d.candidate.headline && <p className="text-[14px] text-muted">{d.candidate.headline}</p>}
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]"><span className="flex items-center gap-1.5"><Target className="size-3.5 text-subtle" />{d.target.role}{d.target.company ? ` · ${d.target.company}` : ""}</span><span className="text-subtle">{d.target.seniority}</span>{d.candidate.email && <span className="text-muted">{d.candidate.email}</span>}</p>
              <p className="mt-2 text-[12.5px] text-muted">{d.candidate.education}</p>
              <p className="text-[12.5px] text-muted">{d.candidate.experience}</p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border bg-surface px-4 py-3 text-center"><p className="tabular text-[28px] font-semibold leading-none">{d.fit.overall}</p><p className="mt-1 text-[11px] text-subtle">Evidence fit</p></div>
              <div className="rounded-2xl border bg-surface px-4 py-3 text-center"><p className="tabular text-[28px] font-semibold leading-none">{must.filter((r) => r.status === "met" && r.level && r.level !== "CLAIMED").length}/{must.length}</p><p className="mt-1 text-[11px] text-subtle">Must-haves backed</p></div>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-[13.5px] leading-relaxed text-muted">{d.fit.why}</p>
          <p className="mt-2 text-[11.5px] text-subtle">An evidence summary, not a hiring prediction. Generated {d.generatedAt.slice(0, 10)} from the candidate&apos;s resume, repositories, assessments and credentials.</p>
        </div>
      </Card>

      <Card>
        <CardHeader icon={<Search />} title="Recruiter Lens" subtitle="Five questions a recruiter should be able to answer in under a minute." />
        <CardBody className="grid gap-3 md:grid-cols-2">
          <LensItem icon={<BriefcaseBusiness />} q="Why shortlist?">{d.lens.shortlist}</LensItem>
          <LensItem icon={<Sparkles />} q="What makes them different?">{d.lens.differentiator}</LensItem>
          <LensItem icon={<ShieldCheck />} q="Strongly supported"><List items={d.lens.strongest} empty="No must-have is backed beyond the resume yet." /></LensItem>
          <LensItem icon={<TriangleAlert />} q="Needs verification"><List items={d.lens.verify} empty="Every claim relevant to this role has evidence." /></LensItem>
          <div className="md:col-span-2"><LensItem icon={<HelpCircle />} q="Investigate in the interview"><List items={d.lens.investigate} empty="Nothing specific — probe depth on the strongest skills." /></LensItem></div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader icon={<ClipboardCheck />} title="Requirement-by-requirement evidence" subtitle="How each job requirement is known. Self-reported means the resume says so and nothing else confirms it yet." />
        <CardBody className="p-0">
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="text-[11.5px] uppercase tracking-wider text-subtle"><tr className="border-b"><th className="px-5 py-2.5 font-medium">Requirement</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">Basis</th><th className="px-5 py-2.5 font-medium">Evidence</th></tr></thead>
              <tbody>
                {d.requirements.map((r) => (
                  <tr key={r.skill} className="border-b border-border/60 align-top last:border-0">
                    <td className="px-5 py-3"><span className="font-medium">{r.skill}</span>{r.type === "must-have" && <span className="ml-1.5 text-[11px] text-subtle">must-have</span>}</td>
                    <td className="px-3 py-3"><Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge></td>
                    <td className="px-3 py-3">{r.level ? <span className="flex flex-col gap-1"><LevelBadge level={r.level} /><span className="text-[11px] text-subtle">{BASIS[r.level]}</span></span> : <span className="text-subtle">—</span>}</td>
                    <td className="px-5 py-3 text-[12.5px] text-muted">{r.evidence.length ? r.evidence.map((e, i) => <p key={i} className="line-clamp-2"><span className="text-fg">{e.label}:</span> {e.quote}</p>) : "No evidence found."}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<Lightbulb />} title="Technical strengths" />
          <CardBody className="text-[13px]"><List items={d.strengths.technical} empty="No evidence-backed skills yet." /></CardBody>
        </Card>
        <Card>
          <CardHeader icon={<MessagesSquare />} title="Communication strengths" />
          <CardBody className="text-[13px]"><List items={d.strengths.communication} empty="No communication evidence yet (project defense, achievement interview or simulation write-ups)." /></CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<FolderGit2 />} title="Project evidence" subtitle="Repositories show a skill was used; they don't by themselves prove authorship or mastery." />
        <CardBody className="grid gap-3 md:grid-cols-2">
          {d.projects.length === 0 && <p className="text-[13px] text-muted">No project evidence attached.</p>}
          {d.projects.map((p) => (
            <div key={p.title} className="rounded-xl border p-3.5">
              <p className="flex items-center justify-between gap-2 text-[13.5px] font-medium">{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="truncate hover:underline">{p.title}</a> : <span className="truncate">{p.title}</span>}<span className="shrink-0 text-[11px] font-normal text-subtle">{p.source}</span></p>
              <p className="mt-1 line-clamp-3 text-[12.5px] text-muted">{p.note}</p>
              <div className="mt-2 flex flex-wrap gap-1">{p.skills.map((s) => <Badge key={s}>{s}</Badge>)}</div>
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<BadgeCheck />} title="Assessment results" />
          <CardBody>
            {d.assessments.length === 0 ? <p className="text-[13px] text-muted">No assessments completed yet.</p> : (
              <ul className="divide-y text-[13px]">{d.assessments.map((a, i) => <li key={i} className="flex items-start justify-between gap-3 py-2"><span className="min-w-0"><span className="block text-[11px] uppercase tracking-wider text-subtle">{a.kind}{a.date ? ` · ${a.date}` : ""}</span>{a.title}</span><span className="tabular shrink-0 font-medium">{a.result}</span></li>)}</ul>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Award />} title="Certifications" />
          <CardBody>
            {d.certifications.length === 0 ? <p className="text-[13px] text-muted">No certifications added.</p> : (
              <ul className="space-y-2.5 text-[13px]">{d.certifications.map((c) => <li key={c.name} className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block font-medium">{c.url ? <a href={c.url} target="_blank" rel="noopener noreferrer nofollow" className="hover:underline">{c.name}</a> : c.name}</span><span className="text-[12px] text-subtle">{c.issuer || "Issuer not given"} · {c.method}</span>{c.flag && <span className="mt-0.5 block text-[12px] text-warn">⚑ {c.flag}</span>}</span><Badge tone={CERT_STATUS[c.status].tone}>{CERT_STATUS[c.status].label}</Badge></li>)}</ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<TriangleAlert />} title="Unverified claims" subtitle="Self-reported — treat as unconfirmed." />
          <CardBody>{d.unverified.length === 0 ? <p className="text-[13px] text-muted">None for this role.</p> : <ul className="space-y-2 text-[13px]">{d.unverified.map((u) => <li key={u.skill}><span className="font-medium">{u.skill}</span><span className="block text-[12.5px] text-muted">{u.why}</span></li>)}</ul>}</CardBody>
        </Card>
        <Card>
          <CardHeader icon={<Target />} title="Remaining gaps" />
          <CardBody>{d.gaps.length === 0 ? <p className="text-[13px] text-muted">No gaps against this job.</p> : <ul className="space-y-2 text-[13px]">{d.gaps.map((g) => <li key={g.skill + g.kind}><span className="font-medium">{g.skill}</span> <span className={cn("ml-1 text-[11.5px] font-medium", GAP_META[g.kind].tone)}>· {GAP_META[g.kind].label}</span><span className="block text-[12.5px] text-muted">{g.why}</span></li>)}</ul>}</CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader icon={<HelpCircle />} title="Recommended interview questions" subtitle="Aimed at what the evidence can't settle on its own." />
        <CardBody>
          <ol className="space-y-3 text-[13.5px]">{d.interviewQuestions.map((q, i) => <li key={i} className="flex gap-3"><span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-[12px] font-semibold">{i + 1}</span><span><span className="block">{q.q}</span><span className="text-[12px] text-subtle">{q.skill} · {q.why}</span></span></li>)}</ol>
        </CardBody>
      </Card>

      <p className="text-center text-[11.5px] text-subtle">
        {publicView ? "Shared by the candidate with explicit consent. They can revoke this link at any time. " : ""}
        Verified = confirmed by an issuer, a passed work simulation or a verified mission · Defended = answered project-specific questions well · Evidence-backed = repository/portfolio evidence · Self-reported = resume only.
        {d.privacy.includesPrivateRepos ? " Includes private repositories by the candidate's choice." : " Private repositories are excluded."}
      </p>
    </div>
  );
}
