import { forwardRef } from "react";
import type { SkillNode } from "@/lib/schemas";
import { LEVEL_META } from "@/lib/levels";
import { LogoMark } from "@/components/shell/logo";
import { cn } from "@/lib/utils";

export const ShareCard = forwardRef<HTMLDivElement, { name: string; role: string; readiness: number; skills: SkillNode[]; hue: number }>(function ShareCard({ name, role, readiness, skills, hue }, ref) {
  const top = skills.filter((s) => s.level !== "CLAIMED").slice(0, 8);
  const verified = skills.filter((s) => s.level === "VERIFIED").length;
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <div ref={ref} className="relative aspect-[1.91/1] w-full overflow-hidden rounded-2xl p-7 text-white" style={{ background: "radial-gradient(120% 120% at 100% 0%, #1b2a4a 0%, #0a1020 55%, #060912 100%)" }}>
      <div className="absolute -right-16 -top-16 size-64 rounded-full opacity-30 blur-3xl" style={{ background: "hsl(78 92% 62%)" }} />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center gap-2 text-[13px] font-semibold"><LogoMark className="size-6" /> RoleProof Skill Passport</div>
        <div className="mt-auto flex items-end justify-between gap-6">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <div className="grid size-12 place-items-center rounded-full text-base font-semibold" style={{ background: `linear-gradient(135deg, hsl(${hue} 70% 55%), hsl(${hue + 40} 70% 40%))` }}>{name.split(" ").map((x) => x[0]).join("").slice(0, 2)}</div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">{name}</p>
                <p className="text-[13px] text-white/60">Target: {role}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {top.map((s) => (
                <span key={s.skill} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[12px] ring-1 ring-inset ring-white/10">
                  <span className={cn("size-1.5 rounded-full", LEVEL_META[s.level].dot)} />{s.skill}
                </span>
              ))}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-center">
            <svg width="112" height="112" className="-rotate-90">
              <circle cx="56" cy="56" r={r} stroke="rgba(255,255,255,0.1)" strokeWidth="9" fill="none" />
              <circle cx="56" cy="56" r={r} stroke="hsl(78 92% 62%)" strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={`${(readiness / 100) * c} ${c}`} />
            </svg>
            <div className="-mt-[78px] mb-[38px] text-center"><p className="text-2xl font-semibold">{readiness}%</p><p className="text-[10px] uppercase tracking-widest text-white/50">ready</p></div>
            <p className="text-[12px] text-white/70">{verified} verified skill{verified === 1 ? "" : "s"}</p>
          </div>
        </div>
      </div>
    </div>
  );
});
