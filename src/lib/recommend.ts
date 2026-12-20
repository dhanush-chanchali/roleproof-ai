/** Cross-module recommendations: courses, simulations and cheat sheets for a skill. Pure. */
import { COURSES } from "@/data/courses";
import { SIM_TEMPLATES } from "@/data/simulations";
import { CHEATSHEETS } from "@/data/cheatsheets";
import { canonical, categoryOf, impliesOf } from "./taxonomy";

const related = (skill: string) => {
  const c = canonical(skill);
  return new Set([c, ...impliesOf(c)]);
};

export function coursesFor(skill: string, max = 2) {
  const rel = related(skill);
  const cat = categoryOf(canonical(skill));
  return COURSES.map((c) => ({ c, s: c.skills.some((x) => canonical(x) === canonical(skill)) ? 3 : c.skills.some((x) => rel.has(canonical(x))) ? 2 : c.skills.some((x) => categoryOf(canonical(x)) === cat) ? 1 : 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((x) => x.c);
}

export function simsFor(skill: string, max = 2) {
  const rel = related(skill);
  return SIM_TEMPLATES.map((t) => ({ t, s: t.skills.some((x) => canonical(x) === canonical(skill)) ? 2 : t.skills.some((x) => rel.has(canonical(x))) ? 1 : 0 }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, max)
    .map((x) => x.t);
}

export function cheatsheetFor(skill: string) {
  const s = canonical(skill).toLowerCase();
  // Exact category first ("JavaScript" must not resolve to "Java"), then whole-word containment.
  const word = (hay: string, needle: string) => new RegExp(`(^|[^a-z])${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(hay);
  return CHEATSHEETS.find((c) => c.category.toLowerCase() === s) ?? CHEATSHEETS.find((c) => word(s, c.category.toLowerCase()) || word(c.title.toLowerCase(), s)) ?? null;
}
