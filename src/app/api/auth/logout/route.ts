import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { REFRESH_COOKIE } from "@/lib/auth/jwt";
import { clearSessionCookies, handle, revokeFamilyOf } from "@/lib/server/session";

export const POST = handle(async () => {
  await revokeFamilyOf(cookies().get(REFRESH_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  clearSessionCookies(res);
  return res;
});
