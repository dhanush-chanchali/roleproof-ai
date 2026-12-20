# RoleProof AI: Submission

**st. Product Hackathon 2026 · Challenge 06: Techsnap — AI Resume Intelligence**
**Tagline:** Don't just claim your skills. Prove them. Match them. Build your career.

---

## A. Problem definition

**The problem.** A student's resume is a list of claims. Recruiters can't tell "I know React" from "I've shipped React", so they lean on keyword filters. Keyword filters reward whoever pastes the most buzzwords, so students learn to stuff resumes, and AI resume tools make that easier by inventing experience. The signal gets worse for everyone.

At the same time, students can't see what a specific employer actually asks for today, can't tell which of their gaps matter, and apply blind to dozens of listings scattered across job sites.

**Who has it.**
- **Students and freshers** (Priya, final-year CSE). They have real work — a fest website, a GitHub repo, Techsnap quizzes — but none of it shows up as proof, and they can't tell which gaps matter for a specific role or company.
- **Career switchers** (Sneha, mechanical → software). Their projects prove more than their job titles say, but keyword matching can't see it.
- **Recruiters and gig posters.** They need to know who can actually do the work before they spend interview time.

**Why it matters.** Capable students get filtered out for lacking polish, and polished resumes get through without substance. Techsnap's learning (articles, quizzes, courses, certificates) and Student Tribe's st. Gigs sit next to each other without connecting: finishing a quiz doesn't change how a student looks to an employer.

**Our reframe.** A skill isn't present or absent; it has an **evidence level**: *Claimed* → *Demonstrated* (repo/project) → *Defended* (answered questions about their own project) → *Verified* (passed a mission, a job-specific work simulation, or holds an issuer-verified credential). RoleProof measures that level honestly, compares it with what employers currently ask for, and helps the student raise it.

RoleProof answers five questions:
1. What skills do I actually have?
2. What does my target company require?
3. How do my projects prove my capabilities?
4. What am I missing for this role?
5. Which real openings should I apply for right now?

---

## B. User journey

**How they discover it.**
- From Techsnap, after a quiz, article or course: "Turn this into proof for your target job."
- From an st. Gig or a job listing: "Check your fit". The listing's skills become the target.
- From the landing page, where one click starts a private demo session with a fully worked sample.

**What they do.**
1. **Sign in**: enter a name and email (no password), or open a one-click guest demo.
2. **Set up a workspace** (about 2 minutes): upload a PDF/DOCX or paste the resume; paste a JD or pick a company role; optionally add GitHub and Techsnap evidence.
3. **Watch the agents work** (`/run`): a live timeline of the orchestrator and its agents.
4. **Understand the match** (`/match`, `/proof`, `/graph`): fit, verdict and a plain-English WHY; every claim traced to its evidence by the **Claim-to-Proof engine**; gaps classified as communication, evidence, transferable or actual skill gaps.
5. **Prove it**:
   - `/github`: connect GitHub with explicit consent and analyse real repositories (languages, frameworks, tests, docs, commit share).
   - `/defense`: answer questions about *their own* projects; ≥ 4/5 → *Defended*.
   - `/simulations`: an **adaptive, job-specific work simulation** built from the target role and their gap; passing → *Verified*.
   - `/certifications`: add a credential by link, file or pasted text; RoleProof flags AI-generated or edited files and inconsistent details, then checks with the issuer.
6. **Say it better** (`/achievements`, `/resume`): the **Achievement Elicitation Agent** interviews them about each project and drafts bullets from confirmed answers only; the resume builder offers three ATS-safe templates and an ATS check.
7. **Aim at a company** (`/companies`): skill demand computed from that company's live public postings (with source, date and sample size), a readiness report, and a what-if comparison across target companies.
8. **Plan and learn** (`/roadmap`, `/learn`, `/tests`, `/cheatsheets`): an adaptive weekly roadmap, free courses with live learning analysis, timed mock tests and cheat sheets.
9. **Apply** (`/jobs`, `/applications`): live openings from permitted sources, each labelled Strong match, Potential match, Stretch opportunity or Not currently suitable with the reason; a tracker for every application.
10. **Share** (`/dossier`, `/passport`): a **Recruiter Evidence Dossier** with a Recruiter Lens, as a PDF or an expiring, revocable link, only after explicit consent.
11. **Ask anytime** (`/mentor`): the AI Career Mentor answers from their profile and our content with cited sources, and says so when it doesn't know.

**The outcome.** In the Priya sample, readiness goes **61% → 78%** after five defended answers and one 2-hour mission; in the Arjun sample, **62% → 80%**. The student leaves with an evidence-backed resume, a recruiter-ready dossier, a roadmap, a shortlist of real openings, and a clear next action.

---

## C. UI/UX notes

**Design system first.**
- **Theme:** Midnight Navy surfaces with a Champagne Gold accent, plus a full light theme.
- **Tokens:** every color is an HSL CSS variable, so opacity modifiers work in both themes.
- **Components:** Button, Card, Badge, LevelBadge, Input/Textarea/Field, Stepper, Tabs, Switch, Progress, Skeleton, Toast, EmptyState, ErrorState, Notice, Dialog, Sheet, Tooltip, CodeEditor. Small and typed, no `any`.

**Navigation.** A grouped sidebar — Overview, Intelligence, Prove, Career, Learn, Profile — keeps 20+ screens findable without crowding; a workspace switcher sits at the top and the mentor is one click away on every page.

