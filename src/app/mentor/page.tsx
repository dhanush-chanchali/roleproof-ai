"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Bot, BookOpen, Briefcase, Database, MessageSquarePlus, Search, ShieldCheck, Sparkles, Trash2, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RichText } from "@/components/mentor/rich-text";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { uid, type ChatMessage, type ChatSource, type Conversation } from "@/lib/career";
import { useHydrated } from "@/lib/hooks";
import { useMentorContext } from "@/lib/mentor-context";
import { useStore } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

type Reply = { answer: string; sources: ChatSource[]; agents: string[]; followUps: string[]; offline: boolean; intent: string };

const STARTERS = [
  { icon: <Sparkles />, text: "What should I focus on this week?" },
  { icon: <Briefcase />, text: "Find frontend internships in Bengaluru" },
  { icon: <BookOpen />, text: "Explain SQL joins with an example" },
  { icon: <ShieldCheck />, text: "How do I get a certification verified?" },
];
const KIND_ICON: Record<string, React.ReactNode> = { "Your profile": <UserRound />, "Live job": <Briefcase />, Lesson: <BookOpen />, Course: <BookOpen />, "Cheat sheet": <Database />, "Platform guide": <ShieldCheck />, "Company directory": <Search /> };

function Thinking({ steps }: { steps: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, steps.length - 1)), 650);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-text"><Bot className="size-4" /></span>
      <div className="rounded-2xl rounded-tl-sm border bg-surface px-4 py-3 text-[13px] text-muted">
        <span className="flex items-center gap-2"><span className="flex gap-1">{[0, 1, 2].map((d) => <motion.span key={d} className="size-1.5 rounded-full bg-accent" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }} />)}</span>{steps[i]}</span>
      </div>
    </div>
  );
}

function Message({ m, onFollow, last }: { m: ChatMessage; onFollow: (q: string) => void; last: boolean }) {
  if (m.role === "user")
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-accent px-4 py-2.5 text-[14px] text-accent-fg">{m.text}</div>
      </div>
    );
  const follow = m.followUps ?? [];
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-text"><Bot className="size-4" /></span>
      <div className="min-w-0 max-w-[88%] space-y-2.5">
        <div className="rounded-2xl rounded-tl-sm border bg-surface px-4 py-3 text-[14px] leading-relaxed"><RichText text={m.text} sources={m.sources} /></div>
        {!!m.agents?.length && (
          <p className="flex flex-wrap items-center gap-1 text-[11px] text-subtle">
            {m.agents.map((a, i) => <span key={a} className="flex items-center gap-1">{i > 0 && <span>→</span>}<span className="rounded-md bg-surface-2 px-1.5 py-0.5">{a}</span></span>)}
            {m.offline && <span className="ml-1">· grounded offline composer</span>}
          </p>
        )}
        {!!m.sources?.length && (
          <div className="flex flex-wrap gap-1.5">
            {m.sources.map((s) => {
              const inner = <><span className="grid size-4 place-items-center rounded bg-accent/15 text-[10px] font-semibold text-accent-text">{s.n}</span><span className="text-subtle [&_svg]:size-3">{KIND_ICON[s.kind]}</span><span className="max-w-[220px] truncate">{s.title}</span></>;
              const cls = "flex items-center gap-1.5 rounded-lg border bg-surface px-2 py-1 text-[11.5px] hover:border-accent/40";
              return s.href ? (s.href.startsWith("/") ? <Link key={s.n} href={s.href} className={cls} title={s.snippet}>{inner}</Link> : <a key={s.n} href={s.href} target="_blank" rel="noopener noreferrer" className={cls} title={s.snippet}>{inner}</a>) : <span key={s.n} className={cls} title={s.snippet}>{inner}</span>;
            })}
          </div>
        )}
        {last && follow.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">{follow.map((f) => <button key={f} onClick={() => onFollow(f)} className="rounded-full border border-accent/30 px-3 py-1 text-[12px] text-accent-text hover:bg-accent/10">{f}</button>)}</div>
        )}
      </div>
    </motion.div>
  );
}

