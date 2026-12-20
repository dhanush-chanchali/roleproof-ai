"use client";
import { ArrowRight, Award, CheckCircle2, ExternalLink, Target } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { CourseProgress } from "@/lib/career";
import type { Course } from "@/lib/content/types";
import { LEARN_PASS } from "@/lib/evidence";
import { lessonsDone, lessonTotal } from "@/lib/learning/course";
import { fmtDate } from "@/lib/utils";
import { InlineText } from "./rich-text";

export function CourseOverview({ course, progress, onStart }: { course: Course; progress?: CourseProgress; onStart: () => void }) {
  const done = lessonsDone(course, progress);
  const total = lessonTotal(course);
  return (
    <Card>
      <CardBody className="space-y-5">
        <div>
          <div className="flex flex-wrap gap-1.5"><Badge tone="accent">{course.track}</Badge><Badge>{course.level}</Badge><Badge>{course.hours} h</Badge></div>
          <p className="mt-3 text-[14.5px] leading-relaxed text-muted"><InlineText text={course.summary} /></p>
        </div>
        {progress?.completedAt ? (
          <div className="flex items-center gap-3 rounded-xl border border-lvl-verified/30 bg-lvl-verified/[0.07] p-3 text-[13.5px]">
            <Award className="size-5 shrink-0 text-lvl-verified" />
            <span>Completed on {fmtDate(progress.completedAt)} — every lesson done and every module quiz passed at {LEARN_PASS}%+.</span>
          </div>
        ) : (
          <div>
            <div className="mb-1.5 flex justify-between text-[12px] text-subtle"><span>{done}/{total} lessons</span><span>To complete: all lessons + every module quiz ≥ {LEARN_PASS}%</span></div>
            <Progress value={total ? (done / total) * 100 : 0} />
          </div>
        )}
        <Button onClick={onStart}>{done === 0 ? "Start the first lesson" : progress?.completedAt ? "Review lessons" : "Continue where you left off"} <ArrowRight /></Button>
        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><Target className="size-4 text-accent-text" /> What you&apos;ll be able to do</h3>
          <ul className="space-y-1.5 text-[13.5px] leading-relaxed">
            {course.objectives.map((o) => <li key={o} className="flex gap-2"><CheckCircle2 className="mt-1 size-3.5 shrink-0 text-accent-text" /><InlineText text={o} /></li>)}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-[13px] font-semibold">Skills covered</h3>
          <div className="flex flex-wrap gap-1.5">{course.skills.map((s) => <Badge key={s}>{s}</Badge>)}</div>
        </div>
        {course.resources.length > 0 && (
          <div>
            <h3 className="mb-2 text-[13px] font-semibold">Free external resources</h3>
            <ul className="divide-y rounded-xl border">
              {course.resources.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2.5 px-3 py-2.5 text-[13px] hover:bg-surface-2/50">
                    <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-subtle" />
                    <span className="min-w-0"><span className="block font-medium">{r.title} <span className="font-normal text-subtle">· {r.provider}</span></span><span className="text-[12px] text-muted">{r.note}</span></span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[11.5px] text-subtle">Official documentation and open materials — free to read, no account required.</p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
