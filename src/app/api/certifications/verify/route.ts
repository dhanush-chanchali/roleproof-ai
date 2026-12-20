import { NextResponse } from "next/server";
import { z } from "zod";
import { logAgentRun } from "@/lib/server/agent-log";
import { verifyCertification } from "@/lib/server/certs";
import { rateLimit } from "@/lib/server/security";
import { handle, requireUser } from "@/lib/server/session";
import { parseBody } from "@/lib/server/users";

const Body = z.object({
  name: z.string().trim().max(160).default(""),
  issuer: z.string().trim().max(120).default(""),
  credentialId: z.string().trim().max(160).default(""),
  url: z.string().trim().max(500).default(""),
  issuedOn: z.string().trim().max(30).default(""),
  expiresOn: z.string().trim().max(30).default(""),
}).refine((b) => b.name.length >= 2 || /^https?:\/\//i.test(b.url), { message: "Enter the certification name or a verification link." });

/** POST /api/certifications/verify — Certification Intelligence Agent. Never trusts an uploaded file. */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`cert:${u.id}`, 15, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many checks — wait a minute." }, { status: 429 });
  const b = await parseBody(req, Body);
  if (!b.ok) return NextResponse.json({ ok: false, error: b.error }, { status: 400 });
  const t0 = Date.now();
  const check = await verifyCertification(b.data, u.emailVerified && u.email ? u.email : "");
  await logAgentRun(u.id, "certification", t0, "offline", true, `${b.data.name}: ${check.status}`);
  return NextResponse.json({ ok: true, check });
});
