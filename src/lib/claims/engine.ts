/** Claim-to-Proof Intelligence Engine: one row per skill with claim, evidence, assessment, confidence and explanation. Pure. */
import type { CandidateProfile, EvidenceGraph, JobRequirements, ProjectEvidence, SkillNode, SourceRef } from "../schemas";
import { LEVEL_RANK } from "../schemas";
import { canonical } from "../taxonomy";
import { similarity } from "../text";

export type Assessment = "Supported" | "Partially supported" | "Needs validation" | "Implied — not claimed";
export type ClaimRow = {
  skill: string;
  category: string;
  claim: "Resume" | "Implied by work" | "Evidence only";
  required: boolean;
  level: SkillNode["level"];
  assessment: Assessment;
  confidence: number;
  evidence: { kind: string; label: string; quote: string }[];
  explanation: string;
  question?: string;
  contradictions: string[];
};

const STRONG: SourceRef["type"][] = ["github", "portfolio", "defense", "mission", "simulation", "certification", "techsnap"];
const KIND: Record<SourceRef["type"], string> = { resume: "Resume line", hidden: "Inferred from work", github: "Repository", portfolio: "Portfolio", techsnap: "Techsnap", defense: "Project defense", mission: "Mission", simulation: "Work simulation", certification: "Verified credential", learning: "Learning (self-study)" };

/** Resume says a project used X, but the matching repository shows no trace of X. */
export function contradictions(profile: CandidateProfile, proof: ProjectEvidence[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const repos = proof.filter((p) => p.source === "github");
  for (const proj of profile.projects) {
    const repo = repos.map((r) => ({ r, s: Math.max(similarity(proj.name, r.title), similarity(proj.name, r.description)) })).sort((a, b) => b.s - a.s)[0];
    if (!repo || repo.s < 0.6) continue;
    const repoSkills = new Set(repo.r.skills.map(canonical));
    for (const t of proj.tech) {
      const c = canonical(t);
      if (!repoSkills.has(c) && !/^(git|github|vs code|figma)$/i.test(c)) {
        const list = out.get(c) ?? [];
        list.push(`Your resume lists ${c} for “${proj.name}”, but the linked repository “${repo.r.title}” shows no trace of it (languages, README or topics).`);
        out.set(c, list);
      }
    }
  }
  return out;
}

export function claimToProof(g: EvidenceGraph, profile: CandidateProfile, job: JobRequirements, proof: ProjectEvidence[]): ClaimRow[] {
  const contra = contradictions(profile, proof);
  const required = new Set(job.requirements.map((r) => canonical(r.skill)));
  return g.skills
    .filter((n) => n.explicit || n.hidden || required.has(n.skill) || LEVEL_RANK[n.level] >= 1)
    .map((n): ClaimRow => {
      const strong = n.sources.filter((s) => STRONG.includes(s.type));
      const learning = n.sources.filter((s) => s.type === "learning");
      const evidence = n.sources.filter((s) => s.type !== "resume").slice(0, 6).map((s) => ({ kind: KIND[s.type], label: s.label, quote: s.quote }));
      const claim: ClaimRow["claim"] = n.explicit ? "Resume" : n.hidden ? "Implied by work" : "Evidence only";
      let assessment: Assessment;
      let explanation: string;
      let question: string | undefined;
      if (LEVEL_RANK[n.level] >= 1) {
        assessment = "Supported";
        const kinds = Array.from(new Set(strong.map((s) => KIND[s.type])));
        explanation = `${n.level === "VERIFIED" ? "Verified" : n.level === "DEFENDED" ? "Defended" : "Demonstrated"} by ${kinds.join(", ").toLowerCase() || "evidence"}${strong.length > 1 ? ` (${strong.length} sources)` : ""}. ${n.level === "DEMONSTRATED" ? "Code in a repository shows usage, not authorship or depth — a defense or simulation would confirm understanding." : ""}`.trim();
        if (!n.explicit) explanation += " It isn't on your resume yet.";
      } else if (!n.explicit && n.hidden) {
        assessment = "Implied — not claimed";
        explanation = `Your project descriptions imply ${n.skill}, but you never claim it. Add it to your resume — then prove it.`;
        question = `Did you build the ${n.skill.toLowerCase()} part yourself? If so, describe what you implemented.`;
      } else if (learning.length || n.sources.some((s) => s.type === "hidden")) {
        assessment = "Partially supported";
        explanation = learning.length ? `Course or test results show you've studied ${n.skill}, but there's no applied evidence yet. Learning alone never counts as demonstrated.` : `Claimed, and your project descriptions are consistent with it, but nothing independent backs it yet.`;
        question = `Which project used ${n.skill}, and what exactly did you do with it?`;
      } else {
        assessment = "Needs validation";
        explanation = `${n.skill} is ${n.explicit ? "on your resume" : "required"} but no repository, defense, simulation or verified credential supports it.`;
        question = `Where have you used ${n.skill}? Link a repository or describe the project and your contribution.`;
      }
      return { skill: n.skill, category: n.category, claim, required: required.has(n.skill), level: n.level, assessment, confidence: n.confidence, evidence, explanation, question, contradictions: contra.get(n.skill) ?? [] };
    })
    .sort((a, b) => Number(b.required) - Number(a.required) || ORDER[a.assessment] - ORDER[b.assessment] || b.confidence - a.confidence);
}

const ORDER: Record<Assessment, number> = { "Needs validation": 0, "Partially supported": 1, "Implied — not claimed": 2, Supported: 3 };
