/** Adaptive Job-Specific Work Simulation — challenge selection + personalisation. Pure. */
import { SIM_TEMPLATES } from "@/data/simulations";
import type { RoleFamily, SimDifficulty, SimTemplate } from "../content/types";
import type { JobRequirements, MatchResult } from "../schemas";
import { canonical, impliesOf } from "../taxonomy";

const FAMILY_SIGNALS: [RoleFamily, RegExp, string[]][] = [
  ["frontend", /front[- ]?end|react|ui developer|web developer/i, ["React", "CSS", "HTML", "JavaScript", "TypeScript", "Next.js"]],
  ["backend", /back[- ]?end|api|node|server|sde|software engineer/i, ["Node.js", "Express.js", "REST APIs", "Authentication", "Java", "Spring Boot"]],
  ["fullstack", /full[- ]?stack/i, ["React", "Node.js", "REST APIs"]],
  ["data", /data analyst|analytics|business analyst|\bbi\b/i, ["SQL", "Excel", "Tableau", "Power BI", "Pandas", "Data Visualization", "Statistics"]],
  ["ml", /machine learning|\bml\b|\bai\b|data scien/i, ["Machine Learning", "scikit-learn", "Deep Learning", "LLMs", "Model Evaluation"]],
  ["devops", /devops|sre|cloud|platform|infrastructure/i, ["Docker", "Kubernetes", "CI/CD", "AWS", "Linux", "Terraform"]],
  ["uiux", /ui\/ux|ux|product design/i, ["Figma", "UX Research", "Wireframing"]],
  ["product", /product (manager|intern|analyst)|\bapm\b/i, ["Product Management", "Product Thinking"]],
];

export function roleFamilies(job: Pick<JobRequirements, "role" | "requirements">): RoleFamily[] {
  const skills = new Set(job.requirements.map((r) => canonical(r.skill)));
  const scored = FAMILY_SIGNALS.map(([f, re, sk]) => ({ f, s: (re.test(job.role) ? 3 : 0) + sk.filter((x) => skills.has(x)).length })).filter((x) => x.s > 0);
  return scored.sort((a, b) => b.s - a.s).map((x) => x.f);
}

const RANK: Record<SimDifficulty, number> = { intern: 0, entry: 1, junior: 2 };

/** Difficulty adapts to seniority and how much evidence the candidate already has for the target skill. */
export function targetDifficulty(seniority: JobRequirements["seniority"], experienceYears: number, evidenceLevel: number): SimDifficulty {
  let d = seniority === "intern" ? 0 : seniority === "entry" ? 1 : 2;
  if (experienceYears >= 2) d += 1;
  if (evidenceLevel >= 1) d += 1; // already demonstrated → stretch them
  if (evidenceLevel < 0) d -= 1; // no trace at all → start gentler
  return (["intern", "entry", "junior"] as const)[Math.max(0, Math.min(2, d))];
}

export type Recommendation = { template: SimTemplate; reason: string; targetSkills: string[]; difficulty: SimDifficulty; score: number };

export function recommendChallenges(job: JobRequirements, match: MatchResult | null, experienceYears: number, max = 6): Recommendation[] {
  const families = roleFamilies(job);
  const req = new Map(job.requirements.map((r) => [canonical(r.skill), r]));
  const status = new Map((match?.requirements ?? []).map((r) => [canonical(r.skill), r]));
  return SIM_TEMPLATES.map((t) => {
    const skills = t.skills.map(canonical);
    const relevant = skills.filter((s) => req.has(s) || impliesOf(s).some((p) => req.has(p)));
    const gaps = relevant.filter((s) => ["missing", "partial", "hidden"].includes(status.get(s)?.status ?? "missing"));
    const familyHit = t.roles.findIndex((r) => families.includes(r));
    const famScore = familyHit === -1 ? 0 : 4 - Math.min(3, families.indexOf(t.roles[familyHit]));
    const lvl = gaps.length ? -1 : relevant.length ? 1 : 0;
    const diff = targetDifficulty(job.seniority, experienceYears, lvl);
    const score = famScore * 2 + relevant.length * 2 + gaps.length * 3 - Math.abs(RANK[t.difficulty] - RANK[diff]);
    const reason = gaps.length
      ? `Targets your evidence gap${gaps.length > 1 ? "s" : ""} in ${gaps.slice(0, 3).join(", ")} — required for ${job.role}.`
      : relevant.length
        ? `Strengthens ${relevant.slice(0, 3).join(", ")} with job-realistic evidence.`
        : `Core ${t.category.toLowerCase()} skill for ${families[0] ?? "this"} roles.`;
    return { template: t, reason, targetSkills: gaps.length ? gaps : relevant, difficulty: diff, score };
  })
    .filter((r) => r.score > 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

export function personalise(text: string, v: { company: string; role: string; project: string }) {
  return text.replace(/\{company\}/g, v.company || "the company").replace(/\{role\}/g, v.role || "engineer").replace(/\{project\}/g, v.project || "your recent project");
}
