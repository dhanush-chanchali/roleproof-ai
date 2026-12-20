"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight, BadgeCheck, BookOpen, Bot, Briefcase, Building2, FileSearch, FileText, FlaskConical, GitBranch, LineChart, MessageSquareText, Network, Play, Search, ShieldCheck, Sparkles, Target, Telescope, UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useDemoLogin } from "@/components/auth/use-demo-login";
import { HeroDemo } from "@/components/landing/hero-demo";
import { Button } from "@/components/ui/button";
import { Github } from "@/components/ui/icons";
import { getJob } from "@/data/jobs";
import { SAMPLE_CANDIDATES } from "@/data/resumes";
import { LEVEL_META } from "@/lib/levels";
import { LEVELS } from "@/lib/schemas";
import { useStartSample } from "@/lib/start";
import { cn } from "@/lib/utils";

const fade = { initial: { opacity: 0, y: 14 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } } as const;

const INNOVATIONS = [
  { icon: Network, n: "01", title: "Claim-to-Proof Intelligence Engine", body: "Every resume claim is traced to repositories, projects, assessments and credentials — labelled Supported, Partially supported or Needs validation, with contradictions flagged. Code presence is never treated as proof of authorship.", href: "/proof" },
  { icon: MessageSquareText, n: "02", title: "Achievement Elicitation Agent", body: "A short interview about each project uncovers features, ownership, the hardest problem and deployment — then writes stronger bullets from confirmed facts only. A fact check blocks invented numbers, users or revenue.", href: "/achievements" },
  { icon: FlaskConical, n: "03", title: "Adaptive Job-Specific Work Simulation", body: "Not a generic coding test: a realistic task derived from the exact job and your evidence gap — like debugging a customer API for a backend role. Run against hidden tests, scored on six dimensions, mapped to job competencies.", href: "/simulations" },
  { icon: FileText, n: "04", title: "Recruiter Evidence Dossier", body: "A recruiter-ready report with a Recruiter Lens: why shortlist, what's proven, what needs verification and what to ask. Shared only with your consent, as an expiring, revocable link or PDF.", href: "/dossier" },
];

const MODULES = [
  { icon: FileSearch, title: "Resume Intelligence", body: "PDF/DOCX parsing, experience extraction, ATS check, templates." },
  { icon: Target, title: "Job Intelligence", body: "JD parsing, weighted requirements, role relevance." },
  { icon: GitBranch, title: "Proof-of-Work", body: "GitHub analysis: languages, frameworks, tests, docs, contribution share." },
  { icon: ShieldCheck, title: "SkillProof", body: "Project-specific questions that test real understanding." },
  { icon: Telescope, title: "Gap Intelligence", body: "Communication, evidence, transferable and actual skill gaps." },
  { icon: Building2, title: "Company Intelligence", body: "What a company's live postings ask for — with sources and dates." },
  { icon: Briefcase, title: "Job Discovery", body: "Current openings from permitted sources, matched to your evidence." },
  { icon: LineChart, title: "Career Intelligence", body: "What-if targets, adaptive roadmap and application tracker." },
  { icon: BookOpen, title: "Learning", body: "Free courses, mock tests, cheat sheets and a learning companion." },
  { icon: BadgeCheck, title: "Certification checks", body: "Issuer verification via Open Badges — never just a PDF." },
  { icon: Bot, title: "AI Career Mentor", body: "24/7 answers grounded in sources (RAG), with live jobs." },
  { icon: UserRound, title: "Skill Passport", body: "Evidence graph, history and continuous reassessment." },
];

const QUESTIONS = ["What skills do I actually have?", "What does my target company require?", "How do my projects prove it?", "What am I missing?", "Which real jobs should I apply for now?"];

