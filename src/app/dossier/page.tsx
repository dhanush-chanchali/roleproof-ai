"use client";
import * as D from "@radix-ui/react-dialog";
import { Copy, Download, Eye, FileText, Link2, Lock, Share2, ShieldCheck, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { DossierView } from "@/components/dossier/dossier-view";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { api } from "@/lib/api";
import { buildDossier, type Dossier } from "@/lib/dossier";
import { useWorkspace } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

type Share = { id: string; title: string; createdAt: string; expiresAt: string; revokedAt: string | null; views: number; url: string | null; active: boolean };

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 accent-[hsl(var(--accent))]" />
      <span><span className="block text-[13.5px] font-medium">{label}</span><span className="block text-[12px] text-muted">{hint}</span></span>
    </label>
  );
}

function ShareDialog({ open, onOpenChange, dossier, onShared }: { open: boolean; onOpenChange: (o: boolean) => void; dossier: Dossier; onShared: (url: string) => void }) {
  const [consent, setConsent] = useState(false);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setConsent(false);
      setUrl(null);
    }
  }, [open]);
  async function create() {
    setBusy(true);
    const r = await api<{ url: string }>("/api/dossier/share", { method: "POST", json: { dossier, consent: true, expiresDays: days } });
    setBusy(false);
    if (!r.ok) return toast.error(r.error);
    setUrl(r.data.url);
    onShared(r.data.url);
  }
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <D.Content className="fixed left-1/2 top-1/2 z-50 w-[min(540px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-surface p-6 shadow-lift">
          <D.Title className="text-h2">Share with a recruiter</D.Title>
          <D.Description className="mt-1 text-[13.5px] text-muted">Anyone with the link sees a frozen snapshot of this dossier — exactly what&apos;s on your screen now. You can revoke it at any time.</D.Description>
          {url ? (
            <div className="mt-5 space-y-3">
              <div className="flex gap-2"><input readOnly value={url} className="h-10 flex-1 truncate rounded-xl border bg-surface-2 px-3 font-mono text-[12px]" onFocus={(e) => e.currentTarget.select()} /><Button onClick={() => { void navigator.clipboard.writeText(url); toast.success("Link copied"); }}><Copy /> Copy</Button></div>
              <p className="text-[12px] text-subtle">Expires in {days} days. Manage or revoke it under “Shared links”.</p>
              <div className="flex justify-end"><Button variant="ghost" onClick={() => onOpenChange(false)}>Done</Button></div>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <ul className="space-y-1.5 rounded-xl border bg-surface-2/40 p-3.5 text-[12.5px] text-muted">
                <li>✓ Included: requirement evidence, assessments, certifications with their status, projects, gaps and interview questions.</li>
                <li>{dossier.privacy.includesEmail ? "✓ Your email is included." : "✗ Your email is not included."}</li>
                <li>{dossier.privacy.includesPrivateRepos ? "✓ Private repositories are included." : "✗ Private repositories are excluded."}</li>
                <li>✓ Verified evidence and self-reported claims are clearly labelled.</li>
              </ul>
              <label className="flex items-center justify-between gap-3 text-[13px]"><span>Link expires after</span><Select value={String(days)} onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)} aria-label="Expiry"><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></Select></label>
              <label className="flex cursor-pointer items-start gap-3 text-[13px]"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[hsl(var(--accent))]" /><span>I approve sharing this dossier with anyone I give the link to.</span></label>
              <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button><Button disabled={!consent} loading={busy} onClick={() => void create()}><Link2 /> Create link</Button></div>
            </div>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export default function DossierPage() {
  const ws = useWorkspace();
  const sims = useStore((s) => s.sims);
  const certs = useStore((s) => s.certs);
  const tests = useStore((s) => s.tests);
  const [opts, setOpts] = useState({ includeEmail: false, includePrivateRepos: false });
  const [shareOpen, setShareOpen] = useState(false);
  const [shares, setShares] = useState<{ state: "loading" | "error" | "done"; items: Share[]; error?: string }>({ state: "loading", items: [] });
  const [pdfBusy, setPdfBusy] = useState(false);

  const dossier = useMemo(() => (ws.state === "ready" ? buildDossier({ w: ws.w, graph: ws.d.graph, match: ws.d.match, profile: ws.d.profile, job: ws.d.job, proof: ws.d.proof.items, career: { sims, certs, tests }, opts }) : null), [ws, sims, certs, tests, opts]);
  const hasPrivate = ws.state === "ready" && ws.d.proof.items.some((p) => p.meta.private);

  const loadShares = useCallback(async () => {
    const r = await api<{ shares: Share[] }>("/api/dossier/share");
    setShares(r.ok ? { state: "done", items: r.data.shares } : { state: "error", items: [], error: r.error });
  }, []);
  useEffect(() => {
    void loadShares();
  }, [loadShares]);

  async function revoke(id: string) {
    const r = await api(`/api/dossier/share?id=${id}`, { method: "DELETE" });
    if (!r.ok) return toast.error(r.error);
    toast("Link revoked", { description: "It stops working immediately." });
    void loadShares();
  }

  if (ws.state === "loading") return <PageSkeleton />;
  if (ws.state === "empty" || !dossier)
    return (
      <div className="container py-10">
        <EmptyState icon={<FileText />} title="No analysis yet" body="The dossier is assembled from your analysis — run one for your target job first." action={{ label: "Start an analysis", href: "/workspace" }} />
      </div>
    );

  return (
    <div className="container pb-10">
      <PageHeader
        eyebrow="Recruiter Intelligence"
        title="Recruiter Evidence Dossier"
        description="Everything a recruiter needs to judge your fit for this role — with every claim labelled by how it's known. You decide what's included and who sees it."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" loading={pdfBusy} onClick={async () => { setPdfBusy(true); try { const { downloadDossierPdf } = await import("@/components/dossier/dossier-pdf"); await downloadDossierPdf(dossier); } catch { toast.error("Couldn't create the PDF — try again."); } finally { setPdfBusy(false); } }}><Download /> PDF</Button>
            <Button onClick={() => setShareOpen(true)}><Share2 /> Share link</Button>
          </div>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DossierView d={dossier} />
        <aside className="space-y-4 xl:sticky xl:top-20 xl:h-fit">
          <Card>
            <CardHeader icon={<ShieldCheck />} title="Privacy" subtitle="Applies to the PDF and new share links." />
            <CardBody className="space-y-2.5">
              <Toggle checked={opts.includeEmail} onChange={(v) => setOpts({ ...opts, includeEmail: v })} label="Include my email" hint="So recruiters can contact you directly." />
              <Toggle checked={opts.includePrivateRepos} onChange={(v) => setOpts({ ...opts, includePrivateRepos: v })} label="Include private repositories" hint={hasPrivate ? "Names and summaries of private repos you attached as evidence." : "You haven't attached any private repositories."} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader icon={<Link2 />} title="Shared links" />
            <CardBody>
              {shares.state === "loading" && <p className="text-[13px] text-muted">Loading…</p>}
              {shares.state === "error" && <ErrorState title="Couldn't load links" body={shares.error ?? ""} onRetry={() => void loadShares()} />}
              {shares.state === "done" && shares.items.length === 0 && <p className="text-[13px] text-muted">Nothing shared yet. Links you create appear here, with views and a revoke button.</p>}
              <ul className="space-y-2.5">
                {shares.items.map((s) => (
                  <li key={s.id} className={cn("rounded-xl border p-3 text-[12.5px]", !s.active && "opacity-60")}>
                    <p className="truncate font-medium">{s.title}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-subtle"><span>{timeAgo(s.createdAt)}</span><span className="flex items-center gap-1"><Eye className="size-3" />{s.views}</span>{s.revokedAt ? <Badge tone="danger"><Lock /> revoked</Badge> : s.active ? <span>expires {fmtDate(s.expiresAt)}</span> : <Badge>expired</Badge>}</p>
                    {s.active && (
                      <div className="mt-2 flex gap-1.5">
                        {s.url && <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(s.url!); toast.success("Link copied"); }}><Copy /> Copy</Button>}
                        <Button size="sm" variant="ghost" onClick={() => void revoke(s.id)}><Trash2 /> Revoke</Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </aside>
      </div>
      <ShareDialog open={shareOpen} onOpenChange={setShareOpen} dossier={dossier} onShared={() => void loadShares()} />
    </div>
  );
}
