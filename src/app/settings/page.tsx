"use client";
import { AlertTriangle, Bot, CheckCircle2, CircleDashed, Clock, Link2, LogOut, Mail, PlugZap, ShieldCheck, Trash2, UserRound, Workflow } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-provider";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { Github } from "@/components/ui/icons";
import { api } from "@/lib/api";
import { AGENTS, TECHSNAP_ADAPTERS, type IntegrationState } from "@/lib/platform";
import { useStore, wipeLocalData } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

type Row = { id: string; name: string; state: IntegrationState; detail: string };
type Run = { id: string; agent: string; at: string; ms: number; source: string; ok: boolean; note?: string };

const STATE: Record<IntegrationState, { label: string; tone: "success" | "warn" | "neutral" | "accent"; icon: React.ReactNode }> = {
  working: { label: "Working", tone: "success", icon: <CheckCircle2 /> },
  simulated: { label: "Simulated", tone: "warn", icon: <CircleDashed /> },
  planned: { label: "Planned", tone: "neutral", icon: <Clock /> },
  "not-configured": { label: "Not configured", tone: "neutral", icon: <CircleDashed /> },
};

const SECTIONS = [
  { id: "account", label: "Account" },
  { id: "connections", label: "Connections" },
  { id: "privacy", label: "Privacy & data" },
  { id: "integrations", label: "Integrations" },
  { id: "agents", label: "Agent architecture" },
];

function StateBadge({ s }: { s: IntegrationState }) {
  return <Badge tone={STATE[s].tone}>{STATE[s].icon} {STATE[s].label}</Badge>;
}

