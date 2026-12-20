import { NextResponse } from "next/server";
import { handle, issueSession, publicUser, setSessionCookies } from "@/lib/server/session";
import { clientIp, rateLimit } from "@/lib/server/security";
import { createUser } from "@/lib/server/users";

/** A real (JWT) session for a fresh guest account — no email, no password, data stays on this device. */
export const POST = handle(async (req: Request) => {
  if (/^(1|true|yes)$/i.test(process.env.DISABLE_DEMO_LOGIN ?? "")) return NextResponse.json({ ok: false, error: "Demo accounts are disabled on this server." }, { status: 403 });
  const rl = rateLimit(`demo:${clientIp(req)}`, 30, 60 * 60_000);
  if (!rl.ok) return NextResponse.json({ ok: false, error: `Too many demo accounts from this network. Try again in ${Math.ceil(rl.retryAfterS / 60)} min.` }, { status: 429 });
  const user = await createUser({ email: null, name: "Demo candidate", emailVerified: false, isDemo: true });
  const { access, refresh } = await issueSession(user, req);
  const res = NextResponse.json({ ok: true, user: publicUser(user) });
  setSessionCookies(res, access, refresh);
  return res;
});
