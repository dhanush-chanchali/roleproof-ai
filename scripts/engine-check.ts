import { SAMPLE_CANDIDATES } from "../src/data/resumes";
import { getJob } from "../src/data/jobs";
import { MOCK_GITHUB } from "../src/data/github";
import { parseResumeOffline } from "../src/lib/fallback/resume";
import { parseJobOffline } from "../src/lib/fallback/job";
import { repoToEvidence, techsnapToEvidence, portfolioToEvidence } from "../src/lib/fallback/proof";
import { buildGraph } from "../src/lib/graph";
import { computeMatch, classify } from "../src/lib/match";
for (const c of SAMPLE_CANDIDATES) {
  const p = parseResumeOffline(c.resumeText);
  const j = parseJobOffline(getJob(c.defaultJobId)!.text);
  const ev = [...(MOCK_GITHUB[c.githubUser]||[]).map(r=>repoToEvidence(c.githubUser,r)), ...portfolioToEvidence(c.portfolioText), ...techsnapToEvidence(c.techsnapIds)];
  const g = buildGraph(p, j, ev);
  const m = computeMatch(p, j, g);
  console.log("====", p.name, "|", p.headline, "|", p.email);
  console.log("sections", p.sections.map(s=>s.title).join(","));
  console.log("edu", JSON.stringify(p.education));
  console.log("exp", p.experience.map(e=>`${e.title} @ ${e.org} (${e.period}) ${e.bullets.length}b`).join("; "));
  console.log("proj", p.projects.map(e=>`${e.name} [${e.tech}]`).join("; "));
  console.log("skills", p.skills.map(s=>s.name).join(", "));
  console.log("hidden", p.hiddenSkills.map(s=>s.name).join(", "));
  console.log("job", j.role, "|", j.company, "|", j.seniority, "|", j.requirements.map(r=>`${r.skill}${r.type==="must-have"?"*":""}`).join(", "));
  console.log("reqs", m.requirements.map(r=>`${r.skill}:${r.status}:${r.level}:${r.confidence}`).join(" | "));
  console.log("fit", m.overallFit, "ready", m.readiness, m.verdict, JSON.stringify(m.subscores));
  console.log("why", m.why);
  console.log("buckets", JSON.stringify(classify(g,m)));
}
