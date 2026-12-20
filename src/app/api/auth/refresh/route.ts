import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_TTL_S, REFRESH_COOKIE } from "@/lib/auth/jwt";
import { clearSessionCookies, handle, publicUser, rotateSession, safeNext, setSessionCookies } from "@/lib/server/session";
export const dynamic = "force-dynamic";

/** XHR refresh: rotates the refresh token and returns a fresh access token cookie. */
export const POST = handle(async (req: Request) => {
  const out = await rotateSession(cookies().get(REFRESH_COOKIE)?.value, req);
  if (!out) {
    const res = NextResponse.json({ ok: false, error: "Your session has ended. Please sign in again." }, { status: 401 });
    clearSessionCookies(res);
    return res;
  }
  const res = NextResponse.json({ ok: true, user: publicUser(out.user), accessExpiresAt: Date.now() + ACCESS_TTL_S * 1000 });
  setSessionCookies(res, out.access, out.refresh);
  return res;
});

/** Navigation refresh (used by middleware when the access token expired): rotate, then continue to `next`. */
export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"));
  const out = await rotateSession(cookies().get(REFRESH_COOKIE)?.value, req);
  if (!out) {
    const res = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, url.origin));
    clearSessionCookies(res);
    return res;
  }
  const res = NextResponse.redirect(new URL(next, url.origin));
  setSessionCookies(res, out.access, out.refresh);
  return res;
});
