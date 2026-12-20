const STOP = new Set(
  "the a an and or of to in on for with by from at as is was were be been this that these those it its into your you our we i my me how what why when which who did do does using use used via about over under than then their they them can could would should will any each per".split(
    " ",
  ),
);

export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s-]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length >= 3 && !STOP.has(t));
}

export const stem = (t: string) => t.slice(0, 5);

/** Share of `needle` keywords (stemmed) that appear in `hay`. */
export function coverage(needle: string, hay: string): number {
  const n = Array.from(new Set(tokens(needle).map(stem)));
  if (!n.length) return 0;
  const h = new Set(tokens(hay).map(stem));
  return n.filter((t) => h.has(t)).length / n.length;
}

export function similarity(a: string, b: string): number {
  const A = new Set(tokens(a).map((t) => t.slice(0, 4)));
  const B = new Set(tokens(b).map((t) => t.slice(0, 4)));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((t) => B.has(t) && inter++);
  return inter / Math.min(A.size, B.size);
}

export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
export const round = (n: number) => Math.round(n);
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function listJoin(items: string[], max = 3): string {
  const xs = items.slice(0, max);
  if (xs.length <= 1) return xs.join("");
  const more = items.length > max ? `${items.length - max} more` : "";
  const all = more ? [...xs, more] : xs;
  return `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}

export const isBullet = (l: string) => /^\s*([-•*▪●◦–]|\d+[.)])\s+/.test(l);
export const stripBullet = (l: string) => l.replace(/^\s*([-•*▪●◦–]|\d+[.)])\s+/, "").trim();
