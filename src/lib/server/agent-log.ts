import "server-only";
import { mutate, newId, read, type DbAgentRun } from "./db";

/** AgentExecution audit trail (no candidate content is stored — just agent, timing and source). */
export async function logAgentRun(userId: string | null, agent: string, startedAt: number, source: DbAgentRun["source"], ok: boolean, note?: string) {
  try {
    await mutate((db) => db.agentRuns.push({ id: newId("run"), userId, agent, at: new Date().toISOString(), ms: Date.now() - startedAt, source, ok, note: note?.slice(0, 160) }));
  } catch {
    /* logging must never break a request */
  }
}

export const recentRuns = (userId: string, limit = 40) => read((db) => db.agentRuns.filter((r) => r.userId === userId).slice(-limit).reverse());
