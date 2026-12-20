"use client";
import { motion } from "framer-motion";
import { ArrowRight, NotebookTabs, Search, SearchX, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { CheatItemRow, CheatSheetView, itemMatches } from "@/components/learning/cheat-sheet-view";
import { Highlight, queryTerms } from "@/components/learning/rich-text";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, Notice } from "@/components/ui/states";
import { PageSkeleton } from "@/components/ui/skeleton";
import { CHEATSHEETS } from "@/data/cheatsheets";
import type { CheatSheet } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type Category = CheatSheet["category"];
const CATEGORIES = Array.from(new Set(CHEATSHEETS.map((c) => c.category))) as Category[];
const itemCount = (s: CheatSheet) => s.sections.reduce((n, x) => n + x.items.length, 0);

function CheatInner() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const sheetId = sp.get("sheet");
  const sheet = sheetId ? CHEATSHEETS.find((c) => c.id === sheetId) ?? null : null;
  const [q, setQ] = useState(() => sp.get("q") ?? "");
  const [cat, setCat] = useState<Category | "all">("all");
  const terms = useMemo(() => queryTerms(q), [q]);

  const open = (id: string | null) => {
    router.replace(id ? `${pathname}?sheet=${encodeURIComponent(id)}` : pathname, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sheets = useMemo(() => CHEATSHEETS.filter((s) => cat === "all" || s.category === cat), [cat]);
  const results = useMemo(
    () =>
      terms.length
        ? sheets
            .map((s) => ({ sheet: s, items: s.sections.flatMap((sec) => sec.items.filter((it) => itemMatches(it, terms)).map((it) => ({ it, section: sec.title }))) }))
            .filter((r) => r.items.length > 0)
        : [],
    [sheets, terms],
  );
  const hits = results.reduce((n, r) => n + r.items.length, 0);

  return (
    <div className="container pb-10">
      <PageHeader eyebrow="Cheat Sheets" title="Searchable quick references" description="Syntax, commands and concepts you reach for daily — with copy-ready code. Search across every sheet at once." />

      <div className="mb-6 space-y-3">
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search commands, functions, concepts… e.g. join, useEffect, rebase" aria-label="Search cheat sheets" className="pl-10 pr-10" />
          {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"><X className="size-4" /></button>}
        </div>
        {!sheet && (
          <div className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by category">
            {(["all", ...CATEGORIES] as const).map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors", cat === c ? "border-accent/50 bg-accent/12 text-accent-text" : "bg-surface text-muted hover:text-fg")}>
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        )}
      </div>

      {sheetId && !sheet && (
        <Notice tone="warn" className="mb-5">
          That cheat sheet doesn&apos;t exist. <button type="button" onClick={() => open(null)} className="font-medium text-accent-text hover:underline">Browse all sheets</button>
        </Notice>
      )}

      {sheet ? (
        <CheatSheetView sheet={sheet} terms={terms} onBack={() => open(null)} onClearSearch={() => setQ("")} />
      ) : terms.length ? (
        results.length === 0 ? (
          <EmptyState icon={<SearchX />} title="No matches" body={`Nothing in ${cat === "all" ? "any sheet" : `the ${cat} sheets`} matches “${q.trim()}”.`} action={{ label: cat === "all" ? "Clear search" : "Search all categories", onClick: () => (cat === "all" ? setQ("") : setCat("all")) }} />
        ) : (
          <div className="space-y-4">
            <p className="text-[13px] text-subtle" aria-live="polite">{hits} match{hits === 1 ? "" : "es"} in {results.length} sheet{results.length === 1 ? "" : "s"}</p>
            {results.map((r) => (
              <Card key={r.sheet.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3">
                  <div className="flex items-center gap-2"><h2 className="text-[15px] font-semibold">{r.sheet.title}</h2><Badge>{r.items.length} match{r.items.length === 1 ? "" : "es"}</Badge></div>
                  <Button size="sm" variant="ghost" onClick={() => open(r.sheet.id)}>Open sheet <ArrowRight /></Button>
                </div>
                <div className="divide-y px-5 py-3">
                  {r.items.slice(0, 4).map(({ it, section }, i) => (
                    <div key={`${section}-${i}`}>
                      <p className="pt-3 text-[11px] font-medium uppercase tracking-wider text-subtle first:pt-0">{section}</p>
                      <CheatItemRow item={it} terms={terms} />
                    </div>
                  ))}
                </div>
                {r.items.length > 4 && (
                  <div className="border-t px-5 py-2.5"><Button size="sm" variant="link" onClick={() => open(r.sheet.id)}>See all {r.items.length} matches in {r.sheet.title}</Button></div>
                )}
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {sheets.map((s, i) => (
            <motion.button
              key={s.id}
              type="button"
              onClick={() => open(s.id)}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 8) * 0.03 }}
              className="group flex flex-col rounded-2xl border bg-surface p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40"
            >
              <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-surface-2 text-muted ring-1 ring-inset ring-border"><NotebookTabs className="size-4" /></span><Badge tone="accent">{s.category}</Badge></div>
              <p className="mt-3 font-semibold"><Highlight text={s.title} terms={terms} /></p>
              <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{s.summary}</p>
              <p className="mt-auto flex items-center justify-between pt-3 text-[11.5px] text-subtle">
                <span>{s.sections.length} sections · {itemCount(s)} items</span>
                <ArrowRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              </p>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CheatSheetsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CheatInner />
    </Suspense>
  );
}
