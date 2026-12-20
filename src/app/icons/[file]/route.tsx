import { ImageResponse } from "next/og";

/** App icons rendered from the logo: /icons/favicon-32.png */
const SIZES: Record<string, { size: number; maskable: boolean }> = {
  "favicon-32.png": { size: 32, maskable: false },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((file) => ({ file }));
}

export function GET(_req: Request, { params }: { params: { file: string } }) {
  const spec = SIZES[params.file];
  if (!spec) return new Response("Not found", { status: 404 });
  const { size, maskable } = spec;
  // Maskable icons keep the mark inside the 80% safe zone on a full-bleed background.
  const mark = Math.round(size * (maskable ? 0.56 : 0.72));
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: maskable ? "#060a16" : "transparent" }}>
        <div style={{ width: maskable ? mark : size, height: maskable ? mark : size, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: maskable ? mark * 0.28 : size * 0.28, background: "#e3c27a" }}>
          <svg width={mark * (maskable ? 0.78 : 0.86)} height={mark * (maskable ? 0.78 : 0.86)} viewBox="0 0 32 32">
            <path d="M16 3.5 6.5 7.2v7.6c0 5.9 3.9 10.8 9.5 12.6 5.6-1.8 9.5-6.7 9.5-12.6V7.2L16 3.5Z" fill="#060a16" />
            <path d="m11.4 15.6 3.3 3.3 6.1-6.6" fill="none" stroke="#e3c27a" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "cache-control": "public, max-age=604800, immutable" } },
  );
}
