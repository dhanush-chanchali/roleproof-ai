import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoursePlayer } from "@/components/learning/course-player";
import { courseById } from "@/data/courses";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  const c = courseById(params.id);
  return { title: c ? `${c.title} · Free course` : "Course not found" };
}

export default function CoursePage({ params }: { params: { id: string } }) {
  const course = courseById(params.id);
  if (!course) notFound();
  return <CoursePlayer id={course.id} />;
}