**One color language.** Claimed grey, Demonstrated blue, Defended purple, Verified green — the same in chips, graph nodes, charts, the passport and the dossier.

**Motion with a purpose.** Score rings count up, agent cards pulse while running, a level-upgrade animation plays the moment a skill moves, and reassessment animates before → after.

**Every state is handled.**

| Situation | What the user sees |
|---|---|
| No workspace yet | A welcome screen with sample candidates and a setup shortcut |
| Loading / processing | Skeletons shaped like the page; live timelines for agent runs and simulations |
| Bad file, empty JD, invalid input | Field-level message that says what to do |
| GitHub user not found / rate-limited | Friendly notice; sample users use bundled, labelled data |
| LLM failure, timeout or invalid JSON | One retry, then the offline analyzer; the UI says which one answered |
| Job feed down / no results | Per-source status plus links to official job-site searches |
| Not signed in / session expired | Silent token refresh, else redirect to sign-in and back |
| Revoked or expired dossier link | A clear "link expired or revoked" page |
| Certificate file without metadata | "AI use can't be checked from this file" — never a false "no AI" |

Every screen was checked in a real browser at 1440 px and 390 px wide, with no app errors in the console and no horizontal overflow.

---

## D. How to run the prototype

```bash
cd skillproof
npm install
cp .env.example .env.local   # optional
npm run dev                  # http://localhost:3000
```

- **No keys needed.** Without keys, agents use deterministic offline analyzers (a 305-skill taxonomy, section parsing, heuristic scoring).
- **Live model (optional).** Set `ANTHROPIC_API_KEY` (preferred, `claude-opus-5-5`), `OPENAI_API_KEY` or `GEMINI_API_KEY`. With an `ant auth login` profile, set `LLM_PROVIDER=anthropic` instead of a key. Keys are read only on the server.
- **Other integrations** (Adzuna/Jooble, GitHub token) are listed in `.env.example`, and their live status is shown in **Settings → Integrations**.
- **Demo mode.** The header switch forces precomputed results. The sample candidates (Priya → Frontend Intern, Arjun → Data Analyst, Sneha → Backend Node) always use bundled data.
- **Demo script.** See the [README](../README.md#60-second-demo-script). System design: [ARCHITECTURE.md](ARCHITECTURE.md).

---

## E. Product explanation

**Why this solution.**
- **Evidence beats keywords.** Instead of "does the resume mention React?", RoleProof asks "what proves React?" — the resume line, the repo, the quiz, the candidate's own answers, a passed simulation.
- **Challenge, don't trust.** Defense questions and work simulations are built from the candidate's *own* projects and the *target* job. Hard to fake with buzzwords, easy for someone who really did the work.
- **Honest by construction.** Rewrites use evidenced facts; achievement bullets use confirmed answers; a fact check flags anything new. Certificates are "verified" only by the issuer; AI-generation and editing signals are shown as signals to check, never as proof either way. Code in a repo is never treated as proof of authorship. Readiness is never presented as a hiring guarantee.
- **Real market data, labelled.** Company skill demand comes from live public postings with source, date and sample size. Sites without a permitted API (LinkedIn, Indeed, Naukri, Internshala, Wellfound, Google Jobs) get a link to their official search instead of scraped listings.
- **Agentic, but dependable.** A central orchestrator routes work to 12 agents over a shared inference layer; every output is zod-validated, every agent has a deterministic fallback, and every run is logged.
- **A loop, not a report.** Every action feeds the evidence graph; reassessment shows exactly which points moved and why.

**How it extends Techsnap.** RoleProof is designed as an intelligence layer behind adapters, not a fork of Techsnap's systems:
- Techsnap quizzes and certificates → Verified evidence (simulated adapter today).
- Articles and courses → gap-specific learning picks with reasons (simulated).
- AI Resume Prep, AI Mock Interviews, Projects Showcase and Evalsnap → planned adapters for the honesty guard, defense questions, project evidence and verified assessments.

No access to Techsnap's private data or internal APIs is claimed; Settings shows each adapter as working, simulated or planned.

**How it extends Student Tribe.** st. Gigs are ranked by proven fit, and *apply-ready* appears only when every required skill is at least Demonstrated and fit is 65% or more. For gig posters, the dossier is a trust signal: every skill links to its proof.

**Why students would use it.** In two minutes it tells them *why* they do or don't fit a role and a company, gives one concrete next action, and makes every bit of effort move a visible number — with streaks, XP and badges earned only for real work. They leave with a resume and a dossier they're proud to share, because nothing on them is invented.

**What's mocked or limited in this prototype.**
- Techsnap evidence, the Techsnap article catalogue and st. Gigs are seed data behind adapters.
- The server store is a single JSON file; career state is kept per user in the browser.
- Certificate checks are automatic for Credly; other issuers are marked "pending" with a link to check manually.

**What we'd build next.**
1. Postgres store and cross-device sync for career state.
2. Recruiter workspace: rank consented dossiers for one role, with explanations.
3. Run mission repositories' tests in CI for stronger Verified evidence.
4. More issuer verifications (Microsoft Learn, Accredible) as their APIs allow.
5. Real Techsnap SSO, quiz/certificate data and one-click st. Gig applications that attach the dossier.

**How we'd measure success.**
- Share of Claimed skills moved to Demonstrated or better per student.
- Median readiness gain per week.
- Application → shortlist rate for students who share a dossier versus those who don't.
