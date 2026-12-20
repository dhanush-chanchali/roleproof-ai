/** Normalised job + company data shared by providers (server) and UI (client). */

export type JobSourceId = "arbeitnow" | "remoteok" | "jobicy" | "greenhouse" | "lever" | "ashby" | "adzuna" | "jooble";

export type JobListing = {
  id: string;
  title: string;
  company: string;
  location: string;
  workplace: "remote" | "hybrid" | "onsite" | "unknown";
  employment: "internship" | "full-time" | "part-time" | "contract" | "unknown";
  level: "intern" | "entry" | "mid" | "senior" | "unknown";
  postedAt: string | null;
  expiresAt?: string | null;
  /** Attribution: every listing links back to its source as the providers' terms require. */
  source: { id: JobSourceId; name: string; url: string };
  url: string;
  applyUrl: string;
  /** Plain text, trimmed. */
  description: string;
  tags: string[];
  salary?: string | null;
  /** When RoleProof fetched / last verified this listing. */
  fetchedAt: string;
  /** Posted more than 30 days ago, or past its expiry date. */
  stale: boolean;
};

export type ProviderStatus = { id: JobSourceId; name: string; ok: boolean; count: number; error?: string; cached?: boolean };

export type JobSearchQuery = {
  q: string;
  location?: string;
  workplace?: "any" | "remote" | "hybrid" | "onsite";
  employment?: "any" | "internship" | "full-time";
  level?: "any" | "intern" | "entry" | "mid";
  company?: string;
};

export type JobSearchResult = {
  ok: true;
  query: JobSearchQuery;
  jobs: JobListing[];
  providers: ProviderStatus[];
  /** Official search pages for platforms without a permitted API (LinkedIn, Indeed, Naukri…). */
  links: { name: string; url: string; note: string }[];
  fetchedAt: string;
};

/* ---------------- Company intelligence ---------------- */
export type AtsRef = { provider: "greenhouse" | "lever" | "ashby"; token: string };

export type CompanyInfo = {
  id: string;
  name: string;
  industry: string;
  hq: string;
  overview: string;
  careersUrl: string;
  /** Public job-board feed the company publishes for embedding (permitted live source). */
  ats: AtsRef | null;
  aliases?: string[];
  /** Directory entry (curated) vs discovered at search time. */
  origin: "directory" | "discovered";
};

export type Demand = "High" | "Medium" | "Low";

export type SkillDemand = { skill: string; category: string; group: SkillGroup; postings: number; share: number; demand: Demand; examples: string[] };
export type SkillGroup = "Languages" | "Frameworks" | "Databases" | "Cloud & DevOps" | "Tools" | "Core competencies" | "Soft skills" | "Other";

export type CompanySkillProfile = {
  company: CompanyInfo;
  role: string;
  /** "live" = parsed from the company's current postings; "pasted" = JDs the candidate supplied. */
  basis: "live" | "pasted";
  source: { name: string; url: string } | null;
  collectedAt: string;
  postingsAnalysed: number;
  postingsTotal: number;
  confidence: "High" | "Medium" | "Low";
  skills: SkillDemand[];
  experience: { label: string; postings: number }[];
  education: { label: string; postings: number }[];
  certifications: { label: string; postings: number }[];
  locations: { label: string; postings: number }[];
  postings: { title: string; url: string; location: string; postedAt: string | null }[];
  notes: string[];
};
