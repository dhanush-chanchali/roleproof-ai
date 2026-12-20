import { NextResponse } from "next/server";
import { z } from "zod";
import { DossierSchema } from "@/lib/dossier";
import { mutate, read } from "@/lib/server/db";
import { decrypt, encrypt, randomToken, rateLimit, sha256 } from "@/lib/server/security";
import { appUrl, handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";
export const dynamic = "force-dynamic";

const MAX_ACTIVE = 10;
const Create = z.object({ dossier: DossierSchema, consent: z.literal(true, { message: "Please confirm you want to share this dossier." }), expiresDays: z.union([z.literal(7), z.literal(30), z.literal(90)]) });

/** GET — the candidate's own share links (never anyone else's). */
export const GET = handle(async (req: Request) => {
  const u = await requireUser();
  const base = appUrl(req);
  const shares = await read((db) => db.shares.filter((s) => s.userId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  return NextResponse.json({
    ok: true,
    shares: shares.map((s) => {
      const raw = s.tokenEnc ? decrypt(s.tokenEnc) : null;
      return { id: s.token.slice(0, 16), title: s.title, createdAt: s.createdAt, expiresAt: s.expiresAt, revokedAt: s.revokedAt ?? null, views: s.views, url: raw && !s.revokedAt ? `${base}/d/${raw}` : null, active: !s.revokedAt && Date.parse(s.expiresAt) > Date.now() };
    }),
  });
});

/** POST — create a share link. Requires explicit consent; the snapshot is exactly what the candidate approved. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`share:${u.id}`, 10, 60 * 60_000).ok) return NextResponse.json({ ok: false, error: "You've created a lot of links this hour — try again later." }, { status: 429 });
  const text = await req.text();
  if (text.length > 250_000) return NextResponse.json({ ok: false, error: "This dossier is too large to share." }, { status: 413 });
  const b = await parseBody(new Request(req.url, { method: "POST", body: text, headers: { "content-type": "application/json" } }), Create);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const raw = randomToken(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + b.data.expiresDays * 86_400_000).toISOString();
  const title = `${b.data.dossier.candidate.name} — ${b.data.dossier.target.role}${b.data.dossier.target.company ? ` at ${b.data.dossier.target.company}` : ""}`.slice(0, 200);
  const res = await mutate((db) => {
    const active = db.shares.filter((s) => s.userId === u.id && !s.revokedAt && Date.parse(s.expiresAt) > Date.now()).length;
    if (active >= MAX_ACTIVE) return { error: `You can have up to ${MAX_ACTIVE} active links. Revoke one first.` };
    db.shares.push({ token: sha256(raw), tokenEnc: encrypt(raw), userId: u.id, title, createdAt: now.toISOString(), expiresAt, views: 0, snapshot: b.data.dossier });
    return { ok: true as const };
  });
  if ("error" in res) return NextResponse.json({ ok: false, error: res.error }, { status: 409 });
  return NextResponse.json({ ok: true, url: `${appUrl(req)}/d/${raw}`, expiresAt, title });
});

/** DELETE ?id= — revoke one of the candidate's own links immediately. */
export const DELETE = handle(async (req: Request) => {
  const u = await requireUser();
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^[A-Za-z0-9_-]{16}$/.test(id)) return NextResponse.json({ ok: false, error: "Unknown link." }, { status: 400 });
  const done = await mutate((db) => {
    const s = db.shares.find((x) => x.userId === u.id && x.token.startsWith(id) && !x.revokedAt);
    if (!s) return false;
    s.revokedAt = new Date().toISOString();
    s.tokenEnc = undefined;
    return true;
  });
  return done ? NextResponse.json({ ok: true }) : NextResponse.json({ ok: false, error: "Link not found or already revoked." }, { status: 404 });
});
