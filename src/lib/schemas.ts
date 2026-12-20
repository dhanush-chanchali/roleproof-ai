import { z } from "zod";

/* ---------- Evidence levels ---------- */
export const LEVELS = ["CLAIMED", "DEMONSTRATED", "DEFENDED", "VERIFIED"] as const;
export const LevelSchema = z.enum(LEVELS);
export type Level = z.infer<typeof LevelSchema>;
export const LEVEL_RANK: Record<Level, number> = { CLAIMED: 0, DEMONSTRATED: 1, DEFENDED: 2, VERIFIED: 3 };

/* ---------- Resume Intelligence Agent ---------- */
export const ResumeSectionSchema = z.object({ title: z.string(), lines: z.array(z.string()) });

export const CandidateProfileSchema = z.object({
  name: z.string(),
  email: z.string().optional().default(""),
  headline: z.string().optional().default(""),
  education: z.array(z.object({ institution: z.string(), degree: z.string(), period: z.string().optional().default("") })),
  experience: z.array(
    z.object({ title: z.string(), org: z.string(), period: z.string().optional().default(""), bullets: z.array(z.string()) }),
  ),
  projects: z.array(
    z.object({ name: z.string(), description: z.string(), bullets: z.array(z.string()), tech: z.array(z.string()) }),
  ),
  skills: z.array(z.object({ name: z.string(), category: z.string(), sourceLines: z.array(z.string()) })),
  hiddenSkills: z.array(z.object({ name: z.string(), reason: z.string(), sourceLines: z.array(z.string()) })),
  sections: z.array(ResumeSectionSchema),
});
export type CandidateProfile = z.infer<typeof CandidateProfileSchema>;

