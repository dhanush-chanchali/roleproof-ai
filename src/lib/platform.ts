/** Agent architecture + Techsnap integration adapters — single source of truth for Settings, docs and the mentor. */
export type IntegrationState = "working" | "simulated" | "planned" | "not-configured";

export const AGENTS = [
  { id: "orchestrator", name: "Central Orchestrator", role: "Understands intent, picks agents, shares structured candidate context, validates every output with zod and asks for confirmation before sensitive actions.", href: "/run", log: ["orchestrator", "career-mentor"] },
  { id: "resume", name: "Resume Intelligence Agent", role: "Parses PDF/DOCX/text into a structured profile with exact source lines and hidden skills.", href: "/resume", log: ["resume"] },
  { id: "job", name: "Job Intelligence Agent", role: "Extracts and weights requirements from a job description or a company's live postings.", href: "/match", log: ["company-intelligence"] },
  { id: "github", name: "GitHub Intelligence Agent", role: "Inspects repositories: languages, frameworks, structure, tests, docs and contribution share.", href: "/github", log: ["github-intelligence", "proof"] },
  { id: "claim", name: "Claim-to-Proof Agent", role: "Maps every resume claim to evidence, flags contradictions and explains the assessment.", href: "/proof", log: [] },
  { id: "achievement", name: "Achievement Elicitation Agent", role: "Interviews the candidate about projects and writes fact-checked, candidate-approved bullets.", href: "/achievements", log: ["achievement-elicitation"] },
  { id: "skillproof", name: "SkillProof Verification Agent", role: "Asks project-specific questions and evaluates technical understanding (0–5).", href: "/defense", log: ["defense", "evaluate"] },
  { id: "simulation", name: "Adaptive Work Simulation Agent", role: "Generates job-derived work samples from evidence gaps, runs and scores submissions, maps results to competencies.", href: "/simulations", log: ["work-simulation"] },
  { id: "certification", name: "Certification Intelligence Agent", role: "Verifies credentials against issuer endpoints (Open Badges) and maps them to requirements.", href: "/certifications", log: ["certification"] },
  { id: "strategist", name: "Career Strategist Agent", role: "Plans missions, the adaptive roadmap, company readiness and what-if comparisons.", href: "/roadmap", log: ["strategy"] },
  { id: "recruiter", name: "Recruiter Intelligence Agent", role: "Builds the Recruiter Evidence Dossier and Recruiter Lens with interview questions.", href: "/dossier", log: [] },
  { id: "learning", name: "Learning Recommendation Agent", role: "Analyses course and test performance, finds weak topics and recommends revision and practice.", href: "/learn", log: [] },
  { id: "jobs", name: "Job Discovery Agent", role: "Searches permitted live job sources and classifies each listing against your evidence.", href: "/jobs", log: ["job-discovery"] },
] as const;

/** Techsnap ecosystem adapters. RoleProof has NO access to Techsnap's private systems; adapters are interfaces with mock data. */
export const TECHSNAP_ADAPTERS: { id: string; name: string; state: IntegrationState; detail: string }[] = [
  { id: "evidence-import", name: "Techsnap evidence import", state: "simulated", detail: "Articles read, quiz scores and certificates are imported from bundled mock data through the same adapter interface a real Techsnap API would implement." },
  { id: "articles", name: "Techsnap articles (learning recs)", state: "simulated", detail: "Recommendations come from a mock catalogue of Techsnap-style articles; links are placeholders until a content feed is provided." },
  { id: "resume-prep", name: "AI Resume Prep", state: "planned", detail: "Expose evidence-backed rewrites and the honesty guard as a service for Techsnap's resume flow." },
  { id: "mock-interviews", name: "AI Mock Interviews", state: "planned", detail: "Feed SkillProof defense questions and dossier interview questions into Techsnap mock interviews." },
  { id: "projects", name: "Projects Showcase", state: "planned", detail: "Pull showcased projects as Proof-of-Work evidence with the candidate's consent." },
  { id: "evalsnap", name: "Evalsnap", state: "planned", detail: "Accept Evalsnap assessment results as Verified evidence once a signed results API exists." },
  { id: "gigs", name: "st. Gigs matching", state: "simulated", detail: "Dashboard gig ranking uses a mock gig list with the real matching engine." },
];
