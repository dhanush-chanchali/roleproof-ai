import { NextResponse } from "next/server";
import { z } from "zod";
import { summarise, textSignals, type AuthSignal, type Authenticity, type CertFields } from "@/lib/certs-authenticity";
import { extractCertFields } from "@/lib/certs-extract";
import { activeProvider, callJSON } from "@/lib/llm";
import { logAgentRun } from "@/lib/server/agent-log";
import { imageSignals, pdfSignals, sniff } from "@/lib/server/cert-forensics";
import { rateLimit } from "@/lib/server/security";
import { handle, requireUser } from "@/lib/server/session";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX = 8 * 1024 * 1024;
const TextBody = z.object({ text: z.string().trim().min(10, "Paste the full certificate text (at least a sentence).").max(20_000), url: z.string().trim().max(500).optional() });
const Review = z.object({ notes: z.array(z.string().max(260)).max(5) });

/**
 * POST /api/certifications/analyze — Certification Intelligence Agent, authenticity pass.
 * multipart `file` (PDF/PNG/JPEG/WebP) or JSON `{ text }`. Returns prefill fields and explainable
 * authenticity signals. Never verifies: only the issuer can do that (see /api/certifications/verify).
 */
export const POST = handle(async (req: Request) => {
  const u = await requireUser();
  if (!rateLimit(`cert-analyze:${u.id}`, 20, 60_000).ok) return NextResponse.json({ ok: false, error: "Too many checks — wait a minute." }, { status: 429 });
  const t0 = Date.now();
  const ctx = { accountName: u.name ?? "" };
  let text = "";
  let source: Authenticity["source"] = "text";
  let fileSignals: AuthSignal[] = [];
  let links: string[] = [];
  let fileName: string | undefined;
  let aiCheckable = true;

  if ((req.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return NextResponse.json({ ok: false, error: "No file received." }, { status: 400 });
    if (file.size > MAX) return NextResponse.json({ ok: false, error: "That file is over 8 MB. Try a smaller file or paste the text." }, { status: 400 });
    fileName = file.name.slice(0, 120);
    const buf = Buffer.from(await file.arrayBuffer());
    const kind = sniff(buf);
    if (kind === "unknown") return NextResponse.json({ ok: false, error: "Unsupported file. Upload a PDF, PNG, JPG or WebP — or paste the certificate text." }, { status: 400 });
    if (kind === "pdf") {
      source = "pdf";
      try {
        const { PDFParse } = await import("pdf-parse");
        const parser = new PDFParse({ data: buf });
        try {
          // Sequential: concurrent calls on one parser race the document load.
          const t = await parser.getText({ pageJoiner: "" });
          const info = await parser.getInfo({ parsePageInfo: true });
          text = t.text.replace(/\u0000/g, "").trim();
          const dates = info.getDateNode();
          const raw = (info.info ?? {}) as Record<string, unknown>;
          links = info.pages.flatMap((p) => p.links.map((l) => l.url)).filter((x) => /^https?:\/\//i.test(x));
          fileSignals = pdfSignals(buf, {
            producer: typeof raw.Producer === "string" ? raw.Producer : undefined,
            creator: typeof raw.Creator === "string" ? raw.Creator : undefined,
            created: dates.CreationDate ?? dates.XmpCreateDate ?? null,
            modified: dates.ModDate ?? dates.XmpModifyDate ?? null,
            xmp: (() => {
              const r: unknown = info.metadata?.getRaw();
              return typeof r === "string" ? r : undefined;
            })(),
            textLength: text.length,
            links,
          });
        } finally {
          await parser.destroy().catch(() => undefined);
        }
      } catch (e) {
        console.error("[cert-analyze]", e);
        return NextResponse.json({ ok: false, error: "That PDF looks damaged or password-protected. Try another file or paste the text." }, { status: 422 });
      }
    } else {
      source = "image";
      const r = imageSignals(buf, kind);
      fileSignals = r.signals;
      aiCheckable = r.checkable;
    }
  } else {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ ok: false, error: "Send a file or { text }." }, { status: 400 });
    }
    const b = TextBody.safeParse(body);
    if (!b.success) return NextResponse.json({ ok: false, error: b.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
    text = b.data.text;
    if (b.data.url) links = [b.data.url];
  }

  const x = extractCertFields(`${text}\n${links.join("\n")}`);
  const fields: CertFields = { ...x, url: x.url || links.find((l) => /credly|verify|credential|certificate|badge/i.test(l)) || "" };
  const signals = [...fileSignals, ...(text || source === "text" ? textSignals(text, fields, ctx) : [])];
  if (source === "pdf" && fileSignals.some((x) => x.id === "pdf-nometa")) aiCheckable = false;
  // Without metadata we can't tell either way — say so instead of "no AI found".
  const auth = summarise(signals, source, !aiCheckable && !signals.some((x) => x.group === "ai") ? "not-checkable" : undefined);

  // Optional generative reviewer: comments on wording consistency only; it cannot change the verdict.
  let llm = false;
  if (activeProvider() && text.length >= 40) {
    try {
      const r = await callJSON(
        Review,
        "You review the TEXT of a professional certificate for internal inconsistencies (names, dates, issuer wording, credential format, grammar unusual for an official issuer). You cannot see the file and cannot verify it. Never say it is real or fake; say what a recruiter should double-check. Return {\"notes\": string[]} with at most 4 short notes; return an empty array if nothing stands out.",
        `Certificate text:\n"""${text.slice(0, 4000)}"""\nExtracted fields: ${JSON.stringify(fields)}`,
      );
      if (r.notes.length) auth.reviewer = { notes: r.notes, source: "llm" };
      llm = true;
    } catch {
      /* deterministic signals stand on their own */
    }
  }
  await logAgentRun(u.id, "certification", t0, llm ? "llm" : "offline", true, `authenticity ${source}: ${auth.verdict}/${auth.ai}`);
  return NextResponse.json({ ok: true, fields, authenticity: auth, fileName, textPreview: text.slice(0, 4000) });
});
