import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, verifyAccess } from "@/lib/auth/jwt";

/** Pages anyone can open. Everything else requires a valid access token. */
const PUBLIC_PAGES = ["/", "/login"];
const PUBLIC_PREFIXES = ["/d/", "/api/auth/", "/api/dossier/public/", "/icons/"];
const AUTH_PAGES = ["/login"];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isApi = pathname.startsWith("/api/");

  // CSRF defence in depth (cookies are SameSite=Lax): state-changing API calls must come from this origin.
  if (isApi && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (origin && new URL(origin).host !== req.headers.get("host")) {
      return NextResponse.json({ ok: false, error: "Cross-site request blocked." }, { status: 403 });
    }
  }

  const isPublic = PUBLIC_PAGES.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
  const claims = await verifyAccess(req.cookies.get(ACCESS_COOKIE)?.value);

  if (claims && AUTH_PAGES.includes(pathname)) return NextResponse.redirect(new URL("/dashboard", req.url));
  if (isPublic || claims) return NextResponse.next();

  if (isApi) return NextResponse.json({ ok: false, code: "auth", error: "Please sign in." }, { status: 401 });
  // The refresh cookie is scoped to /api/auth, so let that endpoint rotate it (or bounce to /login).
  const next = encodeURIComponent(`${pathname}${search}`);
  return NextResponse.redirect(new URL(`/api/auth/refresh?next=${next}`, req.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|ico|wasm|txt|woff2?)$).*)"],
};
