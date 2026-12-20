import { z } from "zod";
import { MissionSchema } from "@/lib/schemas";
import { runVerifyAgent } from "@/lib/agents/strategist";
import { activeProvider } from "@/lib/llm";

export const runtime = "nodejs";
const Body = z.object({ mission: MissionSchema, repo: z.string().trim().max(300), writeup: z.string().trim().max(5000), demoMode: z.boolean().default(false) });

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: p.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  const r = await runVerifyAgent(p.data.mission, p.data.repo, p.data.writeup, { useLLM: !p.data.demoMode && !!activeProvider() });
  return Response.json({ verification: r.data, source: r.source });
}
