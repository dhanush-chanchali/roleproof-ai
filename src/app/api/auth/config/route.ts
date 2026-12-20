import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";

/** Public sign-in configuration (no secrets). */
export async function GET() {
  return NextResponse.json({ demoLogin: !/^(1|true|yes)$/i.test(process.env.DISABLE_DEMO_LOGIN ?? "") });
}
