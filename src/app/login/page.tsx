"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, Sparkles, UserRound } from "lucide-react";
import { toast } from "sonner";
import { AuthShell, Divider } from "@/components/auth/auth-shell";
import { useAuth, type SessionUser } from "@/components/auth/auth-provider";
import { useDemoLogin } from "@/components/auth/use-demo-login";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { ErrorState, Notice } from "@/components/ui/states";
import { api } from "@/lib/api";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** A ready-made regular (non-demo) account for quick access. */
const USER = { name: "RoleProof Admin", email: "admin@roleproof.ai" };

function LoginForm() {
  const params = useSearchParams();
  const raw = params.get("next") || "/dashboard";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/dashboard";
  const router = useRouter();
  const { setUser } = useAuth();
  const demo = useDemoLogin();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"form" | "user" | null>(null);
  const [error, setError] = useState<string | null>(params.get("error"));
  const emailOk = EMAIL.test(email.trim());

  async function signIn(who: { email: string; name?: string }, via: "form" | "user") {
    setError(null);
    setBusy(via);
    const r = await api<{ user: SessionUser; created: boolean }>("/api/auth/login", { method: "POST", json: { email: who.email, name: who.name || undefined } });
    setBusy(null);
    if (!r.ok) return setError(r.error);
    setUser(r.data.user);
    toast.success(r.data.created ? `Welcome, ${r.data.user.name.split(" ")[0]}!` : `Welcome back, ${r.data.user.name.split(" ")[0]}`);
    router.replace(next);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailOk) return setError("Enter a valid email address.");
    void signIn({ email: email.trim(), name: name.trim() }, "form");
  }

  return (
    <AuthShell title="Sign in" subtitle="Enter your name and email to open your workspace. Use the same email next time to pick up where you left off.">
      {params.get("expired") && <Notice tone="warn" className="mb-5">Your session expired. Sign in again to continue.</Notice>}
      {params.get("signedOut") && <Notice className="mb-5">You&apos;ve been signed out.</Notice>}
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" optional>
          <Input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" maxLength={80} />
        </Field>
        <Field label="Email">
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" required autoFocus />
        </Field>
        {error && <ErrorState title="Couldn't sign you in" body={error} />}
        <Button type="submit" size="lg" className="w-full" loading={busy === "form"} disabled={!emailOk || !!busy}>
          Continue <ArrowRight />
        </Button>
      </form>
      <Divider label="just looking?" />
      <Button variant="secondary" size="lg" className="w-full" loading={demo.busy} onClick={() => demo.start()}>
        <Sparkles /> Explore with a demo account
      </Button>
      <p className="mt-2 text-center text-[12px] text-subtle">A guest account with sample data. Nothing is shared.</p>

      <section aria-labelledby="user-box" className="mt-6 rounded-2xl border bg-surface-2/40 p-4">
        <p id="user-box" className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-subtle">Sign in as user</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent/10 text-accent-text ring-1 ring-inset ring-accent/25"><UserRound className="size-4" /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-medium">{USER.name}</span>
            <span className="block truncate font-mono text-[12.5px] text-muted">{USER.email}</span>
          </span>
        </div>
        <p className="mt-2 text-[12px] text-subtle">Regular account — no password. Your work is saved to it.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="ghost" size="md" onClick={() => { setName(USER.name); setEmail(USER.email); setError(null); }} disabled={!!busy}>Fill the form</Button>
          <Button size="md" loading={busy === "user"} disabled={!!busy} onClick={() => void signIn(USER, "user")}>Sign in as user</Button>
        </div>
      </section>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
