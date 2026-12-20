import { AnswerEvaluationSchema, DefenseSetSchema, type CandidateProfile, type DefenseQuestion, type EvidenceGraph, type MatchResult } from "../schemas";
import { evaluateAnswerOffline, generateDefenseOffline } from "../fallback/defense";
import { canonical } from "../taxonomy";
import { withFallback, type AgentCtx } from "./run";

const GEN_SYSTEM = `You are the SkillProof Defense Agent. Write 3–5 interview questions that test whether the candidate really has the skills they claim.
Rules: target the skills listed as targets (claimed-but-unproven first). EVERY question must name one of the candidate's actual projects or roles from the profile and ask about a concrete decision in it (e.g. "In your fest website, how did you handle user sessions after login?").
Each question: id ("q-<skill-slug>"), skill, project (exact project name from the profile), question, whatAGoodAnswerCovers (3–4 short points), difficulty (easy|medium|hard).`;

export function runDefenseAgent(profile: CandidateProfile, graph: EvidenceGraph, match: MatchResult, ctx: AgentCtx) {
  const offline = generateDefenseOffline(profile, graph, match);
  const projects = [...profile.projects.map((p) => p.name), ...profile.experience.map((e) => `${e.title} at ${e.org}`)];
  return withFallback(
    ctx,
    {
      schema: DefenseSetSchema,
      system: GEN_SYSTEM,
      user: `Return {"questions":[...]}.\nTarget skills (in priority order): ${offline.map((q) => q.skill).join(", ")}\nCandidate projects/roles: ${projects.join(" | ")}\nProject details:\n${profile.projects.map((p) => `- ${p.name}: ${p.bullets.join(" ")}`).join("\n")}`,
      post: (s) => ({ questions: s.questions.filter((q) => projects.some((p) => q.question.toLowerCase().includes(p.toLowerCase().split(/[|,]/)[0].trim().slice(0, 12)))).map((q) => ({ ...q, skill: canonical(q.skill) })) }),
    },
    () => ({ questions: offline }),
  ).then((r) => (r.data.questions.length >= 3 ? { data: r.data.questions, source: r.source } : { data: offline, source: "offline" as const }));
}

const EVAL_SYSTEM = `You are the SkillProof evaluator. Score a candidate's answer to a project-specific technical question from 0 to 5 (0.5 steps).
5 = specific, correct, clearly hands-on; 4 = solid with minor gaps; 3 = right idea but generic; 1–2 = vague or partly wrong; 0 = empty or off-topic.
Return questionId, score, feedback (2 sentences, encouraging and specific), coveredPoints and missingPoints (copied from the rubric), tip (one actionable sentence if score < 4, else "").`;

export function runEvaluateAgent(q: DefenseQuestion, answer: string, ctx: AgentCtx) {
  return withFallback(
    ctx,
    {
      schema: AnswerEvaluationSchema,
      system: EVAL_SYSTEM,
      user: `QUESTION (${q.skill}, project "${q.project}"): ${q.question}\nRUBRIC: ${JSON.stringify(q.whatAGoodAnswerCovers)}\nANSWER: ${answer}\nReturn JSON with questionId "${q.id}".`,
      post: (e) => ({ ...e, questionId: q.id, score: Math.max(0, Math.min(5, Math.round(e.score * 2) / 2)) }),
    },
    () => evaluateAnswerOffline(q, answer),
  );
}

