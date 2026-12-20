"use client";
import { motion } from "framer-motion";
import { BookOpen, CheckCircle2, Clock, Target } from "lucide-react";
import { useState } from "react";
import { Gate } from "@/components/shell/gate";
import { PageHeader } from "@/components/shell/page-header";
import { Badge, LevelBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import { MissionSheet } from "@/components/plan/mission-sheet";
import { ArticleCard } from "@/components/plan/article-card";
import { TECHSNAP_ARTICLES } from "@/data/techsnap";
import { useStore, type MissionStatus } from "@/lib/store";
import { cn } from "@/lib/utils";

const COLS: { key: MissionStatus; title: string; dot: string }[] = [
  { key: "todo", title: "To do", dot: "bg-lvl-claimed" },
  { key: "doing", title: "In progress", dot: "bg-accent" },
  { key: "submitted", title: "Submitted", dot: "bg-lvl-demonstrated" },
  { key: "verified", title: "Verified", dot: "bg-lvl-verified" },
];

export default function PlanPage() {
  const update = useStore((s) => s.update);
  const logActivity = useStore((s) => s.log);
  const demo = useStore((s) => s.demoMode);
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <Gate>
      {({ w, d }) => {
        const { missions, learning } = w.run!.strategy;
        const open = missions.find((m) => m.id === openId) ?? null;
        const done = missions.filter((m) => w.missions[m.id]?.status === "verified").length;
        return (
          <div className="container pb-10">
            <PageHeader
              eyebrow="Career plan"
              title="Small missions. Real proof."
              description={`Each mission closes one gap for ${d.job.role} and verifies a skill when your submission meets its acceptance criteria.`}
              actions={<Badge tone="success" className="px-3 py-1 text-[12.5px]"><CheckCircle2 /> {done} of {missions.length} verified</Badge>}
            />
            {missions.length === 0 ? (
              <EmptyState icon={<Target />} title="No gaps to close" body="You meet every requirement with evidence. Reassess on the dashboard." action={{ label: "Open dashboard", href: "/dashboard" }} />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {COLS.map((c) => {
                  const items = missions.filter((m) => (w.missions[m.id]?.status ?? "todo") === c.key);
                  return (
                    <div key={c.key} className="rounded-2xl border bg-surface-2/30 p-3">
                      <div className="mb-3 flex items-center gap-2 px-1">
                        <span className={cn("size-2 rounded-full", c.dot)} />
                        <p className="text-[13px] font-semibold">{c.title}</p>
                        <span className="tabular ml-auto text-[12px] text-subtle">{items.length}</span>
                      </div>
                      <div className="min-h-[120px] space-y-2.5">
                        {items.map((m) => {
                          const lvl = d.graph.skills.find((s) => s.skill === m.skill)?.level;
                          const req = d.match.requirements.find((r) => r.skill === m.skill);
                          return (
                            <motion.button layout layoutId={m.id} key={m.id} onClick={() => setOpenId(m.id)} className="w-full rounded-xl border bg-surface p-3.5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-fg/20">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[12px] font-medium text-accent-text">{m.skill}</span>
                                {lvl ? <LevelBadge level={lvl} /> : <Badge tone="danger">Missing</Badge>}
                              </div>
                              <p className="mt-2 text-[13.5px] font-medium leading-snug">{m.title}</p>
                              <div className="mt-3 flex items-center gap-3 text-[11.5px] text-subtle">
                                <span className="flex items-center gap-1"><Clock className="size-3" />{m.estimatedHours}h</span>
                                <span>{m.acceptanceCriteria.length} criteria</span>
                                {req && <span className="ml-auto">{req.type === "must-have" ? "Must-have" : "Nice-to-have"}</span>}
                              </div>
                            </motion.button>
                          );
                        })}
                        {items.length === 0 && <p className="px-1 pt-6 text-center text-[12px] text-subtle">Nothing here</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mb-5 mt-14 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-h2">Techsnap learning picks</h2>
                <p className="mt-1 text-[13.5px] text-muted">Chosen for your gaps — read before the matching mission.</p>
              </div>
            </div>
            {learning.length === 0 ? (
              <EmptyState icon={<BookOpen />} title="No reads needed" body="Nothing in the Techsnap catalog matches your remaining gaps." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {learning.map((l) => {
                  const a = TECHSNAP_ARTICLES.find((x) => x.id === l.articleId);
                  if (!a) return null;
                  return (
                    <ArticleCard
                      key={l.articleId}
                      title={a.title}
                      meta={`Techsnap · ${a.level} · ${a.readTime} min`}
                      reason={l.reason}
                      skill={l.skill}
                      read={!!w.readArticles?.[a.id]}
                      onToggle={() =>
                        update(w.id, (x) => {
                          const next = { ...(x.readArticles ?? {}) };
                          if (next[a.id]) delete next[a.id];
                          else next[a.id] = new Date().toISOString();
                          return { ...x, readArticles: next };
                        })
                      }
                    />
                  );
                })}
              </div>
            )}

            <MissionSheet
              m={open}
              st={open ? w.missions[open.id] : undefined}
              level={open ? d.graph.skills.find((s) => s.skill === open.skill)?.level ?? null : null}
              open={!!open}
              onOpenChange={(o) => !o && setOpenId(null)}
              demoMode={demo || !!w.input.sampleId}
              showSample={demo || !!w.input.sampleId}
              githubUser={w.input.githubUser}
              onChange={(st, verified) => {
                if (!open) return;
                if (verified) logActivity("mission", `Verified mission: ${open.title}`, `mis:${w.id}:${open.id}`);
                update(w.id, (x) => {
                  const ver = { ...x.progress.verified };
                  if (verified) ver[open.skill] = { missionId: open.id, repo: st.repo ?? "" };
                  return { ...x, missions: { ...x.missions, [open.id]: st }, progress: { ...x.progress, verified: ver } };
                });
              }}
            />
          </div>
        );
      }}
    </Gate>
  );
}
