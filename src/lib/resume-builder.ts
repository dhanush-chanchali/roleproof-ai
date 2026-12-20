/** Resume Builder: candidate overrides on top of the evidence-backed doc, plus an explainable ATS check. Pure. */
import type { ResumeDoc } from "./resume-doc";
import type { ResumeDraft, ResumeTemplate } from "./store";
import type { JobRequirements } from "./schemas";
import { canonical, findSkills } from "./taxonomy";

export const TEMPLATES: { id: ResumeTemplate; name: string; blurb: string }[] = [
  { id: "classic", name: "Classic", blurb: "Timeless single column. Safest for every ATS." },
  { id: "modern", name: "Modern", blurb: "Navy headings and a gold rule — still one column, plain text." },
  { id: "compact", name: "Compact", blurb: "Tighter spacing to fit a project-heavy resume on one page." },
];

export const SECTIONS = ["summary", "skills", "experience", "projects", "education", "extra"] as const;
export type SectionId = (typeof SECTIONS)[number];

export const emptyDraft = (doc: ResumeDoc): ResumeDraft => ({ template: "classic", headline: doc.headline, summary: doc.summary, contact: doc.contact, skillsOverride: "", hidden: {} });

export function applyDraft(doc: ResumeDoc, d: ResumeDraft | undefined): ResumeDoc {
  if (!d) return doc;
  const hide = (s: SectionId) => !!d.hidden[s];
  const skills = d.skillsOverride.trim() ? d.skillsOverride.split(",").map((x) => x.trim()).filter(Boolean) : doc.skills;
  return {
    ...doc,
    headline: d.headline.trim(),
    contact: d.contact.trim(),
    summary: hide("summary") ? "" : d.summary.trim(),
    skills: hide("skills") ? [] : skills,
    experience: hide("experience") ? [] : doc.experience,
    projects: hide("projects") ? [] : doc.projects,
    education: hide("education") ? [] : doc.education,
    extra: hide("extra") ? [] : doc.extra,
  };
}

export type AtsItem = { id: string; label: string; ok: boolean; detail: string; weight: number };
const VERBS = /^(built|developed|designed|implemented|created|led|owned|deployed|automated|analy[sz]ed|optimi[sz]ed|reduced|improved|launched|migrated|integrated|wrote|tested|refactored|resolved|shipped|delivered|trained|engineered|architected|managed|organi[sz]ed|mentored|configured|established|streamlined|collaborated|presented|researched|modelled|modeled|visuali[sz]ed|cleaned|scaled|secured|debugged|maintained)\b/i;

export function atsCheck(doc: ResumeDoc, job: JobRequirements): { score: number; items: AtsItem[] } {
  const bullets = [...doc.experience.flatMap((e) => e.bullets), ...doc.projects.flatMap((p) => p.bullets)].map((b) => b.text);
  const text = [doc.headline, doc.summary, doc.skills.join(", "), ...bullets, ...doc.extra.flatMap((x) => x.lines)].join("\n");
  const words = text.split(/\s+/).filter(Boolean).length;
  const verbShare = bullets.length ? bullets.filter((b) => VERBS.test(b.trim())).length / bullets.length : 0;
  const quantified = bullets.filter((b) => /\d/.test(b)).length;
  const longB = bullets.filter((b) => b.split(/\s+/).length > 38).length;
  const present = new Set(findSkills(text).map((h) => h.skill.name));
  const must = job.requirements.filter((r) => r.type === "must-have");
  const mustHit = must.filter((r) => present.has(canonical(r.skill)));
  const items: AtsItem[] = [
    { id: "contact", label: "Contact details", ok: /@/.test(doc.contact) || /\+?\d[\d\s-]{8,}/.test(doc.contact), weight: 12, detail: /@/.test(doc.contact) ? "An email is present at the top." : "Add an email (and phone) in the header — ATS parsers look for them first." },
    { id: "sections", label: "Standard section headings", ok: doc.skills.length > 0 && doc.education.length > 0 && (doc.projects.length > 0 || doc.experience.length > 0), weight: 14, detail: "Skills, Experience/Projects and Education use headings every ATS recognises." },
    { id: "keywords", label: "Must-have keywords for this job", ok: must.length === 0 || mustHit.length / must.length >= 0.7, weight: 24, detail: must.length ? `${mustHit.length}/${must.length} must-haves appear: ${must.filter((r) => !present.has(canonical(r.skill))).map((r) => r.skill).slice(0, 5).join(", ") || "all covered"}${mustHit.length < must.length ? " missing — add them only where you have real evidence." : "."}` : "No must-haves parsed from the job." },
    { id: "verbs", label: "Bullets start with action verbs", ok: verbShare >= 0.7, weight: 14, detail: `${Math.round(verbShare * 100)}% of bullets lead with a verb like Built, Designed or Automated.` },
    { id: "quantified", label: "Some bullets are quantified", ok: quantified >= Math.min(2, bullets.length), weight: 10, detail: quantified ? `${quantified} bullet${quantified > 1 ? "s include" : " includes"} a number. Only use numbers you can back up.` : "No bullet has a number. Add one where you genuinely measured something (users, time, accuracy)." },
    { id: "length", label: "Concise length", ok: words >= 180 && words <= 700, weight: 12, detail: `About ${words} words${words < 180 ? " — too thin; add project detail via the achievement interview." : words > 700 ? " — trim to one page for an entry-level role." : " — fits one page."}` },
    { id: "bullets", label: "Bullets are scannable", ok: longB === 0, weight: 8, detail: longB ? `${longB} bullet${longB > 1 ? "s are" : " is"} over 38 words — split or tighten.` : "Every bullet is one or two lines." },
    { id: "format", label: "Parser-safe formatting", ok: true, weight: 6, detail: "Single column, real text, no tables, images or text boxes — all three templates." },
  ];
  const total = items.reduce((a, i) => a + i.weight, 0);
  return { score: Math.round((100 * items.filter((i) => i.ok).reduce((a, i) => a + i.weight, 0)) / total), items };
}
