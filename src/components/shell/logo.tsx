import { cn } from "@/lib/utils";
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-accent" />
      <path d="M16 6.5 8.5 9.4v6.1c0 4.7 3.1 8.6 7.5 10 4.4-1.4 7.5-5.3 7.5-10V9.4L16 6.5Z" className="fill-accent-fg" />
      <path d="m12.4 16.1 2.6 2.6 4.8-5.2" fill="none" className="stroke-accent" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="leading-none">
        <span className="block text-[15px] font-semibold tracking-tight">
          RoleProof <span className="text-accent-text">AI</span>
        </span>
        <span className="block text-[10.5px] font-medium uppercase tracking-[0.14em] text-subtle">Career intelligence</span>
      </span>
    </span>
  );
}
