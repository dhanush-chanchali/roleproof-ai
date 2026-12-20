import Link from "next/link";
import { ArrowRight, FileText, MessageSquareText, RefreshCcw, Target } from "lucide-react";
import type { DefenseQuestion, MatchResult, Mission } from "@/lib/schemas";
import type { Workspace } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { LEVEL_META } from "@/lib/levels";

export function nextBestAction(w: Workspace, match: MatchResult) {
  const run = w.run!;
  const req = (skill: string) => match.requirements.find((r) => r.skill === skill);
  const weight = (skill: string) => req(skill)?.weight ?? 0;
  const openQ: DefenseQuestion | undefined = run.defense.filter((q) => !w.progress.defended[q.skill]).sort((a, b) => weight(b.skill) - weight(a.skill))[0];
  const openM: Mission | undefined = run.strategy.missions.filter((m) => w.missions[m.id]?.status !== "verified").sort((a, b) => weight(b.skill) - weight(a.skill))[0];
  const pendingRewrites = run.strategy.improvements.filter((i) => (w.improvements[i.id]?.status ?? "pending") === "pending").length;
  const evidenceChanged = Object.keys(w.progress.defended).length + Object.keys(w.progress.verified).length > 0 && (w.lastAssessed?.readiness ?? 0) !== match.readiness;
  if (evidenceChanged) return { icon: RefreshCcw, title: "Reassess your readiness", body: "You've added new evidence since the last assessment. See how far it moved you.", href: "#reassess", cta: "Reassess" };
  // A "gap" is a requirement that isn't met yet — never a skill the candidate already proved.
  const gapM = run.strategy.missions
    .filter((m) => w.missions[m.id]?.status !== "verified" && req(m.skill) && req(m.skill)!.status !== "met")
    .sort((a, b) => weight(b.skill) - weight(a.skill))[0];
  if (gapM && req(gapM.skill)!.type === "must-have") return { icon: Target, title: `Close your biggest gap: ${gapM.skill}`, body: `“${gapM.title}” takes about ${gapM.estimatedHours}h and verifies a must-have skill.`, href: "/plan", cta: "Open mission" };
  if (openQ) return { icon: MessageSquareText, title: `Defend ${openQ.skill}`, body: `Answer one question about ${openQ.project} to move ${openQ.skill} to Defended.`, href: "/defense", cta: "Answer now" };
  if (openM) {
    const lvl = req(openM.skill)?.level;
    const move = lvl && lvl !== "VERIFIED" ? `moves ${openM.skill} from ${LEVEL_META[lvl].label} to Verified` : `verifies ${openM.skill}`;
    return { icon: Target, title: `Complete: ${openM.title}`, body: `About ${openM.estimatedHours}h · ${move}.`, href: "/plan", cta: "Open mission" };
  }
  if (pendingRewrites) return { icon: FileText, title: "Review your resume rewrites", body: `${pendingRewrites} evidence-backed suggestions are waiting.`, href: "/resume", cta: "Open Resume Studio" };
  return { icon: RefreshCcw, title: "You're in great shape", body: "Reassess and share your passport with recruiters.", href: "/passport", cta: "Open passport" };
}

export function NextActionCard({ w, match }: { w: Workspace; match: MatchResult }) {
  const a = nextBestAction(w, match);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-surface p-5 shadow-glow">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-accent/15 blur-3xl" />
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-text">Next best action</p>
      <div className="mt-3 flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-fg"><a.icon className="size-5" /></div>
        <div>
          <p className="text-h3">{a.title}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">{a.body}</p>
        </div>
      </div>
      <Button asChild className="mt-4 w-full">
        <Link href={a.href}>{a.cta} <ArrowRight /></Link>
      </Button>
    </div>
  );
}
