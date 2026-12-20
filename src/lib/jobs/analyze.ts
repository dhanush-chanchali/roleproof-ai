/** Company-specific skill intelligence: aggregate requirements across real postings. Pure (client + server). */
import type { CompanyInfo, CompanySkillProfile, Demand, SkillDemand, SkillGroup } from "./types";
import { categoryOf, findSkills } from "../taxonomy";

export type PostingInput = { title: string; description: string; url: string; location: string; postedAt: string | null };

const GROUP: Record<string, SkillGroup> = {
  Language: "Languages", Languages: "Languages", Frontend: "Frameworks", Backend: "Frameworks", Mobile: "Frameworks", "ML/AI": "Frameworks", Data: "Frameworks",
  Database: "Databases", Cloud: "Cloud & DevOps", DevOps: "Cloud & DevOps", Tools: "Tools", Quality: "Tools", Design: "Tools",
  "CS Fundamentals": "Core competencies", Engineering: "Core competencies", Security: "Core competencies", Professional: "Soft skills", Product: "Other",
};
export const groupOf = (skill: string): SkillGroup => GROUP[categoryOf(skill)] ?? "Other";

function bucketCount(postings: PostingInput[], tests: [string, RegExp][]) {
  return tests
    .map(([label, re]) => ({ label, postings: postings.filter((p) => re.test(`${p.title}\n${p.description}`)).length }))
    .filter((x) => x.postings > 0)
    .sort((a, b) => b.postings - a.postings);
}

const EXPERIENCE: [string, RegExp][] = [
  ["Internship / student", /\bintern(ship)?\b|currently (enrolled|pursuing)|graduating in/i],
  ["0–2 years / new grad", /\b(0|1)\s*(\+|[-–to]+\s*2)?\s*years?\b|\bnew grad|\bentry[- ]level|\bfreshers?\b|recent graduate/i],
  ["2–4 years", /\b(2|3)\s*\+?\s*(-|–|to)?\s*(4|5)?\s*years?\b/i],
  ["5+ years", /\b([5-9]|1\d)\s*\+?\s*years?\b/i],
];
const EDUCATION: [string, RegExp][] = [
  ["Bachelor's in CS / related", /\b(bachelor'?s?|b\.?tech|b\.?e\.?|bs|b\.?sc)\b[^.\n]{0,60}(computer|engineering|science|technical|related)/i],
  ["Master's / PhD", /\b(master'?s?|m\.?tech|ms|m\.?sc|phd|ph\.d)\b/i],
  ["Degree or equivalent experience", /equivalent (practical )?experience/i],
];
const CERTS: [string, RegExp][] = [
  ["AWS certification", /\baws certified|aws certification/i],
  ["Azure certification", /\bazure (certified|certification)|\baz-\d{3}\b/i],
  ["Google Cloud certification", /\b(gcp|google cloud) (certified|certification)|professional cloud/i],
  ["Kubernetes (CKA/CKAD)", /\bckad?\b|certified kubernetes/i],
  ["Security (Security+/CISSP/OSCP)", /security\+|\bcissp\b|\boscp\b|\bceh\b/i],
  ["Scrum / PMP", /\bcsm\b|scrum master certif|\bpmp\b/i],
];
const SOFT: [string, RegExp][] = [
  ["Communication", /communicat/i],
  ["Collaboration", /collaborat|teamwork|cross[- ]functional/i],
  ["Problem-solving", /problem[- ]solv/i],
  ["Analytical thinking", /analytical/i],
  ["Ownership", /\bownership\b|take ownership|self[- ]starter/i],
  ["Adaptability", /adaptab|fast[- ]paced|ambiguity/i],
];

export function analyzePostings(company: CompanyInfo, role: string, postings: PostingInput[], meta: { basis: "live" | "pasted"; source: { name: string; url: string } | null; total: number }): CompanySkillProfile {
  const n = postings.length;
  const counts = new Map<string, { n: number; examples: string[] }>();
  for (const p of postings) {
    const seen = new Set(findSkills(`${p.title}\n${p.description}`).map((h) => h.skill.name));
    seen.forEach((s) => {
      const c = counts.get(s) ?? { n: 0, examples: [] };
      c.n++;
      if (c.examples.length < 3) c.examples.push(p.title);
      counts.set(s, c);
    });
  }
  // Soft skills are counted separately with phrase patterns (taxonomy has a few too).
  const soft = bucketCount(postings, SOFT);
  const demand = (share: number): Demand => (share >= 0.5 ? "High" : share >= 0.25 ? "Medium" : "Low");
  const skills: SkillDemand[] = Array.from(counts.entries())
    .map(([skill, c]) => ({ skill, category: categoryOf(skill), group: groupOf(skill), postings: c.n, share: n ? c.n / n : 0, demand: demand(n ? c.n / n : 0), examples: c.examples }))
    .filter((s) => s.group !== "Soft skills")
    .concat(soft.map((s) => ({ skill: s.label, category: "Professional", group: "Soft skills" as SkillGroup, postings: s.postings, share: n ? s.postings / n : 0, demand: demand(n ? s.postings / n : 0), examples: [] })))
    .filter((s) => n < 4 || s.postings >= 2 || s.share >= 0.2)
    .sort((a, b) => b.postings - a.postings || a.skill.localeCompare(b.skill));

  const locs = new Map<string, number>();
  postings.forEach((p) => locs.set(p.location || "—", (locs.get(p.location || "—") ?? 0) + 1));
  const confidence = n >= 12 ? "High" : n >= 5 ? "Medium" : "Low";
  const notes = [
    meta.basis === "live"
      ? `Parsed from ${n} current ${role ? `“${role}” ` : ""}posting${n === 1 ? "" : "s"} on ${company.name}'s public job board. Demand = share of these postings that mention a skill.`
      : `Parsed from ${n} job description${n === 1 ? "" : "s"} you pasted for ${company.name}. Accuracy depends on how current they are.`,
    confidence === "Low" ? "Small sample — treat this as directional, not definitive." : "",
  ].filter(Boolean);

  return {
    company,
    role,
    basis: meta.basis,
    source: meta.source,
    collectedAt: new Date().toISOString(),
    postingsAnalysed: n,
    postingsTotal: meta.total,
    confidence,
    skills,
    experience: bucketCount(postings, EXPERIENCE),
    education: bucketCount(postings, EDUCATION),
    certifications: bucketCount(postings, CERTS),
    locations: Array.from(locs.entries()).map(([label, c]) => ({ label, postings: c })).sort((a, b) => b.postings - a.postings).slice(0, 8),
    postings: postings.map((p) => ({ title: p.title, url: p.url, location: p.location, postedAt: p.postedAt })),
    notes,
  };
}

/** Turn a demand profile into weighted requirements usable by the matching engine. */
export function profileToRequirements(p: CompanySkillProfile, max = 14) {
  return p.skills
    .filter((s) => s.group !== "Soft skills" && s.group !== "Other")
    .slice(0, max)
    .map((s) => ({ skill: s.skill, weight: s.demand === "High" ? 3 : s.demand === "Medium" ? 2 : 1, type: (s.demand === "Low" ? "nice-to-have" : "must-have") as "must-have" | "nice-to-have" }));
}
