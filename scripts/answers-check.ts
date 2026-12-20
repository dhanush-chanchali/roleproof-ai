import { QUESTIONS } from "../src/lib/fallback/templates";
import { evaluateAnswerOffline, sampleAnswer } from "../src/lib/fallback/defense";
const bad: string[] = [];
for (const [skill, t] of Object.entries(QUESTIONS)) {
  const q = { id: "q", skill, project: "Sample Project", question: t.q, whatAGoodAnswerCovers: t.covers, difficulty: t.difficulty };
  const e = evaluateAnswerOffline(q, sampleAnswer(q));
  if (e.score < 4) bad.push(`${skill}: ${e.score} missing=${e.missingPoints.join(" | ")}`);
}
console.log(bad.length ? bad.join("\n") : `all ${Object.keys(QUESTIONS).length} sample answers score >= 4`);
