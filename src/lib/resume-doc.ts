import type { CandidateProfile, EvidenceGraph, ResumeImprovement } from "./schemas";
import { LEVEL_RANK } from "./schemas";
import type { ImprovementState, Interview } from "./store";

export type ResumeDoc = {
  name: string;
  headline: string;
  contact: string;
  summary: string;
  skills: string[];
  experience: { title: string; org: string; period: string; bullets: { text: string; changed: boolean }[] }[];
  projects: { name: string; tech: string[]; bullets: { text: string; changed: boolean }[] }[];
  education: { degree: string; institution: string; period: string }[];
  extra: { title: string; lines: string[] }[];
};

/** An improvement is applied only when accepted — and, if it carries a new claim, only once the candidate confirmed it. */
export const isApplied = (imp: ResumeImprovement, st?: ImprovementState) => st?.status === "accepted" && (!imp.needsConfirmation || st.confirmed === true);

export function buildResumeDoc(profile: CandidateProfile, graph: EvidenceGraph, imps: ResumeImprovement[], states: Record<string, ImprovementState>, interviews?: Record<string, Interview>): ResumeDoc {
  const applied = imps.filter((i) => isApplied(i, states[i.id]));
  const textOf = (i: ResumeImprovement) => states[i.id]?.text?.trim() || i.improved;

  const rewrite = (orig: string) => {
    let text = orig;
    let changed = false;
    for (const imp of applied) {
      if (imp.section === "Summary") continue;
      if (text === imp.original) {
        text = textOf(imp);
        changed = true;
      } else if (imp.original === orig && imp.needsConfirmation && imp.claimedSkill && !text.includes(imp.claimedSkill)) {
        // The bullet was already rewritten — fold the confirmed skill into it.
        text = /using /.test(text) ? text.replace(/using ([^.(]+)/, (_m, g: string) => `using ${g.trim()} and ${imp.claimedSkill}`) : `${text.replace(/\.$/, "")}, using ${imp.claimedSkill}.`;
        changed = true;
      }
    }
    return { text, changed };
  };

  const summaryImp = applied.find((i) => i.section === "Summary");
  const origSummary = profile.sections.find((s) => s.title === "Summary")?.lines.join(" ") ?? "";

  const proven = new Set(graph.skills.filter((n) => LEVEL_RANK[n.level] >= 1).map((n) => n.skill));
  const confirmed = new Set(applied.filter((i) => i.needsConfirmation && i.claimedSkill).map((i) => i.claimedSkill));
  const skills = Array.from(new Set([...graph.skills.filter((n) => n.explicit || (n.hidden && proven.has(n.skill))).sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level]).map((n) => n.skill), ...Array.from(confirmed)])).filter((s) => !["GitHub", "VS Code"].includes(s));

  const header = profile.sections.find((s) => s.title === "Header")?.lines ?? [];
  const contact = header.find((l) => l.includes("@")) ?? profile.email;
  const known = new Set(["Header", "Summary", "Skills", "Experience", "Projects", "Education"]);

  return {
    name: profile.name,
    headline: profile.headline,
    contact,
    summary: summaryImp ? textOf(summaryImp) : origSummary,
    skills,
    experience: profile.experience.map((e) => ({ title: e.title, org: e.org, period: e.period, bullets: e.bullets.map(rewrite) })),
    projects: profile.projects.map((p) => {
      // Achievement Elicitation: candidate-approved bullets replace their original, or are appended when new.
      const approved = (interviews?.[p.name]?.bullets ?? []).filter((b) => b.status === "approved");
      const bullets = p.bullets.map((b) => {
        const hit = approved.find((a) => a.original && a.original === b);
        return hit ? { text: hit.improved, changed: true } : rewrite(b);
      });
      approved.filter((a) => !a.original || !p.bullets.includes(a.original)).forEach((a) => bullets.push({ text: a.improved, changed: true }));
      return { name: p.name, tech: p.tech, bullets };
    }),
    education: profile.education,
    extra: profile.sections.filter((s) => !known.has(s.title)).map((s) => ({ title: s.title, lines: s.lines.map((l) => l.replace(/^\s*[-•*]\s+/, "")) })),
  };
}
