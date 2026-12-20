"use client";
import { ChevronDown, History } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import type { TestAttempt } from "@/lib/career";
import { LEARN_PASS } from "@/lib/evidence";
import { fmtClock } from "@/lib/learning/mock-tests";
import { cn, timeAgo } from "@/lib/utils";

const MODE_LABEL: Record<TestAttempt["mode"], string> = { topic: "Topic", role: "Role", company: "Company practice", aptitude: "Aptitude" };

export function TestHistory({ tests }: { tests: TestAttempt[] }) {
  const [all, setAll] = useState(false);
  if (tests.length === 0) return <EmptyState icon={<History />} title="No tests taken yet" body="Your attempts appear here with sub-topic breakdowns so you can track progress over time." />;
  const avg = Math.round(tests.reduce((s, t) => s + (t.total ? t.correct / t.total : 0), 0) / tests.length * 100);
  const list = all ? tests : tests.slice(0, 8);
  return (
    <Card>
      <CardHeader icon={<History />} title="Your test history" subtitle={`${tests.length} attempt${tests.length === 1 ? "" : "s"} · average ${avg}%`} />
      <ul className="mt-3 divide-y">
        {list.map((t) => {
          const pct = t.total ? Math.round((t.correct / t.total) * 100) : 0;
          const subs = Object.entries(t.bySubtopic).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);
          return (
            <li key={t.id}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 hover:bg-surface-2/40">
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium">{t.title}</span>
                    <span className="text-[12px] text-subtle">{MODE_LABEL[t.mode]} · {t.total} Qs · {fmtClock(t.durationS)} · {timeAgo(t.at)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <Badge tone={pct >= LEARN_PASS ? "success" : pct >= 50 ? "warn" : "danger"}>{t.correct}/{t.total} · {pct}%</Badge>
                    <ChevronDown className="size-4 text-subtle transition-transform group-open:rotate-180" />
                  </span>
                </summary>
                <div className="flex flex-wrap gap-1.5 px-5 pb-4">
                  {subs.map(([name, s]) => (
                    <span key={name} className={cn("rounded-md px-2 py-0.5 text-[11.5px] ring-1 ring-inset", s.correct / s.total >= LEARN_PASS / 100 ? "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/25" : "bg-warn/10 text-warn ring-warn/25")}>
                      {name} {s.correct}/{s.total}
                    </span>
                  ))}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      {tests.length > 8 && (
        <div className="border-t px-5 py-2.5 text-center">
          <Button variant="ghost" size="sm" onClick={() => setAll((v) => !v)}>{all ? "Show fewer" : `Show all ${tests.length}`}</Button>
        </div>
      )}
    </Card>
  );
}