export default function Landing() {
  const { status } = useAuth();
  const startSample = useStartSample();
  const demo = useDemoLogin();
  const authed = status === "authenticated";
  const trySample = (id: string) => (authed ? startSample(id) : void demo.start(`/dashboard?sample=${id}`));

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid" />
      <div className="pointer-events-none absolute inset-0 glow-accent" />

      <section className="container relative grid items-center gap-14 pb-20 pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
        <motion.div {...fade} className="min-w-0">
          <span className="inline-flex max-w-full items-center gap-2 rounded-full border bg-surface/70 px-3 py-1 text-[12px] font-medium text-muted backdrop-blur">
            <Sparkles className="size-3.5 text-accent-text" /> Agentic career intelligence · built for Techsnap
          </span>
          <h1 className="mt-6 text-display text-balance">
            Don&apos;t just claim your skills.
            <br />
            <span className="bg-gradient-to-r from-accent-text via-accent to-accent-text bg-clip-text text-transparent">Prove them. Match them.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            RoleProof AI connects what your resume <em>claims</em>, what you&apos;ve actually <em>built</em>, and what employers <em>require right now</em> — then shows exactly what to prove next and which real jobs to apply for.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href={authed ? "/workspace" : "/login"}>{authed ? "Analyse my resume" : "Get started free"} <ArrowRight /></Link>
            </Button>
            <Button size="lg" variant="secondary" loading={demo.busy} onClick={() => trySample("priya")}>
              <Play /> Try a sample in 10 seconds
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-subtle">
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-lvl-verified" /> Never invents experience</span>
            <span className="flex items-center gap-1.5"><Github className="size-4" /> Reads real GitHub work</span>
            <span className="flex items-center gap-1.5"><Search className="size-4 text-accent-text" /> Live jobs from permitted sources</span>
          </div>
        </motion.div>
        <motion.div {...fade} transition={{ ...fade.transition, delay: 0.1 }} className="min-w-0">
          <HeroDemo />
        </motion.div>
      </section>

      <section className="container relative pb-6">
        <motion.div {...fade} className="grid gap-2 rounded-2xl border bg-surface/70 p-3 backdrop-blur sm:grid-cols-5">
          {QUESTIONS.map((q, i) => (
            <div key={q} className="rounded-xl px-3 py-2.5"><span className="tabular text-[11px] font-semibold text-accent-text">0{i + 1}</span><p className="mt-0.5 text-[13px] font-medium leading-snug">{q}</p></div>
          ))}
        </motion.div>
      </section>

      <section id="innovations" className="container relative scroll-mt-20 py-16">
        <motion.div {...fade} className="max-w-2xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Four signature innovations</p>
          <h2 className="mt-2 text-h1">Built to turn claims into proof recruiters trust.</h2>
        </motion.div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {INNOVATIONS.map((x, i) => (
            <motion.div key={x.title} {...fade} transition={{ ...fade.transition, delay: i * 0.06 }}>
              <Link href={authed ? x.href : "/login"} className="group flex h-full gap-4 rounded-2xl border bg-surface p-6 shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40">
                <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-text ring-1 ring-inset ring-accent/25"><x.icon className="size-5" /></div>
                <div>
                  <p className="tabular text-[11px] font-semibold text-subtle">{x.n}</p>
                  <h3 className="text-h3">{x.title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{x.body}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-accent-text">Explore <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section id="how" className="container relative scroll-mt-20 py-16">
        <motion.div {...fade} className="max-w-2xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Four levels of proof</p>
          <h2 className="mt-2 text-h1">Every skill gets an evidence level.</h2>
          <p className="mt-3 text-muted">Recruiters stop guessing. You stop over-claiming. Each level is earned with something a person can check.</p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEVELS.map((l, i) => {
            const m = LEVEL_META[l];
            return (
              <motion.div key={l} {...fade} transition={{ ...fade.transition, delay: i * 0.06 }} className="relative overflow-hidden rounded-2xl border bg-surface p-5 shadow-card">
                <div className={cn("absolute inset-x-0 top-0 h-0.5", m.dot)} />
                <div className="flex items-center justify-between">
                  <span className={cn("text-[11px] font-semibold uppercase tracking-[0.14em]", m.text)}>Level {i + 1}</span>
                  <span className={cn("size-2 rounded-full", m.dot)} />
                </div>
                <h3 className="mt-4 text-h2">{m.label}</h3>
                <p className="mt-1.5 text-[13.5px] font-medium text-fg/90">{m.short}</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{m.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section id="modules" className="container relative scroll-mt-20 py-16">
        <motion.div {...fade} className="max-w-2xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">One connected platform</p>
          <h2 className="mt-2 text-h1">Twelve agents, one evidence graph.</h2>
          <p className="mt-3 text-muted">A central orchestrator routes work to specialised agents — every output schema-validated, every claim labelled by how it&apos;s known.</p>
        </motion.div>
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m, i) => (
            <motion.div key={m.title} {...fade} transition={{ ...fade.transition, delay: (i % 4) * 0.05 }} className="rounded-2xl border bg-surface p-4">
              <m.icon className="size-4 text-accent-text" />
              <h3 className="mt-3 text-[14.5px] font-semibold">{m.title}</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{m.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="container relative py-16">
        <motion.div {...fade} className="max-w-xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Try a sample candidate</p>
          <h2 className="mt-2 text-h1">See it work in 10 seconds.</h2>
          <p className="mt-3 text-muted">Fictional, clearly-labelled candidates with hidden skills and a few unproven claims. No sign-up needed — we create a private demo session.</p>
        </motion.div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {SAMPLE_CANDIDATES.map((c, i) => (
            <motion.button
              key={c.id}
              {...fade}
              transition={{ ...fade.transition, delay: i * 0.06 }}
              onClick={() => trySample(c.id)}
              disabled={demo.busy}
              className="group flex flex-col rounded-2xl border bg-surface p-5 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-glow disabled:opacity-70"
            >
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full text-sm font-semibold text-white" style={{ background: `linear-gradient(135deg, hsl(${c.avatarHue} 70% 55%), hsl(${c.avatarHue + 40} 70% 40%))` }}>
                  {c.name.split(" ").map((x) => x[0]).join("")}
                </div>
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-[13px] text-muted">{c.tagline}</p>
                </div>
              </div>
              <div className="mt-5 rounded-xl bg-surface-2/70 px-3 py-2 text-[12.5px] text-muted">
                Target: <span className="font-medium text-fg">{getJob(c.defaultJobId)?.title}</span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-text">
                Run the analysis <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </motion.button>
          ))}
        </div>
      </section>

      <section className="container relative pb-20 pt-6">
        <motion.div {...fade} className="overflow-hidden rounded-3xl border bg-gradient-to-br from-accent/[0.12] via-surface to-surface p-8 text-center md:p-12">
          <h2 className="text-h1 text-balance">Know what you can prove. Know what to do next.</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">Readiness scores are evidence summaries, not hiring guarantees — and every recommendation comes with the reason behind it.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg"><Link href={authed ? "/dashboard" : "/login"}>{authed ? "Open my dashboard" : "Get started free"} <ArrowRight /></Link></Button>
            {!authed && <Button asChild size="lg" variant="secondary"><Link href="/login">Sign in</Link></Button>}
          </div>
        </motion.div>
      </section>
    </div>
  );
}
