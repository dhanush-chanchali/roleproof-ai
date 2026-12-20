import { cn } from "@/lib/utils";
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-surface-2", className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-fg/[0.05] to-transparent" />
    </div>
  );
}
export function PageSkeleton() {
  return (
    <div className="container space-y-6 py-10">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="grid gap-5 md:grid-cols-3">
        <Skeleton className="h-56" />
        <Skeleton className="h-56 md:col-span-2" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
