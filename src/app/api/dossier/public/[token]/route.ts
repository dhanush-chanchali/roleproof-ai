import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/server/security";
import { openShare } from "@/lib/server/shares";
export const dynamic = "force-dynamic";

/** GET /api/dossier/public/:token — the approved snapshot only, for anyone holding the link. */
export async function GET(req: Request, { params }: { params: { token: string } }) {
  if (!rateLimit(`pub:${clientIp(req)}`, 60, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many requests." }, { status: 429 });
  const s = await openShare(params.token);
  if (!s) return NextResponse.json({ ok: false, error: "This link is invalid, expired or was revoked by the candidate." }, { status: 404 });
  return NextResponse.json({ ok: true, ...s }, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
