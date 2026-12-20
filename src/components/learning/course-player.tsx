"use client";
import Link from "next/link";
import { ArrowLeft, Award, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { courseById } from "@/data/courses";
import type { CourseProgress, QuizAttempt } from "@/lib/career";
import type { Course } from "@/lib/content/types";
import { useHydrated } from "@/lib/hooks";
import { freshProgress, isCourseComplete, lessonsDone, lessonTotal, nextLesson, pctOf } from "@/lib/learning/course";
import { useStore } from "@/lib/store";
import { CourseOutline, type Selection } from "./course-outline";
import { CourseOverview } from "./course-overview";
import { LearningAnalysis } from "./learning-analysis";
import { LessonReader } from "./lesson-reader";
import { ModuleQuiz } from "./module-quiz";

type Step = Exclude<Selection, { kind: "overview" }>;

const steps = (c: Course): Step[] =>
  c.modules.flatMap((m) => [...m.lessons.map((l): Step => ({ kind: "lesson", moduleId: m.id, lessonId: l.id })), ...(m.quiz.length ? [{ kind: "quiz", moduleId: m.id } as Step] : [])]);
const same = (a: Selection, b: Selection) =>
  a.kind === b.kind && (a.kind === "overview" || (b.kind !== "overview" && a.moduleId === b.moduleId && (a.kind === "quiz" || (b.kind === "lesson" && a.lessonId === b.lessonId))));

function Player({ course }: { course: Course }) {
  const progress = useStore((s) => s.learning[course.id]);
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [sel, setSel] = useState<Selection>(() => {
    const p = useStore.getState().learning[course.id];
    const n = p && !p.completedAt ? nextLesson(course, p) : null;
    return n ? { kind: "lesson", moduleId: n.moduleId, lessonId: n.lesson.id } : { kind: "overview" };
  });
  const top = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sel]);

  const seq = useMemo(() => steps(course), [course]);
  const at = seq.findIndex((s) => same(s, sel));
  const go = (i: number) => (i >= 0 && i < seq.length ? () => setSel(seq[i]) : undefined);

  /** Apply a change to this course's progress, then set/clear completedAt and log course completion once. */
  function update(fn: (p: CourseProgress) => CourseProgress) {
    const cur = useStore.getState().learning[course.id] ?? freshProgress();
    let next = fn(cur);
    const complete = isCourseComplete(course, next);
    if (complete && !next.completedAt) next = { ...next, completedAt: new Date().toISOString() };
    if (!complete && next.completedAt) next = { ...next, completedAt: undefined };
    patch((s) => ({ learning: { ...s.learning, [course.id]: next } }));
    if (complete && !cur.completedAt) {
      log("course", `Completed course: ${course.title}`, `course:${course.id}`);
      toast.success("Course complete!", { description: "Recorded as learning evidence. Pass a work simulation to prove these skills.", icon: <Award className="size-4" /> });
    }
  }

  function toggleLesson(lessonId: string, title: string) {
    const done = !!useStore.getState().learning[course.id]?.lessons[lessonId];
    update((p) => {
      const lessons = { ...p.lessons };
      if (done) delete lessons[lessonId];
      else lessons[lessonId] = new Date().toISOString();
      return { ...p, lessons };
    });
    if (done) {
      toast("Lesson marked as not done");
      return;
    }
    log("lesson", `Completed lesson: ${title}`, `lesson:${course.id}:${lessonId}`);
    const nxt = go(at + 1);
    toast.success("Lesson complete", nxt ? { action: { label: "Next", onClick: nxt } } : undefined);
  }

  function submitQuiz(moduleId: string, title: string, a: QuizAttempt) {
    update((p) => ({ ...p, quizzes: { ...p.quizzes, [moduleId]: [...(p.quizzes[moduleId] ?? []), a] } }));
    log("quiz", `${course.title} · ${title} quiz: ${pctOf(a)}%`, `quiz:${course.id}:${moduleId}`);
  }

  const total = lessonTotal(course);
  const done = lessonsDone(course, progress);
  const mod = sel.kind !== "overview" ? course.modules.find((m) => m.id === sel.moduleId) : undefined;
  const lesson = sel.kind === "lesson" ? mod?.lessons.find((l) => l.id === sel.lessonId) : undefined;
  const nextStep = at >= 0 ? seq[at + 1] : seq[0];
  const nextLabel = nextStep?.kind === "quiz" ? "Module quiz" : "Next lesson";
  const outline = <CourseOutline course={course} progress={progress} sel={sel} onSelect={setSel} />;

  return (
    <div className="container pb-10">
      <Link href="/learn" className="mt-6 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg"><ArrowLeft className="size-4" /> All courses</Link>
      <PageHeader
        eyebrow={`${course.track} · ${course.level}`}
        title={course.title}
        actions={
          <div className="w-56 text-[12px] text-subtle">
            <div className="mb-1 flex justify-between"><span>{done}/{total} lessons</span>{progress?.completedAt && <Badge tone="success">Completed</Badge>}</div>
            <Progress value={total ? (done / total) * 100 : 0} barClassName={progress?.completedAt ? "bg-lvl-verified" : undefined} />
          </div>
        }
      />
      <div ref={top} className="scroll-mt-20" />
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_330px]">
        <aside className="hidden lg:block">
          <Card className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-3 scrollbar-thin">{outline}</Card>
        </aside>
        <details className="group rounded-2xl border bg-surface lg:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-[13.5px] font-medium">
            Course outline <span className="flex items-center gap-2 text-[12px] font-normal text-subtle">{done}/{total} <ChevronDown className="size-4 transition-transform group-open:rotate-180" /></span>
          </summary>
          <div className="border-t p-3">{outline}</div>
        </details>
        <main className="min-w-0">
          {sel.kind === "overview" && <CourseOverview course={course} progress={progress} onStart={() => { const n = nextLesson(course, progress); setSel(n ? { kind: "lesson", moduleId: n.moduleId, lessonId: n.lesson.id } : seq[0]); }} />}
          {sel.kind === "lesson" && mod && lesson && (
            <LessonReader
              key={lesson.id}
              lesson={lesson}
              moduleTitle={mod.title}
              position={{ index: mod.lessons.indexOf(lesson) + 1, total: mod.lessons.length }}
              completedAt={progress?.lessons[lesson.id]}
              onToggleComplete={() => toggleLesson(lesson.id, lesson.title)}
              onPrev={go(at - 1)}
              onNext={go(at + 1)}
              nextLabel={nextLabel}
            />
          )}
          {sel.kind === "quiz" && mod && (
            <ModuleQuiz key={mod.id} module={mod} attempts={progress?.quizzes[mod.id] ?? []} onSubmit={(a) => submitQuiz(mod.id, mod.title, a)} onContinue={go(at + 1)} />
          )}
          {sel.kind !== "overview" && (!mod || (sel.kind === "lesson" && !lesson)) && (
            <EmptyState icon={<ArrowLeft />} title="Lesson not found" body="This lesson may have moved. Pick another from the outline." action={{ label: "Course overview", onClick: () => setSel({ kind: "overview" }) }} />
          )}
        </main>
        <div className="lg:col-start-2 xl:col-start-auto">
          <div className="xl:sticky xl:top-20">
            <LearningAnalysis course={course} progress={progress} onOpenLesson={(moduleId, lessonId) => setSel({ kind: "lesson", moduleId, lessonId })} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CoursePlayer({ id }: { id: string }) {
  const h = useHydrated();
  const course = courseById(id);
  if (!course)
    return (
      <div className="container py-10">
        <EmptyState icon={<ArrowLeft />} title="Course not found" body="That course doesn't exist or has been renamed." action={{ label: "Browse all courses", href: "/learn" }} />
      </div>
    );
  if (!h) return <PageSkeleton />;
  return <Player course={course} />;
}
