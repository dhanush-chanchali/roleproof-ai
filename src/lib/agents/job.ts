import { JobRequirementsSchema } from "../schemas";
import { parseJobOffline } from "../fallback/job";
import { canonical, slug } from "./util";
import { withFallback, type AgentCtx } from "./run";

const SYSTEM = `You are the Job Intelligence Agent of SkillProof. Extract the role, seniority and a de-duplicated list of skill requirements from a job description.
Each requirement: id ("req-<skill-slug>"), skill (short canonical name like "React", "REST APIs", "Testing"), type ("must-have" or "nice-to-have"), weight (3 for must-have, 1 for nice-to-have), description (the JD line it came from).
seniority is one of intern|entry|junior|mid|senior. responsibilities: short list from the JD.`;

const SHAPE = `{"role","company","seniority","requirements":[{"id","skill","type","weight","description"}],"responsibilities":[string]}`;

export function runJobAgent(text: string, ctx: AgentCtx) {
  return withFallback(
    ctx,
    {
      schema: JobRequirementsSchema,
      system: SYSTEM,
      user: `Return JSON shaped like ${SHAPE}\n\nJOB DESCRIPTION:\n${text}`,
      post: (j) => {
        const seen = new Set<string>();
        const requirements = j.requirements
          .map((r) => ({ ...r, skill: canonical(r.skill), id: `req-${slug(canonical(r.skill))}` }))
          .filter((r) => (seen.has(r.skill) ? false : (seen.add(r.skill), true)));
        return { ...j, requirements };
      },
    },
    () => parseJobOffline(text),
  );
}
