# RoleProof AI — Architecture

Agentic career intelligence on one evidence graph. This document covers the system shape, the agents, the data model, the API surface, and — because the product's promise is honesty — exactly which integrations are live, simulated or planned.

---

## 1. System overview

```
Browser (Next.js App Router, React, zustand)
 │  client state: workspaces + career state, persisted per signed-in user (localStorage, try/catch, keyed by user + workspace id)
 │  deterministic engines run here too: evidence graph, matching, gap classes, roadmap, ATS check, dossier builder
 ▼
Next.js API routes (Node runtime)          ── all inputs zod-validated · rate-limited · JWT-protected (except /api/auth/*, public dossier)
 ├─ Central Orchestrator  /api/orchestrate (SSE)  → Resume · Job · Proof-of-Work agents in parallel
 ├─ Feature agents        /api/ai-mentor, /api/simulation/*, /api/achievement-discovery, /api/certifications, …
 ├─ Shared inference layer lib/llm.ts → Anthropic | OpenAI | Gemini  (strict JSON, zod-validated, 1 retry, 45 s timeout)
 │                         └─ every agent has a deterministic offline fallback; the UI says which one answered
 ├─ RAG                    lib/rag (BM25 over platform docs, lessons, cheat sheets, company directory + consented profile)
 └─ Server store           .data/roleproof-db.json (atomic writes): users, refresh-token families, email tokens, dossier shares, agent runs
 ▼
External (only permitted sources): GitHub REST · Credly Open Badges API · Arbeitnow · Remote OK · Jobicy ·
Greenhouse/Lever/Ashby public boards · Adzuna/Jooble (keys)
```

**Why this shape.** A hackathon demo must never break, and a career product must never overclaim. So scoring is deterministic and explainable (same input → same output, every number traceable), and generative AI is used where language matters — questions, rewrites, explanations, mentor answers — always behind schema validation and an honesty filter.

## 2. Agents

One orchestrator plus 12 logical agents. Simple deterministic tasks (graph building, scoring) are plain functions, not agents.

| Agent | Does | Generative part | Fallback |
|---|---|---|---|
| Central Orchestrator | Routes intent, runs agents in workflow order, streams progress (SSE), logs every run | Mentor intent routing | Rule-based router |
| Resume Intelligence | PDF/DOCX/text → profile with exact source lines, hidden skills | Extraction | Section parser + 305-skill taxonomy |
| Job Intelligence | JD → weighted must-have / nice-to-have requirements | Extraction | Taxonomy + cue phrases |
| GitHub Intelligence | Languages, frameworks, structure, tests, docs, commit share | — (pure analysis) | Bundled sample repos (labelled) |
| Claim-to-Proof | Maps each claim to evidence → Supported / Partial / Needs validation / Contradiction | Explanations | Deterministic |
| Achievement Elicitation | Interviews about a project; drafts bullets from confirmed answers only | Bullet drafting | Template drafting; `factCheck` blocks unconfirmed numbers/skills either way |
| SkillProof Verification | Project-specific questions; scores answers 0–5 | Questions + grading | Rubric keyword grader |
| Adaptive Work Simulation | Job- and gap-derived challenge; hidden tests; 6-dimension score | Reviewer feedback text only | Score is always deterministic |
| Certification Intelligence | Checks issuer APIs; records source + date | — | Status "pending"/"candidate-provided" |
| Career Strategist | Missions, roadmap, resume improvements with honesty guard | Rewrites | Rule-based plan |
| Recruiter Intelligence | Evidence dossier + Recruiter Lens + interview questions | — | Deterministic |
| Learning Recommendation | Courses, lessons, cheat sheets for gaps; weak-topic analysis | — | Deterministic |
| Job Discovery | Searches permitted feeds, de-duplicates, classifies fit | — | Official search links |

Every run is logged (`DbAgentRun`: agent, duration, source = llm/offline/live/cache, ok) and visible in **Settings → Agent architecture**.

## 3. Evidence model

`CLAIMED → DEMONSTRATED → DEFENDED → VERIFIED`

- **Demonstrated** — repository/project/portfolio evidence. *Code presence is never treated as proof of authorship*: repo cards show commit share and flag forks.
- **Defended** — answered a project-specific question with score ≥ 4/5.
- **Verified** — passed a mission, a work simulation (≥ 70), or holds an issuer-verified credential.
- **Learning** (courses, quizzes, mock tests) raises confidence and XP but never the level.
- Certificates are "verified" only when the issuer's API confirms them **and** the recipient hash matches the account's verified email.
- **Authenticity signals** (advisory, never change status): file metadata only — C2PA/IPTC `trainedAlgorithmicMedia`, Stable Diffusion/ComfyUI prompt chunks, generator names in Software/Producer/CreatorTool, design/office editors, PDF incremental saves and late modification dates, digital signatures — plus text checks for template placeholders, misspelled issuer brands, link domains that don't belong to the issuer, and impossible dates. Stripped metadata is reported as "can't be checked", never as "not AI".

## 4. Data model

Server (`src/lib/server/db.ts`)

| Entity | Key fields |
|---|---|
| `DbUser` | id, name, email, role (`candidate`/`admin`), isDemo |
| `DbRefresh` | token hash, family id, rotated/revoked, expiry — rotation with reuse detection |
| `DbEmailToken` | hash, kind (`verify`/`reset`), expiry, usedAt |
| `DbShare` | sha256(token), encrypted token, userId, dossier snapshot, expiry, views, revokedAt |
| `DbAgentRun` | agent, at, ms, source, ok, note |

