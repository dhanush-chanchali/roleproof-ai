import initSqlJs from "sql.js";
import { SIM_TEMPLATES } from "../src/data/simulations.ts";
import { runJsTests, scoreRubric, sqlRowsEqual } from "../src/lib/simulation/core.ts";
import { TAXONOMY } from "../src/lib/taxonomy.ts";

type Row = { id: string; kind: string; role: string; result: string; ok: boolean };
const rows: Row[] = [];
const names = new Set(TAXONOMY.map((t) => t.name));
const ids = new Set<string>();

// Deliberately naive queries (must give a different result than the reference).
const NAIVE: Record<string, string> = {
  "data-sql-top-customers": "SELECT c.name, SUM(o.amount) AS revenue, COUNT(*) AS orders FROM customers c JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY revenue DESC LIMIT 3",
  "data-sql-category-having":
    "SELECT p.category, SUM(s.qty*s.unit_price) AS revenue, COUNT(DISTINCT p.id) AS products_sold FROM products p JOIN sales s ON s.product_id=p.id GROUP BY p.category HAVING SUM(s.qty*s.unit_price)>=1000 ORDER BY revenue DESC",
};

const SQL = await initSqlJs();
const runSql = (schema: string, q: string): unknown[][] => {
  const db = new SQL.Database();
  try {
    db.exec(schema);
    const r = db.exec(q);
    return r[0]?.values ?? [];
  } finally {
    db.close();
  }
};

for (const t of SIM_TEMPLATES) {
  const problems: string[] = [];
  let detail = "";
  if (ids.has(t.id)) problems.push("duplicate id");
  ids.add(t.id);
  for (const s of [...t.skills, ...t.rubric.map((r) => r.skill)]) if (!names.has(s)) problems.push(`unknown skill "${s}"`);
  if (t.rubric.length < 3 || t.rubric.length > 5) problems.push("rubric size");
  if (t.requirements.length < 3 || t.requirements.length > 6) problems.push("requirements count");
  if (t.constraints.length < 2 || t.constraints.length > 4) problems.push("constraints count");
  for (const r of t.rubric) if (r.keywords.length < 2 || r.keywords.length > 4 || r.weight < 1 || r.weight > 3) problems.push(`rubric ${r.id} shape`);

  if (t.kind === "js-function" || t.kind === "js-debug") {
    const tests = t.tests ?? [];
    if (!t.entry) problems.push("missing entry");
    if (tests.length < 5 || tests.length > 9) problems.push(`test count ${tests.length}`);
    if (tests.filter((x) => x.hidden).length < 2) problems.push("<2 hidden");
    if (!tests.some((x) => x.edge)) problems.push("no edge test");
    const ref = await runJsTests(t.reference, t.entry!, tests);
    if (ref.compileError) problems.push(`reference compile: ${ref.compileError}`);
    const refFail = ref.results.filter((r) => !r.passed);
    for (const f of refFail) problems.push(`ref fails "${f.name}" ${f.error ?? `got ${f.received} exp ${f.expected}`}`);
    const st = await runJsTests(t.starter, t.entry!, tests);
    if (st.compileError) problems.push(`starter compile: ${st.compileError}`);
    else if (st.results.every((r) => r.passed)) problems.push("starter passes everything");
    const cov = scoreRubric(t.reference, t.rubric);
    const avg = cov.reduce((a, c) => a + c.coverage, 0) / cov.length;
    detail = `ref ${ref.results.length - refFail.length}/${ref.results.length}, starter ${st.results.filter((r) => r.passed).length}/${st.results.length}, rubric ${avg.toFixed(2)}`;
    if (avg < 0.7) problems.push(`reference rubric coverage ${avg.toFixed(2)}`);
  } else if (t.kind === "sql-query") {
    if (!t.sql) problems.push("missing sql");
    else {
      try {
        const out = runSql(t.sql.schema, t.sql.reference);
        if (out.length < 2) problems.push("reference returns <2 rows");
        const naive = NAIVE[t.id];
        if (!naive) problems.push("no naive query in script");
        else {
          const n = runSql(t.sql.schema, naive);
          if (sqlRowsEqual(n, out, t.sql.orderMatters).passed) problems.push("naive query matches reference");
        }
        detail = `${out.length} rows`;
      } catch (e) {
        problems.push(`sql error: ${(e as Error).message}`);
      }
      if (t.sql && t.reference.trim() !== t.sql.reference.trim()) problems.push("reference != sql.reference");
    }
    const cov = scoreRubric(t.reference, t.rubric);
    const avg = cov.reduce((a, c) => a + c.coverage, 0) / cov.length;
    detail += `, rubric ${avg.toFixed(2)}`;
    if (avg < 0.7) problems.push(`reference rubric coverage ${avg.toFixed(2)}`);
  } else {
    const cov = scoreRubric(t.reference, t.rubric);
    const avg = cov.reduce((a, c) => a + c.coverage, 0) / cov.length;
    detail = `rubric ${avg.toFixed(2)}`;
    if (avg < 0.7) problems.push(`rubric coverage ${avg.toFixed(2)} missing: ${cov.flatMap((c) => c.missing).join("|")}`);
  }
  rows.push({ id: t.id, kind: t.kind, role: t.roles.join("/"), result: problems.length ? `FAIL ${problems.join("; ")}` : `ok (${detail})`, ok: problems.length === 0 });
}

console.table(rows.map(({ id, kind, role, result }) => ({ id, kind, role, result })));
const bad = rows.filter((r) => !r.ok).length;
console.log(`sim-check: ${rows.length - bad}/${rows.length} templates passed${bad ? ` (${bad} FAILED)` : ""}`);
process.exit(bad ? 1 : 0);
