"use client";
import { BookOpen, Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { title: string; meta: string; reason: string; skill: string; read: boolean; onToggle: () => void };

/** A Techsnap learning pick. Reading is tracked, but never counts as proof — only missions and defenses do. */
export function ArticleCard({ title, meta, reason, skill, read, onToggle }: Props) {
  return (
    <div className={cn("flex flex-col rounded-2xl border bg-surface p-5 shadow-card transition-colors", read && "border-lvl-verified/30 bg-lvl-verified/[0.04]")}>
      <div className="flex items-center gap-2 text-[11.5px] text-subtle">
        <BookOpen className="size-3.5" /> {meta}
      </div>
      <p className="mt-3 text-[14.5px] font-semibold leading-snug">{title}</p>
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-muted">{reason}</p>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-[12.5px] font-medium text-accent-text">For {skill}</span>
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={read}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            read ? "border-lvl-verified/40 text-lvl-verified" : "text-muted hover:border-fg/25 hover:text-fg",
          )}
        >
          {read ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
          {read ? "Read" : "Mark as read"}
        </button>
      </div>
    </div>
  );
}
