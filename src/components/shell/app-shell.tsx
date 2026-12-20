"use client";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Header } from "./header";
import { Footer } from "./footer";
import { OfflineBanner } from "./offline-banner";
import { BottomNav } from "./bottom-nav";
import { MobileNav, SidebarContent } from "./sidebar";
import { Topbar } from "./topbar";
import { MentorLauncher } from "@/components/mentor/launcher";

const BARE = ["/login"];
const MARKETING = ["/"];

/** Public pages get the marketing header; auth pages are full-bleed; everything else gets the app shell with sidebar. */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  if (BARE.includes(path)) return <>{children}</>;
  if (MARKETING.includes(path) || path.startsWith("/d/"))
    return (
      <>
        <Header />
        <main className="min-h-[70vh]">{children}</main>
        <Footer />
      </>
    );
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-[268px] shrink-0 border-r bg-surface/40 lg:block">
        <SidebarContent />
      </aside>
      <MobileNav open={menu} onOpenChange={setMenu} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMenu(true)} />
        <OfflineBanner />
        <main className="flex-1 pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-16">{children}</main>
      </div>
      <MentorLauncher />
      <BottomNav onMore={() => setMenu(true)} />
    </div>
  );
}
