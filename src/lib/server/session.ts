import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_COOKIE, ACCESS_TTL_S, REFRESH_COOKIE, REFRESH_TTL_S, signAccess, verifyAccess, type AccessClaims } from "@/lib/auth/jwt";
import { mutate, newId, read, type DbShape, type DbUser, type Role } from "./db";
import { randomToken, sha256 } from "./security";

const secure = process.env.NODE_ENV === "production";

export type PublicUser = {
  id: string;
  email: string | null;
  name: string;
  role: Role;
  emailVerified: boolean;
  isDemo: boolean;
  hasPassword: boolean;
  providers: string[];
  github: { login: string; scope: string; connectedAt: string; private: boolean } | null;
  createdAt: string;
};

export function publicUser(u: DbUser): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    emailVerified: u.emailVerified,
    isDemo: !!u.isDemo,
    hasPassword: !!u.passwordHash,
    providers: Object.keys(u.providers),
    github: u.github ? { login: u.github.login, scope: u.github.scope, connectedAt: u.github.connectedAt, private: /\brepo\b/.test(u.github.scope) } : null,
    createdAt: u.createdAt,
  };
}

const claims = (u: DbUser): AccessClaims => ({ sub: u.id, role: u.role, name: u.name, email: u.email, ev: u.emailVerified, demo: !!u.isDemo });

function newRefresh(db: DbShape, userId: string, familyId: string, ua: string | null): string {
  const token = randomToken(32);
  const now = new Date();
  db.refresh.push({
    id: newId("rt"),
    userId,
    familyId,
    hash: sha256(token),
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + REFRESH_TTL_S * 1000).toISOString(),
    ua: ua?.slice(0, 160) ?? undefined,
  });
  return token;
}

export function setSessionCookies(res: NextResponse, access: string, refresh: string) {
  res.cookies.set(ACCESS_COOKIE, access, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: ACCESS_TTL_S });
  // The refresh token only ever travels to the auth endpoints.
  res.cookies.set(REFRESH_COOKIE, refresh, { httpOnly: true, secure, sameSite: "lax", path: "/api/auth", maxAge: REFRESH_TTL_S });
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, "", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { httpOnly: true, secure, sameSite: "lax", path: "/api/auth", maxAge: 0 });
}

/** Start a new session (new refresh-token family) for a user. */
export async function issueSession(user: DbUser, req: Request): Promise<{ access: string; refresh: string }> {
  const refresh = await mutate((db) => newRefresh(db, user.id, newId("fam"), req.headers.get("user-agent")));
  return { access: await signAccess(claims(user)), refresh };
}

/**
 * Refresh-token rotation with reuse detection: every refresh token is single-use.
 * Presenting a token that was already used (or revoked) revokes the whole family — a stolen token stops working for everyone.
 */
export async function rotateSession(token: string | undefined, req: Request): Promise<{ user: DbUser; access: string; refresh: string } | null> {
  if (!token) return null;
  const hash = sha256(token);
  const out = await mutate((db) => {
    const row = db.refresh.find((r) => r.hash === hash);
    if (!row) return null;
    const now = new Date().toISOString();
    if (row.usedAt || row.revokedAt) {
      db.refresh.filter((r) => r.familyId === row.familyId && !r.revokedAt).forEach((r) => (r.revokedAt = now));
      return null;
    }
    if (Date.parse(row.expiresAt) < Date.now()) return null;
    const user = db.users.find((u) => u.id === row.userId);
    if (!user) return null;
    row.usedAt = now;
    return { user: structuredClone(user), refresh: newRefresh(db, user.id, row.familyId, req.headers.get("user-agent")) };
  });
  if (!out) return null;
  return { ...out, access: await signAccess(claims(out.user)) };
}

export async function revokeFamilyOf(token: string | undefined) {
  if (!token) return;
  const hash = sha256(token);
  await mutate((db) => {
    const row = db.refresh.find((r) => r.hash === hash);
    if (!row) return;
    const now = new Date().toISOString();
    db.refresh.filter((r) => r.familyId === row.familyId && !r.revokedAt).forEach((r) => (r.revokedAt = now));
  });
}

export async function revokeAllFor(userId: string) {
  await mutate((db) => {
    const now = new Date().toISOString();
    db.refresh.filter((r) => r.userId === userId && !r.revokedAt).forEach((r) => (r.revokedAt = now));
  });
}

/** Re-sign the access token after a profile change (e.g. email verified, GitHub connected). */
export async function reissueAccess(res: NextResponse, user: DbUser) {
  res.cookies.set(ACCESS_COOKIE, await signAccess(claims(user)), { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: ACCESS_TTL_S });
}

/** The signed-in user's claims from the access cookie (route handlers / server components). */
export async function currentClaims() {
  return verifyAccess(cookies().get(ACCESS_COOKIE)?.value);
}

export async function currentUser(): Promise<DbUser | null> {
  const c = await currentClaims();
  if (!c) return null;
  return read((db) => db.users.find((u) => u.id === c.sub) ?? null);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Throws 401/403 HttpError; use with `handle()` below. */
export async function requireUser(roles?: Role[]): Promise<DbUser> {
  const u = await currentUser();
  if (!u) throw new HttpError(401, "Please sign in.");
  if (roles && !roles.includes(u.role)) throw new HttpError(403, "You don't have permission to do that.");
  return u;
}

/** Wrap a route handler: HttpError → JSON error with status; anything else → 500 without leaking internals. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ ok: false, error: e.message }, { status: e.status });
      console.error("[api]", e);
      return NextResponse.json({ ok: false, error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}

export function appUrl(req: Request): string {
  const env = process.env.APP_URL?.replace(/\/$/, "");
  if (env) return env;
  return new URL(req.url).origin;
}

/** Only allow same-site relative redirects. */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
