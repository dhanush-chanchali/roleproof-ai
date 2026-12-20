import "server-only";
import { DossierSchema, type Dossier } from "../dossier";
import { mutate, read } from "./db";
import { sha256 } from "./security";

/** Resolves a public share token → dossier, or null when unknown/revoked/expired. Counts a view. */
export async function openShare(raw: string, count = true): Promise<{ dossier: Dossier; title: string; createdAt: string; expiresAt: string } | null> {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(raw)) return null;
  const hash = sha256(raw);
  const s = count
    ? await mutate((db) => {
        const x = db.shares.find((y) => y.token === hash);
        if (!x || x.revokedAt || Date.parse(x.expiresAt) < Date.now()) return null;
        x.views += 1;
        return { ...x };
      })
    : await read((db) => db.shares.find((y) => y.token === hash && !y.revokedAt && Date.parse(y.expiresAt) >= Date.now()) ?? null);
  if (!s) return null;
  const d = DossierSchema.safeParse(s.snapshot);
  return d.success ? { dossier: d.data, title: s.title, createdAt: s.createdAt, expiresAt: s.expiresAt } : null;
}
