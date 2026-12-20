import "server-only";
/**
 * Tiny durable JSON document store for auth, shares and audit data (no native deps).
 * - One file under .data/ (gitignored), written atomically (temp file + rename).
 * - All mutations are serialised through one in-process lock shared across route bundles.
 * Fine for a single-node prototype (`next dev` / `next start`). Swap for Postgres in production: see docs/ARCHITECTURE.md.
 */
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

export type Role = "candidate" | "recruiter" | "admin";

export type DbUser = {
  id: string;
  email: string | null;
  name: string;
  passwordHash?: string;
  emailVerified: boolean;
  role: Role;
  createdAt: string;
  isDemo?: boolean;
  providers: { google?: { sub: string }; github?: { id: number; login: string } };
  github?: { login: string; tokenEnc?: string; scope: string; connectedAt: string };
  failedLogins?: number;
  lockedUntil?: string;
};

export type DbRefresh = {
  id: string;
  userId: string;
  familyId: string;
  hash: string;
  createdAt: string;
  expiresAt: string;
  usedAt?: string;
  revokedAt?: string;
  ua?: string;
};

export type DbEmailToken = { hash: string; userId: string; kind: "verify" | "reset"; createdAt: string; expiresAt: string; usedAt?: string };

export type DbShare = {
  /** sha256 of the share token — the raw token only lives in the link. */
  token: string;
  /** AES-GCM encrypted raw token so the owner can copy the link again. */
  tokenEnc?: string;
  userId: string;
  title: string;
  createdAt: string;
  expiresAt: string;
  revokedAt?: string;
  views: number;
  snapshot: unknown;
};

export type DbAgentRun = { id: string; userId: string | null; agent: string; at: string; ms: number; source: "llm" | "offline" | "live" | "cache"; ok: boolean; note?: string };

export type DbShape = {
  version: 1;
  users: DbUser[];
  refresh: DbRefresh[];
  emailTokens: DbEmailToken[];
  shares: DbShare[];
  agentRuns: DbAgentRun[];
  outbox: { to: string; subject: string; text: string; at: string }[];
};

const EMPTY: DbShape = { version: 1, users: [], refresh: [], emailTokens: [], shares: [], agentRuns: [], outbox: [] };
const IS_SERVERLESS = Boolean(process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DIR = IS_SERVERLESS ? path.join(os.tmpdir(), "roleproof-data") : path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "roleproof-db.json");

type G = { __rpDbLock?: Promise<unknown> };
const g = globalThis as G;

async function load(): Promise<DbShape> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DbShape>;
    return { ...EMPTY, ...parsed, version: 1 };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
    throw e;
  }
}

async function save(db: DbShape) {
  await fs.mkdir(DIR, { recursive: true });
  const tmp = `${FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db), { mode: 0o600 });
  await fs.rename(tmp, FILE);
}

/** Run fn with exclusive access; return value is passed through. Writes only if fn returns { write: true } semantics via mutate. */
function locked<T>(fn: () => Promise<T>): Promise<T> {
  const prev = g.__rpDbLock ?? Promise.resolve();
  const next = prev.then(fn, fn);
  g.__rpDbLock = next.catch(() => undefined);
  return next;
}

/** Read-only snapshot. */
export function read<T>(fn: (db: DbShape) => T): Promise<T> {
  return locked(async () => fn(await load()));
}

/** Read-modify-write. Housekeeping (expired tokens, old runs) happens on every write. */
export function mutate<T>(fn: (db: DbShape) => T): Promise<T> {
  return locked(async () => {
    const db = await load();
    const out = fn(db);
    const now = Date.now();
    db.refresh = db.refresh.filter((r) => Date.parse(r.expiresAt) > now - 86_400_000);
    db.emailTokens = db.emailTokens.filter((t) => Date.parse(t.expiresAt) > now - 86_400_000);
    db.agentRuns = db.agentRuns.slice(-500);
    db.outbox = db.outbox.slice(-50);
    await save(db);
    return out;
  });
}

export const newId = (p: string) => `${p}_${Date.now().toString(36)}${crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
