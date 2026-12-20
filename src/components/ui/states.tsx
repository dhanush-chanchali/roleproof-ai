import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

export function EmptyState({ icon, title, body, action, className }: { icon: React.ReactNode; title: string; body: string; action?: { label: string; href?: string; onClick?: () => void }; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed bg-surface/50 px-6 py-14 text-center", className)}>
      <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-surface-2 text-muted ring-1 ring-inset ring-border [&_svg]:size-5">{icon}</div>
      <h3 className="text-h3">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{body}</p>
      {action &&
        (action.href ? (
          <Button asChild className="mt-6">
            <Link href={action.href}>
              {action.label} <ArrowRight />
            </Link>
          </Button>
        ) : (
          <Button className="mt-6" onClick={action.onClick}>
            {action.label}
          </Button>
        ))}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", body, onRetry, className }: { title?: string; body: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex items-start gap-3 rounded-2xl border border-danger/25 bg-danger/[0.06] p-4", className)}>
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-danger" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-fg">{title}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{body}</p>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Notice({ icon, children, tone = "neutral", className }: { icon?: React.ReactNode; children: React.ReactNode; tone?: "neutral" | "warn" | "accent"; className?: string }) {
  const tones = { neutral: "border bg-surface-2/60 text-muted", warn: "border-warn/25 bg-warn/[0.07] text-fg", accent: "border-accent/25 bg-accent/[0.07] text-fg" };
  return <div className={cn("flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0", tones[tone], className)}>{icon}<div>{children}</div></div>;
}
