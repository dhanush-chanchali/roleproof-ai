"use client";
import { BadgeCheck, FileUp, Link2, ListChecks, ScanText, Sparkles, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AuthenticityChips, AuthenticityReport } from "@/components/certs/authenticity";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/collapsible";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { summarise, textSignals, type Authenticity, type CertFields } from "@/lib/certs-authenticity";
import { cn } from "@/lib/utils";

export type Mode = "link" | "file" | "text";
export type AddExtras = { authenticity: Authenticity; source: Mode; fileName?: string };
type Analysis = { authenticity: Authenticity; source: Mode; fileName?: string; text: string };
type AnalyzeResponse = { fields: CertFields; authenticity: Authenticity; fileName?: string; textPreview: string };

const EMPTY: CertFields = { name: "", issuer: "", credentialId: "", url: "", issuedOn: "", expiresOn: "" };
const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp";
const MAX = 8 * 1024 * 1024;

/** Re-derive authenticity after the candidate edits fields: keep file-level signals, recompute text/link checks. */
function finalAuthenticity(f: CertFields, a: Analysis | null, accountName: string): Authenticity {
  if (!a) return summarise(textSignals("", f, { accountName }), "text");
  const fileLevel = a.authenticity.signals.filter((s) => s.group === "ai" || s.group === "editing" || s.id.startsWith("pdf-") || s.id.startsWith("img-"));
  const out = summarise([...fileLevel, ...textSignals(a.text, f, { accountName })], a.authenticity.source, a.authenticity.ai);
  return a.authenticity.reviewer ? { ...out, reviewer: a.authenticity.reviewer } : out;
}

