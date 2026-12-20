import * as React from "react";
import { cn } from "@/lib/utils";
import type { Level } from "@/lib/schemas";
import { LEVEL_META } from "@/lib/levels";

export function Badge({ className, children, tone = "neutral" }: { className?: string; children: React.ReactNode; tone?: "neutral" | "accent" | "danger" | "warn" | "success" }) {
  const tones = {
    neutral: "bg-surface-2 text-muted ring-border",
    accent: "bg-accent/12 text-accent-text ring-accent/30",
    danger: "bg-danger/10 text-danger ring-danger/25",
    warn: "bg-warn/10 text-warn ring-warn/25",
    success: "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/25",
  };
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset [&_svg]:size-3", tones[tone], className)}>{children}</span>;
}

export function LevelBadge({ level, className, size = "sm" }: { level: Level; className?: string; size?: "sm" | "md" }) {
  const m = LEVEL_META[level];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium ring-1 ring-inset", m.bg, m.text, m.ring, size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs", className)}>
      <span className={cn("size-1.5 rounded-full", m.dot)} />
      {m.label}
    </span>
  );
}

export function SkillChip({ name, level, onClick, active, className }: { name: string; level?: Level; onClick?: () => void; active?: boolean; className?: string }) {
  const m = level ? LEVEL_META[level] : null;
  const Comp = onClick ? "button" : "span";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border bg-surface px-2.5 py-1 text-[13px] text-fg transition-colors",
        onClick && "hover:border-fg/20 hover:bg-surface-2",
        active && "border-accent/60 bg-accent/10",
        className,
      )}
    >
      {m && <span className={cn("size-1.5 rounded-full", m.dot)} />}
      {name}
    </Comp>
  );
}