export default function SettingsPage() {
  const { user, status, setUser, signOut, deleteAccount } = useAuth();
  const prefs = useStore((s) => s.prefs);
  const patch = useStore((s) => s.patch);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState<{ state: "loading" | "error" | "done"; items: Row[] }>({ state: "loading", items: [] });
  const [runs, setRuns] = useState<Run[]>([]);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => setName(user?.name ?? ""), [user?.name]);
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api<{ rows: Row[] }>("/api/integrations"), api<{ runs: Run[] }>("/api/agents/runs")]);
    setRows(a.ok ? { state: "done", items: a.data.rows } : { state: "error", items: [] });
    if (b.ok) setRuns(b.data.runs);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (status === "loading" || !user) return <PageSkeleton />;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 1) return toast.error("Enter your name.");
    setSaving(true);
    const r = await api<{ user: typeof user }>("/api/auth/account", { method: "PATCH", json: { name: name.trim() } });
    setSaving(false);
    if (!r.ok || !r.data.user) return toast.error(r.ok ? "Couldn't save." : r.error);
    setUser(r.data.user);
    toast.success("Name updated");
  }

  const runsByAgent = (logNames: readonly string[]) => runs.filter((r) => logNames.includes(r.agent));

  return (
    <div className="container pb-10">
      <PageHeader eyebrow="Profile & Settings" title="Your account, privacy and platform" description="Manage your account, data sources and your data — and see exactly which integrations and agents power RoleProof." />
      <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav className="hidden lg:block" aria-label="Settings sections">
          <ul className="sticky top-24 space-y-1 text-[13px]">{SECTIONS.map((s) => <li key={s.id}><a href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-fg">{s.label}</a></li>)}</ul>
        </nav>
        <div className="space-y-6">
          <Card id="account" className="scroll-mt-24">
            <CardHeader icon={<UserRound />} title="Account" subtitle={user.isDemo ? "Demo account — sign in with your email to keep your work under your own profile." : `Member since ${new Date(user.createdAt).toLocaleDateString()}`} />
            <CardBody className="space-y-5">
              <form onSubmit={saveName} className="flex max-w-md items-end gap-2">
                <div className="flex-1"><Field label="Display name"><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field></div>
                <Button type="submit" variant="secondary" loading={saving} disabled={name.trim() === user.name}>Save</Button>
              </form>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3.5 text-[13px]">
                <Mail className="size-4 text-subtle" />
                <span className="min-w-0 flex-1">{user.email ?? <span className="text-muted">Demo account — no email</span>}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.isDemo && <Button onClick={() => void signOut()}>Sign in with your email</Button>}
                <Button variant="ghost" onClick={() => void signOut()}><LogOut /> Sign out</Button>
              </div>
            </CardBody>
          </Card>

          <Card id="connections" className="scroll-mt-24">
            <CardHeader icon={<Link2 />} title="Connections" subtitle="Data sources RoleProof reads." />
            <CardBody className="space-y-3 text-[13px]">
              <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3.5">
                <Github className="size-4" />
                <span className="flex-1">GitHub — public repositories are read by username. No GitHub sign-in needed.</span>
                <Button size="sm" variant="secondary" asChild><Link href="/github">Open GitHub Intelligence</Link></Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3.5">
                <ShieldCheck className="size-4" />
                <span className="flex-1">Sign-in: {user.isDemo ? "demo session" : "email (no password)"}</span>
              </div>
            </CardBody>
          </Card>

          <Card id="privacy" className="scroll-mt-24">
            <CardHeader icon={<ShieldCheck />} title="Privacy & data" />
            <CardBody className="space-y-4 text-[13px]">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5">
                <input type="checkbox" checked={prefs.mentorUsesProfile} onChange={(e) => patch((s) => ({ prefs: { ...s.prefs, mentorUsesProfile: e.target.checked } }))} className="mt-0.5 accent-[hsl(var(--accent))]" />
                <span><span className="block font-medium">Let the AI Career Mentor use my profile</span><span className="text-muted">Your target role, readiness, gaps, roadmap steps, project names and application statuses are sent with each question so answers are personal. Off = general answers only.</span></span>
              </label>
              <ul className="space-y-1.5 text-muted">
                <li>• Recruiter dossiers are only shared with your explicit consent, expire, and can be revoked on the <Link href="/dossier" className="underline">Dossier</Link> page.</li>
                <li>• Analyses, learning progress and applications are stored in this browser, separately per account. Account, sessions and share links are stored on the server.</li>
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => { if (confirm("Remove all analyses, learning progress, applications and mentor chats from this browser? Your account stays.")) { wipeLocalData(); toast("Local data cleared"); setTimeout(() => location.reload(), 400); } }}><Trash2 /> Clear data on this device</Button>
              </div>
              <div className="rounded-xl border border-danger/30 bg-danger/[0.04] p-4">
                <p className="flex items-center gap-2 font-medium text-danger"><AlertTriangle className="size-4" /> Delete account</p>
                <p className="mt-1 text-muted">Permanently deletes your account, sessions, share links and agent logs, and clears this browser. This can&apos;t be undone. Type <b>DELETE</b> to confirm.</p>
                <div className="mt-3 flex max-w-sm gap-2">
                  <Input value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} placeholder="DELETE" aria-label="Type DELETE to confirm" />
                  <Button variant="danger" disabled={confirmDelete !== "DELETE"} loading={deleting} onClick={async () => { setDeleting(true); const ok = await deleteAccount(); setDeleting(false); if (!ok) toast.error("Couldn't delete the account — try again."); }}>Delete</Button>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card id="integrations" className="scroll-mt-24">
            <CardHeader icon={<PlugZap />} title="Integrations" subtitle="What's live, what's simulated and what's planned — nothing is presented as working when it isn't." />
            <CardBody>
              {rows.state === "loading" && <p className="text-[13px] text-muted">Checking…</p>}
              {rows.state === "error" && <ErrorState title="Couldn't load integration status" body="Try again in a moment." onRetry={() => void load()} />}
              <ul className="divide-y">
                {rows.items.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-[13px]">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{r.name}</span><span className="text-[12.5px] text-muted">{r.detail}</span></span>
                    <StateBadge s={r.state} />
                  </li>
                ))}
              </ul>
              <p className="mb-2 mt-5 text-[13px] font-semibold">Techsnap ecosystem adapters</p>
              <p className="mb-2 text-[12.5px] text-muted">RoleProof is designed as an intelligence layer Techsnap could plug in. We have no access to Techsnap&apos;s private data or internal APIs — these adapters run on mock data or are planned.</p>
              <ul className="divide-y">
                {TECHSNAP_ADAPTERS.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-[13px]">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{a.name}</span><span className="text-[12.5px] text-muted">{a.detail}</span></span>
                    <StateBadge s={a.state} />
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>

          <Card id="agents" className="scroll-mt-24">
            <CardHeader icon={<Workflow />} title="Agent architecture" subtitle="A central orchestrator routes work to specialised agents over a shared inference layer. Runs below are yours only — timing and source, never content." />
            <CardBody className="grid gap-2.5 md:grid-cols-2">
              {AGENTS.map((a) => {
                const mine = runsByAgent(a.log);
                const last = mine[0];
                return (
                  <Link key={a.id} href={a.href} className={cn("rounded-xl border p-3.5 transition-colors hover:border-accent/40", a.id === "orchestrator" && "md:col-span-2 border-accent/30 bg-accent/[0.04]")}>
                    <p className="flex items-center justify-between gap-2 text-[13.5px] font-medium"><span className="flex items-center gap-2"><Bot className="size-4 text-accent-text" />{a.name}</span>{mine.length > 0 && <span className="text-[11px] font-normal text-subtle">{mine.length} run{mine.length > 1 ? "s" : ""}</span>}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{a.role}</p>
                    {last && <p className="mt-1.5 text-[11.5px] text-subtle">Last: {timeAgo(last.at)} · {last.ms} ms · {last.source}{last.note ? ` · ${last.note}` : ""}</p>}
                  </Link>
                );
              })}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
