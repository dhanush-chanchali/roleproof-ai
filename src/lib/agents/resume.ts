import { CandidateProfileSchema, type CandidateProfile } from "../schemas";
import { parseResumeOffline } from "../fallback/resume";
import { canonical, categoryOf } from "../taxonomy";
import { withFallback, type AgentCtx } from "./run";

const SYSTEM = `You are the Resume Intelligence Agent of SkillProof. Parse a resume into a structured candidate profile.
Rules:
- skills[]: only skills the resume explicitly states. sourceLines must be copied EXACTLY, character for character, from the resume.
- hiddenSkills[]: skills clearly implied by project/experience descriptions but NOT listed (e.g. "built fest website with login" implies Authentication and REST APIs). Give a one-sentence reason and the exact source lines.
- Never add skills, employers, dates or numbers that are not in the resume.
- sections[]: the resume's sections with their lines, in order.`;

const SHAPE = `{"name":string,"email":string,"headline":string,"education":[{"institution","degree","period"}],"experience":[{"title","org","period","bullets":[string]}],"projects":[{"name","description","bullets":[string],"tech":[string]}],"skills":[{"name","category","sourceLines":[string]}],"hiddenSkills":[{"name","reason","sourceLines":[string]}],"sections":[{"title","lines":[string]}]}`;

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Honesty: keep only source quotes that really appear in the resume, and canonicalize skill names. */
function ground(text: string, p: CandidateProfile): CandidateProfile {
  const hay = norm(text);
  const real = (lines: string[]) => lines.filter((l) => hay.includes(norm(l)));
  const skills = p.skills
    .map((s) => ({ ...s, name: canonical(s.name), category: categoryOf(s.name), sourceLines: real(s.sourceLines) }))
    .filter((s) => s.sourceLines.length > 0);
  const names = new Set(skills.map((s) => s.name));
  const hiddenSkills = p.hiddenSkills
    .map((s) => ({ ...s, name: canonical(s.name), sourceLines: real(s.sourceLines) }))
    .filter((s) => s.sourceLines.length > 0 && !names.has(s.name));
  return { ...p, skills, hiddenSkills };
}

export function runResumeAgent(text: string, ctx: AgentCtx) {
  return withFallback(
    ctx,
    { schema: CandidateProfileSchema, system: SYSTEM, user: `Return JSON shaped like ${SHAPE}\n\nRESUME:\n${text}`, post: (p) => ground(text, p) },
    () => parseResumeOffline(text),
  );
}
