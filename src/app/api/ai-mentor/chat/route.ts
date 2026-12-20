import { NextResponse } from "next/server";
import { logAgentRun } from "@/lib/server/agent-log";
import { ChatBodySchema, mentorReply } from "@/lib/server/mentor";
import { rateLimit } from "@/lib/server/security";
import { handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";
export const dynamic = "force-dynamic";

/** POST /api/ai-mentor/chat — RAG-grounded Career Mentor (orchestrator → agents → retrieval → generation). */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`mentor:${u.id}`, 20, 60_000).ok) return NextResponse.json({ ok: false, error: "You're asking quickly — give me a few seconds." }, { status: 429 });
  const b = await parseBody(req, ChatBodySchema);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const t0 = Date.now();
  const reply = await mentorReply(b.data);
  await logAgentRun(u.id, "career-mentor", t0, reply.offline ? "offline" : "llm", true, `${reply.intent}: ${reply.sources.length} sources`);
  return NextResponse.json({ ok: true, ...reply });
});
