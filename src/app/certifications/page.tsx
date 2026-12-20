"use client";
import { AnimatePresence } from "framer-motion";
import { Award, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-provider";
import { AddCredential, type AddExtras } from "@/components/certs/add-credential";
import { CredentialCard } from "@/components/certs/credential-card";
import { CERT_STATUS } from "@/components/certs/status";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { EmptyState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api";
import { uid, type CertStatus, type Certification } from "@/lib/career";
import { summarise, textSignals, type CertFields } from "@/lib/certs-authenticity";
import { useHydrated, useWorkspace } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { canonical } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

type Check = { status: CertStatus; method: string; detail: string; name?: string; issuer?: string; issuedOn?: string; expiresOn?: string; skills: string[]; checkedAt: string; verifyUrl?: string };
type Filter = CertStatus | "all" | "flagged";

export default function CertificationsPage() {
  const h = useHydrated();
  const ws = useWorkspace();
  const { user } = useAuth();
  const certs = useStore((s) => s.certs);
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.log);
  const [busy, setBusy] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const required = useMemo(() => new Set(ws.state === "ready" ? ws.d.job.requirements.map((r) => canonical(r.skill)) : []), [ws]);

  async function check(input: CertFields, prev?: Certification, extras?: AddExtras): Promise<boolean> {
    const r = await api<{ check: Check }>("/api/certifications/verify", { method: "POST", json: input });
    if (!r.ok) {
      toast.error(r.error);
      return false;
    }
    const c = r.data.check;
    const cert: Certification = {
      id: prev?.id ?? uid("cert"),
      name: c.name || input.name || "Untitled credential",
      issuer: c.issuer || input.issuer,
      credentialId: input.credentialId,
      url: c.verifyUrl || input.url,
      issuedOn: (c.issuedOn || input.issuedOn).slice(0, 10),
      expiresOn: (c.expiresOn || input.expiresOn || "").slice(0, 10),
      fileName: prev?.fileName ?? extras?.fileName,
      status: c.status,
      method: c.method,
      detail: c.detail,
      checkedAt: c.checkedAt,
      skills: c.skills.map(canonical),
      source: prev?.source ?? extras?.source,
      authenticity: extras?.authenticity ?? prev?.authenticity,
    };
    // Link-only: judge consistency on what the issuer returned, not on the empty form.
    if (cert.source === "link" && (extras || prev)) {
      const fields = { name: cert.name, issuer: cert.issuer, credentialId: cert.credentialId, url: cert.url, issuedOn: cert.issuedOn, expiresOn: cert.expiresOn };
      const issuerBacked = c.method.startsWith("Open Badges");
      const sig = textSignals("", fields, { accountName: user?.name ?? "" }).filter((x) => !(issuerBacked && (x.id === "issuer-missing" || x.id === "issuer-unknown")));
      if (issuerBacked) sig.unshift({ id: "issuer-api", group: "issuer", level: "ok", label: "Details came from the issuer", detail: c.method });
      cert.authenticity = summarise(sig, "text");
    }
    patch((s) => ({ certs: prev ? s.certs.map((x) => (x.id === prev.id ? cert : x)) : [cert, ...s.certs] }));
    if (!prev) {
      setOpenId(cert.id);
      setFilter("all");
    }
    if (cert.status === "verified") {
      log("certification", `Verified credential: ${cert.name}`, `cert:${cert.id}`);
      toast.success("Credential verified", { description: cert.skills.length ? `${cert.skills.join(", ")} now carry Verified evidence.` : "Recorded with its issuer source." });
    } else toast(CERT_STATUS[cert.status].label, { description: cert.detail });
    if (cert.authenticity?.ai === "declared") toast.warning("This file declares AI generation", { description: "Recruiters will see this flag. Add the issuer's verification link to settle it." });
    return true;
  }

  function remove(c: Certification) {
    const at = certs.findIndex((x) => x.id === c.id);
    patch((s) => ({ certs: s.certs.filter((x) => x.id !== c.id) }));
    toast("Credential removed", {
      action: { label: "Undo", onClick: () => patch((s) => (s.certs.some((x) => x.id === c.id) ? s : { certs: [...s.certs.slice(0, at), c, ...s.certs.slice(at)] })) },
    });
  }

  if (!h) return <PageSkeleton />;
  const counts = certs.reduce<Record<string, number>>((a, c) => ({ ...a, [c.status]: (a[c.status] ?? 0) + 1 }), {});
  const flagged = certs.filter((c) => c.authenticity && c.authenticity.verdict !== "consistent").length;
  const shown = certs.filter((c) => (filter === "all" ? true : filter === "flagged" ? c.authenticity && c.authenticity.verdict !== "consistent" : c.status === filter));
  const tiles: { id: Filter; label: string; n: number; title: string }[] = [
    { id: "all", label: "All", n: certs.length, title: "Every credential" },
    ...(Object.keys(CERT_STATUS) as CertStatus[]).map((s) => ({ id: s as Filter, label: CERT_STATUS[s].label, n: counts[s] ?? 0, title: CERT_STATUS[s].blurb })),
    { id: "flagged", label: "Flagged", n: flagged, title: "Authenticity signals worth checking" },
  ];

  return (
    <div className="container pb-10">
      <PageHeader eyebrow="Certification Intelligence" title="Certifications recruiters can trust" description="Add a credential by link, file or pasted text. We check AI generation and editing signals, then ask the issuer. Only issuer-confirmed credentials issued to you become Verified evidence." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
        <Card className="h-fit min-w-0 lg:sticky lg:top-20">
          <CardHeader icon={<Award />} title="Add a credential" subtitle="Link, certificate file, or pasted text" />
          <CardBody>
            <AddCredential accountName={user?.name ?? ""} onSubmit={(f, extras) => check(f, undefined, extras)} />
          </CardBody>
        </Card>

        <div className="min-w-0 space-y-4">
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Filter credentials">
            {tiles.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter === t.id}
                title={t.title}
                onClick={() => setFilter(t.id)}
                className={cn("flex shrink-0 items-baseline gap-2 rounded-xl border px-3 py-2 text-left transition-colors", filter === t.id ? "border-accent/50 bg-accent/[0.08]" : "bg-surface hover:bg-surface-2/60", t.id === "flagged" && t.n > 0 && filter !== t.id && "border-warn/40")}
              >
                <span className="tabular text-[17px] font-semibold leading-none">{t.n}</span>
                <span className="whitespace-nowrap text-[12px] text-muted">{t.label}</span>
              </button>
            ))}
          </div>

          {certs.length === 0 ? (
            <EmptyState icon={<Award />} title="No credentials yet" body="Add a certification to see whether it shows AI or editing signals, whether the issuer can verify it, and which job requirements it supports." />
          ) : shown.length === 0 ? (
            <EmptyState icon={<Award />} title="Nothing in this view" body="No credentials match this filter." action={{ label: "Show all", onClick: () => setFilter("all") }} />
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {shown.map((c) => (
                  <CredentialCard
                    key={c.id}
                    c={c}
                    open={openId === c.id}
                    onToggle={() => setOpenId(openId === c.id ? null : c.id)}
                    required={required}
                    busy={busy === c.id}
                    onRecheck={async () => {
                      setBusy(c.id);
                      await check({ name: c.name, issuer: c.issuer, credentialId: c.credentialId, url: c.url, issuedOn: c.issuedOn, expiresOn: c.expiresOn }, c);
                      setBusy(null);
                    }}
                    onRemove={() => remove(c)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
          <Notice icon={<ShieldAlert />}>Verified credentials raise their mapped skills to <b>Verified</b> on your evidence graph. Recruiters see every other status as it is — and authenticity flags travel with the credential.</Notice>
        </div>
      </div>
    </div>
  );
}
