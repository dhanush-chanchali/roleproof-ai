import { TECHSNAP_ARTICLES } from "@/data/techsnap";
import type { CandidateProfile, EvidenceGraph, LearningRec, MatchResult, Mission, MissionVerification, ProjectEvidence, ResumeImprovement, Strategy } from "../schemas";
import { LEVEL_RANK } from "../schemas";
import { canonical, categoryOf, childrenOf, findSkills, impliesOf } from "../taxonomy";

/** Only concrete tools/technologies read naturally after "using …". */
const TOOL_CATEGORIES = new Set(["Language", "Frontend", "Backend", "Database", "DevOps", "Cloud", "Data", "ML/AI", "Mobile", "Quality", "Design", "Tools"]);
/** Categories that define a stack: an article built on another stack's framework is a worse pick. */
const STACK_CATEGORIES = new Set(["Language", "Frontend", "Backend", "Mobile", "Data", "ML/AI"]);
const CONCEPTS = new Set(["Responsive Design", "Accessibility", "Web Performance", "Authentication", "Authorization", "REST APIs", "Deployment", "Data Visualization", "Data Analysis", "Data Cleaning", "Web Development", "Full-stack Development", "State Management", "DOM Manipulation", "Component Design", "Local Storage", "Forms & Validation", "CRUD", "Search", "Pagination", "Caching", "Testing", "Debugging", "Clean Code", "Code Review", "Scripting", "JSON", "Animations", "Dark Mode", "Business Intelligence", "Feature Engineering", "Model Evaluation", "Machine Learning", "Deep Learning", "Statistics", "Databases", "Database Design", "API Design", "UI Design", "Prototyping", "Wireframing"]);
import { coverage, listJoin, similarity, slug } from "../text";
import { GENERIC_M, MISSION_VARIANTS, MISSIONS } from "./templates";

function gaps(match: MatchResult) {
  const order = { missing: 0, hidden: 1, partial: 2, met: 3 } as const;
  return match.requirements
    .filter((r) => r.status !== "met")
    .sort((a, b) => b.weight - a.weight || order[a.status] - order[b.status]);
}

/** Which stack a role is about, so missions use the right tools (Jest+RTL vs Supertest vs PyTest). */
function stackOf(match: MatchResult): "frontend" | "backend" | "data" {
  const skills = new Set(match.requirements.map((r) => r.skill));
  if (["React", "HTML", "CSS", "Next.js", "Responsive Design"].some((s) => skills.has(s))) return "frontend";
  if (["Python", "Pandas", "SQL", "Statistics", "Machine Learning", "Excel"].some((s) => skills.has(s))) return "data";
  return "backend";
}

/** Drops gaps that are a parent or child of one already picked (Jest vs Testing → one mission). */
function distinctGaps(list: ReturnType<typeof gaps>) {
  const picked: typeof list = [];
  for (const r of list) {
    const related = (a: string, b: string) => impliesOf(a).includes(b) || impliesOf(b).includes(a);
    if (!picked.some((p) => related(p.skill, r.skill))) picked.push(r);
  }
  return picked;
}

export function planMissions(match: MatchResult): Mission[] {
  const stack = stackOf(match);
  return distinctGaps(gaps(match))
    .slice(0, 4)
    .map((r) => {
      const variant = stack === "frontend" ? undefined : MISSION_VARIANTS[r.skill]?.[stack];
      const t = variant ?? MISSIONS[r.skill] ?? GENERIC_M(r.skill);
      return { id: `m-${slug(r.skill)}`, skill: r.skill, title: t.title, summary: t.summary, steps: t.steps, acceptanceCriteria: t.criteria, estimatedHours: t.hours };
    });
}