Client, per user (`src/lib/store.ts`, `src/lib/career.ts`)

| Entity | Maps to |
|---|---|
| `Workspace` | CandidateProfile, Resume, JobRequirement, ProjectEvidence/RepositoryEvidence, SkillEvidence graph, SkillAssessment (`evaluations`), missions, improvements, Interview (achievements), ResumeDraft, reassessment history |
| `CareerState.learning / tests` | Course, Lesson, Quiz, LearningProgress, mock-test attempts |
| `certs` | Certification (status, source, checkedAt) |
| `sims` | WorkSimulation + SimulationSubmission |
| `applications` | JobApplication (8 statuses, notes, reminder) |
| `targets` | saved company/role targets for what-if comparison |
| `activity` | streaks, XP, badges (derived; opening the app earns nothing) |
| `chats` | Conversation (messages with sources, agent trace) |

Every job record carries: title, company, location, remote, experience level, description, required/preferred skills, source name + URL, posted date, fetched/last-verified time, apply URL and a staleness flag.

## 5. API

All bodies are validated with zod; errors return `{ ok: false, error }` with a meaningful status. Non-GET calls require a same-origin `Origin`.

| Area | Endpoint |
|---|---|
| Auth | `POST /api/auth/login` (name + email, no password; creates the profile on first use) · `logout` · `demo` · `refresh` (rotation) · `GET me` · `GET config` · `PATCH/DELETE account` |
| Resume & job | `POST /api/parse` (PDF/DOCX → text) · `POST /api/orchestrate` (SSE run) · `POST /api/evaluate` · `POST /api/verify` |
| GitHub | `GET /api/github/repos?user=` · `POST /api/github/analyze` |
| Companies | `GET /api/companies/search?q=` · `GET /api/companies/{id}/skills?role=` (live postings → demand table with source, date, sample size, confidence) |
| Jobs | `GET /api/jobs/search?q=&location=&remote=&level=&type=` |
| Verification | `POST /api/achievement-discovery/interview` · `POST /api/simulation/generate` · `POST /api/simulation/evaluate` · `POST /api/certifications/analyze` (file or text → fields + authenticity signals) · `POST /api/certifications/verify` (issuer check) |
| Learning | `GET/POST /api/mock-tests` (answers never sent to the client; graded server-side) |
| Mentor | `POST /api/ai-mentor/chat` (RAG + optional live jobs) |
| Dossier | `GET/POST/DELETE /api/dossier/share` (consent required, expiring, revocable) · `GET /api/dossier/public/{token}` |
| Platform | `GET /api/integrations` · `GET /api/agents/runs` · `GET /api/status` |

Company readiness, gap classes, roadmap, ATS check and the application tracker are deterministic and run client-side over the user's own data, so no API is needed for them.

## 6. Security

- Access JWT (HS256, 15 min) in an HttpOnly `SameSite=Lax` cookie; opaque refresh token (path `/api/auth`) rotated on every use; reuse of an old token revokes the whole family.
- Middleware protects every page and API; role-based checks on the server; users only ever read their own records.
- Sign-in is deliberately simple for the prototype: an email opens its profile with no password, so anyone who knows an email can open that profile. Add a password or a sign-in link before storing real candidate data.
- Rate limits per IP and per user; client IP from `x-real-ip` on Vercel or `TRUST_PROXY` hops, never a spoofable header.
- Secrets live only in server env. Dossier links are stored hashed; the shareable URL is encrypted at rest.
- GitHub: public repositories only, read by username. No GitHub sign-in.
- Delete account removes the user's server records; "Clear device data" wipes local state.

## 7. Integrations — status, honestly

| Integration | Status | Notes |
|---|---|---|
| Anthropic / OpenAI / Gemini | Working when a key is set | Offline analyzers otherwise; UI shows the source of each answer |
| GitHub REST | Working | Unauthenticated 60 req/h; set `GITHUB_TOKEN` for more. Sample handles always use bundled, labelled data |
| Credly (Open Badges 2.0) | Working | Other issuers (Coursera, Microsoft Learn, …) have no public verification API → "pending" with a link to check manually |
| Job feeds: Arbeitnow, Remote OK, Jobicy, Greenhouse/Lever/Ashby boards | Working | Public, keyless feeds; every listing names and links its source |
| Adzuna, Jooble | Working when keys set | |
| LinkedIn, Indeed, Naukri, Internshala, Wellfound, Google Jobs | Link-out only | No permitted public API — we open their official search page with your query instead of scraping |
| Techsnap evidence import, Techsnap articles, st. Gigs | Simulated | Mock data behind the adapter interface a real API would implement |
| Techsnap AI Resume Prep, Mock Interviews, Projects Showcase, Evalsnap | Planned | Adapters described in Settings; no private Techsnap access is claimed |

## 8. Known limitations

- Server store is a single JSON file — swap for Postgres (same entity shapes) before multi-instance deployment.
- Career state lives in the browser per user; a sync endpoint is the next step for cross-device use.
- Company skill demand is computed only for companies with a public board feed; others show their careers page and no invented requirements.
- Readiness and fit scores summarise evidence; they are not hiring predictions.
