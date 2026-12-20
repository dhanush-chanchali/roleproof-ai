/**
 * Pure, environment-neutral evaluation core for work simulations.
 * Runs in the browser (inside a Web Worker), in Node scripts and on the server (rubric only).
 * Relative imports only, so Node scripts can load it without the Next.js path alias.
 */
import type { RubricCriterion, SimTest } from "../content/types";

/** Stable JSON: object keys sorted, undefined → null, -0 → 0. */
export function canonicalJSON(v: unknown): string {
  const norm = (x: unknown): unknown => {
    if (x === undefined) return null;
    if (typeof x === "number") return Object.is(x, -0) ? 0 : x;
    if (Array.isArray(x)) return x.map(norm);
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      return Object.keys(o)
        .sort()
        .reduce<Record<string, unknown>>((acc, k) => {
          acc[k] = norm(o[k]);
          return acc;
        }, {});
    }
    return x;
  };
  return JSON.stringify(norm(v));
}

export const deepEqual = (a: unknown, b: unknown) => canonicalJSON(a) === canonicalJSON(b);

export type TestResult = {
  name: string;
  passed: boolean;
  hidden: boolean;
  edge: boolean;
  /** Only filled for visible tests, so hidden expectations never leak. */
  expected?: string;
  received?: string;
  error?: string;
};

export type JsRun = { results: TestResult[]; compileError?: string };

const IDENT = /^[A-Za-z_$][\w$]*$/;
const preview = (v: unknown) => {
  try {
    const s = canonicalJSON(v);
    return s.length > 240 ? `${s.slice(0, 240)}…` : s;
  } catch {
    return String(v);
  }
};

/**
 * Compile candidate code and run every test against `entry`.
 * Call this inside a Web Worker (browser) so an infinite loop can be stopped by terminating the worker.
 */
export async function runJsTests(code: string, entry: string, tests: SimTest[]): Promise<JsRun> {
  if (!IDENT.test(entry)) return { results: [], compileError: "Invalid entry function name." };
  let fn: unknown;
  try {
    const factory = new Function(`"use strict";\n${code}\n;return typeof ${entry} === "function" ? ${entry} : undefined;`);
    fn = factory();
  } catch (e) {
    return { results: [], compileError: e instanceof Error ? `${e.name}: ${e.message}` : "Code does not compile." };
  }
  if (typeof fn !== "function") return { results: [], compileError: `Define a function named \`${entry}\`.` };
  const call = fn as (...args: unknown[]) => unknown;
  const results: TestResult[] = [];
  for (const t of tests) {
    const hidden = !!t.hidden;
    const edge = !!t.edge;
    try {
      const args = JSON.parse(JSON.stringify(t.args)) as unknown[];
      const received = await call(...args);
      const passed = deepEqual(received, t.expected);
      results.push({ name: t.name, passed, hidden, edge, ...(hidden ? {} : { expected: preview(t.expected), received: preview(received) }) });
    } catch (e) {
      results.push({ name: t.name, passed: false, hidden, edge, error: e instanceof Error ? `${e.name}: ${e.message}` : "Threw a non-Error value" });
    }
  }
  return { results };
}

/** Compare two SQL result sets (rows of values). Column names are ignored; values compared loosely (numbers vs numeric strings, rounding to 2dp). */
export function sqlRowsEqual(actual: unknown[][], expected: unknown[][], orderMatters: boolean): { passed: boolean; detail: string } {
  const normVal = (v: unknown) => {
    if (typeof v === "number") return Number.isInteger(v) ? v : Math.round(v * 100) / 100;
    if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) {
      const n = Number(v);
      return Number.isInteger(n) ? n : Math.round(n * 100) / 100;
    }
    return v ?? null;
  };
  const norm = (rows: unknown[][]) => rows.map((r) => JSON.stringify(r.map(normVal)));
  const a = norm(actual);
  const b = norm(expected);
  if (a.length !== b.length) return { passed: false, detail: `Expected ${b.length} row(s), got ${a.length}.` };
  if (actual[0] && expected[0] && actual[0].length !== expected[0].length)
    return { passed: false, detail: `Expected ${expected[0].length} column(s), got ${actual[0].length}.` };
  const A = orderMatters ? a : [...a].sort();
  const B = orderMatters ? b : [...b].sort();
  const i = A.findIndex((x, k) => x !== B[k]);
  if (i === -1) return { passed: true, detail: "Result set matches." };
  return { passed: false, detail: orderMatters && [...a].sort().join() === [...b].sort().join() ? "Right rows, wrong order." : `Row ${i + 1} differs: got ${A[i]}, expected ${B[i]}.` };
}

export type CriterionScore = { id: string; label: string; competency: string; skill: string; dimension: RubricCriterion["dimension"]; coverage: number; matched: string[]; missing: string[] };

/** Keyword-group coverage for each rubric criterion (0–1). */
export function scoreRubric(text: string, rubric: RubricCriterion[]): CriterionScore[] {
  const hay = ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
  return rubric.map((c) => {
    const matched: string[] = [];
    const missing: string[] = [];
    for (const group of c.keywords) {
      const hit = group.find((k) => hay.includes(k.toLowerCase()));
      if (hit) matched.push(hit);
      else missing.push(group[0]);
    }
    const coverage = c.keywords.length ? matched.length / c.keywords.length : 0;
    return { id: c.id, label: c.label, competency: c.competency, skill: c.skill, dimension: c.dimension, coverage, matched, missing };
  });
}
