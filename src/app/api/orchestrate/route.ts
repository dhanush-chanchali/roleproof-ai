import { z } from "zod";
import { WorkspaceInputSchema, type AgentEvent, type AgentId, type RunResult } from "@/lib/schemas";
import { runResumeAgent } from "@/lib/agents/resume";
import { runJobAgent } from "@/lib/agents/job";
import { runProofAgent } from "@/lib/agents/proof";
import { runDefenseAgent } from "@/lib/agents/defense";
import { runStrategistAgent } from "@/lib/agents/strategist";
import { buildGraph } from "@/lib/graph";
import { classify, computeMatch } from "@/lib/match";
import { activeProvider } from "@/lib/llm";
import { logAgentRun } from "@/lib/server/agent-log";
import { currentClaims } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({ input: WorkspaceInputSchema, demoMode: z.boolean().default(false) });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function POST(req: Request) {
  const parsed = BodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { input, demoMode } = parsed.data;
  const claims = await currentClaims().catch(() => null);
  const t0 = Date.now();
  const useLLM = !demoMode && !!activeProvider();
  const ctx = { useLLM };
  // Offline runs are instant — pace them so each agent's progress is visible.
  const pace = (ms: number) => (useLLM ? Promise.resolve() : sleep(ms));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      const ev = (agent: AgentId, status: AgentEvent["status"], summary: string, source?: AgentEvent["source"]) =>
        send({ type: "agent", agent, status, summary, source } satisfies AgentEvent);
      let offline = !useLLM;
      try {
        (["resume", "job", "proof", "graph", "match", "classify", "defense", "strategist"] as AgentId[]).forEach((a) => ev(a, "queued", "Waiting"));
        await pace(350);
        ev("resume", "running", "Reading sections, skills and hidden skills…");
        ev("job", "running", "Extracting must-haves and nice-to-haves…");
        ev("proof", "running", input.githubUser ? `Scanning github.com/${input.githubUser}…` : "Collecting portfolio and Techsnap evidence…");

        const [resume, job, proof] = await Promise.all([
          runResumeAgent(input.resumeText, ctx).then(async (r) => {
            await pace(900);
            ev("resume", "done", `${r.data.skills.length} skills claimed · ${r.data.hiddenSkills.length} hidden skills found · ${r.data.projects.length} projects`, r.source);
            return r;
          }),
          runJobAgent(input.jdText, ctx).then(async (r) => {
            await pace(1300);
            const must = r.data.requirements.filter((x) => x.type === "must-have").length;
            ev("job", "done", `${r.data.role}: ${must} must-haves · ${r.data.requirements.length - must} nice-to-haves`, r.source);
            return r;
          }),
          runProofAgent({ githubUser: input.githubUser, portfolioText: input.portfolioText, techsnapIds: input.techsnapIds, offline: demoMode }).then(async (r) => {
            await pace(1700);
            const repos = r.data.items.filter((i) => i.source === "github").length;
            const ts = r.data.items.filter((i) => i.source === "techsnap").length;
            ev("proof", "done", r.data.notice && !repos ? r.data.notice : `${repos} repos analyzed · ${ts} Techsnap items · ${new Set(r.data.items.flatMap((i) => i.skills)).size} skills evidenced`, r.source);
            return r;
          }),
        ]);
        if (resume.source === "offline" || job.source === "offline") offline = true;

        ev("graph", "running", "Linking claims to evidence…");
        const graph = buildGraph(resume.data, job.data, proof.data.items);
        await pace(800);
        const proven = graph.skills.filter((s) => s.level !== "CLAIMED").length;
        ev("graph", "done", `${graph.skills.length} skill nodes · ${proven} backed by evidence`);

        ev("match", "running", "Matching you to the role in context…");
        const match = computeMatch(resume.data, job.data, graph);
        await pace(800);
        ev("match", "done", `Fit ${match.overallFit}/100 · ${match.verdict} · readiness ${match.readiness}%`);

        ev("classify", "running", "Sorting skills into evidence buckets…");
        const b = classify(graph, match);
        await pace(600);
        ev("classify", "done", `${b.proven.length} proven · ${b.unproven.length} unproven · ${b.hidden.length} hidden · ${b.missing.length} missing`);

        ev("defense", "running", "Writing project-specific questions…");
        ev("strategist", "running", "Planning missions, reads and honest rewrites…");
        const [defense, strategy] = await Promise.all([
          runDefenseAgent(resume.data, graph, match, ctx).then(async (r) => {
            await pace(900);
            ev("defense", "done", `${r.data.length} questions on ${r.data.map((q) => q.skill).slice(0, 3).join(", ")}`, r.source);
            return r;
          }),
          runStrategistAgent(resume.data, graph, match, proof.data.items, ctx).then(async (r) => {
            await pace(1200);
            ev("strategist", "done", `${r.data.missions.length} missions · ${r.data.learning.length} Techsnap reads · ${r.data.improvements.length} resume rewrites`, r.source);
            return r;
          }),
        ]);
        if (defense.source === "offline" || strategy.source === "offline") offline = true;

        const result: RunResult = { profile: resume.data, job: job.data, proof: proof.data, defense: defense.data, strategy: strategy.data, offline: offline && !demoMode ? true : offline, ranAt: new Date().toISOString() };
        send({ type: "result", result });
        await logAgentRun(claims?.sub ?? null, "orchestrator", t0, offline ? "offline" : "llm", true, `8 agents · ${result.job.role}`.slice(0, 160));
      } catch (e) {
        send({ type: "error", message: e instanceof Error ? e.message : "Something went wrong" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" } });
}
