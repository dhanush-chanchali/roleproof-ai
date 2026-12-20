"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, Menu, Plus } from "lucide-react";
import { ALL_NAV, EXTRA_TITLES } from "./nav";
import { DemoToggle, ThemeToggle } from "./header";
import { Button } from "@/components/ui/button";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const path = usePathname();
  const item = ALL_NAV.find((n) => path === n.href || path.startsWith(`${n.href}/`));
  const title = item?.label ?? EXTRA_TITLES[path] ?? "";
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-bg/75 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-bg/60 sm:px-6">
      <button onClick={onMenu} className="grid size-9 place-items-center rounded-xl text-muted ring-1 ring-inset ring-border hover:bg-surface-2 hover:text-fg lg:hidden" aria-label="Open navigation">
        <Menu className="size-4" />
      </button>
      <div className="min-w-0">
        <p className="truncate text-[14px] font-semibold">{title}</p>
        {item && <p className="hidden truncate text-[12px] text-subtle sm:block">{item.desc}</p>}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button asChild size="sm" variant="secondary" className="hidden md:inline-flex">
          <Link href="/workspace"><Plus /> New analysis</Link>
        </Button>
        {!path.startsWith("/mentor") && (
          <Link href="/mentor" aria-label="Ask the AI Career Mentor" className="grid size-9 place-items-center rounded-xl bg-accent text-accent-fg shadow-glow active:scale-95 lg:hidden">
            <Bot className="size-4" />
          </Link>
        )}
        <DemoToggle />
        <ThemeToggle />
      </div>
    </header>
  );
}
