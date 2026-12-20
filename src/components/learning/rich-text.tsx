import { Fragment } from "react";
import { cn } from "@/lib/utils";

const codeCls = "rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[0.88em] text-fg ring-1 ring-inset ring-border";

/** Renders text where `backticks` mark inline code. */
export function InlineText({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.length > 2 && p.startsWith("`") && p.endsWith("`") ? (
          <code key={i} className={codeCls}>{p.slice(1, -1)}</code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </span>
  );
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Split a search query into lowercase terms (min 1 char, deduped). */
export function queryTerms(q: string): string[] {
  return Array.from(new Set(q.toLowerCase().split(/\s+/).map((t) => t.trim()).filter(Boolean)));
}

/** Wraps every occurrence of any term in <mark>. */
export function Highlight({ text, terms, className }: { text: string; terms: string[]; className?: string }) {
  if (!terms.length) return <span className={className}>{text}</span>;
  const re = new RegExp(`(${terms.map(esc).sort((a, b) => b.length - a.length).join("|")})`, "gi");
  const parts = text.split(re);
  return (
    <span className={className}>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <mark key={i} className={cn("rounded-sm bg-warn/30 px-0.5 text-inherit")}>{p}</mark>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </span>
  );
}
