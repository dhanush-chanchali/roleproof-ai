"use client";
import { motion } from "framer-motion";
import { GraduationCap, Search, Sparkles, Target, X } from "lucide-react";
import { useMemo, useState } from "react";
import { CourseCard } from "@/components/learning/course-card";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, Notice } from "@/components/ui/states";
import { COURSES } from "@/data/courses";
import type { Course, CourseTrack } from "@/lib/content/types";
import { useHydrated, useWorkspace } from "@/lib/hooks";
import { courseStatus, lastTouched, lessonsDone } from "@/lib/learning/course";
import { coursesFor } from "@/lib/recommend";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const TRACKS = Array.from(new Set(COURSES.map((c) => c.track))) as CourseTrack[];

function matches(c: Course, q: string) {
  if (!q) return true;
  const hay = [c.title, c.summary, c.track, c.level, ...c.skills, ...c.modules.map((m) => m.title)].join(" ").toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((t) => hay.includes(t));
}

const fade = (i: number) => ({ initial: { opacity: 0, y: 8 }, animate: { opacity: 1, y: 0 }, transition: { delay: Math.min(i, 8) * 0.03 } });

export default function LearnPage() {
  const h = useHydrated();
  const ws = useWorkspace();
  const learning = useStore((s) => s.learning);
  const [track, setTrack] = useState<CourseTrack | "all">("all");
  const [q, setQ] = useState("");

  const recs = useMemo(() => {
    if (ws.state !== "ready") return [];
    const reqs = [...ws.d.match.requirements].filter((r) => r.status !== "met").sort((a, b) => b.weight - a.weight);
    const out = new Map<string, { course: Course; reason: string }>();
    for (const r of reqs) {
      for (const c of coursesFor(r.skill, 2)) {
        if (out.has(c.id) || learning[c.id]?.completedAt) continue;
        out.set(c.id, { course: c, reason: `Closes a ${r.status} requirement: ${r.skill}` });
      }
      if (out.size >= 3) break;
    }
    return Array.from(out.values()).slice(0, 3);
  }, [ws, learning]);

  const continuing = useMemo(
    () =>
      COURSES.filter((c) => courseStatus(c, learning[c.id]) === "in-progress")
        .sort((a, b) => lastTouched(learning[b.id]).localeCompare(lastTouched(learning[a.id])))
        .slice(0, 3),
    [learning],
  );

  const list = COURSES.filter((c) => (track === "all" || c.track === track) && matches(c, q.trim()));

  if (!h || ws.state === "loading") return <PageSkeleton />;
  const completed = COURSES.filter((c) => learning[c.id]?.completedAt).length;
  const lessons = COURSES.reduce((n, c) => n + lessonsDone(c, learning[c.id]), 0);

  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Free Courses"
        title="Learn the skills your target job asks for"
        description="Short, practical courses with lessons, worked examples, exercises and module quizzes — plus a live learning analysis that tells you what to revise next."
        actions={
          <div className="flex gap-2 text-[12.5px]">
            <span className="rounded-xl border bg-surface px-3 py-2"><b className="tabular">{completed}</b> <span className="text-subtle">completed</span></span>
            <span className="rounded-xl border bg-surface px-3 py-2"><b className="tabular">{lessons}</b> <span className="text-subtle">lessons done</span></span>
          </div>
        }
      />
      <Notice tone="accent" icon={<GraduationCap />} className="mb-6">
        Every course here is <b>original and free</b> — written for this app, no paywalls, no sign-up elsewhere. The external resources listed in each course are genuinely free official documentation and open materials.
      </Notice>

      {continuing.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-h3"><Sparkles className="size-4 text-accent-text" /> Continue learning</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {continuing.map((c, i) => (
              <motion.div key={c.id} {...fade(i)}><CourseCard course={c} progress={learning[c.id]} /></motion.div>
            ))}
          </div>
        </section>
      )}

      {ws.state === "ready" ? (
        recs.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-1 flex items-center gap-2 text-h3"><Target className="size-4 text-accent-text" /> Recommended for your target</h2>
            <p className="mb-3 text-[13px] text-muted">Picked from the gaps in your analysis for {ws.d.job.role}{ws.d.job.company ? ` at ${ws.d.job.company}` : ""}.</p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {recs.map((r, i) => (
                <motion.div key={r.course.id} {...fade(i)}><CourseCard course={r.course} progress={learning[r.course.id]} reason={r.reason} /></motion.div>
              ))}
            </div>
          </section>
        )
      ) : (
        <Notice className="mb-8">Run an analysis for a target job to get course recommendations that close your specific gaps.</Notice>
      )}

      <section>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-h3">All courses <span className="text-[13px] font-normal text-subtle">({list.length})</span></h2>
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses, skills, modules…" aria-label="Search courses" className="h-10 pl-9 pr-9" />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"><X className="size-3.5" /></button>
            )}
          </div>
        </div>
        <div className="scrollbar-thin -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter by track">
          {(["all", ...TRACKS] as const).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={track === t}
              onClick={() => setTrack(t)}
              className={cn("shrink-0 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors", track === t ? "border-accent/50 bg-accent/12 text-accent-text" : "bg-surface text-muted hover:text-fg")}
            >
              {t === "all" ? "All tracks" : t}
            </button>
          ))}
        </div>
        {list.length === 0 ? (
          <EmptyState icon={<Search />} title="No courses match" body="Try a different search term or track." action={{ label: "Clear filters", onClick: () => { setQ(""); setTrack("all"); } }} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((c, i) => (
              <motion.div key={c.id} {...fade(i)}><CourseCard course={c} progress={learning[c.id]} /></motion.div>
            ))}
          </div>
        )}
        {list.length > 0 && (track !== "all" || q) && (
          <div className="mt-4 text-center"><Button variant="ghost" size="sm" onClick={() => { setQ(""); setTrack("all"); }}>Show all courses</Button></div>
        )}
      </section>
    </div>
  );
}
