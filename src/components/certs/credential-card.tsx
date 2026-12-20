"use client";
import { Award, ExternalLink, FileText, Link2, RefreshCw, ScanText, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { CERT_STATUS } from "@/components/certs/status";
import { AuthenticityChips, AuthenticityReport } from "@/components/certs/authenticity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chevron, Collapse, Disclosure } from "@/components/ui/collapsible";
import type { Certification } from "@/lib/career";
import { cn, fmtDate, timeAgo } from "@/lib/utils";

const SOURCE: Record<NonNullable<Certification["source"]>, { icon: React.ReactNode; label: string }> = {
  link: { icon: <Link2 />, label: "Added by link" },
  file: { icon: <FileText />, label: "Added from a file" },
  text: { icon: <ScanText />, label: "Added from pasted text" },
};

export function CredentialCard({ c, open, onToggle, required, busy, onRecheck, onRemove }: { c: Certification; open: boolean; onToggle: () => void; required: Set<string>; busy: boolean; onRecheck: () => void; onRemove: () => void }) {
  const m = CERT_STATUS[c.status];
  const hits = c.skills.filter((s) => required.has(s));
  const id = `cred-${c.id}`;
  return (
    <motion.div layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} className={cn("overflow-hidden rounded-2xl border bg-surface shadow-card transition-colors", open && "border-accent/30", c.status === "verified" && "ring-1 ring-lvl-verified/30")}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={id} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface-2/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/50">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset [&_svg]:size-[18px]", c.status === "verified" ? "bg-lvl-verified/10 text-lvl-verified ring-lvl-verified/25" : "bg-surface-2 text-muted ring-border")}>{c.status === "verified" ? m.icon : <Award />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14.5px] font-semibold">{c.name}</span>
          <span className="block truncate text-[12.5px] text-muted">{c.issuer || "Issuer not given"}{c.issuedOn ? ` · ${fmtDate(c.issuedOn)}` : ""}</span>
          <span className="mt-1.5 flex flex-wrap gap-1.5 sm:hidden">
            <Badge tone={m.tone}>{m.icon} {m.label}</Badge>
            {c.authenticity && <AuthenticityChips a={c.authenticity} />}
          </span>
        </span>
        <span className="hidden shrink-0 flex-wrap justify-end gap-1.5 sm:flex">
          {c.authenticity && <AuthenticityChips a={c.authenticity} />}
          <Badge tone={m.tone}>{m.icon} {m.label}</Badge>
        </span>
        <Chevron open={open} />
      </button>
      <Collapse open={open} id={id} className="space-y-3.5 border-t px-4 pb-4 pt-3.5">
        <p className="text-[13px] leading-relaxed text-muted">{c.detail}</p>
        <dl className="grid gap-x-4 gap-y-1.5 text-[12.5px] sm:grid-cols-2">
          <div className="flex gap-2"><dt className="text-subtle">Checked by</dt><dd className="min-w-0 truncate">{c.method}{c.checkedAt ? ` · ${timeAgo(c.checkedAt)}` : ""}</dd></div>
          {c.credentialId && <div className="flex gap-2"><dt className="text-subtle">Credential ID</dt><dd className="min-w-0 truncate font-mono text-[12px]">{c.credentialId}</dd></div>}
          {c.expiresOn && <div className="flex gap-2"><dt className="text-subtle">Expires</dt><dd>{fmtDate(c.expiresOn)}</dd></div>}
          {c.source && <div className="flex items-center gap-2 [&_svg]:size-3.5"><dt className="text-subtle">Source</dt><dd className="flex items-center gap-1">{SOURCE[c.source].icon} {SOURCE[c.source].label}{c.fileName ? ` (${c.fileName})` : ""}</dd></div>}
        </dl>
        {c.skills.length > 0 && (
          <div>
            <div className="flex flex-wrap gap-1.5">{c.skills.map((s) => <Badge key={s} tone={hits.includes(s) ? "accent" : "neutral"}>{s}</Badge>)}</div>
            {hits.length > 0 && <p className="mt-1.5 text-[12px] text-accent-text">Supports your target job: {hits.join(", ")}{c.status !== "verified" ? " (once verified)" : ""}</p>}
          </div>
        )}
        {c.authenticity && (
          <Disclosure title="Authenticity & AI check" subtitle={c.authenticity.summary} icon={<ScanText />} defaultOpen={c.authenticity.verdict !== "consistent"} className="bg-surface-2/20">
            <AuthenticityReport a={c.authenticity} />
          </Disclosure>
        )}
        <div className="flex flex-wrap gap-2">
          {c.url && <Button size="sm" variant="secondary" asChild><a href={c.url} target="_blank" rel="noopener noreferrer"><ExternalLink /> Open at issuer</a></Button>}
          <Button size="sm" variant="ghost" loading={busy} onClick={onRecheck}><RefreshCw /> Re-check with issuer</Button>
          <Button size="sm" variant="ghost" onClick={onRemove} className="text-danger hover:text-danger"><Trash2 /> Remove</Button>
        </div>
      </Collapse>
    </motion.div>
  );
}
