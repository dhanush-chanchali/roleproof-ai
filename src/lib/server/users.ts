import "server-only";
import { z } from "zod";
import { mutate, newId, read, type DbUser } from "./db";

export const EmailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);
export const NameSchema = z.string().trim().min(1, "Enter your name.").max(80);

export const findByEmail = (email: string) => read((db) => db.users.find((u) => u.email === email) ?? null);
export const findById = (id: string) => read((db) => db.users.find((u) => u.id === id) ?? null);

export async function createUser(p: { email: string | null; name: string; passwordHash?: string; emailVerified: boolean; isDemo?: boolean; providers?: DbUser["providers"] }): Promise<DbUser> {
  return mutate((db) => {
    if (p.email && db.users.some((u) => u.email === p.email)) throw new Error("EMAIL_TAKEN");
    const u: DbUser = {
      id: newId("usr"),
      email: p.email,
      name: p.name,
      passwordHash: p.passwordHash,
      emailVerified: p.emailVerified,
      role: "candidate",
      createdAt: new Date().toISOString(),
      isDemo: p.isDemo,
      providers: p.providers ?? {},
    };
    db.users.push(u);
    return structuredClone(u);
  });
}

export async function updateUser(id: string, fn: (u: DbUser) => void): Promise<DbUser | null> {
  return mutate((db) => {
    const u = db.users.find((x) => x.id === id);
    if (!u) return null;
    fn(u);
    return structuredClone(u);
  });
}

/** Parse a JSON body against a schema; returns a 400-ready message on failure. */
export async function parseBody<T>(req: Request, schema: z.ZodType<T>): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false, error: "Invalid request body." };
  }
  const r = schema.safeParse(raw);
  if (!r.success) return { ok: false, error: r.error.issues[0]?.message ?? "Invalid input." };
  return { ok: true, data: r.data };
}
