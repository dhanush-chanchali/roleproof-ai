import { NextResponse } from "next/server";
import { z } from "zod";
import { clearSessionCookies, handle, publicUser, reissueAccess, requireUser } from "@/lib/server/session";
import { mutate } from "@/lib/server/db";
import { NameSchema, parseBody, updateUser } from "@/lib/server/users";

export const PATCH = handle(async (req: Request) => {
  const u = await requireUser();
  const b = await parseBody(req, z.object({ name: NameSchema }));
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const next = await updateUser(u.id, (x) => { x.name = b.data.name; });
  if (!next) return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });
  const res = NextResponse.json({ ok: true, user: publicUser(next) });
  await reissueAccess(res, next);
  return res;
});

/** Delete the account and everything stored server-side for it (sessions, tokens, shared dossiers, logs). */
export const DELETE = handle(async () => {
  const u = await requireUser();
  await mutate((db) => {
    db.users = db.users.filter((x) => x.id !== u.id);
    db.refresh = db.refresh.filter((x) => x.userId !== u.id);
    db.emailTokens = db.emailTokens.filter((x) => x.userId !== u.id);
    db.shares = db.shares.filter((x) => x.userId !== u.id);
    db.agentRuns = db.agentRuns.filter((x) => x.userId !== u.id);
  });
  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);
  return res;
});
