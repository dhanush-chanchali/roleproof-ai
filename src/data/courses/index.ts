import type { Course } from "../../lib/content/types";
import { COURSES_AI_CLOUD } from "./ai-cloud";
import { COURSES_ENGINEERING } from "./engineering";
import { COURSES_PROGRAMMING } from "./programming";

export const COURSES: Course[] = [...COURSES_PROGRAMMING, ...COURSES_ENGINEERING, ...COURSES_AI_CLOUD];
export const courseById = (id: string) => COURSES.find((c) => c.id === id);
export const lessonCount = (c: Course) => c.modules.reduce((n, m) => n + m.lessons.length, 0);
