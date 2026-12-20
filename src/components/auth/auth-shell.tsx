"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { BadgeCheck, Briefcase, GraduationCap, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Logo } from "@/components/shell/logo";

const POINTS = [
  { icon: ShieldCheck, title: "Claim-to-Proof engine", body: "Every skill on your resume is mapped to real evidence — or flagged for validation." },
  { icon: Briefcase, title: "Company-specific readiness", body: "See what a company's current postings ask for and exactly where you stand." },
  { icon: BadgeCheck, title: "Job-derived work simulations", body: "Short, realistic assignments built from the job and your evidence gaps." },
  { icon: GraduationCap, title: "Free learning built in", body: "Courses, mock tests and cheat sheets that feed your Skill Passport." },
];

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside className="relative hidden overflow-hidden border-r bg-surface lg:block">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />
        <div className="pointer-events-none absolute inset-0 glow-accent" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link href="/" className="w-fit rounded-lg" aria-label="RoleProof AI home">
            <Logo />
          </Link>
          <div className="max-w-md">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-accent-text">Agentic career intelligence</p>
            <h2 className="mt-3 text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-balance">Don&apos;t just claim your skills. Prove them. Match them. Build your career.</h2>
            <ul className="mt-10 space-y-5">
              {POINTS.map((p, i) => (
                <motion.li key={p.title} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }} className="flex gap-3.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent-text ring-1 ring-inset ring-accent/25">
                    <p.icon className="size-4" />
                  </span>
                  <span>
                    <span className="block text-[14px] font-medium">{p.title}</span>
                    <span className="block text-[13px] leading-relaxed text-muted">{p.body}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          </div>
          <p className="text-[12px] text-subtle">Built for the Techsnap ecosystem × Student Tribe</p>
        </div>
      </aside>
      <main className="flex flex-col">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link href="/" aria-label="RoleProof AI home">
            <Logo />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-[400px]">
            <h1 className="text-h1">{title}</h1>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-center text-[13.5px] text-muted">{footer}</div>}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-3 text-[12px] text-subtle">
      <span className="h-px flex-1 bg-border" />
      {label}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
