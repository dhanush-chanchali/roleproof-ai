"use client";
import { FileSearch } from "lucide-react";
import type { ReactNode } from "react";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { useWorkspace } from "@/lib/hooks";

type Ready = Extract<ReturnType<typeof useWorkspace>, { state: "ready" }>;

/** Renders loading skeleton → empty state → the page, so every screen handles all three. */
export function Gate({ children, emptyTitle, emptyBody, empty }: { children: (r: Ready) => ReactNode; emptyTitle?: string; emptyBody?: string; empty?: ReactNode }) {
  const r = useWorkspace();
  if (r.state === "loading") return <PageSkeleton />;
  if (r.state === "empty" && empty) return <>{empty}</>;
  if (r.state === "empty")
    return (
      <div className="container py-16">
        <EmptyState
          icon={<FileSearch />}
          title={emptyTitle ?? "No analysis yet"}
          body={emptyBody ?? "Set up a workspace with your resume and a target job, or try a sample, and RoleProof will fill this page with evidence."}
          action={{ label: "Set up workspace", href: "/workspace" }}
        />
      </div>
    );
  return <>{children(r)}</>;
}
