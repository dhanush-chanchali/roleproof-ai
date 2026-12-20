"use client";
import { ArrowLeft, Copy, SearchX } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import type { CheatItem, CheatSheet } from "@/lib/content/types";
import { CodeBlock } from "./code-block";
import { Highlight } from "./rich-text";

export const itemMatches = (it: CheatItem, terms: string[]) => {
  if (!terms.length) return true;
  const hay = `${it.label}\n${it.note}\n${it.code ?? ""}`.toLowerCase();
  return terms.every((t) => hay.includes(t));
};

export function CheatItemRow({ item, terms }: { item: CheatItem; terms: string[] }) {
  return (
    <div className="space-y-1.5 py-3 first:pt-0 last:pb-0">
      <p className="text-[13.5px] font-semibold"><Highlight text={item.label} terms={terms} /></p>
      {item.code && <CodeBlock code={item.code} terms={terms} />}
      <p className="text-[13px] leading-relaxed text-muted"><Highlight text={item.note} terms={terms} /></p>
    </div>
  );
}

export function CheatSheetView({ sheet, terms, onBack, onClearSearch }: { sheet: CheatSheet; terms: string[]; onBack: () => void; onClearSearch: () => void }) {
  const sections = sheet.sections.map((s) => ({ ...s, items: s.items.filter((it) => itemMatches(it, terms)) })).filter((s) => s.items.length > 0);
  const count = sections.reduce((n, s) => n + s.items.length, 0);
  const cmt = sheet.category === "SQL" ? "--" : ["Java", "JavaScript", "React", "Cloud"].includes(sheet.category) ? "//" : "#";
  const all = sheet.sections.flatMap((s) => s.items).filter((i) => i.code).map((i) => `${cmt} ${i.label}\n${i.code}`).join("\n\n");

  async function copyAll() {
    try {
      await navigator.clipboard.writeText(all);
      toast.success("All code snippets copied");
    } catch {
      toast.error("Couldn't copy", { description: "Your browser blocked clipboard access." });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" /> All cheat sheets</button>
        {all && <Button size="sm" variant="ghost" onClick={() => void copyAll()}><Copy /> Copy all snippets</Button>}
      </div>
      <div>
        <div className="flex flex-wrap items-center gap-2"><h2 className="text-h2">{sheet.title}</h2><Badge tone="accent">{sheet.category}</Badge></div>
        <p className="mt-1 text-[13.5px] text-muted">{sheet.summary}</p>
        {terms.length > 0 && <p className="mt-2 text-[12.5px] text-subtle">{count} matching item{count === 1 ? "" : "s"} · <button type="button" onClick={onClearSearch} className="text-accent-text hover:underline">clear search</button></p>}
      </div>
      {sections.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <SearchX className="size-6 text-subtle" />
          <p className="text-h3">No matches in this sheet</p>
          <Button size="sm" variant="secondary" onClick={onClearSearch}>Clear search</Button>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {sections.map((s) => (
            <Card key={s.title} className="h-fit">
              <div className="border-b px-5 py-3"><h3 className="text-[14px] font-semibold"><Highlight text={s.title} terms={terms} /></h3></div>
              <CardBody className="divide-y py-3">
                {s.items.map((it, i) => <CheatItemRow key={`${i}-${it.label}`} item={it} terms={terms} />)}
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
