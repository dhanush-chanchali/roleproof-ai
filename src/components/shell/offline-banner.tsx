"use client";
import { CloudOff, FlaskConical } from "lucide-react";
import { useActive, useStore } from "@/lib/store";
import { useHydrated } from "@/lib/hooks";

export function OfflineBanner() {
  const h = useHydrated();
  const w = useActive();
  const demo = useStore((s) => s.demoMode);
  if (!h) return null;
  if (demo)
    return (
      <div className="border-b border-accent/20 bg-accent/[0.06]">
        <div className="flex h-8 px-4 sm:px-6 items-center gap-2 text-[12px] text-muted">
          <FlaskConical className="size-3.5 text-accent-text" /> Demo mode — cached results, no network calls.
        </div>
      </div>
    );
  if (w?.run && w.input.sampleId)
    return (
      <div className="border-b bg-surface-2/50">
        <div className="flex h-8 px-4 sm:px-6 items-center gap-2 text-[12px] text-subtle">
          <FlaskConical className="size-3.5" /> Sample workspace — precomputed agent outputs.
        </div>
      </div>
    );
  if (w?.run?.offline)
    return (
      <div className="border-b bg-surface-2/50">
        <div className="flex h-8 px-4 sm:px-6 items-center gap-2 text-[12px] text-subtle">
          <CloudOff className="size-3.5" /> Running on offline analyzer.
        </div>
      </div>
    );
  return null;
}
