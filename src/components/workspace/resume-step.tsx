"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FileText, Loader2, UploadCloud, X } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { Textarea } from "@/components/ui/input";
import { Badge, SkillChip } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/states";
import { parseResumeOffline } from "@/lib/fallback/resume";
import { SAMPLE_CANDIDATES } from "@/data/resumes";
import { cn } from "@/lib/utils";

export function ResumeStep({ value, onChange, error, onPickSample }: { value: string; onChange: (v: string) => void; error?: string; onPickSample: (id: string) => void }) {
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileErr, setFileErr] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const preview = useMemo(() => {
    if (value.trim().length < 80) return null;
    try {
      return parseResumeOffline(value);
    } catch {
      return null;
    }
  }, [value]);

  const upload = useCallback(
    async (f: File) => {
      setFileErr(null);
      if (!/\.(pdf|docx|txt|md)$/i.test(f.name)) {
        setFileErr("Unsupported file type. Upload a PDF or DOCX, or paste your resume text below.");
        return;
      }
      setBusy(true);
      setFileName(f.name);
      try {
        const fd = new FormData();
        fd.append("file", f);
        const r = await fetch("/api/parse", { method: "POST", body: fd });
        const j = (await r.json()) as { text?: string; error?: string };
        if (!r.ok || !j.text) throw new Error(j.error ?? "Couldn't read that file.");
        onChange(j.text);
      } catch (e) {
        setFileErr(e instanceof Error ? e.message : "Couldn't read that file.");
        setFileName(null);
      } finally {
        setBusy(false);
      }
    },
    [onChange],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
      <div className="space-y-4">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files?.[0];
            if (f) upload(f);
          }}
          onClick={() => input.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          className={cn(
            "group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-all",
            drag ? "border-accent bg-accent/[0.06]" : "border-border hover:border-fg/25 hover:bg-surface-2/50",
          )}
        >
          <input ref={input} type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <div className="grid size-12 place-items-center rounded-2xl bg-surface-2 ring-1 ring-inset ring-border transition-transform group-hover:-translate-y-0.5">
            {busy ? <Loader2 className="size-5 animate-spin text-accent-text" /> : <UploadCloud className="size-5 text-muted" />}
          </div>
          <p className="mt-3 text-sm font-medium">{busy ? `Reading ${fileName}…` : "Drop your resume here, or click to upload"}</p>
          <p className="mt-1 text-[12.5px] text-subtle">PDF or DOCX, up to 5 MB · parsed on our server, never shared</p>
        </div>
        {fileErr && <ErrorState title="We couldn't use that file" body={fileErr} />}

        <div className="flex items-center gap-3 text-[12px] text-subtle">
          <div className="h-px flex-1 bg-border" /> or paste the text <div className="h-px flex-1 bg-border" />
        </div>
        <div className="relative">
          <Textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="Paste your resume text here…" className="min-h-[260px] font-mono text-[12.5px]" invalid={!!error} />
          {value && (
            <button onClick={() => { onChange(""); setFileName(null); }} className="absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-fg" aria-label="Clear resume">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        {error && <p className="text-[12.5px] text-danger">{error}</p>}
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-subtle">
          Use a sample:
          {SAMPLE_CANDIDATES.map((c) => (
            <button key={c.id} onClick={() => onPickSample(c.id)} className="rounded-lg border bg-surface px-2.5 py-1 text-[12.5px] text-fg transition-colors hover:bg-surface-2">
              {c.name.split(" ")[0]} · {c.tagline}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border bg-surface-2/40 p-5">
        <p className="flex items-center gap-2 text-[13px] font-medium">
          <FileText className="size-4 text-muted" /> Parsed preview
        </p>
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.p key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-10 text-center text-[13px] text-subtle">
              Your detected sections and skills will appear here.
            </motion.p>
          ) : (
            <motion.div key="p" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 space-y-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-lvl-verified" />
                <div>
                  <p className="font-semibold">{preview.name}</p>
                  <p className="text-[12.5px] text-muted">{preview.headline || preview.email}</p>
                </div>
              </div>
              <div>
                <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">Detected sections</p>
                <div className="flex flex-wrap gap-1.5">
                  {preview.sections.filter((s) => s.title !== "Header").map((s) => (
                    <Badge key={s.title}>
                      {s.title} · {s.lines.length}
                    </Badge>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">Skills you claim · {preview.skills.length}</p>
                <div className="flex flex-wrap gap-1.5">
                  {preview.skills.slice(0, 14).map((s) => <SkillChip key={s.name} name={s.name} level="CLAIMED" />)}
                </div>
              </div>
              {preview.hiddenSkills.length > 0 && (
                <div>
                  <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-subtle">Hidden skills spotted · {preview.hiddenSkills.length}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {preview.hiddenSkills.slice(0, 10).map((s) => (
                      <span key={s.name} className="rounded-lg border border-dashed border-lvl-defended/40 bg-lvl-defended/[0.06] px-2.5 py-1 text-[12.5px] text-fg">
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[12px] text-subtle">
                {preview.projects.length} projects · {preview.experience.length} roles · {preview.education.length} education entries
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
