import type { MockRepo } from "@/data/github";
import { TECHSNAP_EVIDENCE } from "@/data/techsnap";
import type { ProjectEvidence } from "../schemas";
import { canonical, findSkills } from "../taxonomy";

const LANG_MAP: Record<string, string> = { "Jupyter Notebook": "Jupyter", Shell: "Bash", "C++": "C++", "C#": "C#", Dockerfile: "Docker", SCSS: "Sass" };

export function repoToEvidence(user: string, r: MockRepo): ProjectEvidence {
  const text = [r.description, r.topics.join(" ").replace(/-/g, " "), r.readme].join(". ");
  const skills = new Set<string>(["Git", "GitHub"]);
  r.languages.forEach((l) => skills.add(canonical(LANG_MAP[l] ?? l)));
  findSkills(text).forEach((h) => {
    if (!["Professional", "Languages"].includes(h.skill.category)) skills.add(h.skill.name);
  });
  return {
    id: `gh-${r.name}`,
    source: "github",
    kind: "repo",
    title: r.name,
    url: `https://github.com/${user}/${r.name}`,
    description: r.readme || r.description,
    skills: Array.from(skills),
    meta: { stars: r.stars, languages: r.languages, lastCommit: r.lastCommit },
  };
}

export function portfolioToEvidence(text: string): ProjectEvidence[] {
  const t = text.trim();
  if (t.length < 20) return [];
  const isUrl = /^https?:\/\/\S+$/.test(t);
  const skills = isUrl ? [] : findSkills(t).filter((h) => !["Languages"].includes(h.skill.category)).map((h) => h.skill.name);
  if (!skills.length && !isUrl) return [];
  return [
    {
      id: "pf-1",
      source: "portfolio",
      kind: "portfolio",
      title: isUrl ? new URL(t).hostname : t.split(/[.:–-]/)[0].slice(0, 60),
      url: isUrl ? t : "",
      description: isUrl ? "Portfolio link (content not analyzed offline)" : t,
      skills,
      meta: {},
    },
  ];
}

export function techsnapToEvidence(ids: string[]): ProjectEvidence[] {
  return TECHSNAP_EVIDENCE.filter((e) => ids.includes(e.id)).map((e) => ({
    id: e.id,
    source: "techsnap" as const,
    kind: e.kind,
    title: e.title,
    url: "",
    description:
      e.kind === "quiz"
        ? `Scored ${e.score}% on ${e.title} (${e.date})`
        : e.kind === "certificate"
          ? `Earned ${e.title} (${e.date})`
          : `Read “${e.title}” (${e.date})`,
    skills: [e.skill],
    meta: e.score !== undefined ? { score: e.score } : {},
  }));
}
