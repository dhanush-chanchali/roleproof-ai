"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

/** Animated height reveal. Content unmounts when closed so hidden controls aren't tabbable. */
export function Collapse({ open, children, className, id }: { open: boolean; children: React.ReactNode; className?: string; id?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          key="c"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { height: { duration: 0.28, ease: [0.16, 1, 0.3, 1] }, opacity: { duration: 0.18 } }}
          className="overflow-hidden"
        >
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Chevron({ open, className }: { open: boolean; className?: string }) {
  return <ChevronDown aria-hidden className={cn("size-4 shrink-0 text-subtle transition-transform duration-300 ease-out", open && "rotate-180", className)} />;
}

/**
 * Disclosure: a header button that expands a panel. Controlled (`open` + `onOpenChange`) or uncontrolled (`defaultOpen`).
 */
export function Disclosure({
  title,
  subtitle,
  icon,
  right,
  children,
  defaultOpen = false,
  open: openProp,
  onOpenChange,
  className,
  headerClassName,
  bodyClassName,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
}) {
  const [inner, setInner] = useState(defaultOpen);
  const open = openProp ?? inner;
  const set = (o: boolean) => (onOpenChange ? onOpenChange(o) : setInner(o));
  const id = useId();
  return (
    <div className={cn("rounded-xl border bg-surface", className)}>
      <button type="button" onClick={() => set(!open)} aria-expanded={open} aria-controls={id} className={cn("flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-surface-2/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50", headerClassName)}>
        {icon && <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-muted [&_svg]:size-4">{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">{title}</span>
          {subtitle && <span className="block truncate text-[12px] text-subtle">{subtitle}</span>}
        </span>
        {right}
        <Chevron open={open} />
      </button>
      <Collapse open={open} id={id} className={cn("border-t px-3.5 pb-3.5 pt-3", bodyClassName)}>
        {children}
      </Collapse>
    </div>
  );
}
