import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DossierView } from "@/components/dossier/dossier-view";
import { openShare } from "@/lib/server/shares";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Evidence Dossier", robots: { index: false, follow: false } };

/** Public, read-only dossier snapshot. Only reachable with the candidate's token; revoked/expired links 404. */
export default async function SharedDossierPage({ params }: { params: { token: string } }) {
  const s = await openShare(params.token);
  if (!s) notFound();
  return (
    <div className="container max-w-5xl py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-surface px-4 py-3 text-[12.5px] text-muted">
        <span>Shared {s.createdAt.slice(0, 10)} · valid until {s.expiresAt.slice(0, 10)} · a snapshot, not live data</span>
        <Link href="/" className="font-medium text-accent-text hover:underline">What is RoleProof AI?</Link>
      </div>
      <DossierView d={s.dossier} publicView />
    </div>
  );
}
