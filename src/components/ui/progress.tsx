"use client";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
export function Progress({ value, className, barClassName }: { value: number; className?: string; barClassName?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-2", className)}>
      <motion.div className={cn("h-full rounded-full bg-accent", barClassName)} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ type: "spring", stiffness: 60, damping: 18 }} />
    </div>
  );
}
