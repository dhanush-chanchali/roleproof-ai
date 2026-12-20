import "server-only";
/** Password hashing (scrypt), token hashing, symmetric encryption, rate limiting and CAPTCHA verification. */
import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const PARAMS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 32, PARAMS);
  return `scrypt$${PARAMS.N}$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

export async function verifyPassword(pw: string, stored: string | undefined): Promise<boolean> {
  if (!stored?.startsWith("scrypt$")) {
    // Constant-ish time even when the user has no password (OAuth-only or unknown email).
    await scrypt(pw, randomBytes(16), 32, PARAMS);
    return false;
  }
  const [, n, saltB64, keyB64] = stored.split("$");
  const key = await scrypt(pw, Buffer.from(saltB64, "base64url"), 32, { ...PARAMS, N: Number(n) });
  const want = Buffer.from(keyB64, "base64url");
  return want.length === key.length && timingSafeEqual(want, key);
}

const COMMON = new Set(["password", "password1", "12345678", "123456789", "qwerty123", "iloveyou", "11111111", "abc12345", "password123", "admin123"]);
export function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (pw.length > 128) return "Use at most 128 characters.";
  if (!/[a-z]/i.test(pw) || !/\d/.test(pw)) return "Use letters and at least one number.";
  if (COMMON.has(pw.toLowerCase())) return "That password is too common.";
  return null;
}

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");

function encKey(): Buffer {
  const base = process.env.JWT_SECRET || "roleproof-insecure-development-secret-change-me-please";
  return createHash("sha256").update(`${base}:enc:v1`).digest();
}
/** AES-256-GCM for third-party tokens at rest (e.g. a GitHub OAuth token). */
export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", encKey(), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}
export function decrypt(enc: string): string | null {
  try {
    const [iv, tag, body] = enc.split(".").map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", encKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(body), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/* ---------- Rate limiting (in-memory, per key, sliding window) ---------- */
type RL = { __rpRate?: Map<string, number[]> };
const rg = globalThis as RL;
export function rateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfterS: number } {
  rg.__rpRate ??= new Map();
  const now = Date.now();
  const hits = (rg.__rpRate.get(key) ?? []).filter((t) => t > now - windowMs);
  if (hits.length >= max) return { ok: false, retryAfterS: Math.ceil((hits[0] + windowMs - now) / 1000) };
  hits.push(now);
  rg.__rpRate.set(key, hits);
  return { ok: true, retryAfterS: 0 };
}

/**
 * Client IP for rate limiting. Forwarding headers are client-controlled unless a proxy we trust overwrites them,
 * so they are only used when declared: on Vercel (x-real-ip is set by the platform) or with TRUST_PROXY=<hops>,
 * where we take the entry the nearest trusted proxy appended (counting from the right), never the left-most one.
 * Otherwise every request shares one bucket — stricter, never spoofable. Per-account limits apply on top.
 */
export function clientIp(req: Request): string {
  if (process.env.VERCEL) return req.headers.get("x-real-ip")?.trim() || "direct";
  const hops = Number(process.env.TRUST_PROXY ?? 0);
  if (Number.isInteger(hops) && hops > 0) {
    const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    return chain[chain.length - hops] ?? "direct";
  }
  return "direct";
}
