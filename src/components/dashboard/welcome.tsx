"use client";
import { ArrowRight, BookOpen, Bot, Briefcase, Building2, FileUp, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SAMPLE_CANDIDATES } from "@/data/resumes";
import { useStartSample } from "@/lib/start";
import { Momentum } from "./momentum";

const EXPLORE = [
  { href: "/companies", icon: <Building2 />, title: "Company Explorer", body: "What do companies hiring for your role ask for right now?" },
  { href: "/jobs", icon: <Briefcase />, title: "Job Discovery", body: "Live openings from permitted sources." },
  { href: "/learn", icon: <BookOpen />, title: "Free courses", body: "13 original courses with quizzes." },
  { href: "/mentor", icon: <Bot />, title: "AI Career Mentor", body: "Ask anything, 24/7, with sources." },
];

/** First-run dashboard: no analysis yet. Everything here is a real action. */
export function Welcome() {
  const { user } = useAuth();
  const start = useStartSample();
  const started = useRef(false);
  // Landing page → demo sign-in → here with ?sample=<id>: start that sample once the user's store is ready.
  useEffect(() => {
    if (started.current) return;
    const id = new URLSearchParams(window.location.search).get("sample");
    if (id && SAMPLE_CANDIDATES.some((c) => c.id === id)) {
      started.current = true;
      window.history.replaceState(null, "", "/dashboard");
      start(id);
    }
  }, [start]);
  return (
    <div className="container space-y-6 pb-10 pt-10">
      <Card className="overflow-hidden">
        <div className="grid gap-8 bg-gradient-to-br from-accent/[0.10] via-transparent to-transparent p-7 md:grid-cols-[1.2fr_1fr] md:p-9">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-text">Welcome{user?.name && !user.isDemo ? `, ${user.name.split(" ")[0]}` : ""}</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-tight">Let&apos;s find out what you can actually prove.</h1>
            <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-muted">Upload your resume and a target job. Our agents map every claim to evidence from your GitHub, projects and assessments — then show exactly what to do to become job-ready.</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button asChild size="lg"><Link href="/workspace"><FileUp /> Analyse my resume</Link></Button>
              <Button asChild size="lg" variant="secondary"><Link href="/companies"><Building2 /> Pick a target company</Link></Button>
            </div>
          </div>
          <div>
            <p className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-medium text-muted"><Sparkles className="size-3.5 text-accent-text" />Or explore with a sample candidate</p>
            <div className="space-y-2">
              {SAMPLE_CANDIDATES.map((c) => (
                <button key={c.id} onClick={() => start(c.id)} className="group flex w-full items-center gap-3 rounded-xl border bg-surface px-3.5 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-accent/40">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold text-white" style={{ background: `hsl(${c.avatarHue} 55% 45%)` }}>{c.name.split(" ").map((x) => x[0]).join("")}</span>
                  <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-medium">{c.name}</span><span className="text-[12px] text-subtle">{c.tagline}</span></span>
                  <ArrowRight className="size-4 text-subtle transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] text-subtle">Sample candidates are fictional and clearly labelled.</p>
          </div>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {EXPLORE.map((e) => (
          <Link key={e.href} href={e.href} className="group rounded-2xl border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent/40">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent-text [&_svg]:size-4">{e.icon}</span>
            <p className="mt-3 text-[14px] font-semibold">{e.title}</p>
            <p className="mt-0.5 text-[12.5px] text-muted">{e.body}</p>
          </Link>
        ))}
      </div>
      <Momentum />
    </div>
  );
}