/* ---------- Job Intelligence Agent ---------- */
export const RequirementSchema = z.object({
  id: z.string(),
  skill: z.string(),
  type: z.enum(["must-have", "nice-to-have"]),
  weight: z.number().min(0).max(5),
  description: z.string(),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const JobRequirementsSchema = z.object({
  role: z.string(),
  company: z.string().optional().default(""),
  seniority: z.enum(["intern", "entry", "junior", "mid", "senior"]),
  requirements: z.array(RequirementSchema).min(1),
  responsibilities: z.array(z.string()),
});
export type JobRequirements = z.infer<typeof JobRequirementsSchema>;

/* ---------- Proof-of-Work Agent ---------- */
export const ProjectEvidenceSchema = z.object({
  id: z.string(),
  source: z.enum(["github", "portfolio", "techsnap"]),
  kind: z.enum(["repo", "portfolio", "article", "quiz", "certificate"]),
  title: z.string(),
  url: z.string().optional().default(""),
  description: z.string(),
  skills: z.array(z.string()),
  meta: z
    .object({
      stars: z.number().optional(),
      languages: z.array(z.string()).optional(),
      lastCommit: z.string().optional(),
      score: z.number().optional(),
      /** Private GitHub repository — never shown to recruiters unless the candidate opts in. */
      private: z.boolean().optional(),
    })
    .optional()
    .default({}),
});
export type ProjectEvidence = z.infer<typeof ProjectEvidenceSchema>;
export const ProofOfWorkSchema = z.object({
  items: z.array(ProjectEvidenceSchema),
  notice: z.string().optional().default(""),
});
export type ProofOfWork = z.infer<typeof ProofOfWorkSchema>;

/* ---------- Evidence graph (deterministic) ---------- */
export type SourceRef = {
  id: string;
  type: "resume" | "hidden" | "github" | "portfolio" | "techsnap" | "defense" | "mission" | "simulation" | "certification" | "learning";
  label: string;
  quote: string;
};
export type SkillNode = {
  skill: string;
  category: string;
  level: Level;
  confidence: number;
  explicit: boolean;
  hidden: boolean;
  sources: SourceRef[];
  requiredBy: string[];
};
export type EvidenceGraph = { skills: SkillNode[] };

/* ---------- Matching ---------- */
export const MatchStatusSchema = z.enum(["met", "partial", "hidden", "missing"]);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;
export type RequirementMatch = {
  reqId: string;
  skill: string;
  type: Requirement["type"];
  weight: number;
  status: MatchStatus;
  level: Level | null;
  confidence: number;
  evidence: SourceRef[];
  reasoning: string;
};
export type Subscores = {
  skills: number;
  experienceRelevance: number;
  projects: number;
  impact: number;
  atsReadability: number;
  seniorityFit: number;
};
export type MatchResult = {
  overallFit: number;
  readiness: number;
  verdict: "Strong" | "Moderate" | "Weak";
  why: string;
  subscores: Subscores;
  requirements: RequirementMatch[];
};
export type Buckets = { proven: string[]; unproven: string[]; hidden: string[]; missing: string[] };

/* ---------- Defense Agent ---------- */
export const DefenseQuestionSchema = z.object({
  id: z.string(),
  skill: z.string(),
  project: z.string(),
  question: z.string(),
  whatAGoodAnswerCovers: z.array(z.string()).min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
});
export type DefenseQuestion = z.infer<typeof DefenseQuestionSchema>;
export const DefenseSetSchema = z.object({ questions: z.array(DefenseQuestionSchema).max(5) });

export const AnswerEvaluationSchema = z.object({
  questionId: z.string(),
  score: z.number().min(0).max(5),
  feedback: z.string(),
  coveredPoints: z.array(z.string()),
  missingPoints: z.array(z.string()),
  tip: z.string().optional().default(""),
});
export type AnswerEvaluation = z.infer<typeof AnswerEvaluationSchema>;

/* ---------- Career Strategist ---------- */
export const MissionSchema = z.object({
  id: z.string(),
  skill: z.string(),
  title: z.string(),
  summary: z.string(),
  steps: z.array(z.string()).min(1),
  acceptanceCriteria: z.array(z.string()).min(1),
  estimatedHours: z.number().min(0.5).max(40),
});
export type Mission = z.infer<typeof MissionSchema>;

export const LearningRecSchema = z.object({ articleId: z.string(), skill: z.string(), reason: z.string() });
export type LearningRec = z.infer<typeof LearningRecSchema>;

export const ResumeImprovementSchema = z.object({
  id: z.string(),
  section: z.string(),
  original: z.string(),
  improved: z.string(),
  evidenceUsed: z.array(z.string()),
  needsConfirmation: z.boolean(),
  confirmationQuestion: z.string().optional().default(""),
  claimedSkill: z.string().optional().default(""),
});
export type ResumeImprovement = z.infer<typeof ResumeImprovementSchema>;

export const StrategySchema = z.object({
  missions: z.array(MissionSchema),
  learning: z.array(LearningRecSchema),
  improvements: z.array(ResumeImprovementSchema),
});
export type Strategy = z.infer<typeof StrategySchema>;

export const MissionVerificationSchema = z.object({
  missionId: z.string(),
  passed: z.boolean(),
  feedback: z.string(),
  criteriaMet: z.array(z.string()),
  criteriaMissed: z.array(z.string()),
});
export type MissionVerification = z.infer<typeof MissionVerificationSchema>;

/* ---------- Workspace inputs ---------- */
export const WorkspaceInputSchema = z.object({
  resumeText: z.string().min(80, "Resume looks too short. Paste the full text or upload a PDF/DOCX."),
  jdText: z.string().min(60, "Job description looks too short. Paste the full JD or pick a sample."),
  githubUser: z.string().optional().default(""),
  portfolioText: z.string().optional().default(""),
  techsnapIds: z.array(z.string()).optional().default([]),
  sampleId: z.string().optional().default(""),
});
export type WorkspaceInput = z.infer<typeof WorkspaceInputSchema>;

/* ---------- Orchestrator ---------- */
export const AGENT_IDS = ["resume", "job", "proof", "graph", "match", "classify", "defense", "strategist"] as const;
export type AgentId = (typeof AGENT_IDS)[number];
export type AgentStatus = "queued" | "running" | "done" | "error";
export type AgentEvent = { type: "agent"; agent: AgentId; status: AgentStatus; summary: string; source?: "llm" | "offline" | "cache" };

export type RunResult = {
  profile: CandidateProfile;
  job: JobRequirements;
  proof: ProofOfWork;
  defense: DefenseQuestion[];
  strategy: Strategy;
  offline: boolean;
  ranAt: string;
};