export function pickLearning(match: MatchResult): LearningRec[] {
  const out: LearningRec[] = [];
  const targets = [...gaps(match), ...match.requirements.filter((r) => r.level === "DEMONSTRATED")];
  const roleSkills = new Set(match.requirements.flatMap((r) => [r.skill, ...impliesOf(r.skill)]));
  for (const r of targets) {
    if (out.length >= 5) break;
    if (out.some((o) => o.skill === r.skill || impliesOf(r.skill).includes(o.skill) || impliesOf(o.skill).includes(r.skill))) continue;
    const related = [r.skill, ...childrenOf(r.skill), ...impliesOf(r.skill)];
    // Prefer the article written for this role's stack (Jest+Supertest for a Node role, not Jest+RTL).
    const fitsStack = (title: string) =>
      findSkills(title).reduce((n, h) => n + (roleSkills.has(h.skill.name) ? 1 : STACK_CATEGORIES.has(categoryOf(h.skill.name)) ? -1 : 0), 0);
    const a = TECHSNAP_ARTICLES.filter((x) => related.includes(canonical(x.topic)) && !out.some((o) => o.articleId === x.id))
      .sort((x, y) => fitsStack(y.title) - fitsStack(x.title))[0];
    if (!a) continue;
    const why =
      r.status === "missing"
        ? `${r.skill} is a ${r.type} for this role and there's no trace of it yet — start here before the mission.`
        : r.status === "partial"
          ? `You list ${r.skill}, but nothing proves it. This ${a.readTime}-minute read prepares you to defend it.`
          : r.status === "hidden"
            ? `Your work implies ${r.skill}. This helps you name it confidently and prove it.`
            : `You've demonstrated ${r.skill}; this sharpens it toward a Defended or Verified level.`;
    out.push({ articleId: a.id, skill: r.skill, reason: why });
  }
  return out;
}

const WEAK_OPENERS: [RegExp, string][] = [
  [/^worked on /i, "Contributed to "],
  [/^helped (to )?/i, "Helped "],
  [/^made /i, "Made "],
  [/^did /i, "Performed "],
  [/^responsible for /i, "Owned "],
];

/**
 * Evidence-backed resume rewrites. HONESTY GUARD: a rewrite may only add skills that have
 * evidence linked to that same project (a matching repo). Any skill without evidence is proposed
 * only as `needsConfirmation` and stays excluded until the candidate confirms it.
 */
export function suggestImprovements(profile: CandidateProfile, graph: EvidenceGraph, match: MatchResult, evidence: ProjectEvidence[]): ResumeImprovement[] {
  const out: ResumeImprovement[] = [];
  const repos = evidence.filter((e) => e.source === "github");
  const proven = new Set(graph.skills.filter((n) => LEVEL_RANK[n.level] >= 1).map((n) => n.skill));
  const reqSkills = new Set(match.requirements.map((r) => r.skill));

  // 1) Summary built only from proven skills.
  const provenReq = match.requirements.filter((r) => r.status === "met").map((r) => r.skill);
  const summarySection = profile.sections.find((s) => s.title === "Summary");
  if (provenReq.length >= 2) {
    const original = summarySection?.lines.join(" ") ?? profile.headline;
    const projectCount = profile.projects.length;
    const improved = `${profile.headline.split("|")[0].trim() || "Developer"} with hands-on, verifiable work in ${listJoin(provenReq, 4)}. Built ${projectCount} project${projectCount === 1 ? "" : "s"} with public code on GitHub${profile.experience[0] ? ` and interned as ${profile.experience[0].title}` : ""}.`;
    out.push({
      id: "imp-summary",
      section: "Summary",
      original: original || "(no summary)",
      improved,
      evidenceUsed: provenReq.slice(0, 4).map((s) => `${s}: ${graph.skills.find((n) => n.skill === s)?.sources.find((x) => x.type !== "resume" && x.type !== "hidden")?.label ?? "evidence"}`),
      needsConfirmation: false,
      confirmationQuestion: "",
      claimedSkill: "",
    });
  }

  // 2) Project bullets: append tech that the matching repo proves.
  for (const p of profile.projects) {
    const repo = repos.map((r) => ({ r, s: similarity(p.name, r.title + " " + r.description) })).sort((a, b) => b.s - a.s)[0];
    const first = p.bullets[0];
    if (!first) continue;
    if (repo && repo.s >= 0.5) {
      const mentioned = new Set(findSkills([first, p.name].join(" ")).map((h) => h.skill.name));
      const add = repo.r.skills
        .filter((s) => TOOL_CATEGORIES.has(categoryOf(s)) && !CONCEPTS.has(s) && !["Git", "GitHub", "HTML", "CSS"].includes(s) && !mentioned.has(s) && proven.has(s))
        .sort((a, b) => Number(reqSkills.has(b)) - Number(reqSkills.has(a)))
        .slice(0, 3);
      if (add.length) {
        out.push({
          id: `imp-${slug(p.name)}`,
          section: `Projects · ${p.name}`,
          original: first,
          improved: `${first.replace(/\.$/, "")} using ${listJoin(add, 3)}${repo.r.meta.stars ? ` (public repo, ${repo.r.meta.stars} GitHub star${repo.r.meta.stars === 1 ? "" : "s"})` : ""}.`,
          evidenceUsed: [`GitHub · ${repo.r.title}: ${repo.r.description.slice(0, 110)}${repo.r.description.length > 110 ? "…" : ""}`],
          needsConfirmation: false,
          confirmationQuestion: "",
          claimedSkill: "",
        });
      }
    }
  }

  // 3) Experience bullets: stronger, honest verbs only — no new facts.
  for (const e of profile.experience) {
    for (const b of e.bullets) {
      const rule = WEAK_OPENERS.find(([re]) => re.test(b));
      if (!rule) continue;
      const improved = b.replace(rule[0], rule[1]);
      if (improved === b) continue;
      out.push({
        id: `imp-${slug(e.title)}-${slug(b).slice(0, 18)}`,
        section: `Experience · ${e.title}`,
        original: b,
        improved: /\.$/.test(improved) ? improved : `${improved}.`,
        evidenceUsed: ["Wording only — no new facts added", "Tip: add a real outcome (pages shipped, load-time gain) if you know it"],
        needsConfirmation: false,
        confirmationQuestion: "",
        claimedSkill: "",
      });
      break;
    }
  }

  // 4) Unproven required skills → flagged claims that need the candidate's confirmation.
  const flagged = match.requirements.filter((r) => r.status === "partial" || r.status === "hidden").slice(0, 2);
  for (const r of flagged) {
    // Attach the claim to the project it most plausibly belongs to: one that names the skill, else the closest match.
    const named = profile.projects.find((x) => [x.name, ...x.tech, ...x.bullets].some((t) => findSkills(t).some((h) => h.skill.name === r.skill)));
    const p = named ?? [...profile.projects].sort((a, b) => similarity(r.skill, b.bullets.join(" ")) - similarity(r.skill, a.bullets.join(" ")))[0];
    if (!p?.bullets[0]) continue;
    if (findSkills(p.bullets[0]).some((h) => h.skill.name === r.skill)) continue;
    const verb = CONCEPTS.has(r.skill) ? "applying" : "using";
    out.push({
      id: `imp-claim-${slug(r.skill)}`,
      section: `Projects · ${p.name}`,
      original: p.bullets[0],
      improved: `${p.bullets[0].replace(/\.$/, "")}, ${verb} ${r.skill}.`,
      evidenceUsed: [],
      needsConfirmation: true,
      confirmationQuestion: `Did you actually use ${r.skill} in ${p.name}? We found no repo or project evidence for it.`,
      claimedSkill: r.skill,
    });
  }
  return out;
}

