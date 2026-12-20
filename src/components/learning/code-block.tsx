"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Highlight } from "./rich-text";

export function CopyButton({ text, label = "Copy code", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(id);
  }, [done]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy", { description: "Your browser blocked clipboard access — select the text and copy it manually." });
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={label}
      title={label}
      className={cn("grid size-7 place-items-center rounded-md bg-white/5 text-white/60 transition-colors hover:bg-white/10 hover:text-white [&_svg]:size-3.5", className)}
    >
      {done ? <Check /> : <Copy />}
    </button>
  );
}

/** Dark, read-only code block with optional copy button and search highlighting. */
export function CodeBlock({ code, lang, terms = [], copy = true, className }: { code: string; lang?: string; terms?: string[]; copy?: boolean; className?: string }) {
  return (
    <div className={cn("group relative overflow-hidden rounded-xl border bg-[hsl(226_50%_4%)]", className)}>
      <div className="absolute right-2 top-2 flex items-center gap-1.5">
        {lang && <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10.5px] uppercase tracking-wider text-white/40">{lang}</span>}
        {copy && <CopyButton text={code} />}
      </div>
      <pre className="scrollbar-thin overflow-x-auto px-3.5 py-3 pr-24 font-mono text-[12.5px] leading-[1.6] text-[hsl(220_30%_88%)]">
        <code><Highlight text={code} terms={terms} /></code>
      </pre>
    </div>
  );
}
