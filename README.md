# RoleProof AI

> **Don't just claim your skills. Prove them. Match them. Build your career.**

RoleProof AI is an agentic career-intelligence platform. It connects what a candidate's resume **claims**, what they've actually **built**, what they can **demonstrate**, and what employers **require right now** — then tells them what to prove next and which real jobs to apply for.

Built for the **st. Product Hackathon 2026, Challenge 06: Techsnap — AI Resume Intelligence**. Write-up: [docs/SUBMISSION.md](docs/SUBMISSION.md) · system design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Every skill carries an evidence level:

| Level | Earned by | Color |
|---|---|---|
| **Claimed** | Only stated in the resume | grey |
| **Demonstrated** | GitHub, project or portfolio evidence | blue |
| **Defended** | Answered project-specific questions well (≥ 4/5) | purple |
| **Verified** | Passed a mission or work simulation, or holds an issuer-verified credential | green |

## Four signature innovations

1. **Claim-to-Proof Intelligence Engine** (`/proof`) — each claim is traced to repos, projects, assessments and credentials and labelled *Supported · Partially supported · Needs validation · Implied — not claimed*, with reasons, sources and flagged contradictions.
2. **Achievement Elicitation Agent** (`/achievements`) — interviews the candidate about each project and writes stronger bullets from **confirmed answers only**; a fact check blocks invented numbers, users, revenue or skills. Side-by-side review; nothing is saved without approval.
3. **Adaptive Job-Specific Work Simulation** (`/simulations`) — a realistic task derived from the target job and the candidate's evidence gap (debug an API, write the SQL, review code…), run against hidden tests in a sandboxed worker or in-browser SQLite, scored on six dimensions and mapped to job competencies.
4. **Recruiter Evidence Dossier** (`/dossier`) — Recruiter Lens, requirement-level evidence, unverified claims and interview questions. Export as PDF or share as an expiring, revocable link, only after explicit consent.

## Everything else

| Area | Screens |
|---|---|
| Resume Intelligence | `/workspace` upload (PDF/DOCX/paste) · `/resume` evidence-backed rewrites, **builder with 3 ATS-safe templates**, **ATS check**, PDF export |
| Job & company intelligence | `/match` contextual fit · `/companies` company explorer, skill demand from live postings, readiness report, what-if comparison |
| Job discovery | `/jobs` live openings from permitted feeds, labelled *Strong match · Potential match · Stretch opportunity · Not currently suitable* · `/applications` 8-stage tracker with notes and reminders |
| Proof of work | `/github` repository intelligence (consented connect, public/private scopes) · `/graph` evidence graph · `/defense` SkillProof questions |
| Career | `/roadmap` adaptive weekly roadmap · `/plan` skill missions · `/passport` Living Skill Passport |
| Learning | `/learn` free, original courses with live learning analysis · `/tests` timed mock tests · `/cheatsheets` |
| Credentials | `/certifications` add by link, file (PDF/PNG/JPG/WebP) or pasted text · **AI-generation & editing check** (C2PA/IPTC markers, generator metadata, PDF edits, misspelled issuers, off-brand links) · issuer verification (Credly Open Badges); never "verified" from a file alone |
| Mentor | `/mentor` 24/7 AI Career Mentor — RAG with cited sources, live jobs, an honest "I don't know" |
| Platform | Simple email sign-in (no password) or a guest demo, JWT session with rotating refresh tokens, streaks · XP · badges, `/settings` for privacy, integrations and agent runs |

---

## Run it

Node.js **18.17+**.

```bash
npm install
cp .env.example .env.local   # optional — the app runs fully offline with no keys
npm run dev
```

Open <http://localhost:3000> and click **Try a sample in 10 seconds**. It creates a private guest session and runs Priya's sample. To use your own resume, **Get started free** creates an account.

### Keys (all optional in development)

[.env.example](.env.example) lists every variable. Production needs at least `JWT_SECRET` and `APP_URL`.

| Feature | Without keys | With keys |
|---|---|---|
| AI agents & mentor | Deterministic offline analyzers (labelled in the UI) | `ANTHROPIC_API_KEY`, or `ant auth login` + `LLM_PROVIDER=anthropic`; OpenAI and Gemini also supported |
| Jobs | Arbeitnow, Remote OK, Jobicy, company boards (keyless) | + Adzuna, Jooble |
| GitHub analysis | 60 requests/hour | `GITHUB_TOKEN` |

Model calls are server-only, return strict JSON validated with zod, retry once and time out after 45 s. If a call fails, the agent falls back to the offline analyzer and the UI says so. The default Anthropic model is `claude-opus-5-5`, with server-side refusal fallbacks enabled.

**Demo mode** (header switch) forces precomputed results. The three sample candidates always use bundled, clearly labelled data.

---

## 60-second demo script

> *"Priya's resume **claims** React. RoleProof found her GitHub repo → **Demonstrated**. It asked how she handled login in her fest website, and she answered well → **Defended**. She completed a 2-hour testing mission → **Verified**. Her readiness went from **61% to 78%**, and every point is backed by proof."*

| Time | Screen | Do | Say |
|---|---|---|---|
| 0:00 | `/` | **Try a sample in 10 seconds** | "Priya is a CSE fresher applying for a Frontend Intern role." |
| 0:05 | `/run` | Let the agent timeline play | "Agents read her resume, the JD, her GitHub and her Techsnap history in parallel." |
| 0:12 | `/match` | Point at the fit ring, click the **React** row | "React isn't just claimed. Her repo proves it, so it's *Demonstrated*." |
| 0:20 | `/defense` | **Authentication** card → **Fill sample answer** → **Evaluate** | "It asks about *her* project. 5/5 → *Defended*." |
| 0:30 | `/plan` | Testing mission → **Start** → **Fill sample submission** → **Submit** | "A 2-hour mission closes her biggest gap → *Verified*." |
| 0:40 | `/dashboard` | **Reassess now** | "Readiness **61% → 78%**, and *What changed* lists every skill that moved." |
| 0:48 | `/dossier` | Show the Recruiter Lens | "Recruiters see what's proven, what isn't, and what to ask, shared only with her consent." |
| 0:55 | `/jobs` | Search "frontend intern" | "And here are real openings right now, ranked by her evidence." |

The second sample, **Arjun → Data Analyst**, goes 62% → 80% after the same steps (five defenses plus the A/B-test mission).

---

## Project layout

```
src/
  app/          pages + API routes (auth, orchestrate, github, jobs, companies, simulation, mentor, dossier, …)
  components/   ui/ design system · shell/ · one folder per area
  data/         sample resumes, JDs, mock GitHub, companies directory, courses, mock tests, cheat sheets, challenges
  lib/          schemas (zod) · llm · agents/ · fallback/ · graph · match · claims · roadmap · dossier · rag/ · server/ · auth/
scripts/        offline engine checks (npx tsx)
docs/           SUBMISSION.md · ARCHITECTURE.md
```

Accounts, sessions, share links and agent logs live in `.data/roleproof-db.json` (gitignored). Career state lives in the browser per signed-in user, with every access wrapped in try/catch.

## Checks

```bash
npm run lint
npx tsc --noEmit
npx tsx scripts/engine-check.ts     # parses every sample: profile, match, readiness
npx tsx scripts/answers-check.ts    # every sample answer scores 4+ offline
npx tsx scripts/demo-numbers.ts     # readiness numbers used in the demo script
npm run build                       # stop `npm run dev` first; both write to .next
```
Deployed URL
Vercel: https://skillproof-weld.vercel.app/
Netlify: https://roleproof-ai.netlify.app/


