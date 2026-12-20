import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Styled native select — accessible and mobile-friendly. */
export function Select({ className, children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative inline-flex", className)}>
      <select
        className="h-10 w-full appearance-none rounded-xl border bg-surface pl-3 pr-9 text-[13.5px] text-fg transition-colors focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10"
        {...p}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
    </span>
  );
}
