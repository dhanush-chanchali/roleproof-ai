"use client";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Clock, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { CourseProgress } from "@/lib/career";
import type { Course } from "@/lib/content/types";
import { courseStatus, lessonsDone, lessonTotal } from "@/lib/learning/course";
import { cn } from "@/lib/utils";

export function CourseCard({ course, progress, reason, className }: { course: Course; progress?: CourseProgress; reason?: string; className?: string }) {
  const total = lessonTotal(course);
  const done = lessonsDone(course, progress);
  const status = courseStatus(course, progress);
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <Link
      href={`/learn/${course.id}`}
      className={cn("group flex h-full flex-col rounded-2xl border bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/20", className)}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="accent">{course.track}</Badge>
        <Badge>{course.level}</Badge>
        {status === "complete" && <Badge tone="success"><CheckCircle2 /> Completed</Badge>}
        {status === "in-progress" && <Badge tone="warn">In progress</Badge>}
      </div>
      <p className="mt-3 font-semibold leading-snug">{course.title}</p>
      <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{course.summary}</p>
      {reason && <p className="mt-2 text-[12px] text-accent-text">{reason}</p>}
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-subtle">
        <span className="flex items-center gap-1"><Clock className="size-3.5" /> {course.hours} h</span>
        <span className="flex items-center gap-1"><Layers className="size-3.5" /> {course.modules.length} modules</span>
        <span className="flex items-center gap-1"><BookOpen className="size-3.5" /> {total} lessons</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {course.skills.slice(0, 5).map((s) => (
          <span key={s} className="rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] text-muted">{s}</span>
        ))}
      </div>
      <div className="mt-auto pt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-subtle">
          <span>{done}/{total} lessons</span>
          <span className="flex items-center gap-1 font-medium text-accent-text opacity-0 transition-opacity group-hover:opacity-100">
            {status === "new" ? "Start" : status === "complete" ? "Review" : "Continue"} <ArrowRight className="size-3.5" />
          </span>
        </div>
        <Progress value={pct} barClassName={status === "complete" ? "bg-lvl-verified" : undefined} />
      </div>
    </Link>
  );
}
