"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Check, FileText, MessageSquareText, Trophy } from "lucide-react";
import { Github } from "@/components/ui/icons";
import { useEffect, useState } from "react";
import { LEVELS, type Level } from "@/lib/schemas";
import { LEVEL_META } from "@/lib/levels";
import { LevelBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STEPS: { level: Level; icon: (p: { className?: string }) => React.ReactNode; src: string; quote: string; conf: number }[] = [
  { level: "CLAIMED", icon: FileText, src: "Resume", quote: "Frameworks & Libraries: React, Redux, Node.js", conf: 32 },
  { level: "DEMONSTRATED", icon: Github, src: "GitHub · udbhav-fest-site", quote: "React + Firebase Auth, protected registration pages", conf: 70 },
  { level: "DEFENDED", icon: MessageSquareText, src: "Defense · 4.5/5", quote: "“Protected pages are wrapped in a ProtectedRoute that…”", conf: 86 },
  { level: "VERIFIED", icon: Trophy, src: "Mission verified", quote: "Jest + RTL suite · 7 passing tests", conf: 97 },
];

export function HeroDemo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % (STEPS.length + 1)), 1700);
    return () => clearInterval(t);
  }, []);
  const idx = Math.min(i, STEPS.length - 1);
  const cur = STEPS[idx];
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[32px] bg-gradient-to-br from-lvl-demonstrated/20 via-lvl-defended/10 to-lvl-verified/20 blur-3xl" />
      <div className="relative rounded-3xl border bg-surface/90 p-5 shadow-lift backdrop-blur">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-[#61dafb]/10 text-lg ring-1 ring-inset ring-[#61dafb]/25">⚛</div>
            <div>
              <p className="text-[15px] font-semibold">React</p>
              <p className="text-[12px] text-subtle">Priya Sharma · Frontend Intern</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={cur.level} initial={{ opacity: 0, y: 6, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }}>
              <LevelBadge level={cur.level} size="md" />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-1.5">
          {LEVELS.map((l, k) => (
            <div key={l} className="space-y-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <motion.div className={cn("h-full rounded-full", LEVEL_META[l].dot)} initial={false} animate={{ width: k <= idx ? "100%" : "0%" }} transition={{ duration: 0.5, ease: "easeOut" }} />
              </div>
              <p className={cn("text-[10.5px] font-medium uppercase tracking-wider", k <= idx ? LEVEL_META[l].text : "text-subtle")}>{LEVEL_META[l].label}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 space-y-2">
          {STEPS.slice(0, idx + 1).map((s) => (
            <motion.div key={s.level} layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="flex items-start gap-3 rounded-xl border bg-bg/50 p-3">
              <div className={cn("grid size-7 shrink-0 place-items-center rounded-lg", LEVEL_META[s.level].bg, LEVEL_META[s.level].text)}>
                <s.icon className="size-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium text-muted">{s.src}</p>
                <p className="truncate text-[13px] text-fg">{s.quote}</p>
              </div>
              <Check className={cn("mt-1 size-3.5 shrink-0", LEVEL_META[s.level].text)} />
            </motion.div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between rounded-xl bg-surface-2/70 px-3.5 py-2.5">
          <span className="text-[12.5px] text-muted">Evidence confidence</span>
          <span className="tabular text-sm font-semibold">{cur.conf}/100</span>
        </div>
      </div>
    </div>
  );
}
