"use client";
import { motion } from "framer-motion";
import { Award, BadgeCheck, Check, Copy, Download, Lock, MessageSquareText, Rocket, ShieldCheck, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Gate } from "@/components/shell/gate";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Github } from "@/components/ui/icons";
import { ShareCard } from "@/components/passport/share-card";
import { getSample } from "@/data/resumes";
import { ST_GIGS } from "@/data/techsnap";
import { rankGigs } from "@/lib/match";
import type { Level } from "@/lib/schemas";
import { LEVEL_META } from "@/lib/levels";
import { slug } from "@/lib/text";
import { cn } from "@/lib/utils";

const ORDER: Level[] = ["VERIFIED", "DEFENDED", "DEMONSTRATED", "CLAIMED"];

export default function PassportPage() {
  const card = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <Gate>
      {({ w, d }) => {
        const skills = d.graph.skills.filter((s) => s.explicit || s.hidden || s.requiredBy.length > 0);
        const hue = getSample(w.input.sampleId ?? "")?.avatarHue ?? 260;
        const url = `https://skillproof.techsnap.in/p/${slug(d.profile.name)}-${w.id.slice(-4)}`;
        const counts = Object.fromEntries(ORDER.map((l) => [l, skills.filter((s) => s.level === l).length])) as Record<Level, number>;
        const badges = [
          { icon: Github, title: "Proof on GitHub", body: "A repo demonstrates a skill", on: d.proof.items.some((i) => i.source === "github") },
          { icon: MessageSquareText, title: "First Defense", body: "Defended a skill in Q&A", on: Object.keys(w.progress.defended).length > 0 },
          { icon: Trophy, title: "Mission Accomplished", body: "Verified a skill mission", on: Object.keys(w.progress.verified).length > 0 },
          { icon: Award, title: "Techsnap Certified", body: "Quiz or certificate verified", on: d.proof.items.some((i) => i.source === "techsnap" && i.kind !== "article") },
          { icon: ShieldCheck, title: "Honest Resume", body: "Accepted evidence-backed rewrites", on: Object.values(w.improvements).some((i) => i.status === "accepted") },
          { icon: Rocket, title: "Apply-ready", body: "Fully proven for an st. Gig", on: rankGigs(d.graph, ST_GIGS).some((g) => g.applyReady) },
        ];
        const copy = async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            toast.success("Link copied", { description: url });
            setTimeout(() => setCopied(false), 1800);
          } catch {
            toast.error("Couldn't copy — select the link and copy it manually.");
          }
        };
        const download = async () => {
          if (!card.current) return;
          setBusy(true);
          try {
            const { toPng } = await import("html-to-image");
            const dataUrl = await toPng(card.current, { pixelRatio: 2, cacheBust: true });
            const a = document.createElement("a");
            a.href = dataUrl;
            a.download = `${slug(d.profile.name)}-skillproof-passport.png`;
            a.click();
            toast.success("Share card downloaded");
          } catch {
            toast.error("Couldn't create the image. Try again.");
          } finally {
            setBusy(false);
          }
        };
        return (
          <div className="container pb-10 pt-10">
            <Card className="relative overflow-hidden p-6 md:p-8">
              <div className="pointer-events-none absolute inset-0 glow-accent opacity-70" />
              <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
                <div className="grid size-20 shrink-0 place-items-center rounded-3xl text-2xl font-semibold text-white shadow-lift" style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${hue + 40} 70% 40%))` }}>
                  {d.profile.name.split(" ").map((x) => x[0]).join("").slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Living Skill Passport</p>
                  <h1 className="mt-1 text-h1">{d.profile.name}</h1>
                  <p className="mt-1 text-[14px] text-muted">{d.profile.headline || "Candidate"} · Targeting {d.job.role}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {ORDER.map((l) => (
                      <span key={l} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium ring-1 ring-inset", LEVEL_META[l].bg, LEVEL_META[l].text, LEVEL_META[l].ring)}>
                        <span className="tabular font-semibold">{counts[l]}</span> {LEVEL_META[l].label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-start gap-1 md:items-end">
                  <p className="tabular text-5xl font-semibold tracking-tight">{counts.VERIFIED}</p>
                  <p className="text-[12.5px] text-muted">verified skills · readiness {d.match.readiness}%</p>
                </div>
              </div>
            </Card>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-5">
                {ORDER.map((l) => {
                  const list = skills.filter((s) => s.level === l);
                  if (!list.length) return null;
                  const m = LEVEL_META[l];
                  return (
                    <Card key={l}>
                      <CardHeader title={<span className="flex items-center gap-2"><span className={cn("size-2.5 rounded-full", m.dot)} />{m.label} · {list.length}</span>} subtitle={m.short} />
                      <div className="grid gap-2 p-5 sm:grid-cols-2">
                        {list.map((s, i) => {
                          const labels = Array.from(new Set(s.sources.map((x) => x.label))).slice(0, 3);
                          return (
                            <motion.div key={s.skill} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }} className="rounded-xl border bg-bg/40 p-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-[13.5px] font-medium">{s.skill}</span>
                                <span className="tabular text-[11.5px] text-subtle">{s.confidence}</span>
                              </div>
                              <p className="mt-1 truncate text-[11.5px] text-muted">{labels.join(" · ")}</p>
                            </motion.div>
                          );
                        })}
                      </div>
                    </Card>
                  );
                })}
              </div>
              <div className="space-y-5 lg:sticky lg:top-24 lg:self-start">
                <Card className="p-5">
                  <p className="text-h3">Share passport</p>
                  <p className="mt-1 text-[13px] text-muted">A card recruiters can trust — every skill on it links to proof.</p>
                  <div className="mt-4"><ShareCard ref={card} name={d.profile.name} role={d.job.role} readiness={d.match.readiness} skills={d.graph.skills} hue={hue} /></div>
                  <div className="mt-4 flex items-center gap-2 rounded-xl border bg-surface-2/50 p-1.5 pl-3">
                    <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-muted">{url}</span>
                    <Button size="sm" variant="secondary" onClick={copy}>{copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}</Button>
                  </div>
                  <Button className="mt-2 w-full" onClick={download} loading={busy}><Download /> Download share card</Button>
                </Card>
                <Card className="p-5">
                  <p className="text-h3">Badges</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {badges.map((b) => (
                      <div key={b.title} className={cn("rounded-xl border p-3", b.on ? "border-accent/30 bg-accent/[0.05]" : "opacity-55")}>
                        <div className="flex items-center justify-between">
                          <b.icon className={cn("size-4", b.on ? "text-accent-text" : "text-subtle")} />
                          {b.on ? <BadgeCheck className="size-3.5 text-lvl-verified" /> : <Lock className="size-3.5 text-subtle" />}
                        </div>
                        <p className="mt-2 text-[12.5px] font-semibold">{b.title}</p>
                        <p className="text-[11.5px] text-subtle">{b.body}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        );
      }}
    </Gate>
  );
}
