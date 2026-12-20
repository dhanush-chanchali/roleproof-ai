"use client";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import type { Level } from "@/lib/schemas";
import { LEVEL_META } from "@/lib/levels";
import { LevelBadge } from "./badge";
import { cn } from "@/lib/utils";

/** Celebratory level-up: old badge → new badge with a burst. */
export function LevelUpgrade({ skill, from, to }: { skill: string; from: Level; to: Level }) {
  const m = LEVEL_META[to];
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("relative flex flex-wrap items-center gap-3 overflow-hidden rounded-xl border p-3.5", m.bg, m.ring.replace("ring-", "border-"))}>
      <motion.div className={cn("absolute inset-0", m.bg)} initial={{ scale: 0, opacity: 0.8, borderRadius: "100%" }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 1.1, ease: "easeOut" }} />
      <Sparkles className={cn("size-4", m.text)} />
      <span className="text-[13.5px] font-semibold">{skill}</span>
      <motion.span initial={{ opacity: 1 }} animate={{ opacity: 0.55 }} transition={{ delay: 0.5 }}>
        <LevelBadge level={from} />
      </motion.span>
      <motion.span initial={{ x: -6, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.35 }}>
        <ArrowRight className="size-4 text-subtle" />
      </motion.span>
      <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: [0.4, 1.18, 1], opacity: 1 }} transition={{ delay: 0.55, duration: 0.55 }}>
        <LevelBadge level={to} size="md" className="shadow-[0_0_24px_-4px_currentColor]" />
      </motion.span>
      <span className="ml-auto text-[12px] text-muted">Level up — your evidence graph is updated.</span>
    </motion.div>
  );
}
