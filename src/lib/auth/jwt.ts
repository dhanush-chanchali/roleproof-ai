/**
 * JWT access tokens (HS256, via jose). Edge-safe: imported by middleware and route handlers.
 * Refresh tokens are opaque random strings stored hashed server-side (see lib/server/session.ts).
 */
import { jwtVerify, SignJWT } from "jose";

export const ACCESS_COOKIE = "rp_at";
export const REFRESH_COOKIE = "rp_rt";
export const ACCESS_TTL_S = 15 * 60;
export const REFRESH_TTL_S = 30 * 24 * 60 * 60;
const ISSUER = "roleproof";
const AUDIENCE = "roleproof-app";

export type Role = "candidate" | "recruiter" | "admin";
export type AccessClaims = { sub: string; role: Role; name: string; email: string | null; ev: boolean; demo: boolean };

let warned = false;
function secret(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set (≥32 chars) in production.");
  if (!warned) {
    warned = true;
    console.warn("[auth] JWT_SECRET not set — using an insecure development secret. Set JWT_SECRET in .env.local.");
  }
  return new TextEncoder().encode("roleproof-insecure-development-secret-change-me-please");
}

export async function signAccess(c: AccessClaims): Promise<string> {
  return new SignJWT({ role: c.role, name: c.name, email: c.email, ev: c.ev, demo: c.demo })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(c.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_S}s`)
    .sign(secret());
}

export async function verifyAccess(token: string | undefined): Promise<(AccessClaims & { exp: number }) | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER, audience: AUDIENCE, algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.exp !== "number") return null;
    const role = payload.role === "recruiter" || payload.role === "admin" ? payload.role : "candidate";
    return {
      sub: payload.sub,
      role,
      name: typeof payload.name === "string" ? payload.name : "",
      email: typeof payload.email === "string" ? payload.email : null,
      ev: payload.ev === true,
      demo: payload.demo === true,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
