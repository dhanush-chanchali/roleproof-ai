"use client";
import { motion } from "framer-motion";
import { Briefcase, GraduationCap, LayoutDashboard, LayoutGrid, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Paths each tab "owns", so the right tab stays highlighted on its sub-pages. */
const TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard, match: ["/dashboard", "/match", "/graph", "/passport", "/run"] },
  { href: "/jobs", label: "Jobs", icon: Briefcase, match: ["/jobs", "/companies", "/applications", "/roadmap"] },
  { href: "/simulations", label: "Prove", icon: ShieldCheck, match: ["/simulations", "/defense", "/proof", "/github", "/achievements", "/certifications", "/plan"] },
  { href: "/learn", label: "Learn", icon: GraduationCap, match: ["/learn", "/tests", "/cheatsheets"] },
] as const;

/** Phone tab bar (below lg). "More" opens the full navigation drawer. */
export function BottomNav({ onMore }: { onMore: () => void }) {
  const path = usePathname();
  const active = TABS.find((t) => t.match.some((m) => path === m || path.startsWith(`${m}/`)))?.href;
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70 lg:hidden">
      <ul className="mx-auto grid h-[62px] max-w-lg grid-cols-5">
        {TABS.map((t) => {
          const on = active === t.href;
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined} className={cn("relative flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors", on ? "text-accent-text" : "text-subtle active:text-fg")}>
                {on && <motion.span layoutId="tab-pill" className="absolute top-1.5 h-8 w-14 rounded-full bg-accent/12" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <t.icon className="relative size-[19px]" />
                <span className="relative">{t.label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={onMore} className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium text-subtle transition-colors active:text-fg">
            <LayoutGrid className="size-[19px]" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
