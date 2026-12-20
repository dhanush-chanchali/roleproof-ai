"use client";
import Link from "next/link";
import { useTheme } from "next-themes";
import { FlaskConical, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "./logo";
import { Switch } from "@/components/ui/switch";
import { Tip } from "@/components/ui/tooltip";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";



function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = !mounted || resolvedTheme !== "light";
  return (
    <button
      aria-label="Toggle theme"
      onClick={() => setTheme(dark ? "light" : "dark")}
      className="grid size-9 place-items-center rounded-xl text-muted ring-1 ring-inset ring-border transition-colors hover:bg-surface-2 hover:text-fg"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

function DemoToggle() {
  const demo = useStore((s) => s.demoMode);
  const set = useStore((s) => s.setDemoMode);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <Tip content="Demo mode forces cached, offline results — no network or API calls, so the demo can never break.">
      <label className={cn("flex h-9 cursor-pointer items-center gap-2 rounded-xl px-2.5 ring-1 ring-inset transition-colors", mounted && demo ? "bg-accent/10 ring-accent/40" : "ring-border hover:bg-surface-2")}>
        <FlaskConical className={cn("size-3.5", mounted && demo ? "text-accent-text" : "text-muted")} />
        <span className="hidden text-[12.5px] font-medium sm:inline">Demo mode</span>
        <Switch
          checked={mounted && demo}
          onCheckedChange={(v) => {
            set(v);
            toast(v ? "Demo mode on" : "Demo mode off", { description: v ? "Using cached results — no network calls." : "Live agents will be used when an API key is set." });
          }}
          aria-label="Demo mode"
        />
      </label>
    </Tip>
  );
}

export { ThemeToggle, DemoToggle };

/** Public (marketing) header. The signed-in app uses the sidebar shell instead. */
export function Header() {
  const { status } = useAuth();
  return (
    <header className="sticky top-0 z-40 border-b bg-bg/75 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/60">
      <div className="container flex h-16 items-center gap-3 sm:gap-6">
        <Link href="/" className="shrink-0 rounded-lg" aria-label="RoleProof AI home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          {[
            ["#innovations", "Innovations"],
            ["#how", "How it works"],
            ["#modules", "Platform"],
          ].map(([href, label]) => (
            <a key={href} href={href} className="rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-muted transition-colors hover:text-fg">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {status === "authenticated" ? (
            <Button asChild size="sm">
              <Link href="/dashboard">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/login">Get started</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
