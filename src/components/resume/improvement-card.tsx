"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Pencil, RotateCcw, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import type { ResumeImprovement } from "@/lib/schemas";
import type { ImprovementState } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function ImprovementCard({ imp, st, onChange }: { imp: ResumeImprovement; st: ImprovementState; onChange: (s: ImprovementState) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(st.text ?? imp.improved);
  const flagged = imp.needsConfirmation;
  const awaiting = flagged && st.confirmed === undefined;
  const status = st.status;
  return (
    <motion.div layout className={cn("rounded-2xl border bg-surface p-4 shadow-card transition-colors", status === "accepted" && "border-lvl-verified/35", status === "rejected" && "opacity-60", flagged && status === "pending" && "border-warn/35")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-subtle">{imp.section}</span>
        <div className="flex items-center gap-1.5">
          {flagged ? <Badge tone="warn"><AlertTriangle /> Needs your confirmation</Badge> : <Badge tone="success"><ShieldCheck /> Evidence-backed</Badge>}
          {status === "accepted" && <Badge tone="success"><Check /> Accepted</Badge>}
          {status === "rejected" && <Badge>Rejected</Badge>}
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl bg-surface-2/50 p-3">
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-subtle">Original</p>
          <p className="text-[13px] leading-relaxed text-muted">{imp.original}</p>
        </div>
        <div className={cn("rounded-xl p-3 ring-1 ring-inset", flagged ? "bg-warn/[0.05] ring-warn/20" : "bg-lvl-verified/[0.05] ring-lvl-verified/20")}>
          <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wider text-subtle">Suggested</p>
          {editing ? (
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-[90px] text-[13px]" autoFocus />
          ) : (
            <p className="text-[13px] leading-relaxed text-fg">{st.text ?? imp.improved}</p>
          )}
        </div>
      </div>

      {imp.evidenceUsed.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {imp.evidenceUsed.map((e) => (
            <span key={e} className="rounded-md bg-lvl-demonstrated/10 px-2 py-0.5 text-[11.5px] text-lvl-demonstrated">{e}</span>
          ))}
        </div>
      )}

      <AnimatePresence>
        {awaiting && status !== "rejected" && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-warn/30 bg-warn/[0.06] p-3 sm:flex-row sm:items-center">
              <AlertTriangle className="size-4 shrink-0 text-warn" />
              <p className="flex-1 text-[13px] text-fg">{imp.confirmationQuestion}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => onChange({ ...st, confirmed: true })}>Yes, I used it</Button>
                <Button size="sm" variant="ghost" onClick={() => onChange({ ...st, confirmed: false, status: "rejected" })}>No — leave it out</Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {flagged && st.confirmed === true && status !== "accepted" && (
        <p className="mt-3 text-[12px] text-muted">Confirmed by you. Tip: back it up with a repo or a mission so it becomes Demonstrated.</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <Button size="sm" onClick={() => { onChange({ ...st, text: draft, status: awaiting ? st.status : "accepted" }); setEditing(false); }}>Save edit</Button>
            <Button size="sm" variant="ghost" onClick={() => { setDraft(st.text ?? imp.improved); setEditing(false); }}>Cancel</Button>
          </>
        ) : status === "pending" ? (
          <>
            <Button size="sm" onClick={() => onChange({ ...st, status: "accepted" })} disabled={awaiting}><Check /> Accept</Button>
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}><Pencil /> Edit</Button>
            <Button size="sm" variant="ghost" onClick={() => onChange({ ...st, status: "rejected" })}><X /> Reject</Button>
            {awaiting && <span className="text-[12px] text-subtle">Answer the question above to accept.</span>}
          </>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => onChange({ status: "pending", text: st.text })}><RotateCcw /> Undo</Button>
        )}
      </div>
    </motion.div>
  );
}
