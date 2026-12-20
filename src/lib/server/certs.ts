import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { CertStatus } from "../career";
import { findSkills } from "../taxonomy";

/**
 * Certification Intelligence — honest verification.
 * "verified" ONLY when an issuer-hosted Open Badges assertion is valid, unrevoked, unexpired AND its hashed
 * recipient matches the account email. Everything else is pending / unable / expired / candidate-provided.
 * We never treat an uploaded file as proof, and we only fetch allow-listed issuer APIs (no arbitrary URLs → no SSRF).
 */

export type CertInput = { name: string; issuer: string; credentialId: string; url: string; issuedOn: string; expiresOn: string };
export type CertCheck = { status: CertStatus; method: string; detail: string; name?: string; issuer?: string; issuedOn?: string; expiresOn?: string; skills: string[]; checkedAt: string; verifyUrl?: string };

const MANUAL_ISSUERS: { host: RegExp; issuer: string; note: string }[] = [
  { host: /(^|\.)coursera\.org$/, issuer: "Coursera", note: "Coursera certificates are checked on coursera.org/verify — there is no public verification API." },
  { host: /(^|\.)learn\.microsoft\.com$/, issuer: "Microsoft", note: "Microsoft Learn credentials are shared via a transcript link; there is no public verification API." },
  { host: /(^|\.)freecodecamp\.org$/, issuer: "freeCodeCamp", note: "freeCodeCamp certifications are public pages; open the link to confirm." },
  { host: /(^|\.)(credential\.net|accredible\.com)$/, issuer: "Accredible", note: "Accredible credentials can be checked on the issuer page." },
  { host: /(^|\.)nptel\.ac\.in$/, issuer: "NPTEL", note: "NPTEL certificates are verified on nptel.ac.in using the roll number." },
  { host: /(^|\.)hackerrank\.com$/, issuer: "HackerRank", note: "HackerRank certificates are public pages; open the link to confirm." },
  { host: /(^|\.)udemy\.com$/, issuer: "Udemy", note: "Udemy completion certificates can be opened on udemy.com (completion, not an exam)." },
  { host: /(^|\.)linkedin\.com$/, issuer: "LinkedIn Learning", note: "LinkedIn Learning certificates require a LinkedIn sign-in to view." },
  { host: /(^|\.)cloudskillsboost\.google$/, issuer: "Google Cloud", note: "Google Cloud Skills Boost profiles are public pages." },
];

const Assertion = z.object({
  type: z.union([z.string(), z.array(z.string())]).optional(),
  badge: z.union([z.string().url(), z.object({ name: z.string().optional(), issuer: z.unknown().optional(), tags: z.array(z.string()).optional() }).passthrough()]),
  issuedOn: z.string().optional(),
  expires: z.string().nullable().optional(),
  revoked: z.union([z.boolean(), z.string()]).nullable().optional(),
  recipient: z.object({ type: z.string(), identity: z.string(), hashed: z.boolean().optional(), salt: z.string().nullable().optional() }).optional(),
});
const BadgeClass = z.object({ name: z.string(), issuer: z.union([z.string(), z.object({ name: z.string().optional() }).passthrough()]).optional(), tags: z.array(z.string()).optional(), description: z.string().optional() }).passthrough();
const Issuer = z.object({ name: z.string() }).passthrough();

const CREDLY_API = "https://api.credly.com/";
async function getJson(url: string): Promise<unknown> {
  if (!url.startsWith(CREDLY_API)) throw new Error("blocked host");
  const r = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "RoleProof-verifier/1.0" }, signal: AbortSignal.timeout(12_000), cache: "no-store" });
  if (r.status === 404) throw Object.assign(new Error("not found"), { code: 404 });
  if (!r.ok) throw new Error(`issuer returned ${r.status}`);
  return r.json();
}

function credlyId(input: CertInput): string | null {
  const re = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  try {
    const u = new URL(input.url);
    if (/(^|\.)credly\.com$/.test(u.hostname)) return u.pathname.match(re)?.[0] ?? null;
  } catch {
    /* not a URL */
  }
  if (/credly/i.test(input.issuer) && re.test(input.credentialId)) return input.credentialId.match(re)![0];
  return null;
}

