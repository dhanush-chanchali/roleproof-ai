/** Turns user-level activity (simulations, certifications, learning) into graph Progress. Pure. */
import type { CareerState } from "./career";
import type { MockTopic } from "./content/types";
import { COURSES } from "@/data/courses";
import type { Progress } from "./graph";
import { canonical } from "./taxonomy";

export const SIM_PASS = 70;
export const LEARN_PASS = 70;

/** Mock-test topics → skills they produce learning evidence for. */
export const TOPIC_SKILLS: Partial<Record<MockTopic, string[]>> = {
  python: ["Python"], javascript: ["JavaScript"], java: ["Java"], react: ["React"], sql: ["SQL"], dsa: ["Data Structures", "Algorithms"],
  oop: ["OOP"], dbms: ["Databases"], git: ["Git"], ml: ["Machine Learning"], "system-design": ["System Design"], cloud: ["Cloud Computing"],
};

export function careerProgress(c: Pick<CareerState, "sims" | "certs" | "learning" | "tests">): Required<Pick<Progress, "simulated" | "certified" | "learned">> {
  const simulated: Progress["simulated"] = {};
  for (const a of c.sims) {
    if (!a.result?.passed) continue;
    for (const comp of a.result.competencies) {
      if (comp.score < 60) continue;
      const k = canonical(comp.skill);
      const prev = simulated[k];
      if (!prev || prev.score < a.result.score) simulated[k] = { attemptId: a.id, title: `${a.title} (${a.company} · ${a.role})`, score: a.result.score };
    }
  }

  const certified: Progress["certified"] = {};
  for (const cert of c.certs) {
    if (cert.status !== "verified") continue;
    for (const s of cert.skills) certified[canonical(s)] = { certId: cert.id, name: cert.name, issuer: cert.issuer };
  }

  const learned: Progress["learned"] = {};
  for (const course of COURSES) {
    const p = c.learning[course.id];
    if (!p) continue;
    const best = Object.values(p.quizzes).map((xs) => Math.max(...xs.map((x) => (x.total ? (x.score / x.total) * 100 : 0))));
    if (!best.length) continue;
    const avg = Math.round(best.reduce((a, b) => a + b, 0) / best.length);
    if (avg < LEARN_PASS) continue;
    for (const s of course.skills) learned[canonical(s)] = { source: `${course.title} — quizzes ${avg}%`, score: avg };
  }
  for (const t of c.tests) {
    const pct = t.total ? Math.round((t.correct / t.total) * 100) : 0;
    if (pct < LEARN_PASS || t.topics.length !== 1) continue;
    for (const s of TOPIC_SKILLS[t.topics[0]] ?? []) {
      const k = canonical(s);
      if (!learned[k] || learned[k].score < pct) learned[k] = { source: `${t.title} — ${pct}%`, score: pct };
    }
  }
  return { simulated, certified, learned };
}

export function withCareer(p: Progress, extra: ReturnType<typeof careerProgress>): Progress {
  return { ...p, ...extra };
}
