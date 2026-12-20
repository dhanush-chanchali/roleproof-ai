// Readiness for the 60-second demo path: Priya → Frontend Intern, offline engine.
import { SAMPLE_CANDIDATES } from "../src/data/resumes";
import { getJob } from "../src/data/jobs";
import { MOCK_GITHUB } from "../src/data/github";
import { parseResumeOffline } from "../src/lib/fallback/resume";
import { parseJobOffline } from "../src/lib/fallback/job";
import { repoToEvidence, techsnapToEvidence, portfolioToEvidence } from "../src/lib/fallback/proof";
import { buildGraph, type Progress } from "../src/lib/graph";
import { computeMatch } from "../src/lib/match";
for (const id of ["priya", "arjun"]) {
  const c = SAMPLE_CANDIDATES.find((x) => x.id === id)!;
  const p = parseResumeOffline(c.resumeText);
  const j = parseJobOffline(getJob(c.defaultJobId)!.text);
  const ev = [...(MOCK_GITHUB[c.githubUser] || []).map((r) => repoToEvidence(c.githubUser, r)), ...portfolioToEvidence(c.portfolioText), ...techsnapToEvidence(c.techsnapIds)];
  const at = (prog: Progress) => { const m = computeMatch(p, j, buildGraph(p, j, ev, prog)); return `fit ${m.overallFit} · readiness ${m.readiness}%`; };
  const d = (s: string) => ({ questionId: "q", score: 5, answer: "" });
  const v = (s: string) => ({ missionId: "m", repo: "" });
  const graph0 = buildGraph(p, j, ev);
  console.log(`\n== ${p.name}: start ${at({ defended: {}, verified: {} })}`);
  if (id === "priya") {
    console.log("React level:", graph0.skills.find((s) => s.skill === "React")?.level);
    console.log("+ Authentication defended:", at({ defended: { Authentication: d("") }, verified: {} }));
    console.log("+ Testing mission verified:", at({ defended: { Authentication: d("") }, verified: { Testing: v("") } }));
    const all5 = Object.fromEntries(["Responsive Design", "REST APIs", "Authentication", "TypeScript", "Figma"].map((s) => [s, d(s)]));
    console.log("all 5 defended + Testing:", at({ defended: all5, verified: { Testing: v("") } }));
  } else {
    const all5 = Object.fromEntries(["Statistics", "Excel", "Data Cleaning", "Data Visualization", "Pandas"].map((s) => [s, d(s)]));
    console.log("all 5 defended + Statistics mission:", at({ defended: all5, verified: { Statistics: v("") } }));
  }
}
