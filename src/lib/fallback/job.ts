import type { JobRequirements, Requirement } from "../schemas";
import { findSkills, impliesOf } from "../taxonomy";
import { slug, stripBullet } from "../text";

type Mode = "must" | "nice" | "resp" | "other";

function modeOf(line: string): Mode | null {
  const l = line.toLowerCase().replace(/[:\s]+$/, "");
  if (l.length > 50) return null;
  if (/(nice|good|great) to have|preferred|bonus|plus points|desirable|optional/.test(l)) return "nice";
  if (/must[- ]haves?|requirements|required|qualifications|what you('ll)? need|you have|skills needed|who you are/.test(l)) return "must";
  if (/responsibilit|what you('ll)? do|the role|day to day|you will/.test(l)) return "resp";
  if (/^about|benefits|perks|compensation|how to apply|why join/.test(l)) return "other";
  return null;
}

export function parseJobOffline(text: string): JobRequirements {
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean);
  const first = lines[0] ?? "Role";
  const [rolePart, rest = ""] = first.split(/\s+[–—-]\s+/);
  const company = rest.split(/[(,]/)[0].trim();
  const lower = text.toLowerCase();
  const seniority: JobRequirements["seniority"] = /\bintern(ship)?\b/.test(lower)
    ? "intern"
    : /\bsenior|lead\b|5\+ years/.test(lower)
      ? "senior"
      : /\bmid[- ]level|3\+ years/.test(lower)
        ? "mid"
        : /\bjunior|1\+ years|sde-?1\b/.test(lower)
          ? "junior"
          : "entry";

  let mode: Mode = "other";
  const buckets: Record<Mode, string[]> = { must: [], nice: [], resp: [], other: [] };
  for (const l of lines.slice(1)) {
    const m = modeOf(l);
    if (m) {
      mode = m;
      continue;
    }
    buckets[mode].push(stripBullet(l));
  }

  const reqs = new Map<string, Requirement>();
  const add = (line: string, type: Requirement["type"]) => {
    let hits = findSkills(line).map((h) => h.skill.name);
    // "Jest or React Testing Library" → keep the general skill (Testing) when the line lists alternatives
    if (/\bor\b|\(|\//.test(line)) hits = hits.filter((s) => !impliesOf(s).some((p) => hits.includes(p)));
    for (const skill of hits) {
      if (reqs.has(skill)) continue;
      reqs.set(skill, { id: `req-${slug(skill)}`, skill, type, weight: type === "must-have" ? 3 : 1, description: line });
    }
  };

  const hasSections = buckets.must.length + buckets.nice.length > 0;
  if (hasSections) {
    buckets.must.forEach((l) => add(l, "must-have"));
    buckets.nice.forEach((l) => add(l, "nice-to-have"));
  } else {
    // No headings: the most-mentioned skills are must-haves.
    const counts = new Map<string, { n: number; line: string }>();
    for (const l of lines) for (const h of findSkills(l, { strict: true })) {
      const c = counts.get(h.skill.name) ?? { n: 0, line: l };
      counts.set(h.skill.name, { n: c.n + 1, line: c.line });
    }
    Array.from(counts.entries())
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 12)
      .forEach(([skill, v], i) =>
        reqs.set(skill, { id: `req-${slug(skill)}`, skill, type: i < 6 ? "must-have" : "nice-to-have", weight: i < 6 ? 3 : 1, description: v.line }),
      );
  }

  if (!reqs.size) {
    reqs.set("Communication", { id: "req-communication", skill: "Communication", type: "must-have", weight: 3, description: "No specific skills detected in this job description." });
  }

  return {
    role: rolePart.trim() || "Target role",
    company,
    seniority,
    requirements: Array.from(reqs.values()),
    responsibilities: buckets.resp.slice(0, 8),
  };
}