export default function MentorPage() {
  const h = useHydrated();
  const chats = useStore((s) => s.chats);
  const prefs = useStore((s) => s.prefs);
  const patch = useStore((s) => s.patch);
  const ctx = useMentorContext();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [useAi, setUseAi] = useState(true);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const active = chats.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [active?.messages.length, busy]);

  function save(conv: Conversation) {
    patch((s) => ({ chats: [conv, ...s.chats.filter((c) => c.id !== conv.id)].slice(0, 30) }));
  }

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setDraft("");
    const now = new Date().toISOString();
    const userMsg: ChatMessage = { id: uid("m"), role: "user", text: q, at: now };
    const conv: Conversation = active ? { ...active, messages: [...active.messages, userMsg] } : { id: uid("chat"), title: q.slice(0, 60), createdAt: now, messages: [userMsg] };
    setActiveId(conv.id);
    save(conv);
    setBusy(true);
    const history = conv.messages.slice(-7, -1).map((m) => ({ role: m.role, text: m.text.slice(0, 4000) }));
    const r = await api<Reply>("/api/ai-mentor/chat", { method: "POST", json: { message: q, history, context: ctx, useAi } });
    setBusy(false);
    const reply: ChatMessage = r.ok
      ? { id: uid("m"), role: "assistant", text: r.data.answer, at: new Date().toISOString(), sources: r.data.sources, agents: r.data.agents, offline: r.data.offline, followUps: r.data.followUps }
      : { id: uid("m"), role: "assistant", text: `Sorry — ${r.error} Please try again.`, at: new Date().toISOString() };
    save({ ...conv, messages: [...conv.messages, reply] });
  }

  if (!h) return <PageSkeleton />;
  const thinking = ctx ? ["Understanding your question…", "Routing to the right agents…", "Retrieving from courses, guides and your profile…", "Grounding the answer in sources…"] : ["Understanding your question…", "Routing to the right agents…", "Retrieving from courses and guides…", "Grounding the answer in sources…"];

  return (
    <div className="container flex h-[calc(100dvh-4rem)] gap-5 py-5">
      <aside className="hidden w-64 shrink-0 flex-col gap-3 lg:flex">
        <Button onClick={() => { setActiveId(null); setDraft(""); requestAnimationFrame(() => input.current?.focus()); }} className="w-full"><MessageSquarePlus /> New chat</Button>
        <div className="scrollbar-thin -mr-2 flex-1 space-y-1 overflow-y-auto pr-2">
          {chats.length === 0 && <p className="px-1 text-[12.5px] text-subtle">Your conversations are saved on this device.</p>}
          {chats.map((c) => (
            <div key={c.id} className={cn("group flex items-center gap-1 rounded-xl px-2.5 py-2 text-[13px]", c.id === activeId ? "bg-surface-2" : "hover:bg-surface-2/60")}>
              <button onClick={() => setActiveId(c.id)} className="min-w-0 flex-1 text-left"><span className="block truncate">{c.title}</span><span className="text-[11px] text-subtle">{timeAgo(c.createdAt)}</span></button>
              <button aria-label="Delete conversation" onClick={() => { patch((s) => ({ chats: s.chats.filter((x) => x.id !== c.id) })); if (activeId === c.id) setActiveId(null); }} className="rounded p-1 text-subtle opacity-0 hover:text-danger group-hover:opacity-100 focus:opacity-100"><Trash2 className="size-3.5" /></button>
            </div>
          ))}
        </div>
        <div className="rounded-xl border p-3 text-[12px]">
          <label className="flex cursor-pointer items-start gap-2"><input type="checkbox" checked={prefs.mentorUsesProfile} onChange={(e) => patch((s) => ({ prefs: { ...s.prefs, mentorUsesProfile: e.target.checked } }))} className="mt-0.5 accent-[hsl(var(--accent))]" /><span><span className="font-medium">Use my profile</span><span className="block text-subtle">Target, readiness, gaps and roadmap are sent with each question.</span></span></label>
          <label className="mt-2 flex cursor-pointer items-start gap-2"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="mt-0.5 accent-[hsl(var(--accent))]" /><span><span className="font-medium">Generative answers</span><span className="block text-subtle">Uses the configured LLM; otherwise answers come from the grounded offline composer.</span></span></label>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-surface/60">
        <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent-text"><Bot className="size-4.5" /></span>
            <div><p className="text-[14.5px] font-semibold">RoleProof Career Mentor</p><p className="text-[11.5px] text-subtle">Available 24/7 · answers cite their sources · {ctx ? `personalised for ${ctx.targetRole}` : "not using your profile"}</p></div>
          </div>
          <Button size="sm" variant="ghost" className="lg:hidden" onClick={() => setActiveId(null)}><MessageSquarePlus /> New</Button>
        </header>
        <div className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-4 py-6 md:px-8">
          {!active ? (
            <div className="mx-auto flex max-w-xl flex-col items-center pt-6 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent-text"><Bot className="size-6" /></span>
              <h1 className="mt-4 text-h2">How can I help your career today?</h1>
              <p className="mt-1.5 text-[13.5px] text-muted">Ask about your gaps, a course topic, interview prep, certifications or current openings. I answer from RoleProof&apos;s courses and guides, live job sources and — if you allow it — your own profile. I&apos;ll say when I don&apos;t know.</p>
              <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => <button key={s.text} onClick={() => void send(s.text)} className="flex items-center gap-2.5 rounded-xl border bg-surface px-3.5 py-3 text-left text-[13px] transition-colors hover:border-accent/40 [&_svg]:size-4 [&_svg]:text-accent-text">{s.icon}{s.text}</button>)}
              </div>
              {!ctx && prefs.mentorUsesProfile && <p className="mt-4 text-[12px] text-subtle">Run an analysis to get answers personalised to your target job.</p>}
            </div>
          ) : (
            active.messages.map((m, i) => <Message key={m.id} m={m} last={i === active.messages.length - 1} onFollow={(q) => void send(q)} />)
          )}
          <AnimatePresence>{busy && <Thinking steps={thinking} />}</AnimatePresence>
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void send(draft); }} className="border-t p-3 md:p-4">
          <div className="flex items-end gap-2 rounded-2xl border bg-surface px-3 py-2 focus-within:border-accent/50">
            <textarea
              ref={input}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(draft); } }}
              rows={1}
              maxLength={1500}
              placeholder="Ask the mentor anything about your career…"
              aria-label="Message"
              className="max-h-40 min-h-[24px] flex-1 resize-none bg-transparent py-1.5 text-[14px] outline-none"
            />
            <Button type="submit" size="sm" disabled={!draft.trim() || busy} aria-label="Send"><ArrowUp /></Button>
          </div>
          <p className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-subtle"><span>Enter to send · Shift+Enter for a new line</span>{chats.length > 0 && <button type="button" className="hover:text-fg" onClick={() => { if (confirm("Delete all mentor conversations on this device?")) { patch(() => ({ chats: [] })); setActiveId(null); toast("Conversations deleted"); } }}>Clear history</button>}</p>
        </form>
      </section>
    </div>
  );
}