export function strategizeOffline(profile: CandidateProfile, graph: EvidenceGraph, match: MatchResult, evidence: ProjectEvidence[]): Strategy {
  return { missions: planMissions(match), learning: pickLearning(match), improvements: suggestImprovements(profile, graph, match, evidence) };
}

export function verifyMissionOffline(m: Mission, repoUrl: string, writeup: string): MissionVerification {
  const urlOk = /^https?:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(repoUrl.trim());
  const words = writeup.trim().split(/\s+/).filter(Boolean).length;
  const text = `${writeup} ${repoUrl}`;
  const met = m.acceptanceCriteria.filter((c) => coverage(c, text) >= 0.34);
  const missed = m.acceptanceCriteria.filter((c) => !met.includes(c));
  const passed = urlOk && words >= 30 && met.length >= Math.ceil(m.acceptanceCriteria.length * 0.6);
  const feedback = !urlOk
    ? "Submit a public GitHub repository link like https://github.com/you/project."
    : words < 30
      ? "Your write-up is too short. Explain what you built and how it meets each acceptance criterion."
      : passed
        ? `Mission verified. Your submission meets ${met.length} of ${m.acceptanceCriteria.length} criteria — ${m.skill} is now Verified.`
        : `Close, but ${missed.length} criteria aren't addressed in your write-up yet.`;
  return { missionId: m.id, passed, feedback, criteriaMet: met, criteriaMissed: missed };
}

export function sampleSubmission(m: Mission, githubUser: string): { repo: string; writeup: string } {
  return {
    repo: `https://github.com/${githubUser || "you"}/${slug(m.title).slice(0, 32)}`,
    writeup: `For this mission I worked through every step: ${m.steps.map((s) => s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "")).join("; ")}. To meet the acceptance criteria: ${m.acceptanceCriteria.map((c) => c.charAt(0).toLowerCase() + c.slice(1)).join("; ")}. Everything is documented in the README of the repo.`,
  };
}
