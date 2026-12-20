import { splitGluedName } from "@/lib/fallback/resume";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "No file received." }, { status: 400 });
    if (file.size > MAX) return Response.json({ error: "That file is over 5 MB. Try a smaller PDF or paste the text." }, { status: 400 });
    const buf = Buffer.from(await file.arrayBuffer());
    const name = file.name.toLowerCase();
    let text = "";
    if (name.endsWith(".pdf") || file.type === "application/pdf") {
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buf });
      try {
        text = (await parser.getText({ pageJoiner: "" })).text;
      } finally {
        await parser.destroy().catch(() => undefined);
      }
    } else if (name.endsWith(".docx")) {
      const mammoth = await import("mammoth");
      text = (await mammoth.extractRawText({ buffer: buf })).value;
    } else if (name.endsWith(".txt") || name.endsWith(".md")) {
      text = buf.toString("utf8");
    } else {
      return Response.json({ error: "Unsupported file. Upload a PDF or DOCX, or paste the text." }, { status: 400 });
    }
    text = text.replace(/\u0000/g, "").replace(/[ ]*\t+[ ]*/g, " | ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    text = splitGluedName(text.split("\n")).join("\n");
    if (text.length < 80) return Response.json({ error: "We couldn't read text from that file — it may be a scanned image. Paste the text instead." }, { status: 422 });
    return Response.json({ text });
  } catch (e) {
    console.error("[parse]", e);
    return Response.json({ error: "That file looks damaged or password-protected. Try another file or paste the text." }, { status: 422 });
  }
}
