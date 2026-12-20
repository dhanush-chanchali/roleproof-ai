/** Work-simulation evaluation: correctness (tests) + rubric dimensions → score, competencies, feedback. Pure. */
import type { SimTemplate } from "../content/types";
import type { SimDimension, SimResult } from "../career";
import { scoreRubric } from "./core";

export const SIM_PASS_MARK = 70;
export type TestSummary = { passed: number; total: number; hiddenPassed: number; hiddenTotal: number; edgePassed: number; edgeTotal: number; details: SimResult["tests"]["details"]; compileError?: string };

const DIM_LABEL: Record<SimDimension, string> = { correctness: "Functional correctness", understanding: "Technical understanding", quality: "Code quality", "edge-cases": "Edge-case handling", security: "Security considerations", approach: "Problem-solving approach" };
export const dimLabel = (d: SimDimension) => DIM_LABEL[d];

function codeQuality(code: string, lang: SimTemplate["language"]): { score: number; notes: string[] } {
  if (lang === "text") return { score: 100, notes: [] };
  const notes: string[] = [];
  let s = 100;
  if (/console\.log\(/.test(code)) { s -= 10; notes.push("Remove leftover console.log debugging."); }
  if (/\bvar\s/.test(code)) { s -= 8; notes.push("Prefer const/let over var."); }
  if (/==[^=]/.test(code.replace(/===|!==/g, ""))) { s -= 8; notes.push("Use strict equality (===)."); }
  if (lang === "sql" && /select\s+\*/i.test(code)) { s -= 10; notes.push("Select only the columns you need instead of SELECT *."); }
  const longLine = code.split("\n").some((l) => l.length > 140);
  if (longLine) { s -= 5; notes.push("Break up very long lines for readability."); }
  return { score: Math.max(0, s), notes };
}

export function evaluateSubmission(t: SimTemplate, code: string, notes: string, tests: TestSummary | null): SimResult {
  const text = `${code}\n${notes}`;
  const rubric = scoreRubric(text, t.rubric);
  const dims: Partial<Record<SimDimension, number>> = {};
  const byDim = new Map<SimDimension, { w: number; s: number }>();
  t.rubric.forEach((c, i) => {
    const cur = byDim.get(c.dimension) ?? { w: 0, s: 0 };
    cur.w += c.weight;
    cur.s += c.weight * rubric[i].coverage;
    byDim.set(c.dimension, cur);
  });
  byDim.forEach((v, k) => (dims[k] = Math.round((100 * v.s) / (v.w || 1))));

  const exec = t.kind !== "written";
  const q = codeQuality(code, t.language);
  if (exec) {
    const correctness = tests && tests.total ? Math.round((100 * tests.passed) / tests.total) : 0;
    dims.correctness = tests?.compileError ? 0 : correctness;
    if (tests && tests.edgeTotal) dims["edge-cases"] = Math.round(((dims["edge-cases"] ?? 100) + (100 * tests.edgePassed) / tests.edgeTotal) / 2);
    dims.quality = Math.round(((dims.quality ?? q.score) + q.score) / 2);
  }
  const words = notes.trim().split(/\s+/).filter(Boolean).length + (t.kind === "written" ? code.trim().split(/\s+/).filter(Boolean).length : 0);
  const rubricAvg = (() => {
    const tw = t.rubric.reduce((a, c) => a + c.weight, 0) || 1;
    return (100 * t.rubric.reduce((a, c, i) => a + c.weight * rubric[i].coverage, 0)) / tw;
  })();

  let score: number;
  if (exec) score = 0.55 * (dims.correctness ?? 0) + 0.15 * (dims["edge-cases"] ?? dims.correctness ?? 0) + 0.3 * rubricAvg;
  else score = rubricAvg * Math.min(1, words / 120) + (words >= 120 ? 0 : 0);
  score = Math.round(Math.max(0, Math.min(100, score)));
  const passed = score >= SIM_PASS_MARK && (!exec || (dims.correctness ?? 0) >= 60);

  // Competency map: each rubric criterion's competency, blended with correctness for executable tasks.
  const comp = new Map<string, { skill: string; s: number; n: number }>();
  t.rubric.forEach((c, i) => {
    const base = rubric[i].coverage * 100;
    const v = exec ? 0.5 * base + 0.5 * (dims.correctness ?? 0) : base;
    const cur = comp.get(c.competency) ?? { skill: c.skill, s: 0, n: 0 };
    cur.s += v;
    cur.n++;
    comp.set(c.competency, cur);
  });
  if (exec) t.skills.forEach((sk) => !Array.from(comp.values()).some((c) => c.skill === sk) && comp.set(`${sk} (implementation)`, { skill: sk, s: dims.correctness ?? 0, n: 1 }));
  const competencies = Array.from(comp.entries()).map(([competency, v]) => ({ competency, skill: v.skill, score: Math.round(v.s / v.n) }));

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (exec && tests) {
    if (tests.compileError) improvements.push(`Your code didn't run: ${tests.compileError}`);
    else if (tests.passed === tests.total) strengths.push(`All ${tests.total} tests pass, including ${tests.hiddenTotal} hidden ones.`);
    else improvements.push(`${tests.total - tests.passed} of ${tests.total} tests fail${tests.hiddenTotal - tests.hiddenPassed ? ` (${tests.hiddenTotal - tests.hiddenPassed} hidden — think about edge cases)` : ""}.`);
  }
  rubric.forEach((r) => {
    if (r.coverage >= 0.75) strengths.push(`${r.label}: covered.`);
    else if (r.coverage < 0.5) improvements.push(`${r.label}: address ${r.missing.slice(0, 2).join(" and ")}.`);
  });
  improvements.push(...q.notes);
  if (!exec && words < 120) improvements.push(`Your answer is short (${words} words). Explain your reasoning and trade-offs in more depth.`);
  if (exec && notes.trim().split(/\s+/).length < 15) improvements.push("Add a few lines of approach notes: decisions, edge cases and security — reviewers value the reasoning.");

  return {
    score,
    passed,
    dimensions: dims,
    tests: tests ? { passed: tests.passed, total: tests.total, hiddenPassed: tests.hiddenPassed, hiddenTotal: tests.hiddenTotal, details: tests.details } : { passed: 0, total: 0, hiddenPassed: 0, hiddenTotal: 0, details: [] },
    competencies,
    strengths: strengths.slice(0, 5),
    improvements: improvements.slice(0, 6),
    source: "offline",
  };
}
