import { CHEATSHEETS } from "@/data/cheatsheets";
import { COMPANIES } from "@/data/companies";
import { COURSES } from "@/data/courses";
import { PLATFORM_DOCS } from "@/data/platform-docs";
import { Bm25, type RagDoc } from "./bm25";

/** Static knowledge: platform docs, every course lesson, cheat-sheet sections and the company directory. */
function build(): RagDoc[] {
  const docs: RagDoc[] = PLATFORM_DOCS.map((d) => ({ id: `doc:${d.id}`, title: d.title, kind: "Platform guide", href: d.href, text: d.body }));
  for (const c of COURSES) {
    docs.push({ id: `course:${c.id}`, title: `${c.title} (free course)`, kind: "Course", href: `/learn/${c.id}`, text: `${c.summary} Objectives: ${c.objectives.join("; ")}. Skills: ${c.skills.join(", ")}. ${c.level}, about ${c.hours} hours.` });
    for (const m of c.modules)
      for (const l of m.lessons)
        docs.push({ id: `lesson:${c.id}:${l.id}`, title: `${l.title} — ${c.title}`, kind: "Lesson", href: `/learn/${c.id}`, text: `${l.body.join(" ")} ${l.keyPoints.map((k) => k.replace(/[.;]?$/, ".")).join(" ")}` });
  }
  for (const s of CHEATSHEETS)
    for (const sec of s.sections)
      docs.push({ id: `cheat:${s.id}:${sec.title}`, title: `${s.title}: ${sec.title}`, kind: "Cheat sheet", href: `/cheatsheets?sheet=${s.id}`, text: sec.items.map((i) => `${i.label}: ${i.note.replace(/[.;]?$/, ".")}`).join(" ") });
  for (const co of COMPANIES)
    docs.push({ id: `company:${co.id}`, title: `${co.name} — company overview`, kind: "Company directory", href: `/companies?q=${encodeURIComponent(co.name)}`, text: `${co.name}: ${co.overview} Industry: ${co.industry}. HQ: ${co.hq}. Careers page: ${co.careersUrl}. ${co.ats ? "Publishes a public job feed, so current role requirements can be analysed live in Company Explorer." : "No public job feed — paste job descriptions from the careers page to analyse requirements."}` });
  return docs;
}

let cached: Bm25 | null = null;
export const staticIndex = () => (cached ??= new Bm25(build()));
