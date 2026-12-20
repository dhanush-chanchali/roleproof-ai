import * as React from "react";
import { cn } from "@/lib/utils";

const base = "w-full rounded-xl border bg-surface px-3.5 text-sm text-fg placeholder:text-subtle transition-colors focus:border-accent/60 focus:outline-none focus:ring-4 focus:ring-accent/10 disabled:opacity-60";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(({ className, invalid, ...p }, ref) => (
  <input ref={ref} className={cn(base, "h-11", invalid && "border-danger/60 focus:border-danger focus:ring-danger/10", className)} {...p} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(({ className, invalid, ...p }, ref) => (
  <textarea ref={ref} className={cn(base, "scrollbar-thin min-h-[120px] resize-y py-3 leading-relaxed", invalid && "border-danger/60 focus:border-danger focus:ring-danger/10", className)} {...p} />
));
Textarea.displayName = "Textarea";

export function Field({ label, hint, error, children, optional }: { label: string; hint?: string; error?: string; children: React.ReactNode; optional?: boolean }) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
        {label}
        {optional && <span className="text-[11px] font-normal text-subtle">Optional</span>}
      </span>
      {children}
      {error ? <span className="block text-[12.5px] text-danger">{error}</span> : hint ? <span className="block text-[12.5px] text-subtle">{hint}</span> : null}
    </label>
  );
}
