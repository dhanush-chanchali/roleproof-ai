/** Gap Intelligence: classify every requirement gap and explain why. Pure. */
import type { EvidenceGraph, MatchResult, SkillNode } from "./schemas";
import { LEVEL_RANK } from "./schemas";
import { canonical, categoryOf, impliesOf } from "./taxonomy";

export type GapKind = "communication" | "evidence" | "transferable" | "skill";
export type GapItem = { skill: string; kind: GapKind; why: string; related?: string; mustHave: boolean };

export const GAP_META: Record<GapKind, { label: string; short: string; tone: string }> = {
  communication: { label: "Communication gap", short: "You can do it — your resume doesn't say so.", tone: "text-lvl-defended" },
  evidence: { label: "Evidence gap", short: "You claim it — nothing proves it yet.", tone: "text-warn" },
  transferable: { label: "Transferable skill", short: "You haven't used it, but a close skill transfers.", tone: "text-lvl-demonstrated" },
  skill: { label: "Actual skill gap", short: "Not in your evidence yet — learn and prove it.", tone: "text-danger" },
};

/** A related skill the candidate already has: same category, or linked by taxonomy implication. */
export function relatedSkill(g: EvidenceGraph, skill: string): SkillNode | null {
  const c = canonical(skill);
  const cat = categoryOf(c);
  const parents = impliesOf(c);
  const cands = g.skills.filter((n) => n.skill !== c && (n.explicit || LEVEL_RANK[n.level] >= 1) && (parents.includes(n.skill) || impliesOf(n.skill).some((p) => parents.includes(p) || p === c) || (categoryOf(n.skill) === cat && cat !== "Professional" && cat !== "Tools")));
  return cands.sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.confidence - a.confidence)[0] ?? null;
}

export function gapIntelligence(g: EvidenceGraph, match: MatchResult): GapItem[] {
  const out: GapItem[] = [];
  for (const r of match.requirements) {
    const mustHave = r.type === "must-have";
    if (r.status === "hidden") {
      out.push({ skill: r.skill, kind: "communication", mustHave, why: `Your projects imply ${r.skill} (${r.evidence[0]?.quote.slice(0, 80) ?? "see evidence"}…) but it isn't stated on your resume, so ATS filters and recruiters miss it.` });
    } else if (r.status === "partial") {
      out.push({ skill: r.skill, kind: "evidence", mustHave, why: `${r.skill} appears on your resume, but no repository, project defense, simulation or verified credential backs it.` });
    } else if (r.status === "missing") {
      const rel = relatedSkill(g, r.skill);
      if (rel)
        out.push({ skill: r.skill, kind: "transferable", mustHave, related: rel.skill, why: `No ${r.skill} evidence yet, but you have ${rel.skill} (${rel.level.toLowerCase()}). Many concepts carry over — a focused project would close this quickly.` });
      else out.push({ skill: r.skill, kind: "skill", mustHave, why: `Nothing in your resume, repositories or assessments relates to ${r.skill}. It needs learning plus a piece of evidence.` });
    }
  }
  // Demonstrated skills the job values that the resume never mentions are communication gaps too.
  for (const n of g.skills) {
    if (!n.explicit && LEVEL_RANK[n.level] >= 1 && n.requiredBy.length && !out.some((o) => o.skill === n.skill) && !match.requirements.some((r) => r.skill === n.skill && r.status === "met" && n.explicit)) {
      const r = match.requirements.find((x) => canonical(x.skill) === n.skill);
      if (r?.status === "met")
        out.push({ skill: n.skill, kind: "communication", mustHave: r.type === "must-have", why: `${n.skill} is proven by ${n.sources.find((s) => s.type !== "resume" && s.type !== "hidden")?.label ?? "your evidence"}, yet your resume never names it.` });
    }
  }
  const order: Record<GapKind, number> = { skill: 0, transferable: 1, evidence: 2, communication: 3 };
  return out.sort((a, b) => Number(b.mustHave) - Number(a.mustHave) || order[a.kind] - order[b.kind]);
}
