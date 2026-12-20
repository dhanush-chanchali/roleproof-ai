export type RepoSummary = { name: string; description: string; private: boolean; fork: boolean; stars: number; pushedAt: string; language: string | null; url: string };

export type RepoAnalysis = {
  name: string;
  url: string;
  description: string;
  private: boolean;
  stars: number;
  forks: number;
  pushedAt: string;
  createdAt: string;
  license: string | null;
  topics: string[];
  languages: { name: string; pct: number }[];
  frameworks: string[];
  manifests: string[];
  structure: { tests: boolean; ci: boolean; docker: boolean; docs: boolean; env: boolean; srcDir: boolean; rootFiles: string[] };
  readme: { present: boolean; words: number; headings: number; setup: boolean; demo: boolean; excerpt: string };
  contribution: { yourCommits: number; totalCommits: number; share: number | null; contributors: number } | null;
  skills: string[];
  quality: number;
  signals: string[];
  cautions: string[];
};

export type GithubAnalyzeResult = { ok: true; user: string; authenticated: boolean; snapshot: boolean; notice: string; repos: RepoAnalysis[]; rateRemaining: number | null; analysedAt: string };
