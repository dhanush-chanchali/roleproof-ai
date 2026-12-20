import Link from "next/link";
import { Fragment } from "react";
import type { ChatSource } from "@/lib/career";

/** Minimal, safe renderer for mentor answers: paragraphs, "- " bullets, **bold**, `code` and [n] citations. No HTML injection. */
function inline(text: string, sources: ChatSource[], key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\d+\])/g).filter(Boolean);
  return parts.map((p, i) => {
    const k = `${key}-${i}`;
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={k} className="font-semibold">{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={k} className="rounded bg-surface-2 px-1 py-px font-mono text-[12px]">{p.slice(1, -1)}</code>;
    const m = p.match(/^\[(\d+)\]$/);
    if (m) {
      const s = sources.find((x) => x.n === Number(m[1]));
      if (!s) return <Fragment key={k}>{p}</Fragment>;
      const chip = <span className="mx-0.5 inline-grid h-4 min-w-4 place-items-center rounded bg-accent/15 px-1 align-[1px] text-[10px] font-semibold text-accent-text">{s.n}</span>;
      return s.href ? (s.href.startsWith("/") ? <Link key={k} href={s.href} title={s.title}>{chip}</Link> : <a key={k} href={s.href} target="_blank" rel="noopener noreferrer" title={s.title}>{chip}</a>) : <span key={k} title={s.title}>{chip}</span>;
    }
    return <Fragment key={k}>{p}</Fragment>;
  });
}

export function RichText({ text, sources = [] }: { text: string; sources?: ChatSource[] }) {
  const blocks: { type: "p" | "ul"; lines: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      blocks.push({ type: "p", lines: [] });
      continue;
    }
    const isLi = /^\s*[-•*]\s+/.test(line);
    const last = blocks[blocks.length - 1];
    if (isLi) {
      if (last?.type === "ul") last.lines.push(line.replace(/^\s*[-•*]\s+/, ""));
      else blocks.push({ type: "ul", lines: [line.replace(/^\s*[-•*]\s+/, "")] });
    } else if (last?.type === "p" && last.lines.length) last.lines.push(line);
    else blocks.push({ type: "p", lines: [line] });
  }
  return (
    <div className="space-y-2.5">
      {blocks.filter((b) => b.lines.length).map((b, i) =>
        b.type === "ul" ? (
          <ul key={i} className="space-y-1.5">{b.lines.map((l, j) => <li key={j} className="flex gap-2"><span className="mt-[9px] size-1 shrink-0 rounded-full bg-accent" /><span>{inline(l, sources, `${i}-${j}`)}</span></li>)}</ul>
        ) : (
          <p key={i}>{inline(b.lines.join(" "), sources, String(i))}</p>
        ),
      )}
    </div>
  );
}
