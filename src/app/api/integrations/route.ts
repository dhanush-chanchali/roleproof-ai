import { NextResponse } from "next/server";
import { activeProvider } from "@/lib/llm";
import type { IntegrationState } from "@/lib/platform";
import { handle, requireUser } from "@/lib/server/session";
export const dynamic = "force-dynamic";

type Row = { id: string; name: string; state: IntegrationState; detail: string };

/** GET /api/integrations — which external services are live, simulated or unconfigured. Never returns secrets. */
export const GET = handle(async () => {
  await requireUser();
  const llm = activeProvider();
  const rows: Row[] = [
    { id: "llm", name: "Generative AI (LLM)", state: llm ? "working" : "not-configured", detail: llm ? `Provider: ${llm}. Every output is zod-validated; failures fall back to the offline analyzer.` : "No LLM key — every agent runs on the deterministic offline analyzer." },
    { id: "github-api", name: "GitHub REST API", state: "working", detail: process.env.GITHUB_TOKEN ? "Authenticated with a server token (5,000 requests/hour)." : "Public repositories by username — anonymous (60 requests/hour per server IP). Set GITHUB_TOKEN on the server for more." },
    { id: "jobs-keyless", name: "Job feeds: Arbeitnow, Remote OK, Jobicy", state: "working", detail: "Permitted public feeds with attribution and links back to the source." },
    { id: "ats", name: "Company boards: Greenhouse, Lever, Ashby", state: "working", detail: "Public job-board APIs companies publish for embedding." },
    { id: "adzuna", name: "Adzuna API", state: process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY ? "working" : "not-configured", detail: "Optional; set ADZUNA_APP_ID / ADZUNA_APP_KEY (country via ADZUNA_COUNTRY)." },
    { id: "jooble", name: "Jooble API", state: process.env.JOOBLE_API_KEY ? "working" : "not-configured", detail: "Optional; set JOOBLE_API_KEY." },
    { id: "boards", name: "LinkedIn, Indeed, Naukri, Internshala, Wellfound", state: "planned", detail: "No permitted API access — we link to their official search pages and never scrape them." },
    { id: "credly", name: "Credly (Open Badges 2.0)", state: "working", detail: "Issuer-hosted badge assertions are verified live; recipient checked against your account email hash." },
  ];
  return NextResponse.json({ ok: true, rows });
});
