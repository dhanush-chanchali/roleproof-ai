"use client";
import { useRef } from "react";
import { cn } from "@/lib/utils";

/** Lightweight code editor: line numbers, Tab indents, monospace. */
export function CodeEditor({ value, onChange, language, className, minRows = 16, readOnly }: { value: string; onChange?: (v: string) => void; language?: string; className?: string; minRows?: number; readOnly?: boolean }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const lines = Math.max(minRows, value.split("\n").length);
  return (
    <div className={cn("relative flex overflow-hidden rounded-xl border bg-[hsl(226_50%_4%)] font-mono text-[12.5px] leading-[1.6] text-[hsl(220_30%_88%)]", className)}>
      <div ref={gutter} aria-hidden className="select-none overflow-hidden border-r border-white/5 px-3 py-3 text-right text-white/25">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <textarea
        ref={ta}
        value={value}
        readOnly={readOnly}
        spellCheck={false}
        aria-label={`${language ?? "code"} editor`}
        onScroll={(e) => gutter.current && (gutter.current.scrollTop = e.currentTarget.scrollTop)}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Tab" || readOnly) return;
          e.preventDefault();
          const el = e.currentTarget;
          const { selectionStart: s, selectionEnd: en } = el;
          const next = `${value.slice(0, s)}  ${value.slice(en)}`;
          onChange?.(next);
          requestAnimationFrame(() => el.setSelectionRange(s + 2, s + 2));
        }}
        rows={lines}
        className="scrollbar-thin min-h-full flex-1 resize-none bg-transparent px-3 py-3 outline-none"
        style={{ tabSize: 2 }}
      />
      {language && <span className="pointer-events-none absolute right-2 top-2 rounded bg-white/5 px-1.5 py-0.5 text-[10.5px] uppercase tracking-wider text-white/40">{language}</span>}
    </div>
  );
}
