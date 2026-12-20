"use client";
/** Browser sandbox for simulations: JS in a Web Worker with a hard timeout, SQL in SQLite (sql.js / WASM). */
import type { SimTemplate } from "../content/types";
import { sqlRowsEqual, type JsRun, type TestResult } from "./core";

export async function runJs(t: SimTemplate, code: string, timeoutMs = 4000): Promise<JsRun> {
  if (!t.entry || !t.tests) return { results: [], compileError: "This challenge has no executable tests." };
  const worker = new Worker(new URL("./js.worker.ts", import.meta.url));
  try {
    return await new Promise<JsRun>((resolve) => {
      const timer = setTimeout(() => resolve({ results: [], compileError: `Timed out after ${timeoutMs / 1000}s — check for an infinite loop.` }), timeoutMs);
      worker.onmessage = (e: MessageEvent<JsRun>) => {
        clearTimeout(timer);
        resolve(e.data);
      };
      worker.onerror = (e) => {
        clearTimeout(timer);
        resolve({ results: [], compileError: e.message || "Your code threw before tests could run." });
      };
      worker.postMessage({ code, entry: t.entry, tests: t.tests });
    });
  } finally {
    worker.terminate();
  }
}

type SqlJs = { Database: new () => { run: (s: string) => void; exec: (s: string) => { columns: string[]; values: unknown[][] }[]; close: () => void } };
let sqlPromise: Promise<SqlJs> | null = null;
function loadSql(): Promise<SqlJs> {
  sqlPromise ??= import("sql.js").then((m) => (m.default as unknown as (o: { locateFile: (f: string) => string }) => Promise<SqlJs>)({ locateFile: (f) => `/${f}` }));
  return sqlPromise;
}

export type SqlRun = { results: TestResult[]; compileError?: string; preview?: { columns: string[]; rows: unknown[][] } };

export async function runSql(t: SimTemplate, query: string): Promise<SqlRun> {
  if (!t.sql) return { results: [], compileError: "This challenge has no SQL dataset." };
  const q = query.trim().replace(/;+\s*$/, "");
  if (!q) return { results: [], compileError: "Write a query first." };
  if (!/^\s*(with|select)\b/i.test(q)) return { results: [], compileError: "Only SELECT queries (optionally with WITH/CTEs) are allowed." };
  const SQL = await loadSql();
  const db = new SQL.Database();
  try {
    db.run(t.sql.schema);
    const expected = db.exec(t.sql.reference)[0] ?? { columns: [], values: [] };
    let got: { columns: string[]; values: unknown[][] };
    try {
      got = db.exec(q)[0] ?? { columns: [], values: [] };
    } catch (e) {
      return { results: [], compileError: e instanceof Error ? e.message : "SQL error" };
    }
    const cmp = sqlRowsEqual(got.values, expected.values, t.sql.orderMatters);
    const colsOk = got.columns.length === expected.columns.length;
    return {
      preview: { columns: got.columns, rows: got.values.slice(0, 20) },
      results: [
        { name: "Result set matches the expected rows", passed: cmp.passed, hidden: false, edge: false, expected: `${expected.values.length} row(s)`, received: cmp.detail },
        { name: "Column count matches", passed: colsOk, hidden: false, edge: false, expected: String(expected.columns.length), received: String(got.columns.length) },
        { name: t.sql.orderMatters ? "Rows are in the required order" : "Order-insensitive comparison", passed: cmp.passed, hidden: true, edge: true },
      ],
    };
  } finally {
    db.close();
  }
}
