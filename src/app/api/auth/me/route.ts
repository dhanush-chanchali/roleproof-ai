import { NextResponse } from "next/server";
import { currentClaims, handle, publicUser } from "@/lib/server/session";
import { findById } from "@/lib/server/users";
export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const c = await currentClaims();
  if (!c) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });
  const u = await findById(c.sub);
  if (!u) return NextResponse.json({ ok: false, error: "Account not found." }, { status: 401 });
  return NextResponse.json({ ok: true, user: publicUser(u), accessExpiresAt: c.exp * 1000 });
});
