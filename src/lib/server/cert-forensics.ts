import "server-only";
/**
 * File forensics for certificates: reads metadata only (no pixels, no OCR) and looks for
 * - declared AI generation: C2PA / IPTC digitalSourceType "trainedAlgorithmicMedia", Stable Diffusion /
 *   ComfyUI prompt chunks, generator names in Software/Producer/Creator/XMP
 * - editing: design/office editors, PDF incremental updates, modification long after creation
 * - digital signatures (noted, not validated)
 * The result is a set of signals — never a verdict of real or fake.
 */
import type { AuthSignal } from "../certs-authenticity";

export type FileKind = "pdf" | "png" | "jpeg" | "webp" | "unknown";

export function sniff(buf: Buffer): FileKind {
  if (buf.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (buf.length > 8 && buf[0] === 0x89 && buf.subarray(1, 4).toString("latin1") === "PNG") return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  return "unknown";
}

const AI_TOOLS = /\b(DALL[·\-\s]?E\s?\d?|Midjourney|Stable\s?Diffusion|NovelAI|Adobe\s?Firefly|Ideogram|Leonardo\.?Ai|Imagen|ChatGPT|GPT-4o|OpenAI|Gemini|Bing Image Creator|Microsoft Designer|Copilot Designer|ComfyUI|Automatic1111|InvokeAI|Fooocus|FLUX\.\d|Flux\s?(?:Pro|Dev|Schnell)|Grok|Recraft|Canva\s?(?:Magic|AI))\b/i;
const EDITORS = /\b(Adobe Photoshop|Photoshop|GIMP|Canva|Adobe Illustrator|Illustrator|Inkscape|Affinity\s?(?:Photo|Designer|Publisher)|Pixlr|Paint\.NET|Photopea|Fotor|Snapseed|PicsArt|Microsoft(?:®)?\s?(?:Word|PowerPoint|Publisher)|Word|PowerPoint|Google Docs|Google Slides|LibreOffice|OpenOffice|Pages|Keynote|WPS Office|iLovePDF|Smallpdf|Sejda|PDFescape|PDF-XChange|Foxit PhantomPDF)\b/i;

/** Printable ASCII runs (len ≥ 4) — how we read metadata segments without a parser per format. */
const printable = (b: Buffer) => (b.toString("latin1").match(/[\x20-\x7e]{4,}/g) ?? []).join(" ");

/** Collect the metadata text of an image (never pixel data, so no false hits from compressed image bytes). */
function imageMetadata(buf: Buffer, kind: FileKind): { meta: string; hasExif: boolean; hasXmp: boolean; hasC2pa: boolean; textKeys: string[] } {
  let meta = "";
  let hasExif = false, hasXmp = false, hasC2pa = false;
  const textKeys: string[] = [];
  if (kind === "png") {
    let i = 8;
    while (i + 8 <= buf.length) {
      const len = buf.readUInt32BE(i);
      const type = buf.subarray(i + 4, i + 8).toString("latin1");
      const data = buf.subarray(i + 8, Math.min(buf.length, i + 8 + len));
      if (type === "tEXt" || type === "iTXt" || type === "zTXt") {
        const key = data.subarray(0, Math.max(0, data.indexOf(0))).toString("latin1");
        textKeys.push(key);
        if (/xmp/i.test(key)) hasXmp = true;
        meta += ` ${key}: ${type === "zTXt" ? "" : printable(data.subarray(key.length + 1))}`;
      } else if (type === "eXIf") {
        hasExif = true;
        meta += ` ${printable(data)}`;
      } else if (type === "caBX") {
        hasC2pa = true;
        meta += ` ${printable(data)}`;
      }
      if (type === "IEND") break;
      i += 12 + len;
    }
  } else if (kind === "jpeg") {
    let i = 2;
    while (i + 4 <= buf.length && buf[i] === 0xff) {
      const marker = buf[i + 1];
      if (marker === 0xda || marker === 0xd9) break; // start of scan / end — pixel data follows
      const len = buf.readUInt16BE(i + 2);
      const seg = buf.subarray(i + 4, Math.min(buf.length, i + 2 + len));
      if (marker === 0xe1) {
        const head = seg.subarray(0, 40).toString("latin1");
        if (head.startsWith("Exif")) hasExif = true;
        if (/ns\.adobe\.com\/xap/.test(head)) hasXmp = true;
        meta += ` ${printable(seg)}`;
      } else if (marker === 0xeb) {
        hasC2pa = true; // APP11 carries JUMBF / C2PA manifests
        meta += ` ${printable(seg)}`;
      } else if (marker === 0xed || marker === 0xfe || (marker >= 0xe2 && marker <= 0xef)) meta += ` ${printable(seg)}`;
      i += 2 + len;
    }
  } else if (kind === "webp") {
    let i = 12;
    while (i + 8 <= buf.length) {
      const type = buf.subarray(i, i + 4).toString("latin1");
      const len = buf.readUInt32LE(i + 4);
      const data = buf.subarray(i + 8, Math.min(buf.length, i + 8 + len));
      if (type === "EXIF") hasExif = true;
      if (type === "XMP ") hasXmp = true;
      if (type === "EXIF" || type === "XMP " || type === "C2PA") meta += ` ${printable(data)}`;
      if (type === "C2PA") hasC2pa = true;
      i += 8 + len + (len % 2);
    }
  }
  if (/c2pa|jumb/i.test(meta)) hasC2pa = true;
  return { meta, hasExif, hasXmp, hasC2pa, textKeys };
}

function aiAndEditorSignals(meta: string, where: string): AuthSignal[] {
  const out: AuthSignal[] = [];
  if (/compositeWithTrainedAlgorithmicMedia/i.test(meta)) out.push({ id: "ai-composite", group: "ai", level: "risk", label: "File declares AI editing", detail: `The ${where} says parts were made with generative AI (IPTC/C2PA "compositeWithTrainedAlgorithmicMedia").` });
  else if (/trainedAlgorithmicMedia/i.test(meta)) out.push({ id: "ai-declared", group: "ai", level: "risk", label: "File declares it was AI-generated", detail: `The ${where} carries the IPTC/C2PA source type "trainedAlgorithmicMedia" — the standard label for AI-generated images.` });
  const tool = meta.match(AI_TOOLS);
  if (tool) out.push({ id: "ai-tool", group: "ai", level: "risk", label: `Made with an AI generator: ${tool[1]}`, detail: `"${tool[1]}" appears in the ${where}. Certificates come from the issuer's platform, not from image generators.` });
  const editor = meta.match(EDITORS);
  if (editor && !tool) out.push({ id: "editor", group: "editing", level: "warn", label: `Created or edited in ${editor[1]}`, detail: `Issuer platforms usually generate certificates automatically. A file saved from ${editor[1]} may be genuine (some colleges design theirs), but it's worth confirming with the issuer.` });
  return out;
}

export type PdfMeta = { producer?: string; creator?: string; created?: Date | null; modified?: Date | null; xmp?: string; textLength: number; links: string[] };

export function pdfSignals(buf: Buffer, m: PdfMeta): AuthSignal[] {
  const out: AuthSignal[] = [];
  // Only tool fields — titles/subjects may legitimately mention AI (e.g. a "ChatGPT for Developers" course).
  const xmp = m.xmp ?? "";
  const creatorTool = xmp.match(/xmp:CreatorTool(?:="([^"]+)"|>([^<]+)<)/)?.slice(1).find(Boolean) ?? "";
  const sourceType = xmp.match(/DigitalSourceType[^a-z]*[^"<>]*?(compositeWithTrainedAlgorithmicMedia|trainedAlgorithmicMedia)/i)?.[1] ?? "";
  const meta = [m.producer, m.creator, creatorTool, sourceType].filter(Boolean).join(" ");
  out.push(...aiAndEditorSignals(meta, "PDF metadata"));
  if (m.producer || m.creator) out.push({ id: "pdf-producer", group: "editing", level: "info", label: "Producing software", detail: [m.creator && `Creator: ${m.creator}`, m.producer && `Producer: ${m.producer}`].filter(Boolean).join(" · ") });
  else out.push({ id: "pdf-nometa", group: "editing", level: "info", label: "No producer metadata", detail: "The PDF doesn't say which software made it. Not unusual, but nothing to compare either." });

  const raw = buf.toString("latin1");
  const eofs = (raw.match(/%%EOF/g) ?? []).length;
  const signed = /\/ByteRange\s*\[/.test(raw) && /\/Type\s*\/Sig\b|\/SubFilter\s*\/(?:adbe|ETSI)/.test(raw);
  if (signed) out.push({ id: "pdf-signed", group: "editing", level: "ok", label: "Contains a digital signature", detail: "The PDF carries a digital signature. We don't validate the certificate chain here — open it in a PDF reader to confirm who signed it." });
  if (eofs > 1) out.push({ id: "pdf-incremental", group: "editing", level: signed ? "info" : "warn", label: "Saved again after creation", detail: signed ? `${eofs - 1} incremental update(s) — usually the signature being applied.` : `${eofs - 1} incremental update(s): content was changed and re-saved after the file was first produced.` });
  if (m.created && m.modified) {
    const days = (m.modified.getTime() - m.created.getTime()) / 86_400_000;
    if (days > 1) out.push({ id: "pdf-moddate", group: "editing", level: "warn", label: "Modified long after creation", detail: `Created ${m.created.toISOString().slice(0, 10)}, modified ${m.modified.toISOString().slice(0, 10)} (${Math.round(days)} days later).` });
  }
  if (m.textLength < 20) out.push({ id: "pdf-image-only", group: "content", level: "info", label: "Image-only PDF", detail: "There's no text layer, so the wording can't be checked. Paste the certificate text or add the verification link." });
  return out;
}

export function imageSignals(buf: Buffer, kind: FileKind): { signals: AuthSignal[]; checkable: boolean } {
  const { meta, hasExif, hasXmp, hasC2pa, textKeys } = imageMetadata(buf, kind);
  const out: AuthSignal[] = [];
  if (kind === "png" && textKeys.some((k) => /^(parameters|prompt|workflow|Dream|sd-metadata|invokeai_metadata)$/i.test(k))) out.push({ id: "ai-prompt", group: "ai", level: "risk", label: "Contains an AI image prompt", detail: `The PNG has a "${textKeys.find((k) => /^(parameters|prompt|workflow|Dream|sd-metadata|invokeai_metadata)$/i.test(k))}" chunk — written by Stable Diffusion / ComfyUI-style generators.` });
  out.push(...aiAndEditorSignals(meta, "image metadata"));
  if (hasC2pa && !out.some((s) => s.group === "ai")) out.push({ id: "c2pa", group: "editing", level: "info", label: "Has Content Credentials (C2PA)", detail: "The image carries a provenance manifest; it doesn't declare AI generation." });
  const checkable = hasExif || hasXmp || hasC2pa || textKeys.length > 0;
  if (!checkable) out.push({ id: "img-nometa", group: "editing", level: "info", label: "No metadata in the image", detail: "Typical for screenshots and re-exports — metadata is stripped, so AI use can't be detected from the file. This is not a sign either way." });
  out.push({ id: "img-text", group: "content", level: "info", label: "Text in images isn't read automatically", detail: "Paste the certificate text or add its verification link so we can check the details." });
  return { signals: out, checkable };
}
