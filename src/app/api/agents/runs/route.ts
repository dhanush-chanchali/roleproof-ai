import { NextResponse } from "next/server";
import { recentRuns } from "@/lib/server/agent-log";
import { handle, requireUser } from "@/lib/server/session";
export const dynamic = "force-dynamic";

/** GET /api/agents/runs — the signed-in user's own recent AgentExecution records (no content, just timing/source). */
export const GET = handle(async () => {
  const u = await requireUser();
  return NextResponse.json({ ok: true, runs: await recentRuns(u.id, 40) });
});
