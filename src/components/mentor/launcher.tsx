"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";

/** Floating entry point to the AI Career Mentor (desktop). On phones it lives in the top bar so it never covers content. */
export function MentorLauncher() {
  const path = usePathname();
  if (path.startsWith("/mentor")) return null;
  return (
    <Link
      href="/mentor"
      className="fixed bottom-5 right-5 z-40 hidden h-12 items-center gap-2 rounded-full bg-accent pl-4 pr-5 text-[13.5px] font-medium text-accent-fg shadow-glow transition-transform hover:scale-[1.03] active:scale-95 lg:flex"
      aria-label="Ask the AI Career Mentor"
    >
      <Bot className="size-4" /> Ask Mentor
    </Link>
  );
}