export function AddCredential({ accountName, onSubmit }: { accountName: string; onSubmit: (f: CertFields, extras: AddExtras) => Promise<boolean> }) {
  const [mode, setMode] = useState<Mode>("link");
  const [f, setF] = useState<CertFields>(EMPTY);
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState<"analyze" | "submit" | null>(null);
  const [drag, setDrag] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [errors, setErrors] = useState<Partial<Record<keyof CertFields | "text", string>>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  function applyResult(r: AnalyzeResponse, source: Mode) {
    setF((cur) => ({ name: cur.name || r.fields.name, issuer: cur.issuer || r.fields.issuer, credentialId: cur.credentialId || r.fields.credentialId, url: cur.url || r.fields.url, issuedOn: cur.issuedOn || r.fields.issuedOn, expiresOn: cur.expiresOn || r.fields.expiresOn }));
    setAnalysis({ authenticity: r.authenticity, source, fileName: r.fileName, text: r.textPreview });
    setDetailsOpen(true);
    const found = Object.values(r.fields).filter(Boolean).length;
    toast.success("Certificate analysed", { description: `${found ? `${found} detail${found === 1 ? "" : "s"} extracted. ` : ""}Review the authenticity check below.` });
  }

  async function onFile(file: File) {
    if (file.size > MAX) return toast.error("That file is over 8 MB", { description: "Try a smaller file, or paste the certificate text." });
    if (!/\.(pdf|png|jpe?g|webp)$/i.test(file.name)) return toast.error("Unsupported file", { description: "Upload a PDF, PNG, JPG or WebP." });
    setBusy("analyze");
    const fd = new FormData();
    fd.append("file", file);
    try {
      const r = await fetch("/api/certifications/analyze", { method: "POST", body: fd });
      const j = (await r.json()) as ({ ok: true } & AnalyzeResponse) | { ok: false; error: string };
      if (!j.ok) throw new Error(j.error);
      applyResult(j, "file");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't analyse that file", { description: "You can still fill in the details by hand." });
    } finally {
      setBusy(null);
    }
  }

  async function analyseText() {
    if (text.trim().length < 10) return setErrors({ text: "Paste the full certificate text (at least a sentence)." });
    setErrors({});
    setBusy("analyze");
    const r = await api<AnalyzeResponse>("/api/certifications/analyze", { method: "POST", json: { text } });
    setBusy(null);
    if (!r.ok) return toast.error(r.error);
    applyResult(r.data, "text");
  }

  function reset() {
    setF(EMPTY);
    setText("");
    setAnalysis(null);
    setErrors({});
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof errors = {};
    if (f.name.trim().length < 2 && !f.url.trim()) errs.name = "Enter the certification name (or a verification link).";
    if (f.url && !/^https?:\/\//i.test(f.url)) errs.url = "Use a full link starting with https://";
    if (f.issuedOn && f.expiresOn && f.expiresOn < f.issuedOn) errs.expiresOn = "Expiry is before the issue date.";
    setErrors(errs);
    if (Object.keys(errs).length) {
      setDetailsOpen(true);
      return;
    }
    setBusy("submit");
    const ok = await onSubmit(f, { authenticity: finalAuthenticity(f, analysis, accountName), source: analysis?.source ?? mode, fileName: analysis?.fileName });
    setBusy(null);
    if (ok) reset();
  }

  const set = (k: keyof CertFields) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="link"><Link2 className="mr-1.5 size-3.5" /> Link</TabsTrigger>
          <TabsTrigger value="file"><FileUp className="mr-1.5 size-3.5" /> Upload</TabsTrigger>
          <TabsTrigger value="text"><ScanText className="mr-1.5 size-3.5" /> Paste text</TabsTrigger>
        </TabsList>
      </Tabs>

      {mode === "link" && (
        <Field label="Verification link" hint="Credly links are verified automatically. Others are checked for domain and format." error={errors.url}>
          <Input value={f.url} onChange={set("url")} placeholder="https://www.credly.com/badges/…" inputMode="url" autoFocus />
        </Field>
      )}

      {mode === "file" && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload a certificate file"
          onClick={() => fileRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), fileRef.current?.click())}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); const file = e.dataTransfer.files?.[0]; if (file) void onFile(file); }}
          className={cn("grid cursor-pointer place-items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all", drag ? "scale-[1.01] border-accent bg-accent/[0.06]" : "hover:border-accent/50 hover:bg-surface-2/40", busy === "analyze" && "pointer-events-none opacity-70")}
        >
          <span className="grid size-11 place-items-center rounded-xl bg-accent/10 text-accent-text ring-1 ring-inset ring-accent/25">{busy === "analyze" ? <Sparkles className="size-5 animate-pulse" /> : <FileUp className="size-5" />}</span>
          <p className="text-[13.5px] font-medium">{busy === "analyze" ? "Analysing certificate…" : analysis?.fileName ? `Analysed ${analysis.fileName}` : "Drop a certificate here, or click to browse"}</p>
          <p className="text-[12px] text-subtle">PDF, PNG, JPG or WebP · up to 8 MB · checked for AI generation &amp; editing</p>
          <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void onFile(file); e.target.value = ""; }} />
        </div>
      )}

      {mode === "text" && (
        <div className="space-y-2.5">
          <Field label="Certificate text" hint="Paste everything on the certificate: name, issuer, dates, ID and link." error={errors.text}>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-[130px]" maxLength={20000} placeholder={"AWS Certified Cloud Practitioner\nAmazon Web Services\nIssued to Priya Sharma · Jan 10, 2025\nhttps://www.credly.com/badges/…"} />
          </Field>
          <Button type="button" variant="secondary" className="w-full" loading={busy === "analyze"} onClick={analyseText}><Sparkles /> Analyse text</Button>
        </div>
      )}

      {analysis && (
        <Disclosure title="Authenticity & AI check" subtitle={analysis.fileName ?? "Pasted text"} icon={<ScanText />} defaultOpen right={<span className="hidden gap-1 sm:flex"><AuthenticityChips a={analysis.authenticity} /></span>}>
          <AuthenticityReport a={analysis.authenticity} />
        </Disclosure>
      )}

      <Disclosure title="Credential details" subtitle={f.name || (mode === "link" ? "Optional — filled from the issuer when possible" : "Filled from your file or text — edit anything")} icon={<ListChecks />} open={detailsOpen} onOpenChange={setDetailsOpen}>
        <div className="space-y-3">
          <Field label="Certification name" error={errors.name}><Input value={f.name} onChange={set("name")} placeholder="AWS Certified Cloud Practitioner" /></Field>
          <Field label="Issuing organization"><Input value={f.issuer} onChange={set("issuer")} placeholder="Amazon Web Services" /></Field>
          {mode !== "link" && <Field label="Verification link" error={errors.url}><Input value={f.url} onChange={set("url")} placeholder="https://" inputMode="url" /></Field>}
          <Field label="Credential ID"><Input value={f.credentialId} onChange={set("credentialId")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Issued on"><Input type="date" value={f.issuedOn} onChange={set("issuedOn")} /></Field>
            <Field label="Expires on" error={errors.expiresOn}><Input type="date" value={f.expiresOn} onChange={set("expiresOn")} /></Field>
          </div>
        </div>
      </Disclosure>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" loading={busy === "submit"} disabled={busy === "analyze"}><BadgeCheck /> Check &amp; add credential</Button>
        {(analysis || f.name || f.url || text) && <Button type="button" variant="ghost" onClick={reset} aria-label="Clear form"><X /></Button>}
      </div>
      <p className="text-[11.5px] leading-relaxed text-subtle">Only the issuer can verify a credential. For Credly badges we compare the hashed recipient with your <b>verified</b> account email on our server — your email is never sent to the issuer. Files and text are analysed, never treated as proof.</p>
    </form>
  );
}
