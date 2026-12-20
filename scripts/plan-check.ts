import { SAMPLE_CANDIDATES } from "../src/data/resumes";
import { getJob } from "../src/data/jobs";
import { MOCK_GITHUB } from "../src/data/github";
import { parseResumeOffline } from "../src/lib/fallback/resume";
import { parseJobOffline } from "../src/lib/fallback/job";
import { repoToEvidence, techsnapToEvidence, portfolioToEvidence } from "../src/lib/fallback/proof";
import { buildGraph } from "../src/lib/graph";
import { computeMatch } from "../src/lib/match";
import { generateDefenseOffline, evaluateAnswerOffline, sampleAnswer } from "../src/lib/fallback/defense";
import { strategizeOffline } from "../src/lib/fallback/strategist";
for (const c of SAMPLE_CANDIDATES) {
  const p = parseResumeOffline(c.resumeText);
  const j = parseJobOffline(getJob(c.defaultJobId)!.text);
  const ev = [...(MOCK_GITHUB[c.githubUser] || []).map((r) => repoToEvidence(c.githubUser, r)), ...portfolioToEvidence(c.portfolioText), ...techsnapToEvidence(c.techsnapIds)];
  const g = buildGraph(p, j, ev);
  const m = computeMatch(p, j, g);
  console.log(`\n==== ${p.name} → ${j.role} | fit ${m.overallFit} ready ${m.readiness}`);
  for (const q of generateDefenseOffline(p, g, m)) {
    const s = evaluateAnswerOffline(q, sampleAnswer(q)).score;
    const weak = evaluateAnswerOffline(q, "I used it in my project and it worked well for what we needed.").score;
    console.log(`Q [${q.skill}] (${q.difficulty}) sample=${s} weak=${weak} :: ${q.question}`);
  }
  const st = strategizeOffline(p, g, m, ev);
  st.missions.forEach((x) => console.log(`M [${x.skill}] ${x.title} (${x.estimatedHours}h)`));
  st.learning.forEach((x) => console.log(`L [${x.skill}] ${x.articleId}`));
  st.improvements.forEach((x) => console.log(`I ${x.needsConfirmation ? "FLAG" : "ok  "} ${x.section} :: ${x.improved.slice(0, 150)}`));
}
