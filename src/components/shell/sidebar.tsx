"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronsUpDown, LogOut, Plus, Settings, UserRound } from "lucide-react";
import * as DM from "@radix-ui/react-dialog";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./logo";
import { NAV_GROUPS } from "./nav";
import { useAuth } from "@/components/auth/auth-provider";
import { Chevron, Collapse } from "@/components/ui/collapsible";
import { useStore } from "@/lib/store";
import { useHydrated } from "@/lib/hooks";
import { streakInfo } from "@/lib/gamification";
import { cn } from "@/lib/utils";

function WorkspaceSwitcher({ onNavigate }: { onNavigate?: () => void }) {
  const h = useHydrated();
  const ws = useStore((s) => s.workspaces);
  const activeId = useStore((s) => s.activeId);
  const setActive = useStore((s) => s.setActive);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const list = Object.values(ws).filter((w) => w.run).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const active = activeId ? ws[activeId] : null;
  if (!h) return <div className="h-[58px] animate-pulse rounded-xl bg-surface-2" />;
  if (!active?.run)
    return (
      <Link href="/workspace" onClick={onNavigate} className="flex items-center gap-3 rounded-xl border border-dashed border-accent/40 bg-accent/[0.06] p-3 text-[13px] font-medium text-accent-text transition-colors hover:bg-accent/10">
        <Plus className="size-4" /> Start your first analysis
      </Link>
    );
  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 rounded-xl border bg-surface p-2.5 text-left transition-colors hover:bg-surface-2" aria-expanded={open}>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/12 text-[13px] font-semibold text-accent-text ring-1 ring-inset ring-accent/25">
          {active.run.profile.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">{active.run.profile.name}</span>
          <span className="block truncate text-[11.5px] text-subtle">{active.run.job.role}{active.run.job.company ? ` · ${active.run.job.company}` : ""}</span>
        </span>
        <ChevronsUpDown className={cn("size-4 text-subtle transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }} style={{ transformOrigin: "top" }} className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border bg-surface shadow-lift">
          <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-subtle">Analyses</p>
          <div className="scrollbar-thin max-h-60 overflow-y-auto p-1">
            {list.map((w) => (
              <button key={w.id} onClick={() => { setActive(w.id); setOpen(false); }} className={cn("flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-surface-2", w.id === activeId && "bg-surface-2")}>
                <span className="min-w-0">
                  <span className="block truncate">{w.run?.profile.name}</span>
                  <span className="block truncate text-[11.5px] text-subtle">{w.run?.job.role}</span>
                </span>
                {w.lastAssessed && <span className="tabular text-[12px] text-muted">{w.lastAssessed.readiness}%</span>}
              </button>
            ))}
          </div>
          <Link href="/workspace" onClick={() => { setOpen(false); onNavigate?.(); }} className="flex items-center gap-2 border-t px-3 py-2.5 text-[13px] font-medium text-accent-text hover:bg-surface-2">
            <Plus className="size-4" /> New analysis
          </Link>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}

function UserCard() {
  const { user, signOut } = useAuth();
  const activity = useStore((s) => s.activity);
  const h = useHydrated();
  const streak = h ? streakInfo(activity).current : 0;
  if (!user) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-xl p-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-muted ring-1 ring-inset ring-border"><UserRound className="size-4" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{user.name}</span>
        <span className="block truncate text-[11.5px] text-subtle">{user.isDemo ? "Demo account" : user.email}{streak ? ` · 🔥 ${streak}` : ""}</span>
      </span>
      <Link href="/settings" className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label="Settings"><Settings className="size-4" /></Link>
      <button onClick={() => void signOut()} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg" aria-label="Sign out"><LogOut className="size-4" /></button>
    </div>
  );
}

const COLLAPSE_KEY = "roleproof:nav-collapsed";

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setCollapsed(JSON.parse(localStorage.getItem(COLLAPSE_KEY) ?? "{}") as Record<string, boolean>);
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = (label: string) =>
    setCollapsed((c) => {
      const next = { ...c, [label]: !c[label] };
      try {
        localStorage.setItem(COLLAPSE_KEY, JSON.stringify(next));
      } catch {
        /* storage full or blocked */
      }
      return next;
    });
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link href="/dashboard" onClick={onNavigate} aria-label="RoleProof AI dashboard"><Logo /></Link>
      </div>
      <div className="px-3 pb-3"><WorkspaceSwitcher onNavigate={onNavigate} /></div>
      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Main">
        {NAV_GROUPS.map((g) => {
          const hasActive = g.items.some((n) => path === n.href || path.startsWith(`${n.href}/`));
          const open = hasActive || !collapsed[g.label];
          return (
          <div key={g.label}>
            <button type="button" onClick={() => !hasActive && toggle(g.label)} aria-expanded={open} className="flex w-full items-center justify-between rounded-md px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle transition-colors hover:text-muted">
              {g.label}
              <Chevron open={open} className={cn("size-3.5", hasActive && "opacity-0")} />
            </button>
            <Collapse open={open}>
            <ul className="space-y-0.5">
              {g.items.map((n) => {
                const active = path === n.href || path.startsWith(`${n.href}/`);
                return (
                  <li key={n.href}>
                    <Link
                      href={n.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors",
                        active ? "bg-accent/10 font-medium text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
                      )}
                    >
                      {active && <span className="absolute -left-3 top-1.5 h-6 w-[3px] rounded-r-full bg-accent" />}
                      <n.icon className={cn("size-4 shrink-0", active ? "text-accent-text" : "text-subtle group-hover:text-muted")} />
                      <span className="truncate">{n.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            </Collapse>
          </div>
          );
        })}
      </nav>
      <div className="p-2"><UserCard /></div>
    </div>
  );
}

export function MobileNav({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <DM.Root open={open} onOpenChange={onOpenChange}>
      <DM.Portal>
        <DM.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden" />
        <DM.Content className="fixed inset-y-0 left-0 z-50 w-[288px] border-r bg-bg shadow-lift focus:outline-none lg:hidden">
          <DM.Title className="sr-only">Navigation</DM.Title>
          <DM.Description className="sr-only">Main navigation</DM.Description>
          <SidebarContent onNavigate={() => onOpenChange(false)} />
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}