function recipientMatches(r: z.infer<typeof Assertion>["recipient"], email: string): boolean | null {
  if (!r || r.type !== "email") return null;
  const e = email.trim().toLowerCase();
  if (!e) return false;
  if (!r.hashed) return r.identity.trim().toLowerCase() === e;
  const [alg, hex] = r.identity.includes("$") ? r.identity.split("$") : ["sha256", r.identity];
  if (alg.toLowerCase() !== "sha256") return null;
  return createHash("sha256").update(e + (r.salt ?? "")).digest("hex") === hex.toLowerCase();
}

const isPast = (d?: string | null) => !!d && !Number.isNaN(Date.parse(d)) && Date.parse(d) < Date.now();
const skillsFrom = (...t: (string | undefined)[]) => Array.from(new Set(findSkills(t.filter(Boolean).join(", ")).map((h) => h.skill.name))).slice(0, 8);

/** `accountEmail` must be a VERIFIED email ("" otherwise), so nobody can claim a badge issued to someone else. */
export async function verifyCertification(input: CertInput, accountEmail: string): Promise<CertCheck> {
  const checkedAt = new Date().toISOString();
  const base = { skills: skillsFrom(input.name), checkedAt };
  if (isPast(input.expiresOn)) return { ...base, status: "expired", method: "Expiry date you entered", detail: `This credential expired on ${input.expiresOn.slice(0, 10)}. Renew it to count it as evidence.` };

  const cid = credlyId(input);
  if (cid) {
    const verifyUrl = `https://www.credly.com/badges/${cid}`;
    try {
      const a = Assertion.parse(await getJson(`${CREDLY_API}v1/obi/v2/badge_assertions/${cid}`));
      let name = typeof a.badge === "string" ? undefined : a.badge.name;
      let issuer: string | undefined;
      let tags: string[] = typeof a.badge === "string" ? [] : a.badge.tags ?? [];
      if (typeof a.badge === "string") {
        const bc = BadgeClass.parse(await getJson(a.badge));
        name = bc.name;
        tags = bc.tags ?? [];
        if (typeof bc.issuer === "string") issuer = Issuer.parse(await getJson(bc.issuer)).name;
        else issuer = bc.issuer?.name;
      }
      const common = { method: "Open Badges 2.0 assertion, issuer-hosted (Credly)", name, issuer, issuedOn: a.issuedOn, expiresOn: a.expires ?? undefined, skills: skillsFrom(name, ...tags), checkedAt, verifyUrl };
      if (a.revoked && a.revoked !== "false") return { ...common, status: "unable", detail: "The issuer has revoked this credential." };
      if (isPast(a.expires)) return { ...common, status: "expired", detail: `The issuer reports this credential expired on ${a.expires!.slice(0, 10)}.` };
      const match = recipientMatches(a.recipient, accountEmail);
      if (match === true) return { ...common, status: "verified", detail: `Issued by ${issuer ?? "the issuer"} on ${a.issuedOn?.slice(0, 10) ?? "an unknown date"}; active, not revoked, and issued to your account email.` };
      return { ...common, status: "pending", detail: `${issuer ?? "The issuer"} confirms this credential is genuine and active, but we couldn't match its recipient to your verified account email${match === null ? " (recipient not checkable)" : ""} — verify your email in Settings if you haven't, or use the account email the badge was issued to. Ownership isn't confirmed, so it isn't marked Verified.` };
    } catch (e) {
      if ((e as { code?: number }).code === 404) return { ...base, status: "unable", method: "Credly Open Badges API", detail: "Credly has no credential with this ID. Check the badge link.", verifyUrl, checkedAt };
      return { ...base, status: "pending", method: "Credly Open Badges API", detail: "Couldn't reach Credly right now — try again shortly.", verifyUrl, checkedAt };
    }
  }

  if (input.url) {
    let host = "";
    try {
      const u = new URL(input.url);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      host = u.hostname.toLowerCase();
    } catch {
      return { ...base, status: "unable", method: "Link check", detail: "That verification link isn't a valid web address." };
    }
    const known = MANUAL_ISSUERS.find((m) => m.host.test(host));
    if (known) return { ...base, status: "pending", method: `${known.issuer} — manual issuer check`, detail: `${known.note} It stays “Pending verification” until it can be confirmed at the issuer.`, verifyUrl: input.url };
    return { ...base, status: "unable", method: "Link check", detail: `${host} isn't an issuer we can verify automatically. Recruiters will see it as candidate-provided with your link.`, verifyUrl: input.url };
  }
  return { ...base, status: "candidate", method: "Self-reported", detail: "No verification link or issuer credential ID — shown as candidate-provided. Add a Credly badge link to verify it." };
}
