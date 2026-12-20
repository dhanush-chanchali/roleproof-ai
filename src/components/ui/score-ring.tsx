"use client";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function useCountUp(to: number, duration = 1.2) {
  const mv = useMotionValue(0);
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(mv, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to, duration, mv]);
  return v;
}

export function ScoreRing({ value, size = 168, stroke = 12, label, sublabel, color = "hsl(var(--accent))", className }: { value: number; size?: number; stroke?: number; label?: string; sublabel?: string; color?: string; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const mv = useMotionValue(0);
  const dash = useTransform(mv, (x) => `${(x / 100) * c} ${c}`);
  const n = useCountUp(value);
  useEffect(() => {
    const ctl = animate(mv, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] });
    return () => ctl.stop();
  }, [value, mv]);
  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--surface-2))" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" style={{ strokeDasharray: dash, filter: `drop-shadow(0 0 10px ${color.replace(")", " / 0.35)")})` }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="tabular text-[clamp(1.75rem,3vw,2.6rem)] font-semibold leading-none tracking-tight" style={{ fontSize: size * 0.24 }}>
            {n}
            {label === "%" ? <span className="text-[0.5em] text-muted">%</span> : null}
          </div>
          {sublabel && <div className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-subtle">{sublabel}</div>}
        </div>
      </div>
    </div>
  );
}
