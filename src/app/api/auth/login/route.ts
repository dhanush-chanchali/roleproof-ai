import { NextResponse } from "next/server";
import { z } from "zod";
import { handle, issueSession, publicUser, setSessionCookies } from "@/lib/server/session";
import { clientIp, rateLimit } from "@/lib/server/security";
import { createUser, EmailSchema, findByEmail, NameSchema, parseBody, updateUser } from "@/lib/server/users";

const Body = z.object({ name: NameSchema.optional(), email: EmailSchema });

/**
 * Simple sign-in: enter your email (and name the first time) and you're in.
 * No password, CAPTCHA or third-party sign-in — the email just picks which saved profile to open.
 */
export const POST = handle(async (req: Request) => {
  const rl = rateLimit(`login:${clientIp(req)}`, 30, 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: `Too many attempts. Try again in ${rl.retryAfterS}s.` }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const { email } = b.data;
  const name = b.data.name?.trim() || email.split("@")[0];

  const existing = await findByEmail(email);
  const user = existing
    ? ((b.data.name && b.data.name.trim() !== existing.name ? await updateUser(existing.id, (u) => { u.name = name; }) : existing) ?? existing)
    : await createUser({ email, name, emailVerified: false });
  const { access, refresh } = await issueSession(user, req);
  const res = NextResponse.json({ ok: true, user: publicUser(user), created: !existing });
  setSessionCookies(res, access, refresh);
  return res;
});
