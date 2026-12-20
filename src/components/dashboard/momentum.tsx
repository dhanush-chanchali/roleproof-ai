"use client";
import { Award, Flame, Sparkles } from "lucide-react";
import { useMemo } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Tip } from "@/components/ui/tooltip";
import { badges, streakInfo, xpInfo } from "@/lib/gamification";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TONE = { gold: "from-accent/30 to-accent/5 text-accent-text ring-accent/40", blue: "from-lvl-demonstrated/30 to-lvl-demonstrated/5 text-lvl-demonstrated ring-lvl-demonstrated/40", purple: "from-lvl-defended/30 to-lvl-defended/5 text-lvl-defended ring-lvl-defended/40", green: "from-lvl-verified/30 to-lvl-verified/5 text-lvl-verified ring-lvl-verified/40" } as const;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Streak (meaningful activity only), XP level and badges with explicit criteria. */
export function Momentum() {
  const s = useStore();
  const { activity } = s;
  const streak = useMemo(() => streakInfo(activity), [activity]);
  const xp = useMemo(() => xpInfo(activity), [activity]);
  const list = useMemo(() => badges({ ...s, workspaces: s.workspaces }), [s]);
  const earned = list.filter((b) => b.earned).length;
  const days = Array.from({ length: 21 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (20 - i));
    return { key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) };
  });
  return (
    <Card>
      <CardHeader icon={<Flame />} title="Momentum" subtitle="Streaks count days with a lesson, quiz, test, simulation, defense, mission, credential or application — opening the app doesn't count." />
      <div className="grid gap-6 px-5 pb-5 pt-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-4">
          <div className="flex items-end gap-6">
            <div><p className="flex items-center gap-1.5 text-[30px] font-semibold leading-none tracking-tight"><Flame className={cn("size-6", streak.current ? "text-accent" : "text-subtle")} /><span className="tabular">{streak.current}</span></p><p className="mt-1 text-[12px] text-subtle">day streak · best {streak.longest}</p></div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center justify-between text-[12px]"><span className="flex items-center gap-1 font-medium"><Sparkles className="size-3.5 text-accent-text" />Level {xp.level}</span><span className="tabular text-subtle">{xp.xp} XP</span></p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-gradient-to-r from-accent/70 to-accent transition-all" style={{ width: `${Math.round((xp.into / xp.span) * 100)}%` }} /></div>
              <p className="mt-1 text-[11px] text-subtle">{xp.span - xp.into} XP to level {xp.level + 1}</p>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-[repeat(21,minmax(0,1fr))] gap-1">
              {days.map((d) => (
                <Tip key={d.key} content={`${d.label}${streak.days.has(d.key) ? " · active" : ""}`}>
                  <span className={cn("aspect-square rounded-[4px]", streak.days.has(d.key) ? "bg-accent" : "bg-surface-2")} />
                </Tip>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-subtle">{streak.activeToday ? "You've been active today — streak safe." : streak.current ? "Do one meaningful activity today to keep your streak." : "Start a streak with a lesson, quiz or simulation."}</p>
          </div>
        </div>
        <div>
          <p className="mb-2 flex items-center justify-between text-[12.5px]"><span className="flex items-center gap-1.5 font-medium"><Award className="size-3.5" />Badges</span><span className="text-subtle">{earned}/{list.length} earned</span></p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-4 xl:grid-cols-6">
            {list.map((b) => (
              <Tip key={b.id} content={<span className="block max-w-[220px]"><b>{b.title}</b><br />{b.criteria}{!b.earned && b.progress > 0 ? ` (${Math.round(b.progress * 100)}%)` : ""}</span>}>
                <button type="button" aria-label={`${b.title}: ${b.earned ? "earned" : "not yet earned"}. ${b.criteria}`} className={cn("relative grid aspect-square place-items-center rounded-2xl text-center ring-1 ring-inset transition-transform hover:scale-105", b.earned ? cn("bg-gradient-to-br", TONE[b.tone]) : "bg-surface-2/50 text-subtle ring-border")}>
                  <Award className={cn("size-5", !b.earned && "opacity-40")} />
                  {!b.earned && b.progress > 0 && <span className="absolute inset-x-2 bottom-1.5 h-1 overflow-hidden rounded-full bg-border"><span className="block h-full bg-subtle" style={{ width: `${b.progress * 100}%` }} /></span>}
                </button>
              </Tip>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
